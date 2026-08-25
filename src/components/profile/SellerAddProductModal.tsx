import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { COLORS } from '../../constants/colors';
import { Product, Category } from '../../types';
import { supabase } from '../../lib/supabase';

let ImagePicker: any = null;
try {
  ImagePicker = require('expo-image-picker');
} catch (err) {
  console.log('expo-image-picker module notice:', err);
}

interface SellerAddProductModalProps {
  visible: boolean;
  onClose: () => void;
  onAddProduct?: (newProduct: Partial<Product>) => void;
}

export const SellerAddProductModal: React.FC<SellerAddProductModalProps> = ({
  visible,
  onClose,
  onAddProduct,
}) => {
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productDesc, setProductDesc] = useState('');

  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);

  const [mediaList, setMediaList] = useState<string[]>([]);
  const [showAddMediaModal, setShowAddMediaModal] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [lastCreatedProduct, setLastCreatedProduct] = useState<Partial<Product> | null>(null);

  useEffect(() => {
    if (visible) {
      fetchCategories();
    }
  }, [visible]);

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
        if (!selectedCategoryId) setSelectedCategoryId(formatted[0].id);
      }
    } catch (err) {
      console.log('Error fetching categories in SellerAddProductModal:', err);
    }
  };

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
        setMediaList((prev) => [...prev, fileUri]);
      } else {
        const { data: publicUrlData } = supabase.storage
          .from('products')
          .getPublicUrl(filePath);

        const publicUrl = publicUrlData?.publicUrl || fileUri;
        setMediaList((prev) => [...prev, publicUrl]);
      }
    } catch (err) {
      setMediaList((prev) => [...prev, fileUri]);
    } finally {
      setIsUploadingMedia(false);
      setShowAddMediaModal(false);
    }
  };

  const handlePickFromGallery = async () => {
    if (!ImagePicker) {
      Alert.alert('Módulo Galería', 'Módulo no listo');
      return;
    }

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permiso Requerido', 'Necesitamos acceso a la galería para subir fotos o videos de tus productos.');
        return;
      }

      const mediaTypesConfig = ImagePicker.MediaType ? ImagePicker.MediaType.All : ['images', 'videos'];

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: mediaTypesConfig,
        quality: 0.8,
        videoMaxDuration: 30,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        await uploadMediaToSupabaseStorage(asset.uri, asset.type === 'video' ? 'video' : 'image');
      }
    } catch (err) {
      console.log('Gallery picker error:', err);
    }
  };

  const handleCaptureWithCamera = async () => {
    if (!ImagePicker) {
      Alert.alert('Módulo Cámara', 'Módulo no listo');
      return;
    }

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permiso Requerido', 'Necesitamos acceso a la cámara para tomar fotos o videos.');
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
        await uploadMediaToSupabaseStorage(asset.uri, asset.type === 'video' ? 'video' : 'image');
      }
    } catch (err) {
      console.log('Camera picker error:', err);
    }
  };

  const handleCreate = () => {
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
      Alert.alert('Fotos/Videos Requeridos', 'Debes subir al menos 1 foto o video de tu producto.');
      return;
    }

    const selectedCategoryObj = categoriesList.find((c) => c.id === selectedCategoryId);

    const created: Partial<Product> = {
      name: productName,
      description: productDesc,
      priceBase: parseFloat(productPrice),
      categoryId: selectedCategoryId,
      categoryName: selectedCategoryObj?.name || 'Pastel',
      imageUrl: mediaList[0],
      galleryUrls: mediaList,
      rating: 5.0,
      reviewsCount: 1,
    };

    setLastCreatedProduct(created);
    setShowSuccessModal(true);

    setProductName('');
    setProductPrice('');
    setProductDesc('');
    setMediaList([]);
  };

  const selectedCategory = categoriesList.find((c) => c.id === selectedCategoryId);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Agregar Nuevo Producto 🎂</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={24} color={COLORS.textMedium} />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            enableOnAndroid={true}
            extraScrollHeight={70}
          >
            {/* Name */}
            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabel}>Nombre del Pastel / Postre *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Ej. Tarta Red Velvet Artesanal"
                placeholderTextColor={COLORS.textLight}
                value={productName}
                onChangeText={setProductName}
              />
            </View>

            {/* Category Dropdown */}
            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabel}>Categoría del Producto *</Text>
              <TouchableOpacity
                style={styles.dropdownSelector}
                onPress={() => setIsCategoryPickerOpen(!isCategoryPickerOpen)}
                activeOpacity={0.8}
              >
                <Text style={styles.dropdownSelectedText}>
                  {selectedCategory ? selectedCategory.name : 'Cargando categorías...'}
                </Text>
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

            {/* Price */}
            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabel}>Precio Base (S/.) *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Ej. 28.50"
                placeholderTextColor={COLORS.textLight}
                keyboardType="decimal-pad"
                value={productPrice}
                onChangeText={setProductPrice}
              />
            </View>

            {/* Mandatory Description */}
            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabel}>Descripción del Producto * (Obligatoria)</Text>
              <TextInput
                style={[styles.modalInput, { height: 80 }]}
                placeholder="Detalla los ingredientes y sabor de tu postre..."
                placeholderTextColor={COLORS.textLight}
                multiline
                value={productDesc}
                onChangeText={setProductDesc}
              />
            </View>

            {/* Media (1 to 5) */}
            <View style={styles.modalInputGroup}>
              <View style={styles.mediaHeaderRow}>
                <Text style={styles.inputLabel}>Fotos o Videos Cortos (1 a 5) *</Text>
                <Text style={styles.mediaCounter}>{mediaList.length}/5</Text>
              </View>

              <View style={styles.mediaGrid}>
                {mediaList.map((mediaUri, idx) => (
                  <View key={idx} style={styles.mediaSlot}>
                    <Image source={{ uri: mediaUri }} style={styles.mediaImage} resizeMode="cover" />
                    <TouchableOpacity
                      style={styles.removeMediaBtn}
                      onPress={() => setMediaList((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Ionicons name="close" size={12} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}

                {mediaList.length < 5 && (
                  <TouchableOpacity
                    style={styles.addMediaSlotBtn}
                    onPress={() => setShowAddMediaModal(true)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="camera-outline" size={22} color={COLORS.primary} />
                    <Text style={styles.addMediaSlotText}>+ Abrir Galería</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={styles.submitProductBtn}
              onPress={handleCreate}
              disabled={isUploadingMedia}
              activeOpacity={0.85}
            >
              {isUploadingMedia ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.submitProductBtnText}>Publicar en el Catálogo 🚀</Text>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>
      </View>

      {/* Media Input Picker Options Modal */}
      <Modal visible={showAddMediaModal} transparent animationType="fade">
        <View style={styles.nestedModalOverlay}>
          <View style={styles.nestedModalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Subir Fotos o Videos Cortos 📷📹</Text>
              <TouchableOpacity onPress={() => setShowAddMediaModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textMedium} />
              </TouchableOpacity>
            </View>

            {isUploadingMedia ? (
              <View style={styles.uploadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.uploadingText}>Subiendo a Supabase Storage...</Text>
              </View>
            ) : (
              <View style={styles.pickerOptionsContainer}>
                <TouchableOpacity style={styles.pickerOptionBtn} onPress={handlePickFromGallery}>
                  <Ionicons name="images" size={22} color={COLORS.primary} />
                  <Text style={styles.optionTitle}>Abrir Galería del Celular</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.pickerOptionBtn} onPress={handleCaptureWithCamera}>
                  <Ionicons name="camera" size={22} color={COLORS.primary} />
                  <Text style={styles.optionTitle}>Tomar Foto / Video (30s)</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Custom Celebration Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.successModalCard}>
            <View style={styles.successBadgeCircle}>
              <MaterialCommunityIcons name="party-popper" size={40} color={COLORS.primary} />
            </View>

            <Text style={styles.successTitle}>¡Producto Publicado! 🎉</Text>
            <Text style={styles.successSubtitle}>
              Tu pastel se ha guardado correctamente y ya forma parte de tu catálogo activo.
            </Text>

            {lastCreatedProduct && (
              <View style={styles.successPreviewCard}>
                {lastCreatedProduct.imageUrl ? (
                  <Image source={{ uri: lastCreatedProduct.imageUrl }} style={styles.successPreviewImage} />
                ) : (
                  <View style={[styles.successPreviewImage, styles.previewFallback]}>
                    <MaterialCommunityIcons name="cake" size={24} color={COLORS.primary} />
                  </View>
                )}
                <View style={styles.successPreviewContent}>
                  <Text style={styles.successPreviewName}>{lastCreatedProduct.name}</Text>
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
                <Text style={styles.addAnotherBtnText}>Agregar Otro</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.viewProductsBtn}
                onPress={() => {
                  setShowSuccessModal(false);
                  onClose();
                  if (onAddProduct && lastCreatedProduct) onAddProduct(lastCreatedProduct);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.viewProductsBtnText}>Ver Catálogo</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  modalInputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMedium,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textDark,
    borderWidth: 1,
    borderColor: '#E8DED2',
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
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F5F5F5',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  removeMediaBtn: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMediaSlotBtn: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addMediaSlotText: {
    fontSize: 8,
    fontWeight: '800',
    color: COLORS.primary,
  },
  submitProductBtn: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  submitProductBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  nestedModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  nestedModalCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickerOptionsContainer: {
    gap: 10,
  },
  pickerOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  uploadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 10,
  },
  uploadingText: {
    fontSize: 12,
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
  },
  successBadgeCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.textDark,
    marginBottom: 6,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 12,
    color: COLORS.textMedium,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  successPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    padding: 10,
    width: '100%',
    marginBottom: 16,
    gap: 10,
  },
  successPreviewImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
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
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  successPreviewPrice: {
    fontSize: 14,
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
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addAnotherBtnText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  viewProductsBtn: {
    flex: 1.2,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewProductsBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
