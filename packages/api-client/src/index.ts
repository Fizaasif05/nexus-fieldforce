import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';

export type ApiEnvelope<T> = { success: true; data: T };
export type ApiErrorEnvelope = { success: false; message: string; code: string };

export interface ApiClientOptions {
  baseURL: string;
  getAccessToken?: () => string | null;
  onUnauthorized?: () => void;
}

/**
 * Minimal typed API client wrapper.
 * - Access token is supplied by caller (memory on web, SecureStore-backed on mobile).
 * - Never stores tokens itself.
 */
export function createApiClient(options: ApiClientOptions): AxiosInstance {
  const client = axios.create({
    baseURL: options.baseURL,
    timeout: 15000,
    withCredentials: true, // allow refresh cookie on web
    headers: {
      'Content-Type': 'application/json',
    },
  });

  client.interceptors.request.use((config) => {
    const token = options.getAccessToken?.();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (res) => res,
    (err) => {
      const status = err?.response?.status as number | undefined;
      if (status === 401) {
        options.onUnauthorized?.();
      }
      return Promise.reject(err);
    },
  );

  return client;
}

export async function get<T>(client: AxiosInstance, url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await client.get<ApiEnvelope<T>>(url, config);
  return res.data.data;
}

export async function post<T, B = unknown>(
  client: AxiosInstance,
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await client.post<ApiEnvelope<T>>(url, body, config);
  return res.data.data;
}
