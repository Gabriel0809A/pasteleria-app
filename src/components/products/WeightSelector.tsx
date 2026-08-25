import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { WeightOption } from '../../types';

interface WeightSelectorProps {
  options?: WeightOption[];
  selectedWeight: string;
  onSelectWeight: (unitLabel: string) => void;
}

export const DEFAULT_UNIT_OPTIONS: WeightOption[] = [
  { label: '1 Unidad', multiplier: 1.0 },
  { label: '6 Unidades', multiplier: 6.0 },
  { label: '12 Unidades (Docena)', multiplier: 12.0 },
  { label: '24 Unidades', multiplier: 24.0 },
];

export const WeightSelector: React.FC<WeightSelectorProps> = ({
  options,
  selectedWeight,
  onSelectWeight,
}) => {
  const displayOptions = (options && options.length > 0 && !options[0]?.label?.includes('Kg'))
    ? options
    : DEFAULT_UNIT_OPTIONS;

  // Extract initial numeric string from selectedWeight
  const getNumFromLabel = (lbl: string) => {
    const num = lbl.replace(/[^0-9]/g, '');
    return num || '1';
  };

  const [customValue, setCustomValue] = useState<string>(getNumFromLabel(selectedWeight));

  useEffect(() => {
    setCustomValue(getNumFromLabel(selectedWeight));
  }, [selectedWeight]);

  const handlePillSelect = (label: string) => {
    onSelectWeight(label);
    setCustomValue(getNumFromLabel(label));
  };

  const handleTextChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    setCustomValue(cleaned);
    if (cleaned && parseInt(cleaned, 10) > 0) {
      const num = parseInt(cleaned, 10);
      onSelectWeight(num === 1 ? '1 Unidad' : `${num} Unidades`);
    }
  };

  const handleStep = (step: number) => {
    const currentNum = parseInt(customValue || '1', 10);
    const nextNum = Math.max(1, currentNum + step);
    const nextStr = nextNum.toString();
    setCustomValue(nextStr);
    onSelectWeight(nextNum === 1 ? '1 Unidad' : `${nextNum} Unidades`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Ionicons name="cube-outline" size={18} color={COLORS.primary} />
        <Text style={styles.sectionTitle}>Cantidad de Unidades</Text>
      </View>

      {/* Preset Quick Selection Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {displayOptions.map((option) => {
          const isSelected = selectedWeight === option.label;
          return (
            <TouchableOpacity
              key={option.label}
              style={[styles.pill, isSelected && styles.selectedPill]}
              onPress={() => handlePillSelect(option.label)}
              activeOpacity={0.8}
            >
              <Text style={[styles.pillText, isSelected && styles.selectedPillText]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Custom Exact Quantity Input Field */}
      <View style={styles.customInputCard}>
        <Text style={styles.customInputLabel}>O escribe una cantidad exacta:</Text>

        <View style={styles.counterRow}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => handleStep(-1)}
            activeOpacity={0.7}
          >
            <Ionicons name="remove" size={18} color={COLORS.textDark} />
          </TouchableOpacity>

          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.numericInput}
              keyboardType="number-pad"
              value={customValue}
              placeholder="1"
              placeholderTextColor={COLORS.textLight}
              onChangeText={handleTextChange}
              maxLength={4}
            />
            <Text style={styles.unitSuffixText}>
              {parseInt(customValue || '1', 10) === 1 ? 'unidad' : 'unidades'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => handleStep(1)}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={18} color={COLORS.textDark} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  scrollContent: {
    gap: 10,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.backgroundSecondary,
    borderWidth: 1,
    borderColor: '#E6DDD4',
  },
  selectedPill: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    elevation: 2,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  selectedPillText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  customInputCard: {
    marginTop: 14,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E6DDD4',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  customInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMedium,
    marginBottom: 10,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E6DDD4',
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 14,
    height: 42,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    gap: 6,
  },
  numericInput: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
    textAlign: 'center',
    minWidth: 36,
    padding: 0,
  },
  unitSuffixText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textDark,
  },
});
