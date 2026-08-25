import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../constants/colors';
import { NavigationTab, UserRole } from '../../types';

interface BottomTabNavProps {
  currentTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
  wishlistCount?: number;
  role?: UserRole;
}

export const BottomTabNav: React.FC<BottomTabNavProps> = ({
  currentTab,
  onTabChange,
  wishlistCount = 0,
  role = 'cliente',
}) => {
  const clientTabs: { name: NavigationTab; icon: keyof typeof Ionicons.glyphMap }[] = [
    { name: 'Inicio', icon: 'home-sharp' },
    { name: 'Explorar', icon: 'compass-sharp' },
    { name: 'Favoritos', icon: 'heart-sharp' },
    { name: 'Pedidos', icon: 'receipt-sharp' },
    { name: 'Perfil', icon: 'person-sharp' },
  ];

  const sellerTabs: { name: NavigationTab; icon: keyof typeof Ionicons.glyphMap }[] = [
    { name: 'Mis Productos', icon: 'grid-sharp' },
    { name: 'Nuevo Producto', icon: 'add-circle-sharp' },
    { name: 'Pedidos', icon: 'receipt-sharp' },
    { name: 'Perfil', icon: 'person-sharp' },
  ];

  const tabs = role === 'vendedor' ? sellerTabs : clientTabs;
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { bottom: Math.max(insets.bottom + 14, 22) }]}>
      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const isActive = currentTab === tab.name;
          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tabItem}
              onPress={() => onTabChange(tab.name)}
              activeOpacity={0.8}
            >
              <View style={[styles.iconContainer, isActive && styles.activeIconContainer]}>
                <Ionicons
                  name={tab.icon}
                  size={20}
                  color={isActive ? COLORS.primary : '#A09890'}
                />
              </View>
              <Text style={[styles.tabLabel, isActive && styles.activeTabLabel]}>
                {tab.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 32,
    paddingVertical: 10,
    paddingHorizontal: 12,
    width: '100%',
    justifyContent: 'space-around',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.03)',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  activeIconContainer: {
    backgroundColor: '#FFF4EE',
    borderRadius: 20,
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A09890',
    marginTop: 2,
  },
  activeTabLabel: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});
