import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './storage';

// Local development fallback (sirf tab use hota hai jab EXPO_PUBLIC_API_URL set na ho)
const API_URL = Platform.OS === 'web' ? 'http://localhost:4000' : 'http://192.168.100.42:4000'; // Keep the IP for physical phone

// IMPORTANT: Metro sirf seedha `process.env.EXPO_PUBLIC_*` ko build mein inline karta hai.
// `globalThis.process...` use karne se value APK mein nahi aati.
const baseURL = process.env.EXPO_PUBLIC_API_URL || API_URL;

export const http = axios.create({
  baseURL,
  timeout: 30000, // Render free tier cold start ke liye zyada timeout
  headers: { 'Content-Type': 'application/json' },
});

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function getAccessTokenMem() {
  return accessToken;
}
export function setAccessTokenMem(token: string | null) {
  accessToken = token;
}

export async function bootstrapAuthToken() {
  const stored = await getAccessToken();
  if (stored) accessToken = stored;
  return stored;
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        accessToken = null;
        await clearTokens();
        return null;
      }
      try {
        const res = await http.post<{
          success: true;
          data: { accessToken: string; refreshToken: string };
        }>('/auth/refresh', { refreshToken });
        const nextAccess = res.data.data.accessToken;
        const nextRefresh = res.data.data.refreshToken;
        accessToken = nextAccess;
        await setTokens(nextAccess, nextRefresh);
        return nextAccess;
      } catch {
        accessToken = null;
        await clearTokens();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const original = error.config as
      (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url ?? '';
    if (
      status === 401 &&
      original &&
      !original._retry &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/refresh')
    ) {
      original._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        original.headers = original.headers ?? {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return http(original);
      }
    }
    return Promise.reject(error);
  },
);

export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await http.get<{ success: true; data: T }>(url, { params });
  return res.data.data;
}
export async function apiPost<T, B = unknown>(url: string, body?: B): Promise<T> {
  const res = await http.post<{ success: true; data: T }>(url, body);
  return res.data.data;
}

export function getApiErrorMessage(err: unknown): string {
  const e = err as { response?: { data?: { message?: string; code?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || 'Something went wrong';
}

export function getBaseUrl() {
  return baseURL;
}
