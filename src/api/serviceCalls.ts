import { apiClient } from './client';
import { extractApiError } from './errors';
import type {
  ApiEnvelope,
  ServiceCall,
  ServiceCallCreate,
  ServiceCallUpdate,
} from '@/types';

const unwrap = <T>(envelope: ApiEnvelope<T>): T => {
  if (!envelope.success || envelope.data === null) {
    throw new Error(envelope.message || 'תגובה לא תקינה מהשרת');
  }
  return envelope.data;
};

const normalizeCall = (
  raw: Partial<ServiceCall> & { id: string },
): ServiceCall => ({
  id: raw.id,
  serviceCallId: Number(raw.serviceCallId ?? 0),
  customer: raw.customer ?? '',
  address: raw.address ?? '',
  phone: raw.phone ?? '',
  scheduledTime: raw.scheduledTime ?? null,
  notes: raw.notes ?? '',
  fault: raw.fault ?? '',
  status: (raw.status as ServiceCall['status']) ?? 'פתוח',
  order: typeof raw.order === 'number' ? raw.order : 0,
  ownerId: raw.ownerId,
  createdAt: raw.createdAt,
  completedAt: raw.completedAt ?? null,
});

export const listToday = async (): Promise<ServiceCall[]> => {
  try {
    const res = await apiClient.get<ApiEnvelope<ServiceCall[]>>(
      '/service-calls/today',
    );
    return unwrap(res.data).map(normalizeCall);
  } catch (err) {
    throw extractApiError(err);
  }
};

export const create = async (
  body: ServiceCallCreate,
): Promise<ServiceCall> => {
  try {
    const res = await apiClient.post<ApiEnvelope<ServiceCall>>(
      '/service-calls',
      body,
    );
    return normalizeCall(unwrap(res.data));
  } catch (err) {
    throw extractApiError(err);
  }
};

export const update = async (
  id: string,
  body: ServiceCallUpdate,
): Promise<ServiceCall> => {
  try {
    const res = await apiClient.put<ApiEnvelope<ServiceCall>>(
      `/service-calls/${id}`,
      body,
    );
    return normalizeCall(unwrap(res.data));
  } catch (err) {
    throw extractApiError(err);
  }
};

export const remove = async (id: string): Promise<string> => {
  try {
    const res = await apiClient.delete<ApiEnvelope<{ id: string }>>(
      `/service-calls/${id}`,
    );
    return unwrap(res.data).id;
  } catch (err) {
    throw extractApiError(err);
  }
};

export const reorder = async (
  id: string,
  newOrder: number,
): Promise<ServiceCall> => {
  try {
    const res = await apiClient.put<ApiEnvelope<ServiceCall>>(
      `/service-calls/${id}/reorder`,
      { newOrder },
    );
    return normalizeCall(unwrap(res.data));
  } catch (err) {
    throw extractApiError(err);
  }
};
