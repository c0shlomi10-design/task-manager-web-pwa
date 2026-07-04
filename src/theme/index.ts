import { createTheme, type Theme, alpha } from '@mui/material/styles';
import type { ThemeMode } from '@/types';

export const URGENCY = {
  urgent: '#E5564E',
  medium: '#D9A03A',
  low: '#2FB39A',
} as const;

// פלטת זהב-טורקיז (בהשראת "מלכת מצרים") — זהב עשיר + טורקיז זוהר
export const TURQUOISE = '#00E0FF';
export const TURQUOISE_LIGHT = '#80EFFF';
export const TURQUOISE_DARK = '#006C8E';
// זהב מתכתי — גוונות ענבר-ברונזה עמוקים, לא צהוב שטוח
export const GOLD = '#F2B13D';
export const GOLD_LIGHT = '#FDEBCB';
export const GOLD_DARK = '#BD8646';

// גרדיאנט המבטא — זהב מתכתי עם ברק (כפתורים ראשיים, FAB).
// חשוב: בלי מיקומי 0%/100% מפורשים — תוסף ה-RTL של stylis הופך אחוזים
// בגרדיאנטים והופך את הכפתור לצבע אחיד.
export const ACCENT_GRADIENT =
  'linear-gradient(160deg, #FDEBCB, #F2B13D 45%, #BD8646)';
export const ACCENT_GRADIENT_HOVER =
  'linear-gradient(160deg, #fcdcb0, #e0a02f 45%, #a87337)';
// גרדיאנט טורקיז זוהר (טבעת התקדמות, הדגשות)
export const TURQUOISE_GRADIENT = 'linear-gradient(150deg, #00E0FF, #006C8E)';

const fontStack = `'Heebo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;

export const buildTheme = (mode: ThemeMode): Theme =>
  createTheme({
    direction: 'rtl',
    palette: {
      mode,
      // זהב מלכותי — הצבע הראשי (כפתורים, FAB)
      primary: {
        main: GOLD,
        light: GOLD_LIGHT,
        dark: GOLD_DARK,
        contrastText: '#241a04',
      },
      // טורקיז זוהר — הצבע המשני (הדגשות, קישורים)
      secondary: {
        main: TURQUOISE,
        light: TURQUOISE_LIGHT,
        dark: TURQUOISE_DARK,
        contrastText: '#04262c',
      },
      success: { main: URGENCY.low },
      warning: { main: URGENCY.medium },
      error: { main: URGENCY.urgent },
      // רקע כהה בגוון טורקיז-פחם (קריר) — הזהב בולט עליו והטורקיז "חי" בו
      background:
        mode === 'light'
          ? { default: '#F4F9F8', paper: '#ffffff' }
          : { default: '#0A0F10', paper: '#111719' },
      text:
        mode === 'light'
          ? { primary: '#1A2426', secondary: '#5A6B69' }
          : { primary: '#EDF4F2', secondary: '#92A7A5' },
      divider:
        mode === 'light'
          ? alpha('#1A2426', 0.08)
          : 'rgba(140, 210, 220, 0.08)',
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
          // color-scheme מיישר את הווידג'טים הילידיים (אייקוני שעון/לוח־שנה
          // בשדות time/date) עם מצב התצוגה — בלעדיו הם שחורים על רקע כהה.
          ':root': { colorScheme: mode },
          // רשת ביטחון: אם רכיב כלשהו רחב מדי במובייל, גלילה אופקית
          // תיחסם במקום לגלוש ולחתוך את ההדר בקצה המסך.
          'html, body': { overflowX: 'hidden' },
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
                : alpha('#111719', 0.85),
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
                  ? '0 6px 24px -8px rgba(217, 174, 62, 0.28)'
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
            color: '#241a04',
            fontWeight: 800,
            '&:hover': { background: ACCENT_GRADIENT_HOVER },
            '&.Mui-disabled': {
              background: 'rgba(255, 255, 255, 0.08)',
              color: 'rgba(255, 255, 255, 0.3)',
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
            background: ACCENT_GRADIENT,
            color: '#241a04',
            '&:hover': { background: ACCENT_GRADIENT_HOVER },
          },
        },
      },
    },
  });
