import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import styles from '../css/Profile.styles';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../context/axiosInstance';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const { user, setUser } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const IMAGE_BASE_URL = 'https://59fc11b6dc47.ngrok-free.app/';
  useEffect(() => {
    const fetchUserData = async () => {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        const imageUrl = parsedUser.image
          ? `${IMAGE_BASE_URL}${parsedUser.image}`
          : null;
        setFormData({
          username: parsedUser.name || '',
          email: parsedUser.email || '',
          department: parsedUser.department || '',
          address: parsedUser.address || '',
          phone: parsedUser.phone || '',
          profilePicture: imageUrl,
        });
      }
    };
    fetchUserData();
  }, []);

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'App needs access to your camera',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const onPressImage = () => {
    Alert.alert(
      'Select Image',
      'Choose an option',
      [
        { text: 'Camera', onPress: handleCameraLaunch },
        { text: 'Gallery', onPress: openImagePicker },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const openImagePicker = () => {
    const options = { mediaType: 'photo' };
    launchImageLibrary(options, (response) => {
      const asset = response.assets?.[0];
      if (asset?.uri) {
        setFormData({
          ...formData,
          profilePicture: asset.uri,
          profilePictureName: asset.fileName,
          profilePictureType: asset.type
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
    const options = { mediaType: 'photo', saveToPhotos: true };
    launchCamera(options, (response) => {
      const asset = response.assets?.[0];
      if (asset?.uri) {
        setFormData({
          ...formData,
          profilePicture: asset.uri,
          profilePictureName: asset.fileName,
          profilePictureType: asset.type
        });
      }
    });
  };

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    try {
      setIsSaving(true);
      const userData = await AsyncStorage.getItem('user_data');
      const parsedUser = JSON.parse(userData);
      const userId = parsedUser.id;
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.username);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('department', formData.department);
      formDataToSend.append('address', formData.address);
      formDataToSend.append('phone', formData.phone);
      if (formData.profilePicture) {
        formDataToSend.append('image', {
          uri: formData.profilePicture,
          type: formData.profilePictureType || 'image/jpeg',
          name: formData.profilePictureName || `profile_${userId}.${(formData.profilePictureType || 'jpeg').split('/')[1]}`
        });
      }
      formDataToSend.append('_method', 'PUT');
      const response = await api.post(
        `/staff-user-update/${userId}`,
        formDataToSend,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      console.log('Response:', response.data);
      if (response.data.success) {
        Alert.alert('Success', 'Profile updated successfully');
        setIsEditing(false);
        const updatedUser = response.data.data;
        await AsyncStorage.setItem('user_data', JSON.stringify(updatedUser));
        setUser(updatedUser);
        const imageForDisplay = updatedUser.image
          ? `${IMAGE_BASE_URL}${updatedUser.image}`
          : null;
        setFormData((prev) => ({
          ...prev,
          username: updatedUser.name || '',
          email: updatedUser.email || '',
          department: updatedUser.department || '',
          address: updatedUser.address || '',
          phone: updatedUser.phone || '',
          profilePicture: imageForDisplay,
        }));
      } else {
        Alert.alert('Update Failed', response.data.message);
      }
    } catch (error) {
      console.error('Update error:', error.response?.data || error.message);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <LinearGradient colors={['#f6861f', '#ffd166']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradientHeader} />
        <View style={styles.headerContainer}>
          <LinearGradient
            colors={['rgba(246, 134, 31, 0.1)', 'rgba(246, 134, 31, 0)']}
            start={{ x: 1, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.profilePictureContainer}
          >
            <View style={styles.avatarContainer}>
              {formData.profilePicture ? (
                <Image source={{ uri: formData.profilePicture }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>
                    {formData.username?.charAt(0).toUpperCase() || 'U'}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.cardTitleRow}>
              <Text style={styles.name}>{formData.username}</Text>
              <Text style={styles.phone}>{user?.phone}</Text>
            </View>

            {isEditing && (
              <View style={styles.changeButton}>
                <TouchableOpacity onPress={onPressImage} style={styles.changePhotoButton} disabled={isSaving}>
                  <Icon name="camera" size={16} color="#f6861f" />
                  <Text style={styles.changePhotoButtonText}>Change Photo</Text>
                </TouchableOpacity>
              </View>
            )}
          </LinearGradient>
        </View>

        {!isEditing ? (
          <View style={styles.infoSection}>
            <LinearGradient
              colors={['rgba(246, 134, 31, 0.1)', 'rgba(246, 134, 31, 0)']}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 1 }}
              style={styles.infoBoxContainer}
            >
              <View style={styles.infoBox}>
                <View style={styles.imageBox}>
                  <Icon name="mail" size={18} color="#fff" />
                </View>
                <View style={styles.labelBox}>
                  <Text style={styles.label}>Email</Text>
                  <Text style={styles.infoText}>{user?.email}</Text>
                </View>
              </View>
            </LinearGradient>
            <LinearGradient
              colors={['rgba(246, 134, 31, 0.1)', 'rgba(246, 134, 31, 0)']}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 1 }}
              style={styles.infoBoxContainer}
            >
              <View style={styles.infoBox}>
                <View style={styles.imageBox}>
                  <Icon name="briefcase" size={18} color="#fff" />
                </View>
                <View style={styles.labelBox}>
                  <Text style={styles.label}>Department</Text>
                  <Text style={styles.infoText}>{user?.department}</Text>
                </View>
              </View>
            </LinearGradient>
            <LinearGradient
              colors={['rgba(246, 134, 31, 0.1)', 'rgba(246, 134, 31, 0)']}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 1 }}
              style={styles.infoBoxContainer}
            >
              <View style={styles.infoBox}>
                <View style={styles.imageBox}>
                  <Icon name="map-pin" size={18} color="#fff" />
                </View>
                <View style={styles.labelBox}>
                  <Text style={styles.label}>Address</Text>
                  <Text style={styles.infoText}>{user?.address}</Text>
                </View>
              </View>
            </LinearGradient>
            <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
              <Icon name="edit" size={18} color="#fff" />
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formSection}>
            <Text style={styles.label}><Icon name="user" size={14} color="#f6861f" /> Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Name"
              placeholderTextColor="#666"
              value={formData.username}
              onChangeText={(text) => handleChange('username', text)}
              editable={!isSaving}
            />

            <Text style={styles.label}><Icon name="mail" size={14} color="#f6861f" /> Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#666"
              value={formData.email}
              onChangeText={(text) => handleChange('email', text)}
              editable={!isSaving}
            />

            <Text style={styles.label}><Icon name="briefcase" size={14} color="#f6861f" /> Department</Text>
            <TextInput
              style={styles.input}
              placeholder="Department"
              placeholderTextColor="#666"
              value={formData.department}
              onChangeText={(text) => handleChange('department', text)}
              editable={!isSaving}
            />

            <Text style={styles.label}><Icon name="map-pin" size={14} color="#f6861f" /> Address</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              multiline
              placeholder="Address"
              placeholderTextColor="#666"
              value={formData.address}
              onChangeText={(text) => handleChange('address', text)}
              editable={!isSaving}
            />

            <View style={styles.formButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setIsEditing(false)} disabled={isSaving}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSubmit} disabled={isSaving}>
                {isSaving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default Profile;