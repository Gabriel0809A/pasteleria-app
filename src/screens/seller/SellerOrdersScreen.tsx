import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { supabase } from '../../lib/supabase';
import { SuccessModal } from '../../components/common/SuccessModal';
import { getDeliveryPin } from '../ClientOrdersScreen';

interface OrderRecord {
  id: string;
  totalAmount: number;
  status: string;
  deliveryAddress: string;
  deliveryCode: string;
  createdAt: string;
  profileName: string;
  items: Array<{
    productName: string;
    quantity: number;
    weight: string;
    subtotal: number;
  }>;
}

export const SellerOrdersScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [ordersList, setOrdersList] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Custom Brand Success Modal state
  const [statusModalConfig, setStatusModalConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    buttonText: string;
  }>({
    visible: false,
    title: '',
    message: '',
    buttonText: 'Entendido 🚀',
  });

  // PIN Verification Modal state for completing delivery
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [targetOrderForDelivery, setTargetOrderForDelivery] = useState<OrderRecord | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    fetchSellerOrders();
  }, []);

  const fetchSellerOrders = async () => {
    try {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setOrdersList([]);
        return;
      }

      const { data: seller } = await supabase
        .from('sellers')
        .select('id')
        .eq('profile_id', user.id)
        .maybeSingle();

      if (!seller) {
        setOrdersList([]);
        return;
      }

      const { data } = await supabase
        .from('orders')
        .select('*, profiles(*), order_items(*, products(*))')
        .order('created_at', { ascending: false });

      if (data) {
        const sellerOrders: OrderRecord[] = [];

        data.forEach((ord: any) => {
          const itemsForThisSeller = ord.order_items
            ? ord.order_items.filter((it: any) => it.products && it.products.seller_id === seller.id)
            : [];

          if (itemsForThisSeller.length > 0) {
            const calculatedTotal = itemsForThisSeller.reduce(
              (sum: number, it: any) => sum + Number(it.unit_price * it.quantity),
              0
            );

            sellerOrders.push({
              id: ord.id,
              totalAmount: calculatedTotal || Number(ord.total_price || 0),
              status: ord.status || 'ordenado',
              deliveryAddress: ord.delivery_address || 'Dirección de entrega no especificada',
              deliveryCode: ord.delivery_code || getDeliveryPin(ord.id),
              createdAt: new Date(ord.created_at).toLocaleDateString('es-ES', {
                hour: '2-digit',
                minute: '2-digit',
                day: 'numeric',
                month: 'short',
              }),
              profileName: ord.profiles
                ? `${ord.profiles.first_name || ''} ${ord.profiles.last_name || ''}`.trim()
                : 'Cliente Registrado',
              items: itemsForThisSeller.map((it: any) => ({
                productName: it.products?.name || 'Pastel',
                quantity: it.quantity,
                weight: it.selected_weight || '1 Unidad',
                subtotal: Number(it.unit_price * it.quantity),
              })),
            });
          }
        });

        setOrdersList(sellerOrders);
      } else {
        setOrdersList([]);
      }
    } catch (err) {
      console.log('Error fetching seller orders:', err);
      setOrdersList([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePressAction = (order: OrderRecord) => {
    if (order.status === 'ordenado' || order.status === 'pendiente') {
      // Step 1 -> Step 2: Accept Order (Move to 'en proceso')
      updateOrderStatusInDB(order.id, 'en proceso');
    } else if (order.status === 'en proceso') {
      // Step 2 -> Step 3: Requires 4-Digit Security PIN Verification!
      setTargetOrderForDelivery(order);
      setEnteredPin('');
      setPinError(null);
      setPinModalVisible(true);
    }
  };

  const updateOrderStatusInDB = async (orderId: string, nextStatus: string) => {
    setOrdersList((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status: nextStatus } : ord))
    );

    try {
      await supabase
        .from('orders')
        .update({ status: nextStatus })
        .eq('id', orderId);

      const orderShortId = orderId.slice(0, 6).toUpperCase();

      if (nextStatus === 'en proceso') {
        setStatusModalConfig({
          visible: true,
          title: '¡Pedido Aceptado! 👨‍🍳',
          message: `El pedido #${orderShortId} ahora está EN PROCESO. Puedes comenzar a preparar los productos.`,
          buttonText: 'Continuar Preparación 🍰',
        });
      } else {
        setStatusModalConfig({
          visible: true,
          title: '¡Entrega Verificada! 🟢',
          message: `El pedido #${orderShortId} fue confirmado con código de seguridad y completado exitosamente.`,
          buttonText: '¡Excelente! 🎉',
        });
      }
    } catch (err) {
      console.log('Error updating order status in DB:', err);
    }
  };

  const handleVerifyPinSubmit = () => {
    if (!targetOrderForDelivery) return;

    const expectedPin = targetOrderForDelivery.deliveryCode;
    if (enteredPin.trim() === expectedPin) {
      // PIN Correct! Close PIN Modal and complete delivery in DB
      setPinModalVisible(false);
      updateOrderStatusInDB(targetOrderForDelivery.id, 'completado');
    } else {
      setPinError('Código incorrecto. Solicita al cliente el número de 4 dígitos que aparece en su pantalla.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <Text style={styles.headerTitle}>Pedidos Recibidos 🧾</Text>
        <Text style={styles.headerSubtitle}>
          {isLoading ? 'Cargando pedidos...' : `${ordersList.length} pedidos de clientes registrados`}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando pedidos de clientes...</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {ordersList.map((order) => {
            const isOrdenado = order.status === 'ordenado' || order.status === 'pendiente';
            const isEnProceso = order.status === 'en proceso';
            const isCompletado = order.status === 'completado' || order.status === 'entregado';

            return (
              <View key={order.id} style={styles.orderCard}>
                {/* Card Header */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.orderInfo}>
                    <Text style={styles.orderIdText}>Pedido #{order.id.slice(0, 6).toUpperCase()}</Text>
                    <Text style={styles.orderDate}>{order.createdAt}</Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      isOrdenado && { backgroundColor: '#FFE6D5' },
                      isEnProceso && { backgroundColor: '#FFF3C4' },
                      isCompletado && { backgroundColor: '#E2F7E2' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        isOrdenado && { color: '#E06D53' },
                        isEnProceso && { color: '#B78103' },
                        isCompletado && { color: '#2E7D32' },
                      ]}
                    >
                      {isOrdenado ? '🟠 ORDENADO' : isEnProceso ? '🟡 EN PROCESO' : '🟢 COMPLETADO'}
                    </Text>
                  </View>
                </View>

                {/* Customer Details */}
                <View style={styles.customerRow}>
                  <Ionicons name="person-outline" size={16} color={COLORS.textMedium} />
                  <Text style={styles.customerText}>{order.profileName}</Text>
                </View>

                <View style={styles.customerRow}>
                  <Ionicons name="location-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.customerText}>{order.deliveryAddress}</Text>
                </View>

                {/* Items List */}
                <View style={styles.itemsContainer}>
                  {order.items.map((item, idx) => (
                    <View key={idx} style={styles.itemRow}>
                      <Text style={styles.itemQuantity}>{item.quantity}x</Text>
                      <Text style={styles.itemName}>
                        {item.productName} ({item.weight})
                      </Text>
                      <Text style={styles.itemSubtotal}>S/. {item.subtotal.toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                {/* Card Footer */}
                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.totalLabel}>Monto Total</Text>
                    <Text style={styles.totalValue}>S/. {order.totalAmount.toFixed(2)}</Text>
                  </View>

                  {!isCompletado ? (
                    <TouchableOpacity
                      style={[styles.statusBtn, isEnProceso && { backgroundColor: '#E06D53' }]}
                      onPress={() => handlePressAction(order)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={isOrdenado ? 'restaurant-outline' : 'key-outline'}
                        size={18}
                        color={COLORS.white}
                      />
                      <Text style={styles.statusBtnText}>
                        {isOrdenado ? 'Aceptar / En Proceso 👨‍🍳' : 'Ingresar Código 🔑'}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.completedTag}>
                      <Ionicons name="checkmark-circle" size={18} color="#2E7D32" />
                      <Text style={styles.completedTagText}>Entregado</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })}

          {ordersList.length === 0 && (
            <View style={styles.emptyContainer}>
              <Feather name="inbox" size={56} color={COLORS.textLight} />
              <Text style={styles.emptyTitle}>No tienes pedidos recibidos</Text>
              <Text style={styles.emptySubtitle}>
                Los pedidos con tus productos realizados por los clientes aparecerán aquí automáticamente.
              </Text>
            </View>
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      {/* Brand Custom Status Update Modal */}
      <SuccessModal
        visible={statusModalConfig.visible}
        title={statusModalConfig.title}
        message={statusModalConfig.message}
        buttonText={statusModalConfig.buttonText}
        onConfirm={() => setStatusModalConfig((prev) => ({ ...prev, visible: false }))}
      />

      {/* Brand Security Delivery PIN Verification Modal */}
      <Modal visible={pinModalVisible} transparent animationType="fade">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : -80}
          style={styles.modalOverlay}
        >
          <View style={styles.pinModalContainer}>
            <View style={styles.pinModalHeaderCircle}>
              <Ionicons name="key-sharp" size={40} color={COLORS.primary} />
            </View>

            <Text style={styles.pinModalTitle}>Código de Seguridad de Entrega 🔑</Text>
            <Text style={styles.pinModalSubtitle}>
              Pídele al cliente el código de 4 dígitos que aparece en su pantalla de pedido para confirmar la entrega.
            </Text>

            <View style={styles.pinInputRow}>
              <TextInput
                style={[styles.pinInput, pinError ? styles.pinInputError : null]}
                keyboardType="number-pad"
                maxLength={4}
                value={enteredPin}
                placeholder="4 8 2 9"
                placeholderTextColor={COLORS.textLight}
                onChangeText={(txt) => {
                  setEnteredPin(txt.replace(/[^0-9]/g, ''));
                  setPinError(null);
                }}
                autoFocus
              />
            </View>

            {pinError && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={16} color="#D32F2F" />
                <Text style={styles.errorText}>{pinError}</Text>
              </View>
            )}

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setPinModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.verifyBtn}
                onPress={handleVerifyPinSubmit}
                activeOpacity={0.85}
              >
                <Text style={styles.verifyBtnText}>Verificar Código 🟢</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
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
  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orderInfo: {
    flex: 1,
  },
  orderIdText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  orderDate: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  customerText: {
    fontSize: 13,
    color: COLORS.textDark,
    fontWeight: '600',
    flex: 1,
  },
  itemsContainer: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F0E8DF',
    paddingVertical: 10,
    marginVertical: 10,
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemQuantity: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    marginRight: 6,
  },
  itemName: {
    fontSize: 13,
    color: COLORS.textDark,
    fontWeight: '600',
    flex: 1,
  },
  itemSubtotal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 11,
    color: COLORS.textLight,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  statusBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  completedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E2F7E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 6,
  },
  completedTagText: {
    color: '#2E7D32',
    fontSize: 13,
    fontWeight: '800',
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 35,
  },
  pinModalContainer: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  pinModalHeaderCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF0E6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  pinModalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textDark,
    textAlign: 'center',
  },
  pinModalSubtitle: {
    fontSize: 13,
    color: COLORS.textMedium,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 18,
  },
  pinInputRow: {
    width: '100%',
    marginBottom: 12,
  },
  pinInput: {
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
    borderRadius: 16,
    height: 54,
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.primary,
    textAlign: 'center',
    letterSpacing: 8,
  },
  pinInputError: {
    borderColor: '#D32F2F',
    backgroundColor: '#FFEBEE',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
    paddingHorizontal: 10,
  },
  errorText: {
    fontSize: 12,
    color: '#D32F2F',
    fontWeight: '600',
    textAlign: 'center',
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E6DDD4',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  verifyBtn: {
    flex: 1.5,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  verifyBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.white,
  },
});
