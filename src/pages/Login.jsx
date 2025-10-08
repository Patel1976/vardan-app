import React, { useEffect, useState } from 'react';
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
  Modal,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import styles from '../css/LoginPage.styles';
import api from '../context/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { clearAllUserData, saveUserDataToNativePrefs } from '../context/nativePrefs';
import DeviceInfo from 'react-native-device-info';

const LoginScreen = ({ navigation }) => {
  const { setIsLoggedIn, setUser } = useAuth();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deviceId, setDeviceId] = useState(null);
  const [deviceName, setDeviceName] = useState(null);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [conflictMessage, setConflictMessage] = useState('');
  const [pendingPhoneForOtp, setPendingPhoneForOtp] = useState('');
  const showAlert = (title, message) => Alert.alert(title, message);

  useEffect(() => {
    const getDeviceInfo = async () => {
      try {
        const uniqueId = await DeviceInfo.getUniqueId();
        setDeviceId(uniqueId);
        const name = await DeviceInfo.getDeviceName();
        setDeviceName(name);
      } catch (error) {
        console.error("Error getting device info:", error);
        setDeviceId('unknown-device-id-' + Math.random().toString(36).substring(7));
        setDeviceName('Unknown Device');
      }
    };
    getDeviceInfo();
  }, []);

  const requestOtp = async (phoneNumber, currentDeviceId, currentDeviceName, forceLogout = false) => {
    setIsLoading(true);
    try {
      const response = await api.post(`/auth/request-otp`, {
        phone: phoneNumber,
        device_id: currentDeviceId,
        device_name: currentDeviceName,
        force_logout: forceLogout,
      });
      if (response.data.success) {
        setOtpSent(true);
        showAlert('OTP Sent', `OTP sent to ${phoneNumber}`);
      } else {
        showAlert('Failed to Send OTP', response.data.message || 'Failed to send OTP');
      }
    } catch (error) {
      console.error(error.response?.data || error.message);
      showAlert(
        'Error',
        error.response?.data?.message || 'Something went wrong while sending OTP'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = async () => {
    Keyboard.dismiss(); 
    if (phone.length !== 10) {
      showAlert('Invalid Phone Number', 'Please enter a valid 10-digit phone number.');
      return;
    }
    if (!deviceId || !deviceName) {
      showAlert('Device Not Ready', 'Device information is still loading. Please wait.');
      return;
    }
    setIsLoading(true);
    try {
      const checkResponse = await api.post(`/auth/check-device-login`, {
        phone: phone,
        device_id: deviceId,
        device_name: deviceName,
      });
      if (checkResponse.data.status === 'conflict') {
        setConflictMessage(
          checkResponse.data.message ||
          'This user is already logged in on another device. Do you want to log out that device and log in here?'
        );
        setPendingPhoneForOtp(phone);
        setShowConflictModal(true);
        setIsLoading(false);
      } else {
        await requestOtp(phone, deviceId, deviceName);
      }
    } catch (error) {
      console.error(error.response?.data || error.message);
      showAlert(
        'Error',
        error.response?.data?.message || 'Something went wrong while checking device login'
      );
      setIsLoading(false);
    }
  };

  const handleConfirmLogoutAndSendOtp = async () => {
    setShowConflictModal(false);
    if (pendingPhoneForOtp && deviceId && deviceName) {
      await requestOtp(pendingPhoneForOtp, deviceId, deviceName, true);
      setPendingPhoneForOtp('');
    } else {
      showAlert('Error', 'Could not process login. Missing device info.');
      setIsLoading(false);
    }
  };

  const handleCancelLogin = () => {
    setShowConflictModal(false);
    setPendingPhoneForOtp('');
    showAlert('Login Cancelled', 'Login attempt cancelled by user.');
    setIsLoading(false);
  };

  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    if (otp.length !== 4) {
      showAlert('Invalid OTP', 'Enter a 4-digit OTP.');
      return;
    }
    if (!deviceId || !deviceName) {
      showAlert('Device Not Ready', 'Device information is still loading. Cannot verify OTP.');
      return;
    }
    setIsLoading(true);
    try {
      const response = await api.post(`/auth/login`, {
        phone,
        otp,
        device_id: deviceId,
        device_name: deviceName,
      });
      if (response.data.success === 1) {
        const user = response.data.data.userData;
        const token = response.data.data.token;
        await clearAllUserData();
        await AsyncStorage.setItem('auth_token', token);
        api.defaults.headers.Authorization = `Bearer ${token}`;
        await AsyncStorage.setItem('user_data', JSON.stringify(user));
        await saveUserDataToNativePrefs(user, token);
        setUser(user);
        setIsLoggedIn(true);
      } else {
        showAlert('Verification Failed', response.data.message || 'Invalid OTP');
      }
    } catch (error) {
      console.error(error.response?.data || error.message);
      showAlert('OTP Verification Failed', error.response?.data?.message || 'Something went wrong during OTP verification.');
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
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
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
                      editable={!isLoading}
                      onSubmitEditing={handleSendOtp}
                      returnKeyType="go"
                      placeholderTextColor="#666"
                    />
                  </View>
                  <TouchableOpacity
                    style={styles.button}
                    onPress={handleSendOtp}
                    disabled={isLoading || !deviceId || !deviceName}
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
                      editable={!isLoading}
                      onSubmitEditing={handleVerifyOtp}
                      returnKeyType="go"
                      placeholderTextColor="#666" 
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
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      <Modal
        animationType="fade"
        transparent={true}
        visible={showConflictModal}
        onRequestClose={handleCancelLogin}
      >
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Device Conflict Detected</Text>
            <Text style={styles.modalText}>{conflictMessage}</Text>
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, styles.buttonNo]}
                onPress={handleCancelLogin}
              >
                <Text style={styles.textStyle}>No</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.buttonYes]}
                onPress={handleConfirmLogoutAndSendOtp}
              >
                <Text style={styles.textStyle}>Yes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default LoginScreen;