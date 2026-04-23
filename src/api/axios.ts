import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

import Constants from 'expo-constants';

const API_URL = 'https://tangy-cougars-burn.loca.lt/api/v1';

const getBaseURL = () => {
  // Public Localtunnel URL for cross-network connectivity
  // If this changes, update the API_URL constant above
  return API_URL;
};

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Bypass-Tunnel-Reminder': 'true',
  },
});


api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Token exists but is invalid/expired
      await SecureStore.deleteItemAsync('auth_token');
      // Later we can trigger a Zustand action here or use event emitter
      // to update the auth state and redirect to Sign In
    }
    return Promise.reject(error);
  }
);

export default api;
