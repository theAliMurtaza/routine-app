import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ITokenStorage } from '@/modules/auth/contracts';
import { AuthTokenPair } from '@/modules/auth/types';

const ACCESS_TOKEN_KEY = 'spendflow_access_token';
const REFRESH_TOKEN_KEY = 'spendflow_refresh_token';
const USER_PROFILE_KEY = 'spendflow_auth_user_profile';

async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export class SecureStoreTokenStorage implements ITokenStorage {
  async saveTokens(tokens: AuthTokenPair): Promise<void> {
    await Promise.all([
      setSecureItem(ACCESS_TOKEN_KEY, tokens.accessToken),
      setSecureItem(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
  }

  async getAccessToken(): Promise<string | null> {
    try {
      return await getSecureItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  async getRefreshToken(): Promise<string | null> {
    try {
      return await getSecureItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  async saveUserJson(userJson: string): Promise<void> {
    await setSecureItem(USER_PROFILE_KEY, userJson);
  }

  async getUserJson(): Promise<string | null> {
    try {
      return await getSecureItem(USER_PROFILE_KEY);
    } catch {
      return null;
    }
  }

  async clearTokens(): Promise<void> {
    await Promise.all([
      deleteSecureItem(ACCESS_TOKEN_KEY),
      deleteSecureItem(REFRESH_TOKEN_KEY),
      deleteSecureItem(USER_PROFILE_KEY),
    ]);
  }
}

export const tokenStorage = new SecureStoreTokenStorage();
