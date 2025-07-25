import React, { useEffect, useState } from 'react';
import { View, Image, TouchableOpacity, Text, StyleSheet } from 'react-native';
import axios from '../context/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';

const CustomHeader = ({ toggleMenu, menuVisible }) => {
  const { setIsLoggedIn } = useAuth();
  const navigation = useNavigation();
  const [user, setUser] = useState(null);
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
  const handleLogout = async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      await axios.post(`/auth/logout`, {});
    } catch (err) {
      console.log('Logout API failed:', err.message);
    } finally {
      await AsyncStorage.multiRemove(['auth_token', 'user_data']);
      setIsLoggedIn(false);
    }
  };

  return (
    <View style={styles.headerContainer}>
      <Image source={require('../../assets/logo.png')} style={styles.logo} />

      <View style={{ position: 'relative' }}>
        <TouchableOpacity onPress={toggleMenu}>
          {user?.image ? (
            <Image
              source={{ uri: `${user.image}` }}
              style={styles.profileImage}
            />
          ) : (
            <View style={styles.initialCircle}>
              <Text style={styles.initialText}>{userInitial}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Dropdown Menu */}
        {menuVisible && (
          <View style={styles.dropdown}>
            <TouchableOpacity
              onPress={() => {
                toggleMenu();
                navigation.navigate('Profile');
              }}
            >
              <Text style={styles.menuItem}>My Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                toggleMenu();
                handleLogout();
              }}
            >
              <Text style={[styles.menuItem, { color: 'red' }]}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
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
    height: 70,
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
  dropdown: {
    position: 'absolute',
    top: 50,
    right: 0,
    width: 160,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 5,
    zIndex: 999,
  },
  menuItem: {
    paddingVertical: 7,
    fontSize: 14,
    color: '#22222a',
  },
});