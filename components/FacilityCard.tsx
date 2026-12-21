import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArenaFeature,
  CATEGORY_COLORS,
  CATEGORY_EMOJIS,
} from '@/types/arena';
import { Theme } from '@/constants/theme';
import { formatDistance } from '@/utils/geo';

interface FacilityCardProps {
  feature: ArenaFeature;
  distanceKm?: number | null;
  onPress: () => void;
  onShowOnMap: () => void;
  onRoute: () => void;
}

export function FacilityCard({
  feature,
  distanceKm,
  onPress,
  onShowOnMap,
  onRoute,
}: FacilityCardProps) {
  const accent = CATEGORY_COLORS[feature.category] ?? Theme.colors.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[styles.card, Theme.shadow.sm]}
      onPress={onPress}>
      <View style={styles.topRow}>
        {feature.imageUrl ? (
          <Image source={{ uri: feature.imageUrl }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumbPlaceholder, { backgroundColor: `${accent}1A` }]}>
            <Text style={styles.thumbEmoji}>
              {CATEGORY_EMOJIS[feature.category] ?? '📍'}
            </Text>
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: `${accent}18` }]}>
              <Text style={[styles.badgeText, { color: accent }]}>
                {feature.category}
              </Text>
            </View>
            <View
              style={[
                styles.accessBadge,
                {
                  backgroundColor: feature.isPublic
                    ? Theme.colors.successLight
                    : Theme.colors.accentLight,
                },
              ]}>
              <Text
                style={[
                  styles.accessText,
                  {
                    color: feature.isPublic
                      ? Theme.colors.success
                      : '#B45309',
                  },
                ]}>
                {feature.isPublic ? 'Publik' : 'Berbayar'}
              </Text>
            </View>
          </View>

          <Text style={styles.title} numberOfLines={1}>
            {feature.name}
          </Text>
          <Text style={styles.location} numberOfLines={1}>
            {feature.city}, {feature.province}
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.rating}>★ {feature.rating.toFixed(1)}</Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.hours}>{feature.openingHours}</Text>
            {distanceKm != null && (
              <>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.distance}>{formatDistance(distanceKm)}</Text>
              </>
            )}
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.actionBtn}
          onPress={onShowOnMap}>
          <Text style={styles.actionText}>Lihat di Peta</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.actionBtn, styles.routeBtn]}
          onPress={onRoute}>
          <Text style={styles.routeBtnText}>Rute</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  topRow: {
    flexDirection: 'row',
    gap: 12,
  },
  thumb: {
    width: 78,
    height: 78,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceAlt,
  },
  thumbPlaceholder: {
    width: 78,
    height: 78,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbEmoji: {
    fontSize: 30,
  },
  info: {
    flex: 1,
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Theme.radius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  accessBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Theme.radius.full,
  },
  accessText: {
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  location: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  rating: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
  },
  dot: {
    fontSize: 12,
    color: Theme.colors.textMuted,
  },
  hours: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
  },
  distance: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.surfaceAlt,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceAlt,
    alignItems: 'center',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  routeBtn: {
    backgroundColor: Theme.colors.primary,
  },
  routeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.white,
  },
});
