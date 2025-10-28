import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, FlatList } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { format } from 'date-fns';
import AntDesign from 'react-native-vector-icons/AntDesign';
import Feather from 'react-native-vector-icons/Feather';
import styles from '../css/dashboard.styles';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from '../context/axiosInstance';
import { useFocusEffect } from '@react-navigation/native';
import { useLoader } from '../context/LoaderContext';

const today = new Date();

const Dashboard = () => {
  const [todayLog, setTodayLog] = useState(null);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [summary, setSummary] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [userId, setUserId] = useState(null);
  const isOnBreak = false;

  useFocusEffect(
    useCallback(() => {
      const loadUserAndLogs = async () => {
        const userData = await AsyncStorage.getItem('user_data');
        if (userData) {
          const user = JSON.parse(userData);
          setUserId(user.id);
          fetchTodayLog(user.id);
          fetchWeeklyLog(user.id);
        }
      };
      loadUserAndLogs();
      return () => {
        console.log('Dashboard unmounted');
      };
    }, [])
  );

  useEffect(() => {
    let timer;
    if (isCheckedIn) {
      timer = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isCheckedIn]);

  const fetchTodayLog = async (id) => {
    try {
      const res = await axios.post(`/dashboard-today-log/${id}`);
      if (res.data.success && res.data.data.length > 0) {
        const log = res.data.data[0];
        setTodayLog(log);
        if (log.check_in) {
          const punches = log.punches || [];
          const latestCheckIn = punches.slice().reverse().find(p => p.type === 'check-in');
          const lastPunchType = punches.length > 0 ? punches[punches.length - 1].type : null;
          const baseSeconds = timeStringToSeconds(log.total_hours);
          setElapsedTime(baseSeconds);
          if (lastPunchType === 'check-in') {
            setIsCheckedIn(true);
          } else {
            setIsCheckedIn(false);
          }
          if (latestCheckIn) {
            const checkInTime = new Date(latestCheckIn.timestamp.replace(' ', 'T'));
          }
        }
      }
    } catch (err) {
      console.error('Today Log Fetch Error:', err);
    }
  };

  const fetchWeeklyLog = async (id) => {
    try {
      const res = await axios.post(`/dashboard-weekly-log/${id}`);
      console.log("Weekly Log Response:", res.data);
      if (res.data.success) {
        const { summary, recent_logs } = res.data.data;
        const todayStr = format(today, 'yyyy-MM-dd');
        const filteredLogs = recent_logs.filter(log => log.date !== todayStr);
        setSummary({
          totalHours: formatTimeHHMM(summary.total_hours),
          presentDays: summary.present_days,
          averageHours: formatTimeHHMM(summary.avg_per_day),
          totalBreakTime: formatTimeHHMM(summary.total_break),
        });
        setRecentLogs(filteredLogs);
        console.log("Log", res.data);
      }
    } catch (err) {
      console.error('Weekly Log Fetch Error:', err);
    }
  };

  const formatTimeHHMM = (timeStr) => {
    if (!timeStr) return "00h 00m";
    const [h = 0, m = 0] = timeStr.split(":").map(Number);
    return `${h.toString().padStart(2, "0")}h ${m.toString().padStart(2, "0")}m`;
  };

  const timeStringToFloat = (timeStr) => {
    const parts = timeStr.split(':').map(Number);
    const [h, m, s] = [parts[0] || 0, parts[1] || 0, parts[2] || 0];
    return h + m / 60 + s / 3600;
  };

  const timeStringToSeconds = (timeStr) => {
    const [h, m, s] = timeStr.split(':').map(Number);
    return h * 3600 + m * 60 + s;
  };

  const formatBreakTime = (timeStr) => {
    if (!timeStr) return "00h 00m";
    const [h, m] = timeStr.split(":").map(Number);
    return `${h.toString().padStart(2, "0")}h ${m.toString().padStart(2, "0")}m`;
  };

  const formatElapsedTime = (totalSeconds) => {
    const hrs = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const mins = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const secs = (totalSeconds % 60).toString().padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  };

  return (
    <ScrollView style={styles.container}>
      {/* Today's Log */}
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
              <Feather name="clock" size={25} color="#f6861f" style={{ marginRight: 6 }} />
              <Text style={styles.cardTitle}>
                Today’s Log - {format(today, 'EEE, MMM d')}
              </Text>
            </View>
          </LinearGradient>
        </View>
        <View style={styles.cardContent}>
          {todayLog?.check_in ? (
            <>
              <Text style={styles.subText}>
                {isOnBreak ? "On Break" : "Working Time"}
              </Text>
              <Text style={styles.elapsedTime}>{formatElapsedTime(elapsedTime)}</Text>

              <View style={styles.row}>
                <View style={styles.block}>
                  <Text style={styles.blockLabel}>Check In</Text>
                  <Text style={styles.blockValue}>
                    {todayLog?.check_in
                      ? format(new Date(`${todayLog.date}T${todayLog.check_in}`), 'hh:mm a')
                      : '--:--'}
                  </Text>
                </View>
                <View style={styles.block}>
                  <Text style={styles.blockLabel}>Break Time</Text>
                  <Text style={styles.blockValue}>{formatBreakTime(todayLog.break_hours)}</Text>
                </View>
              </View>
            </>
          ) : (
            <View style={{ padding: 10, alignItems: 'center' }}>
              <Text style={[styles.noData, { color: '#888891' }]}>You haven't checked in today.</Text>
              <Text style={[styles.noData, { color: '#22222a' }]}>Go to Time Logs to start tracking your time.</Text>
            </View>
          )}
        </View>
      </View>

      {/* Weekly Report */}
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
              <AntDesign name="areachart" size={25} color="#f6861f" style={{ marginRight: 6 }} />
              <Text style={styles.cardTitle}>Weekly Report</Text>
            </View>
          </LinearGradient>
        </View>
        <View style={styles.cardContent}>
          <View style={styles.grid}>
            <ReportItem label="Total Hours" value={summary?.totalHours || '00h 00m'} />
            <ReportItem label="Present Days" value={`${summary?.presentDays || '0'}/7`} />
            <ReportItem label="Avg. Hours/Day" value={summary?.averageHours || '00h 00m'} />
            <ReportItem label="Total Break" value={summary?.totalBreakTime || '00h 00m'} />
          </View>
        </View>
      </View>

      {/* Recent Logs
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
              <Feather name="clock" size={25} color="#f6861f" style={{ marginRight: 6 }} />
              <Text style={styles.cardTitle}>Recent Logs</Text>
            </View>
          </LinearGradient>
        </View>
        <View style={styles.cardContent}>
          {recentLogs.length > 0 ? (
            recentLogs.map((item) => {
              const [totalHours, totalMinutes] = (item.total_hours || '00:00').split(':');
              const [breakHours, breakMinutes] = (item.break_hours || '00:00').split(':');

              return (
                <LinearGradient
                  key={item.date}
                  colors={['#ffffff', '#f6861f4d']}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={styles.logItemGradient}
                >
                  <View style={styles.logItem}>
                    <View style={[styles.logInfo, { justifyContent: 'space-between' }]}>
                      <Text style={styles.logDate}>{format(new Date(item.date), 'EEE, MMM d')}</Text>
                      <View style={styles.durationBox}>
                        <Text style={styles.logDuration}>{totalHours}h {totalMinutes}m</Text>
                      </View>
                    </View>
                    <View style={[styles.logInfo, { justifyContent: 'space-between' }]}>
                      <Text style={styles.logTime}>
                        {item.check_in ? format(new Date(`${item.date}T${item.check_in}`), 'hh:mm a') : '--:--'} - {item.check_out ? format(new Date(`${item.date}T${item.check_out}`), 'hh:mm a') : '--:--'}
                      </Text>
                      <Text style={styles.logBreak}>Break: {breakHours}h {breakMinutes}m</Text>
                    </View>
                  </View>
                </LinearGradient>
              );
            })
          ) : (
            <View style={{ padding: 10, alignItems: 'center' }}>
              <Text style={[styles.noData, { color: '#22222a' }]}>No recent logs found.</Text>
            </View>
          )}
        </View>
      </View> */}
    </ScrollView>
  );
};

const ReportItem = ({ label, value }) => (
  <LinearGradient
    colors={['#ffffff', '#f6861f4d']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={styles.reportItem}
  >
    <Text style={styles.reportLabel}>{label}</Text>
    <Text style={styles.reportValue}>{value}</Text>
  </LinearGradient>
);

export default Dashboard;