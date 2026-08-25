import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Image,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { ProductCard } from '../../components/products/ProductCard';
import { Product } from '../../types';
import { supabase } from '../../lib/supabase';

interface SellerProductsScreenProps {
  onSelectProduct: (product: Product) => void;
  onNavigateToAdd: () => void;
}

export const SellerProductsScreen: React.FC<SellerProductsScreenProps> = ({
  onSelectProduct,
  onNavigateToAdd,
}) => {
  const insets = useSafeAreaInsets();
  const [myProducts, setMyProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Custom Delete Confirmation Floating Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchMyProducts();
  }, []);

  const fetchMyProducts = async () => {
    try {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setMyProducts([]);
        return;
      }

      // 1. Find or create seller record in `public.sellers` using maybeSingle()
      let { data: seller } = await supabase
        .from('sellers')
        .select('id')
        .eq('profile_id', user.id)
        .maybeSingle();

      if (!seller) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        const sellerName = prof
          ? `${prof.first_name || ''} ${prof.last_name || ''}`.trim()
          : 'Repostero Artesanal';

        const { data: newSeller } = await supabase
          .from('sellers')
          .insert([
            {
              profile_id: user.id,
              name: sellerName || 'Repostero Artesanal',
              phone: prof?.phone || null,
              avatar_url: prof?.avatar_url || null,
            },
          ])
          .select('id')
          .maybeSingle();

        seller = newSeller;
      }

      if (!seller) {
        setMyProducts([]);
        return;
      }

      // 2. Query products ONLY belonging to this specific seller_id
      const { data } = await supabase
        .from('products')
        .select('*, sellers(*), categories(*)')
        .eq('seller_id', seller.id)
        .order('created_at', { ascending: false });

      if (data) {
        const formatted: Product[] = data.map((item: any) => ({
          id: item.id,
          sellerId: item.seller_id,
          categoryId: item.category_id,
          categoryName: item.categories?.name || 'Pastel',
          name: item.name,
          description: item.description,
          priceBase: Number(item.price_base),
          rating: Number(item.rating || 5.0),
          reviewsCount: item.reviews_count || 0,
          isFeatured: item.is_featured,
          isVeg: item.is_veg,
          discountPercentage: item.discount_percentage,
          imageUrl: item.image_url,
          galleryUrls: typeof item.gallery_urls === 'string' ? JSON.parse(item.gallery_urls) : item.gallery_urls || [item.image_url],
          weights: typeof item.weights === 'string' ? JSON.parse(item.weights) : item.weights || [{ label: '0.5 Kg', multiplier: 1.0 }],
        }));
        setMyProducts(formatted);
      } else {
        setMyProducts([]);
      }
    } catch (err) {
      console.log('Error fetching seller products:', err);
      setMyProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromptDelete = (product: Product) => {
    setProductToDelete(product);
    setShowDeleteModal(true);
  };

  const handleConfirmHardDelete = async () => {
    if (!productToDelete) return;

    const targetId = productToDelete.id;
    setIsDeleting(true);

    try {
      // Execute hard delete in Supabase PostgreSQL DB
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', targetId);

      if (error) {
        console.log('Error deleting product from DB:', error.message);
        Alert.alert('Error', 'No se pudo eliminar el producto de la base de datos.');
        return;
      }

      // Optimistically remove product from local state
      setMyProducts((prev) => prev.filter((p) => p.id !== targetId));
      setShowDeleteModal(false);
      setProductToDelete(null);
    } catch (err) {
      console.log('Delete exception:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Mis Productos 🎂</Text>
            <Text style={styles.headerSubtitle}>
              {isLoading ? 'Cargando tu catálogo...' : `${myProducts.length} productos publicados`}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addBtnHeader}
            onPress={onNavigateToAdd}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={20} color={COLORS.white} />
            <Text style={styles.addBtnText}>Nuevo</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando tus productos...</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.gridContainer}>
            {myProducts.map((product) => (
              <View key={product.id} style={styles.gridColumn}>
                <ProductCard
                  product={product}
                  isSellerMode={true}
                  onPress={() => onSelectProduct(product)}
                  onDeleteProduct={() => handlePromptDelete(product)}
                />
              </View>
            ))}
          </View>

          {myProducts.length === 0 && (
            <View style={styles.emptyContainer}>
              <Feather name="package" size={56} color={COLORS.textLight} />
              <Text style={styles.emptyTitle}>No tienes productos publicados</Text>
              <Text style={styles.emptySubtitle}>
                Toca el botón "+ Nuevo" arriba o ve a la pestaña "Nuevo Producto" para agregar tu primer pastel al catálogo.
              </Text>
            </View>
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      {/* Brand-Styled Custom Delete Confirmation Floating Modal */}
      <Modal visible={showDeleteModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.deleteModalCard}>
            <View style={styles.deleteBadgeCircle}>
              <Ionicons name="trash" size={36} color="#D32F2F" />
            </View>

            <Text style={styles.deleteTitle}>¿Eliminar Producto?</Text>
            <Text style={styles.deleteSubtitle}>
              ¿Estás seguro de que deseas eliminar este pastel? Esta acción realizará un borrado permanente en la base de datos y desaparecerá del catálogo.
            </Text>

            {productToDelete && (
              <View style={styles.productPreviewCard}>
                {productToDelete.imageUrl ? (
                  <Image source={{ uri: productToDelete.imageUrl }} style={styles.previewImage} resizeMode="cover" />
                ) : (
                  <View style={[styles.previewImage, styles.previewFallback]}>
                    <MaterialCommunityIcons name="cake" size={24} color={COLORS.primary} />
                  </View>
                )}
                <View style={styles.previewContent}>
                  <Text style={styles.previewName}>{productToDelete.name}</Text>
                  <Text style={styles.previewCategory}>{productToDelete.categoryName}</Text>
                  <Text style={styles.previewPrice}>S/. {productToDelete.priceBase.toFixed(2)}</Text>
                </View>
              </View>
            )}

            <View style={styles.deleteBtnRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDeleteBtn}
                onPress={handleConfirmHardDelete}
                disabled={isDeleting}
                activeOpacity={0.85}
              >
                {isDeleting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons name="trash-outline" size={16} color={COLORS.white} />
                    <Text style={styles.confirmDeleteText}>Eliminar Definitivamente</Text>
                  </>
                )}
              </TouchableOpacity>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  addBtnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
    elevation: 2,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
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
    justifyContent: 'space-between',
  },
  gridColumn: {
    width: '48%',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
    marginTop: 14,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textMedium,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  deleteModalCard: {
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
  deleteBadgeCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  deleteTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.textDark,
    marginBottom: 6,
    textAlign: 'center',
  },
  deleteSubtitle: {
    fontSize: 13,
    color: COLORS.textMedium,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  productPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    padding: 10,
    width: '100%',
    marginBottom: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  previewImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  previewFallback: {
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewContent: {
    flex: 1,
  },
  previewName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  previewCategory: {
    fontSize: 11,
    color: COLORS.textMedium,
    fontWeight: '600',
    marginTop: 2,
  },
  previewPrice: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  deleteBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: COLORS.textDark,
    fontSize: 13,
    fontWeight: '700',
  },
  confirmDeleteBtn: {
    flex: 1.4,
    flexDirection: 'row',
    height: 46,
    borderRadius: 23,
    backgroundColor: '#D32F2F',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    elevation: 2,
  },
  confirmDeleteText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
