import { create } from 'zustand';
import { PROJECTS, DEFAULT_PROJECT } from '@/constants/projects';

/**
 * רשימת פרויקטים ניתנת לעריכה. נשמרת ב-localStorage (per-device) ונזרעת
 * מרשימת ברירת המחדל בפעם הראשונה.
 */
const STORAGE_KEY = 'tm_projects';

const readStored = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...PROJECTS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((p) => typeof p === 'string') && parsed.length > 0) {
      return parsed;
    }
    return [...PROJECTS];
  } catch {
    return [...PROJECTS];
  }
};

const persist = (projects: string[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // quota — ignore
  }
};

interface ProjectsState {
  projects: string[];
  addProject: (name: string) => boolean;
  renameProject: (oldName: string, newName: string) => boolean;
  deleteProject: (name: string) => void;
}

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  projects: readStored(),

  addProject: (name) => {
    const n = name.trim();
    if (!n || get().projects.includes(n)) return false;
    const next = [...get().projects, n];
    persist(next);
    set({ projects: next });
    return true;
  },

  renameProject: (oldName, newName) => {
    const nn = newName.trim();
    if (!nn || nn === oldName || get().projects.includes(nn)) return false;
    const next = get().projects.map((p) => (p === oldName ? nn : p));
    persist(next);
    set({ projects: next });
    return true;
  },

  deleteProject: (name) => {
    // אי אפשר למחוק את פרויקט ברירת המחדל — משימות ללא פרויקט נופלות אליו
    if (name === DEFAULT_PROJECT) return;
    const next = get().projects.filter((p) => p !== name);
    persist(next);
    set({ projects: next });
  },
}));
