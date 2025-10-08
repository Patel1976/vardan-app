import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Login from './src/pages/Login';
import BottomTabs from './src/components/BottomTabs';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import SplashScreen from './src/components/SplashScreen';
import { UIProvider } from './src/context/UIContext';
import GlobalTouchHandler from './src/components/GlobalTouchHandler';
import { NativeModules, Platform } from 'react-native';
const { LocationModule } = NativeModules;

const Stack = createNativeStackNavigator();
const AppNavigator = () => {
  const { isLoggedIn } = useAuth();
  useEffect(() => {
    // if (Platform.OS === 'android') {
    //   LocationModule.requestStartupPermissions()
    //     .then(res => console.log(res))
    //     .catch(err => console.error(err));
    // }
    const checkPermissionsAndLocation = async () => {
      if (Platform.OS === 'android' && LocationModule) {
        try {
          // Request startup location & notification permissions
          await LocationModule.requestStartupPermissions();

          // Check if device location is enabled, prompt if not
          const enabled = await LocationModule.promptEnableLocation();
          if (enabled) {
            console.log('Device location is enabled.');
            // You can start location tracking service here if needed
          } else {
            console.log('User prompted to enable location.');
          }
        } catch (error) {
          console.error('Error checking or prompting location:', error);
        }
      }
    };

    checkPermissionsAndLocation();
  }, []);

  if (isLoggedIn === null) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isLoggedIn ? (
          <Stack.Screen name="MainApp" component={BottomTabs} />
        ) : (
          <Stack.Screen name="Login" component={Login} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const App = () => (
  <AuthProvider>
    <SafeAreaProvider>
      <UIProvider>
        {/* <GlobalTouchHandler> */}
        <AppNavigator />
        {/* </GlobalTouchHandler> */}
      </UIProvider>
    </SafeAreaProvider>
  </AuthProvider >
);

export default App;