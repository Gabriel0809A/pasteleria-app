import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { Category } from '../../types';

interface CategoryListProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
}

export const CategoryList: React.FC<CategoryListProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
}) => {
  const getCategoryIcon = (slug: string) => {
    switch (slug) {
      case 'cup-cake':
        return 'cupcake';
      case 'cookies':
        return 'cookie';
      case 'donuts':
        return 'album';
      case 'breads':
        return 'bread-slice';
      case 'cakes':
        return 'cake';
      default:
        return 'food-croissant';
    }
  };

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Categorías</Text>
        <TouchableOpacity activeOpacity={0.7} onPress={() => onSelectCategory(null)}>
          <Text style={styles.seeAllText}>Ver Todo</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              style={styles.categoryItem}
              onPress={() => onSelectCategory(isSelected ? null : cat.id)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.iconCircle,
                  isSelected && styles.selectedIconCircle,
                ]}
              >
                <MaterialCommunityIcons
                  name={getCategoryIcon(cat.slug) as any}
                  size={28}
                  color={isSelected ? COLORS.white : COLORS.primary}
                />
              </View>
              <Text
                style={[
                  styles.categoryLabel,
                  isSelected && styles.selectedCategoryLabel,
                ]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 14,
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
  scrollContent: {
    paddingHorizontal: 16,
    gap: 16,
  },
  categoryItem: {
    alignItems: 'center',
    width: 72,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.cardBeige,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectedIconCircle: {
    backgroundColor: COLORS.primary,
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDark,
    textAlign: 'center',
  },
  selectedCategoryLabel: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});
