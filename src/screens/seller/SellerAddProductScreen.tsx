import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { Product, Category } from '../../types';
import { supabase } from '../../lib/supabase';

let ImagePicker: any = null;
try {
  ImagePicker = require('expo-image-picker');
} catch (err) {
  console.log('expo-image-picker module notice:', err);
}

interface SellerAddProductScreenProps {
  onSuccess: (createdProduct: Partial<Product>) => void;
}

export const SellerAddProductScreen: React.FC<SellerAddProductScreenProps> = ({
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productDesc, setProductDesc] = useState('');

  // Categories list fetched dynamically from Supabase `categories` table
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);

  // Media items list (1 to 5 photos or short videos <= 30s)
  const [mediaList, setMediaList] = useState<string[]>([]);
  const [showAddMediaModal, setShowAddMediaModal] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  // Custom Product Creation Success Modal State
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [lastCreatedProduct, setLastCreatedProduct] = useState<Partial<Product> | null>(null);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });

      if (data && data.length > 0) {
        const formatted: Category[] = data.map((c: any) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          iconName: c.icon_name || 'cake',
        }));
        setCategoriesList(formatted);
        setSelectedCategoryId(formatted[0].id);
      }
    } catch (err) {
      console.log('Error fetching categories in SellerAddProductScreen:', err);
    }
  };

  // Helper to upload media file (blob) to Supabase Storage `products` bucket
  const uploadMediaToSupabaseStorage = async (fileUri: string, fileType: 'image' | 'video' = 'image') => {
    try {
      setIsUploadingMedia(true);
      const response = await fetch(fileUri);
      const blob = await response.blob();

      const fileExt = fileUri.split('.').pop() || (fileType === 'video' ? 'mp4' : 'jpg');
      const fileName = `product_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `catalog/${fileName}`;

      const { data, error } = await supabase.storage
        .from('products')
        .upload(filePath, blob, {
          contentType: fileType === 'video' ? 'video/mp4' : 'image/jpeg',
          upsert: true,
        });

      if (error || !data) {
        console.log('Supabase storage upload info:', error?.message);
        setMediaList((prev) => [...prev, fileUri]);
      } else {
        const { data: publicUrlData } = supabase.storage
          .from('products')
          .getPublicUrl(filePath);

        const publicUrl = publicUrlData?.publicUrl || fileUri;
        setMediaList((prev) => [...prev, publicUrl]);
      }
    } catch (err) {
      console.log('Media upload error:', err);
      setMediaList((prev) => [...prev, fileUri]);
    } finally {
      setIsUploadingMedia(false);
      setShowAddMediaModal(false);
    }
  };

  // 1. Pick Photo or Short Video from Phone Gallery
  const handlePickFromGallery = async () => {
    if (!ImagePicker) {
      Alert.alert('Módulo de Galería', 'El módulo de galería no está listo.');
      return;
    }

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permiso de Galería Requerido',
          'Necesitamos acceso a tu galería para poder seleccionar fotos y videos de tus pasteles.'
        );
        return;
      }

      const mediaTypesConfig = ImagePicker.MediaType ? ImagePicker.MediaType.All : ['images', 'videos'];

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: mediaTypesConfig,
        quality: 0.8,
        videoMaxDuration: 30, // 30 seconds max
        allowsEditing: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const isVideo = asset.type === 'video';
        await uploadMediaToSupabaseStorage(asset.uri, isVideo ? 'video' : 'image');
      }
    } catch (err) {
      console.log('Gallery picker error:', err);
    }
  };

  // 2. Capture Photo or Record Short Video with Camera
  const handleCaptureWithCamera = async () => {
    if (!ImagePicker) {
      Alert.alert('Módulo de Cámara', 'El módulo de cámara no está listo.');
      return;
    }

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permiso de Cámara Requerido',
          'Necesitamos acceso a la cámara para tomar fotos o videos de tus pasteles directamente.'
        );
        return;
      }

      const mediaTypesConfig = ImagePicker.MediaType ? ImagePicker.MediaType.All : ['images', 'videos'];

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: mediaTypesConfig,
        quality: 0.8,
        videoMaxDuration: 30,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const isVideo = asset.type === 'video';
        await uploadMediaToSupabaseStorage(asset.uri, isVideo ? 'video' : 'image');
      }
    } catch (err) {
      console.log('Camera picker error:', err);
    }
  };

  const handleRemoveMediaItem = (indexToRemove: number) => {
    setMediaList((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleCreateProduct = async () => {
    // Validations
    if (!productName.trim()) {
      Alert.alert('Campo Requerido', 'El nombre del producto es obligatorio.');
      return;
    }

    if (!selectedCategoryId) {
      Alert.alert('Campo Requerido', 'Por favor selecciona la categoría de tu producto.');
      return;
    }

    if (!productPrice.trim() || isNaN(parseFloat(productPrice))) {
      Alert.alert('Precio Inválido', 'Por favor ingresa un precio base válido.');
      return;
    }

    if (!productDesc.trim()) {
      Alert.alert('Campo Requerido', 'La descripción del producto es obligatoria.');
      return;
    }

    if (mediaList.length === 0) {
      Alert.alert('Fotos/Videos Requeridos', 'Debes subir al menos 1 foto o video de tu producto (Mínimo 1, Máximo 5).');
      return;
    }

    setLoading(true);
    try {
      const priceNum = parseFloat(productPrice);

      const { data: { user } } = await supabase.auth.getUser();
      let sellerId: string | null = null;

      if (user) {
        let { data: seller } = await supabase
          .from('sellers')
          .select('id')
          .eq('profile_id', user.id)
          .maybeSingle();

        if (!seller) {
          const { data: prof } = await supabase.from('profiles').select('first_name, last_name, phone').eq('id', user.id).maybeSingle();

          const { data: newSeller } = await supabase
            .from('sellers')
            .insert([{ profile_id: user.id, role: 'Chef Repostero / Repostera' }])
            .select('id')
            .maybeSingle();

          if (newSeller) sellerId = newSeller.id;
        } else {
          sellerId = seller.id;
        }
      }

      const selectedCategoryObj = categoriesList.find((c) => c.id === selectedCategoryId);

      const created: Partial<Product> = {
        name: productName,
        description: productDesc,
        priceBase: priceNum,
        categoryId: selectedCategoryId,
        categoryName: selectedCategoryObj?.name || 'Pastel',
        imageUrl: mediaList[0],
        galleryUrls: mediaList,
        rating: 5.0,
        reviewsCount: 1,
        sellerId: sellerId || undefined,
      };

      // Insert into Supabase `products` table (Omitting id field so Supabase auto-generates UUID)
      const { error } = await supabase.from('products').insert([
        {
          seller_id: sellerId,
          category_id: selectedCategoryId,
          name: productName,
          description: productDesc,
          price_base: priceNum,
          image_url: mediaList[0],
          gallery_urls: mediaList,
        },
      ]);

      if (error) {
        console.log('Error creating product in Supabase:', error.message);
        Alert.alert('Error en Base de Datos', 'Ocurrió un problema al publicar tu producto.');
        return;
      }

      // Display custom brand-styled celebration success modal instead of system alert
      setLastCreatedProduct(created);
      setShowSuccessModal(true);

      // Reset Form State
      setProductName('');
      setProductPrice('');
      setProductDesc('');
      setMediaList([]);
    } catch (err) {
      console.log('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedCategory = categoriesList.find((c) => c.id === selectedCategoryId);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 34) }]}>
        <Text style={styles.headerTitle}>Publicar Producto 🎂</Text>
        <Text style={styles.headerSubtitle}>Añade nuevos pasteles y postres a tu catálogo</Text>
      </View>

      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid={true}
        extraScrollHeight={70}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.cardForm}>
          {/* Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nombre del Producto *</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="fast-food-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ej. Tarta Red Velvet Artesanal"
                placeholderTextColor={COLORS.textLight}
                value={productName}
                onChangeText={setProductName}
              />
            </View>
          </View>

          {/* Category Dropdown Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Categoría del Producto *</Text>
            <TouchableOpacity
              style={styles.dropdownSelector}
              onPress={() => setIsCategoryPickerOpen(!isCategoryPickerOpen)}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <Ionicons name="grid-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
                <Text style={styles.dropdownSelectedText}>
                  {selectedCategory ? selectedCategory.name : 'Cargando categorías...'}
                </Text>
              </View>
              <Ionicons
                name={isCategoryPickerOpen ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={COLORS.textMedium}
              />
            </TouchableOpacity>

            {isCategoryPickerOpen && (
              <View style={styles.dropdownMenu}>
                {categoriesList.map((cat) => {
                  const isSelected = cat.id === selectedCategoryId;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.dropdownItem, isSelected && styles.selectedDropdownItem]}
                      onPress={() => {
                        setSelectedCategoryId(cat.id);
                        setIsCategoryPickerOpen(false);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                        size={18}
                        color={isSelected ? COLORS.primary : COLORS.textMedium}
                      />
                      <Text style={[styles.dropdownItemText, isSelected && styles.selectedDropdownItemText]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Base Price */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Precio Base (S/.) *</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="cash-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ej. 28.50"
                placeholderTextColor={COLORS.textLight}
                keyboardType="decimal-pad"
                value={productPrice}
                onChangeText={setProductPrice}
              />
            </View>
          </View>

          {/* Description (Mandatory) */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Descripción del Producto * (Obligatoria)</Text>
            <View style={[styles.inputWrapper, { height: 95, alignItems: 'flex-start', paddingTop: 10 }]}>
              <Ionicons name="document-text-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { height: 75 }]}
                placeholder="Detalla los ingredientes, sabor, alérgenos y preparación de tu postre..."
                placeholderTextColor={COLORS.textLight}
                multiline
                value={productDesc}
                onChangeText={setProductDesc}
              />
            </View>
          </View>

          {/* Media Section: Photos & Short Videos (1 to 5 items) */}
          <View style={styles.inputGroup}>
            <View style={styles.mediaHeaderRow}>
              <Text style={styles.inputLabel}>Fotos o Videos Cortos (Mínimo 1, Máximo 5) *</Text>
              <Text style={styles.mediaCounter}>{mediaList.length}/5</Text>
            </View>

            {/* Media Items Grid */}
            <View style={styles.mediaGrid}>
              {mediaList.map((mediaUri, idx) => {
                const isVideo = mediaUri.toLowerCase().includes('.mp4') || mediaUri.toLowerCase().includes('video');
                return (
                  <View key={idx} style={styles.mediaSlot}>
                    {isVideo ? (
                      <View style={styles.videoThumbnail}>
                        <Ionicons name="videocam" size={24} color={COLORS.white} />
                        <Text style={styles.videoBadgeText}>Video 30s</Text>
                      </View>
                    ) : (
                      <Image source={{ uri: mediaUri }} style={styles.mediaImage} resizeMode="cover" />
                    )}

                    <TouchableOpacity
                      style={styles.removeMediaBtn}
                      onPress={() => handleRemoveMediaItem(idx)}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="close" size={14} color={COLORS.white} />
                    </TouchableOpacity>

                    {idx === 0 && (
                      <View style={styles.principalBadge}>
                        <Text style={styles.principalBadgeText}>Principal</Text>
                      </View>
                    )}
                  </View>
                );
              })}

              {/* Add Media Slot Button */}
              {mediaList.length < 5 && (
                <TouchableOpacity
                  style={styles.addMediaSlotBtn}
                  onPress={() => setShowAddMediaModal(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera" size={26} color={COLORS.primary} />
                  <Text style={styles.addMediaSlotText}>+ Abrir Galería / Cámara</Text>
                  <Text style={styles.maxSubtext}>Fotos y Videos (30s)</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleCreateProduct}
            disabled={loading || isUploadingMedia}
            activeOpacity={0.85}
          >
            {loading || isUploadingMedia ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={20} color={COLORS.white} />
                <Text style={styles.submitBtnText}>Publicar en Catálogo 🚀</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={{ height: 120 }} />
      </KeyboardAwareScrollView>

      {/* Add Media Picker Modal Options */}
      <Modal visible={showAddMediaModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Subir Fotos o Videos Cortos 📷📹</Text>
              <TouchableOpacity onPress={() => setShowAddMediaModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textMedium} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtext}>
              Selecciona fotos o videos cortos de hasta 30 segundos desde tu celular para tu producto:
            </Text>

            {isUploadingMedia ? (
              <View style={styles.uploadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.uploadingText}>Subiendo archivo a Supabase Storage...</Text>
              </View>
            ) : (
              <View style={styles.pickerOptionsContainer}>
                {/* 1. Open Gallery */}
                <TouchableOpacity
                  style={styles.pickerOptionBtn}
                  onPress={handlePickFromGallery}
                  activeOpacity={0.8}
                >
                  <View style={styles.optionIconCircle}>
                    <Ionicons name="images" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.optionTextContent}>
                    <Text style={styles.optionTitle}>Abrir Galería de mi Celular</Text>
                    <Text style={styles.optionSubtitle}>Escoge fotos o videos cortos guardados</Text>
                  </View>
                </TouchableOpacity>

                {/* 2. Take Camera Photo/Video */}
                <TouchableOpacity
                  style={styles.pickerOptionBtn}
                  onPress={handleCaptureWithCamera}
                  activeOpacity={0.8}
                >
                  <View style={styles.optionIconCircle}>
                    <Ionicons name="camera" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.optionTextContent}>
                    <Text style={styles.optionTitle}>Tomar Foto / Grabar Video (30s)</Text>
                    <Text style={styles.optionSubtitle}>Usa la cámara de tu teléfono ahora mismo</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Brand-Styled Custom Product Creation Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.successModalCard}>
            <View style={styles.successBadgeCircle}>
              <MaterialCommunityIcons name="party-popper" size={42} color={COLORS.primary} />
            </View>

            <Text style={styles.successTitle}>¡Producto Publicado! 🎉</Text>
            <Text style={styles.successSubtitle}>
              Tu nuevo pastel se ha guardado en la base de datos y ya está visible en el catálogo de clientes.
            </Text>

            {lastCreatedProduct && (
              <View style={styles.successPreviewCard}>
                {lastCreatedProduct.imageUrl ? (
                  <Image
                    source={{ uri: lastCreatedProduct.imageUrl }}
                    style={styles.successPreviewImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={[styles.successPreviewImage, styles.previewFallback]}>
                    <MaterialCommunityIcons name="cake" size={28} color={COLORS.primary} />
                  </View>
                )}
                <View style={styles.successPreviewContent}>
                  <Text style={styles.successPreviewName}>{lastCreatedProduct.name}</Text>
                  <Text style={styles.successPreviewCategory}>{lastCreatedProduct.categoryName || 'Pastel'}</Text>
                  <Text style={styles.successPreviewPrice}>S/. {lastCreatedProduct.priceBase?.toFixed(2)}</Text>
                </View>
              </View>
            )}

            <View style={styles.successBtnRow}>
              <TouchableOpacity
                style={styles.addAnotherBtn}
                onPress={() => setShowSuccessModal(false)}
                activeOpacity={0.8}
              >
                <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
                <Text style={styles.addAnotherBtnText}>Publicar Otro</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.viewProductsBtn}
                onPress={() => {
                  setShowSuccessModal(false);
                  if (lastCreatedProduct) onSuccess(lastCreatedProduct);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="grid-outline" size={18} color={COLORS.white} />
                <Text style={styles.viewProductsBtnText}>Ver Mis Productos</Text>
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
  cardForm: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMedium,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textDark,
    fontWeight: '600',
  },
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownSelectedText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  dropdownMenu: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#E8DED2',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5ECE5',
    gap: 10,
  },
  selectedDropdownItem: {
    backgroundColor: '#FFF4EE',
  },
  dropdownItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  selectedDropdownItemText: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  mediaHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mediaCounter: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  mediaSlot: {
    width: 80,
    height: 80,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F5F5F5',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  removeMediaBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  principalBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    paddingVertical: 2,
    alignItems: 'center',
  },
  principalBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
  },
  addMediaSlotBtn: {
    width: 80,
    height: 80,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  addMediaSlotText: {
    fontSize: 8,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
    marginTop: 2,
  },
  maxSubtext: {
    fontSize: 7,
    color: COLORS.textMedium,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: 26,
    gap: 8,
    marginTop: 10,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  submitBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  modalSubtext: {
    fontSize: 12,
    color: COLORS.textMedium,
    marginBottom: 16,
  },
  pickerOptionsContainer: {
    gap: 12,
  },
  pickerOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  optionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionTextContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  optionSubtitle: {
    fontSize: 11,
    color: COLORS.textMedium,
    marginTop: 2,
  },
  uploadingContainer: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 12,
  },
  uploadingText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  successModalCard: {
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
  successBadgeCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textDark,
    marginBottom: 6,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 13,
    color: COLORS.textMedium,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  successPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 16,
    padding: 12,
    width: '100%',
    marginBottom: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  successPreviewImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  previewFallback: {
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successPreviewContent: {
    flex: 1,
  },
  successPreviewName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  successPreviewCategory: {
    fontSize: 11,
    color: COLORS.textMedium,
    fontWeight: '600',
    marginTop: 2,
  },
  successPreviewPrice: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  successBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  addAnotherBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF4EE',
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  addAnotherBtnText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  viewProductsBtn: {
    flex: 1.2,
    flexDirection: 'row',
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    elevation: 2,
  },
  viewProductsBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
