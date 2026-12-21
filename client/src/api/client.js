import axios from 'axios';
import { tokenStore } from './tokenStore.js';

export const http = axios.create({ baseURL: '/api/v1', timeout: 10_000 });

let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired token sends the user back to login. A failed login attempt has no token yet.
http.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && tokenStore.get()) onUnauthorized();
  return Promise.reject(error);
});

export const errorMessage = (error) =>
  error.response?.data?.error?.message ?? 'Cannot reach the server';
