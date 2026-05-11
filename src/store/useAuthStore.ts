import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import api from '../api/axios';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
  avatar_url?: string;
  organization?: {
    id: number;
    name: string;
  };
  group?: {
    id: number;
    name: string;
  };
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  restoreToken: () => Promise<void>;
  fetchMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,

  login: async (token: string, user: User) => {
    await SecureStore.setItemAsync('auth_token', token);
    set({ token, user, isLoading: false });
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      console.warn('Logout failed on server', e);
    }
    await SecureStore.deleteItemAsync('auth_token');
    set({ token: null, user: null, isLoading: false });
  },

  fetchMe: async () => {
    try {
      const response = await api.get('/auth/me');
      set({ user: response.data.data, isLoading: false });
    } catch (e: any) {
      console.error('Failed to fetch user:', e.message || e);
      
      // If it's an Auth error (401/403), definitely clear the token
      if (e.response && (e.response.status === 401 || e.response.status === 403)) {
        await SecureStore.deleteItemAsync('auth_token');
        set({ token: null, user: null, isLoading: false });
      } else {
        // For Network Error or other server errors, we still set isLoading to false
        // but we keep user as null. The layout will handle the redirect if user is null.
        set({ isLoading: false });
      }
    }
  },

  restoreToken: async () => {
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      if (token) {
        set({ token });
        // Fetch fresh user data
        await get().fetchMe();
      } else {
        set({ isLoading: false });
      }
    } catch (e) {
      set({ isLoading: false });
    }
  },
}));
