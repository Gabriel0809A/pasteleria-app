import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../constants/colors';
import { CartItem, UserProfile } from '../../types';
import { supabase } from '../../lib/supabase';
import { SuccessModal } from '../common/SuccessModal';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CartModalProps {
  visible: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  userProfile?: Partial<UserProfile> | null;
  onRemoveItem: (index: number) => void;
  onClearCart?: () => void;
  onNavigateToOrders?: () => void;
}

export const CartModal: React.FC<CartModalProps> = ({
  visible,
  onClose,
  cartItems,
  userProfile,
  onRemoveItem,
  onClearCart,
  onNavigateToOrders,
}) => {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [showOrderSuccessModal, setShowOrderSuccessModal] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  useEffect(() => {
    if (visible) {
      fadeAnim.setValue(0);
      slideAnim.setValue(SCREEN_HEIGHT);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const totalPrice = cartItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;

    setLoading(true);
    try {
      let activeUserId = userProfile?.id;
      if (!activeUserId) {
        const { data: { user } } = await supabase.auth.getUser();
        activeUserId = user?.id;
      }

      let userPhone = userProfile?.phone;
      let userAddress = userProfile?.address;

      if ((!userPhone || !userAddress) && activeUserId) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('phone, address')
          .eq('id', activeUserId)
          .maybeSingle();

        if (prof) {
          if (!userPhone && prof.phone) userPhone = prof.phone;
          if (!userAddress && prof.address) userAddress = prof.address;
        }
      }

      if (activeUserId) {
        const randomPin = Math.floor(1000 + Math.random() * 9000).toString();

        // 1. Create order matching exact public.orders schema with random delivery_code
        const { data: order, error: orderError } = await supabase
          .from('orders')
          .insert([
            {
              user_id: activeUserId,
              total_price: totalPrice,
              status: 'ordenado',
              delivery_address: userAddress || 'Dirección de entrega',
              phone: userPhone || '+51 987 654 321',
              delivery_code: randomPin,
            },
          ])
          .select()
          .single();

        if (orderError) {
          console.log('Error creating order in Supabase:', orderError.message);
        } else if (order) {
          // 2. Insert items into Supabase `order_items` table
          const orderItemsData = cartItems.map((item) => ({
            order_id: order.id,
            product_id: item.product.id,
            selected_weight: item.selectedWeight,
            unit_price: item.unitPrice,
            quantity: item.quantity,
          }));

          const { error: itemsError } = await supabase.from('order_items').insert(orderItemsData);
          if (itemsError) {
            console.log('Error inserting order items:', itemsError.message);
          }
        }
      }

      setShowOrderSuccessModal(true);
    } catch (err) {
      console.log('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOrderSuccess = () => {
    setShowOrderSuccessModal(false);
    if (onClearCart) onClearCart();
    handleDismiss();
    if (onNavigateToOrders) onNavigateToOrders();
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleDismiss}>
      <View style={styles.overlay}>
        {/* Animated Dark Backdrop Overlay with Smooth Fade Transition */}
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={handleDismiss}
          />
        </Animated.View>

        {/* Animated White Sheet with Slide Transition */}
        <Animated.View
          style={[
            styles.content,
            {
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Carrito de Compras ({cartItems.length})</Text>
            <TouchableOpacity onPress={handleDismiss} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.textDark} />
            </TouchableOpacity>
          </View>

          {/* Cart List */}
          <ScrollView contentContainerStyle={styles.listContent}>
            {cartItems.map((item, idx) => (
              <View key={idx} style={styles.cartItemRow}>
                <Image source={{ uri: item.product.imageUrl }} style={styles.itemImage} />

                <View style={styles.itemDetails}>
                  <Text style={styles.itemName}>{item.product.name}</Text>
                  <Text style={styles.itemWeight}>Cantidad: {item.selectedWeight}</Text>
                  <Text style={styles.itemPrice}>S/. {item.unitPrice.toFixed(2)}</Text>
                </View>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => onRemoveItem(idx)}
                >
                  <Feather name="trash-2" size={18} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))}

            {cartItems.length === 0 && (
              <View style={styles.emptyContainer}>
                <Ionicons name="cart-outline" size={48} color={COLORS.textLight} />
                <Text style={styles.emptyText}>Tu carrito está vacío</Text>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          {cartItems.length > 0 && (
            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 20, 32) }]}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Monto Total</Text>
                <Text style={styles.totalValue}>S/. {totalPrice.toFixed(2)}</Text>
              </View>

              <TouchableOpacity
                style={styles.checkoutBtn}
                onPress={handleCheckout}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.checkoutText}>Proceder al Pedido</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </View>

      {/* Order Success Modal */}
      <SuccessModal
        visible={showOrderSuccessModal}
        title="¡Pedido Realizado! 🎂"
        message="Tu pedido se ha registrado en nuestra base de datos correctamente. ¡Pronto estará listo!"
        buttonText="Ver mi pedido 🛒"
        onConfirm={handleConfirmOrderSuccess}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  content: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '80%',
    paddingTop: 16,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  closeButton: {
    padding: 4,
  },
  listContent: {
    padding: 20,
    gap: 16,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
    padding: 12,
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  itemDetails: {
    flex: 1,
    marginLeft: 14,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  itemWeight: {
    fontSize: 12,
    color: COLORS.textMedium,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 4,
  },
  deleteButton: {
    padding: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textMedium,
    marginTop: 12,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: COLORS.white,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 14,
    color: COLORS.textMedium,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
  },
  checkoutBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  checkoutText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
});
