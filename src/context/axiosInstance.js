import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://bb0ca621a68b.ngrok-free.app/api/app';

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    Accept: 'application/json',
  },
});

export const setupInterceptors = (verifyToken) => {
  const reqInterceptor = api.interceptors.request.use(
    async (config) => {
      const token = await AsyncStorage.getItem('auth_token');
      console.log('Sending token:', token);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  const resInterceptor = api.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error.response?.status === 401) {
        await AsyncStorage.multiRemove(['auth_token', 'user_data']);
        await verifyToken();
      }
      return Promise.reject(error);
    }
  );

  return () => {
    api.interceptors.request.eject(reqInterceptor);
    api.interceptors.response.eject(resInterceptor);
  };
};

export default api;