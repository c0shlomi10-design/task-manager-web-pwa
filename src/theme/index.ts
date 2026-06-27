import { createTheme, type Theme, alpha } from '@mui/material/styles';
import type { ThemeMode } from '@/types';

export const URGENCY = {
  urgent: '#E5564E',
  medium: '#D99A3A',
  low: '#4CB38A',
} as const;

// גרדיאנט המבטא של "פוקוס היום" — נקודת שליטה אחת
export const ACCENT_GRADIENT = 'linear-gradient(150deg, #6F9BFF 0%, #4A6FE0 100%)';
export const ACCENT_GRADIENT_HOVER =
  'linear-gradient(150deg, #5d8cff 0%, #3a5fd4 100%)';

const fontStack = `'Heebo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;

export const buildTheme = (mode: ThemeMode): Theme =>
  createTheme({
    direction: 'rtl',
    palette: {
      mode,
      primary: {
        main: '#6F9BFF',
        light: '#A8C1FF',
        dark: '#4A6FE0',
        contrastText: '#06122e',
      },
      secondary: {
        main: '#A8C1FF',
        contrastText: '#06122e',
      },
      success: { main: URGENCY.low },
      warning: { main: URGENCY.medium },
      error: { main: URGENCY.urgent },
      background:
        mode === 'light'
          ? { default: '#f5f7ff', paper: '#ffffff' }
          : { default: '#0A0D17', paper: '#121624' },
      text:
        mode === 'light'
          ? { primary: '#1a1d2e', secondary: '#5b6072' }
          : { primary: '#EEF1F8', secondary: '#8B93AB' },
      divider:
        mode === 'light'
          ? alpha('#1a1d2e', 0.08)
          : 'rgba(255,255,255,0.06)',
    },
    shape: { borderRadius: 14 },
    typography: {
      fontFamily: fontStack,
      h4: { fontWeight: 700, letterSpacing: '-0.5px' },
      h5: { fontWeight: 700, letterSpacing: '-0.3px' },
      h6: { fontWeight: 600 },
      button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
      body1: { fontSize: '0.95rem' },
      body2: { fontSize: '0.875rem' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            fontFamily: fontStack,
          },
        },
      },
      MuiAppBar: {
        defaultProps: { elevation: 0, color: 'transparent' },
        styleOverrides: {
          root: ({ theme }) => ({
            backdropFilter: 'saturate(180%) blur(12px)',
            backgroundColor:
              theme.palette.mode === 'light'
                ? alpha('#ffffff', 0.85)
                : alpha('#121624', 0.85),
            borderBottom: `1px solid ${theme.palette.divider}`,
          }),
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundImage: 'none',
            border: `1px solid ${theme.palette.divider}`,
          }),
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            transition: 'box-shadow 0.18s ease, transform 0.18s ease',
            '&:hover': {
              boxShadow:
                theme.palette.mode === 'light'
                  ? '0 6px 24px -8px rgba(99, 102, 241, 0.18)'
                  : '0 6px 24px -8px rgba(0,0,0,0.5)',
            },
          }),
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 12, paddingInline: 18, paddingBlock: 9 },
          containedPrimary: {
            background: ACCENT_GRADIENT,
            color: '#06122e',
            fontWeight: 800,
            '&:hover': { background: ACCENT_GRADIENT_HOVER },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 500, borderRadius: 10 },
        },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined', size: 'medium' },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 12 },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 18 },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: { fontFamily: fontStack, fontSize: '0.78rem' },
        },
      },
      MuiFab: {
        styleOverrides: {
          primary: {
            background: ACCENT_GRADIENT,
            color: '#06122e',
            '&:hover': { background: ACCENT_GRADIENT_HOVER },
          },
        },
      },
    },
  });
