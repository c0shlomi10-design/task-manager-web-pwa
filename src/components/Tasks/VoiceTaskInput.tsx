import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Chip,
  Box,
  Typography,
  Stack,
  Tooltip,
  Fab,
} from '@mui/material';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';
import type { Urgency } from '@/types';

export interface ParsedTask {
  title: string;
  urgency: Urgency;
  project: string | null;
  isToday: boolean;
  raw: string;
}

const PROJECT_KEYWORDS: Record<string, string[]> = {
  'התקנת מדפסות': ['מדפסת', 'מדפסות', 'התקנה', 'התקנות', 'התקנת'],
  'תיקונים וטכנאות': ['תיקון', 'תיקונים', 'טכנאי', 'טכנאות', 'תקלה'],
  'שירות לקוח': ['שירות', 'שרות', 'לקוח', 'לקוחות', 'שירות לקוחות'],
  'בדיקות ותחזוקה': ['בדיקה', 'בדיקות', 'תחזוקה', 'איכות'],
  'הנהלה': ['הנהלה', 'ישיבה', 'דירקטוריון', 'מנהל'],
  'שיווק': ['שיווק', 'קמפיין', 'פרסום', 'מודעה'],
};

const URGENT_WORDS = ['דחוף', 'מיד', 'עכשיו', 'מכרז', 'אסאפ', 'asap', 'urgent'];
const MEDIUM_WORDS = ['השבוע', 'בקרוב', 'חשוב', 'soon'];
const TODAY_WORDS = ['היום', 'להיום'];

export function parseHebrewTask(
  raw: string,
  projects?: readonly string[]
): ParsedTask {
  const text = raw.trim();
  const lower = text.toLowerCase();

  // דחיפות
  let urgency: Urgency = 'low';
  if (URGENT_WORDS.some((w) => lower.includes(w))) urgency = 'urgent';
  else if (MEDIUM_WORDS.some((w) => lower.includes(w))) urgency = 'medium';

  // "להיום"
  const isToday = TODAY_WORDS.some((w) => lower.includes(w));
  // "היום" לבד גם מרמז על דחיפות
  if (isToday && urgency === 'low') urgency = 'urgent';

  // פרויקט — רק מתוך הרשימה האמיתית אם סופקה
  let project: string | null = null;
  const allowed = projects ?? Object.keys(PROJECT_KEYWORDS);
  for (const [proj, keywords] of Object.entries(PROJECT_KEYWORDS)) {
    if (!allowed.includes(proj)) continue;
    if (keywords.some((k) => lower.includes(k))) {
      project = proj;
      break;
    }
  }

  // ניקוי כותרת
  let title = text;
  [...URGENT_WORDS, ...MEDIUM_WORDS, ...TODAY_WORDS].forEach((w) => {
    title = title.replace(new RegExp(`\\b${w}\\b`, 'gi'), '');
  });
  title = title.replace(/\s{2,}/g, ' ').trim() || text;

  return { title, urgency, project, isToday, raw };
}

function useSpeechRecognition(lang = 'he-IL') {
  const [supported] = useState(
    () =>
      typeof window !== 'undefined' &&
      ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  );
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<any>(null);

  const start = useCallback(() => {
    if (!supported) return;
    setError(null);
    setTranscript('');
    setInterim('');
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = false; // משפט אחד — מתאים לנייד
    rec.interimResults = true; // טקסט חי בזמן הדיבור
    rec.maxAlternatives = 1;

    rec.onresult = (e: any) => {
      let final = '';
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else live += t;
      }
      if (final) setTranscript((prev) => (prev + ' ' + final).trim());
      setInterim(live);
    };
    rec.onerror = (e: any) => {
      setError(
        e.error === 'not-allowed'
          ? 'אין הרשאת מיקרופון — אשר גישה בדפדפן'
          : e.error === 'no-speech'
            ? 'לא זוהה דיבור, נסה שוב'
            : 'שגיאת זיהוי קולי'
      );
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
    };

    recRef.current = rec;
    rec.start();
    setListening(true);
  }, [supported, lang]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setInterim('');
    setError(null);
  }, []);

  // ניקוי בעת unmount
  useEffect(() => () => recRef.current?.abort?.(), []);

  return { supported, listening, transcript, interim, error, start, stop, reset };
}

const URGENCY_LABEL: Record<Urgency, string> = {
  urgent: '🔴 דחוף',
  medium: '🟠 בינוני',
  low: '🟢 רגיל',
};

export function VoiceTaskButton({
  onAdd,
  projects,
}: {
  onAdd: (task: ParsedTask) => void;
  projects?: readonly string[];
}) {
  const { supported, listening, transcript, interim, error, start, stop, reset } =
    useSpeechRecognition('he-IL');
  const [open, setOpen] = useState(false);
  const [editText, setEditText] = useState('');

  // כשמגיע תמלול סופי — נעדכן את שדה העריכה
  useEffect(() => {
    if (transcript) setEditText(transcript);
  }, [transcript]);

  const parsed = editText ? parseHebrewTask(editText, projects) : null;

  function handleOpen() {
    reset();
    setEditText('');
    setOpen(true);
    setTimeout(start, 250); // השהיה קטנה כדי שה-dialog ייפתח לפני המיקרופון
  }

  function handleClose() {
    stop();
    setOpen(false);
  }

  function handleConfirm() {
    if (!parsed || !parsed.title.trim()) return;
    onAdd(parsed);
    handleClose();
  }

  if (!supported) {
    // הדפדפן לא תומך (למשל Firefox) — אל תציג את הכפתור
    return null;
  }

  return (
    <>
      <Tooltip title="הוספת משימה קולית">
        <Fab
          color="secondary"
          onClick={handleOpen}
          sx={{
            width: 48,
            height: 48,
            boxShadow: '0 8px 24px -6px rgba(139,92,246,0.5)',
          }}
          aria-label="הקלט משימה"
        >
          <MicRoundedIcon />
        </Fab>
      </Tooltip>

      <Dialog
        open={open}
        onClose={handleClose}
        dir="rtl"
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ textAlign: 'right', fontWeight: 700 }}>
          משימה קולית
        </DialogTitle>

        <DialogContent dividers>
          {/* אינדיקטור הקלטה */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              py: 2,
            }}
          >
            <Box
              sx={{
                width: 88,
                height: 88,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: listening ? 'error.main' : 'action.hover',
                color: listening ? '#fff' : 'text.secondary',
                transition: 'all .2s',
                ...(listening && {
                  animation: 'vpulse 1.2s ease-in-out infinite',
                  '@keyframes vpulse': {
                    '0%': { boxShadow: '0 0 0 0 rgba(239,68,68,.5)' },
                    '70%': { boxShadow: '0 0 0 18px rgba(239,68,68,0)' },
                    '100%': { boxShadow: '0 0 0 0 rgba(239,68,68,0)' },
                  },
                }),
              }}
            >
              {listening ? (
                <GraphicEqRoundedIcon sx={{ fontSize: 40 }} />
              ) : (
                <MicRoundedIcon sx={{ fontSize: 40 }} />
              )}
            </Box>
            <Typography variant="caption" color="text.secondary" mt={1.5}>
              {listening
                ? 'מקשיב… דבר עכשיו'
                : transcript
                  ? 'סיימת? אפשר לערוך ולהוסיף'
                  : 'לחץ על המיקרופון כדי לדבר'}
            </Typography>

            {/* טקסט חי בזמן הדיבור */}
            {interim && (
              <Typography
                variant="body2"
                color="text.disabled"
                sx={{ mt: 1, fontStyle: 'italic', textAlign: 'center' }}
              >
                {interim}
              </Typography>
            )}
          </Box>

          {/* שדה עריכה אחרי תמלול */}
          {transcript && (
            <TextField
              fullWidth
              multiline
              minRows={1}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              label="שם המשימה"
              dir="rtl"
              sx={{ mt: 1 }}
            />
          )}

          {/* תגיות שזוהו אוטומטית */}
          {parsed && (
            <Stack
              direction="row"
              spacing={1}
              flexWrap="wrap"
              useFlexGap
              sx={{ mt: 2, justifyContent: 'flex-start' }}
            >
              <Chip size="small" label={URGENCY_LABEL[parsed.urgency]} />
              {parsed.project && (
                <Chip size="small" label={`📁 ${parsed.project}`} variant="outlined" />
              )}
              {parsed.isToday && <Chip size="small" color="warning" label="⭐ להיום" />}
            </Stack>
          )}

          {error && (
            <Typography variant="caption" color="error" sx={{ mt: 2, display: 'block' }}>
              {error}
            </Typography>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} color="inherit">
            ביטול
          </Button>
          {listening ? (
            <Button onClick={stop} variant="outlined" startIcon={<StopRoundedIcon />}>
              עצור הקלטה
            </Button>
          ) : transcript ? (
            <Button onClick={handleConfirm} variant="contained" disabled={!parsed?.title.trim()}>
              הוסף משימה
            </Button>
          ) : (
            <Button onClick={start} variant="contained" startIcon={<MicRoundedIcon />}>
              התחל לדבר
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
