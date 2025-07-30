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
import axios from '../context/axiosInstance';
import RNFS from 'react-native-fs';

const Profile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [user, setUser] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    const fetchUserData = async () => {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        const imageForDisplay = parsedUser.image?.startsWith('data:')
          ? parsedUser.image
          : parsedUser.image
            ? `data:image/jpeg;base64,${parsedUser.image}`
            : null;
        setFormData({
          username: parsedUser.name || '',
          email: parsedUser.email || '',
          department: parsedUser.department || '',
          address: parsedUser.address || '',
          phone: parsedUser.phone || '',
          profilePicture: imageForDisplay,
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

  const convertToBase64 = async (uri) => {
    try {
      const base64 = await RNFS.readFile(uri, 'base64');
      return base64;
    } catch (err) {
      console.error('Error converting to base64:', err);
      return null;
    }
  };

  const openImagePicker = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
    };
    launchImageLibrary(options, async (response) => {
      const asset = response.assets?.[0];
      if (asset?.uri) {
        const base64 = await convertToBase64(asset.uri);
        if (base64) {
          setFormData({
            ...formData,
            profilePicture: `data:${asset.type};base64,${base64}`,
          });
        }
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
      includeBase64: false,
      saveToPhotos: true,
    };
    launchCamera(options, async (response) => {
      const asset = response.assets?.[0];
      if (asset?.uri) {
        const base64 = await convertToBase64(asset.uri);
        if (base64) {
          setFormData({
            ...formData,
            profilePicture: `data:${asset.type};base64,${base64}`,
          });
        }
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
      const imageForBackend = formData.profilePicture?.startsWith('data:')
        ? formData.profilePicture.split(',')[1]
        : formData.profilePicture;
      const payload = {
        name: formData.username,
        email: formData.email,
        department: formData.department,
        address: formData.address,
        phone: formData.phone,
        image: imageForBackend,
      };
      const response = await axios.put(
        `/staff-user-update/${userId}`,
        payload
      );
      if (response.data.success) {
        Alert.alert('Success', 'Profile updated successfully');
        setIsEditing(false);
        await AsyncStorage.setItem('user_data', JSON.stringify({
          ...response.data.data,
          image: imageForBackend,
        }));
        setUser(response.data.data);
      } else {
        Alert.alert('Update Failed', response.data.message);
      }
    } catch (error) {
      console.error('Update error:', error.response?.data || error.message);
      Alert.alert('Error', 'Failed to update profile');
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
              value={formData.username}
              onChangeText={(text) => handleChange('username', text)}
              editable={!isSaving}
            />

            <Text style={styles.label}><Icon name="mail" size={14} color="#f6861f" /> Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={formData.email}
              onChangeText={(text) => handleChange('email', text)}
              editable={!isSaving}
            />

            <Text style={styles.label}><Icon name="briefcase" size={14} color="#f6861f" /> Department</Text>
            <TextInput
              style={styles.input}
              placeholder="Department"
              value={formData.department}
              onChangeText={(text) => handleChange('department', text)}
              editable={!isSaving}
            />

            <Text style={styles.label}><Icon name="map-pin" size={14} color="#f6861f" /> Address</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              multiline
              placeholder="Address"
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