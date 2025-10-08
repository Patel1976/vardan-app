import React, { useEffect, useState } from 'react';
import { View, Image, TouchableOpacity, Text, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import axios from '../context/axiosInstance';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';

const CustomHeader = () => {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { setIsLoggedIn } = useAuth();
  const { isHeaderDropdownOpen, setIsHeaderDropdownOpen } = useUI();
  const IMAGE_BASE_URL = 'https://59fc11b6dc47.ngrok-free.app/';
  useFocusEffect(
    React.useCallback(() => {
      const fetchUserData = async () => {
        const userData = await AsyncStorage.getItem('user_data');
        if (userData) setUser(JSON.parse(userData));
      };
      fetchUserData();
    }, [])
  );
  const userInitial = user?.name?.charAt(0)?.toUpperCase() || 'U';
  const toggleMenu = () => setIsHeaderDropdownOpen(prev => !prev);
  const closeMenu = () => setIsHeaderDropdownOpen(false);

  const handleLogout = async () => {
    const authToken = await AsyncStorage.getItem('auth_token');
    try {
      await axios.post(`/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
    } catch (err) {
      console.log('Logout API failed:', err.message);
    } finally {
      await AsyncStorage.multiRemove(['auth_token', 'user_data']);
      setIsLoggedIn(false);
    }
  };

  return (
    <>
      <View style={styles.headerContainer}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} />
        <View style={{ position: 'relative' }}>
          <TouchableOpacity onPress={toggleMenu} activeOpacity={1}>
            {user?.image ? (
              <Image source={{ uri: `${IMAGE_BASE_URL}${user.image}` }} style={styles.profileImage} />
            ) : (
              <View style={styles.initialCircle}>
                <Text style={styles.initialText}>{userInitial}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
      {isHeaderDropdownOpen && (
        <>
          <Pressable
            style={styles.overlay}
            onPress={closeMenu}
            accessibilityLabel="Close dropdown"
          />
          <View style={[styles.dropdown, { top: 50 }]}>
            <Pressable onPress={(e) => e.stopPropagation()}>
              <TouchableOpacity onPress={() => { closeMenu(); navigation.navigate('Profile'); }}
                style={styles.menuItemTouchable}
                accessibilityLabel="My Profile option"
              >
                <Text style={styles.menuItem}>My Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { closeMenu(); handleLogout(); }}
                style={styles.menuItemTouchable}
                accessibilityLabel="Logout option"
              >
                <Text style={[styles.menuItem, { color: 'red' }]}>Logout</Text>
              </TouchableOpacity>
            </Pressable>
          </View>
        </>
      )}
    </>
  );
};

export default CustomHeader;

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    width: '100%',
    backgroundColor: '#222222',
    height: '100%',
  },
  logo: {
    width: 120,
    height: 40,
    resizeMode: 'contain',
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#fff',
  },
  initialCircle: {
    width: 40,
    height: 40,
    backgroundColor: '#f6861f',
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    fontSize: 24,
    color: '#fff',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.0)',
    zIndex: 998,
  },
  dropdown: {
    position: 'absolute',
    right: 10,
    width: 160,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 5,
    zIndex: 1000,
  },
  menuItemTouchable: {
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  menuItem: {
    fontSize: 14,
    color: '#22222a',
  },
});