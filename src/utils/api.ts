import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Base URL for all backend API requests.
// Defaults to the hosted Render API. Set EXPO_PUBLIC_API_URL at build time to target another server
// (for example "/api" when the web build is served by the same server as the API).
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://tensiocare-api.onrender.com/api';

// Key used to store the user's auth token on the device
const TOKEN_KEY = 'auth_token';

// Saves the JWT auth token after login or registration
export async function saveToken(token: string) {
  if (Platform.OS === 'web') {
    localStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

// Retrieves the saved JWT auth token for authenticated API calls
export async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(TOKEN_KEY);
  }
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

// Deletes the saved JWT auth token on logout or expiration
export async function deleteToken() {
  if (Platform.OS === 'web') {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}