import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import styles from '../css/LoginPage.styles';
import axios from '../context/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { saveUserDataToNativePrefs } from '../context/nativePrefs';

const LoginScreen = ({ navigation }) => {
  const { setIsLoggedIn } = useAuth();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendOtp = async () => {
    if (phone.length !== 10) {
      alert('Please enter a valid 10-digit phone number');
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.post(`/auth/request-otp`, { phone });
      if (response.data.success) {
        setOtpSent(true);
      } else {
        alert(response.data.message || 'Failed to send OTP');
      }
    } catch (error) {
      console.error(error.response?.data || error.message);
      if (error.response && error.response.data && error.response.data.message) {
        alert(error.response.data.message);
      } else {
        alert('Something went wrong while sending OTP');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 4) {
      alert('Enter a 4-digit OTP');
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.post(`/auth/login`, {
        phone,
        otp,
      });
      if (response.data.success === 1) {
        const user = response.data.data.userData;
        const token = response.data.data.token;
        await AsyncStorage.setItem('auth_token', token);
        await AsyncStorage.setItem('user_data', JSON.stringify(user));
        await saveUserDataToNativePrefs(user, token);
        setIsLoggedIn(true);
      } else {
        alert(response.data.message || 'Invalid OTP');
      }
    } catch (error) {
      console.error(error.response?.data || error.message);
      alert('OTP verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={['#FAEEE5', '#F9AB62']}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.logoWrapper}>
            <Image
              source={require('../../assets/logoLogin.png')}
              style={styles.logo}
            />
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Login</Text>
            <Text style={styles.cardDescription}>
              {otpSent
                ? 'Enter the OTP sent to your mobile number'
                : 'Enter your mobile number to receive an OTP'}
            </Text>
            {!otpSent ? (
              <>
                <View style={styles.loginLabel}>
                  <Icon name="phone" size={18} color="#f6861f" style={styles.inputIcon} />
                  <Text style={styles.label}>Mobile Number</Text>
                </View>
                <View style={styles.inputGroup}>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your mobile number"
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={setPhone}
                    maxLength={10}
                  />
                </View>
                <TouchableOpacity
                  style={styles.button}
                  onPress={handleSendOtp}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Send OTP</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.loginLabel}>
                  <Text style={styles.label}>OTP</Text>
                </View>
                <View style={styles.inputGroup}>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter the 4-digit OTP"
                    keyboardType="numeric"
                    value={otp}
                    onChangeText={setOtp}
                    maxLength={4}
                  />
                </View>
                <Text style={styles.otpInfo}>OTP sent to {phone}</Text>
                <TouchableOpacity
                  style={styles.button}
                  onPress={handleVerifyOtp}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Verify OTP</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

export default LoginScreen;
