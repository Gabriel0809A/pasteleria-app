import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { ProductCard } from '../components/products/ProductCard';
import { Product } from '../types';
import { supabase } from '../lib/supabase';

interface WishlistScreenProps {
  wishlistIds: string[];
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export const WishlistScreen: React.FC<WishlistScreenProps> = ({
  wishlistIds,
  onSelectProduct,
  onToggleWishlist,
}) => {
  const insets = useSafeAreaInsets();
  const [wishlistedProducts, setWishlistedProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchWishlistProducts = async () => {
      try {
        setIsLoading(true);
        const { data: { user } } = await supabase.auth.getUser();

        let targetIds = wishlistIds;
        let { data: favs } = await supabase.from('favorites').select('product_id');

        if (favs && favs.length > 0) {
          const dbIds = favs.map((f: any) => f.product_id);
          targetIds = Array.from(new Set([...wishlistIds, ...dbIds]));
        }

        const { data } = await supabase.from('products').select('*, sellers(*), categories(*)');
        if (data) {
          const formatted: Product[] = data.map((item: any) => ({
            id: item.id,
            sellerId: item.seller_id,
            categoryId: item.category_id,
            categoryName: item.categories?.name || 'Pastel',
            name: item.name,
            description: item.description,
            priceBase: Number(item.price_base),
            rating: Number(item.rating || 4.8),
            reviewsCount: item.reviews_count || 100,
            isFeatured: item.is_featured,
            isVeg: item.is_veg,
            discountPercentage: item.discount_percentage,
            imageUrl: item.image_url,
            galleryUrls: typeof item.gallery_urls === 'string' ? JSON.parse(item.gallery_urls) : item.gallery_urls || [item.image_url],
            weights: typeof item.weights === 'string' ? JSON.parse(item.weights) : (item.weights && item.weights.length > 0 && !item.weights[0]?.label?.includes('Kg')) ? item.weights : [
              { label: '1 Unidad', multiplier: 1.0 },
              { label: '6 Unidades', multiplier: 6.0 },
              { label: '12 Unidades (Docena)', multiplier: 12.0 },
              { label: '24 Unidades', multiplier: 24.0 },
            ],
          }));

          setWishlistedProducts(formatted.filter((p) => targetIds.includes(p.id)));
        }
      } catch (err) {
        console.log('Error fetching wishlist products:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchWishlistProducts();
  }, [wishlistIds]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <Text style={styles.headerTitle}>Mis Favoritos ❤️</Text>
        <Text style={styles.headerSubtitle}>
          {isLoading ? 'Cargando tu colección...' : `${wishlistedProducts.length} productos guardados`}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Buscando tus favoritos...</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {wishlistedProducts.length > 0 ? (
            <View style={styles.gridContainer}>
              {wishlistedProducts.map((product) => (
                <View key={product.id} style={styles.gridColumn}>
                  <ProductCard
                    product={product}
                    isWishlisted={true}
                    onPress={() => onSelectProduct(product)}
                    onToggleWishlist={() => onToggleWishlist(product.id)}
                  />
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="heart-dislike-outline" size={64} color={COLORS.primaryLight} />
              <Text style={styles.emptyTitle}>Tu Lista de Favoritos está Vacía</Text>
              <Text style={styles.emptySubtitle}>
                ¡Toca el ícono del corazón en cualquier pastel o postre para guardarlo aquí y encontrarlo rápidamente!
              </Text>
            </View>
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textMedium,
    fontWeight: '600',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  gridColumn: {
    width: '50%',
    paddingHorizontal: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textMedium,
    textAlign: 'center',
    lineHeight: 20,
  },
});
