import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { ProductCard } from '../components/products/ProductCard';
import { CategoryList } from '../components/products/CategoryList';
import { Product, Category } from '../types';
import { supabase } from '../lib/supabase';

interface ExploreScreenProps {
  onSelectProduct: (product: Product) => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  initialCategoryId?: string | null;
  onOpenCart?: () => void;
  cartCount?: number;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  onSelectProduct,
  wishlistIds,
  onToggleWishlist,
  initialCategoryId = null,
  onOpenCart,
  cartCount = 0,
}) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(initialCategoryId);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchExploreData();
  }, []);

  const fetchExploreData = async () => {
    try {
      setIsLoading(true);
      const { data: catData } = await supabase.from('categories').select('*').order('sort_order', { ascending: true });
      if (catData && catData.length > 0) {
        setCategoriesList(catData.map((c: any) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          iconName: c.icon_name || 'cake',
        })));
      }

      const { data: prodData } = await supabase.from('products').select('*, sellers(*, profiles(*)), categories(*)');
      if (prodData && prodData.length > 0) {
        const formatted: Product[] = prodData.map((item: any) => {
          const sellerProf = item.sellers?.profiles;
          const sellerRealName = sellerProf
            ? `${sellerProf.first_name || ''} ${sellerProf.last_name || ''}`.trim()
            : (item.sellers?.name || 'Repostero Artesanal');

          const sellerAvatar = sellerProf?.avatar_url || item.sellers?.avatar_url || null;

          return {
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
            seller: item.sellers ? {
              id: item.sellers.id,
              name: sellerRealName || 'Repostero Artesanal',
              role: item.sellers.role || 'Maestro Repostero',
              avatarUrl: sellerAvatar,
              phone: sellerProf?.phone || item.sellers.phone,
              rating: Number(item.sellers.rating || 4.9),
            } : undefined,
          };
        });
        setProductsList(formatted);
      }
    } catch (err) {
      console.log('Explore Supabase load error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return productsList.filter((prod) => {
      const matchesSearch = prod.name
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      const matchesCategory = selectedCategoryId
        ? prod.categoryId === selectedCategoryId
        : true;

      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategoryId, productsList]);

  return (
    <View style={styles.container}>
      {/* Header Section */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Explorar Catálogo 🥐</Text>
            <Text style={styles.headerSubtitle}>Descubre todos nuestros deliciosos productos</Text>
          </View>

          {onOpenCart && (
            <TouchableOpacity style={styles.cartButton} onPress={onOpenCart} activeOpacity={0.8}>
              <Ionicons name="cart-outline" size={24} color={COLORS.white} />
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMedium} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar postre o pastel..."
            placeholderTextColor={COLORS.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMedium} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando catálogo...</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Categories Pills */}
          <CategoryList
            categories={categoriesList}
            selectedCategory={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
          />

          {/* Catalog Grid */}
          <View style={styles.catalogSection}>
            <Text style={styles.sectionTitle}>
              Todos los Productos ({filteredProducts.length})
            </Text>

            <View style={styles.gridContainer}>
              {filteredProducts.map((product) => (
                <View key={product.id} style={styles.gridColumn}>
                  <ProductCard
                    product={product}
                    isWishlisted={wishlistIds.includes(product.id)}
                    onPress={() => onSelectProduct(product)}
                    onToggleWishlist={() => onToggleWishlist(product.id)}
                  />
                </View>
              ))}

              {filteredProducts.length === 0 && (
                <View style={styles.emptyContainer}>
                  <Ionicons name="search-outline" size={48} color={COLORS.textLight} />
                  <Text style={styles.emptyTitle}>No se encontraron productos</Text>
                  <Text style={styles.emptySubtitle}>
                    Intenta buscar con otro término o selecciona otra categoría.
                  </Text>
                </View>
              )}
            </View>
          </View>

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
    paddingBottom: 20,
    backgroundColor: COLORS.headerBg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  cartButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF3B30',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingHorizontal: 14,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textDark,
  },
  scrollContent: {
    paddingTop: 16,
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
  catalogSection: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 14,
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
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 12,
    color: COLORS.textLight,
    textAlign: 'center',
    marginTop: 4,
  },
});
