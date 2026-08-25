import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { UserRole, Product, UserProfile } from '../types';
import { supabase } from '../lib/supabase';
import { ProfileForm } from '../components/profile/ProfileForm';
import { RoleSelector } from '../components/profile/RoleSelector';
import { AddressManager } from '../components/profile/AddressManager';

interface ProfileScreenProps {
  location: string;
  phone: string;
  role?: UserRole;
  userProfile?: Partial<UserProfile> | null;
  onUpdateProfile: (newLocation: string, newPhone: string, newRole?: UserRole) => void;
  onAddProduct?: (newProduct: Partial<Product>) => void;
}

const SELLER_SPECIALTIES = [
  'Chef Repostero / Repostera 👨‍🍳👩‍🍳',
  'Maestro Repostero / Repostera 🎂',
  'Pastelero / Pastelera Artesanal 🥐',
  'Especialista en Cupcakes y Postres 🧁',
  'Panadero / Panadera Fine 🥖',
  'Repostero / Repostera General 🍰',
];

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  location,
  phone,
  role = 'cliente',
  userProfile,
  onUpdateProfile,
}) => {
  const insets = useSafeAreaInsets();
  const [editableLocation, setEditableLocation] = useState(userProfile?.address || location);
  const [editablePhone, setEditablePhone] = useState(userProfile?.phone || phone);
  const [userRole, setUserRole] = useState<UserRole>((userProfile?.role as UserRole) || role);
  const [sellerSpecialty, setSellerSpecialty] = useState('Chef Repostero / Repostera');
  const [isSaved, setIsSaved] = useState(false);

  // Role Confirmation Floating Modal State
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [pendingRole, setPendingRole] = useState<UserRole | null>(null);

  // First-time Seller Specialty Selection Floating Modal State
  const [showSpecialtyModal, setShowSpecialtyModal] = useState(false);

  useEffect(() => {
    if (userProfile) {
      if (userProfile.address) setEditableLocation(userProfile.address);
      if (userProfile.phone) setEditablePhone(userProfile.phone);
      if (userProfile.role) setUserRole(userProfile.role as UserRole);
    }
  }, [userProfile]);

  useEffect(() => {
    if (userProfile?.id && userRole === 'vendedor') {
      supabase
        .from('sellers')
        .select('role')
        .eq('profile_id', userProfile.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data && data.role) {
            setSellerSpecialty(data.role);
          }
        });
    }
  }, [userProfile?.id, userRole]);

  const firstName = userProfile?.firstName || 'Usuario';
  const lastName = userProfile?.lastName || '';
  const fullName = `${firstName} ${lastName}`.trim();
  const userEmail = userProfile?.email || '';

  const hasAvatar = Boolean(userProfile?.avatarUrl && userProfile.avatarUrl.trim() !== '');
  const initialLetter = (firstName || 'U').charAt(0).toUpperCase();

  const getGoogleAvatarColor = (letter: string) => {
    const charCode = letter.charCodeAt(0) % 4;
    switch (charCode) {
      case 0: return '#4285F4'; // Google Blue
      case 1: return '#EA4335'; // Google Red
      case 2: return '#FBBC05'; // Google Yellow
      default: return '#34A853'; // Google Green
    }
  };

  const handleRoleSelectRequest = (targetRole: UserRole) => {
    if (targetRole === userRole) return;
    setPendingRole(targetRole);
    setShowRoleModal(true);
  };

  const handleConfirmRoleChange = async () => {
    if (!pendingRole) return;

    const isFirstTimeSeller = pendingRole === 'vendedor' && userRole !== 'vendedor';

    setUserRole(pendingRole);
    setShowRoleModal(false);
    onUpdateProfile(editableLocation, editablePhone, pendingRole);

    try {
      // 1. Update role column in public.profiles table
      await supabase
        .from('profiles')
        .update({ role: pendingRole })
        .eq('email', userEmail);

      // 2. If switching to 'vendedor', check if seller record exists
      if (pendingRole === 'vendedor' && userProfile?.id) {
        const { data: existingSeller } = await supabase
          .from('sellers')
          .select('id, role')
          .eq('profile_id', userProfile.id)
          .maybeSingle();

        if (!existingSeller) {
          // Omit id completely so Supabase automatically executes DEFAULT uuid_generate_v4()!
          await supabase.from('sellers').insert([
            {
              profile_id: userProfile.id,
              role: sellerSpecialty,
              rating: 5.0,
            },
          ]);
        }

        // Show first-time specialty selection modal if requested
        if (isFirstTimeSeller) {
          setShowSpecialtyModal(true);
        }
      }
    } catch (err) {
      console.log('Error updating role in DB:', err);
    }
  };

  const handleSaveSpecialty = async (chosenSpecialty: string) => {
    // Clean emoji for database storage
    const cleanRole = chosenSpecialty.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim();

    setSellerSpecialty(cleanRole);
    setShowSpecialtyModal(false);

    if (userProfile?.id) {
      try {
        await supabase
          .from('sellers')
          .update({ role: cleanRole })
          .eq('profile_id', userProfile.id);
      } catch (err) {
        console.log('Error saving specialty in DB:', err);
      }
    }
  };

  const handleSave = async () => {
    onUpdateProfile(editableLocation, editablePhone, userRole);
    setIsSaved(true);

    try {
      await supabase.from('profiles').update({
        phone: editablePhone,
        address: editableLocation,
        role: userRole,
        updated_at: new Date().toISOString(),
      }).eq('email', userEmail);

      if (userRole === 'vendedor' && userProfile?.id) {
        await supabase
          .from('sellers')
          .update({ role: sellerSpecialty })
          .eq('profile_id', userProfile.id);
      }
    } catch (err) {
      console.log('Supabase profile update:', err);
    }

    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <Text style={styles.headerTitle}>Mi Perfil 👤</Text>
        <Text style={styles.headerSubtitle}>Administra tu información personal y cuenta</Text>
      </View>

      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid={true}
        extraScrollHeight={70}
        contentContainerStyle={styles.scrollContent}
      >
        {/* User Card Header */}
        <View style={styles.userCard}>
          <View style={styles.avatarContainer}>
            {hasAvatar ? (
              <Image
                source={{ uri: userProfile!.avatarUrl }}
                style={styles.avatar}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.avatar, styles.initialsAvatar, { backgroundColor: getGoogleAvatarColor(initialLetter) }]}>
                <Text style={styles.initialsText}>{initialLetter}</Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <Ionicons name="camera-outline" size={14} color={COLORS.white} />
            </View>
          </View>
          <Text style={styles.userName}>{fullName}</Text>
          <Text style={styles.userEmail}>{userEmail}</Text>

          {/* Role Badge */}
          <View style={[styles.roleBadge, userRole === 'vendedor' ? styles.sellerRoleBadge : styles.clientRoleBadge]}>
            <MaterialCommunityIcons
              name={userRole === 'vendedor' ? 'store' : 'account'}
              size={14}
              color={userRole === 'vendedor' ? COLORS.primary : COLORS.textMedium}
            />
            <Text style={[styles.roleText, userRole === 'vendedor' ? styles.sellerRoleText : styles.clientRoleText]}>
              Rol: {userRole === 'vendedor' ? `Vendedor (${sellerSpecialty})` : 'Cliente'}
            </Text>
          </View>
        </View>

        {/* Role Switcher with Confirmation Request */}
        <RoleSelector currentRole={userRole} onSelectRole={handleRoleSelectRequest} />

        {/* Modular Profile Form */}
        <ProfileForm
          fullName={fullName}
          phone={editablePhone}
          onChangePhone={setEditablePhone}
          userRole={userRole}
          sellerSpecialty={sellerSpecialty}
          onChangeSellerSpecialty={setSellerSpecialty}
          onSave={handleSave}
          isSaved={isSaved}
        />

        {/* Dedicated Delivery Address Manager Card */}
        <AddressManager
          activeAddress={editableLocation}
          savedAddresses={userProfile?.addresses}
          onSelectAddress={(selectedAddr, updatedList) => {
            setEditableLocation(selectedAddr);
            onUpdateProfile(selectedAddr, editablePhone, userRole);
            supabase
              .from('profiles')
              .update({
                address: selectedAddr,
                addresses: JSON.stringify(updatedList),
              })
              .eq('email', userEmail)
              .then();
          }}
        />

        <View style={{ height: 120 }} />
      </KeyboardAwareScrollView>

      {/* Floating Role Confirmation Modal */}
      <Modal visible={showRoleModal} transparent animationType="fade">
        <View style={styles.roleModalOverlay}>
          <View style={styles.roleModalCard}>
            <View style={styles.roleModalIconCircle}>
              <MaterialCommunityIcons
                name={pendingRole === 'vendedor' ? 'store-cog' : 'account-switch'}
                size={40}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.roleModalTitle}>
              {pendingRole === 'vendedor'
                ? '¿Cambiar a Modo Vendedor? 👩‍🍳'
                : '¿Cambiar a Modo Cliente? 🛒'}
            </Text>

            <Text style={styles.roleModalBody}>
              {pendingRole === 'vendedor'
                ? 'Al activar el modo Vendedor, se registrará tu perfil en la tabla de Vendedores de Supabase y tu barra de navegación inferior cambiará:\n\n• Mis Productos (Tus productos creados)\n• Nuevo Producto (Publicación)\n• Pedidos Recibidos (Gestión de ventas)'
                : 'Al activar el modo Cliente, regresarás a la experiencia de compra tradicional para explorar el catálogo de pasteles, agregar al carrito y guardar tus favoritos.'}
            </Text>

            <View style={styles.roleModalButtonRow}>
              <TouchableOpacity
                style={styles.cancelRoleBtn}
                onPress={() => setShowRoleModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelRoleText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmRoleBtn}
                onPress={handleConfirmRoleChange}
                activeOpacity={0.85}
              >
                <Text style={styles.confirmRoleText}>Confirmar y Cambiar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* First-Time Seller Specialty Picker Floating Modal */}
      <Modal visible={showSpecialtyModal} transparent animationType="slide">
        <View style={styles.roleModalOverlay}>
          <View style={styles.roleModalCard}>
            <View style={styles.roleModalIconCircle}>
              <MaterialCommunityIcons name="star-circle" size={40} color={COLORS.primary} />
            </View>

            <Text style={styles.roleModalTitle}>¿Cuál es tu Especialidad? 🎂</Text>
            <Text style={styles.roleModalBody}>
              Selecciona tu especialidad como repostería/vendedor para rellenar tu perfil en la tabla de Vendedores de Supabase:
            </Text>

            <View style={styles.specialtyListContainer}>
              {SELLER_SPECIALTIES.map((spec) => {
                const cleanSpec = spec.replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim();
                const isSelected = cleanSpec === sellerSpecialty || spec === sellerSpecialty;
                return (
                  <TouchableOpacity
                    key={spec}
                    style={[styles.specialtyOptionItem, isSelected && styles.selectedSpecialtyOptionItem]}
                    onPress={() => handleSaveSpecialty(spec)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'radio-button-off'}
                      size={20}
                      color={isSelected ? COLORS.primary : COLORS.textLight}
                    />
                    <Text style={[styles.specialtyOptionText, isSelected && styles.selectedSpecialtyOptionText]}>
                      {spec}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    backgroundColor: COLORS.headerBg,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  scrollContent: {
    padding: 20,
  },
  userCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.primaryLight,
  },
  initialsAvatar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: '800',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  userEmail: {
    fontSize: 13,
    color: COLORS.textMedium,
    marginTop: 2,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 10,
    gap: 6,
  },
  clientRoleBadge: {
    backgroundColor: COLORS.backgroundSecondary,
  },
  sellerRoleBadge: {
    backgroundColor: '#FFF4EE',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  clientRoleText: {
    color: COLORS.textMedium,
  },
  sellerRoleText: {
    color: COLORS.primary,
  },
  roleModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  roleModalCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  roleModalIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  roleModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textDark,
    textAlign: 'center',
    marginBottom: 10,
  },
  roleModalBody: {
    fontSize: 13,
    color: COLORS.textMedium,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  roleModalButtonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelRoleBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelRoleText: {
    color: COLORS.textDark,
    fontSize: 14,
    fontWeight: '700',
  },
  confirmRoleBtn: {
    flex: 1.5,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmRoleText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  specialtyListContainer: {
    width: '100%',
    gap: 10,
  },
  specialtyOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 10,
  },
  selectedSpecialtyOptionItem: {
    backgroundColor: '#FFF4EE',
    borderColor: COLORS.primary,
  },
  specialtyOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  selectedSpecialtyOptionText: {
    fontWeight: '800',
    color: COLORS.primary,
  },
});
