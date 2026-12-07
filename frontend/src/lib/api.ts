'use client';

import axios from 'axios';

export const api = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_API_URL ??
    'https://notecraft-4-5ogs.onrender.com/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('notecraft_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  originalContent: string;
  formattedContent: string;
  category: string;
  tags: string[];
  isFavorite: boolean;
  isArchived: boolean;
  isTrashed: boolean;
  trashedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string') return message;
    if (error.code === 'ERR_NETWORK') {
      return "Couldn't connect to the server. Check that the backend is running.";
    }
  }
  return 'Something went wrong. Please try again.';
}

export function saveSession(token: string, user: User) {
  localStorage.setItem('notecraft_token', token);
  localStorage.setItem('notecraft_user', JSON.stringify(user));
  window.dispatchEvent(new Event('notecraft-session'));
}

export function clearSession() {
  localStorage.removeItem('notecraft_token');
  localStorage.removeItem('notecraft_user');
  window.dispatchEvent(new Event('notecraft-session'));
}
