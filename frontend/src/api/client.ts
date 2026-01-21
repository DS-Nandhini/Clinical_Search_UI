import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { getStorageItem, removeStorageItem } from '@utils/storage';

/**
 * API base URL from environment
 */
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

/**
 * Creates and configures the Axios instance with interceptors
 */
const createApiClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor - Add auth token
  client.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = getStorageItem<string>('auth_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error: AxiosError) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor - Handle errors globally
  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.response) {
        const { status } = error.response;

        // Handle 401 Unauthorized - clear auth and redirect
        if (status === 401) {
          removeStorageItem('auth_token');
          removeStorageItem('user');
          window.location.href = '/login';
        }

        // Handle 403 Forbidden
        if (status === 403) {
          console.error('Access denied');
        }

        // Handle 500 Internal Server Error
        if (status >= 500) {
          console.error('Server error occurred');
        }
      } else if (error.request) {
        // Network error
        console.error('Network error - no response received');
      }

      return Promise.reject(error);
    }
  );

  return client;
};

/**
 * Axios instance for API calls
 */
export const apiClient = createApiClient();

/**
 * Helper function to handle API errors
 */
export const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.response?.data?.error) {
      return error.response.data.error;
    }
    if (error.message) {
      return error.message;
    }
  }
  return 'An unexpected error occurred';
};

export default apiClient;
