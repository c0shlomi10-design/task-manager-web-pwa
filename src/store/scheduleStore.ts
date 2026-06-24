import { create } from 'zustand';
import {
  create as apiCreate,
  listToday,
  remove as apiRemove,
  reorder as apiReorder,
  update as apiUpdate,
} from '@/api/serviceCalls';
import { ApiError } from '@/api/errors';
import type {
  ServiceCall,
  ServiceCallCreate,
  ServiceCallUpdate,
} from '@/types';

const CACHE_KEY = 'tm_schedule_cache';

interface ScheduleState {
  calls: ServiceCall[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  fromCache: boolean;

  initFromCache: () => void;
  fetch: (opts?: { silent?: boolean }) => Promise<void>;
  add: (body: ServiceCallCreate) => Promise<ServiceCall>;
  update: (id: string, body: ServiceCallUpdate) => Promise<void>;
  markDone: (id: string) => Promise<void>;
  markOpen: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  // Apply a fresh open-list ordering and persist to backend
  reorder: (orderedOpenIds: string[]) => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const readCache = (): ServiceCall[] => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ServiceCall[];
  } catch {
    return [];
  }
};

const writeCache = (calls: ServiceCall[]) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(calls));
  } catch {
    // quota — ignore
  }
};

export const useScheduleStore = create<ScheduleState>((set, get) => ({
  calls: [],
  loading: false,
  refreshing: false,
  error: null,
  fromCache: false,

  initFromCache: () => {
    const cached = readCache();
    if (cached.length > 0) {
      set({ calls: cached, fromCache: true });
    }
  },

  fetch: async ({ silent = false } = {}) => {
    const hasCalls = get().calls.length > 0;
    if (silent || hasCalls) {
      set({ refreshing: true, error: null });
    } else {
      set({ loading: true, error: null });
    }
    try {
      const fresh = await listToday();
      writeCache(fresh);
      set({
        calls: fresh,
        loading: false,
        refreshing: false,
        error: null,
        fromCache: false,
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      const msg = err instanceof Error ? err.message : 'שגיאה בטעינת קריאות';
      const cached = readCache();
      const isNetwork = apiErr?.isNetwork ?? false;
      if (cached.length > 0 && isNetwork) {
        set({
          calls: cached,
          loading: false,
          refreshing: false,
          error: msg,
          fromCache: true,
        });
      } else {
        set({ loading: false, refreshing: false, error: msg });
      }
    }
  },

  add: async (body) => {
    const call = await apiCreate(body);
    const next = [...get().calls, call];
    writeCache(next);
    set({ calls: next });
    return call;
  },

  update: async (id, body) => {
    const updated = await apiUpdate(id, body);
    const next = get().calls.map((c) => (c.id === id ? updated : c));
    writeCache(next);
    set({ calls: next });
  },

  markDone: async (id) => {
    const updated = await apiUpdate(id, { status: 'בוצע' });
    const next = get().calls.map((c) => (c.id === id ? updated : c));
    writeCache(next);
    set({ calls: next });
  },

  markOpen: async (id) => {
    const updated = await apiUpdate(id, { status: 'פתוח' });
    const next = get().calls.map((c) => (c.id === id ? updated : c));
    writeCache(next);
    set({ calls: next });
  },

  remove: async (id) => {
    await apiRemove(id);
    const next = get().calls.filter((c) => c.id !== id);
    writeCache(next);
    set({ calls: next });
  },

  reorder: async (orderedOpenIds) => {
    // Optimistic update
    const current = get().calls;
    const reordered = current.map((c) => {
      const idx = orderedOpenIds.indexOf(c.id);
      return idx >= 0 ? { ...c, order: idx } : c;
    });
    writeCache(reordered);
    set({ calls: reordered });

    // Fire-and-forget per-item updates. We swallow individual errors so the
    // optimistic state stays in sync; a refresh will fix any drift.
    await Promise.allSettled(
      orderedOpenIds.map((id, idx) => apiReorder(id, idx)),
    );
  },

  clearError: () => set({ error: null }),
  reset: () =>
    set({
      calls: [],
      loading: false,
      refreshing: false,
      error: null,
      fromCache: false,
    }),
}));
