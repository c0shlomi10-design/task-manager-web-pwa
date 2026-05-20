import { apiClient } from './client';
import { extractApiError } from './errors';
import type {
  ApiEnvelope,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from '@/types';

const unwrap = <T>(envelope: ApiEnvelope<T>): T => {
  if (!envelope.success || envelope.data === null) {
    throw new Error(envelope.message || 'תגובה לא תקינה מהשרת');
  }
  return envelope.data;
};

export const loginApi = async (body: LoginRequest): Promise<AuthResponse> => {
  try {
    const res = await apiClient.post<ApiEnvelope<AuthResponse>>(
      '/auth/login',
      body,
    );
    return unwrap(res.data);
  } catch (err) {
    throw extractApiError(err);
  }
};

export const registerApi = async (
  body: RegisterRequest,
): Promise<AuthResponse> => {
  try {
    const res = await apiClient.post<ApiEnvelope<AuthResponse>>(
      '/auth/register',
      body,
    );
    return unwrap(res.data);
  } catch (err) {
    throw extractApiError(err);
  }
};

export const meApi = async (): Promise<User> => {
  try {
    const res = await apiClient.get<ApiEnvelope<User>>('/auth/me');
    return unwrap(res.data);
  } catch (err) {
    throw extractApiError(err);
  }
};

export const logoutApi = async (): Promise<void> => {
  try {
    await apiClient.post<ApiEnvelope<null>>('/auth/logout');
  } catch (err) {
    // Swallow logout errors — we'll clear local state anyway
    console.warn('Logout API failed:', err);
  }
};
