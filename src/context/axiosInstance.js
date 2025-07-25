import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://281347dc4efb.ngrok-free.app/api/app';
const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        Accept: 'application/json',
    },
});

export const setupInterceptors = (verifyToken) => {
    api.interceptors.request.use(
        async (config) => {
            const token = await AsyncStorage.getItem('auth_token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        },
        (error) => Promise.reject(error)
    );
    api.interceptors.response.use(
        response => response,
        async error => {
            if (error.response?.status === 401) {
                await AsyncStorage.multiRemove(['auth_token', 'user_data']);
                await verifyToken();
            }
            return Promise.reject(error);
        }
    );
};

export default api;