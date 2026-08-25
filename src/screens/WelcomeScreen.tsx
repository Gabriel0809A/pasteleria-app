import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { COLORS } from '../constants/colors';
import { UserProfile } from '../types';
import { supabase } from '../lib/supabase';
import { GoogleAuthButton } from '../components/auth/GoogleAuthButton';
import { LoginModal } from '../components/auth/LoginModal';
import { RegisterModal } from '../components/auth/RegisterModal';

interface WelcomeScreenProps {
  onCompleteAuth: (profile: Partial<UserProfile>) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onCompleteAuth }) => {
  const [isLoginVisible, setIsLoginVisible] = useState(false);
  const [isRegisterVisible, setIsRegisterVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Configure Native Google Sign-In Client with webClientId
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
      scopes: ['profile', 'email'],
    });
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const userInfo = await GoogleSignin.signIn();

      const idToken = userInfo.data?.idToken;

      if (idToken) {
        // Authenticate with Supabase directly using native Google ID token
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: 'google',
          token: idToken,
        });

        if (error) {
          Alert.alert('Error de Autenticación', error.message);
          return;
        }

        if (data.user) {
          onCompleteAuth({
            id: data.user.id,
            email: data.user.email,
            firstName: userInfo.data?.user?.givenName || 'Usuario Google',
            lastName: userInfo.data?.user?.familyName || '',
            role: 'cliente',
          });
        }
      }
    } catch (error: any) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        // User dismissed native Google account picker sheet - gracefully do nothing
        console.log('Google Sign-In cancelled by user');
      } else if (error.code === statusCodes.IN_PROGRESS) {
        // Sign in already in progress
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert('Servicios de Google', 'Los servicios de Google Play no están disponibles en este dispositivo.');
      } else {
        console.log('Google Sign-In Error:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Top Hero Banner */}
      <View style={styles.imageContainer}>
        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1000&q=80',
          }}
          style={styles.bakerImage}
          resizeMode="cover"
        />
        <View style={styles.curvedOverlay} />
      </View>

      {/* Content & Action Buttons */}
      <View style={styles.contentContainer}>
        <View style={styles.textGroup}>
          <Text style={styles.headingTitle}>
            ¡Bienvenido a <Text style={styles.highlightText}>Our Sweet Bakery</Text>!
          </Text>
          <Text style={styles.descriptionText}>
            Descubre pasteles artesanales, postres exclusivos y delicias horneadas diariamente con ingredientes de primera calidad.
          </Text>
        </View>

        <View style={styles.buttonStack}>
          {/* Main Action: Registrarme */}
          <TouchableOpacity
            style={styles.registerMainButton}
            onPress={() => setIsRegisterVisible(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="person-add-outline" size={18} color={COLORS.white} />
            <Text style={styles.registerMainText}>Registrarme</Text>
          </TouchableOpacity>

          {/* Native Google Auth Button */}
          <GoogleAuthButton onPress={handleGoogleSignIn} loading={loading} />

          {/* Secondary Action: Login */}
          <TouchableOpacity
            style={styles.loginSecondaryButton}
            onPress={() => setIsLoginVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.alreadyText}>¿Ya tienes una cuenta? </Text>
            <Text style={styles.loginSecondaryText}>Iniciar Sesión</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Full Screen Auth Modals */}
      <LoginModal
        visible={isLoginVisible}
        onClose={() => setIsLoginVisible(false)}
        onSuccess={(profile) => {
          setIsLoginVisible(false);
          onCompleteAuth(profile);
        }}
      />

      <RegisterModal
        visible={isRegisterVisible}
        onClose={() => setIsRegisterVisible(false)}
        onSuccess={(profile) => {
          setIsRegisterVisible(false);
          onCompleteAuth(profile);
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  imageContainer: {
    flex: 1.1,
    position: 'relative',
    backgroundColor: '#F5ECE1',
  },
  bakerImage: {
    width: '100%',
    height: '100%',
  },
  curvedOverlay: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 36,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingBottom: 24,
    paddingTop: 10,
  },
  textGroup: {
    alignItems: 'center',
  },
  headingTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textDark,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 8,
  },
  highlightText: {
    color: COLORS.primary,
  },
  descriptionText: {
    fontSize: 13,
    color: COLORS.textMedium,
    textAlign: 'center',
    lineHeight: 20,
  },
  buttonStack: {
    gap: 12,
    alignItems: 'center',
  },
  registerMainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    width: '100%',
    height: 52,
    borderRadius: 26,
    gap: 8,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  registerMainText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  loginSecondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  alreadyText: {
    fontSize: 13,
    color: COLORS.textMedium,
  },
  loginSecondaryText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
});
