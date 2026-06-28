import { create } from 'zustand';
import {
  AUTH_LOGOUT_EVENT,
  TOKEN_KEY,
  setAuthToken,
} from '@/api/client';
import { loginApi, logoutApi } from '@/api/auth';
import { subscribeToPush, unsubscribeFromPush } from '@/api/push';
import type { User } from '@/types';

const USER_KEY = 'tm_user';

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  loading: boolean;
  error: string | null;

  initialize: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  setUser: (u: User) => void;
}

const readUser = (): User | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
};

const writeUser = (u: User | null) => {
  if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
  else localStorage.removeItem(USER_KEY);
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  isAuthenticated: false,
  isInitialized: false,
  loading: false,
  error: null,

  initialize: () => {
    if (get().isInitialized) return;
    const token = localStorage.getItem(TOKEN_KEY);
    const user = readUser();
    set({
      token,
      user,
      isAuthenticated: Boolean(token),
      isInitialized: true,
    });

    if (token) subscribeToPush().catch(() => {});

    // Listen to global 401-driven logout from interceptor
    window.addEventListener(AUTH_LOGOUT_EVENT, () => {
      writeUser(null);
      set({ token: null, user: null, isAuthenticated: false });
    });
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await loginApi({ email: email.trim(), password });
      setAuthToken(res.access_token);
      writeUser(res.user);
      set({
        token: res.access_token,
        user: res.user,
        isAuthenticated: true,
        loading: false,
        error: null,
      });
      subscribeToPush().catch(() => {});
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'שגיאת התחברות';
      set({ loading: false, error: msg });
      throw err;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await unsubscribeFromPush().catch(() => {});
      await logoutApi();
    } finally {
      setAuthToken(null);
      writeUser(null);
      set({
        token: null,
        user: null,
        isAuthenticated: false,
        loading: false,
        error: null,
      });
    }
  },

  clearError: () => set({ error: null }),
  setUser: (u) => {
    writeUser(u);
    set({ user: u });
  },
}));
