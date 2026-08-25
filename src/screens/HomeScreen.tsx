import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Image,
  LayoutAnimation,
  NativeSyntheticEvent,
  NativeScrollEvent,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants/colors';
import { Header } from '../components/layout/Header';
import { OfferBanner } from '../components/marketing/OfferBanner';
import { CategoryList } from '../components/products/CategoryList';
import { ProductCard } from '../components/products/ProductCard';
import { BottomTabNav } from '../components/layout/BottomTabNav';
import { WishlistScreen } from './WishlistScreen';
import { ExploreScreen } from './ExploreScreen';
import { ProfileScreen } from './ProfileScreen';
import { SellerProductsScreen } from './seller/SellerProductsScreen';
import { SellerAddProductScreen } from './seller/SellerAddProductScreen';
import { SellerOrdersScreen } from './seller/SellerOrdersScreen';
import { ClientOrdersScreen } from './ClientOrdersScreen';
import { ExploreCtaBanner } from '../components/home/ExploreCtaBanner';
import { Product, NavigationTab, UserRole, Category, UserProfile } from '../types';
import { supabase } from '../lib/supabase';

// Sample offers configuration for banner carousel
const OFFERS_DATA = [
  {
    id: 'o-1',
    title: 'Descuento Dulce',
    tag: 'OFERTA ESPECIAL',
    discount: 20,
    imageUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    productId: '30000000-0000-0000-0000-000000000001',
    bgColor: '#FFE6D5',
  },
  {
    id: 'o-2',
    title: 'Combos de Donas',
    tag: 'POPULAR',
    discount: 15,
    imageUrl: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80',
    productId: '30000000-0000-0000-0000-000000000004',
    bgColor: '#FDF0D5',
  },
];

interface HomeScreenProps {
  onSelectProduct: (product: Product) => void;
  onOpenCart: () => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  userProfile?: Partial<UserProfile> | null;
  onUpdateProfile?: (updated: Partial<UserProfile>) => void;
  cartCount?: number;
  requestedTab?: NavigationTab | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectProduct,
  onOpenCart,
  wishlistIds,
  onToggleWishlist,
  userProfile,
  onUpdateProfile,
  cartCount = 0,
  requestedTab = null,
}) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const initialRole = (userProfile?.role as UserRole) || 'cliente';
  const [currentTab, setCurrentTab] = useState<NavigationTab>(
    initialRole === 'vendedor' ? 'Mis Productos' : 'Inicio'
  );

  useEffect(() => {
    if (requestedTab) {
      setCurrentTab(requestedTab);
    }
  }, [requestedTab]);
  const [isSearchVisible, setIsSearchVisible] = useState(true);

  // Dynamic Supabase Database State (Initialized empty, loaded from DB)
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);

  // User Profile State (Syncs with logged in userProfile)
  const [userLocation, setUserLocation] = useState(userProfile?.address || 'Av. La Marina 1234, Lima');
  const [userPhone, setUserPhone] = useState(userProfile?.phone || '+51 987 654 321');
  const [userRole, setUserRole] = useState<UserRole>(initialRole);

  const lastScrollY = useRef(0);
  const scrollAcc = useRef(0);

  // Fetch real products & categories from Supabase on mount
  useEffect(() => {
    loadSupabaseData();
  }, []);

  // Intercept physical / gesture Android back button for tab navigation
  useEffect(() => {
    const onBackPress = () => {
      const isSeller = userRole === 'vendedor';
      const rootTab = isSeller ? 'Mis Productos' : 'Inicio';

      if (currentTab !== rootTab) {
        setCurrentTab(rootTab);
        return true; // Return to root tab, prevent closing app
      }
      return false; // On root tab, let OS or App.tsx handle default
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [currentTab, userRole]);

  // Sync user profile state & tab dynamically when DB profile loads
  useEffect(() => {
    if (userProfile) {
      if (userProfile.address) setUserLocation(userProfile.address);
      if (userProfile.phone) setUserPhone(userProfile.phone);
      if (userProfile.role) {
        const newRole = userProfile.role as UserRole;
        setUserRole(newRole);

        // Automatically adjust current tab to match the active role
        setCurrentTab((prevTab) => {
          const sellerTabs: NavigationTab[] = ['Mis Productos', 'Nuevo Producto', 'Pedidos', 'Perfil'];
          const clientTabs: NavigationTab[] = ['Inicio', 'Explorar', 'Favoritos', 'Perfil'];

          if (newRole === 'vendedor' && !sellerTabs.includes(prevTab)) {
            return 'Mis Productos';
          }
          if (newRole === 'cliente' && !clientTabs.includes(prevTab)) {
            return 'Inicio';
          }
          return prevTab;
        });
      }
    }
  }, [userProfile]);

  const loadSupabaseData = async () => {
    try {
      // 1. Fetch categories from Supabase
      const { data: catData } = await supabase.from('categories').select('*').order('sort_order', { ascending: true });
      if (catData && catData.length > 0) {
        setCategoriesList(catData.map((c: any) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          iconName: c.icon_name || 'cake',
        })));
      }

      // 2. Fetch products from Supabase (Ordered by newest first)
      const { data: prodData } = await supabase
        .from('products')
        .select('*, sellers(*, profiles(*)), categories(*)')
        .order('created_at', { ascending: false });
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
      console.log('Supabase load error:', err);
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const currentY = event.nativeEvent.contentOffset.y;
    const diff = currentY - lastScrollY.current;
    lastScrollY.current = currentY;

    if (currentY <= 15) {
      scrollAcc.current = 0;
      if (!isSearchVisible) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsSearchVisible(true);
      }
      return;
    }

    if ((diff > 0 && scrollAcc.current < 0) || (diff < 0 && scrollAcc.current > 0)) {
      scrollAcc.current = 0;
    }

    scrollAcc.current += diff;
    const THRESHOLD = 6;

    if (scrollAcc.current > THRESHOLD && isSearchVisible) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsSearchVisible(false);
      scrollAcc.current = 0;
    } else if (scrollAcc.current < -THRESHOLD && !isSearchVisible) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsSearchVisible(true);
      scrollAcc.current = 0;
    }
  };

  const filteredProducts = useMemo(() => {
    return productsList.filter((prod) => {
      const matchesSearch = prod.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategoryId
        ? prod.categoryId === selectedCategoryId
        : true;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategoryId, productsList]);

  // Featured section always displays the 4 latest products uploaded to DB (newest first)
  const featuredProducts = useMemo(() => {
    if (searchQuery.trim() || selectedCategoryId) {
      return filteredProducts;
    }
    return productsList.slice(0, 4);
  }, [searchQuery, selectedCategoryId, filteredProducts, productsList]);

  const wishlistedProducts = useMemo(() => {
    return productsList.filter((p) => wishlistIds.includes(p.id));
  }, [wishlistIds, productsList]);

  const headerHeight = Math.max(insets.top + 10, 34) + 125;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.headerBg} />

      {currentTab === 'Mis Productos' ? (
        <SellerProductsScreen
          onSelectProduct={onSelectProduct}
          onNavigateToAdd={() => setCurrentTab('Nuevo Producto')}
        />
      ) : currentTab === 'Nuevo Producto' ? (
        <SellerAddProductScreen
          onSuccess={() => setCurrentTab('Mis Productos')}
        />
      ) : currentTab === 'Pedidos' ? (
        userRole === 'vendedor' ? <SellerOrdersScreen /> : <ClientOrdersScreen />
      ) : currentTab === 'Explorar' ? (
        <ExploreScreen
          onSelectProduct={onSelectProduct}
          wishlistIds={wishlistIds}
          onToggleWishlist={onToggleWishlist}
          initialCategoryId={selectedCategoryId}
          onOpenCart={onOpenCart}
          cartCount={cartCount}
        />
      ) : currentTab === 'Favoritos' ? (
        <WishlistScreen
          wishlistIds={wishlistIds}
          onSelectProduct={onSelectProduct}
          onToggleWishlist={onToggleWishlist}
        />
      ) : currentTab === 'Perfil' ? (
        <ProfileScreen
          location={userLocation}
          phone={userPhone}
          role={userRole}
          userProfile={userProfile}
          onUpdateProfile={(newLoc, newPh, newRole) => {
            setUserLocation(newLoc);
            setUserPhone(newPh);
            if (newRole) {
              setUserRole(newRole);
              if (onUpdateProfile) {
                onUpdateProfile({ address: newLoc, phone: newPh, role: newRole });
              }
              if (newRole === 'vendedor') {
                setCurrentTab('Mis Productos');
              } else {
                setCurrentTab('Inicio');
              }
            }
          }}
          onAddProduct={() => {
            loadSupabaseData();
          }}
        />
      ) : (
        <>
          {/* Absolutely Positioned Floating Header Container */}
          <Header
            location={userLocation}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onCartPress={onOpenCart}
            cartCount={cartCount}
            isSearchVisible={isSearchVisible}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollContent, { paddingTop: headerHeight }]}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            {/* Special Offers Banner */}
            <OfferBanner
              offers={OFFERS_DATA}
              onShopNow={(productId) => {
                const product = productsList.find((p) => p.id === productId);
                if (product) onSelectProduct(product);
              }}
            />

            {/* Categories Section */}
            <CategoryList
              categories={categoriesList}
              selectedCategory={selectedCategoryId}
              onSelectCategory={setSelectedCategoryId}
            />

            {/* Quick Explore Banner CTA */}
            <ExploreCtaBanner onPressExplore={() => setCurrentTab('Explorar')} />

            {/* Featured Products Section */}
            <View style={styles.featuredSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Productos Destacados</Text>
                <TouchableOpacity activeOpacity={0.7}>
                  <Text style={styles.seeAllText}>Ver Todo</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.gridContainer}>
                {featuredProducts.map((product) => (
                  <View key={product.id} style={styles.gridColumn}>
                    <ProductCard
                      product={product}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onPress={() => onSelectProduct(product)}
                      onToggleWishlist={() => onToggleWishlist(product.id)}
                    />
                  </View>
                ))}

                {featuredProducts.length === 0 && (
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No se encontraron productos</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Extra Bottom Padding for floating tab bar */}
            <View style={{ height: 120 }} />
          </ScrollView>
        </>
      )}

      {/* Floating Bottom Tab Bar */}
      <BottomTabNav
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        wishlistCount={wishlistIds.length}
        role={userRole}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  featuredSection: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryLight,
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
    width: '100%',
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textLight,
  },
});
