import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const TOKEN_KEY = 'skillproof_mobile_token';
export const USER_KEY = 'skillproof_mobile_user';
export const API_URL_KEY = 'skillproof_custom_api_url';

export const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';

let activeBaseUrl = DEFAULT_API_URL;

export function getActiveApiUrl() {
  return activeBaseUrl;
}

export async function setCustomApiUrl(url) {
  const cleaned = (url || '').trim().replace(/\/+$/, '');
  activeBaseUrl = cleaned || DEFAULT_API_URL;
  api.defaults.baseURL = activeBaseUrl;
  await AsyncStorage.setItem(API_URL_KEY, activeBaseUrl);
}

export async function hydrateApiUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_KEY);
    if (saved) {
      activeBaseUrl = saved;
      api.defaults.baseURL = saved;
    }
  } catch {
    // Ignore storage read error
  }
}

const api = axios.create({
  baseURL: activeBaseUrl,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiError(error, fallback = 'Unable to connect to server.') {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg).join(' • ');
  }
  if (error?.message === 'Network Error') {
    return `Cannot reach backend at ${activeBaseUrl}. Check LAN IP or server status in Profile → Server URL.`;
  }
  return error?.message || fallback;
}

export default api;
