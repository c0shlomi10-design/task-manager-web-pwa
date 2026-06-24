import { apiClient } from './client';
import { extractApiError } from './errors';
import type {
  ApiEnvelope,
  Reminder,
  ReminderSummary,
  Task,
  TaskCreate,
  TaskUpdate,
} from '@/types';

const unwrap = <T>(envelope: ApiEnvelope<T>): T => {
  if (!envelope.success || envelope.data === null) {
    throw new Error(envelope.message || 'תגובה לא תקינה מהשרת');
  }
  return envelope.data;
};

/** Defensive normalization — legacy tasks may be missing fields */
const normalizeTask = (raw: Partial<Task> & { id: string }): Task => ({
  id: raw.id,
  title: raw.title ?? '(ללא כותרת)',
  description: raw.description ?? '',
  project: raw.project ?? '',
  urgency: raw.urgency ?? 'medium',
  isToday: raw.isToday ?? false,
  status: raw.status ?? 'active',
  parentId: raw.parentId ?? null,
  ownerId: raw.ownerId,
  createdAt: raw.createdAt,
  completedAt: raw.completedAt ?? null,
  reminder: raw.reminder ?? null,
});

export const listTasks = async (): Promise<Task[]> => {
  try {
    const res = await apiClient.get<ApiEnvelope<Task[]>>('/tasks');
    const data = unwrap(res.data);
    return data.map(normalizeTask);
  } catch (err) {
    throw extractApiError(err);
  }
};

export const createTask = async (body: TaskCreate): Promise<Task> => {
  try {
    const res = await apiClient.post<ApiEnvelope<Task>>('/tasks', body);
    return normalizeTask(unwrap(res.data));
  } catch (err) {
    throw extractApiError(err);
  }
};

export const updateTask = async (
  id: string,
  body: TaskUpdate,
): Promise<Task> => {
  try {
    const res = await apiClient.put<ApiEnvelope<Task>>(`/tasks/${id}`, body);
    return normalizeTask(unwrap(res.data));
  } catch (err) {
    throw extractApiError(err);
  }
};

export const markDone = (id: string): Promise<Task> =>
  updateTask(id, { status: 'done' });

export const markActive = (id: string): Promise<Task> =>
  updateTask(id, { status: 'active' });

export const deleteTask = async (id: string): Promise<string> => {
  try {
    const res = await apiClient.delete<ApiEnvelope<{ id: string }>>(
      `/tasks/${id}`,
    );
    return unwrap(res.data).id;
  } catch (err) {
    throw extractApiError(err);
  }
};

// ============================================
// Reminders
// ============================================
export const updateReminder = async (
  id: string,
  body: Reminder,
): Promise<Task> => {
  try {
    const res = await apiClient.put<ApiEnvelope<Task>>(
      `/tasks/${id}/reminder`,
      body,
    );
    return normalizeTask(unwrap(res.data));
  } catch (err) {
    throw extractApiError(err);
  }
};

export const listTodayReminders = async (): Promise<ReminderSummary[]> => {
  try {
    const res = await apiClient.get<ApiEnvelope<ReminderSummary[]>>(
      '/reminders/today',
    );
    return unwrap(res.data);
  } catch (err) {
    throw extractApiError(err);
  }
};
