import {
  Box,
  CircularProgress,
  Container,
  Fab,
  Snackbar,
  Stack,
  Alert,
  Tooltip,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import InboxRoundedIcon from '@mui/icons-material/InboxRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import PriorityHighRoundedIcon from '@mui/icons-material/PriorityHighRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import { useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useTasksStore } from '@/store/tasksStore';
import { useColdStartHint } from '@/hooks/useColdStartHint';
import { useReminderEngine } from '@/hooks/useReminderEngine';
import { AppHeader } from '@/components/Layout/AppHeader';
import { AppNav } from '@/components/Layout/AppNav';
import { StatCard } from './StatCard';
import { FilterChips } from './FilterChips';
import { TaskCard } from './TaskCard';
import { AddTaskDialog } from './AddTaskDialog';
import { VoiceTaskButton } from './VoiceTaskInput';
import { EmptyState } from '@/components/common/EmptyState';
import { URGENCY } from '@/theme';
import { urgencyRank } from '@/constants/urgency';
import { PROJECTS } from '@/constants/projects';
import { embedMetaInDescription } from '@/utils/taskMeta';
import type { FilterType, Task, ThemeMode } from '@/types';

interface Props {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
}

export const TasksScreen = ({ themeMode, onToggleTheme }: Props) => {
  const { user, logout } = useAuthStore();
  const {
    tasks,
    filter,
    loading,
    refreshing,
    error,
    fromCache,
    initFromCache,
    fetchTasks,
    addTask,
    markTaskDone,
    markTaskActive,
    updateTaskById,
    deleteTaskById,
    setFilter,
    clearError,
    reset,
  } = useTasksStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [snack, setSnack] = useState<string | null>(null);
  const coldHint = useColdStartHint(loading && tasks.length === 0, 3000);

  // Reminder engine — mounted here once; ticks every minute against the store.
  const {
    fired,
    clearFired,
    shouldAskPermission,
    requestPermission,
    dismissPermissionPrompt,
  } = useReminderEngine();

  useEffect(() => {
    initFromCache();
    void fetchTasks();
  }, [initFromCache, fetchTasks]);

  useEffect(() => {
    if (fromCache && error) {
      setSnack('מציג גרסה מקומית - אין חיבור');
    }
  }, [fromCache, error]);

  const counts = useMemo<Record<FilterType, number>>(
    () => ({
      all: tasks.filter((t) => t.status === 'active').length,
      today: tasks.filter((t) => t.status === 'active' && t.isToday).length,
      urgent: tasks.filter((t) => t.status === 'active' && t.urgency === 'urgent')
        .length,
      done: tasks.filter((t) => t.status === 'done').length,
    }),
    [tasks],
  );

  // Build a tree of top-level + subtasks
  const visibleRoots = useMemo(() => {
    const matchesFilter = (t: Task): boolean => {
      switch (filter) {
        case 'all':
          return t.status === 'active';
        case 'today':
          return t.status === 'active' && t.isToday;
        case 'urgent':
          return t.status === 'active' && t.urgency === 'urgent';
        case 'done':
          return t.status === 'done';
      }
    };

    const roots = tasks.filter((t) => !t.parentId && matchesFilter(t));
    return [...roots].sort((a, b) => {
      // For active filters: urgency first, then isToday, then createdAt desc
      // For done: completedAt desc
      if (filter === 'done') {
        const ac = a.completedAt ?? a.createdAt ?? '';
        const bc = b.completedAt ?? b.createdAt ?? '';
        return bc.localeCompare(ac);
      }
      const ur = urgencyRank(a.urgency) - urgencyRank(b.urgency);
      if (ur !== 0) return ur;
      if (a.isToday !== b.isToday) return a.isToday ? -1 : 1;
      const ac = a.createdAt ?? '';
      const bc = b.createdAt ?? '';
      return bc.localeCompare(ac);
    });
  }, [tasks, filter]);

  const subtasksOf = (parentId: string): Task[] =>
    tasks
      .filter((t) => t.parentId === parentId)
      .sort((a, b) => urgencyRank(a.urgency) - urgencyRank(b.urgency));

  const handleToggleDone = async (task: Task) => {
    try {
      if (task.status === 'done') {
        await markTaskActive(task.id);
      } else {
        await markTaskDone(task.id);
      }
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה');
    }
  };

  const handleToggleToday = async (task: Task) => {
    try {
      await updateTaskById(task.id, { isToday: !task.isToday });
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה');
    }
  };

  const handleDelete = async (task: Task) => {
    if (!window.confirm(`למחוק את "${task.title}"?`)) return;
    try {
      await deleteTaskById(task.id);
      setSnack('נמחק');
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה במחיקה');
    }
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingTask(null);
  };

  const handleLogout = async () => {
    await logout();
    reset();
  };

  const handleRefresh = () => {
    clearError();
    void fetchTasks({ silent: true });
  };

  const showFullLoading = loading && tasks.length === 0;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppHeader
        user={user}
        mode={themeMode}
        onToggleMode={onToggleTheme}
        onLogout={handleLogout}
        onRefresh={handleRefresh}
        refreshing={refreshing || loading}
      />
      <AppNav />

      <Container maxWidth="md" sx={{ py: 3, px: { xs: 2, sm: 3 } }}>
        {/* Stats */}
        <Stack
          direction="row"
          spacing={1.25}
          sx={{ mb: 2.5, overflowX: 'auto', pb: 0.5 }}
        >
          <StatCard
            icon={<InboxRoundedIcon />}
            value={counts.all}
            label="פעילות"
            color="#6F9BFF"
            onClick={() => setFilter('all')}
            active={filter === 'all'}
          />
          <StatCard
            icon={<TodayRoundedIcon />}
            value={counts.today}
            label="להיום"
            color="#D99A3A"
            onClick={() => setFilter('today')}
            active={filter === 'today'}
          />
          <StatCard
            icon={<PriorityHighRoundedIcon />}
            value={counts.urgent}
            label="דחוף"
            color={URGENCY.urgent}
            onClick={() => setFilter('urgent')}
            active={filter === 'urgent'}
          />
          <StatCard
            icon={<DoneAllRoundedIcon />}
            value={counts.done}
            label="בוצעו"
            color={URGENCY.low}
            onClick={() => setFilter('done')}
            active={filter === 'done'}
          />
        </Stack>

        {/* Filters */}
        <Box sx={{ mb: 2 }}>
          <FilterChips current={filter} onChange={setFilter} counts={counts} />
        </Box>

        {/* Error (not cache fallback) */}
        {error && !fromCache && (
          <Alert
            severity="error"
            onClose={clearError}
            sx={{ mb: 2 }}
            action={
              <Tooltip title="נסה שוב">
                <span>
                  <Box
                    component="button"
                    onClick={handleRefresh}
                    sx={{
                      border: 0,
                      bgcolor: 'transparent',
                      color: 'error.dark',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      fontWeight: 600,
                    }}
                  >
                    נסה שוב
                  </Box>
                </span>
              </Tooltip>
            }
          >
            {error}
          </Alert>
        )}

        {/* Cold start hint */}
        {coldHint && (
          <Alert severity="info" sx={{ mb: 2 }}>
            טוען... (השרת מתעורר משינה, עד דקה בפעם הראשונה)
          </Alert>
        )}

        {/* Loading */}
        {showFullLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : visibleRoots.length === 0 ? (
          <EmptyState filter={filter} />
        ) : (
          <Stack spacing={1.25}>
            {visibleRoots.map((task) => (
              <Box key={task.id}>
                <TaskCard
                  task={task}
                  onToggleDone={handleToggleDone}
                  onToggleToday={handleToggleToday}
                  onDelete={handleDelete}
                  onEdit={handleEdit}
                />
                {subtasksOf(task.id).map((sub) => (
                  <Box key={sub.id} sx={{ mt: 1 }}>
                    <TaskCard
                      task={sub}
                      isSubtask
                      onToggleDone={handleToggleDone}
                      onToggleToday={handleToggleToday}
                      onDelete={handleDelete}
                      onEdit={handleEdit}
                    />
                  </Box>
                ))}
              </Box>
            ))}
          </Stack>
        )}

        {/* spacer for FAB */}
        <Box sx={{ height: { xs: 144, sm: 96 } }} />
      </Container>

      {/* Floating Action Buttons container (voice button + add task FAB)
          RTL: place on the LEFT visually for thumb reach with right hand
          (Hebrew users typically expect actions on the left in RTL layouts) */}
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{
          position: 'fixed',
          bottom: { xs: 76, sm: 28 }, // Elevated bottom position to float above BottomNavigation bar on mobile
          left: { xs: 20, sm: 28 },
          zIndex: (t) => t.zIndex.speedDial,
        }}
      >
        <VoiceTaskButton
          onAdd={async (parsed) => {
            try {
              const reminder = parsed.reminder
                ? {
                    enabled: parsed.reminder.enabled,
                    time: parsed.reminder.time,
                    repeatDaily: parsed.reminder.repeatDaily,
                  }
                : undefined;

              const description = parsed.reminder
                ? embedMetaInDescription('', {
                    date: parsed.reminder.date,
                    daysOfWeek: parsed.reminder.daysOfWeek,
                  })
                : undefined;

              await addTask({
                title: parsed.title,
                urgency: parsed.urgency,
                project: parsed.project ?? undefined,
                isToday: parsed.isToday,
                reminder,
                description,
              });
              setSnack('המשימה נוספה מהקלטה');
            } catch (err) {
              setSnack(err instanceof Error ? err.message : 'שגיאה בהוספת משימה קולית');
            }
          }}
          projects={PROJECTS}
        />
        <Fab
          color="primary"
          onClick={() => {
            setEditingTask(null);
            setDialogOpen(true);
          }}
          sx={{
            width: 60,
            height: 60,
            boxShadow: '0 10px 30px -8px rgba(111,155,255,0.5)',
          }}
          aria-label="הוסף משימה"
        >
          <AddRoundedIcon sx={{ fontSize: 30 }} />
        </Fab>
      </Stack>

      <AddTaskDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        allTasks={tasks}
        editingTask={editingTask}
        onSubmit={async (body) => {
          if (editingTask) {
            await updateTaskById(editingTask.id, body);
            setSnack('המשימה עודכנה');
          } else {
            await addTask(body);
            setSnack('המשימה נוספה');
          }
        }}
      />

      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={3500}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={fromCache ? 'warning' : 'success'}
          onClose={() => setSnack(null)}
          variant="filled"
          sx={{ borderRadius: 2 }}
        >
          {snack}
        </Alert>
      </Snackbar>

      {/* Browser notification permission prompt — shown once per session. */}
      <Snackbar
        open={shouldAskPermission}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity="info"
          variant="filled"
          sx={{ borderRadius: 2 }}
          action={
            <>
              <Box
                component="button"
                onClick={requestPermission}
                sx={{
                  border: 0,
                  bgcolor: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontWeight: 700,
                  px: 1,
                }}
              >
                אפשר
              </Box>
              <Box
                component="button"
                onClick={dismissPermissionPrompt}
                sx={{
                  border: 0,
                  bgcolor: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  px: 1,
                }}
              >
                לא עכשיו
              </Box>
            </>
          }
        >
          לאפשר התראות?
        </Alert>
      </Snackbar>

      {/* In-app reminder banner — fires whenever the engine matches a task. */}
      <Snackbar
        open={Boolean(fired)}
        autoHideDuration={8000}
        onClose={clearFired}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity="warning"
          variant="filled"
          onClose={clearFired}
          sx={{ borderRadius: 2 }}
        >
          🔔 {fired?.title}
          {fired?.project ? ` · ${fired.project}` : ''}
        </Alert>
      </Snackbar>
    </Box>
  );
};
