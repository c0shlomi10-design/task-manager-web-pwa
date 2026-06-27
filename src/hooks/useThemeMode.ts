import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from '@/types';

const KEY = 'tm_theme_mode';

const readMode = (): ThemeMode => {
  const stored = localStorage.getItem(KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  // ברירת מחדל: כהה ("פוקוס היום")
  return 'dark';
};

export const useThemeMode = (): {
  mode: ThemeMode;
  toggle: () => void;
} => {
  const [mode, setMode] = useState<ThemeMode>(readMode);

  useEffect(() => {
    localStorage.setItem(KEY, mode);
  }, [mode]);

  const toggle = useCallback(() => {
    setMode((m) => (m === 'light' ? 'dark' : 'light'));
  }, []);

  return { mode, toggle };
};
