import { useEffect, useState, type FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  Fade,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useColdStartHint } from '@/hooks/useColdStartHint';
import { ACCENT_GRADIENT } from '@/theme';

interface LocationState {
  from?: { pathname: string };
}

export const LoginScreen = () => {
  const { login, loading, error, clearError, isAuthenticated } =
    useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const showColdHint = useColdStartHint(loading, 3000);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => () => clearError(), [clearError]);

  if (isAuthenticated) {
    return <Navigate to="/tasks" replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await login(email, password);
      const state = location.state as LocationState | null;
      const dest = state?.from?.pathname ?? '/tasks';
      navigate(dest, { replace: true });
    } catch {
      // error displayed via store
    }
  };

  const disabled = loading || !email.trim() || !password.trim();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        background: '#0A0D17',
        py: 4,
        position: 'relative',
        overflow: 'hidden',
        // Orbs
        '&::before': {
          content: '""',
          position: 'absolute',
          top: '-20%',
          right: '-15%',
          width: '55vw',
          height: '55vw',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(111,155,255,0.18), transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none',
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          bottom: '-25%',
          left: '-20%',
          width: '60vw',
          height: '60vw',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(74,111,224,0.14), transparent 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="xs" sx={{ position: 'relative', zIndex: 1 }}>
        <Fade in timeout={400}>
          <Paper
            sx={{
              p: { xs: 3, sm: 4.5 },
              borderRadius: 4,
              border: '1px solid rgba(255,255,255,0.06)',
              bgcolor: 'rgba(18,22,36,0.85)',
              backdropFilter: 'blur(16px)',
              boxShadow:
                '0 20px 60px -20px rgba(0,0,0,0.6), 0 8px 24px -10px rgba(111,155,255,0.12)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {loading && (
              <LinearProgress
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                }}
              />
            )}

            <Stack spacing={2.5} alignItems="center" sx={{ mb: 3 }}>
              <Box
                sx={{
                  width: 64,
                  height: 64,
                  borderRadius: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: ACCENT_GRADIENT,
                  color: '#06122e',
                  boxShadow: '0 8px 24px -8px rgba(111,155,255,0.4)',
                }}
              >
                <TaskAltRoundedIcon sx={{ fontSize: 36 }} />
              </Box>

              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                  ברוך הבא
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  התחבר כדי לנהל את המשימות שלך
                </Typography>
              </Box>
            </Stack>

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Stack spacing={2}>
                <TextField
                  label="אימייל"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  fullWidth
                  required
                  autoFocus
                  disabled={loading}
                  dir="ltr"
                  inputProps={{ style: { textAlign: 'left' } }}
                />
                <TextField
                  label="סיסמה"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  fullWidth
                  required
                  disabled={loading}
                  dir="ltr"
                  inputProps={{ style: { textAlign: 'left' } }}
                />

                {error && (
                  <Alert
                    severity="error"
                    onClose={clearError}
                    sx={{ borderRadius: 2 }}
                  >
                    {error}
                  </Alert>
                )}

                {showColdHint && loading && (
                  <Alert severity="info" sx={{ borderRadius: 2 }}>
                    מתחבר... (עד דקה בפעם הראשונה - השרת מתעורר משינה)
                  </Alert>
                )}

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={disabled}
                  fullWidth
                  sx={{ py: 1.4, fontSize: '1rem' }}
                >
                  {loading ? 'מתחבר...' : 'התחבר'}
                </Button>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  align="center"
                  sx={{ mt: 1 }}
                >
                  אין משתמש? הירשם באפליקציה השולחנית
                </Typography>
              </Stack>
            </Box>
          </Paper>
        </Fade>

        <Typography
          variant="caption"
          color="text.secondary"
          align="center"
          sx={{ display: 'block', mt: 3 }}
        >
          מנהל משימות PWA · v1.0
        </Typography>
      </Container>
    </Box>
  );
};
