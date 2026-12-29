import axios from 'axios';
import { getStoredToken, clearStoredToken } from '../utils/tokenStorage';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach JWT from sessionStorage to outgoing requests.
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired/invalid tokens globally for protected API calls.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = String(error.config?.url || '');
    const isAuthCredentialRequest =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthCredentialRequest && getStoredToken()) {
      clearStoredToken();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Extract a user-friendly error message and optional field errors from an Axios error.
 */
export function parseApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (!error) {
    return { message: fallbackMessage, fieldErrors: {} };
  }

  if (error.code === 'ECONNABORTED') {
    return {
      message: 'Request timed out. Please check your connection and try again.',
      fieldErrors: {},
    };
  }

  if (!error.response) {
    return {
      message: 'Unable to reach the server. Please verify the backend is running and try again.',
      fieldErrors: {},
    };
  }

  const data = error.response.data;
  const fieldErrors = {};

  if (Array.isArray(data?.errors)) {
    for (const item of data.errors) {
      if (item?.field && item?.message && !fieldErrors[item.field]) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  const message =
    typeof data?.message === 'string' && data.message.trim()
      ? data.message
      : fallbackMessage;

  return { message, fieldErrors };
}

export default api;
