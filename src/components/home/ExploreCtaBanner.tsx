import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

interface ExploreCtaBannerProps {
  onPressExplore: () => void;
}

export const ExploreCtaBanner: React.FC<ExploreCtaBannerProps> = ({ onPressExplore }) => {
  return (
    <View style={styles.exploreBannerCta}>
      <View style={styles.exploreBannerTextContainer}>
        <Text style={styles.exploreBannerTitle}>Catálogo Completo 🍰</Text>
        <Text style={styles.exploreBannerSubtitle}>
          Explora todas nuestras delicias, postres y promociones exclusivas.
        </Text>
      </View>
      <TouchableOpacity
        style={styles.exploreBannerButton}
        onPress={onPressExplore}
        activeOpacity={0.85}
      >
        <Text style={styles.exploreBannerButtonText}>Explorar</Text>
        <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  exploreBannerCta: {
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  exploreBannerTextContainer: {
    flex: 1,
    paddingRight: 12,
  },
  exploreBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 4,
  },
  exploreBannerSubtitle: {
    fontSize: 12,
    color: COLORS.textMedium,
    lineHeight: 17,
  },
  exploreBannerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 6,
  },
  exploreBannerButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
