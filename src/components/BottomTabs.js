import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AntDesign from 'react-native-vector-icons/AntDesign';
import Feather from 'react-native-vector-icons/Feather';
import { useUI } from '../context/UIContext';

import Dashboard from '../pages/dashboard';
import TimeLog from '../pages/timeLog';
import EmergencyLog from '../pages/emergencyLog';
import Profile from '../pages/profile';
import CustomHeader from '../components/CustomHeader';

const Tab = createBottomTabNavigator();
const BottomTabs = () => {
  const insets = useSafeAreaInsets();
  const { isHeaderDropdownOpen, setIsHeaderDropdownOpen } = useUI();

  const getScreenOptions = (navigation) => ({
    headerTitle: () => <CustomHeader />,
    headerStyle: {
      backgroundColor: '#222222',
      height: Platform.OS === 'android' ? 60 + insets.top : 60,
    },
    tabBarActiveTintColor: '#f6861f',
    tabBarInactiveTintColor: '#ffffff',
    tabBarStyle: {
      backgroundColor: '#222222',
      height: 75 + insets.bottom,
      paddingTop: 10,
    },
    tabBarLabelStyle: {
      fontSize: 12,
      fontWeight: '500',
    },
  });

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator initialRouteName="Time Logs"
       screenListeners={{
          tabPress: () => {
            if (isHeaderDropdownOpen) {
              setIsHeaderDropdownOpen(false);
            }
          },
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={Dashboard}
          options={({ navigation }) => ({
            ...getScreenOptions(navigation),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={[
                  styles.iconWrapper,
                  focused && styles.activeIconBackground,
                ]}
              >
                <AntDesign name="home" size={22} color={color} />
              </View>
            ),
          })}
        />
        <Tab.Screen
          name="Time Logs"
          component={TimeLog}
          options={({ navigation }) => ({
            ...getScreenOptions(navigation),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={[
                  styles.iconWrapper,
                  focused && styles.activeIconBackground,
                ]}
              >
                <Feather name="clock" size={22} color={color} />
              </View>
            ),
          })}
        />
        <Tab.Screen
          name="Emergency"
          component={EmergencyLog}
          options={({ navigation }) => ({
            ...getScreenOptions(navigation),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={[
                  styles.iconWrapper,
                  focused && styles.activeIconBackground,
                ]}
              >
                <Feather name="alert-triangle" size={22} color={color} />
              </View>
            ),
          })}
        />
        <Tab.Screen
          name="Profile"
          component={Profile}
          options={({ navigation }) => ({
            ...getScreenOptions(navigation),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={[
                  styles.iconWrapper,
                  focused && styles.activeIconBackground,
                ]}
              >
                <Feather name="user" size={22} color={color} />
              </View>
            ),
          })}
        />
      </Tab.Navigator>
    </View >
  );
};

export default BottomTabs;

const styles = StyleSheet.create({
  iconWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    height: 35,
    width: 35,
    marginBottom: 10,
  },
  activeIconBackground: {
    backgroundColor: '#f6861f1a',
    borderRadius: 50,
    padding: 5,
  },
});