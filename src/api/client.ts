import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export const TOKEN_KEY = 'tm_token';
export const AUTH_LOGOUT_EVENT = 'auth:logout';

const BASE_URL =
  import.meta.env.VITE_BACKEND_URL ??
  'https://task-manager-backend-ob4t.onrender.com';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 60_000, // 60 seconds — Render cold start can take 30-60s
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request: attach JWT (except auth endpoints)
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const url = config.url ?? '';
  const isAuthRoute =
    url.startsWith('/auth/login') || url.startsWith('/auth/register');
  if (!isAuthRoute) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  }
  return config;
});

// Response: handle 401 globally
apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const url = error.config?.url ?? '';
      // Don't kick out on failed login attempts
      const isLoginAttempt = url.startsWith('/auth/login');
      if (!isLoginAttempt) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
      }
    }
    return Promise.reject(error);
  },
);

export const setAuthToken = (token: string | null): void => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

export const getAuthToken = (): string | null => localStorage.getItem(TOKEN_KEY);
