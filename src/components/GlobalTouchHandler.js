import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useUI } from '../context/UIContext';

const GlobalTouchHandler = ({ children }) => {
  const { setIsHeaderDropdownOpen } = useUI();

  const handleGlobalPress = () => {
    setIsHeaderDropdownOpen(false);
  };

  return (
    <View style={styles.container} pointerEvents="box-none">
      <Pressable
        style={styles.overlay}
        onPress={handleGlobalPress}
        pointerEvents="box-none" // don't block child scrolls/taps
      >
        {children}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
  },
});

export default GlobalTouchHandler;
