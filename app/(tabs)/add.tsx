import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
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
import { GeometryPickerMap } from '@/components/GeometryPickerMap';
import { useArena } from '@/contexts/ArenaContext';
import { useAuth } from '@/contexts/AuthContext';
import { Theme } from '@/constants/theme';
import { addFeature } from '@/lib/features';
import {
  CATEGORY_COLORS,
  CATEGORY_EMOJIS,
  FACILITY_CATEGORIES,
  FacilityCategory,
  GEOMETRY_TYPES,
  GeometryType,
  LatLngPoint,
} from '@/types/arena';

const KONDISI_OPTIONS = ['Sangat Baik', 'Baik', 'Cukup', 'Perlu Perbaikan'];

export default function AddFacilityScreen() {
  const { user } = useAuth();
  const { userLocation, refreshLocation, setFocusedFeatureId } = useArena();

  const [geometryType, setGeometryType] = useState<GeometryType>('Point');
  const [points, setPoints] = useState<LatLngPoint[]>([]);
  const [mapCenter, setMapCenter] = useState<{
    latitude: number;
    longitude: number;
    zoom?: number;
  } | null>(
    userLocation
      ? {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          zoom: 14,
        }
      : null
  );

  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<FacilityCategory>('Lapangan Futsal');
  const [kota, setKota] = useState('');
  const [province, setProvince] = useState('');
  const [jamOperasional, setJamOperasional] = useState('06:00 - 22:00');
  const [tarif, setTarif] = useState('Gratis / Umum');
  const [kondisi, setKondisi] = useState('Baik');
  const [deskripsi, setDeskripsi] = useState('');
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [gettingGps, setGettingGps] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleTapMap = useCallback(
    (point: LatLngPoint) => {
      if (geometryType === 'Point') {
        setPoints([point]);
      } else {
        setPoints((prev) => [...prev, point]);
      }
    },
    [geometryType]
  );

  const handleUseGps = async () => {
    setGettingGps(true);
    try {
      const coord = await refreshLocation();
      if (!coord) {
        Alert.alert(
          'Lokasi Tidak Ditemukan',
          'Pastikan izin lokasi aktif dan GPS perangkat menyala.'
        );
        return;
      }
      const newPt: LatLngPoint = {
        latitude: coord.latitude,
        longitude: coord.longitude,
      };
      setMapCenter({ ...newPt, zoom: 16 });
      if (geometryType === 'Point') {
        setPoints([newPt]);
      } else {
        setPoints((prev) => [...prev, newPt]);
      }
    } finally {
      setGettingGps(false);
    }
  };

  const handleUndoPoint = () => {
    setPoints((prev) => prev.slice(0, -1));
  };

  const handleResetPoints = () => {
    setPoints([]);
  };

  const handlePickImage = async (source: 'camera' | 'library') => {
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Izin Ditolak',
          source === 'camera'
            ? 'Aktifkan izin kamera untuk mengambil foto lapangan.'
            : 'Aktifkan izin galeri untuk memilih foto.'
        );
        return;
      }

      const result =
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

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          setFotoUrl(`data:image/jpeg;base64,${asset.base64}`);
        } else {
          setFotoUrl(asset.uri);
        }
      }
    } catch (err: any) {
      Alert.alert('Gagal Memilih Foto', err?.message ?? 'Terjadi kesalahan.');
    }
  };

  const resetForm = () => {
    setNama('');
    setKota('');
    setProvince('');
    setJamOperasional('06:00 - 22:00');
    setTarif('Gratis / Umum');
    setKondisi('Baik');
    setDeskripsi('');
    setFotoUrl(null);
    setPoints([]);
  };

  const handleSubmit = async () => {
    if (!nama.trim()) {
      Alert.alert('Validasi', 'Nama fasilitas wajib diisi.');
      return;
    }
    if (!kota.trim()) {
      Alert.alert('Validasi', 'Kota/Kabupaten wajib diisi.');
      return;
    }

    const minPts =
      geometryType === 'Point' ? 1 : geometryType === 'Polyline' ? 2 : 3;
    if (points.length < minPts) {
      Alert.alert(
        'Koordinat Belum Lengkap',
        `Mode ${geometryType} membutuhkan minimal ${minPts} titik pada peta mini.`
      );
      return;
    }

    const centerLat =
      points.reduce((sum, p) => sum + p.latitude, 0) / points.length;
    const centerLng =
      points.reduce((sum, p) => sum + p.longitude, 0) / points.length;

    setSaving(true);
    try {
      const isPublic = tarif.toLowerCase().includes('gratis');
      const newId = await addFeature({
        name: nama,
        category: kategori,
        geometryType,
        coordinates: geometryType === 'Point' ? undefined : points,
        province: province || kota,
        city: kota,
        address: province ? `${kota}, ${province}` : kota,
        latitude: centerLat,
        longitude: centerLng,
        description: deskripsi,
        isPublic,
        openingHours: jamOperasional,
        tarif,
        kondisi,
        rating: 4.5,
        foto_url: fotoUrl ?? undefined,
        imageUrl: fotoUrl ?? undefined,
        user_id: user?.uid,
        createdBy: user?.uid,
        createdByName: user?.displayName ?? user?.email ?? 'Kontributor ArenaGo',
      });

      resetForm();
      setFocusedFeatureId(newId);
      Alert.alert(
        'Berhasil Disimpan',
        `Data ${geometryType} berhasil ditambahkan ke collection arenago_features.`,
        [
          { text: 'Lihat di Explore', onPress: () => router.push('/(tabs)/map') },
          { text: 'Tambah Lagi', style: 'cancel' },
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Gagal Menyimpan',
        err?.message ?? 'Periksa koneksi internet dan aturan Firestore Anda.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.title}>Tambah Data Spasial</Text>
          <Text style={styles.subtitle}>
            Pilih geometri, ketuk peta mini Leaflet, dan lengkapi atribut.
          </Text>

          {/* Geometry Type Toggle */}
          <Text style={styles.label}>Tipe Geometri *</Text>
          <View style={styles.geomRow}>
            {GEOMETRY_TYPES.map((gType) => {
              const active = geometryType === gType;
              const icon =
                gType === 'Point' ? '📍' : gType === 'Polyline' ? '〰️' : '⬠';
              return (
                <TouchableOpacity
                  key={gType}
                  activeOpacity={0.8}
                  onPress={() => {
                    setGeometryType(gType);
                    setPoints([]);
                  }}
                  style={[styles.geomBtn, active && styles.geomBtnActive]}>
                  <Text style={styles.geomIcon}>{icon}</Text>
                  <Text
                    style={[
                      styles.geomLabel,
                      active && styles.geomLabelActive,
                    ]}>
                    {gType}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Interactive Mini Leaflet Map */}
          <View style={styles.mapHeaderRow}>
            <Text style={styles.mapHint}>
              {geometryType === 'Point'
                ? 'Ketuk 1 titik di peta atau gunakan GPS'
                : `Ketuk peta untuk menambah titik (${points.length} titik)`}
            </Text>
          </View>

          <GeometryPickerMap
            geometryType={geometryType}
            points={points}
            center={mapCenter}
            onAddPoint={handleTapMap}
          />

          {/* Map Controls: GPS, Undo, Reset */}
          <View style={styles.mapActionRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={gettingGps}
              style={styles.gpsBtn}
              onPress={handleUseGps}>
              {gettingGps ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.gpsBtnText}>📍 Gunakan GPS Saya</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={points.length === 0}
              style={[
                styles.secondaryBtn,
                points.length === 0 && styles.disabledBtn,
              ]}
              onPress={handleUndoPoint}>
              <Text style={styles.secondaryBtnText}>Undo Titik</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={points.length === 0}
              style={[
                styles.resetBtn,
                points.length === 0 && styles.disabledBtn,
              ]}
              onPress={handleResetPoints}>
              <Text style={styles.resetBtnText}>Reset</Text>
            </TouchableOpacity>
          </View>

          {points.length > 0 && (
            <View style={styles.coordSummary}>
              <Text style={styles.coordSummaryText}>
                {geometryType === 'Point'
                  ? `Titik: ${points[0].latitude.toFixed(6)}, ${points[0].longitude.toFixed(6)}`
                  : `${points.length} titik dipilih (terakhir: ${points[points.length - 1].latitude.toFixed(5)}, ${points[points.length - 1].longitude.toFixed(5)})`}
              </Text>
            </View>
          )}

          {/* Camera / Photo Picker */}
          <Text style={styles.label}>Foto Fasilitas</Text>
          {fotoUrl ? (
            <View style={styles.imagePreviewWrap}>
              <Image source={{ uri: fotoUrl }} style={styles.imagePreview} />
              <TouchableOpacity
                style={styles.removeImageBtn}
                onPress={() => setFotoUrl(null)}>
                <Text style={styles.removeImageText}>Ganti / Hapus</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.photoRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.photoBtn}
                onPress={() => handlePickImage('camera')}>
                <Text style={styles.photoEmoji}>📷</Text>
                <Text style={styles.photoBtnText}>Kamera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.photoBtn}
                onPress={() => handlePickImage('library')}>
                <Text style={styles.photoEmoji}>🖼️</Text>
                <Text style={styles.photoBtnText}>Galeri</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Attributes */}
          <Text style={styles.label}>Nama Fasilitas *</Text>
          <TextInput
            value={nama}
            onChangeText={setNama}
            placeholder="Contoh: Lapangan Futsal Nusantara"
            placeholderTextColor={Theme.colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Kategori *</Text>
          <View style={styles.categoryGrid}>
            {FACILITY_CATEGORIES.map((item) => {
              const active = kategori === item;
              const accent = CATEGORY_COLORS[item];
              return (
                <TouchableOpacity
                  key={item}
                  activeOpacity={0.8}
                  onPress={() => setKategori(item)}
                  style={[
                    styles.catChip,
                    active && { backgroundColor: accent, borderColor: accent },
                  ]}>
                  <Text style={styles.catEmoji}>{CATEGORY_EMOJIS[item]}</Text>
                  <Text
                    style={[
                      styles.catLabel,
                      active && { color: Theme.colors.white },
                    ]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.rowTwo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Kota / Kab *</Text>
              <TextInput
                value={kota}
                onChangeText={setKota}
                placeholder="Yogyakarta"
                placeholderTextColor={Theme.colors.textMuted}
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Provinsi</Text>
              <TextInput
                value={province}
                onChangeText={setProvince}
                placeholder="DI Yogyakarta"
                placeholderTextColor={Theme.colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.rowTwo}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Jam Operasional</Text>
              <TextInput
                value={jamOperasional}
                onChangeText={setJamOperasional}
                placeholder="06:00 - 22:00"
                placeholderTextColor={Theme.colors.textMuted}
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Tarif</Text>
              <TextInput
                value={tarif}
                onChangeText={setTarif}
                placeholder="Gratis / Rp 50.000"
                placeholderTextColor={Theme.colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.label}>Kondisi Fasilitas</Text>
          <View style={styles.kondisiRow}>
            {KONDISI_OPTIONS.map((opt) => {
              const active = kondisi === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  activeOpacity={0.8}
                  onPress={() => setKondisi(opt)}
                  style={[styles.kondisiChip, active && styles.kondisiChipActive]}>
                  <Text
                    style={[
                      styles.kondisiText,
                      active && styles.kondisiTextActive,
                    ]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Deskripsi</Text>
          <TextInput
            value={deskripsi}
            onChangeText={setDeskripsi}
            placeholder="Fasilitas pendukung, permukaan lapangan, parkir, penerangan..."
            placeholderTextColor={Theme.colors.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            style={[styles.input, styles.textArea]}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={saving}
            onPress={handleSubmit}
            style={[styles.submitBtn, Theme.shadow.md]}>
            {saving ? (
              <ActivityIndicator size="small" color={Theme.colors.white} />
            ) : (
              <Text style={styles.submitText}>Simpan ke Firestore</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  scroll: {
    padding: 18,
    paddingBottom: 44,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    marginTop: 3,
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.text,
    marginTop: 14,
    marginBottom: 6,
  },
  geomRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  geomBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  geomBtnActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  geomIcon: {
    fontSize: 13,
  },
  geomLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  geomLabelActive: {
    color: Theme.colors.white,
  },
  mapHeaderRow: {
    marginBottom: 6,
  },
  mapHint: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
  },
  mapActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  gpsBtn: {
    flex: 1.4,
    backgroundColor: '#10B981',
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: Theme.colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  resetBtn: {
    paddingHorizontal: 14,
    backgroundColor: Theme.colors.dangerLight,
    borderRadius: Theme.radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    color: Theme.colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.45,
  },
  coordSummary: {
    marginTop: 8,
    backgroundColor: Theme.colors.primarySoft,
    borderRadius: Theme.radius.sm,
    borderWidth: 1,
    borderColor: Theme.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  coordSummaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoBtn: {
    flex: 1,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#10B981',
    borderRadius: Theme.radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 4,
  },
  photoEmoji: {
    fontSize: 22,
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  imagePreviewWrap: {
    position: 'relative',
    borderRadius: Theme.radius.lg,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 180,
    borderRadius: Theme.radius.lg,
    backgroundColor: Theme.colors.surfaceAlt,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
  },
  removeImageText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Theme.colors.text,
  },
  textArea: {
    minHeight: 92,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  catEmoji: {
    fontSize: 13,
  },
  catLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  kondisiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kondisiChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  kondisiChipActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  kondisiText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  kondisiTextActive: {
    color: '#FFFFFF',
  },
  submitBtn: {
    marginTop: 22,
    backgroundColor: '#10B981',
    borderRadius: Theme.radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
