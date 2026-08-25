import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

interface AddressManagerProps {
  activeAddress: string;
  savedAddresses?: string[];
  onSelectAddress: (address: string, updatedList: string[]) => void;
}

export const AddressManager: React.FC<AddressManagerProps> = ({
  activeAddress,
  savedAddresses,
  onSelectAddress,
}) => {
  const [addressList, setAddressList] = useState<string[]>(() => {
    if (savedAddresses && savedAddresses.length > 0) {
      return savedAddresses;
    }
    if (activeAddress && activeAddress.trim() !== '') {
      return [activeAddress];
    }
    return ['Av. La Marina 1234, Lima'];
  });

  const [newAddressInput, setNewAddressInput] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (savedAddresses && savedAddresses.length > 0) {
      setAddressList(savedAddresses);
    } else if (activeAddress && activeAddress.trim() !== '') {
      setAddressList([activeAddress]);
    }
  }, [savedAddresses, activeAddress]);

  const handleAddAddress = () => {
    const trimmed = newAddressInput.trim();
    if (!trimmed) return;

    if (addressList.includes(trimmed)) {
      Alert.alert('Dirección ya existe', 'Esta dirección ya está en tu lista.');
      return;
    }

    const updatedList = [trimmed, ...addressList];
    setAddressList(updatedList);
    onSelectAddress(trimmed, updatedList);
    setNewAddressInput('');
    setIsAdding(false);
  };

  const handleRemoveAddress = (addressToRemove: string) => {
    if (addressList.length <= 1) {
      Alert.alert('Atención', 'Debes conservar al menos una dirección de entrega.');
      return;
    }

    const updatedList = addressList.filter((addr) => addr !== addressToRemove);
    setAddressList(updatedList);

    // If active address was removed, select the first remaining one
    const newActive = activeAddress === addressToRemove ? updatedList[0] : activeAddress;
    onSelectAddress(newActive, updatedList);
  };

  const handleSelect = (selected: string) => {
    onSelectAddress(selected, addressList);
  };

  return (
    <View style={styles.cardContainer}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.iconCircle}>
            <Ionicons name="location" size={20} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.cardTitle}>Direcciones de Entrega</Text>
            <Text style={styles.cardSubtitle}>Escoge a dónde enviaremos tus pedidos</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addIconButton}
          onPress={() => setIsAdding(!isAdding)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={isAdding ? 'close' : 'add'}
            size={22}
            color={COLORS.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Add New Address Inline Form */}
      {isAdding && (
        <View style={styles.addFormContainer}>
          <TextInput
            style={styles.addInput}
            placeholder="Ej. Calle Los Pinos 123, Surco"
            placeholderTextColor={COLORS.textLight}
            value={newAddressInput}
            onChangeText={setNewAddressInput}
          />
          <TouchableOpacity
            style={styles.saveAddButton}
            onPress={handleAddAddress}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark" size={18} color={COLORS.white} />
            <Text style={styles.saveAddText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Address List */}
      <View style={styles.addressList}>
        {addressList.map((item, index) => {
          const isSelected = item === activeAddress;
          return (
            <TouchableOpacity
              key={index}
              style={[styles.addressItem, isSelected && styles.selectedAddressItem]}
              onPress={() => handleSelect(item)}
              activeOpacity={0.85}
            >
              <View style={styles.radioCircle}>
                {isSelected && <View style={styles.radioDot} />}
              </View>

              <View style={styles.addressTextContent}>
                <Text style={[styles.addressText, isSelected && styles.selectedAddressText]}>
                  {item}
                </Text>
                {isSelected && (
                  <View style={styles.activeTag}>
                    <Text style={styles.activeTagText}>Principal / Entrega Actual</Text>
                  </View>
                )}
              </View>

              {!isSelected && (
                <TouchableOpacity
                  style={styles.deleteIconButton}
                  onPress={() => handleRemoveAddress(item)}
                >
                  <Feather name="trash-2" size={16} color={COLORS.textLight} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  cardSubtitle: {
    fontSize: 12,
    color: COLORS.textMedium,
  },
  addIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addFormContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  addInput: {
    flex: 1,
    height: 44,
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 13,
    color: COLORS.textDark,
    borderWidth: 1,
    borderColor: '#E8DED2',
  },
  saveAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    gap: 4,
  },
  saveAddText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  addressList: {
    gap: 10,
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  selectedAddressItem: {
    backgroundColor: '#FFF4EE',
    borderColor: COLORS.primary,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  addressTextContent: {
    flex: 1,
  },
  addressText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  selectedAddressText: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  activeTag: {
    marginTop: 2,
  },
  activeTagText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '700',
  },
  deleteIconButton: {
    padding: 6,
  },
});
