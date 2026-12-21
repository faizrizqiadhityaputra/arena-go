import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import {
  CATEGORY_COLORS,
  CATEGORY_EMOJIS,
  FACILITY_CATEGORIES,
  FacilityCategory,
} from '@/types/arena';
import { Theme } from '@/constants/theme';

interface CategoryChipsProps {
  selected: FacilityCategory | 'ALL';
  onSelect: (value: FacilityCategory | 'ALL') => void;
  elevated?: boolean;
}

export function CategoryChips({
  selected,
  onSelect,
  elevated = false,
}: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.container}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => onSelect('ALL')}
        style={[
          styles.chip,
          elevated && Theme.shadow.sm,
          selected === 'ALL' && styles.chipActiveAll,
        ]}>
        <Text
          style={[styles.chipText, selected === 'ALL' && styles.chipTextActive]}>
          Semua
        </Text>
      </TouchableOpacity>
      {FACILITY_CATEGORIES.map((category) => {
        const isActive = selected === category;
        const accent = CATEGORY_COLORS[category];
        return (
          <TouchableOpacity
            key={category}
            activeOpacity={0.8}
            onPress={() => onSelect(category)}
            style={[
              styles.chip,
              elevated && Theme.shadow.sm,
              isActive && { backgroundColor: accent, borderColor: accent },
            ]}>
            <Text style={styles.emoji}>{CATEGORY_EMOJIS[category]}</Text>
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {category}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  chipActiveAll: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  emoji: {
    fontSize: 13,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  chipTextActive: {
    color: Theme.colors.white,
  },
});
