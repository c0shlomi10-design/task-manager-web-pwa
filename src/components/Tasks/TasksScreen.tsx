import {
  Box,
  Chip,
  CircularProgress,
  Container,
  Fab,
  Snackbar,
  Stack,
  Alert,
  Tooltip,
  Card,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import InboxRoundedIcon from '@mui/icons-material/InboxRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import PriorityHighRoundedIcon from '@mui/icons-material/PriorityHighRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import SortRoundedIcon from '@mui/icons-material/SortRounded';
import { useEffect, useMemo, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useTasksStore } from '@/store/tasksStore';
import { useScheduleStore } from '@/store/scheduleStore';
import { useColdStartHint } from '@/hooks/useColdStartHint';
import { useReminderEngine } from '@/hooks/useReminderEngine';
import { AppHeader } from '@/components/Layout/AppHeader';
import { AppNav } from '@/components/Layout/AppNav';
import { StatCard } from './StatCard';
import { FilterChips } from './FilterChips';
import { TaskCard } from './TaskCard';
import { ServiceCallCard } from '@/components/Schedule/ServiceCallCard';
import { AddTaskDialog } from './AddTaskDialog';
import { VoiceTaskButton } from './VoiceTaskInput';
import { EmptyState } from '@/components/common/EmptyState';
import { URGENCY } from '@/theme';
import { urgencyRank } from '@/constants/urgency';
import { useProjectsStore } from '@/store/projectsStore';
import {
  compareTasksByDate,
  compareTasksByUrgency,
  embedMetaInDescription,
  getLocalDateString,
  isTaskForToday,
} from '@/utils/taskMeta';
import type { FilterType, Task, ThemeMode, ServiceCall } from '@/types';
import { useNavigate } from 'react-router-dom';
import { subscribeToPush } from '@/api/push';

type SortMode = 'date' | 'urgency';
const SORT_STORAGE_KEY = 'tm_tasks_sort_mode';

interface Props {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  todayFocusOnly?: boolean;
}

export const TasksScreen = ({ themeMode, onToggleTheme, todayFocusOnly = false }: Props) => {
  const { user, logout } = useAuthStore();
  const { projects } = useProjectsStore();
  const navigate = useNavigate();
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

  const {
    calls,
    fetch: fetchCalls,
    initFromCache: initCallsFromCache,
    markDone: markCallDone,
    markOpen: markCallOpen,
    remove: removeCall,
  } = useScheduleStore();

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

  const [nowTime, setNowTime] = useState(new Date());
  const [sortBy, setSortBy] = useState<SortMode>(() => {
    try {
      const saved = localStorage.getItem(SORT_STORAGE_KEY);
      return saved === 'urgency' ? 'urgency' : 'date';
    } catch {
      return 'date';
    }
  });

  const handleToggleSort = () => {
    setSortBy((prev) => {
      const next: SortMode = prev === 'date' ? 'urgency' : 'date';
      try {
        localStorage.setItem(SORT_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const todayKey = getLocalDateString(nowTime);
  const todayDate = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [todayKey]);

  useEffect(() => {
    initFromCache();
    void fetchTasks();
    if (todayFocusOnly) {
      initCallsFromCache();
      void fetchCalls();
    }
  }, [initFromCache, fetchTasks, todayFocusOnly, initCallsFromCache, fetchCalls]);

  useEffect(() => {
    if (fromCache && error) {
      setSnack('מציג גרסה מקומית - אין חיבור');
    }
  }, [fromCache, error]);

  const counts = useMemo<Record<FilterType, number>>(
    () => ({
      all: tasks.filter((t) => t.status === 'active').length,
      today: tasks.filter((t) => t.status === 'active' && isTaskForToday(t, todayDate)).length,
      urgent: tasks.filter((t) => t.status === 'active' && t.urgency === 'urgent')
        .length,
      done: tasks.filter((t) => t.status === 'done').length,
    }),
    [tasks, todayDate],
  );

  // Build a tree of top-level + subtasks
  const visibleRoots = useMemo(() => {
    const matchesFilter = (t: Task): boolean => {
      switch (filter) {
        case 'all':
          return t.status === 'active';
        case 'today':
          return t.status === 'active' && isTaskForToday(t, todayDate);
        case 'urgent':
          return t.status === 'active' && t.urgency === 'urgent';
        case 'done':
          return t.status === 'done';
      }
    };

    const roots = tasks.filter((t) => !t.parentId && matchesFilter(t));
    return [...roots].sort((a, b) => {
      // For done: completedAt desc
      if (filter === 'done') {
        const ac = a.completedAt ?? a.createdAt ?? '';
        const bc = b.completedAt ?? b.createdAt ?? '';
        return bc.localeCompare(ac);
      }
      return sortBy === 'date'
        ? compareTasksByDate(a, b, todayDate)
        : compareTasksByUrgency(a, b, todayDate);
    });
  }, [tasks, filter, sortBy, todayDate]);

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

  const handleRefresh = async () => {
    clearError();
    void fetchTasks({ silent: true });
    if (todayFocusOnly) {
      void fetchCalls({ silent: true });
    }

    // Diagnostic check & force-sync
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setSnack('התראות Push אינן נתמכות בדפדפן זה');
        return;
      }
      const permission = Notification.permission;
      const reg = await navigator.serviceWorker.ready;
      
      if (permission === 'granted') {
        const success = await subscribeToPush();
        const sub = await reg.pushManager.getSubscription();
        setSnack(`סנכרון התראות: ${success ? 'הצליח' : 'נכשל (שגיאת שרת)'} | רשום: ${sub ? 'כן' : 'לא'}`);
      } else {
        setSnack(`הרשאות התראה: ${permission} | נא לאשר הרשאות במכשיר`);
      }
    } catch (e) {
      setSnack(`שגיאת התראות: ${e instanceof Error ? e.message : 'לא ידוע'}`);
    }
  };

  const handleCallStatusChange = async (c: ServiceCall) => {
    try {
      if (c.status === 'בוצע') {
        await markCallOpen(c.id);
      } else {
        await markCallDone(c.id);
      }
      setSnack('סטטוס קריאה עודכן');
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה');
    }
  };

  const handleCallDelete = async (c: ServiceCall) => {
    if (!window.confirm(`למחוק את קריאה #${c.serviceCallId}?`)) return;
    try {
      await removeCall(c.id);
      setSnack('נמחק');
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה במחיקה');
    }
  };

  const showFullLoading = loading && tasks.length === 0;

  // Today Focus Calculations
  const hours = useMemo(() => Array.from({ length: 13 }, (_, i) => i + 8), []);

  const todayTasks = useMemo(() => {
    return tasks.filter((t) => isTaskForToday(t, todayDate));
  }, [tasks, todayDate]);

  const activeTodayTasks = useMemo(() => {
    return todayTasks.filter(t => t.status === 'active');
  }, [todayTasks]);

  const doneTodayTasks = useMemo(() => {
    return todayTasks.filter(t => t.status === 'done');
  }, [todayTasks]);

  const completedTodayCount = doneTodayTasks.length;
  const activeTodayCount = activeTodayTasks.length;
  const totalTodayTasks = todayTasks.length;
  const completionPercentage = totalTodayTasks > 0 ? Math.round((completedTodayCount / totalTodayTasks) * 100) : 0;

  const unscheduledTasks = useMemo(() => {
    return todayTasks
      .filter((t) => !t.reminder?.enabled || !t.reminder?.time)
      .sort((a, b) => compareTasksByDate(a, b, todayDate));
  }, [todayTasks, todayDate]);

  // משימות פעילות שאינן להיום — מוצגות בטאב היום לפי סדר התאריך כדי שלא "ייעלמו",
  // עם כוכב להוספה מהירה ליום הנוכחי.
  const otherActiveTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status === 'active' && !isTaskForToday(t, todayDate))
      .sort((a, b) => compareTasksByDate(a, b, todayDate));
  }, [tasks, todayDate]);

  const scheduledTasks = useMemo(() => {
    return todayTasks.filter(t => t.reminder?.enabled && t.reminder?.time);
  }, [todayTasks]);

  const completedCallsCount = useMemo(() => {
    return calls.filter(c => c.status === 'בוצע').length;
  }, [calls]);

  const timelineItemsByHour = useMemo(() => {
    const map: Record<number, { tasks: Task[]; calls: ServiceCall[] }> = {};
    hours.forEach(h => {
      map[h] = { tasks: [], calls: [] };
    });

    scheduledTasks.forEach(task => {
      if (task.reminder?.time) {
        let h = parseInt(task.reminder.time.split(':')[0], 10);
        if (isNaN(h)) return;
        if (h < 8) h = 8;
        if (h > 20) h = 20;
        map[h].tasks.push(task);
      }
    });

    calls.forEach(call => {
      if (call.scheduledTime) {
        const startHourStr = call.scheduledTime.split('-')[0]?.trim() || '';
        let h = parseInt(startHourStr.split(':')[0], 10);
        if (isNaN(h)) return;
        if (h < 8) h = 8;
        if (h > 20) h = 20;
        map[h].calls.push(call);
      } else {
        map[8].calls.push(call);
      }
    });

    hours.forEach(h => {
      map[h].tasks.sort((a, b) => {
        const ta = a.reminder?.time || '';
        const tb = b.reminder?.time || '';
        return ta.localeCompare(tb);
      });
      map[h].calls.sort((a, b) => a.order - b.order);
    });

    return map;
  }, [scheduledTasks, calls, hours]);

  if (todayFocusOnly) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
        <AppHeader
          user={user}
          mode={themeMode}
          onToggleMode={onToggleTheme}
          onLogout={handleLogout}
          onRefresh={handleRefresh}
          refreshing={refreshing || loading}
          onAddTask={() => setDialogOpen(true)}
        />
        <AppNav />

        <Container maxWidth="md" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
          {showFullLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '340px minmax(0, 1fr)' },
              gap: { xs: 2, sm: 3 },
              alignItems: 'start',
            }}>
              {/* Column 1: Progress ring, Stats, Unscheduled Tasks */}
              <Stack spacing={{ xs: 2, sm: 3 }} sx={{ minWidth: 0 }}>
                {/* Progress Ring Hero Card */}
                <Card
                  sx={{
                    p: { xs: 2, sm: 3 },
                    borderRadius: 4,
                    position: 'relative',
                    overflow: 'hidden',
                    border: '1px solid rgba(0,224,255,0.25)',
                    boxShadow: '0 8px 32px -12px rgba(0,224,255,0.35)',
                  }}
                >
                  <Box sx={{
                    position: 'absolute',
                    top: '-40px',
                    left: '-40px',
                    width: '120px',
                    height: '120px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(0,224,255,0.15), transparent 70%)',
                    filter: 'blur(20px)',
                    pointerEvents: 'none',
                  }} />

                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'row', sm: 'column' },
                      alignItems: 'center',
                      gap: { xs: 2.5, sm: 3 },
                      width: '100%',
                    }}
                  >
                    {/* SVG progress ring - scaled responsively */}
                    <Box sx={{ position: 'relative', width: { xs: 90, sm: 140 }, height: { xs: 90, sm: 140 }, flexShrink: 0 }}>
                      <svg width="100%" height="100%" viewBox="0 0 140 140" style={{ display: 'block' }}>
                        <circle
                          cx="70"
                          cy="70"
                          r="58"
                          fill="transparent"
                          stroke="rgba(255, 255, 255, 0.05)"
                          strokeWidth="8"
                        />
                        <circle
                          cx="70"
                          cy="70"
                          r="58"
                          fill="transparent"
                          stroke="url(#progressGradient)"
                          strokeWidth="8"
                          strokeDasharray={364.4}
                          strokeDashoffset={364.4 - (364.4 * completionPercentage) / 100}
                          strokeLinecap="round"
                          transform="rotate(-90 70 70)"
                          style={{
                            transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                            filter: 'drop-shadow(0 0 6px rgba(0,224,255,0.65))',
                          }}
                        />
                        <defs>
                          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#00E0FF" />
                            <stop offset="100%" stopColor="#006C8E" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <Box sx={{
                        position: 'absolute',
                        top: 0, left: 0, right: 0, bottom: 0,
                        display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Typography sx={{ fontWeight: 900, lineHeight: 1, fontSize: { xs: '1.25rem', sm: '2.1rem' } }}>
                          {completionPercentage}%
                        </Typography>
                        <Typography color="text.secondary" sx={{ fontWeight: 600, mt: 0.1, fontSize: { xs: '0.65rem', sm: '0.75rem' } }}>
                          הושלם
                        </Typography>
                      </Box>
                    </Box>

                    {/* Stats & Description - column format */}
                    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: { xs: 1, sm: 2 }, width: { xs: 'auto', sm: '100%' }, alignItems: { xs: 'flex-start', sm: 'center' } }}>
                      <Box sx={{ width: '100%', textAlign: { xs: 'right', sm: 'center' } }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.25, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                          הפוקוס שלי היום
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, fontSize: { xs: '0.78rem', sm: '0.875rem' } }}>
                          {totalTodayTasks > 0
                            ? `${completedTodayCount} מתוך ${totalTodayTasks} משימות הושלמו`
                            : 'אין משימות להיום'}
                        </Typography>
                      </Box>

                      {/* Mini-Stats Grid */}
                      <Box sx={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: 1.5,
                        width: '100%',
                        borderTop: '1px solid',
                        borderColor: 'divider',
                        pt: { xs: 1, sm: 2 },
                        textAlign: { xs: 'right', sm: 'center' }
                      }}>
                        <Box>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                            משימות פעילות
                          </Typography>
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#00E0FF', lineHeight: 1.2 }}>
                            {activeTodayCount}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                            קריאות שירות
                          </Typography>
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#4CB38A', lineHeight: 1.2 }}>
                            {completedCallsCount} / {calls.length}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </Card>

                {/* Unscheduled Today's Tasks list */}
                <Card sx={{ p: { xs: 1.75, sm: 2.5 }, borderRadius: 4, minWidth: 0 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <span>📋</span> משימות ללא שעה ({unscheduledTasks.length})
                  </Typography>
                  {unscheduledTasks.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ py: 1.5, textAlign: 'center' }}>
                      כל המשימות להיום משובצות בשעות!
                    </Typography>
                  ) : (
                    <Stack spacing={1.25}>
                      {unscheduledTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onToggleDone={handleToggleDone}
                          onToggleToday={handleToggleToday}
                          onDelete={handleDelete}
                          onEdit={handleEdit}
                        />
                      ))}
                    </Stack>
                  )}
                </Card>

                {/* Other active tasks — not marked for today */}
                {otherActiveTasks.length > 0 && (
                  <Card sx={{ p: { xs: 1.75, sm: 2.5 }, borderRadius: 4, minWidth: 0 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <span>🗂️</span> עוד משימות פעילות ({otherActiveTasks.length})
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                      לחץ על הכוכב ⭐ כדי להוסיף אותן להיום
                    </Typography>
                    <Stack spacing={1.25}>
                      {otherActiveTasks.map(task => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onToggleDone={handleToggleDone}
                          onToggleToday={handleToggleToday}
                          onDelete={handleDelete}
                          onEdit={handleEdit}
                        />
                      ))}
                    </Stack>
                  </Card>
                )}
              </Stack>

              {/* Column 2: Timeline "סדר היום" */}
              <Card sx={{ p: { xs: 1.75, sm: 3 }, borderRadius: 4, minWidth: 0 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>
                  📅 סדר היום שלי
                </Typography>

                <Stack spacing={0} sx={{ position: 'relative' }}>
                  {hours.map(h => {
                    const hourItems = timelineItemsByHour[h];
                    const hourStr = `${h.toString().padStart(2, '0')}:00`;
                    const hasItems = hourItems.tasks.length > 0 || hourItems.calls.length > 0;
                    const isLast = h === 20;

                    const currentHour = nowTime.getHours();
                    const currentMinutes = nowTime.getMinutes();
                    const isCurrentHour = currentHour === h;

                    return (
                      <Box
                        key={h}
                        sx={{
                          position: 'relative',
                          display: 'flex',
                          gap: { xs: 1.5, sm: 3 },
                          minHeight: hasItems ? 90 : 48,
                        }}
                      >
                        {/* Now Time Line Indicator */}
                        {isCurrentHour && (
                          <Box
                            sx={{
                              position: 'absolute',
                              left: 0,
                              right: 0,
                              top: `${(currentMinutes / 60) * 100}%`,
                              borderTop: '2px dashed #E5564E',
                              zIndex: 10,
                              display: 'flex',
                              alignItems: 'center',
                              pointerEvents: 'none',
                            }}
                          >
                            <Box sx={{
                              bgcolor: '#E5564E',
                              color: 'white',
                              px: 0.8,
                              py: 0.2,
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontWeight: 700,
                              mr: 2,
                            }}>
                              עכשיו {currentHour.toString().padStart(2, '0')}:{currentMinutes.toString().padStart(2, '0')}
                            </Box>
                          </Box>
                        )}

                        {/* Time and vertical line connector */}
                        <Stack alignItems="center" sx={{ width: 48, flexShrink: 0, position: 'relative' }}>
                          <Typography
                            variant="caption"
                            sx={{
                              fontWeight: 700,
                              color: isCurrentHour ? 'primary.main' : 'text.secondary',
                              fontSize: '0.8rem',
                            }}
                          >
                            {hourStr}
                          </Typography>
                          <Box sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: isCurrentHour ? 'primary.main' : 'rgba(255,255,255,0.15)',
                            border: isCurrentHour ? '2px solid rgba(0,224,255,0.3)' : 'none',
                            mt: 0.75,
                            zIndex: 1,
                          }} />
                          {!isLast && (
                            <Box sx={{
                              position: 'absolute',
                              top: 24,
                              bottom: -16,
                              width: 2,
                              bgcolor: 'rgba(255,255,255,0.06)',
                              zIndex: 0,
                            }} />
                          )}
                        </Stack>

                        {/* Content Area for scheduled cards */}
                        <Box sx={{ flex: 1, minWidth: 0, pb: 2, mt: 1 }}>
                          {hasItems ? (
                            <Stack spacing={1.5}>
                              {hourItems.calls.map(call => (
                                <ServiceCallCard
                                  key={call.id}
                                  call={call}
                                  onStatusChange={handleCallStatusChange}
                                  onDelete={handleCallDelete}
                                  onEdit={() => navigate('/schedule')}
                                />
                              ))}
                              {hourItems.tasks.map(task => (
                                <TaskCard
                                  key={task.id}
                                  task={task}
                                  onToggleDone={handleToggleDone}
                                  onToggleToday={handleToggleToday}
                                  onDelete={handleDelete}
                                  onEdit={handleEdit}
                                />
                              ))}
                            </Stack>
                          ) : (
                            <Box sx={{ height: 20 }} />
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </Card>
            </Box>
          )}

          {/* Spacer for bottom nav / FAB */}
          <Box sx={{ height: { xs: 144, sm: 96 } }} />
        </Container>

        {/* Floating action buttons container (Voice Input and Add Task FAB) */}
        <Box
          sx={{
            position: 'fixed',
            bottom: { xs: 76, sm: 28 },
            left: { xs: 20, sm: 28 },
            zIndex: (t) => t.zIndex.speedDial,
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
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
            projects={projects}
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
              boxShadow: '0 10px 30px -8px rgba(242,177,61,0.45)',
            }}
            aria-label="הוסף משימה"
          >
            <AddRoundedIcon sx={{ fontSize: 30 }} />
          </Fab>
        </Box>

        <AddTaskDialog
          open={dialogOpen}
          onClose={handleDialogClose}
          allTasks={tasks}
          editingTask={editingTask}
          defaultIsToday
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
  }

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
            color="#00E0FF"
            onClick={() => setFilter('all')}
            active={filter === 'all'}
          />
          <StatCard
            icon={<TodayRoundedIcon />}
            value={counts.today}
            label="להיום"
            color="#F2B13D"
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

        {/* Filters & Sort */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}
        >
          <Box sx={{ minWidth: 0, flex: '1 1 auto' }}>
            <FilterChips current={filter} onChange={setFilter} counts={counts} />
          </Box>
          {filter !== 'done' && (
            <Tooltip title="החלף סדר מיון">
              <Chip
                icon={<SortRoundedIcon sx={{ fontSize: 16 }} />}
                label={sortBy === 'date' ? 'מיון: תאריך' : 'מיון: דחיפות'}
                onClick={handleToggleSort}
                variant="outlined"
                color="primary"
                sx={{
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  height: 34,
                  mb: 1,
                  flexShrink: 0,
                }}
              />
            </Tooltip>
          )}
        </Stack>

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
      <Box
        sx={{
          position: 'fixed',
          bottom: { xs: 76, sm: 28 }, // Elevated bottom position to float above BottomNavigation bar on mobile
          left: { xs: 20, sm: 28 },
          zIndex: (t) => t.zIndex.speedDial,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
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
          projects={projects}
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
            boxShadow: '0 10px 30px -8px rgba(242,177,61,0.45)',
          }}
          aria-label="הוסף משימה"
        >
          <AddRoundedIcon sx={{ fontSize: 30 }} />
        </Fab>
      </Box>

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
