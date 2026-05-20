import { createTheme, type Theme, alpha } from '@mui/material/styles';
import type { ThemeMode } from '@/types';

export const URGENCY = {
  urgent: '#ef4444',
  medium: '#f59e0b',
  low: '#10b981',
} as const;

const fontStack = `'Heebo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;

export const buildTheme = (mode: ThemeMode): Theme =>
  createTheme({
    direction: 'rtl',
    palette: {
      mode,
      primary: {
        main: '#6366f1',
        light: '#8b8df3',
        dark: '#4f51d8',
        contrastText: '#fff',
      },
      secondary: {
        main: '#8b5cf6',
        contrastText: '#fff',
      },
      success: { main: URGENCY.low },
      warning: { main: URGENCY.medium },
      error: { main: URGENCY.urgent },
      background:
        mode === 'light'
          ? { default: '#f5f7ff', paper: '#ffffff' }
          : { default: '#0f1024', paper: '#1a1c3a' },
      text:
        mode === 'light'
          ? { primary: '#1a1d2e', secondary: '#5b6072' }
          : { primary: '#f3f4ff', secondary: '#a8acc4' },
      divider:
        mode === 'light'
          ? alpha('#1a1d2e', 0.08)
          : alpha('#ffffff', 0.1),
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
                : alpha('#1a1c3a', 0.85),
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
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            '&:hover': {
              background:
                'linear-gradient(135deg, #5253e6 0%, #7c4ee8 100%)',
            },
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
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            '&:hover': {
              background:
                'linear-gradient(135deg, #5253e6 0%, #7c4ee8 100%)',
            },
          },
        },
      },
    },
  });
