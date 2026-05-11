import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

import Constants from 'expo-constants';

const debuggerHost = Constants.expoConfig?.hostUri;
let localIp = '172.16.2.165';
if (debuggerHost) {
  localIp = debuggerHost.split(':')[0];
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${localIp}:8000/api/v1`;
const getBaseURL = () => {
  console.log('Using API_URL:', API_URL);
  return API_URL;
};

const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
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
  async (error: any) => {
    const { config, response } = error;
    
    // Retry logic for 503 errors (Service Unavailable / Tunnel Issues)
    if (response && response.status === 503 && !config._retry) {
      config._retry = true;
      // Exponential backoff or simple delay can be used here
      return new Promise(resolve => {
        setTimeout(() => resolve(api(config)), 1500);
      });
    }

    if (response && response.status === 401) {
      // Token exists but is invalid/expired
      await SecureStore.deleteItemAsync('auth_token');
      // Later we can trigger a Zustand action here or use event emitter
      // to update the auth state and redirect to Sign In
    }
    return Promise.reject(error);
  }
);

export default api;
