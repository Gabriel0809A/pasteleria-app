import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

interface GoogleAuthButtonProps {
  onPress: () => void;
  loading?: boolean;
}

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({ onPress, loading }) => {
  return (
    <TouchableOpacity
      style={styles.googleButton}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.85}
    >
      <Ionicons name="logo-google" size={18} color="#EA4335" />
      <Text style={styles.googleButtonText}>Continuar con Google</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    width: '100%',
    height: 50,
    borderRadius: 25,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  googleButtonText: {
    color: COLORS.textDark,
    fontSize: 14,
    fontWeight: '700',
  },
});
