import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Paper,
  Tabs,
  Tab,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ChecklistRoundedIcon from '@mui/icons-material/ChecklistRounded';
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Top-level navigation between the two main screens.
 * - Desktop (>= md): horizontal tabs under the AppHeader.
 * - Mobile (< md): fixed BottomNavigation pinned to the bottom of the viewport.
 *
 * The bottom nav adds 64px of bottom padding via a spacer in the host pages
 * (they already have a 96px FAB spacer, which leaves room).
 */

const ROUTES = ['/tasks', '/schedule'] as const;
type RouteValue = (typeof ROUTES)[number];

export const AppNav = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const current: RouteValue = location.pathname.startsWith('/schedule')
    ? '/schedule'
    : '/tasks';

  if (isMobile) {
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
          }}
        >
          <BottomNavigation
            value={current}
            onChange={(_, v: RouteValue) => navigate(v)}
            showLabels
          >
            <BottomNavigationAction
              value="/tasks"
              label="משימות"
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
  }

  return (
    <Paper square elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Tabs
        value={current}
        onChange={(_, v: RouteValue) => navigate(v)}
        centered
        sx={{ minHeight: 48 }}
      >
        <Tab
          value="/tasks"
          label="משימות"
          icon={<ChecklistRoundedIcon />}
          iconPosition="start"
          sx={{ minHeight: 48 }}
        />
        <Tab
          value="/schedule"
          label="לוח יומי"
          icon={<EventNoteRoundedIcon />}
          iconPosition="start"
          sx={{ minHeight: 48 }}
        />
      </Tabs>
    </Paper>
  );
};
