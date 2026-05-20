import {
  Alert,
  Box,
  Button,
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
  TextField,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useEffect, useMemo, useState } from 'react';
import { PROJECTS, DEFAULT_PROJECT } from '@/constants/projects';
import { URGENCY_LABELS_HE } from '@/constants/urgency';
import type { Task, TaskCreate, Urgency } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (body: TaskCreate) => Promise<void>;
  // All tasks - used to populate the "parent task" dropdown.
  // Only active, top-level tasks are offered as parents.
  allTasks?: Task[];
}

const NO_PARENT_VALUE = '__none__';

export const AddTaskDialog = ({ open, onClose, onSubmit, allTasks = [] }: Props) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState<string>(DEFAULT_PROJECT);
  const [urgency, setUrgency] = useState<Urgency>('medium');
  const [isToday, setIsToday] = useState(false);
  const [parentId, setParentId] = useState<string>(NO_PARENT_VALUE);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTitle('');
      setDescription('');
      setProject(DEFAULT_PROJECT);
      setUrgency('medium');
      setIsToday(false);
      setParentId(NO_PARENT_VALUE);
      setSubmitting(false);
      setError(null);
    }
  }, [open]);

  // Only active top-level tasks can be parents.
  const parentOptions = useMemo(
    () =>
      allTasks
        .filter((t) => t.status === 'active' && !t.parentId)
        .sort((a, b) => a.title.localeCompare(b.title, 'he')),
    [allTasks],
  );

  const handleSubmit = async () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('כותרת היא שדה חובה');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        title: trimmed,
        description: description.trim() || undefined,
        project,
        urgency,
        isToday,
        parentId: parentId === NO_PARENT_VALUE ? undefined : parentId,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה ביצירת משימה');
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
            משימה חדשה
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

      <DialogContent dividers>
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

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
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
          {submitting ? 'מוסיף...' : 'הוסף'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
