import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { supabase } from '../lib/supabase';

// Helper to generate consistent 4-digit delivery security PIN from order ID
export const getDeliveryPin = (orderId: string): string => {
  const digits = orderId.replace(/[^0-9]/g, '');
  if (digits.length >= 4) {
    return digits.slice(-4);
  }
  let sum = 0;
  for (let i = 0; i < orderId.length; i++) {
    sum += orderId.charCodeAt(i);
  }
  return (1000 + (sum % 9000)).toString();
};

interface ClientOrderRecord {
  id: string;
  totalAmount: number;
  status: string;
  deliveryAddress: string;
  phone: string;
  deliveryCode: string;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    imageUrl: string;
    quantity: number;
    weight: string;
    unitPrice: number;
  }>;
}

export const ClientOrdersScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const [ordersList, setOrdersList] = useState<ClientOrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchClientOrders();
  }, []);

  const fetchClientOrders = async () => {
    try {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setOrdersList([]);
        return;
      }

      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*, products(*))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (data) {
        const formattedOrders: ClientOrderRecord[] = data.map((ord: any) => ({
          id: ord.id,
          totalAmount: Number(ord.total_price || ord.total_amount || 0),
          status: ord.status || 'ordenado',
          deliveryAddress: ord.delivery_address || 'Dirección no especificada',
          phone: ord.phone || '',
          deliveryCode: ord.delivery_code || getDeliveryPin(ord.id),
          createdAt: new Date(ord.created_at).toLocaleDateString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            day: 'numeric',
            month: 'short',
          }),
          items: ord.order_items
            ? ord.order_items.map((it: any) => ({
                id: it.id,
                productName: it.products?.name || 'Pastel',
                imageUrl: it.products?.image_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500',
                quantity: it.quantity,
                weight: it.selected_weight || '1 Unidad',
                unitPrice: Number(it.unit_price),
              }))
            : [],
        }));

        setOrdersList(formattedOrders);
      } else {
        setOrdersList([]);
      }
    } catch (err) {
      console.log('Error fetching client orders:', err);
      setOrdersList([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchClientOrders();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Mis Pedidos 🧾</Text>
            <Text style={styles.headerSubtitle}>
              {isLoading ? 'Cargando tus pedidos...' : `${ordersList.length} pedidos realizados`}
            </Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={handleRefresh} activeOpacity={0.7}>
            <Ionicons name="refresh" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>

      {isLoading && !isRefreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Cargando tu historial de pedidos...</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
        >
          {ordersList.map((order) => {
            const isOrdenado = order.status === 'ordenado' || order.status === 'pendiente';
            const isEnProceso = order.status === 'en proceso';
            const isCompletado = order.status === 'completado' || order.status === 'entregado';
            const pinCode = order.deliveryCode;

            return (
              <View key={order.id} style={styles.orderCard}>
                {/* Card Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.orderIdContainer}>
                    <Ionicons name="receipt-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.orderIdText}>Pedido #{order.id.slice(0, 6).toUpperCase()}</Text>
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

                {/* Delivery Security PIN Card for Active Orders */}
                {!isCompletado && (
                  <View style={styles.pinSecurityCard}>
                    <View style={styles.pinHeaderRow}>
                      <Ionicons name="shield-checkmark-sharp" size={18} color={COLORS.primary} />
                      <Text style={styles.pinCardTitle}>Código de Seguridad de Entrega</Text>
                    </View>

                    <View style={styles.pinContentRow}>
                      <Text style={styles.pinNoticeText}>
                        Entregale este código de 4 dígitos al repartidor para recibir tu pedido:
                      </Text>
                      <View style={styles.pinDisplayBadge}>
                        <Text style={styles.pinDigitsText}>{pinCode}</Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Subtitle Status Description */}
                <View style={styles.statusNoticeBox}>
                  <Ionicons
                    name={isOrdenado ? 'time-outline' : isEnProceso ? 'restaurant-outline' : 'checkmark-circle-outline'}
                    size={16}
                    color={isOrdenado ? '#E06D53' : isEnProceso ? '#B78103' : '#2E7D32'}
                  />
                  <Text style={styles.statusNoticeText}>
                    {isOrdenado
                      ? 'Tu pedido fue recibido por la pastelería. Pronto comenzará la preparación.'
                      : isEnProceso
                      ? '¡Tu pedido está siendo horneado y preparado por el repostero!'
                      : '¡Pedido entregado con éxito! Que lo disfrutes. 🎂'}
                  </Text>
                </View>

                {/* Items List */}
                <View style={styles.itemsList}>
                  {order.items.map((it, idx) => (
                    <View key={idx} style={styles.itemRow}>
                      <Image source={{ uri: it.imageUrl }} style={styles.itemImage} />
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName}>{it.productName}</Text>
                        <Text style={styles.itemDetail}>
                          {it.quantity}x • {it.weight}
                        </Text>
                      </View>
                      <Text style={styles.itemPrice}>S/. {(it.unitPrice * it.quantity).toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                {/* Delivery Info */}
                <View style={styles.deliveryContainer}>
                  <View style={styles.deliveryRow}>
                    <Ionicons name="location-outline" size={16} color={COLORS.textMedium} />
                    <Text style={styles.deliveryText}>{order.deliveryAddress}</Text>
                  </View>
                  <Text style={styles.dateText}>{order.createdAt}</Text>
                </View>

                {/* Card Footer */}
                <View style={styles.cardFooter}>
                  <Text style={styles.totalLabel}>Monto Total</Text>
                  <Text style={styles.totalValue}>S/. {order.totalAmount.toFixed(2)}</Text>
                </View>
              </View>
            );
          })}

          {ordersList.length === 0 && (
            <View style={styles.emptyContainer}>
              <Feather name="shopping-bag" size={56} color={COLORS.textLight} />
              <Text style={styles.emptyTitle}>Aún no has realizado pedidos</Text>
              <Text style={styles.emptySubtitle}>
                Tus pedidos aparecerán aquí para que puedas ver el estado de preparación en tiempo real.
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
    backgroundColor: COLORS.headerBg,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#F3E5D8',
    marginTop: 4,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  orderIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderIdText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textDark,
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
  pinSecurityCard: {
    backgroundColor: '#FFF7EE',
    borderWidth: 1.5,
    borderColor: '#FFE0C2',
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
  },
  pinHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  pinCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  pinContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pinNoticeText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.textDark,
    fontWeight: '500',
    lineHeight: 15,
  },
  pinDisplayBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    elevation: 2,
  },
  pinDigitsText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: 3,
  },
  statusNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 12,
    padding: 10,
    marginVertical: 12,
  },
  statusNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  itemsList: {
    gap: 12,
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemImage: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  itemDetail: {
    fontSize: 12,
    color: COLORS.textMedium,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  deliveryContainer: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  deliveryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deliveryText: {
    fontSize: 12,
    color: COLORS.textMedium,
    flex: 1,
  },
  dateText: {
    fontSize: 11,
    color: COLORS.textLight,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMedium,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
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
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textMedium,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
});
