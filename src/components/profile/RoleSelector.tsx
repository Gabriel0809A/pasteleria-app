import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { UserRole } from '../../types';

interface RoleSelectorProps {
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
}

export const RoleSelector: React.FC<RoleSelectorProps> = ({ currentRole, onSelectRole }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.inputLabel}>Tipo de Usuario / Rol</Text>
      <View style={styles.roleToggleRow}>
        <TouchableOpacity
          style={[styles.roleOption, currentRole === 'cliente' && styles.activeRoleOption]}
          onPress={() => onSelectRole('cliente')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="person-outline"
            size={16}
            color={currentRole === 'cliente' ? COLORS.white : COLORS.textDark}
          />
          <Text style={[styles.roleOptionText, currentRole === 'cliente' && styles.activeRoleOptionText]}>
            Cliente
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleOption, currentRole === 'vendedor' && styles.activeRoleOption]}
          onPress={() => onSelectRole('vendedor')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="storefront-outline"
            size={16}
            color={currentRole === 'vendedor' ? COLORS.white : COLORS.textDark}
          />
          <Text style={[styles.roleOptionText, currentRole === 'vendedor' && styles.activeRoleOptionText]}>
            Vendedor
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMedium,
    marginBottom: 6,
  },
  roleToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4ECE4',
    borderRadius: 12,
    height: 44,
    gap: 6,
  },
  activeRoleOption: {
    backgroundColor: COLORS.primary,
  },
  roleOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  activeRoleOptionText: {
    color: COLORS.white,
  },
});
