import React, { useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, FlatList, Dimensions, Animated } from 'react-native';
import { COLORS } from '../../constants/colors';

const { width } = Dimensions.get('window');
const ITEM_WIDTH = width - 40;
const ITEM_SPACING = 16;
const FULL_ITEM_SIZE = ITEM_WIDTH + ITEM_SPACING;
const AUTO_PLAY_INTERVAL = 3500;
const REPEAT_COUNT = 10;

interface Offer {
  id: string;
  title: string;
  tag: string;
  discount: number;
  imageUrl: string;
  productId: string;
  bgColor?: string;
}

type ExtendedOffer = Offer & { key?: string };

interface OfferBannerProps {
  offers: Offer[];
  onShopNow?: (productId: string) => void;
}

export const OfferBanner: React.FC<OfferBannerProps> = ({ offers, onShopNow }) => {
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const currentIndexRef = useRef(0);

  const extendedOffers = useMemo<ExtendedOffer[]>(() => {
    if (offers.length <= 1) return offers.map((o) => ({ ...o, key: o.id }));
    const list: ExtendedOffer[] = [];
    for (let r = 0; r < REPEAT_COUNT; r++) {
      offers.forEach((offer, i) => {
        list.push({ ...offer, key: `${offer.id}-rep-${r}-${i}` });
      });
    }
    return list;
  }, [offers]);

  useEffect(() => {
    if (offers.length <= 1) return;

    const timer = setInterval(() => {
      currentIndexRef.current += 1;
      if (currentIndexRef.current >= extendedOffers.length) {
        currentIndexRef.current = 0;
      }

      flatListRef.current?.scrollToOffset({
        offset: currentIndexRef.current * FULL_ITEM_SIZE,
        animated: true,
      });
    }, AUTO_PLAY_INTERVAL);

    return () => clearInterval(timer);
  }, [offers.length, extendedOffers.length]);

  const renderItem = ({ item }: { item: Offer }) => (
    <View style={[styles.bannerContainer, { backgroundColor: item.bgColor || '#FFE6D5' }]}>
      <View style={styles.contentLeft}>
        <View style={styles.tagBadge}>
          <Text style={styles.tagText}>{item.tag}</Text>
        </View>

        <Text style={styles.bannerHeading}>{item.title}</Text>

        <View style={styles.discountRow}>
          <Text style={styles.upToText}>Hasta </Text>
          <Text style={styles.discountNumber}>{item.discount}</Text>
          <Text style={styles.percentSymbol}>%</Text>
        </View>

        <TouchableOpacity style={styles.shopNowBtn} onPress={() => onShopNow?.(item.productId)} activeOpacity={0.85}>
          <Text style={styles.shopNowText}>Comprar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentRight}>
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <View style={styles.circleDecoration} />
      </View>
    </View>
  );

  const normalizedScrollX = useMemo(() => {
    if (offers.length <= 1) return scrollX;
    return Animated.modulo(scrollX, offers.length * FULL_ITEM_SIZE);
  }, [offers.length, scrollX]);

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Ofertas Especiales</Text>
        <TouchableOpacity activeOpacity={0.7}>
          <Text style={styles.seeAllText}>Ver Todo</Text>
        </TouchableOpacity>
      </View>

      <Animated.FlatList
        ref={flatListRef}
        data={extendedOffers}
        renderItem={renderItem}
        keyExtractor={(item: ExtendedOffer) => item.key || item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        snapToInterval={FULL_ITEM_SIZE}
        decelerationRate="fast"
        contentContainerStyle={{ paddingRight: 16 }}
        ItemSeparatorComponent={() => <View style={{ width: ITEM_SPACING }} />}
      />

      <View style={styles.paginationContainer}>
        {offers.map((_, i) => {
          const dotWidth = normalizedScrollX.interpolate({
            inputRange: [
              (i - 1) * FULL_ITEM_SIZE,
              i * FULL_ITEM_SIZE,
              (i + 1) * FULL_ITEM_SIZE,
            ],
            outputRange: [7, 22, 7],
            extrapolate: 'clamp',
          });

          const dotOpacity = normalizedScrollX.interpolate({
            inputRange: [
              (i - 1) * FULL_ITEM_SIZE,
              i * FULL_ITEM_SIZE,
              (i + 1) * FULL_ITEM_SIZE,
            ],
            outputRange: [0.35, 1, 0.35],
            extrapolate: 'clamp',
          });

          return (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  width: dotWidth,
                  opacity: dotOpacity,
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginVertical: 20,
    paddingLeft: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingRight: 20,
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
  bannerContainer: {
    width: ITEM_WIDTH,
    height: 160,
    borderRadius: 24,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  contentLeft: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    zIndex: 2,
  },
  tagBadge: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  bannerHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  discountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  upToText: {
    fontSize: 12,
    color: COLORS.primaryDark,
    fontWeight: '500',
  },
  discountNumber: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.primary,
  },
  percentSymbol: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  shopNowBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  shopNowText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },
  contentRight: {
    width: '45%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  heroImage: {
    width: '120%',
    height: '120%',
    position: 'absolute',
    right: -20,
    bottom: -10,
    zIndex: 2,
  },
  circleDecoration: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    right: -30,
    top: -20,
    zIndex: 1,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    paddingRight: 20,
  },
  dot: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primaryLight,
    marginHorizontal: 4,
  },
});
