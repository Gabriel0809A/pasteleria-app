import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Share,
  Animated,
  Easing,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import Svg, { Rect } from 'react-native-svg';
import { COLORS } from '../constants/colors';
import { Product } from '../types';
import { SellerCard } from '../components/profile/SellerCard';
import { WeightSelector } from '../components/products/WeightSelector';

interface ProductDetailScreenProps {
  product: Product;
  onBack: () => void;
  isWishlisted: boolean;
  onToggleWishlist: () => void;
  onAddToCart: (product: Product, selectedWeight: string, totalCalculatedPrice: number) => void;
}

const AnimatedRect = Animated.createAnimatedComponent(Rect);

const SnakeBorder: React.FC<{ progressAnim: Animated.Value }> = ({ progressAnim }) => {
  const PERIMETER = 200;
  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [PERIMETER, 0],
  });

  return (
    <View style={styles.snakeOverlay} pointerEvents="none">
      <Svg width={52} height={52} viewBox="0 0 52 52">
        <AnimatedRect
          x={1.5}
          y={1.5}
          width={49}
          height={49}
          rx={12}
          ry={12}
          stroke={COLORS.primary}
          strokeWidth={3.5}
          fill="none"
          strokeDasharray={`${PERIMETER}, ${PERIMETER}`}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 26 26)"
        />
      </Svg>
    </View>
  );
};

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  onBack,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedWeight, setSelectedWeight] = useState(
    (product.weights && product.weights[0]?.label && !product.weights[0]?.label.includes('Kg'))
      ? product.weights[0].label
      : '1 Unidad'
  );
  const [isExpandedDescription, setIsExpandedDescription] = useState(false);

  const progressAnim = useRef(new Animated.Value(1)).current;
  const imageFadeAnim = useRef(new Animated.Value(1)).current;

  // Intercept physical / gesture Android back button to navigate back safely
  useEffect(() => {
    const onBackPress = () => {
      onBack();
      return true;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [onBack]);

  // Determine current active media item from seller's uploaded gallery
  const currentMediaUrl =
    (product.galleryUrls && product.galleryUrls[selectedImageIndex]) ||
    product.imageUrl ||
    '';

  const isVideoItem =
    Boolean(currentMediaUrl) &&
    (currentMediaUrl.toLowerCase().includes('.mp4') ||
      currentMediaUrl.toLowerCase().includes('video'));

  const player = useVideoPlayer({ uri: isVideoItem ? currentMediaUrl : '' }, (playerInstance) => {
    playerInstance.loop = false;
    playerInstance.muted = true;
    if (isVideoItem) {
      playerInstance.play();
    }
  });

  const videoDurationMs = player.duration > 0 ? Math.round(player.duration * 1000) : 10000;
  const currentDuration = isVideoItem ? videoDurationMs : 3500;

  useEffect(() => {
    if (isVideoItem && player) {
      player.currentTime = 0;
      player.play();
    } else if (player) {
      player.pause();
    }
  }, [isVideoItem, player, selectedImageIndex]);

  // Auto-advance gallery with smooth fade transition & dynamic duration
  useEffect(() => {
    if (!product.galleryUrls || product.galleryUrls.length <= 1) return;

    progressAnim.setValue(1);

    const animation = Animated.timing(progressAnim, {
      toValue: 0,
      duration: currentDuration,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    animation.start(({ finished }) => {
      if (finished) {
        imageFadeAnim.setValue(0.35);
        setSelectedImageIndex((prev) => (prev + 1) % product.galleryUrls.length);
        Animated.timing(imageFadeAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }).start();
      }
    });

    return () => {
      animation.stop();
    };
  }, [selectedImageIndex, product.galleryUrls, currentDuration]);

  const handleSelectImage = (index: number) => {
    if (index === selectedImageIndex) return;
    imageFadeAnim.setValue(0.35);
    setSelectedImageIndex(index);
    Animated.timing(imageFadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
  };

  // Calculate price multiplier dynamically based on selected units
  const currentUnitOpt = product.weights?.find((w) => w.label === selectedWeight);
  let multiplier = 1.0;
  if (currentUnitOpt) {
    multiplier = currentUnitOpt.multiplier;
  } else {
    const parsedNum = parseInt(selectedWeight.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(parsedNum) && parsedNum > 0) {
      multiplier = parsedNum;
    }
  }
  const calculatedTotalPrice = product.priceBase * multiplier;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `¡Mira este delicioso ${product.name} en Our Sweet Bakery Haven!`,
      });
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Pinned Top Action Buttons Overlay */}
      <View style={[styles.headerOverlay, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <TouchableOpacity style={styles.circleButton} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={20} color={COLORS.textDark} />
        </TouchableOpacity>

        <View style={styles.rightOverlayActions}>
          <TouchableOpacity
            style={styles.circleButton}
            onPress={onToggleWishlist}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={20}
              color={isWishlisted ? COLORS.heartRed : COLORS.textDark}
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.circleButton} onPress={handleShare} activeOpacity={0.8}>
            <Feather name="share-2" size={18} color={COLORS.textDark} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Top Hero Image / Video Section */}
        <View style={styles.heroContainer}>
          {isVideoItem ? (
            <VideoView
              style={{ width: '100%', height: 320, backgroundColor: '#000' }}
              player={player}
              contentFit="cover"
              nativeControls={false}
            />
          ) : (
            <Animated.Image
              source={{ uri: currentMediaUrl }}
              style={[styles.heroImage, { opacity: imageFadeAnim }]}
              resizeMode="cover"
            />
          )}
        </View>

        {/* Content Body Section (Beige Card with rounded top) */}
        <View style={styles.bodyContainer}>
          {/* Gallery Thumbnails Row inside Beige Card */}
          {product.galleryUrls && product.galleryUrls.length > 0 && (
            <View style={styles.thumbnailsContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnailsScroll}>
                {product.galleryUrls.map((url, idx) => {
                  const isSelected = selectedImageIndex === idx;
                  const isItemVideo = url.toLowerCase().includes('.mp4') || url.toLowerCase().includes('video');
                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.thumbnailWrapper,
                        isSelected && styles.selectedThumbnail,
                      ]}
                      onPress={() => handleSelectImage(idx)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.thumbnailImageWrapper}>
                        <Image source={{ uri: url }} style={styles.thumbnailImage} resizeMode="cover" />

                        {isItemVideo && (
                          <View style={styles.videoBadgeOverlay}>
                            <Ionicons name="play" size={12} color={COLORS.white} />
                          </View>
                        )}
                      </View>

                      {isSelected && <SnakeBorder progressAnim={progressAnim} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Category Tag & Rating Row */}
          <View style={styles.categoryRatingRow}>
            <Text style={styles.categoryBadge}>{product.categoryName}</Text>

            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={14} color={COLORS.ratingYellow} />
              <Text style={styles.ratingText}>{product.rating.toFixed(1)}</Text>
            </View>
          </View>

          {/* Product Title */}
          <View style={styles.titleRow}>
            <Text style={styles.productTitle}>{product.name}</Text>
          </View>

          {/* Seller / Baker Card */}
          {product.seller && <SellerCard seller={product.seller} />}

          {/* Description Section */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Descripción</Text>
            <Text
              style={styles.descriptionText}
              numberOfLines={isExpandedDescription ? undefined : 3}
            >
              {product.description}
            </Text>
            <TouchableOpacity
              onPress={() => setIsExpandedDescription(!isExpandedDescription)}
              activeOpacity={0.7}
            >
              <Text style={styles.readMoreText}>
                {isExpandedDescription ? 'Leer menos' : 'Leer más'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Weight Selection Pills */}
          <WeightSelector
            options={product.weights}
            selectedWeight={selectedWeight}
            onSelectWeight={setSelectedWeight}
          />
        </View>

        {/* Bottom Spacing for Sticky Bar */}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Sticky Bottom Bar with Add to Cart CTA */}
      <View style={[styles.bottomBarContainer, { paddingBottom: Math.max(insets.bottom + 14, 22) }]}>
        <View style={styles.priceContainer}>
          <Text style={styles.totalPriceLabel}>Precio Total</Text>
          <Text style={styles.totalPriceValue}>S/. {calculatedTotalPrice.toFixed(2)}</Text>
        </View>

        <TouchableOpacity
          style={styles.addToCartButton}
          onPress={() => onAddToCart(product, selectedWeight, calculatedTotalPrice)}
          activeOpacity={0.85}
        >
          <Feather name="shopping-bag" size={18} color={COLORS.white} style={styles.bagIcon} />
          <Text style={styles.addToCartText}>Agregar</Text>
        </TouchableOpacity>
      </View>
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
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  rightOverlayActions: {
    flexDirection: 'row',
    gap: 10,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  heroContainer: {
    height: 320,
    width: '100%',
    position: 'relative',
    backgroundColor: '#1E1E1E',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailsContainer: {
    marginTop: -52,
    marginBottom: 16,
    zIndex: 15,
  },
  thumbnailsScroll: {
    gap: 10,
  },
  thumbnailWrapper: {
    width: 52,
    height: 52,
    borderRadius: 14,
    position: 'relative',
    backgroundColor: '#FFF4EE',
    borderWidth: 2,
    borderColor: '#E8DED2',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  selectedThumbnail: {
    borderColor: 'transparent',
  },
  thumbnailImageWrapper: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  snakeOverlay: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    zIndex: 10,
  },
  videoBadgeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bodyContainer: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: 0,
    paddingTop: 20,
    paddingHorizontal: 20,
  },
  categoryRatingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    backgroundColor: '#FFF4EE',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
    elevation: 2,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  titleRow: {
    marginBottom: 16,
  },
  productTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textDark,
    lineHeight: 28,
  },
  sectionContainer: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 13,
    color: COLORS.textMedium,
    lineHeight: 20,
  },
  readMoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
  },
  bottomBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  priceContainer: {},
  totalPriceLabel: {
    fontSize: 11,
    color: COLORS.textMedium,
    fontWeight: '600',
  },
  totalPriceValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
  },
  addToCartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 24,
    gap: 8,
    elevation: 3,
  },
  bagIcon: {},
  addToCartText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
