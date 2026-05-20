import { create } from 'zustand';
import {
  createTask as apiCreate,
  deleteTask as apiDelete,
  listTasks,
  markActive as apiMarkActive,
  markDone as apiMarkDone,
  updateTask as apiUpdate,
} from '@/api/tasks';
import { ApiError } from '@/api/errors';
import type { FilterType, Task, TaskCreate, TaskUpdate } from '@/types';

const CACHE_KEY = 'tm_tasks_cache';

interface TasksState {
  tasks: Task[];
  filter: FilterType;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  fromCache: boolean;

  initFromCache: () => void;
  fetchTasks: (opts?: { silent?: boolean }) => Promise<void>;
  addTask: (body: TaskCreate) => Promise<Task>;
  updateTaskById: (id: string, body: TaskUpdate) => Promise<void>;
  markTaskDone: (id: string) => Promise<void>;
  markTaskActive: (id: string) => Promise<void>;
  deleteTaskById: (id: string) => Promise<void>;
  setFilter: (f: FilterType) => void;
  clearError: () => void;
  reset: () => void;
}

const readCache = (): Task[] => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Task[];
  } catch {
    return [];
  }
};

const writeCache = (tasks: Task[]) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(tasks));
  } catch {
    // quota — ignore
  }
};

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: [],
  filter: 'all',
  loading: false,
  refreshing: false,
  error: null,
  fromCache: false,

  initFromCache: () => {
    const cached = readCache();
    if (cached.length > 0) {
      set({ tasks: cached, fromCache: true });
    }
  },

  fetchTasks: async ({ silent = false } = {}) => {
    const hasTasks = get().tasks.length > 0;
    if (silent || hasTasks) {
      set({ refreshing: true, error: null });
    } else {
      set({ loading: true, error: null });
    }
    try {
      const fresh = await listTasks();
      writeCache(fresh);
      set({
        tasks: fresh,
        loading: false,
        refreshing: false,
        error: null,
        fromCache: false,
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      const msg = err instanceof Error ? err.message : 'שגיאה בטעינת משימות';
      // If we have cached tasks and it's a network failure, surface a soft error
      const cached = readCache();
      const isNetwork = apiErr?.isNetwork ?? false;
      if (cached.length > 0 && isNetwork) {
        set({
          tasks: cached,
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

  addTask: async (body) => {
    const task = await apiCreate(body);
    const next = [task, ...get().tasks];
    writeCache(next);
    set({ tasks: next });
    return task;
  },

  updateTaskById: async (id, body) => {
    const updated = await apiUpdate(id, body);
    const next = get().tasks.map((t) => (t.id === id ? updated : t));
    writeCache(next);
    set({ tasks: next });
  },

  markTaskDone: async (id) => {
    const updated = await apiMarkDone(id);
    const next = get().tasks.map((t) => (t.id === id ? updated : t));
    writeCache(next);
    set({ tasks: next });
  },

  markTaskActive: async (id) => {
    const updated = await apiMarkActive(id);
    const next = get().tasks.map((t) => (t.id === id ? updated : t));
    writeCache(next);
    set({ tasks: next });
  },

  deleteTaskById: async (id) => {
    await apiDelete(id);
    const next = get().tasks.filter((t) => t.id !== id);
    writeCache(next);
    set({ tasks: next });
  },

  setFilter: (filter) => set({ filter }),
  clearError: () => set({ error: null }),
  reset: () =>
    set({
      tasks: [],
      filter: 'all',
      loading: false,
      refreshing: false,
      error: null,
      fromCache: false,
    }),
}));
