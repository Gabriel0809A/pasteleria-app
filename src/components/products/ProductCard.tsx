import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  isWishlisted?: boolean;
  onPress: () => void;
  onToggleWishlist?: () => void;
  isSellerMode?: boolean;
  onDeleteProduct?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted = false,
  onPress,
  onToggleWishlist,
  isSellerMode = false,
  onDeleteProduct,
}) => {
  return (
    <TouchableOpacity style={styles.cardContainer} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.imageContainer}>
        <Image source={{ uri: product.imageUrl }} style={styles.productImage} resizeMode="cover" />

        {/* Rating Pill Badge */}
        <View style={styles.ratingBadge}>
          <Ionicons name="star" size={12} color={COLORS.ratingYellow} />
          <Text style={styles.ratingText}>{product.rating.toFixed(1)}</Text>
        </View>

        {/* Action Button: Trash icon if Seller Mode, Heart icon if Client Mode */}
        {isSellerMode ? (
          <TouchableOpacity
            style={[styles.heartButton, styles.trashContainer]}
            onPress={onDeleteProduct}
            activeOpacity={0.8}
          >
            <Ionicons name="trash-outline" size={18} color="#D32F2F" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.heartButton}
            onPress={onToggleWishlist}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={18}
              color={isWishlisted ? COLORS.heartRed : COLORS.textDark}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Info Content */}
      <View style={styles.infoContainer}>
        <Text style={styles.categoryText}>{product.categoryName}</Text>
        <Text style={styles.productTitle} numberOfLines={1}>
          {product.name}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.priceText}>S/. {product.priceBase.toFixed(2)}</Text>
          <View style={styles.addCartCircle}>
            <Ionicons name="chevron-forward" size={14} color={COLORS.white} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  imageContainer: {
    height: 140,
    width: '100%',
    position: 'relative',
    backgroundColor: '#F5ECE5',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  ratingBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  heartButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trashContainer: {
    backgroundColor: '#FFEBEE',
  },
  infoContainer: {
    padding: 12,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
    marginTop: 2,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  addCartCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
