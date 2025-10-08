import { Platform, NativeModules } from 'react-native';

const { LocationModule } = NativeModules;
/**
 * Saves user data (id, uuid, name) to Android's SharedPreferences via native module.
 * @param {object} userData - Object containing user's id, uuid, and name.
 * @param {string|number} userData.id - User's ID.
 * @param {string} [userData.uuid=''] - User's UUID.
 * @param {string} [userData.name=''] - User's name.
 * @param {string} [authToken=''] - The authentication token.
 */

export const checkAndPromptEnableLocation = async () => {
  if (Platform.OS === 'android' && LocationModule && LocationModule.promptEnableLocation) {
    try {
      const enabled = await LocationModule.promptEnableLocation();
      if (enabled) {
        console.log('Location is enabled, start tracking.');
      } else {
        console.log('User prompted to enable location.');
      }
      return enabled;
    } catch (error) {
      console.error('Error checking or prompting location:', error);
      return false;
    }
  } else {
    console.warn('LocationModule not available or platform is not Android.');
    return false;
  }
};

export const saveUserDataToNativePrefs = async (userData, authToken = '') => {
  if (Platform.OS === 'android' && LocationModule && LocationModule.saveUserDataToPrefs) {
    try {
      await LocationModule.saveUserDataToPrefs(
        userData.id ? String(userData.id) : '',
        userData.uuid || '',
        userData.name || '',
        authToken
      );
      console.log('User data saved to native SharedPreferences.');
    } catch (e) {
      console.error('Failed to save user data to native prefs:', e);
    }
  } else if (Platform.OS === 'ios') {
    console.log('iOS native preferences saving not implemented yet.');
  }
};

export const clearUserDataFromNativePrefs = async () => {
  if (Platform.OS === 'android' && LocationModule && LocationModule.saveUserDataToPrefs) {
    try {
      await LocationModule.saveUserDataToPrefs('', '', '', '');
      console.log('User data cleared from native SharedPreferences.');
    } catch (e) {
      console.error('Failed to clear user data from native prefs:', e);
    }
  } else if (Platform.OS === 'ios') {
    console.log('iOS native preferences clearing not implemented yet.');
  }
};

export const clearAllUserData = async () => {
  try {
    await AsyncStorage.clear();
    if (Platform.OS === 'android' && LocationModule && LocationModule.clearUserDataPrefs) {
      await LocationModule.clearUserDataPrefs();
    }
    console.log('All user data cleared.');
  } catch (e) {
    console.error('Failed to clear all user data:', e);
  }
};