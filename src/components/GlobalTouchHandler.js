import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useUI } from '../context/UIContext';

const GlobalTouchHandler = ({ children }) => {
  const { setIsHeaderDropdownOpen } = useUI();

  const handleGlobalPress = () => {
    // Close dropdown when tapping anywhere
    setIsHeaderDropdownOpen(false);
  };

  return (
    <Pressable style={styles.fullScreen} onPress={handleGlobalPress}>
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
  },
});

export default GlobalTouchHandler;
