import type { Urgency } from '@/types';

export const URGENCY_LABELS_HE: Record<Urgency, string> = {
  low: 'נמוך',
  medium: 'בינוני',
  urgent: 'דחוף',
};

export const URGENCY_COLORS: Record<Urgency, string> = {
  low: '#10b981',
  medium: '#f59e0b',
  urgent: '#ef4444',
};

export const URGENCY_ORDER: Urgency[] = ['urgent', 'medium', 'low'];

export const urgencyRank = (u: Urgency): number => {
  switch (u) {
    case 'urgent':
      return 0;
    case 'medium':
      return 1;
    case 'low':
      return 2;
    default:
      return 3;
  }
};
