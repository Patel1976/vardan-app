import React, { createContext, useContext, useState, useEffect } from 'react';
import { NativeModules, NativeEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setupInterceptors } from './axiosInstance';
import { saveUserDataToNativePrefs } from '../context/nativePrefs';

const { LocationModule } = NativeModules;
const locationEventEmitter = new NativeEventEmitter(LocationModule);
const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);
export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(null);
  const [user, setUser] = useState(null);

  const logout = async () => {
    await AsyncStorage.multiRemove(['auth_token', 'user_data']);
    saveUserDataToNativePrefs(null);
    setIsLoggedIn(false);
  };

  const verifyToken = async () => {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) {
      await logout();
      return false;
    }
    try {
      const res = await api.post(`/auth/verifyJWT`, {});
      if (res.status === 200) {
        const userData = await AsyncStorage.getItem('user_data');
        saveUserDataToNativePrefs(userData);
        setIsLoggedIn(true);
        setUser(JSON.parse(userData));
        return true;
      } else {
        await logout();
        return false;
      }
    } catch {
      await logout();
      return false;
    }
  };

  useEffect(() => {
    const removeInterceptor = setupInterceptors(verifyToken);
    verifyToken();
    const authErrorSubscription = locationEventEmitter.addListener('onAuthError', async (event) => {
      console.warn('Native service reported authentication error:', event);
      await logout();
    });
    return () => {
      authErrorSubscription.remove();
      removeInterceptor && removeInterceptor();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ isLoggedIn, setIsLoggedIn, verifyToken, logout, user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};