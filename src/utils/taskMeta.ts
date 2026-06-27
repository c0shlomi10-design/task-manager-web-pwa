export interface TaskScheduleMeta {
  date?: string | null; // YYYY-MM-DD
  daysOfWeek?: number[] | null; // 0-6 (0=Sunday, 1=Monday, etc.)
}

export function splitDescriptionAndMeta(desc: string | undefined): {
  description: string;
  meta: TaskScheduleMeta | null;
} {
  if (!desc) return { description: '', meta: null };
  // ה-\n\n אופציונלי: משימה ללא תיאור שומרת [meta:...] ללא תחילית
  const metaRegex = /(?:\n\n)?\[meta:(.*)\]\s*$/s;
  const match = desc.match(metaRegex);
  if (match) {
    try {
      const meta = JSON.parse(match[1]);
      const cleanDescription = desc.replace(metaRegex, '');
      return { description: cleanDescription, meta };
    } catch {
      // ignore
    }
  }
  return { description: desc, meta: null };
}

export function embedMetaInDescription(desc: string | undefined, meta: TaskScheduleMeta | null): string {
  const baseDesc = desc?.trim() ?? '';
  if (!meta || (!meta.date && !meta.daysOfWeek?.length)) {
    return baseDesc;
  }
  return `${baseDesc}${baseDesc ? '\n\n' : ''}[meta:${JSON.stringify(meta)}]`;
}
