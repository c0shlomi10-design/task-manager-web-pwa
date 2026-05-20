import { AxiosError } from 'axios';

export class ApiError extends Error {
  public readonly status: number;
  public readonly isNetwork: boolean;

  constructor(message: string, status: number, isNetwork = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetwork = isNetwork;
  }
}

interface ErrorBody {
  message?: string;
  detail?: string | { msg?: string }[];
}

export const extractApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;

  if (error instanceof AxiosError) {
    // No response — network error / timeout / CORS
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return new ApiError(
          'הבקשה לוקחת יותר מדי זמן. ייתכן שהשרת מתעורר משינה - נסה שוב בעוד רגע.',
          0,
          true,
        );
      }
      return new ApiError(
        'אין חיבור לשרת. בדוק את האינטרנט שלך.',
        0,
        true,
      );
    }

    const body = error.response.data as ErrorBody | undefined;
    let message = 'אירעה שגיאה לא צפויה';
    if (body) {
      if (typeof body.message === 'string' && body.message.length > 0) {
        message = body.message;
      } else if (typeof body.detail === 'string') {
        message = body.detail;
      } else if (Array.isArray(body.detail) && body.detail.length > 0) {
        message = body.detail
          .map((d) => (typeof d === 'object' && d.msg) || '')
          .filter(Boolean)
          .join(', ');
      }
    }
    return new ApiError(message, error.response.status);
  }

  if (error instanceof Error) {
    return new ApiError(error.message, 0);
  }
  return new ApiError('אירעה שגיאה לא צפויה', 0);
};
