/**
 * Authentication REST API Contract (RESERVED FOR MANUAL IMPLEMENTATION).
 * Do NOT implement HTTP calls or token handling in this file.
 */

export const AUTH_API_ENDPOINTS = {
  REGISTER: '/auth/register',
  LOGIN: '/auth/login',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
} as const;

export interface RegisterRequestDto {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface RefreshTokenRequestDto {
  refresh_token: string;
}

export interface UserProfileResponseDto {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthTokenPairResponseDto {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in_seconds: number;
  user: UserProfileResponseDto;
}
