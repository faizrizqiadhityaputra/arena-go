import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useArena } from '@/contexts/ArenaContext';
import { Theme } from '@/constants/theme';
import { deleteFeature, updateFeature } from '@/lib/features';
import { CATEGORY_COLORS, CATEGORY_EMOJIS } from '@/types/arena';
import { calculateDistanceKm, formatDistance } from '@/utils/geo';

export default function FacilityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    features,
    userLocation,
    setFocusedFeatureId,
    setRouteTargetId,
  } = useArena();

  const feature = useMemo(
    () => features.find((f) => f.id === id) ?? null,
    [features, id]
  );

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(feature?.name ?? '');
  const [openingHours, setOpeningHours] = useState(
    feature?.openingHours ?? '06:00 - 22:00'
  );
  const [description, setDescription] = useState(feature?.description ?? '');
  const [saving, setSaving] = useState(false);

  const distanceKm = useMemo(() => {
    if (!feature || !userLocation) return null;
    return calculateDistanceKm(
      userLocation.latitude,
      userLocation.longitude,
      feature.latitude,
      feature.longitude
    );
  }, [feature, userLocation]);

  if (!feature) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundEmoji}>📍</Text>
        <Text style={styles.notFoundTitle}>Fasilitas tidak ditemukan</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const accent = CATEGORY_COLORS[feature.category] ?? Theme.colors.primary;

  const handleStartEdit = () => {
    setName(feature.name);
    setOpeningHours(feature.openingHours);
    setDescription(feature.description);
    setEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!name.trim()) {
      Alert.alert('Validasi', 'Nama fasilitas tidak boleh kosong.');
      return;
    }
    setSaving(true);
    try {
      await updateFeature(feature.id, {
        name,
        openingHours,
        description,
      });
      setEditing(false);
      Alert.alert('Berhasil', 'Data fasilitas berhasil diperbarui.');
    } catch (err: any) {
      Alert.alert('Gagal Memperbarui', err?.message ?? 'Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Hapus Fasilitas',
      `Yakin ingin menghapus "${feature.name}" dari Firestore?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteFeature(feature.id);
              router.back();
            } catch (err: any) {
              Alert.alert('Gagal Menghapus', err?.message ?? 'Terjadi kesalahan.');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {feature.imageUrl ? (
        <Image source={{ uri: feature.imageUrl }} style={styles.heroImage} />
      ) : (
        <View style={[styles.heroPlaceholder, { backgroundColor: `${accent}1F` }]}>
          <Text style={styles.heroEmoji}>
            {CATEGORY_EMOJIS[feature.category] ?? '🏟️'}
          </Text>
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: `${accent}1F` }]}>
            <Text style={[styles.badgeText, { color: accent }]}>
              {feature.category}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: feature.isPublic
                  ? Theme.colors.successLight
                  : Theme.colors.accentLight,
              },
            ]}>
            <Text
              style={[
                styles.badgeText,
                {
                  color: feature.isPublic ? Theme.colors.success : '#B45309',
                },
              ]}>
              {feature.isPublic ? 'Publik / Gratis' : 'Berbayar'}
            </Text>
          </View>
          <Text style={styles.rating}>★ {feature.rating.toFixed(1)}</Text>
        </View>

        {editing ? (
          <View style={styles.editBox}>
            <Text style={styles.fieldLabel}>Nama Fasilitas</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
            <Text style={styles.fieldLabel}>Jam Operasional</Text>
            <TextInput
              value={openingHours}
              onChangeText={setOpeningHours}
              style={styles.input}
            />
            <Text style={styles.fieldLabel}>Deskripsi</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={[styles.input, { minHeight: 90 }]}
            />
            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.cancelEditBtn}
                onPress={() => setEditing(false)}>
                <Text style={styles.cancelEditText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={saving}
                style={styles.saveEditBtn}
                onPress={handleSaveEdit}>
                {saving ? (
                  <ActivityIndicator size="small" color={Theme.colors.white} />
                ) : (
                  <Text style={styles.saveEditText}>Simpan Perubahan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <Text style={styles.title}>{feature.name}</Text>
            <Text style={styles.location}>
              {feature.address ? `${feature.address}, ` : ''}
              {feature.city}, {feature.province}
            </Text>

            <View style={styles.actionRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.mapBtn}
                onPress={() => {
                  setFocusedFeatureId(feature.id);
                  router.push('/(tabs)/map');
                }}>
                <Text style={styles.mapBtnText}>Lihat di Peta</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.routeBtn}
                onPress={() => {
                  setRouteTargetId(feature.id);
                  router.push('/(tabs)/map');
                }}>
                <Text style={styles.routeBtnText}>🧭 Rute ke Sini</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.metaCard}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Jam Operasional</Text>
                <Text style={styles.metaValue}>{feature.openingHours}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Jarak dari Anda</Text>
                <Text style={styles.metaValue}>
                  {distanceKm != null ? formatDistance(distanceKm) : 'GPS belum aktif'}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Koordinat</Text>
                <Text style={styles.metaValue}>
                  {feature.latitude.toFixed(5)}, {feature.longitude.toFixed(5)}
                </Text>
              </View>
              {feature.createdByName && (
                <View style={styles.metaItem}>
                  <Text style={styles.metaLabel}>Kontributor</Text>
                  <Text style={styles.metaValue}>{feature.createdByName}</Text>
                </View>
              )}
            </View>

            <Text style={styles.sectionTitle}>Deskripsi</Text>
            <Text style={styles.description}>
              {feature.description ||
                'Belum ada deskripsi tambahan untuk fasilitas olahraga ini.'}
            </Text>

            <View style={styles.manageRow}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={handleStartEdit}>
                <Text style={styles.editBtnText}>Edit Fasilitas</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={handleDelete}>
                <Text style={styles.deleteBtnText}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  heroImage: {
    width: '100%',
    height: 230,
    backgroundColor: Theme.colors.surfaceAlt,
  },
  heroPlaceholder: {
    width: '100%',
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEmoji: {
    fontSize: 64,
  },
  body: {
    padding: 18,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rating: {
    fontSize: 13,
    fontWeight: '800',
    color: '#D97706',
    marginLeft: 'auto',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  location: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  mapBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
  },
  mapBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  routeBtn: {
    flex: 1.3,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
  },
  routeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.white,
  },
  metaCard: {
    marginTop: 18,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 14,
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  metaLabel: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.text,
    textAlign: 'right',
    flexShrink: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Theme.colors.text,
    marginTop: 20,
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    lineHeight: 21,
  },
  manageRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
  },
  editBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceAlt,
    alignItems: 'center',
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  deleteBtn: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.dangerLight,
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.danger,
  },
  editBox: {
    marginTop: 6,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Theme.colors.text,
  },
  editActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  cancelEditBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceAlt,
    alignItems: 'center',
  },
  cancelEditText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  saveEditBtn: {
    flex: 1.4,
    paddingVertical: 11,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
  },
  saveEditText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.white,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.background,
    padding: 24,
  },
  notFoundEmoji: {
    fontSize: 42,
    marginBottom: 10,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  backBtn: {
    marginTop: 16,
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: Theme.radius.md,
  },
  backBtnText: {
    color: Theme.colors.white,
    fontWeight: '700',
  },
});
