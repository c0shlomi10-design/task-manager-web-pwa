export interface TaskScheduleMeta {
  date?: string | null; // YYYY-MM-DD
  daysOfWeek?: number[] | null; // 0-6 (0=Sunday, 1=Monday, etc.)
}

// מזהה כל בלוק [meta:{...}] (גם מספר בלוקים, גם בלי \n\n לפניו).
// non-greedy על אובייקט ה-JSON; arrays משתמשים ב-[] ולא ב-{} אז ה-} הראשון סוגר.
const META_RE = /\s*\[meta:(\{.*?\})\]/gs;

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
