import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { CategoryChips } from '@/components/CategoryChips';
import { FacilityCard } from '@/components/FacilityCard';
import { useArena } from '@/contexts/ArenaContext';
import { useAuth } from '@/contexts/AuthContext';
import { Theme } from '@/constants/theme';
import {
  deleteFeature,
  seedIndonesiaFeatures,
  updateFeature,
} from '@/lib/features';
import {
  ArenaFeature,
  CATEGORY_COLORS,
  FACILITY_CATEGORIES,
  FacilityCategory,
} from '@/types/arena';
import { calculateDistanceKm } from '@/utils/geo';

const KONDISI_OPTIONS = ['Sangat Baik', 'Baik', 'Cukup', 'Perlu Perbaikan'];

export default function MyDataScreen() {
  const {
    features,
    loading,
    error,
    userLocation,
    setFocusedFeatureId,
    setRouteTargetId,
  } = useArena();
  const { user, signOut } = useAuth();

  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [selectedCategory, setSelectedCategory] = useState<
    FacilityCategory | 'ALL'
  >('ALL');
  const [search, setSearch] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Edit Modal state
  const [editingItem, setEditingItem] = useState<ArenaFeature | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editKota, setEditKota] = useState('');
  const [editKategori, setEditKategori] =
    useState<FacilityCategory>('Stadion');
  const [editJam, setEditJam] = useState('');
  const [editTarif, setEditTarif] = useState('');
  const [editKondisi, setEditKondisi] = useState('Baik');
  const [editDeskripsi, setEditDeskripsi] = useState('');
  const [editFoto, setEditFoto] = useState<string | undefined>(undefined);
  const [savingEdit, setSavingEdit] = useState(false);

  const isOwner = (item: ArenaFeature) => {
    if (!user) return false;
    return item.user_id === user.uid || item.createdBy === user.uid;
  };

  const myCount = useMemo(
    () => features.filter((f) => isOwner(f)).length,
    [features, user]
  );

  const enrichedList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = features
      .filter((item) => {
        if (scope === 'mine' && !isOwner(item)) return false;
        if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
          return false;
        }
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q) ||
          item.province.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      })
      .map((item) => ({
        feature: item,
        distanceKm: userLocation
          ? calculateDistanceKm(
              userLocation.latitude,
              userLocation.longitude,
              item.latitude,
              item.longitude
            )
          : null,
      }));

    if (userLocation) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }
    return list;
  }, [features, scope, user, selectedCategory, search, userLocation]);

  const openEditModal = (item: ArenaFeature) => {
    setEditingItem(item);
    setEditNama(item.name);
    setEditKota(item.city);
    setEditKategori(item.category);
    setEditJam(item.openingHours);
    setEditTarif(item.tarif || (item.isPublic ? 'Gratis / Umum' : 'Berbayar'));
    setEditKondisi(item.kondisi || 'Baik');
    setEditDeskripsi(item.description);
    setEditFoto(item.foto_url || item.imageUrl);
  };

  const handlePickEditPhoto = async (source: 'camera' | 'library') => {
    try {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Izin Ditolak', 'Aktifkan izin kamera atau galeri.');
        return;
      }
      const res =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              allowsEditing: true,
              aspect: [16, 10],
              quality: 0.4,
              base64: true,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [16, 10],
              quality: 0.4,
              base64: true,
            });
      if (!res.canceled && res.assets[0]) {
        const a = res.assets[0];
        setEditFoto(a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri);
      }
    } catch (err: any) {
      Alert.alert('Gagal Mengambil Foto', err?.message ?? 'Terjadi kesalahan.');
    }
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!editNama.trim()) {
      Alert.alert('Validasi', 'Nama fasilitas wajib diisi.');
      return;
    }
    setSavingEdit(true);
    try {
      await updateFeature(editingItem.id, {
        name: editNama,
        city: editKota,
        category: editKategori,
        openingHours: editJam,
        tarif: editTarif,
        kondisi: editKondisi,
        description: editDeskripsi,
        foto_url: editFoto,
        imageUrl: editFoto,
        isPublic: editTarif.toLowerCase().includes('gratis'),
      });
      setEditingItem(null);
      Alert.alert('Berhasil', 'Perubahan fasilitas berhasil disimpan.');
    } catch (err: any) {
      Alert.alert('Gagal Memperbarui', err?.message ?? 'Terjadi kesalahan.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const count = await seedIndonesiaFeatures(
        user?.uid,
        user?.displayName ?? user?.email ?? 'ArenaGo Seeder'
      );
      Alert.alert(
        'Berhasil',
        count > 0
          ? `${count} fasilitas olahraga contoh berhasil ditambahkan.`
          : 'Semua data contoh sudah tersedia di arenago_features.'
      );
    } catch (err: any) {
      Alert.alert('Gagal', err?.message ?? 'Periksa koneksi & aturan Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Keluar dari akun ArenaGo?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/login');
        },
      },
    ]);
  };

  const handleQuickDelete = (id: string, name: string) => {
    Alert.alert('Hapus Data', `Hapus "${name}" dari Firestore?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteFeature(id);
          } catch (err: any) {
            Alert.alert('Gagal Menghapus', err?.message ?? 'Terjadi kesalahan.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* User Profile Header + Logout */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.email || 'A').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Data Saya</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {user?.email || 'Pengguna ArenaGo'}
          </Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.logoutBtn}
          onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Scope Toggle */}
      <View style={styles.scopeRow}>
        <TouchableOpacity
          style={[styles.scopeTab, scope === 'mine' && styles.scopeTabActive]}
          onPress={() => setScope('mine')}>
          <Text
            style={[
              styles.scopeText,
              scope === 'mine' && styles.scopeTextActive,
            ]}>
            Milik Saya ({myCount})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.scopeTab, scope === 'all' && styles.scopeTabActive]}
          onPress={() => setScope('all')}>
          <Text
            style={[
              styles.scopeText,
              scope === 'all' && styles.scopeTextActive,
            ]}>
            Semua ({features.length})
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari nama fasilitas, kota, atau kategori..."
          placeholderTextColor={Theme.colors.textMuted}
          style={styles.searchInput}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn}>
            <Text style={styles.clearText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.chipsWrap}>
        <CategoryChips
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </View>

      {error ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorEmoji}>⚠️</Text>
          <Text style={styles.emptyTitle}>Gagal Terhubung ke Firestore</Text>
          <Text style={styles.emptySub}>{error}</Text>
        </View>
      ) : loading && features.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={Theme.colors.primary} />
          <Text style={styles.loadingLabel}>Memuat data arenago_features...</Text>
        </View>
      ) : (
        <FlatList
          data={enrichedList}
          keyExtractor={(item) => item.feature.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View>
              <FacilityCard
                feature={item.feature}
                distanceKm={item.distanceKm}
                onPress={() => router.push(`/facility/${item.feature.id}`)}
                onShowOnMap={() => {
                  setFocusedFeatureId(item.feature.id);
                  router.push('/(tabs)/map');
                }}
                onRoute={() => {
                  setRouteTargetId(item.feature.id);
                  router.push('/(tabs)/map');
                }}
              />
              <View style={styles.crudBar}>
                <Text style={styles.crudBadge}>
                  Geometri: {item.feature.geometryType ?? 'Point'}
                </Text>
                {isOwner(item.feature) && (
                  <View style={styles.crudActions}>
                    <TouchableOpacity onPress={() => openEditModal(item.feature)}>
                      <Text style={styles.crudEdit}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        handleQuickDelete(item.feature.id, item.feature.name)
                      }>
                      <Text style={styles.crudDelete}>Hapus</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Text style={styles.errorEmoji}>🏟️</Text>
              <Text style={styles.emptyTitle}>Belum Ada Data</Text>
              <Text style={styles.emptySub}>
                {scope === 'mine'
                  ? 'Anda belum menambahkan data. Buka tab Tambah Data untuk mulai memetakan.'
                  : 'Tambahkan fasilitas baru atau muat data contoh Indonesia.'}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.seedBtn}
                disabled={seeding}
                onPress={handleSeed}>
                {seeding ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.seedBtnText}>
                    Muat Data Contoh Indonesia
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Edit Modal */}
      <Modal
        visible={Boolean(editingItem)}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingItem(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Fasilitas</Text>
              <TouchableOpacity onPress={() => setEditingItem(null)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll}>
              {editFoto ? (
                <Image source={{ uri: editFoto }} style={styles.editPreview} />
              ) : null}
              <View style={styles.photoRow}>
                <TouchableOpacity
                  style={styles.photoSmallBtn}
                  onPress={() => handlePickEditPhoto('camera')}>
                  <Text style={styles.photoSmallText}>📷 Kamera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.photoSmallBtn}
                  onPress={() => handlePickEditPhoto('library')}>
                  <Text style={styles.photoSmallText}>🖼️ Galeri</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.modalLabel}>Nama Fasilitas</Text>
              <TextInput
                value={editNama}
                onChangeText={setEditNama}
                style={styles.modalInput}
              />

              <Text style={styles.modalLabel}>Kota</Text>
              <TextInput
                value={editKota}
                onChangeText={setEditKota}
                style={styles.modalInput}
              />

              <Text style={styles.modalLabel}>Kategori</Text>
              <View style={styles.catGrid}>
                {FACILITY_CATEGORIES.map((cat) => {
                  const active = editKategori === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setEditKategori(cat)}
                      style={[
                        styles.catPill,
                        active && {
                          backgroundColor: CATEGORY_COLORS[cat],
                          borderColor: CATEGORY_COLORS[cat],
                        },
                      ]}>
                      <Text
                        style={[
                          styles.catPillText,
                          active && { color: '#FFFFFF' },
                        ]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.rowTwo}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalLabel}>Jam Operasional</Text>
                  <TextInput
                    value={editJam}
                    onChangeText={setEditJam}
                    style={styles.modalInput}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalLabel}>Tarif</Text>
                  <TextInput
                    value={editTarif}
                    onChangeText={setEditTarif}
                    style={styles.modalInput}
                  />
                </View>
              </View>

              <Text style={styles.modalLabel}>Kondisi</Text>
              <View style={styles.catGrid}>
                {KONDISI_OPTIONS.map((k) => {
                  const active = editKondisi === k;
                  return (
                    <TouchableOpacity
                      key={k}
                      onPress={() => setEditKondisi(k)}
                      style={[
                        styles.catPill,
                        active && {
                          backgroundColor: Theme.colors.primary,
                          borderColor: Theme.colors.primary,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.catPillText,
                          active && { color: '#FFFFFF' },
                        ]}>
                        {k}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.modalLabel}>Deskripsi</Text>
              <TextInput
                value={editDeskripsi}
                onChangeText={setEditDeskripsi}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={[styles.modalInput, { minHeight: 76 }]}
              />

              <TouchableOpacity
                disabled={savingEdit}
                style={styles.saveModalBtn}
                onPress={handleSaveEdit}>
                {savingEdit ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveModalText}>Simpan Perubahan</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  headerSub: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
  },
  logoutBtn: {
    backgroundColor: Theme.colors.dangerLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.danger,
  },
  scopeRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: Theme.colors.surfaceAlt,
    borderRadius: Theme.radius.md,
    padding: 4,
  },
  scopeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Theme.radius.sm,
    alignItems: 'center',
  },
  scopeTabActive: {
    backgroundColor: Theme.colors.surface,
  },
  scopeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  scopeTextActive: {
    color: Theme.colors.primaryDark,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: Theme.colors.text,
  },
  clearBtn: {
    padding: 4,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textMuted,
  },
  chipsWrap: {
    marginTop: 10,
    marginBottom: 6,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  crudBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -8,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: Theme.colors.primarySoft,
    borderBottomLeftRadius: Theme.radius.md,
    borderBottomRightRadius: Theme.radius.md,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: Theme.colors.primaryLight,
  },
  crudBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  crudActions: {
    flexDirection: 'row',
    gap: 16,
  },
  crudEdit: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D9488',
  },
  crudDelete: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.danger,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 60,
  },
  errorEmoji: {
    fontSize: 42,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.text,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  loadingLabel: {
    marginTop: 12,
    fontSize: 13,
    color: Theme.colors.textSecondary,
  },
  seedBtn: {
    marginTop: 18,
    backgroundColor: '#10B981',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
  },
  seedBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '90%',
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  modalClose: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    paddingHorizontal: 6,
  },
  modalScroll: {
    paddingBottom: 24,
  },
  editPreview: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: Theme.colors.surfaceAlt,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  photoSmallBtn: {
    flex: 1,
    backgroundColor: Theme.colors.surfaceAlt,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  photoSmallText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.text,
    marginTop: 10,
    marginBottom: 4,
  },
  modalInput: {
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Theme.colors.text,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  catPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
  },
  catPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  saveModalBtn: {
    marginTop: 18,
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveModalText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
