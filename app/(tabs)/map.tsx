import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  ArenaLeafletMap,
  BasemapType,
} from '@/components/ArenaLeafletMap';
import { CategoryChips } from '@/components/CategoryChips';
import { useArena } from '@/contexts/ArenaContext';
import { Theme } from '@/constants/theme';
import {
  CATEGORY_COLORS,
  CATEGORY_EMOJIS,
  FacilityCategory,
  GEOMETRY_TYPES,
  GeometryType,
  RouteSummary,
} from '@/types/arena';
import {
  INDONESIA_CENTER,
  calculateDistanceKm,
  formatDistance,
  formatDuration,
} from '@/utils/geo';

const BASEMAP_ORDER: BasemapType[] = ['street', 'clean', 'satellite'];
const BASEMAP_LABELS: Record<BasemapType, string> = {
  street: 'OSM',
  clean: 'Bersih',
  satellite: 'Satelit',
};

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const {
    features,
    loading,
    userLocation,
    locating,
    refreshLocation,
    focusedFeatureId,
    setFocusedFeatureId,
    routeTargetId,
    setRouteTargetId,
  } = useArena();

  const [selectedCategory, setSelectedCategory] = useState<
    FacilityCategory | 'ALL'
  >('ALL');
  const [visibleLayers, setVisibleLayers] = useState<
    Record<GeometryType, boolean>
  >({
    Point: true,
    Polyline: true,
    Polygon: true,
  });
  const [search, setSearch] = useState('');
  const [basemap, setBasemap] = useState<BasemapType>('street');

  const toggleGeometryLayer = (layer: GeometryType) => {
    setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    seq: number;
  } | null>(null);

  const filteredFeatures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return features.filter((item) => {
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
    });
  }, [features, selectedCategory, search]);

  const selectedFeature = useMemo(
    () => features.find((f) => f.id === selectedId) ?? null,
    [features, selectedId]
  );

  const routeTarget = useMemo(
    () => features.find((f) => f.id === routeTargetId) ?? null,
    [features, routeTargetId]
  );

  const flyTo = useCallback((lat: number, lng: number, zoom = 14) => {
    setFocusRequest({ lat, lng, zoom, seq: Date.now() });
  }, []);

  // Handle cross-tab focus requests
  useEffect(() => {
    if (!focusedFeatureId) return;
    const target = features.find((f) => f.id === focusedFeatureId);
    if (target) {
      setSelectedId(target.id);
      flyTo(target.latitude, target.longitude, 15);
    }
    setFocusedFeatureId(null);
  }, [focusedFeatureId, features, flyTo, setFocusedFeatureId]);

  // Handle cross-tab route trigger
  useEffect(() => {
    if (!routeTargetId) {
      setRouteSummary(null);
      setRouteLoading(false);
      return;
    }
    setSelectedId(routeTargetId);
    setRouteLoading(true);
    if (!userLocation) {
      refreshLocation().then((coord) => {
        if (!coord) {
          setRouteLoading(false);
          setRouteTargetId(null);
          Alert.alert(
            'Lokasi Dibutuhkan',
            'Aktifkan izin lokasi agar ArenaGo dapat menghitung rute dari posisi Anda.'
          );
        }
      });
    }
  }, [routeTargetId, userLocation, refreshLocation, setRouteTargetId]);

  const handleLocateMe = async () => {
    const coord = await refreshLocation();
    if (coord) {
      flyTo(coord.latitude, coord.longitude, 14);
    } else {
      Alert.alert(
        'Izin Lokasi',
        'Tidak dapat mengambil lokasi saat ini. Pastikan GPS dan izin lokasi aktif.'
      );
    }
  };

  const handleCycleBasemap = () => {
    const idx = BASEMAP_ORDER.indexOf(basemap);
    setBasemap(BASEMAP_ORDER[(idx + 1) % BASEMAP_ORDER.length]);
  };

  const handleResetIndonesia = () => {
    flyTo(
      INDONESIA_CENTER.latitude,
      INDONESIA_CENTER.longitude,
      INDONESIA_CENTER.zoom
    );
  };

  const handleStartRoute = async (featureId: string) => {
    let origin = userLocation;
    if (!origin) {
      origin = await refreshLocation();
    }
    if (!origin) {
      Alert.alert(
        'Lokasi Tidak Tersedia',
        'Izinkan akses lokasi untuk membuat rute menggunakan Leaflet Routing Machine.'
      );
      return;
    }
    setRouteLoading(true);
    setRouteTargetId(featureId);
  };

  const handleClearRoute = () => {
    setRouteTargetId(null);
    setRouteSummary(null);
    setRouteLoading(false);
  };

  const selectedDistance = useMemo(() => {
    if (!selectedFeature || !userLocation) return null;
    return calculateDistanceKm(
      userLocation.latitude,
      userLocation.longitude,
      selectedFeature.latitude,
      selectedFeature.longitude
    );
  }, [selectedFeature, userLocation]);

  return (
    <View style={styles.root}>
      {/* Full-screen Map Layer */}
      <View style={styles.mapLayer}>
        <ArenaLeafletMap
          features={filteredFeatures}
          userLocation={userLocation}
          selectedFeatureId={selectedId}
          routeTarget={routeTarget}
          basemap={basemap}
          visibleLayers={visibleLayers}
          focusRequest={focusRequest}
          onSelectFeature={(id) => {
            setSelectedId(id);
            const found = features.find((f) => f.id === id);
            if (found) {
              flyTo(found.latitude, found.longitude, 14);
            }
          }}
          onRouteFound={(summary) => {
            setRouteSummary(summary);
            setRouteLoading(false);
          }}
          onRouteError={(msg) => {
            setRouteLoading(false);
            Alert.alert('Info Rute', msg);
          }}
        />
      </View>

      {/* Top Floating UI Overlay (Search + Category Filter) */}
      <View
        style={[styles.topOverlay, { paddingTop: Math.max(insets.top, 10) }]}
        pointerEvents="box-none">
        <View style={styles.topInner} pointerEvents="box-none">
          <View style={[styles.searchBar, Theme.shadow.md]}>
            <View style={styles.brandDot}>
              <Text style={styles.brandLetter}>A</Text>
            </View>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Cari stadion, lapangan, atau kota..."
              placeholderTextColor={Theme.colors.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {search.length > 0 ? (
              <TouchableOpacity
                onPress={() => setSearch('')}
                style={styles.clearBtn}>
                <Text style={styles.clearText}>✕</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.countPill}>
                <Text style={styles.countText}>{filteredFeatures.length}</Text>
              </View>
            )}
          </View>

          <View style={styles.chipsWrap} pointerEvents="box-none">
            <CategoryChips
              selected={selectedCategory}
              onSelect={setSelectedCategory}
              elevated
            />
          </View>

          {/* Geometry Layer Toggle Controls (Point / Polyline / Polygon) */}
          <View style={styles.layerBar} pointerEvents="auto">
            {GEOMETRY_TYPES.map((gType) => {
              const active = visibleLayers[gType];
              const icon =
                gType === 'Point' ? '📍' : gType === 'Polyline' ? '〰️' : '⬠';
              return (
                <TouchableOpacity
                  key={gType}
                  activeOpacity={0.85}
                  onPress={() => toggleGeometryLayer(gType)}
                  style={[
                    styles.layerPill,
                    Theme.shadow.sm,
                    active && styles.layerPillActive,
                  ]}>
                  <Text style={styles.layerIcon}>{icon}</Text>
                  <Text
                    style={[
                      styles.layerText,
                      active && styles.layerTextActive,
                    ]}>
                    {gType}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Active Route Banner */}
          {(routeSummary || routeLoading) && (
            <View style={[styles.routeBanner, Theme.shadow.md]}>
              <View style={styles.routeBannerInfo}>
                {routeLoading ? (
                  <View style={styles.routeLoadingRow}>
                    <ActivityIndicator size="small" color={Theme.colors.white} />
                    <Text style={styles.routeBannerTitle}>
                      Menghitung rute terbaik...
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.routeBannerTitle} numberOfLines={1}>
                      Menuju {routeSummary?.destinationName}
                    </Text>
                    <Text style={styles.routeBannerSub}>
                      {routeSummary
                        ? `${formatDistance(routeSummary.distanceKm)}  •  Estimasi ${formatDuration(routeSummary.durationMin)}`
                        : ''}
                    </Text>
                  </>
                )}
              </View>
              <TouchableOpacity
                onPress={handleClearRoute}
                style={styles.routeCloseBtn}>
                <Text style={styles.routeCloseText}>Tutup</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* Right Floating Map Controls */}
      <View
        pointerEvents="auto"
        style={[
          styles.mapControls,
          selectedFeature ? { bottom: 210 } : { bottom: 90 },
        ]}>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.controlBtn, Theme.shadow.md]}
          onPress={handleCycleBasemap}>
          <Text style={styles.controlEmoji}>🗺️</Text>
          <Text style={styles.controlMiniLabel}>{BASEMAP_LABELS[basemap]}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.controlBtn, Theme.shadow.md]}
          onPress={handleResetIndonesia}>
          <Text style={styles.controlEmoji}>🇮🇩</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.controlBtn, styles.locateBtn, Theme.shadow.md]}
          onPress={handleLocateMe}>
          {locating ? (
            <ActivityIndicator size="small" color={Theme.colors.primary} />
          ) : (
            <Text style={styles.controlEmoji}>📍</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Loading Indicator */}
      {loading && features.length === 0 && (
        <View style={[styles.loadingPill, Theme.shadow.md]}>
          <ActivityIndicator size="small" color={Theme.colors.primary} />
          <Text style={styles.loadingText}>Memuat fasilitas...</Text>
        </View>
      )}

      {/* Bottom Selected Facility Card */}
      {selectedFeature && (
        <View style={[styles.bottomCard, Theme.shadow.lg]}>
          <TouchableOpacity
            style={styles.closeCardBtn}
            onPress={() => setSelectedId(null)}>
            <Text style={styles.closeCardText}>✕</Text>
          </TouchableOpacity>

          <View style={styles.cardHeader}>
            {selectedFeature.foto_url || selectedFeature.imageUrl ? (
              <Image
                source={{
                  uri: selectedFeature.foto_url || selectedFeature.imageUrl,
                }}
                style={styles.cardThumb}
              />
            ) : (
              <View
                style={[
                  styles.cardThumbPlaceholder,
                  {
                    backgroundColor: `${
                      CATEGORY_COLORS[selectedFeature.category] ??
                      Theme.colors.primary
                    }1F`,
                  },
                ]}>
                <Text style={styles.cardThumbEmoji}>
                  {CATEGORY_EMOJIS[selectedFeature.category] ?? '📍'}
                </Text>
              </View>
            )}

            <View style={styles.cardInfo}>
              <View style={styles.cardBadgeRow}>
                <View
                  style={[
                    styles.catBadge,
                    {
                      backgroundColor: `${
                        CATEGORY_COLORS[selectedFeature.category] ??
                        Theme.colors.primary
                      }1F`,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.catBadgeText,
                      {
                        color:
                          CATEGORY_COLORS[selectedFeature.category] ??
                          Theme.colors.primary,
                      },
                    ]}>
                    {selectedFeature.category}
                  </Text>
                </View>
                <View style={styles.geomMiniBadge}>
                  <Text style={styles.geomMiniText}>
                    {selectedFeature.geometryType ?? 'Point'}
                  </Text>
                </View>
                <Text style={styles.ratingText}>
                  ★ {selectedFeature.rating.toFixed(1)}
                </Text>
              </View>

              <Text style={styles.cardTitle} numberOfLines={2}>
                {selectedFeature.name}
              </Text>
              <Text style={styles.cardSub} numberOfLines={1}>
                {selectedFeature.city}, {selectedFeature.province}
                {selectedDistance != null
                  ? ` • ${formatDistance(selectedDistance)}`
                  : ''}
              </Text>
            </View>
          </View>

          <View style={styles.attrStrip}>
            <Text style={styles.attrItem} numberOfLines={1}>
              🕒 {selectedFeature.openingHours}
            </Text>
            <Text style={styles.attrItem} numberOfLines={1}>
              💰 {selectedFeature.tarif || (selectedFeature.isPublic ? 'Gratis' : 'Berbayar')}
            </Text>
            <Text style={styles.attrItem} numberOfLines={1}>
              ✅ {selectedFeature.kondisi || 'Baik'}
            </Text>
          </View>

          {selectedFeature.description ? (
            <Text style={styles.cardDesc} numberOfLines={2}>
              {selectedFeature.description}
            </Text>
          ) : null}

          <View style={styles.cardActions}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.detailBtn}
              onPress={() => router.push(`/facility/${selectedFeature.id}`)}>
              <Text style={styles.detailBtnText}>Detail</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.routeActionBtn}
              onPress={() => handleStartRoute(selectedFeature.id)}>
              <Text style={styles.routeActionText}>🧭 Rute ke Sini</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#E2E8F0',
  },
  mapLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  topInner: {
    width: '100%',
    maxWidth: 720,
    gap: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: Theme.radius.full,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
  },
  brandDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLetter: {
    color: Theme.colors.white,
    fontWeight: '800',
    fontSize: 15,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Theme.colors.text,
    paddingVertical: 2,
  },
  clearBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Theme.colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontWeight: '700',
  },
  countPill: {
    backgroundColor: Theme.colors.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
  chipsWrap: {
    width: '100%',
    flexGrow: 0,
  },
  layerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
    pointerEvents: 'auto',
  },
  layerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  layerPillActive: {
    backgroundColor: Theme.colors.text,
    borderColor: Theme.colors.text,
  },
  layerIcon: {
    fontSize: 12,
  },
  layerText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  layerTextActive: {
    color: Theme.colors.white,
  },
  routeBanner: {
    backgroundColor: Theme.colors.primaryDark,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  routeBannerInfo: {
    flex: 1,
  },
  routeLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routeBannerTitle: {
    color: Theme.colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  routeBannerSub: {
    color: '#CCFBF1',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  routeCloseBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
  },
  routeCloseText: {
    color: Theme.colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  mapControls: {
    position: 'absolute',
    right: 12,
    gap: 8,
    zIndex: 1000,
    elevation: 10,
  },
  controlBtn: {
    width: 48,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: Theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  locateBtn: {
    borderWidth: 1,
    borderColor: Theme.colors.primaryLight,
  },
  controlEmoji: {
    fontSize: 18,
  },
  controlMiniLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    marginTop: 1,
  },
  loadingPill: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Theme.radius.full,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  bottomCard: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: 14,
    zIndex: 20,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  closeCardBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  closeCardText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontWeight: '700',
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 28,
  },
  cardThumb: {
    width: 72,
    height: 72,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceAlt,
  },
  cardThumbPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardThumbEmoji: {
    fontSize: 30,
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  cardBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  geomMiniBadge: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Theme.radius.full,
  },
  geomMiniText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  attrStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.surfaceAlt,
  },
  attrItem: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  cardDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 6,
    lineHeight: 17,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Theme.radius.full,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  cardSub: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  detailBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceAlt,
    alignItems: 'center',
  },
  detailBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  routeActionBtn: {
    flex: 1.5,
    paddingVertical: 11,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
  },
  routeActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.white,
  },
});
