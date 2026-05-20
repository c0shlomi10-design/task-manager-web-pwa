import { useEffect, useState } from 'react';

/**
 * Returns true after `delayMs` milliseconds of `loading` being true.
 * Used to show a cold-start hint after a few seconds.
 */
export const useColdStartHint = (loading: boolean, delayMs = 3000): boolean => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!loading) {
      setShow(false);
      return;
    }
    const id = window.setTimeout(() => setShow(true), delayMs);
    return () => window.clearTimeout(id);
  }, [loading, delayMs]);

  return show;
};
