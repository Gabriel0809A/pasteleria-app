import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { UserRole } from '../../types';

interface ProfileFormProps {
  fullName: string;
  phone: string;
  onChangePhone: (text: string) => void;
  userRole?: UserRole;
  sellerSpecialty?: string;
  onChangeSellerSpecialty?: (specialty: string) => void;
  onSave: () => void;
  isSaved?: boolean;
}

const SELLER_SPECIALTIES = [
  'Chef Repostero / Repostera',
  'Maestro Repostero / Repostera',
  'Pastelero / Pastelera Artesanal',
  'Especialista en Cupcakes y Postres',
  'Panadero / Panadera Fine',
  'Repostero / Repostera General',
];

export const ProfileForm: React.FC<ProfileFormProps> = ({
  fullName,
  phone,
  onChangePhone,
  userRole = 'cliente',
  sellerSpecialty = 'Chef Repostero / Repostera',
  onChangeSellerSpecialty,
  onSave,
  isSaved,
}) => {
  return (
    <View style={styles.formContainer}>
      <Text style={styles.formSectionTitle}>Información de la Cuenta</Text>

      {/* Name Field (Non-editable / Locked as requested) */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Nombre completo (Bloqueado)</Text>
        <View style={[styles.inputWrapper, styles.disabledInputWrapper]}>
          <Ionicons name="person-outline" size={20} color={COLORS.textMedium} style={styles.inputIcon} />
          <TextInput
            style={[styles.input, styles.disabledInput]}
            value={fullName}
            editable={false}
          />
          <Ionicons name="lock-closed" size={18} color={COLORS.textMedium} />
        </View>
      </View>

      {/* Phone Field (Editable) */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Teléfono de contacto</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="call-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={onChangePhone}
            keyboardType="phone-pad"
            placeholder="Ej. +51 987 654 321"
            placeholderTextColor={COLORS.textLight}
          />
        </View>
      </View>

      {/* Seller Specialty Selector in Account Info */}
      {userRole === 'vendedor' && (
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Especialidad de Vendedor / Repostero</Text>
          <View style={styles.specialtiesContainer}>
            {SELLER_SPECIALTIES.map((item) => {
              const isSelected = item === sellerSpecialty;
              return (
                <TouchableOpacity
                  key={item}
                  style={[styles.specialtyChip, isSelected && styles.activeSpecialtyChip]}
                  onPress={() => onChangeSellerSpecialty && onChangeSellerSpecialty(item)}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name={isSelected ? 'star' : 'star-outline'}
                    size={14}
                    color={isSelected ? COLORS.white : COLORS.primary}
                  />
                  <Text style={[styles.specialtyText, isSelected && styles.activeSpecialtyText]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Save Button */}
      <TouchableOpacity style={styles.saveButton} onPress={onSave} activeOpacity={0.85}>
        <Ionicons name="save-outline" size={18} color={COLORS.white} />
        <Text style={styles.saveButtonText}>Guardar Cambios</Text>
      </TouchableOpacity>

      {isSaved && (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color="#2E7D32" />
          <Text style={styles.successText}>¡Información actualizada correctamente!</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  formContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    marginBottom: 20,
  },
  formSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMedium,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  disabledInputWrapper: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E0E0E0',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textDark,
    fontWeight: '600',
  },
  disabledInput: {
    color: COLORS.textMedium,
  },
  specialtiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  specialtyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF4EE',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    gap: 6,
  },
  activeSpecialtyChip: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  specialtyText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  activeSpecialtyText: {
    color: COLORS.white,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 24,
    gap: 8,
    marginTop: 8,
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
    marginTop: 12,
  },
  successText: {
    color: '#2E7D32',
    fontSize: 13,
    fontWeight: '600',
  },
});
