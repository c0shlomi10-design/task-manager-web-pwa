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
        background:
          'linear-gradient(135deg, #eef0ff 0%, #faf5ff 50%, #fff7ed 100%)',
        py: 4,
      }}
    >
      <Container maxWidth="xs">
        <Fade in timeout={400}>
          <Paper
            sx={{
              p: { xs: 3, sm: 4.5 },
              borderRadius: 4,
              border: 'none',
              boxShadow:
                '0 20px 60px -20px rgba(99, 102, 241, 0.35), 0 8px 24px -10px rgba(99, 102, 241, 0.15)',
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
                  background:
                    'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  color: '#fff',
                  boxShadow: '0 8px 24px -8px rgba(99, 102, 241, 0.6)',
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
