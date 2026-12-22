import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { authAdapter } from '@/adapters';
import { useAuthStore } from '@/modules/auth/useAuthStore';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    details?: unknown,
    requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

const RAW_API_URL =
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  process.env.EXPO_PUBLIC_API_URL ??
  'http://10.0.2.2:8000/api/v1';

const DEFAULT_API_URL =
  Platform.OS === 'web'
    ? RAW_API_URL.replace('10.0.2.2', 'localhost')
    : RAW_API_URL;

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  _isRetry?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { timeoutMs = 8000, headers: customHeaders, _isRetry = false, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const token = await authAdapter.getAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(customHeaders as Record<string, string>),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const url = `${DEFAULT_API_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
    const response = await fetch(url, {
      ...rest,
      headers,
      signal: controller.signal,
    });

    // Automatic single-flight token refresh on 401 Unauthorized
    if (response.status === 401 && !_isRetry && !path.startsWith('/auth/')) {
      const freshToken = await useAuthStore.getState().refreshAccessToken();
      if (freshToken) {
        return apiRequest<T>(path, {
          ...options,
          _isRetry: true,
          headers: {
            ...(customHeaders as Record<string, string>),
            Authorization: `Bearer ${freshToken}`,
          },
        });
      }
    }

    const text = await response.text();
    const parsed = text ? JSON.parse(text) : null;

    if (!response.ok) {
      const errBody = parsed?.error;
      throw new ApiError(
        errBody?.message ?? `Request failed with status ${response.status}`,
        response.status,
        errBody?.code ?? 'HTTP_ERROR',
        errBody?.details,
        errBody?.request_id
      );
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error)?.name === 'AbortError') {
      throw new ApiError('Request timed out. Check your connection.', 408, 'TIMEOUT');
    }
    throw new ApiError(
      'Unable to reach SpendFlow server. Running in offline-friendly mode.',
      0,
      'NETWORK_UNAVAILABLE'
    );
  } finally {
    clearTimeout(timeout);
  }
}

export function getApiBaseUrl(): string {
  return DEFAULT_API_URL;
}
