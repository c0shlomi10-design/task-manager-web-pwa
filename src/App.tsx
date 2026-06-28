import { useEffect, useMemo } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Snackbar, Alert } from '@mui/material';
import { LoginScreen } from '@/components/Login/LoginScreen';
import { TasksScreen } from '@/components/Tasks/TasksScreen';
import { SchedulePage } from '@/components/Schedule/SchedulePage';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { useAuthStore } from '@/store/authStore';
import { useThemeMode } from '@/hooks/useThemeMode';
import { buildTheme } from '@/theme';
import { useRegisterSW } from 'virtual:pwa-register/react';

const RootRedirect = () => {
  const { isAuthenticated, isInitialized } = useAuthStore();
  if (!isInitialized) return null;
  return <Navigate to={isAuthenticated ? '/today' : '/login'} replace />;
};

const AuthBridge = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const handler = () => navigate('/login', { replace: true });
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, [navigate]);
  return null;
};

export const App = () => {
  const { mode, toggle } = useThemeMode();
  const { initialize } = useAuthStore();
  const theme = useMemo(() => buildTheme(mode), [mode]);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(url) {
      // eslint-disable-next-line no-console
      console.log('SW registered:', url);
    },
    onRegisterError(err) {
      console.warn('SW registration error:', err);
    },
  });

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthBridge />
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginScreen />} />
        <Route
          path="/today"
          element={
            <ProtectedRoute>
              <TasksScreen themeMode={mode} onToggleTheme={toggle} todayFocusOnly={true} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks"
          element={
            <ProtectedRoute>
              <TasksScreen themeMode={mode} onToggleTheme={toggle} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/schedule"
          element={
            <ProtectedRoute>
              <SchedulePage themeMode={mode} onToggleTheme={toggle} />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<RootRedirect />} />
      </Routes>

      <Snackbar
        open={needRefresh}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity="info"
          variant="filled"
          action={
            <button
              onClick={() => updateServiceWorker(true)}
              style={{
                background: 'transparent',
                border: '1px solid white',
                color: 'white',
                padding: '4px 10px',
                borderRadius: 6,
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontWeight: 600,
              }}
            >
              עדכן
            </button>
          }
          onClose={() => setNeedRefresh(false)}
          sx={{ borderRadius: 2 }}
        >
          גרסה חדשה זמינה
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};
