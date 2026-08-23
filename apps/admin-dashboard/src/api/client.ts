import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';

// Base API configuration
export const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request Interceptor: Attach bearer token & request telemetry ID
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('apiguard_auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const env = localStorage.getItem('apiguard_env') || 'production';
    if (config.headers) {
      config.headers['X-Environment'] = env;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Token Refresh State Management
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response Interceptor: Auto-Refresh on 401
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const originalRequest = error.config;

    // Do not attempt refresh or logout on auth / password-change endpoints
    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/forgot-password') ||
      originalRequest?.url?.includes('/auth/reset-password') ||
      originalRequest?.url?.includes('/auth/change-password');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      const refreshToken = localStorage.getItem('apiguard_refresh_token');

      if (!refreshToken || refreshToken === 'offline_dev_token') {
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshResponse = await axios.post(
          `${apiClient.defaults.baseURL || '/api/v1'}/auth/refresh`,
          { refreshToken }
        );

        const newTokens = refreshResponse.data?.data;
        if (newTokens?.accessToken) {
          localStorage.setItem('apiguard_auth_token', newTokens.accessToken);
          if (newTokens.refreshToken) {
            localStorage.setItem('apiguard_refresh_token', newTokens.refreshToken);
          }

          apiClient.defaults.headers.common.Authorization = `Bearer ${newTokens.accessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;

          processQueue(null, newTokens.accessToken);
          return apiClient(originalRequest);
        }
      } catch (refreshError: any) {
        processQueue(refreshError, null);
        localStorage.removeItem('apiguard_auth_token');
        localStorage.removeItem('apiguard_refresh_token');
        localStorage.removeItem('apiguard_user');
        window.dispatchEvent(
          new CustomEvent('apiguard:unauthorized', {
            detail:
              refreshError.response?.data?.error?.message ||
              refreshError.response?.data?.message ||
              'Account is not active or session expired.',
          })
        );
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('apiguard_auth_token');
      localStorage.removeItem('apiguard_refresh_token');
      localStorage.removeItem('apiguard_user');
      window.dispatchEvent(
        new CustomEvent('apiguard:unauthorized', {
          detail:
            error.response?.data?.error?.message ||
            error.response?.data?.message ||
            'Account is not active or session expired.',
        })
      );
    }

    return Promise.reject(error);
  }
);

/**
 * Utility to simulate network delay for mock endpoints
 */
export async function simulateDelay<T>(data: T, delayMs = 150): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(data);
    }, delayMs);
  });
}
