import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, BackHandler } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ProductDetailScreen } from './src/screens/ProductDetailScreen';
import { CartModal } from './src/components/products/CartModal';
import { Product, CartItem, ScreenName, UserProfile, UserRole, NavigationTab } from './src/types';
import { COLORS } from './src/constants/colors';
import { supabase } from './src/lib/supabase';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('Welcome');
  const [userProfile, setUserProfile] = useState<Partial<UserProfile> | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartVisible, setIsCartVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [requestedTab, setRequestedTab] = useState<NavigationTab | null>(null);

  // Global Hardware Back Button handler across all screens
  useEffect(() => {
    const onBackPress = () => {
      if (isCartVisible) {
        setIsCartVisible(false);
        return true;
      }
      if (currentScreen === 'ProductDetail') {
        setCurrentScreen('Home');
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [isCartVisible, currentScreen]);

  // Load user active draft cart from Supabase DB (Rappi / PedidosYa persistence pattern)
  const loadUserCartFromDB = async (userId: string) => {
    try {
      const { data: activeOrder } = await supabase
        .from('orders')
        .select('id, order_items(*, products(*, sellers(*), categories(*)))')
        .eq('user_id', userId)
        .eq('status', 'carrito')
        .single();

      if (activeOrder && activeOrder.order_items) {
        const loadedItems: CartItem[] = activeOrder.order_items.map((item: any) => ({
          product: {
            id: item.products.id,
            sellerId: item.products.seller_id,
            categoryId: item.products.category_id,
            categoryName: item.products.categories?.name || 'Pastel',
            name: item.products.name,
            description: item.products.description,
            priceBase: Number(item.products.price_base),
            rating: Number(item.products.rating || 4.8),
            reviewsCount: item.products.reviews_count || 100,
            isFeatured: item.products.is_featured,
            isVeg: item.products.is_veg,
            discountPercentage: item.products.discount_percentage,
            imageUrl: item.products.image_url,
            galleryUrls: typeof item.products.gallery_urls === 'string' ? JSON.parse(item.products.gallery_urls) : item.products.gallery_urls || [item.products.image_url],
            weights: typeof item.products.weights === 'string' ? JSON.parse(item.products.weights) : item.products.weights || [{ label: '0.5 Kg', multiplier: 1.0 }],
          },
          selectedWeight: item.selected_weight,
          unitPrice: Number(item.unit_price),
          quantity: item.quantity,
        }));
        setCartItems(loadedItems);
      }
    } catch (err) {
      console.log('Error loading cart from DB:', err);
    }
  };

  // Auto-restore persistent auth session from AsyncStorage on app launch
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          const loadedProfile = {
            id: session.user.id,
            firstName: profile?.first_name || session.user.user_metadata?.first_name || session.user.user_metadata?.full_name?.split(' ')[0] || 'Usuario',
            lastName: profile?.last_name || session.user.user_metadata?.last_name || session.user.user_metadata?.full_name?.split(' ')[1] || '',
            email: session.user.email || '',
            phone: profile?.phone || session.user.user_metadata?.phone || '',
            address: profile?.address || session.user.user_metadata?.address || '',
            addresses: profile?.addresses ? (typeof profile.addresses === 'string' ? JSON.parse(profile.addresses) : profile.addresses) : undefined,
            avatarUrl: profile?.avatar_url || session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || '',
            role: (profile?.role as UserRole) || 'cliente',
          };

          setUserProfile(loadedProfile);
          setCurrentScreen('Home');

          // Load user favorites & active cart from Supabase DB
          let { data: favs } = await supabase
            .from('favorites')
            .select('product_id')
            .eq('user_id', session.user.id);

          if (!favs || favs.length === 0) {
            const { data: allFavs } = await supabase.from('favorites').select('product_id');
            if (allFavs) favs = allFavs;
          }

          if (favs) {
            setWishlistIds(favs.map((f: any) => f.product_id));
          }

          await loadUserCartFromDB(session.user.id);
        }
      } catch (err) {
        console.log('Session restore error:', err);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    restoreSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        setUserProfile({
          id: session.user.id,
          firstName: profile?.first_name || session.user.user_metadata?.first_name || session.user.user_metadata?.full_name?.split(' ')[0] || 'Usuario',
          lastName: profile?.last_name || session.user.user_metadata?.last_name || session.user.user_metadata?.full_name?.split(' ')[1] || '',
          email: session.user.email || '',
          phone: profile?.phone || '',
          address: profile?.address || '',
          addresses: profile?.addresses ? (typeof profile.addresses === 'string' ? JSON.parse(profile.addresses) : profile.addresses) : undefined,
          avatarUrl: profile?.avatar_url || session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || '',
          role: (profile?.role as UserRole) || 'cliente',
        });
        setCurrentScreen('Home');

        // Load user favorites & cart from Supabase DB
        let { data: favs } = await supabase
          .from('favorites')
          .select('product_id')
          .eq('user_id', session.user.id);

        if (!favs || favs.length === 0) {
          const { data: allFavs } = await supabase.from('favorites').select('product_id');
          if (allFavs) favs = allFavs;
        }

        if (favs) {
          setWishlistIds(favs.map((f: any) => f.product_id));
        }

        await loadUserCartFromDB(session.user.id);
      } else if (event === 'SIGNED_OUT') {
        setUserProfile(null);
        setWishlistIds([]);
        setCartItems([]);
        setCurrentScreen('Welcome');
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const handleToggleWishlist = async (productId: string) => {
    const isAlready = wishlistIds.includes(productId);

    // Optimistic UI update
    setWishlistIds((prev) => {
      if (isAlready) {
        showToast('Eliminado de lista de deseos');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('Agregado a lista de deseos ❤️');
        return [...prev, productId];
      }
    });

    // Get active user ID directly from state or Supabase session
    let activeUserId = userProfile?.id;
    if (!activeUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      activeUserId = user?.id;
    }

    if (activeUserId) {
      try {
        if (isAlready) {
          const { error } = await supabase
            .from('favorites')
            .delete()
            .eq('user_id', activeUserId)
            .eq('product_id', productId);

          if (error) {
            console.log('Error deleting DB favorite:', error.message);
          }
        } else {
          const { error } = await supabase
            .from('favorites')
            .insert([{ user_id: activeUserId, product_id: productId }]);

          if (error && !error.message.includes('duplicate key')) {
            console.log('Error inserting DB favorite:', error.message);
          }
        }
      } catch (err) {
        console.log('Error updating DB favorites:', err);
      }
    }
  };

  const handleAddToCart = async (
    product: Product,
    selectedWeight: string,
    totalCalculatedPrice: number
  ) => {
    const newItem: CartItem = {
      product,
      selectedWeight,
      unitPrice: totalCalculatedPrice,
      quantity: 1,
    };
    setCartItems((prev) => [...prev, newItem]);
    showToast(`¡Agregaste ${product.name} (${selectedWeight}) al carrito! 🛒`);

    // Sync active draft cart item with Supabase DB (Rappi / PedidosYa persistence pattern)
    let activeUserId = userProfile?.id;
    if (!activeUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      activeUserId = user?.id;
    }

    if (activeUserId) {
      try {
        let { data: order } = await supabase
          .from('orders')
          .select('id')
          .eq('profile_id', activeUserId)
          .eq('status', 'carrito')
          .single();

        if (!order) {
          const { data: newOrder } = await supabase
            .from('orders')
            .insert([
              {
                profile_id: activeUserId,
                total_amount: totalCalculatedPrice,
                status: 'carrito',
                delivery_address: userProfile?.address || 'Dirección de entrega',
              },
            ])
            .select('id')
            .single();
          order = newOrder;
        }

        if (order) {
          await supabase.from('order_items').insert([
            {
              order_id: order.id,
              product_id: product.id,
              selected_weight: selectedWeight,
              unit_price: totalCalculatedPrice,
              quantity: 1,
              subtotal: totalCalculatedPrice,
            },
          ]);
        }
      } catch (err) {
        console.log('Error syncing cart item to DB:', err);
      }
    }
  };

  const handleRemoveCartItem = async (index: number) => {
    const itemToRemove = cartItems[index];
    setCartItems((prev) => prev.filter((_, i) => i !== index));

    let activeUserId = userProfile?.id;
    if (!activeUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      activeUserId = user?.id;
    }

    if (activeUserId && itemToRemove) {
      try {
        const { data: order } = await supabase
          .from('orders')
          .select('id')
          .eq('profile_id', activeUserId)
          .eq('status', 'carrito')
          .single();

        if (order) {
          await supabase
            .from('order_items')
            .delete()
            .eq('order_id', order.id)
            .eq('product_id', itemToRemove.product.id);
        }
      } catch (err) {
        console.log('Error removing cart item from DB:', err);
      }
    }
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setCurrentScreen('ProductDetail');
  };

  // Splash Loading Indicator while checking persistent auth token
  if (isLoadingAuth) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando Our Sweet Bakery...</Text>
      </View>
    );
  }

  const handleUpdateProfile = (updated: Partial<UserProfile>) => {
    setUserProfile((prev) => (prev ? { ...prev, ...updated } : null));
  };

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <StatusBar style="auto" />

        {/* Screen Router */}
        {currentScreen === 'Welcome' && (
          <WelcomeScreen
            onCompleteAuth={(profile) => {
              setUserProfile(profile);
              showToast(`¡Bienvenido ${profile.firstName || ''}! 🎉`);
              setCurrentScreen('Home');
            }}
          />
        )}

        {currentScreen === 'Home' && (
          <HomeScreen
            onSelectProduct={handleOpenProduct}
            onOpenCart={() => setIsCartVisible(true)}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            userProfile={userProfile}
            onUpdateProfile={handleUpdateProfile}
            cartCount={cartItems.length}
            requestedTab={requestedTab}
          />
        )}

        {currentScreen === 'ProductDetail' && selectedProduct && (
          <ProductDetailScreen
            product={selectedProduct}
            onBack={() => setCurrentScreen('Home')}
            isWishlisted={wishlistIds.includes(selectedProduct.id)}
            onToggleWishlist={() => handleToggleWishlist(selectedProduct.id)}
            onAddToCart={handleAddToCart}
          />
        )}

        {/* Cart Modal */}
        <CartModal
          visible={isCartVisible}
          onClose={() => setIsCartVisible(false)}
          cartItems={cartItems}
          userProfile={userProfile}
          onRemoveItem={handleRemoveCartItem}
          onClearCart={() => setCartItems([])}
          onNavigateToOrders={() => {
            setRequestedTab('Pedidos');
            setCurrentScreen('Home');
          }}
        />

        {/* Interactive Toast Notification Banner */}
        {toastMessage && (
          <View style={styles.toastContainer}>
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '700',
  },
  toastContainer: {
    position: 'absolute',
    bottom: 100,
    alignSelf: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    zIndex: 9999,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
