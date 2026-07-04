import {
  AppBar,
  Avatar,
  Box,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  Tabs,
  Tab,
  Button,
  useMediaQuery,
} from '@mui/material';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded';
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded';
import { useNavigate, useLocation } from 'react-router-dom';
import { ACCENT_GRADIENT } from '@/theme';
import type { ThemeMode, User } from '@/types';

interface Props {
  user: User | null;
  mode: ThemeMode;
  onToggleMode: () => void;
  onLogout: () => void;
  onRefresh: () => void;
  refreshing?: boolean;
  onAddTask?: () => void;
}

export const AppHeader = ({
  user,
  mode,
  onToggleMode,
  onLogout,
  onRefresh,
  refreshing,
  onAddTask,
}: Props) => {
  const isDesktop = useMediaQuery('(min-width:760px)');
  const navigate = useNavigate();
  const location = useLocation();

  const current = location.pathname.startsWith('/schedule')
    ? '/schedule'
    : location.pathname.startsWith('/tasks')
      ? '/tasks'
      : '/today';

  const initial = (user?.display_name ?? user?.email ?? '?')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <AppBar position="sticky">
      <Toolbar sx={{ gap: 1, minHeight: { xs: 60, sm: 68 } }}>
        {/* Right side in RTL: Logo & App Title */}
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.2}
          sx={{ flex: isDesktop ? '0 0 auto' : 1 }}
        >
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '13px',
              background: ACCENT_GRADIENT,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#241a04',
            }}
          >
            <TaskAltRoundedIcon fontSize="small" />
          </Box>
          <Box>
            <Typography
              variant="h6"
              sx={{ fontWeight: 700, lineHeight: 1.1 }}
            >
              מנהל משימות
            </Typography>
            {user && (
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', display: 'block' }}
              >
                שלום, {user.display_name || user.email}
              </Typography>
            )}
          </Box>
        </Stack>

        {/* Center: Desktop Navigation Tabs (Visible on screens >= 760px) */}
        {isDesktop && (
          <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            <Tabs
              value={current}
              onChange={(_, v) => navigate(v)}
              sx={{
                minHeight: 48,
                '& .MuiTabs-indicator': {
                  background: ACCENT_GRADIENT,
                  height: 3,
                  borderRadius: '3px 3px 0 0',
                },
              }}
            >
              <Tab
                value="/today"
                label="היום"
                icon={<TodayRoundedIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
                sx={{ minHeight: 48, fontWeight: 700 }}
              />
              <Tab
                value="/tasks"
                label="כל המשימות"
                icon={<ChecklistRoundedIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
                sx={{ minHeight: 48, fontWeight: 700 }}
              />
              <Tab
                value="/schedule"
                label="לוח יומי"
                icon={<EventNoteRoundedIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
                sx={{ minHeight: 48, fontWeight: 700 }}
              />
            </Tabs>
          </Box>
        )}

        {/* Left side in RTL: Actions and User Avatar */}
        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
          {isDesktop && onAddTask && (
            <Button
              variant="contained"
              onClick={onAddTask}
              startIcon={<AddRoundedIcon />}
              sx={{
                mr: 1,
                borderRadius: '12px',
                px: 2,
                height: 38,
                background: ACCENT_GRADIENT,
                color: '#241a04',
                fontWeight: 700,
                boxShadow: '0 4px 12px -2px rgba(242,177,61,0.35)',
                '&:hover': {
                  background: ACCENT_GRADIENT,
                  opacity: 0.9,
                },
              }}
            >
              משימה
            </Button>
          )}

          <Tooltip title="רענן">
            <span>
              <IconButton
                onClick={onRefresh}
                disabled={refreshing}
                size="medium"
              >
                <RefreshRoundedIcon
                  sx={{
                    animation: refreshing
                      ? 'spin 0.9s linear infinite'
                      : 'none',
                    '@keyframes spin': {
                      from: { transform: 'rotate(0deg)' },
                      to: { transform: 'rotate(-360deg)' },
                    },
                  }}
                />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title={mode === 'light' ? 'מצב כהה' : 'מצב בהיר'}>
            <IconButton onClick={onToggleMode} size="medium">
              {mode === 'light' ? (
                <DarkModeRoundedIcon />
              ) : (
                <LightModeRoundedIcon />
              )}
            </IconButton>
          </Tooltip>

          <Tooltip title="התנתק">
            <IconButton onClick={onLogout} size="medium" color="error">
              <LogoutRoundedIcon />
            </IconButton>
          </Tooltip>

          <Avatar
            sx={{
              ml: 0.5,
              width: 36,
              height: 36,
              bgcolor: 'primary.main',
              fontWeight: 700,
              fontSize: 16,
              color: '#241a04',
            }}
          >
            {initial}
          </Avatar>
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
