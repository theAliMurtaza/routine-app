import { Platform } from 'react-native';
import Constants from 'expo-constants';
import {
  AUTH_API_ENDPOINTS,
  AuthTokenPairResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  UserProfileResponseDto,
} from '@/modules/auth/api-contract';
import { IAuthService } from '@/modules/auth/contracts';
import { AuthTokenPair, AuthUser } from '@/modules/auth/types';
import { tokenStorage } from '@/modules/auth/tokenStorage';

const RAW_API_BASE_URL = (
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  process.env.EXPO_PUBLIC_API_URL ??
  'http://10.0.2.2:8000/api/v1'
).replace(/\/$/, '');

const API_BASE_URL =
  Platform.OS === 'web'
    ? RAW_API_BASE_URL.replace('10.0.2.2', 'localhost')
    : RAW_API_BASE_URL;

function initialsFromName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function mapUserDto(dto: UserProfileResponseDto): AuthUser {
  return {
    id: dto.id,
    email: dto.email,
    fullName: dto.full_name,
    avatarInitials: initialsFromName(dto.full_name),
    isActive: dto.is_active,
    createdAt: dto.created_at,
  };
}

function mapTokenPairDto(dto: AuthTokenPairResponseDto): {
  user: AuthUser;
  tokens: AuthTokenPair;
} {
  return {
    user: mapUserDto(dto.user),
    tokens: {
      accessToken: dto.access_token,
      refreshToken: dto.refresh_token,
      tokenType: dto.token_type,
      expiresInSeconds: dto.expires_in_seconds,
    },
  };
}

async function authFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    },
  });

  const text = await response.text();
  const parsed = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      parsed?.error?.message ??
      parsed?.detail ??
      `Authentication request failed (${response.status})`;
    throw new Error(message);
  }

  return parsed as T;
}

export class AuthService implements IAuthService {
  async register(
    payload: RegisterRequestDto
  ): Promise<{ user: AuthUser; tokens: AuthTokenPair }> {
    const dto = await authFetch<AuthTokenPairResponseDto>(
      AUTH_API_ENDPOINTS.REGISTER,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return mapTokenPairDto(dto);
  }

  async login(
    payload: LoginRequestDto
  ): Promise<{ user: AuthUser; tokens: AuthTokenPair }> {
    const dto = await authFetch<AuthTokenPairResponseDto>(
      AUTH_API_ENDPOINTS.LOGIN,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return mapTokenPairDto(dto);
  }

  async refreshSession(refreshToken: string): Promise<AuthTokenPair> {
    const dto = await authFetch<AuthTokenPairResponseDto>(
      AUTH_API_ENDPOINTS.REFRESH,
      {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      }
    );
    return mapTokenPairDto(dto).tokens;
  }

  async logout(): Promise<void> {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (!refreshToken) return;
    try {
      await authFetch(AUTH_API_ENDPOINTS.LOGOUT, {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch {
      // Always clear local session even if server is unreachable
    }
  }

  async fetchCurrentUser(): Promise<AuthUser> {
    const accessToken = await tokenStorage.getAccessToken();
    if (!accessToken) {
      throw new Error('Not authenticated.');
    }
    const dto = await authFetch<UserProfileResponseDto>(AUTH_API_ENDPOINTS.ME, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return mapUserDto(dto);
  }
}

export const authService = new AuthService();
