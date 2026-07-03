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

export interface Reminder {
  enabled: boolean;
  time?: string | null;        // "HH:MM" 24h
  repeatDaily: boolean;
  lastNotified?: string | null; // ISO datetime stamped client-side after a notification fires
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
  reminder?: Reminder | null;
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
  reminder?: Reminder;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  project?: string;
  urgency?: Urgency;
  isToday?: boolean;
  status?: Status;
  parentId?: string | null;
  reminder?: Reminder;
}

export interface ReminderSummary {
  taskId: string;
  title: string;
  time: string;
  enabled: boolean;
  repeatDaily: boolean;
  lastNotified?: string | null;
}

// ============================================
// Service Calls (Daily Schedule)
// ============================================
export type ServiceCallStatus = 'פתוח' | 'בוצע';

export interface ServiceCall {
  id: string;
  serviceCallId: number;
  customer: string;
  address: string;
  phone: string;
  scheduledTime?: string | null;
  /** פרטי המכשיר (לשעבר "הערות") */
  notes?: string;
  /** מהות התקלה */
  fault?: string;
  status: ServiceCallStatus;
  order: number;
  createdAt?: string;
  completedAt?: string | null;
  ownerId?: string;
}

export interface ServiceCallCreate {
  serviceCallId: number;
  customer: string;
  address: string;
  phone: string;
  scheduledTime?: string | null;
  notes?: string;
  fault?: string;
}

export type ServiceCallUpdate = Partial<Omit<ServiceCallCreate, 'serviceCallId'>> & {
  status?: ServiceCallStatus;
  order?: number;
};
