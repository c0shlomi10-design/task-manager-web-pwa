import {
  AppBar,
  Avatar,
  Box,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import type { ThemeMode, User } from '@/types';

interface Props {
  user: User | null;
  mode: ThemeMode;
  onToggleMode: () => void;
  onLogout: () => void;
  onRefresh: () => void;
  refreshing?: boolean;
}

export const AppHeader = ({
  user,
  mode,
  onToggleMode,
  onLogout,
  onRefresh,
  refreshing,
}: Props) => {
  const initial = (user?.display_name ?? user?.email ?? '?')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <AppBar position="sticky">
      <Toolbar sx={{ gap: 1, minHeight: { xs: 60, sm: 68 } }}>
        {/* Right side in RTL */}
        <Stack direction="row" alignItems="center" spacing={1.2} sx={{ flex: 1 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2,
              background:
                'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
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

        {/* Left side in RTL */}
        <Stack direction="row" alignItems="center" spacing={0.5}>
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
            }}
          >
            {initial}
          </Avatar>
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
