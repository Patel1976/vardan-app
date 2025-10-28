import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  Platform,
  Alert,
  PermissionsAndroid,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Feather';
import { launchImageLibrary } from 'react-native-image-picker';
import { launchCamera } from 'react-native-image-picker';
import { format } from 'date-fns';
import styles from '../css/EmergencyLog.styles';
import axios from '../context/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EmergencyLog = () => {
  const today = new Date();
  const [endDate, setEndDate] = useState(today);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(today);
    d.setDate(today.getDate() - 7);
    return d;
  });
  const [image, setImage] = useState(null);
  const [reason, setReason] = useState('');
  const [logs, setLogs] = useState([]);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const IMAGE_BASE_URL = 'https://api.vardanrealty.com/';

  const requestCameraPermission = async () => {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Camera Permission',
          message: 'App needs access to your camera',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  const onPressImage = () => {
    Alert.alert(
      'Image Options',
      'Choose an option',
      [
        {
          text: 'Camera',
          onPress: handleCameraLaunch,
        },
        {
          text: 'Gallery',
          onPress: openImagePicker,
        },
      ],
      { cancelable: true }
    );
  };

  const openImagePicker = () => {
    const options = {
      mediaType: 'photo',
    };
    launchImageLibrary(options, (response) => {
      const asset = response.assets?.[0];
      if (asset?.uri) {
        setImage({
          uri: asset.uri,
          fileName: asset.fileName,
          type: asset.type,
        });
      }
    });
  };

  const handleCameraLaunch = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Camera permission is required');
      return;
    }
    const options = {
      mediaType: 'photo',
      saveToPhotos: true,
    };
    launchCamera(options, (response) => {
      const asset = response.assets?.[0];
      if (asset?.uri) {
        setImage({
          uri: asset.uri,
          fileName: asset.fileName,
          type: asset.type,
        });
      }
    });
  };

  const handleSubmit = async () => {
    try {
      if (!image?.uri || !reason.trim()) {
        Alert.alert('Validation', 'Please upload an image and enter a reason.');
        return;
      }
      setIsSubmitting(true);
      const userData = await AsyncStorage.getItem('user_data');
      const user = JSON.parse(userData);
      const userId = user.id;
      const formDataToSend = new FormData();
      formDataToSend.append('user_id', userId);
      formDataToSend.append('description', reason);
      formDataToSend.append('date', new Date().toISOString());
      formDataToSend.append('image', {
        uri: image.uri,
        type: image.type || 'image/jpeg',
        name: image.fileName || `emergency_${Date.now()}.jpg`
      });
      const response = await axios.post('/create-gallery-log', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (response.data.success) {
        Alert.alert('Success', 'Emergency log submitted successfully.');
        setReason('');
        setImage(null);
        fetchLogs();
      } else {
        Alert.alert('Error', response.data.message || 'Failed to submit log.');
      }
    } catch (error) {
      console.error('Submit Error:', error);
      Alert.alert('Error', 'Something went wrong while submitting the log.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      const user = JSON.parse(userData);
      const userId = user.id;
      const response = await axios.post('/emergency-log', {
        user_id: userId,
        startDate: format(startDate, 'yyyy-MM-dd'),
        endDate: format(endDate, 'yyyy-MM-dd'),
      });
      if (response.data.success) {
        const logsWithParsedDate = response.data.data.map((log) => ({
          ...log,
          createdAt: new Date(log.created_at),
        }));
        setLogs(logsWithParsedDate);
      } else {
        setLogs([]);
      }
    } catch (error) {
      console.error('Fetch Logs Error:', error);
      setLogs([]);
    }
  };

  const handleStartDateChange = (event, selectedDate) => {
    setShowStartPicker(Platform.OS === 'ios');
    if (event.type === 'set' && selectedDate) {
      let newStartDate = selectedDate;
      let newEndDate = endDate;
      const maxDays = 7; // changed from 30 to 7

      if (!endDate || endDate < newStartDate) {
        newEndDate = new Date(newStartDate.getTime() + maxDays * 24 * 60 * 60 * 1000);
        if (newEndDate > today) newEndDate = today;
      } else if ((newEndDate - newStartDate) / (1000 * 3600 * 24) > maxDays) {
        newEndDate = new Date(newStartDate.getTime() + maxDays * 24 * 60 * 60 * 1000);
        if (newEndDate > today) newEndDate = today;
      }

      setStartDate(newStartDate);
      setEndDate(newEndDate);

      onDateRangeChange?.(newStartDate, newEndDate);
    }
  };

  const handleEndDateChange = (event, selectedDate) => {
    setShowEndPicker(Platform.OS === 'ios');
    if (event.type === 'set' && selectedDate) {
      let newEndDate = selectedDate > today ? today : selectedDate;
      let newStartDate = startDate;
      const maxDays = 7; // changed from 30 to 7

      if ((newEndDate - newStartDate) / (1000 * 3600 * 24) > maxDays) {
        newStartDate = new Date(newEndDate.getTime() - maxDays * 24 * 60 * 60 * 1000);
      }

      setStartDate(newStartDate);
      setEndDate(newEndDate);

      onDateRangeChange?.(newStartDate, newEndDate);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [startDate, endDate]);

  return (
    <ScrollView style={styles.container}>
      {/* Emergency Log Submission */}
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
              <Icon name="alert-triangle" size={25} color="#f6861f" style={{ marginRight: 6 }} />
              <Text style={styles.cardTitle}>Emergency Log Report</Text>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.cardContent}>
          {/* Upload */}
          <View style={styles.fieldLabelRow}>
            <Icon name="image" size={16} color="#f6861f" />
            <Text style={styles.fieldLabelText}>Upload Image</Text>
          </View>
          <TouchableOpacity style={styles.imageBox} onPress={onPressImage} disabled={isSubmitting}>
            <View style={styles.imageBoxContent}>
              {image ? (
                <Image source={{ uri: image.uri }} style={styles.previewImage} />
              ) : (
                <View style={{ alignItems: 'center' }}>
                  <Icon name="image" size={32} color="#f6861f66" />
                  <Text style={styles.uploadText}>Click Here To Upload Image</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          {/* Reason */}
          <View style={styles.fieldLabelRow}>
            <Icon name="file-text" size={16} color="#f6861f" />
            <Text style={styles.fieldLabelText}>Description</Text>
          </View>
          <TextInput
            style={styles.textArea}
            placeholder="Describe your emergency..."
            placeholderTextColor="#666"
            value={reason}
            onChangeText={setReason}
            editable={!isSubmitting}
            multiline={true}
          />

          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Icon name="alert-triangle" size={18} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.submitButtonText}>Submit</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Log History */}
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

        {/* Date Filter */}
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
            maximumDate={today}
            onChange={handleStartDateChange}
          />
        )}

        {showEndPicker && (
          <DateTimePicker
            value={endDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            minimumDate={startDate}
            maximumDate={today}
            onChange={handleEndDateChange}
          />
        )}

        <View style={styles.cardContent}>
          {logs.length === 0 ? (
            <View style={styles.noLogBox}>
              <Icon name="alert-triangle" size={50} color="#f6861f" style={{ marginBottom: 10 }} />
              <Text style={styles.noLogText}>No emergency logs found in the selected date range.</Text>
            </View>
          ) : (
            logs.map((log) => (
              <LinearGradient
                key={log.id}
                colors={['#ffffff', '#f1f0fb']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={styles.logItem}
              >
                <TouchableOpacity onPress={() => log.image_path && setPreviewImage(log.image_path)}>
                  <View style={styles.logHeaderRow}>
                    <Text style={styles.logReason} numberOfLines={2}>{log.description}</Text>
                    <View style={styles.logDateBadge}>
                      <Text style={styles.logDate}>{format(log.createdAt, 'MMM dd, yyyy')}</Text>
                    </View>
                  </View>
                  {log.image_path ? (
                    typeof log.image_path === 'string' ? (
                      <Image
                        source={{ uri: `${IMAGE_BASE_URL}${log.image_path}` }}
                        style={styles.logImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <Image
                        source={log.image_path}
                        style={styles.logImage}
                        resizeMode="cover"
                      />
                    )
                  ) : (
                    <Text style={styles.uploadText}>No Image Uploaded</Text>
                  )}
                </TouchableOpacity>
              </LinearGradient>
            ))
          )}
        </View>
      </View>

      {/* Modal Preview */}
      <Modal visible={!!previewImage} transparent onRequestClose={() => setPreviewImage(null)}>
        <View style={styles.modalBackground}>
          {typeof previewImage === 'string' ? (
            <Image
              source={{ uri: `${IMAGE_BASE_URL}${previewImage}` }}
              style={styles.fullImage}
              resizeMode="contain"
            />
          ) : (
            <Image source={previewImage} style={styles.fullImage} resizeMode="contain" />
          )}
          <TouchableOpacity style={styles.closeButton} onPress={() => setPreviewImage(null)}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </ScrollView>
  );
};

export default EmergencyLog;