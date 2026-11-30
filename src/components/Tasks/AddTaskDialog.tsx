import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_PROJECT } from '@/constants/projects';
import { useProjectsStore } from '@/store/projectsStore';
import { ManageProjectsDialog } from './ManageProjectsDialog';
import { URGENCY_LABELS_HE } from '@/constants/urgency';
import type { Reminder, Task, TaskCreate, Urgency } from '@/types';
import {
  splitDescriptionAndMeta,
  embedMetaInDescription,
  getLocalDateString,
} from '@/utils/taskMeta';

const WEEKDAYS = [
  { label: "א'", value: 0, full: 'ראשון' },
  { label: "ב'", value: 1, full: 'שני' },
  { label: "ג'", value: 2, full: 'שלישי' },
  { label: "ד'", value: 3, full: 'רביעי' },
  { label: "ה'", value: 4, full: 'חמישי' },
  { label: "ו'", value: 5, full: 'שישי' },
  { label: "ש'", value: 6, full: 'שבת' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (body: TaskCreate) => Promise<void>;
  allTasks?: Task[];
  editingTask?: Task | null;
  /** ברירת המחדל של מתג "להיום" במשימה חדשה (למשל true כשנפתח מטאב היום) */
  defaultIsToday?: boolean;
}

const NO_PARENT_VALUE = '__none__';
const QUICK_TIMES = ['09:00', '10:00', '14:00', '16:00', '20:00', '21:00'];

export const AddTaskDialog = ({
  open,
  onClose,
  onSubmit,
  allTasks = [],
  editingTask = null,
  defaultIsToday = false,
}: Props) => {
  const isEdit = Boolean(editingTask);
  const { projects } = useProjectsStore();
  const [manageOpen, setManageOpen] = useState(false);

  const [tab, setTab] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState<string>(DEFAULT_PROJECT);
  const [urgency, setUrgency] = useState<Urgency>('medium');
  const [isToday, setIsToday] = useState(false);
  const [parentId, setParentId] = useState<string>(NO_PARENT_VALUE);
  // Reminder fields
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState<string>('09:00');
  const [reminderDate, setReminderDate] = useState<string>('');
  const [reminderDaysOfWeek, setReminderDaysOfWeek] = useState<number[]>([]);
  const [scheduleType, setScheduleType] = useState<'once' | 'daily' | 'weekly'>('once');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editingTask) {
        const { description: cleanDesc, meta } = splitDescriptionAndMeta(editingTask.description);
        setTitle(editingTask.title ?? '');
        setDescription(cleanDesc);
        setProject(editingTask.project ?? DEFAULT_PROJECT);
        setUrgency(editingTask.urgency ?? 'medium');
        setIsToday(Boolean(editingTask.isToday));
        setParentId(editingTask.parentId ?? NO_PARENT_VALUE);
        const r = editingTask.reminder;
        setReminderEnabled(Boolean(r?.enabled));
        setReminderTime(r?.time || '09:00');
        setReminderDate(meta?.date || getLocalDateString());
        setReminderDaysOfWeek(meta?.daysOfWeek || []);
        if (r?.repeatDaily) {
          setScheduleType('daily');
        } else if (meta?.daysOfWeek && meta.daysOfWeek.length > 0) {
          setScheduleType('weekly');
        } else {
          setScheduleType('once');
        }
      } else {
        setTitle('');
        setDescription('');
        setProject(DEFAULT_PROJECT);
        setUrgency('medium');
        setIsToday(defaultIsToday);
        setParentId(NO_PARENT_VALUE);
        setReminderEnabled(false);
        setReminderTime('09:00');
        setReminderDate(getLocalDateString());
        setReminderDaysOfWeek([]);
        setScheduleType('once');
      }
      setTab(0);
      setSubmitting(false);
      setError(null);
    }
  }, [open, editingTask, defaultIsToday]);

  const parentOptions = useMemo(
    () =>
      allTasks
        .filter(
          (t) =>
            t.status === 'active' &&
            !t.parentId &&
            (!editingTask || t.id !== editingTask.id),
        )
        .sort((a, b) => a.title.localeCompare(b.title, 'he')),
    [allTasks, editingTask],
  );

  const handleSubmit = async () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('כותרת היא שדה חובה');
      setTab(0);
      return;
    }
    if (reminderEnabled) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) {
        setError('שעת התראה אינה תקינה (פורמט HH:MM)');
        setTab(1);
        return;
      }
      if (scheduleType === 'once' && !reminderDate) {
        setError('יש לבחור תאריך עבור התראה חד-פעמית');
        setTab(1);
        return;
      }
      if (scheduleType === 'weekly' && (!reminderDaysOfWeek || reminderDaysOfWeek.length === 0)) {
        setError('יש לבחור לפחות יום אחד בשבוע עבור התראה שבועית');
        setTab(1);
        return;
      }
    }
    setSubmitting(true);
    setError(null);

    // Check if the reminder configuration changed (to reset lastNotified)
    const { meta: initialMeta } = editingTask 
      ? splitDescriptionAndMeta(editingTask.description) 
      : { meta: null };
    const initialReminder = editingTask?.reminder;
    const initialScheduleType = initialReminder?.repeatDaily 
      ? 'daily' 
      : (initialMeta?.daysOfWeek && initialMeta.daysOfWeek.length > 0) 
        ? 'weekly' 
        : 'once';

    const reminderChanged = 
      !initialReminder ||
      initialReminder.enabled !== reminderEnabled ||
      initialReminder.time !== reminderTime ||
      initialReminder.repeatDaily !== (scheduleType === 'daily') ||
      initialScheduleType !== scheduleType ||
      (scheduleType === 'once' && initialMeta?.date !== reminderDate) ||
      (scheduleType === 'weekly' && JSON.stringify(initialMeta?.daysOfWeek ?? []) !== JSON.stringify(reminderDaysOfWeek));

    const reminder: Reminder = reminderEnabled
      ? {
          enabled: true,
          time: reminderTime,
          repeatDaily: scheduleType === 'daily',
          lastNotified: reminderChanged ? null : (editingTask?.reminder?.lastNotified ?? null),
        }
      : {
          enabled: false,
          time: null,
          repeatDaily: false,
          lastNotified: null,
        };

    const meta = reminderEnabled
      ? {
          date: scheduleType === 'once' ? reminderDate : null,
          daysOfWeek: scheduleType === 'weekly' ? reminderDaysOfWeek : null,
        }
      : null;

    const finalDescription = embedMetaInDescription(description, meta);

    try {
      await onSubmit({
        title: trimmed,
        description: finalDescription.trim() || undefined,
        project,
        urgency,
        isToday,
        parentId: parentId === NO_PARENT_VALUE ? undefined : parentId,
        reminder,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשמירת משימה');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { sx: { m: { xs: 1, sm: 4 } } } }}
    >
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {isEdit ? 'עריכת משימה' : 'משימה חדשה'}
          </Typography>
          <IconButton
            onClick={onClose}
            disabled={submitting}
            size="small"
            edge="end"
          >
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="fullWidth"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label="פרטים" />
        <Tab
          label="התראה"
          icon={
            reminderEnabled ? (
              <NotificationsActiveOutlinedIcon fontSize="small" />
            ) : undefined
          }
          iconPosition="end"
        />
      </Tabs>

      <DialogContent dividers>
        {tab === 0 && (
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              label="כותרת"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              fullWidth
              required
              autoFocus
              disabled={submitting}
              placeholder="מה צריך לעשות?"
            />

            <TextField
              label="תיאור (אופציונלי)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              fullWidth
              multiline
              minRows={2}
              maxRows={5}
              disabled={submitting}
              placeholder="פרטים נוספים..."
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ width: '100%' }}>
                <FormControl fullWidth disabled={submitting}>
                  <InputLabel id="project-label">פרויקט</InputLabel>
                  <Select
                    labelId="project-label"
                    label="פרויקט"
                    value={project}
                    onChange={(e) => setProject(e.target.value)}
                  >
                    {/* פרויקט של משימה ישנה שכבר לא ברשימה — עדיין מוצג */}
                    {!projects.includes(project) && project && (
                      <MenuItem value={project}>{project}</MenuItem>
                    )}
                    {projects.map((p) => (
                      <MenuItem key={p} value={p}>
                        {p}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Tooltip title="נהל פרויקטים">
                  <IconButton
                    onClick={() => setManageOpen(true)}
                    disabled={submitting}
                    size="small"
                    sx={{ color: 'text.secondary', flexShrink: 0 }}
                  >
                    <SettingsOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <FormControl fullWidth disabled={submitting}>
                <InputLabel id="urgency-label">דחיפות</InputLabel>
                <Select
                  labelId="urgency-label"
                  label="דחיפות"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as Urgency)}
                >
                  <MenuItem value="low">{URGENCY_LABELS_HE.low}</MenuItem>
                  <MenuItem value="medium">{URGENCY_LABELS_HE.medium}</MenuItem>
                  <MenuItem value="urgent">{URGENCY_LABELS_HE.urgent}</MenuItem>
                </Select>
              </FormControl>
            </Stack>

            {parentOptions.length > 0 && (
              <FormControl fullWidth disabled={submitting}>
                <InputLabel id="parent-label">משימת אב (אופציונלי)</InputLabel>
                <Select
                  labelId="parent-label"
                  label="משימת אב (אופציונלי)"
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                >
                  <MenuItem value={NO_PARENT_VALUE}>
                    <em>ללא משימת אב</em>
                  </MenuItem>
                  {parentOptions.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      🔗 {p.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            <Box>
              <FormControlLabel
                control={
                  <Switch
                    checked={isToday}
                    onChange={(e) => setIsToday(e.target.checked)}
                    disabled={submitting}
                    color="warning"
                  />
                }
                label="להיום"
              />
            </Box>
          </Stack>
        )}

        {tab === 1 && (
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  disabled={submitting}
                  color="primary"
                />
              }
              label="הוסף התראה"
            />

            {reminderEnabled && (
              <>
                <TextField
                  label="שעת התראה"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  disabled={submitting}
                  // Native time input — works on both desktop and mobile without
                  // dragging in a date library. RTL still gets a normal time UX.
                  inputProps={{ step: 60 }}
                  sx={{ maxWidth: 200 }}
                />

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    שעות מהירות:
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.75 }}
                  >
                    {QUICK_TIMES.map((t) => (
                      <Chip
                        key={t}
                        label={t}
                        clickable
                        onClick={() => setReminderTime(t)}
                        size="small"
                        color={reminderTime === t ? 'primary' : 'default'}
                        variant={reminderTime === t ? 'filled' : 'outlined'}
                      />
                    ))}
                  </Stack>
                </Box>

                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    סוג תזמון:
                  </Typography>
                  <FormControl fullWidth size="small" disabled={submitting}>
                    <Select
                      value={scheduleType}
                      onChange={(e) => {
                        const val = e.target.value as 'once' | 'daily' | 'weekly';
                        setScheduleType(val);
                      }}
                    >
                      <MenuItem value="once">חד פעמי (תאריך מוגדר)</MenuItem>
                      <MenuItem value="daily">כל יום</MenuItem>
                      <MenuItem value="weekly">בימים מסוימים בשבוע</MenuItem>
                    </Select>
                  </FormControl>
                </Box>

                {scheduleType === 'once' && (
                  <TextField
                    label="תאריך התראה"
                    type="date"
                    value={reminderDate}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setReminderDate(nextDate);
                      if (!isEdit && nextDate && nextDate !== getLocalDateString()) {
                        setIsToday(false);
                      }
                    }}
                    disabled={submitting}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                  />
                )}

                {scheduleType === 'weekly' && (
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                      בחר ימים בשבוע:
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, justifyContent: 'flex-start' }}>
                      {WEEKDAYS.map((day) => {
                        const selected = reminderDaysOfWeek.includes(day.value);
                        return (
                          <Chip
                            key={day.value}
                            label={day.label}
                            clickable
                            onClick={() => {
                              if (selected) {
                                setReminderDaysOfWeek(reminderDaysOfWeek.filter((d) => d !== day.value));
                              } else {
                                setReminderDaysOfWeek([...reminderDaysOfWeek, day.value]);
                              }
                            }}
                            color={selected ? 'primary' : 'default'}
                            variant={selected ? 'filled' : 'outlined'}
                            sx={{
                              width: 38,
                              height: 38,
                              borderRadius: '50%',
                              fontWeight: 600,
                              '& .MuiChip-label': { px: 0 },
                              transition: 'all 0.2s',
                              ...(selected && {
                                boxShadow: '0 4px 10px -2px rgba(242,177,61,0.4)',
                              }),
                            }}
                          />
                        );
                      })}
                    </Stack>
                  </Box>
                )}

                <Alert
                  severity="info"
                  sx={{
                    bgcolor: (theme) =>
                      alpha(theme.palette.info.main, 0.08),
                  }}
                >
                  התראות Push פעילות: ההתראות יתקבלו גם כשהאפליקציה סגורה (ודא שההרשאות מאושרות במכשיר).
                </Alert>
              </>
            )}
          </Stack>
        )}

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          ביטול
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={submitting || !title.trim()}
        >
          {submitting
            ? isEdit
              ? 'שומר...'
              : 'מוסיף...'
            : isEdit
              ? 'שמור'
              : 'הוסף'}
        </Button>
      </DialogActions>
    </Dialog>

    <ManageProjectsDialog open={manageOpen} onClose={() => setManageOpen(false)} />
    </>
  );
};
