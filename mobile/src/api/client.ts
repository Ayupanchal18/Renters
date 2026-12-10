import axios from "axios";
import { env } from "../config/env";
import {
  getAccessToken,
  getRefreshToken,
  saveTokens,
  clearTokens,
} from "../features/auth/services/tokenStorage";
import { isTokenExpired } from "../utils/tokenUtils";

/* ─── Shared In-Flight Token Refresh ─────────────────────── */

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        return null;
      }

      const res = await axios.post(`${env.apiBaseUrl}/api/auth/refresh`, {
        refreshToken,
      });

      if (res.data?.success && res.data?.token) {
        await saveTokens(res.data.token, res.data.refreshToken);
        return res.data.token as string;
      }

      return null;
    } catch {
      await clearTokens();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function ensureValidToken(): Promise<string | null> {
  const currentToken = await getAccessToken();
  if (!currentToken) {
    return null;
  }
  if (!isTokenExpired(currentToken)) {
    return currentToken;
  }
  return refreshAccessToken();
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  headers: {
    "Content-Type": "application/json",
  },
});

/* ─── Request Interceptor: Attach Bearer Token ───────────── */

apiClient.interceptors.request.use(
  async (config) => {
    const token = await ensureValidToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/* ─── Response Interceptor: Auto-Refresh on 401 ──────────── */

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    const url = originalRequest.url ?? "";
    if (url.includes("/auth/refresh") || url.includes("/auth/login")) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const newToken = await refreshAccessToken();
    if (!newToken) {
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(originalRequest);
  }
);
