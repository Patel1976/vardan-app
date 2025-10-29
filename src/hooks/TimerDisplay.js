import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import styles from '../css/timelog.styles';

const formatElapsedTime = (totalSeconds) => {
  const hrs = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
  const mins = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
  const secs = (totalSeconds % 60).toString().padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
};

const TimerDisplay = ({ isCheckedIn, initialBaseSeconds, isLoading }) => {
  const [elapsedTime, setElapsedTime] = useState(initialBaseSeconds);

  useEffect(() => {
    setElapsedTime(initialBaseSeconds);
  }, [initialBaseSeconds]);

  useEffect(() => {
    let interval;
    if (isCheckedIn && !isLoading) {
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isCheckedIn, isLoading, initialBaseSeconds]);

  return (
    <View style={styles.timerCircle}>
      {isLoading ? (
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
  );
};

export default TimerDisplay;