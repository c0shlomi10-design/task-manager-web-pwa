import { useEffect, useRef, useState } from 'react';
import { useTasksStore } from '@/store/tasksStore';
import { updateReminder } from '@/api/tasks';
import type { Task } from '@/types';
import { splitDescriptionAndMeta } from '@/utils/taskMeta';

/**
 * Local in-page reminder engine.
 *
 * LIMITATIONS:
 * - This only fires `new Notification(...)` while the PWA tab is open.
 * - True background push (closed tab / phone locked) requires Firebase Cloud
 *   Messaging + VAPID + a service-worker push handler. That is intentionally
 *   NOT wired up here — we kept the scope narrow per the spec.
 * - The engine checks every minute on the minute boundary and matches
 *   reminder.time === current HH:MM.
 *
 * Behavior:
 * - On mount, ask the browser for Notification permission if it is still
 *   'default'. We only ask once per session via the `permissionAsked` flag.
 * - For each task with `reminder.enabled` and matching time, fire a system
 *   notification + emit an in-app event (consumed by the parent for an
 *   MUI Snackbar).
 * - To prevent duplicate fires for the same minute we record `lastNotified`
 *   locally and also push it to the backend (fire-and-forget).
 * - If `repeatDaily` is false, we skip once we already notified for today.
 */

export interface FiredReminder {
  taskId: string;
  title: string;
  project?: string;
  time: string;
  firedAt: string;
}

interface UseReminderEngineResult {
  fired: FiredReminder | null;
  clearFired: () => void;
  permissionState: NotificationPermission | 'unsupported';
  shouldAskPermission: boolean;
  requestPermission: () => Promise<void>;
  dismissPermissionPrompt: () => void;
}

const SESSION_ASKED_KEY = 'tm_notif_permission_asked';
const TICK_INTERVAL_MS = 60_000;

const supportsNotifications =
  typeof window !== 'undefined' && 'Notification' in window;

const pad = (n: number): string => n.toString().padStart(2, '0');

const currentHHMM = (): string => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const todayDateStr = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const isoNow = (): string => new Date().toISOString();

export const useReminderEngine = (): UseReminderEngineResult => {
  const [fired, setFired] = useState<FiredReminder | null>(null);
  const [permissionState, setPermissionState] = useState<
    NotificationPermission | 'unsupported'
  >(supportsNotifications ? Notification.permission : 'unsupported');
  const [shouldAskPermission, setShouldAskPermission] = useState(false);

  // Track which task+minute we already fired in this tab to dedupe even
  // when lastNotified hasn't been persisted yet.
  const firedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!supportsNotifications) return;
    if (Notification.permission === 'default') {
      const alreadyAsked =
        sessionStorage.getItem(SESSION_ASKED_KEY) === '1';
      if (!alreadyAsked) {
        setShouldAskPermission(true);
      }
    }
  }, []);

  const requestPermission = async (): Promise<void> => {
    if (!supportsNotifications) return;
    try {
      const p = await Notification.requestPermission();
      setPermissionState(p);
    } catch {
      // ignore
    } finally {
      sessionStorage.setItem(SESSION_ASKED_KEY, '1');
      setShouldAskPermission(false);
    }
  };

  const dismissPermissionPrompt = () => {
    sessionStorage.setItem(SESSION_ASKED_KEY, '1');
    setShouldAskPermission(false);
  };

  useEffect(() => {
    let intervalId: number | undefined;
    let timeoutId: number | undefined;
    let cancelled = false;

    const check = () => {
      if (cancelled) return;
      const tasks = useTasksStore.getState().tasks;
      const nowHHMM = currentHHMM();
      const today = todayDateStr();
      tasks.forEach((task: Task) => {
        const r = task.reminder;
        if (!r || !r.enabled || !r.time) return;
        if (r.time !== nowHHMM) return;
        if (task.status === 'done') return;

        const { meta } = splitDescriptionAndMeta(task.description);
        const currentDt = new Date();
        const todayDayOfWeek = currentDt.getDay(); // 0 is Sunday, 1 is Monday...

        if (meta) {
          if (meta.date) {
            if (meta.date !== today) return;
          } else if (meta.daysOfWeek && meta.daysOfWeek.length > 0) {
            if (!meta.daysOfWeek.includes(todayDayOfWeek)) return;
          }
        }

        const dedupeKey = `${task.id}@${today}@${nowHHMM}`;
        if (firedKeysRef.current.has(dedupeKey)) return;

        // Already notified today? Skip unless repeating.
        const isRepeating = r.repeatDaily || (meta?.daysOfWeek && meta.daysOfWeek.length > 0);
        if (
          r.lastNotified &&
          typeof r.lastNotified === 'string' &&
          r.lastNotified.startsWith(today) &&
          !isRepeating
        ) {
          firedKeysRef.current.add(dedupeKey);
          return;
        }

        firedKeysRef.current.add(dedupeKey);

        // Fire the system notification (best-effort).
        if (
          supportsNotifications &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(task.title, {
              body: `התראה${task.project ? ` - ${task.project}` : ''}`,
              icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
              tag: `reminder-${task.id}`,
            });
          } catch {
            // some browsers throw if called too rapidly — ignore
          }
        }

        // Surface an in-app snackbar via state.
        const firedTimeStr = isoNow();
        setFired({
          taskId: task.id,
          title: task.title,
          project: task.project,
          time: r.time,
          firedAt: firedTimeStr,
        });

        // Persist lastNotified back to the server (fire-and-forget).
        const nextReminder = {
          enabled: r.enabled,
          time: r.time,
          repeatDaily: r.repeatDaily,
          lastNotified: firedTimeStr,
        };
        void updateReminder(task.id, nextReminder).catch(() => {
          // ignore — the local dedupe key prevents a duplicate this minute
        });
      });
    };

    // Align first run to the next HH:MM:00 boundary so checks line up with
    // the wall clock (reminders are minute-precise).
    const now = new Date();
    const msToNextMinute =
      (60 - now.getSeconds()) * 1000 - now.getMilliseconds();

    timeoutId = window.setTimeout(() => {
      check();
      intervalId = window.setInterval(check, TICK_INTERVAL_MS);
    }, msToNextMinute);

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, []);

  return {
    fired,
    clearFired: () => setFired(null),
    permissionState,
    shouldAskPermission,
    requestPermission,
    dismissPermissionPrompt,
  };
};
