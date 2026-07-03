import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { useState } from 'react';
import { useProjectsStore } from '@/store/projectsStore';
import { useTasksStore } from '@/store/tasksStore';
import { DEFAULT_PROJECT } from '@/constants/projects';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const ManageProjectsDialog = ({ open, onClose }: Props) => {
  const { projects, addProject, renameProject, deleteProject } = useProjectsStore();
  const { tasks, updateTaskById } = useTasksStore();

  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = () => {
    setError(null);
    if (!addProject(newName)) {
      setError('שם ריק או שכבר קיים פרויקט בשם הזה');
      return;
    }
    setNewName('');
  };

  const handleRename = async (oldName: string) => {
    setError(null);
    const nn = editValue.trim();
    setEditing(null);
    if (!nn || nn === oldName) return;
    if (!renameProject(oldName, nn)) {
      setError('שם ריק או שכבר קיים פרויקט בשם הזה');
      return;
    }
    // עדכון משימות קיימות עם הפרויקט הישן — best effort
    const affected = tasks.filter((t) => t.project === oldName);
    if (affected.length > 0) {
      setBusy(true);
      try {
        await Promise.all(
          affected.map((t) => updateTaskById(t.id, { project: nn })),
        );
      } catch {
        setError('שם הפרויקט עודכן, אך חלק מהמשימות לא התעדכנו (בדוק חיבור)');
      } finally {
        setBusy(false);
      }
    }
  };

  const countFor = (name: string) =>
    tasks.filter((t) => t.project === name && t.status === 'active').length;

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { sx: { m: { xs: 1, sm: 4 } } } }}
    >
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            ניהול פרויקטים
          </Typography>
          <IconButton onClick={onClose} disabled={busy} size="small" edge="end">
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={1.5}>
          {/* הוספה */}
          <Stack direction="row" spacing={1}>
            <TextField
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder="פרויקט חדש"
              size="small"
              fullWidth
              disabled={busy}
            />
            <Button
              onClick={handleAdd}
              variant="contained"
              disabled={busy || !newName.trim()}
              startIcon={<AddRoundedIcon />}
              sx={{ flexShrink: 0 }}
            >
              הוסף
            </Button>
          </Stack>

          {/* רשימה */}
          <Stack spacing={0.75} sx={{ maxHeight: '45vh', overflowY: 'auto' }}>
            {projects.map((p) => {
              const isDefault = p === DEFAULT_PROJECT;
              const count = countFor(p);
              return (
                <Stack
                  key={p}
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  sx={{
                    px: 1.25,
                    py: 0.75,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                  }}
                >
                  <FolderOutlinedIcon
                    fontSize="small"
                    sx={{ color: 'text.secondary', flexShrink: 0 }}
                  />

                  {editing === p ? (
                    <TextField
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleRename(p);
                        }
                        if (e.key === 'Escape') setEditing(null);
                      }}
                      size="small"
                      fullWidth
                      autoFocus
                      disabled={busy}
                    />
                  ) : (
                    <Typography
                      variant="body2"
                      sx={{ flex: 1, fontWeight: 500, wordBreak: 'break-word' }}
                    >
                      {p}
                      {count > 0 && (
                        <Typography
                          component="span"
                          variant="caption"
                          color="text.secondary"
                          sx={{ ms: 0.75 }}
                        >
                          {' '}· {count} משימות
                        </Typography>
                      )}
                    </Typography>
                  )}

                  <Box sx={{ flexShrink: 0 }}>
                    {editing === p ? (
                      <Tooltip title="שמור">
                        <IconButton
                          size="small"
                          onClick={() => void handleRename(p)}
                          disabled={busy}
                          sx={{ color: 'primary.main' }}
                        >
                          <CheckRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : confirmDelete === p ? (
                      <>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => {
                            deleteProject(p);
                            setConfirmDelete(null);
                          }}
                        >
                          מחק
                        </Button>
                        <Button
                          size="small"
                          color="inherit"
                          onClick={() => setConfirmDelete(null)}
                        >
                          ביטול
                        </Button>
                      </>
                    ) : (
                      <>
                        <Tooltip title="שנה שם">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setEditing(p);
                              setEditValue(p);
                            }}
                            disabled={busy}
                            sx={{ color: 'text.secondary' }}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {!isDefault && (
                          <Tooltip title="מחק">
                            <IconButton
                              size="small"
                              onClick={() => setConfirmDelete(p)}
                              disabled={busy}
                              sx={{
                                color: 'text.secondary',
                                '&:hover': { color: 'error.main' },
                              }}
                            >
                              <DeleteOutlineRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </>
                    )}
                  </Box>
                </Stack>
              );
            })}
          </Stack>

          <Typography variant="caption" color="text.secondary">
            שינוי שם מעדכן גם משימות קיימות · מחיקת פרויקט לא מוחקת משימות
          </Typography>

          {error && <Alert severity="warning">{error}</Alert>}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={busy} color="inherit">
          סגור
        </Button>
      </DialogActions>
    </Dialog>
  );
};
