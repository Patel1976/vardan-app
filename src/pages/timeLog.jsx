import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  PermissionsAndroid,
  NativeModules,
  NativeEventEmitter,
  Alert,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import LinearGradient from 'react-native-linear-gradient';
import { format } from 'date-fns';
import Icon from 'react-native-vector-icons/Feather';
import AntIcon from 'react-native-vector-icons/AntDesign';
import AsyncStorage from '@react-native-async-storage/async-storage';
import styles from '../css/timelog.styles';
import api from '../context/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { saveUserDataToNativePrefs } from '../context/nativePrefs';
import { useFocusEffect } from '@react-navigation/native';
import { AppState } from 'react-native';

const { LocationModule } = NativeModules;
const locationEventEmitter = new NativeEventEmitter(LocationModule);

const formatElapsedTime = (totalSeconds) => {
  const hrs = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
  const mins = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
  const secs = (totalSeconds % 60).toString().padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
};

const convertTimeStringToSeconds = (timeString) => {
  if (!timeString) return 0;
  const [hours, minutes, seconds] = timeString.split(':').map(Number);
  return hours * 3600 + minutes * 60 + (seconds || 0);
};

const TimeLog = () => {
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [checkInTime, setCheckInTime] = useState(null);
  const [checkOutTime, setCheckOutTime] = useState(null);
  const [logs, setLogs] = useState([]);
  const today = new Date();
  const [endDate, setEndDate] = useState(today);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(today);
    d.setDate(today.getDate() - 7);
    return d;
  });
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [todayLog, setTodayLog] = useState(null);
  const [user, setUser] = useState(null);
  const { isLoggedIn, authLoading } = useAuth();
  const [isCheckInLoading, setIsCheckInLoading] = useState(false);
  const [isCheckOutLoading, setIsCheckOutLoading] = useState(false);
  const [isTodayLogLoading, setIsTodayLogLoading] = useState(true);

  useEffect(() => {
    const loadUserAndSyncNativePrefs = async () => {
      const userData = await AsyncStorage.getItem('user_data');
      const authToken = await AsyncStorage.getItem('auth_token');
      const parsedUser = userData ? JSON.parse(userData) : null;
      setUser(parsedUser);
      if (parsedUser && authToken) {
        await saveUserDataToNativePrefs(parsedUser, authToken);
      }
    };
    if (!authLoading) {
      loadUserAndSyncNativePrefs();
    }
  }, [authLoading]);

  useEffect(() => {
    let interval;
    if (isCheckedIn && !isTodayLogLoading) {
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isCheckedIn, isTodayLogLoading]);

  useEffect(() => {
    const subscription = locationEventEmitter.addListener('onLocationUpdate', (locationData) => {
      // console.log('Received location from native service:', locationData);
    });
    return () => {
      subscription.remove();
    };
  }, []);

  const requestAllAppPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const permissionsGranted = await LocationModule.requestAllLocationPermissions();
        if (!permissionsGranted) {
          Alert.alert(
            'Permissions Required',
            'Please grant all location permissions (including "Allow all the time") and notification permissions in app settings.'
          );
          return false;
        }
        const optimizationIgnored = await LocationModule.requestBatteryOptimizationExemption();
        if (!optimizationIgnored) {
          Alert.alert(
            'Battery Optimization',
            'To ensure continuous location tracking, please disable battery optimization for this app in your device settings.'
          );
          return false;
        }
        return true;
      } catch (error) {
        console.error('Error requesting permissions/optimization:', error);
        Alert.alert('Error', 'Could not request necessary permissions. Please check app settings.');
        return false;
      }
    }
    return true;
  };

  const handleCheckIn = async () => {
    if (!user) {
      Alert.alert('Error', 'User data not loaded. Please try again.');
      return;
    }
    const canProceed = await requestAllAppPermissions();
    if (!canProceed) {
      return;
    }
    setIsCheckInLoading(true);
    try {
      LocationModule.startLocationService();
      const now = new Date();
      setIsCheckedIn(true);
      setCheckInTime(now);
      setElapsedTime(0);
      const response = await api.post(
        '/add-timelogs',
        { user_id: user.id, type: 'check-in' }
      );
      if (response.data.success) {
        await fetchTodayTimelog();
        await fetchLogHistory();
      } else {
        setIsCheckedIn(false);
        setCheckInTime(null);
        setElapsedTime(0);
        LocationModule.stopLocationService();
        Alert.alert('Check-in Failed', response.data.message || 'Unknown error. Please try again.');
      }
    } catch (error) {
      console.error('Check-in error:', error);
      Alert.alert('Error occurred during check-in', error.message || 'Please try again.');
      setIsCheckedIn(false);
      setCheckInTime(null);
      setElapsedTime(0);
      LocationModule.stopLocationService();
    } finally {
      setIsCheckInLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!user) {
      Alert.alert('Error', 'User data not loaded. Please try again.');
      return;
    }
    setIsCheckOutLoading(true);
    setIsCheckedIn(false);
    LocationModule.stopLocationService();
    try {
      const response = await api.post(
        '/add-timelogs',
        { user_id: user.id, type: 'check-out' }
      );
      if (response.data.success) {
        await fetchTodayTimelog();
        await fetchLogHistory();
      } else {
        setIsCheckedIn(true);
        LocationModule.startLocationService();
        Alert.alert('Check-out Failed', response.data.message || 'Unknown error. Please try again.');
      }
    } catch (error) {
      console.error('Check-out error:', error);
      Alert.alert('Error occurred during check-out', error.message || 'Please try again.');
      setIsCheckedIn(true);
      LocationModule.startLocationService();
    } finally {
      setIsCheckOutLoading(false);
    }
  };

  const fetchTodayTimelog = async () => {
    if (!user || authLoading) return;
    setIsTodayLogLoading(true);
    try {
      const response = await api.post(
        `/timelogs/${user.id}`
      );
      if (response.data.success && response.data.data.length > 0) {
        const todayData = response.data.data[0];
        const punches = todayData.punches || [];
        const baseSeconds = timeStringToSeconds(todayData.total_hours);
        setElapsedTime(baseSeconds);
        let totalBreakSecs = 0;
        let currentCheckIn = null;
        let lastCheckOut = null;
        let isCurrentlyCheckedIn = false;
        punches.forEach((punch) => {
          const punchTime = new Date(punch.timestamp.replace(' ', 'T'));
          if (punch.type === 'check-in') {
            if (lastCheckOut) {
              totalBreakSecs += (punchTime - lastCheckOut) / 1000;
              lastCheckOut = null;
            }
            currentCheckIn = punchTime;
          } else if (punch.type === 'check-out' && currentCheckIn && punchTime > currentCheckIn) {
            currentCheckIn = null;
            lastCheckOut = punchTime;
          }
        });
        let liveCheckInTime = null;
        if (currentCheckIn) {
          liveCheckInTime = currentCheckIn;
          isCurrentlyCheckedIn = true;
        }
        setTodayLog({
          punches,
          totalBreakSecs,
          liveCheckInTime,
          isCurrentlyCheckedIn,
        });
        setIsCheckedIn(isCurrentlyCheckedIn);
        setCheckInTime(liveCheckInTime);
        setCheckOutTime(null);
        if (isCurrentlyCheckedIn) {
          LocationModule.startLocationService();
        } else {
          LocationModule.stopLocationService();
        }
      } else {
        setTodayLog(null);
        setElapsedTime(0);
        setIsCheckedIn(false);
        setCheckInTime(null);
        setCheckOutTime(null);
        LocationModule.stopLocationService();
      }
    } catch (error) {
      console.error('Error fetching today log:', error);
      LocationModule.stopLocationService();
    } finally {
      setIsTodayLogLoading(false);
    }
  };

  useEffect(() => {
    if (user && !authLoading) {
      fetchTodayTimelog();
    }
  }, [user, authLoading]);

  const fetchLogHistory = async () => {
    if (!user || authLoading) return;
    try {
      const response = await api.post(
        '/staff-timelog-range',
        {
          user_id: user.id,
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
        }
      );
      if (response.data.success && response.data.data.length > 0) {
        const formattedLogs = response.data.data.map((item, index) => ({
          id: index,
          date: new Date(item.date),
          checkInTime: item.check_in ? new Date(`${item.date}T${item.check_in}`) : null,
          checkOutTime: item.check_out ? new Date(`${item.date}T${item.check_out}`) : null,
          breakTime: convertTimeStringToSeconds(item.break_hours),
          totalWorkSeconds: convertTimeStringToSeconds(item.total_hours),
        }));
        setLogs(formattedLogs);
      } else {
        setLogs([]);
      }
    } catch (error) {
      console.error('Log history fetch failed:', error.response?.data || error.message);
      setLogs([]);
    }
  };
  useFocusEffect(
    useCallback(() => {
      if (user && !authLoading) {
        fetchTodayTimelog();
        fetchLogHistory();
      }
    }, [user, authLoading, startDate, endDate])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active' && user && !authLoading) {
        fetchTodayTimelog();
        fetchLogHistory();
      }
    });
    return () => {
      subscription.remove();
    };
  }, [user, authLoading, startDate, endDate]);


  const timeStringToSeconds = (timeStr) => {
    const [h, m, s] = timeStr.split(':').map(Number);
    return h * 3600 + m * 60 + s;
  };

  return (
    <ScrollView style={styles.container}>
      {/* Current Status Card */}
      <View style={styles.card}>
        <LinearGradient colors={['#f6861f', '#ffd166']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradientHeader} />
        <View style={styles.cardHeader}>
          <LinearGradient
            colors={['rgba(246, 134, 31, 0.1)', 'rgba(246, 134, 31, 0)']}
            start={{ x: 1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.titleGradient}
          >
            <View style={styles.cardTitleRow}>
              <Icon name="clock" size={25} color="#f6861f" style={{ marginRight: 6 }} />
              <Text style={styles.cardTitle}>Current Status</Text>
            </View>
          </LinearGradient>
        </View>
        <View style={styles.cardContent}>
          {isCheckedIn ? (
            <>
              <View style={styles.statusCard}>
                <View style={styles.statusCardCheckin}>
                  <Text style={styles.subText}>Working Time</Text>
                  <View style={styles.timerCircle}>
                    {isTodayLogLoading ? (
                      <ActivityIndicator size="large" color="#f6861f" />
                    ) : (
                      <Text style={styles.timerText}>
                        {formatElapsedTime(elapsedTime)}
                      </Text>
                    )}
                    <Text style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                      hrs&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;min&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;sec
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={handleCheckOut}
                  style={[styles.button, styles.redButton]}
                  disabled={isCheckOutLoading}
                >
                  {isCheckOutLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <AntIcon name="logout" size={18} color="#fff" />
                      <Text style={styles.buttonText}>Check Out</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View style={styles.statusCard}>
                <View style={styles.statusCardCheckin}>
                  <View style={styles.checkInCircle}>
                    <Icon name="clock" size={50} color="#fff" />
                  </View>
                  <Text style={styles.subText}>You are not checked in</Text>
                </View>
                <TouchableOpacity
                  onPress={handleCheckIn}
                  style={[styles.button, styles.orangeButton]}
                  disabled={isCheckInLoading}
                >
                  {isCheckInLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Icon name="clock" size={18} color="#fff" />
                      <Text style={styles.buttonText}>Check In</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
          <View style={styles.statusMeta}>
            <View style={styles.metaRow}>
              <Icon name="clock" size={16} color="#f6861f" />
              <Text style={styles.metaText}>Check-in time</Text>
              <Text style={styles.metaValue}>
                {todayLog?.punches?.length
                  ? format(
                    new Date(
                      todayLog.punches.find(p => p.type === 'check-in')?.timestamp.replace(' ', 'T')
                    ),
                    'p'
                  )
                  : '--:--'}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Icon name="pause" size={16} color="#f6861f" />
              <Text style={styles.metaText}>Break time</Text>
              <Text style={styles.metaValue}>
                {todayLog ? `${Math.floor(todayLog.totalBreakSecs / 3600)}h ${Math.floor((todayLog.totalBreakSecs % 3600) / 60)}m` : '0h 0m'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Log History Card */}
      <View style={styles.card}>
        <LinearGradient colors={['#f6861f', '#ffd166']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradientHeader} />
        <View style={styles.cardHeader}>
          <LinearGradient
            colors={['rgba(246, 134, 31, 0.1)', 'rgba(246, 134, 31, 0)']}
            start={{ x: 1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.titleGradient}
          >
            <View style={styles.cardTitleRow}>
              <Icon name="clock" size={25} color="#f6861f" style={{ marginRight: 6 }} />
              <Text style={styles.cardTitle}>History</Text>
            </View>
          </LinearGradient>
        </View>
        <View style={styles.dateRow}>
          <TouchableOpacity onPress={() => setShowStartPicker(true)} style={{ width: '48%' }}>
            <LinearGradient colors={['#ffd166', '#cc5c00']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.dateButton}>
              <View style={styles.dateButtonContent}>
                <Icon name="calendar" size={16} color="#fff" />
                <Text style={styles.dateText}>{format(startDate, 'MMM do, yyyy')}</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setShowEndPicker(true)} style={{ width: '48%' }}>
            <LinearGradient colors={['#ffd166', '#cc5c00']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.dateButton}>
              <View style={styles.dateButtonContent}>
                <Icon name="calendar" size={16} color="#fff" />
                <Text style={styles.dateText}>{format(endDate, 'MMM do, yyyy')}</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {showStartPicker && (
          <DateTimePicker
            value={startDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            minimumDate={new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - 7)}
            maximumDate={endDate}
            onChange={(event, selectedDate) => {
              setShowStartPicker(Platform.OS === 'ios');
              if (event.type === 'set' && selectedDate) {
                setStartDate(selectedDate);
                if (selectedDate > endDate) {
                  setEndDate(selectedDate);
                }
              }
            }}
          />
        )}

        {showEndPicker && (
          <DateTimePicker
            value={endDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            minimumDate={startDate}
            maximumDate={new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + 7)}
            onChange={(event, selectedDate) => {
              setShowEndPicker(Platform.OS === 'ios');
              if (event.type === 'set' && selectedDate) {
                setEndDate(selectedDate);
                if (selectedDate < startDate) {
                  setStartDate(selectedDate);
                }
              }
            }}
          />
        )}
        <View style={styles.cardContent}>
          {logs.length === 0 ? (
            <View style={styles.noLogBox}>
              <Icon name="clock" size={36} color="#cccccc" style={{ marginBottom: 6 }} />
              <Text style={styles.noLogText}>No logs found in the selected date range.</Text>
            </View>
          ) : (
            logs.map((log) => {
              const workHours = Math.floor(log.totalWorkSeconds / 3600);
              const workMinutes = Math.floor((log.totalWorkSeconds % 3600) / 60);
              const breakHours = Math.floor(log.breakTime / 3600);
              const breakMinutes = Math.floor((log.breakTime % 3600) / 60);
              return (
                <LinearGradient
                  key={log.id}
                  colors={['#ffffff', '#f6861f4d']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.logItemGradient}
                >
                  <View key={log.id} style={styles.logItem}>
                    <View style={styles.logHeader}>
                      <Text style={styles.logDate}>{format(log.date, 'EEE, MMM d')}</Text>
                      <View style={styles.durationBox}>
                        <Text style={styles.durationText}>{workHours}h {workMinutes}m</Text>
                      </View>
                    </View>
                    <View style={styles.logRow}>
                      <Text style={styles.logTime}>
                        {log.checkInTime && log.checkOutTime
                          ? `${format(log.checkInTime, 'p')} - ${format(log.checkOutTime, 'p')}`
                          : '--:--'}
                      </Text>
                      <Text style={styles.logBreak}>Break: {breakHours}h {breakMinutes}m</Text>
                    </View>
                  </View>
                </LinearGradient>
              );
            })
          )}
        </View>
      </View>
    </ScrollView >
  );
};

export default TimeLog;