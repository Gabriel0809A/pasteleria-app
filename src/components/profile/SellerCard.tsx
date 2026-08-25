import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { Seller } from '../../types';

interface SellerCardProps {
  seller: Seller;
}

export const SellerCard: React.FC<SellerCardProps> = ({ seller }) => {
  const sellerName = seller?.name || 'Repostero Artesanal';
  const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(sellerName)}&background=FFE6D5&color=E06D53&bold=true&size=128`;

  const initialAvatar = (seller?.avatarUrl && seller.avatarUrl.trim() !== '') ? seller.avatarUrl : defaultAvatar;
  const [avatarUri, setAvatarUri] = useState<string>(initialAvatar);

  const handleChat = () => {
    Alert.alert('Chat con Vendedor', `Iniciando chat con ${sellerName}`);
  };

  const handleCall = () => {
    Alert.alert('Llamar Vendedor', `Llamando a ${sellerName} al ${seller.phone || 'número registrado'}`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Vendedor</Text>
      <View style={styles.sellerRow}>
        <Image
          source={{ uri: avatarUri }}
          style={styles.avatar}
          onError={() => setAvatarUri(defaultAvatar)}
        />

        <View style={styles.infoContainer}>
          <Text style={styles.sellerName}>{sellerName}</Text>
          <Text style={styles.sellerRole}>{seller?.role || 'Maestro Repostero'}</Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleChat} activeOpacity={0.8}>
            <Ionicons name="chatbubble-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCall} activeOpacity={0.8}>
            <Ionicons name="call-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 12,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE6D5',
  },
  infoContainer: {
    flex: 1,
    marginLeft: 12,
  },
  sellerName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  sellerRole: {
    fontSize: 12,
    color: COLORS.textMedium,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
