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
  reminder?: {
    enabled: boolean;
    time: string | null;
    repeatDaily: boolean;
    date: string | null;
    daysOfWeek: number[] | null;
  } | null;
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

const WEEKDAY_MAP: Record<string, number> = {
  'ראשון': 0,
  'שני': 1,
  'שלישי': 2,
  'רביעי': 3,
  'חמישי': 4,
  'שישי': 5,
  'שבת': 6,
};

const MONTH_MAP: Record<string, number> = {
  'ינואר': 0, 'ינו': 0,
  'פברואר': 1, 'פבר': 1,
  'מרץ': 2,
  'אפריל': 3, 'אפר': 3,
  'מאי': 4,
  'יוני': 5,
  'יולי': 6,
  'אוגוסט': 7, 'אוג': 7,
  'ספטמבר': 8, 'ספט': 8,
  'אוקטובר': 9, 'אוק': 9,
  'נובמבר': 10, 'נוב': 10,
  'דצמבר': 11, 'דצמ': 11,
};

export function parseHebrewTask(
  raw: string,
  projects?: readonly string[]
): ParsedTask {
  const text = raw.trim();
  const lower = text.toLowerCase();

  let time: string | null = null;
  let date: string | null = null;
  const daysOfWeek: number[] | null = null;
  let isToday = false;

  const getLocalDateStr = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // 1. Extract Time
  // Look for HH:MM
  const timeRegex = /(?:ב-|בשעה\s+|ב\s+)?(\d{1,2}):(\d{2})/g;
  const timeMatch = timeRegex.exec(lower);
  let timeStrToRemove = '';
  if (timeMatch) {
    const hours = parseInt(timeMatch[1], 10);
    const mins = parseInt(timeMatch[2], 10);
    if (hours >= 0 && hours < 24 && mins >= 0 && mins < 60) {
      time = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
      timeStrToRemove = timeMatch[0];
    }
  }

  // Look for "ב-8" / "בשעה 9" with optional period
  if (!time) {
    const hourRegex = /(?:ב-|בשעה\s+|ב\s+)(\d{1,2})(?:\s+(בבוקר|בערב|בצהריים|בלילה))?/g;
    let match;
    while ((match = hourRegex.exec(lower)) !== null) {
      let hours = parseInt(match[1], 10);
      const period = match[2];
      if (hours > 0 && hours <= 24) {
        if (period === 'בערב' || period === 'בלילה' || period === 'בצהריים') {
          if (hours < 12) hours += 12;
        } else if (period === 'בבוקר' && hours === 12) {
          hours = 0;
        }
        if (hours === 24) hours = 0;
        time = `${String(hours).padStart(2, '0')}:00`;
        timeStrToRemove = match[0];
        break;
      }
    }
  }

  // Look for verbal hours
  if (!time) {
    const hebrewHours: Record<string, number> = {
      'אחת': 1, 'שתיים': 2, 'שלוש': 3, 'ארבע': 4, 'חמש': 5,
      'שש': 6, 'שבע': 7, 'שמונה': 8, 'תשע': 9, 'עשר': 10,
      'אחת עשרה': 11, 'שתים עשרה': 12, 'חצות': 0
    };
    for (const [word, val] of Object.entries(hebrewHours)) {
      const regex = new RegExp(`(?:ב-|בשעה\\s+|ב\\s+)${word}(?:\\s+(בבוקר|בערב|בצהריים|בלילה))?`, 'g');
      const match = regex.exec(lower);
      if (match) {
        let hours = val;
        const period = match[1];
        if (period === 'בערב' || period === 'בלילה' || period === 'בצהריים') {
          if (hours < 12) hours += 12;
        }
        time = `${String(hours).padStart(2, '0')}:00`;
        timeStrToRemove = match[0];
        break;
      }
    }
  }

  // 2. Extract Date / Days
  let dateStrToRemove = '';

  if (lower.includes('מחרתיים')) {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    date = getLocalDateStr(d);
    dateStrToRemove = 'מחרתיים';
  } else if (lower.includes('מחר') || lower.includes('למחר')) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    date = getLocalDateStr(d);
    dateStrToRemove = lower.includes('למחר') ? 'למחר' : 'מחר';
  } else if (lower.includes('להיום') || lower.includes('היום')) {
    isToday = true;
    dateStrToRemove = lower.includes('להיום') ? 'להיום' : 'היום';
  } else {
    // Weekday match
    const weekdayRegex = /(?:ב)?יום\s+(ראשון|שני|שלישי|רביעי|חמישי|שישי|שבת)/g;
    const match = weekdayRegex.exec(lower);
    if (match) {
      const dayName = match[1];
      const dayVal = WEEKDAY_MAP[dayName];
      if (dayVal !== undefined) {
        const d = new Date();
        const currentDay = d.getDay();
        let diff = dayVal - currentDay;
        if (diff <= 0) diff += 7;
        d.setDate(d.getDate() + diff);
        date = getLocalDateStr(d);
        dateStrToRemove = match[0];
      }
    } else {
      const shortWeekdayRegex = /(?:ב)?יום\s+([אבגדהוש])(?:\s+|$)/g;
      const shortMatch = shortWeekdayRegex.exec(lower);
      if (shortMatch) {
        const letter = shortMatch[1];
        const letterMap: Record<string, number> = { 'א': 0, 'ב': 1, 'ג': 2, 'ד': 3, 'ה': 4, 'ו': 5, 'ש': 6 };
        const dayVal = letterMap[letter];
        if (dayVal !== undefined) {
          const d = new Date();
          const currentDay = d.getDay();
          let diff = dayVal - currentDay;
          if (diff <= 0) diff += 7;
          d.setDate(d.getDate() + diff);
          date = getLocalDateStr(d);
          dateStrToRemove = shortMatch[0];
        }
      }
    }
  }

  // Numeric/Verbal Dates
  if (!date) {
    const numericDateRegex = /(?:ב-|ב\s+)?(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?/g;
    const match = numericDateRegex.exec(lower);
    if (match) {
      const d = parseInt(match[1], 10);
      const m = parseInt(match[2], 10) - 1;
      const y = match[3] ? parseInt(match[3], 10) : new Date().getFullYear();
      if (d > 0 && d <= 31 && m >= 0 && m < 12) {
        const testDate = new Date(y, m, d);
        date = getLocalDateStr(testDate);
        dateStrToRemove = match[0];
      }
    }
  }

  if (!date) {
    const verbalDateRegex = /(?:ב-|ב\s+)?(\d{1,2})\s+ל?(יוני|יולי|ינואר|פברואר|מרץ|אפריל|מאי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר|חודש)/g;
    const match = verbalDateRegex.exec(lower);
    if (match) {
      const d = parseInt(match[1], 10);
      const monthWord = match[2];
      let m = new Date().getMonth();
      if (monthWord !== 'חודש') {
        const mappedMonth = MONTH_MAP[monthWord];
        if (mappedMonth !== undefined) m = mappedMonth;
      }
      const y = new Date().getFullYear();
      if (d > 0 && d <= 31) {
        const testDate = new Date(y, m, d);
        if (monthWord === 'חודש' && testDate.getTime() < new Date().getTime()) {
          testDate.setMonth(testDate.getMonth() + 1);
        }
        date = getLocalDateStr(testDate);
        dateStrToRemove = match[0];
      }
    }
  }

  // 3. Extract Urgency
  let urgency: Urgency = 'low';
  if (URGENT_WORDS.some((w) => lower.includes(w))) urgency = 'urgent';
  else if (MEDIUM_WORDS.some((w) => lower.includes(w))) urgency = 'medium';

  if (isToday && urgency === 'low') urgency = 'urgent';

  // 4. Extract Project
  let project: string | null = null;
  const allowed = projects ?? Object.keys(PROJECT_KEYWORDS);
  for (const [proj, keywords] of Object.entries(PROJECT_KEYWORDS)) {
    if (!allowed.includes(proj)) continue;
    if (keywords.some((k) => lower.includes(k))) {
      project = proj;
      break;
    }
  }

  // 5. Clean Title
  let title = text;
  [...URGENT_WORDS, ...MEDIUM_WORDS, ...TODAY_WORDS].forEach((w) => {
    title = title.replace(new RegExp(`\\b${w}\\b`, 'gi'), '');
  });
  if (timeStrToRemove) {
    title = title.replace(timeStrToRemove, '');
  }
  if (dateStrToRemove) {
    title = title.replace(dateStrToRemove, '');
  }
  title = title.replace(/\b(בשעה|ביום|ב-|לשעה)\b/g, '');
  title = title.replace(/\s{2,}/g, ' ').trim() || text;

  const reminder = time
    ? {
        enabled: true,
        time,
        repeatDaily: false,
        date,
        daysOfWeek,
      }
    : null;

  return { title, urgency, project, isToday, raw, reminder };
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
              {parsed.reminder?.enabled && parsed.reminder.time && (
                <Chip
                  size="small"
                  color="info"
                  label={`⏰ ${parsed.reminder.date ? `${parsed.reminder.date.split('-').reverse().slice(0, 2).join('.')}` : ''} ב-${parsed.reminder.time}`}
                />
              )}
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
