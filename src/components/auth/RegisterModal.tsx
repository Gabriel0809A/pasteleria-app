import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { supabase } from '../../lib/supabase';
import { UserRole, UserProfile } from '../../types';
import { SuccessModal } from '../common/SuccessModal';

interface RegisterModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (profile: Partial<UserProfile>) => void;
}

export const RegisterModal: React.FC<RegisterModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleConfirmSuccess = () => {
    setShowSuccessModal(false);
    onSuccess({
      firstName,
      lastName,
      email,
      phone,
      address,
      role: selectedRole,
    });
  };

  // Mandatory Personal Data (Step 1)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Mandatory Contact & Delivery Data (Step 2)
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  // Password Visibility Toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Role Choice (Step 3)
  const [selectedRole, setSelectedRole] = useState<UserRole>('cliente');

  const handleNextStep1 = () => {
    if (!firstName.trim()) {
      Alert.alert('Campo obligatorio', 'Por favor ingresa tu nombre.');
      return;
    }
    if (!lastName.trim()) {
      Alert.alert('Campo obligatorio', 'Por favor ingresa tu apellido.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campo obligatorio', 'Por favor ingresa tu correo y contraseña.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Contraseña corta', 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (!confirmPassword.trim()) {
      Alert.alert('Campo obligatorio', 'Por favor confirma tu contraseña.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Contraseñas no coinciden', 'Las contraseñas ingresadas no coinciden. Por favor verifica que sean idénticas.');
      return;
    }
    setStep(2);
  };

  const handleNextStep2 = () => {
    if (!phone.trim()) {
      Alert.alert('Campo obligatorio', 'Por favor ingresa tu número de teléfono.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Campo obligatorio', 'Por favor ingresa tu dirección de entrega.');
      return;
    }
    setStep(3);
  };

  const handleRegisterSubmit = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
            phone,
            address,
            role: selectedRole,
          },
        },
      });

      if (error) {
        Alert.alert('Error de registro', error.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        await supabase.from('profiles').upsert([
          {
            id: data.user.id,
            first_name: firstName,
            last_name: lastName,
            email,
            phone,
            address,
            role: selectedRole,
          },
        ]);
      }

      setShowSuccessModal(true);
    } catch (err) {
      Alert.alert('Error', 'Ocurrió un error al registrar el usuario.');
    } finally {
      setLoading(false);
    }
  };

  const getStepProgressWidth = () => {
    if (step === 1) return '33%';
    if (step === 2) return '66%';
    return '100%';
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={[styles.container, { paddingTop: Math.max(insets.top + 10, 34), paddingBottom: Math.max(insets.bottom + 10, 20) }]}>
          <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

          {/* Full Screen Top Header Bar */}
          <View style={styles.headerBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                if (step === 3) {
                  setStep(2);
                } else if (step === 2) {
                  setStep(1);
                } else {
                  onClose();
                }
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.textDark} />
            </TouchableOpacity>

            <Text style={styles.headerBarTitle}>Registrarme</Text>
            <View style={{ width: 40 }} />
          </View>

          <KeyboardAwareScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            enableOnAndroid={true}
            extraScrollHeight={50}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: 80 }]}
          >
            {/* Step Progress Indicator */}
            <View style={styles.progressContainer}>
              <View style={[styles.progressBar, { width: getStepProgressWidth() }]} />
            </View>

            <View style={styles.stepTitleContainer}>
              <Text style={styles.stepTitle}>
                {step === 1 && 'Paso 1: Datos de tu Cuenta 👤'}
                {step === 2 && 'Paso 2: Contacto y Entrega 📍'}
                {step === 3 && 'Paso 3: Elige tu Rol 👥'}
              </Text>
              <Text style={styles.stepSubtitle}>
                {step === 1 && 'Ingresa tus nombres y credenciales de acceso'}
                {step === 2 && 'Ingresa tu número de teléfono y dirección de entrega'}
                {step === 3 && 'Selecciona cómo deseas utilizar la aplicación'}
              </Text>
            </View>

            {step === 1 && (
              /* STEP 1: PERSONAL INFORMATION & CREDENTIALS */
              <View style={styles.formContainer}>
                <View style={styles.inputRow}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>Nombre *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Ej. Aroni"
                      placeholderTextColor={COLORS.textLight}
                      value={firstName}
                      onChangeText={setFirstName}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>Apellido *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Ej. Solís"
                      placeholderTextColor={COLORS.textLight}
                      value={lastName}
                      onChangeText={setLastName}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Correo electrónico *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="ejemplo@correo.com"
                    placeholderTextColor={COLORS.textLight}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Contraseña *</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Mínimo 6 caracteres"
                      placeholderTextColor={COLORS.textLight}
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                    />
                    <TouchableOpacity
                      style={styles.eyeIconBtn}
                      onPress={() => setShowPassword(!showPassword)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                        size={20}
                        color={COLORS.textMedium}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Confirmar contraseña *</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Repite tu contraseña"
                      placeholderTextColor={COLORS.textLight}
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                    />
                    <TouchableOpacity
                      style={styles.eyeIconBtn}
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={showConfirmPassword ? 'eye-outline' : 'eye-off-outline'}
                        size={20}
                        color={COLORS.textMedium}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity style={styles.submitBtn} onPress={handleNextStep1} activeOpacity={0.85}>
                  <Text style={styles.submitBtnText}>Siguiente ➔</Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 2 && (
              /* STEP 2: PHONE & DELIVERY ADDRESS */
              <View style={styles.formContainer}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Teléfono de contacto *</Text>
                  <View style={styles.passwordWrapper}>
                    <Ionicons name="call-outline" size={20} color={COLORS.primary} style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Ej. +51 987 654 321"
                      placeholderTextColor={COLORS.textLight}
                      keyboardType="phone-pad"
                      value={phone}
                      onChangeText={setPhone}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Dirección de entrega *</Text>
                  <View style={styles.passwordWrapper}>
                    <Ionicons name="location-outline" size={20} color={COLORS.primary} style={{ marginRight: 10 }} />
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Ej. Av. La Marina 1234, Lima"
                      placeholderTextColor={COLORS.textLight}
                      value={address}
                      onChangeText={setAddress}
                    />
                  </View>
                </View>

                <TouchableOpacity style={styles.submitBtn} onPress={handleNextStep2} activeOpacity={0.85}>
                  <Text style={styles.submitBtnText}>Siguiente ➔</Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 3 && (
              /* STEP 3: ROLE SELECTION & EXPLANATION */
              <View style={styles.formContainer}>
                <Text style={styles.roleSelectionHeading}>Selecciona tu perfil de usuario:</Text>

                <TouchableOpacity
                  style={[styles.roleCard, selectedRole === 'cliente' && styles.activeRoleCard]}
                  onPress={() => setSelectedRole('cliente')}
                  activeOpacity={0.85}
                >
                  <View style={styles.roleCardHeader}>
                    <Ionicons
                      name="cart"
                      size={24}
                      color={selectedRole === 'cliente' ? COLORS.primary : COLORS.textDark}
                    />
                    <Text style={styles.roleCardTitle}>Cliente</Text>
                  </View>
                  <Text style={styles.roleCardDesc}>
                    Explora el catálogo completo de postres y pasteles, guarda tus favoritos y realiza pedidos con entrega a domicilio.
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.roleCard, selectedRole === 'vendedor' && styles.activeRoleCard]}
                  onPress={() => setSelectedRole('vendedor')}
                  activeOpacity={0.85}
                >
                  <View style={styles.roleCardHeader}>
                    <MaterialCommunityIcons
                      name="storefront"
                      size={24}
                      color={selectedRole === 'vendedor' ? COLORS.primary : COLORS.textDark}
                    />
                    <Text style={styles.roleCardTitle}>Vendedor / Repostero</Text>
                  </View>
                  <Text style={styles.roleCardDesc}>
                    Publica tus propios pasteles artesanales en el catálogo, gestiona tu tienda y vende a cientos de clientes.
                  </Text>
                </TouchableOpacity>

                <View style={styles.infoBanner}>
                  <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.infoBannerText}>
                    Nota: Puedes cambiar tu rol en cualquier momento desde el apartado de Perfil.
                  </Text>
                </View>

                <TouchableOpacity style={styles.submitBtn} onPress={handleRegisterSubmit} disabled={loading} activeOpacity={0.85}>
                  {loading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.submitBtnText}>Completar Registro 🎉</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </KeyboardAwareScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* Custom Branded Success Modal */}
      <SuccessModal
        visible={showSuccessModal}
        title="¡Registro Exitoso! 🎉"
        message="Tu cuenta ha sido creada correctamente. ¡Bienvenido a Our Sweet Bakery!"
        buttonText="Comenzar a explorar 🚀"
        onConfirm={handleConfirmSuccess}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerBarTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  progressContainer: {
    height: 6,
    backgroundColor: '#E8DFD5',
    borderRadius: 3,
    marginBottom: 20,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  stepTitleContainer: {
    marginBottom: 20,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 4,
  },
  stepSubtitle: {
    fontSize: 13,
    color: COLORS.textMedium,
  },
  formContainer: {
    gap: 16,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    marginBottom: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#E8DFD5',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    fontSize: 14,
    color: COLORS.textDark,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#E8DFD5',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: COLORS.textDark,
  },
  eyeIconBtn: {
    padding: 6,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  roleSelectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 8,
  },
  roleCard: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: '#E8DFD5',
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  activeRoleCard: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF4EE',
  },
  roleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  roleCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  roleCardDesc: {
    fontSize: 13,
    color: COLORS.textMedium,
    lineHeight: 18,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E7',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginVertical: 8,
  },
  infoBannerText: {
    fontSize: 12,
    color: '#8A6D3B',
    flex: 1,
    lineHeight: 17,
    fontWeight: '500',
  },
});
