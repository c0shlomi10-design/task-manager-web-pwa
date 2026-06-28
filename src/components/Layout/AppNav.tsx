import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Paper,
  useMediaQuery,
} from '@mui/material';
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded';
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Top-level navigation between screens for mobile devices.
 * - Mobile (< 760px): fixed BottomNavigation pinned to the bottom.
 * - Desktop (>= 760px): navigation is integrated into AppHeader; returns null.
 */

const ROUTES = ['/today', '/tasks', '/schedule'] as const;
type RouteValue = (typeof ROUTES)[number];

export const AppNav = () => {
  const isMobile = useMediaQuery('(max-width:759px)');
  const navigate = useNavigate();
  const location = useLocation();
  
  const current: RouteValue = location.pathname.startsWith('/schedule')
    ? '/schedule'
    : location.pathname.startsWith('/tasks')
      ? '/tasks'
      : '/today';

  if (!isMobile) {
    return null;
  }

  return (
    <>
      <Paper
        elevation={4}
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: (t) => t.zIndex.appBar,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          backgroundImage: 'none',
          bgcolor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <BottomNavigation
          value={current}
          onChange={(_, v: RouteValue) => navigate(v)}
          showLabels
          sx={{
            height: 60,
            '& .Mui-selected': {
              color: 'primary.main',
              '& .MuiSvgIcon-root': {
                color: 'primary.main',
              },
            },
          }}
        >
          <BottomNavigationAction
            value="/today"
            label="היום"
            icon={<TodayRoundedIcon />}
          />
          <BottomNavigationAction
            value="/tasks"
            label="כל המשימות"
            icon={<ChecklistRoundedIcon />}
          />
          <BottomNavigationAction
            value="/schedule"
            label="לוח יומי"
            icon={<EventNoteRoundedIcon />}
          />
        </BottomNavigation>
      </Paper>
      {/* Spacer to keep content above the bottom nav */}
      <Box sx={{ height: 64 }} />
    </>
  );
};
