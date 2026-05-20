export type Urgency = 'low' | 'medium' | 'urgent';
export type Status = 'active' | 'done';
export type FilterType = 'all' | 'today' | 'urgent' | 'done';
export type ThemeMode = 'light' | 'dark';

export interface User {
  id: string;
  email: string;
  display_name?: string | null;
  created_at?: string;
  last_login_at?: string | null;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  project?: string;
  urgency: Urgency;
  isToday: boolean;
  status: Status;
  parentId?: string | null;
  ownerId?: string;
  createdAt?: string;
  completedAt?: string | null;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  display_name?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface TaskCreate {
  title: string;
  description?: string;
  project?: string;
  urgency: Urgency;
  isToday: boolean;
  parentId?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  project?: string;
  urgency?: Urgency;
  isToday?: boolean;
  status?: Status;
  parentId?: string | null;
}
