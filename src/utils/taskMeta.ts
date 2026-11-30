import { urgencyRank } from '@/constants/urgency';
import type { Task } from '@/types';

export interface TaskScheduleMeta {
  date?: string | null; // YYYY-MM-DD
  daysOfWeek?: number[] | null; // 0-6 (0=Sunday, 1=Monday, etc.)
}

// מזהה כל בלוק [meta:{...}] (גם מספר בלוקים, גם בלי \n\n לפניו).
// non-greedy על אובייקט ה-JSON; arrays משתמשים ב-[] ולא ב-{} אז ה-} הראשון סוגר.
const META_RE = /\s*\[meta:(\{.*?\})\]/gs;

export function getLocalDateString(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function splitDescriptionAndMeta(desc: string | undefined): {
  description: string;
  meta: TaskScheduleMeta | null;
} {
  if (!desc) return { description: '', meta: null };
  const matches = [...desc.matchAll(META_RE)];
  let meta: TaskScheduleMeta | null = null;
  // משתמשים ב-meta האחרון התקין (העדכון האחרון)
  for (let i = matches.length - 1; i >= 0; i--) {
    try {
      meta = JSON.parse(matches[i][1]);
      break;
    } catch {
      // ignore malformed block
    }
  }
  const description = desc.replace(META_RE, '').trim();
  return { description, meta };
}

export function embedMetaInDescription(desc: string | undefined, meta: TaskScheduleMeta | null): string {
  // מסירים meta קיים תחילה כדי שלא יצטברו כפילויות בעריכה חוזרת
  const baseDesc = (desc ?? '').replace(META_RE, '').trim();
  if (!meta || (!meta.date && !meta.daysOfWeek?.length)) {
    return baseDesc;
  }
  return `${baseDesc}${baseDesc ? '\n\n' : ''}[meta:${JSON.stringify(meta)}]`;
}

/**
 * בודק האם המשימה מתוזמנת להיום לפי הגדרות התאריך/חזרה שלה
 * (חד-פעמי לתאריך של היום, חזרה יומית, או חזרה שבועית ביום הנוכחי).
 */
export function isTaskScheduledForToday(task: Task, now: Date = new Date()): boolean {
  if (!task.reminder?.enabled) return false;

  const { meta } = splitDescriptionAndMeta(task.description);
  const todayStr = getLocalDateString(now);

  if (meta?.date) {
    return meta.date === todayStr;
  }

  if (task.reminder.repeatDaily) {
    return true;
  }

  if (meta?.daysOfWeek && meta.daysOfWeek.length > 0) {
    return meta.daysOfWeek.includes(now.getDay());
  }

  return false;
}

/**
 * האם המשימה שייכת להיום — סומנה ידנית "להיום" או שתאריך המשימה הוא היום.
 */
export function isTaskForToday(task: Task, now: Date = new Date()): boolean {
  return Boolean(task.isToday) || isTaskScheduledForToday(task, now);
}

/**
 * מחזיר מפתח מיון כרונולוגי בפורמט "YYYY-MM-DD HH:MM" עבור משימה עם תזמון,
 * או null אם אין לה תאריך/התראה פעילה.
 */
export function getTaskSortDateTime(task: Task, now: Date = new Date()): string | null {
  if (!task.reminder?.enabled) return null;

  const { meta } = splitDescriptionAndMeta(task.description);
  const todayStr = getLocalDateString(now);
  const time = task.reminder.time || '23:59';

  if (meta?.date) {
    return `${meta.date} ${time}`;
  }

  if (task.reminder.repeatDaily) {
    return `${todayStr} ${time}`;
  }

  if (meta?.daysOfWeek && meta.daysOfWeek.length > 0) {
    const todayDow = now.getDay();
    let minDiff = 7;
    for (const dow of meta.daysOfWeek) {
      const diff = (dow - todayDow + 7) % 7;
      if (diff < minDiff) minDiff = diff;
    }
    const nextDate = new Date(now);
    nextDate.setDate(now.getDate() + minDiff);
    return `${getLocalDateString(nextDate)} ${time}`;
  }

  if (task.reminder.time) {
    return `${todayStr} ${task.reminder.time}`;
  }

  return null;
}

/**
 * מיון משימות לפי תאריך ושעה (מהקרוב לרחוק):
 * משימות עם תאריך (ומשימות להיום) מופיעות ראשונות בסדר כרונולוגי,
 * ואחריהן משימות ללא תאריך לפי דחיפות ותאריך יצירה.
 */
export function compareTasksByDate(a: Task, b: Task, now: Date = new Date()): number {
  const todayStr = getLocalDateString(now);
  const ka = getTaskSortDateTime(a, now) ?? (a.isToday ? `${todayStr} 99:99` : null);
  const kb = getTaskSortDateTime(b, now) ?? (b.isToday ? `${todayStr} 99:99` : null);

  if (ka && kb) {
    const cmp = ka.localeCompare(kb);
    if (cmp !== 0) return cmp;
  } else if (ka) {
    return -1;
  } else if (kb) {
    return 1;
  }

  const ur = urgencyRank(a.urgency) - urgencyRank(b.urgency);
  if (ur !== 0) return ur;
  if (a.isToday !== b.isToday) return a.isToday ? -1 : 1;
  return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
}

/**
 * מיון משימות לפי דחיפות (דחוף -> בינוני -> נמוך),
 * ולאחר מכן להיום, תאריך ושעה, ותאריך יצירה.
 */
export function compareTasksByUrgency(a: Task, b: Task, now: Date = new Date()): number {
  const ur = urgencyRank(a.urgency) - urgencyRank(b.urgency);
  if (ur !== 0) return ur;

  const aToday = isTaskForToday(a, now);
  const bToday = isTaskForToday(b, now);
  if (aToday !== bToday) return aToday ? -1 : 1;

  const ka = getTaskSortDateTime(a, now);
  const kb = getTaskSortDateTime(b, now);
  if (ka && kb) {
    const cmp = ka.localeCompare(kb);
    if (cmp !== 0) return cmp;
  } else if (ka) {
    return -1;
  } else if (kb) {
    return 1;
  }

  return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
}
