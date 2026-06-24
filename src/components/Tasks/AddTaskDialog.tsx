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
  Typography,
  Checkbox,
  alpha,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import { useEffect, useMemo, useState } from 'react';
import { PROJECTS, DEFAULT_PROJECT } from '@/constants/projects';
import { URGENCY_LABELS_HE } from '@/constants/urgency';
import type { Reminder, Task, TaskCreate, Urgency } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (body: TaskCreate) => Promise<void>;
  allTasks?: Task[];
  editingTask?: Task | null;
}

const NO_PARENT_VALUE = '__none__';
const QUICK_TIMES = ['09:00', '10:00', '14:00', '16:00', '20:00', '21:00'];

export const AddTaskDialog = ({
  open,
  onClose,
  onSubmit,
  allTasks = [],
  editingTask = null,
}: Props) => {
  const isEdit = Boolean(editingTask);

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
  const [reminderRepeatDaily, setReminderRepeatDaily] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editingTask) {
        setTitle(editingTask.title ?? '');
        setDescription(editingTask.description ?? '');
        setProject(editingTask.project ?? DEFAULT_PROJECT);
        setUrgency(editingTask.urgency ?? 'medium');
        setIsToday(Boolean(editingTask.isToday));
        setParentId(editingTask.parentId ?? NO_PARENT_VALUE);
        const r = editingTask.reminder;
        setReminderEnabled(Boolean(r?.enabled));
        setReminderTime(r?.time || '09:00');
        setReminderRepeatDaily(Boolean(r?.repeatDaily));
      } else {
        setTitle('');
        setDescription('');
        setProject(DEFAULT_PROJECT);
        setUrgency('medium');
        setIsToday(false);
        setParentId(NO_PARENT_VALUE);
        setReminderEnabled(false);
        setReminderTime('09:00');
        setReminderRepeatDaily(false);
      }
      setTab(0);
      setSubmitting(false);
      setError(null);
    }
  }, [open, editingTask]);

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
    if (reminderEnabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) {
      setError('שעת התראה אינה תקינה (פורמט HH:MM)');
      setTab(1);
      return;
    }
    setSubmitting(true);
    setError(null);

    const reminder: Reminder = reminderEnabled
      ? {
          enabled: true,
          time: reminderTime,
          repeatDaily: reminderRepeatDaily,
          lastNotified: editingTask?.reminder?.lastNotified ?? null,
        }
      : {
          enabled: false,
          time: null,
          repeatDaily: false,
          lastNotified: null,
        };

    try {
      await onSubmit({
        title: trimmed,
        description: description.trim() || undefined,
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
              <FormControl fullWidth disabled={submitting}>
                <InputLabel id="project-label">פרויקט</InputLabel>
                <Select
                  labelId="project-label"
                  label="פרויקט"
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                >
                  {PROJECTS.map((p) => (
                    <MenuItem key={p} value={p}>
                      {p}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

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

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={reminderRepeatDaily}
                      onChange={(e) =>
                        setReminderRepeatDaily(e.target.checked)
                      }
                      disabled={submitting}
                    />
                  }
                  label="התראה חוזרת כל יום"
                />

                <Alert
                  severity="info"
                  sx={{
                    bgcolor: (theme) =>
                      alpha(theme.palette.info.main, 0.08),
                  }}
                >
                  ההתראה תפעל רק כאשר האפליקציה פתוחה בדפדפן. נדרש לאשר התראות
                  כאשר תתבקש.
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
  );
};
