import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import {
  ArenaFeature,
  CATEGORY_COLORS,
  CATEGORY_EMOJIS,
  GeometryType,
  RouteSummary,
  UserCoordinate,
} from '@/types/arena';
import { INDONESIA_CENTER } from '@/utils/geo';

export type BasemapType = 'street' | 'clean' | 'satellite';

interface ArenaLeafletMapProps {
  features: ArenaFeature[];
  userLocation: UserCoordinate | null;
  selectedFeatureId: string | null;
  routeTarget: ArenaFeature | null;
  basemap: BasemapType;
  visibleLayers?: Record<GeometryType, boolean>;
  pickMode?: boolean;
  pickedCoordinate?: UserCoordinate | null;
  focusRequest?: { lat: number; lng: number; zoom?: number; seq: number } | null;
  onSelectFeature: (id: string) => void;
  onPickCoordinate?: (coord: UserCoordinate) => void;
  onRouteFound?: (summary: RouteSummary) => void;
  onRouteError?: (message: string) => void;
}

function buildLeafletHtml(): string {
  const colorsJson = JSON.stringify(CATEGORY_COLORS);
  const emojisJson = JSON.stringify(CATEGORY_EMOJIS);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet-routing-machine.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100vw;
      height: 100vh;
      margin: 0;
      padding: 0;
      overflow: hidden;
      background: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    #map {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      z-index: 1;
      background: #e2e8f0;
    }
    .leaflet-routing-container { display: none !important; }
    .leaflet-control-zoom { border: none !important; box-shadow: 0 4px 12px rgba(15,23,42,0.12) !important; border-radius: 12px !important; overflow: hidden; margin-bottom: 18px !important; margin-right: 12px !important; }
    .leaflet-control-zoom a { width: 38px !important; height: 38px !important; line-height: 38px !important; color: #0f172a !important; font-weight: 600 !important; border-bottom: 1px solid #f1f5f9 !important; }
    .arena-marker-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .arena-pin {
      width: 34px;
      height: 34px;
      border-radius: 50% 50% 50% 4px;
      transform: rotate(-45deg);
      border: 2.5px solid #ffffff;
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.28);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .arena-pin-selected {
      transform: rotate(-45deg) scale(1.22);
      box-shadow: 0 6px 18px rgba(13, 148, 136, 0.45);
      border-color: #facc15;
    }
    .arena-pin-emoji {
      transform: rotate(45deg);
      font-size: 15px;
      line-height: 1;
    }
    .user-dot {
      width: 18px;
      height: 18px;
      background: #2563eb;
      border: 3px solid #ffffff;
      border-radius: 50%;
      box-shadow: 0 0 0 8px rgba(37, 99, 235, 0.22), 0 2px 6px rgba(15,23,42,0.3);
    }
    .pick-dot {
      width: 24px;
      height: 24px;
      background: #dc2626;
      border: 3px solid #ffffff;
      border-radius: 50%;
      box-shadow: 0 4px 12px rgba(220, 38, 38, 0.4);
    }
    .leaflet-popup-content-wrapper {
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(15,23,42,0.16);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script src="https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet-routing-machine.js"></script>
  <script>
    (function() {
      var CATEGORY_COLORS = ${colorsJson};
      var CATEGORY_EMOJIS = ${emojisJson};

      function postToHost(payload) {
        var msg = JSON.stringify(payload);
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(msg, '*');
        }
      }

      var map = L.map('map', {
        zoomControl: false,
        attributionControl: false
      }).setView([${INDONESIA_CENTER.latitude}, ${INDONESIA_CENTER.longitude}], ${INDONESIA_CENTER.zoom});

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      var basemaps = {
        street: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        }),
        clean: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
          maxZoom: 20,
          subdomains: 'abcd',
          attribution: '&copy; OpenStreetMap &copy; CARTO'
        }),
        satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 19,
          attribution: 'Tiles &copy; Esri'
        })
      };

      var activeBasemap = basemaps.street;
      activeBasemap.addTo(map);

      function forceResize() {
        map.invalidateSize({ animate: false });
      }
      window.addEventListener('resize', forceResize);
      window.addEventListener('load', forceResize);

      var markersLayer = L.layerGroup().addTo(map);
      var vectorLayer = L.layerGroup().addTo(map);
      var userMarker = null;
      var pickMarker = null;
      var routingControl = null;
      var currentFeatures = [];
      var selectedId = null;
      var isPickMode = false;
      var visibleLayers = { Point: true, Polyline: true, Polygon: true };

      function createPinIcon(category, isSelected) {
        var color = CATEGORY_COLORS[category] || '#0D9488';
        var emoji = CATEGORY_EMOJIS[category] || '📍';
        var cls = isSelected ? 'arena-pin arena-pin-selected' : 'arena-pin';
        return L.divIcon({
          className: 'arena-marker-wrap',
          html: '<div class="' + cls + '" style="background:' + color + '"><span class="arena-pin-emoji">' + emoji + '</span></div>',
          iconSize: [34, 34],
          iconAnchor: [17, 34],
          popupAnchor: [0, -34]
        });
      }

      function renderMarkers() {
        markersLayer.clearLayers();
        vectorLayer.clearLayers();
        currentFeatures.forEach(function(item) {
          var gType = item.geometryType || 'Point';
          if (visibleLayers && visibleLayers[gType] === false) return;
          var color = CATEGORY_COLORS[item.category] || '#0D9488';
          var isSelected = item.id === selectedId;

          if (gType === 'Polyline' && Array.isArray(item.coordinates) && item.coordinates.length >= 2) {
            var lineCoords = item.coordinates.map(function(c) { return [c.latitude, c.longitude]; });
            var line = L.polyline(lineCoords, {
              color: isSelected ? '#F59E0B' : color,
              weight: isSelected ? 6 : 4,
              opacity: 0.9
            });
            line.on('click', function() {
              postToHost({ type: 'SELECT_FEATURE', id: item.id });
            });
            line.addTo(vectorLayer);
          } else if (gType === 'Polygon' && Array.isArray(item.coordinates) && item.coordinates.length >= 3) {
            var polyCoords = item.coordinates.map(function(c) { return [c.latitude, c.longitude]; });
            var poly = L.polygon(polyCoords, {
              color: isSelected ? '#F59E0B' : color,
              weight: isSelected ? 3.5 : 2.5,
              fillColor: color,
              fillOpacity: isSelected ? 0.35 : 0.22
            });
            poly.on('click', function() {
              postToHost({ type: 'SELECT_FEATURE', id: item.id });
            });
            poly.addTo(vectorLayer);
          }

          if (typeof item.latitude !== 'number' || typeof item.longitude !== 'number') return;
          if (isNaN(item.latitude) || isNaN(item.longitude)) return;
          var marker = L.marker([item.latitude, item.longitude], {
            icon: createPinIcon(item.category, isSelected)
          });
          marker.on('click', function() {
            postToHost({ type: 'SELECT_FEATURE', id: item.id });
          });
          marker.addTo(markersLayer);
        });
      }

      function setBasemap(name) {
        var next = basemaps[name] || basemaps.clean;
        if (next === activeBasemap) return;
        map.removeLayer(activeBasemap);
        activeBasemap = next;
        activeBasemap.addTo(map);
      }

      function setUserLocation(coord) {
        if (!coord) {
          if (userMarker) {
            map.removeLayer(userMarker);
            userMarker = null;
          }
          return;
        }
        var latlng = [coord.latitude, coord.longitude];
        if (!userMarker) {
          userMarker = L.marker(latlng, {
            icon: L.divIcon({
              className: '',
              html: '<div class="user-dot"></div>',
              iconSize: [18, 18],
              iconAnchor: [9, 9]
            }),
            zIndexOffset: 900
          }).addTo(map);
        } else {
          userMarker.setLatLng(latlng);
        }
      }

      function setPickedMarker(coord) {
        if (!coord) {
          if (pickMarker) {
            map.removeLayer(pickMarker);
            pickMarker = null;
          }
          return;
        }
        var latlng = [coord.latitude, coord.longitude];
        if (!pickMarker) {
          pickMarker = L.marker(latlng, {
            icon: L.divIcon({
              className: '',
              html: '<div class="pick-dot"></div>',
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            }),
            zIndexOffset: 1000
          }).addTo(map);
        } else {
          pickMarker.setLatLng(latlng);
        }
      }

      function clearRoute() {
        if (routingControl) {
          try {
            map.removeControl(routingControl);
          } catch (e) {}
          routingControl = null;
        }
      }

      function drawRoute(origin, target) {
        clearRoute();
        if (!origin || !target) return;
        try {
          routingControl = L.Routing.control({
            waypoints: [
              L.latLng(origin.latitude, origin.longitude),
              L.latLng(target.latitude, target.longitude)
            ],
            router: L.Routing.osrmv1({
              serviceUrl: 'https://router.project-osrm.org/route/v1'
            }),
            lineOptions: {
              styles: [
                { color: '#0F766E', opacity: 0.9, weight: 6 },
                { color: '#2DD4BF', opacity: 0.95, weight: 3 }
              ],
              extendToWaypoints: true,
              missingRouteTolerance: 0
            },
            show: false,
            addWaypoints: false,
            draggableWaypoints: false,
            fitSelectedRoutes: true,
            createMarker: function() { return null; }
          }).addTo(map);

          routingControl.on('routesfound', function(e) {
            var route = e.routes && e.routes[0];
            if (route && route.summary) {
              postToHost({
                type: 'ROUTE_FOUND',
                summary: {
                  destinationId: target.id,
                  destinationName: target.name,
                  distanceKm: route.summary.totalDistance / 1000,
                  durationMin: route.summary.totalTime / 60
                }
              });
            }
          });

          routingControl.on('routingerror', function() {
            postToHost({
              type: 'ROUTE_ERROR',
              message: 'Tidak dapat menghitung rute darat ke lokasi ini.'
            });
          });
        } catch (err) {
          postToHost({
            type: 'ROUTE_ERROR',
            message: 'Gagal memuat layanan rute.'
          });
        }
      }

      map.on('click', function(e) {
        if (isPickMode) {
          var coord = { latitude: e.latlng.lat, longitude: e.latlng.lng };
          setPickedMarker(coord);
          postToHost({ type: 'PICK_COORDINATE', coord: coord });
        }
      });

      function handleMessage(raw) {
        var data = raw;
        if (typeof raw === 'string') {
          try { data = JSON.parse(raw); } catch (e) { return; }
        }
        if (!data || !data.type) return;

        switch (data.type) {
          case 'UPDATE_FEATURES':
            currentFeatures = data.features || [];
            selectedId = data.selectedFeatureId || null;
            if (data.visibleLayers) {
              visibleLayers = data.visibleLayers;
            }
            renderMarkers();
            break;
          case 'UPDATE_USER':
            setUserLocation(data.coord || null);
            break;
          case 'SET_BASEMAP':
            setBasemap(data.basemap);
            break;
          case 'FOCUS_LOCATION':
            if (data.lat != null && data.lng != null) {
              map.flyTo([data.lat, data.lng], data.zoom || 14, { duration: 0.9 });
            }
            break;
          case 'SET_ROUTE':
            drawRoute(data.origin, data.target);
            break;
          case 'CLEAR_ROUTE':
            clearRoute();
            break;
          case 'SET_PICK_MODE':
            isPickMode = Boolean(data.enabled);
            map.getContainer().style.cursor = isPickMode ? 'crosshair' : '';
            setPickedMarker(data.pickedCoordinate || null);
            break;
        }
      }

      window.addEventListener('message', function(e) {
        handleMessage(e.data);
      });
      document.addEventListener('message', function(e) {
        handleMessage(e.data);
      });

      setTimeout(function() {
        map.invalidateSize({ animate: false });
        postToHost({ type: 'MAP_READY' });
      }, 150);
      setTimeout(function() {
        map.invalidateSize({ animate: false });
      }, 500);
      setTimeout(function() {
        map.invalidateSize({ animate: false });
      }, 1200);
    })();
  </script>
</body>
</html>`;
}

export function ArenaLeafletMap({
  features,
  userLocation,
  selectedFeatureId,
  routeTarget,
  basemap,
  visibleLayers = { Point: true, Polyline: true, Polygon: true },
  pickMode = false,
  pickedCoordinate = null,
  focusRequest = null,
  onSelectFeature,
  onPickCoordinate,
  onRouteFound,
  onRouteError,
}: ArenaLeafletMapProps) {
  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const html = useMemo(() => buildLeafletHtml(), []);

  const sendToMap = useCallback((payload: Record<string, unknown>) => {
    const serialized = JSON.stringify(payload);
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(serialized, '*');
    } else {
      webViewRef.current?.postMessage(serialized);
    }
  }, []);

  const handleHostMessage = useCallback(
    (raw: string) => {
      try {
        const msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!msg || !msg.type) return;
        if (msg.type === 'MAP_READY') {
          setMapReady(true);
        } else if (msg.type === 'SELECT_FEATURE' && msg.id) {
          onSelectFeature(String(msg.id));
        } else if (msg.type === 'PICK_COORDINATE' && msg.coord) {
          onPickCoordinate?.(msg.coord);
        } else if (msg.type === 'ROUTE_FOUND' && msg.summary) {
          onRouteFound?.(msg.summary as RouteSummary);
        } else if (msg.type === 'ROUTE_ERROR') {
          onRouteError?.(String(msg.message ?? 'Gagal menghitung rute.'));
        }
      } catch {
        // Ignore unrelated postMessage frames on web
      }
    },
    [onSelectFeature, onPickCoordinate, onRouteFound, onRouteError]
  );

  // Web iframe message listener
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const listener = (event: MessageEvent) => {
      if (typeof event.data === 'string') {
        handleHostMessage(event.data);
      }
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [handleHostMessage]);

  useEffect(() => {
    if (!mapReady) return;
    const liteFeatures = features.map((f) => ({
      id: f.id,
      name: f.name,
      category: f.category,
      geometryType: f.geometryType ?? 'Point',
      coordinates: f.coordinates ?? [],
      latitude: f.latitude,
      longitude: f.longitude,
    }));
    sendToMap({
      type: 'UPDATE_FEATURES',
      features: liteFeatures,
      selectedFeatureId,
      visibleLayers,
    });
  }, [mapReady, features, selectedFeatureId, visibleLayers, sendToMap]);

  useEffect(() => {
    if (!mapReady) return;
    sendToMap({ type: 'UPDATE_USER', coord: userLocation });
  }, [mapReady, userLocation, sendToMap]);

  useEffect(() => {
    if (!mapReady) return;
    sendToMap({ type: 'SET_BASEMAP', basemap });
  }, [mapReady, basemap, sendToMap]);

  useEffect(() => {
    if (!mapReady) return;
    sendToMap({
      type: 'SET_PICK_MODE',
      enabled: pickMode,
      pickedCoordinate,
    });
  }, [mapReady, pickMode, pickedCoordinate, sendToMap]);

  useEffect(() => {
    if (!mapReady || !focusRequest) return;
    sendToMap({
      type: 'FOCUS_LOCATION',
      lat: focusRequest.lat,
      lng: focusRequest.lng,
      zoom: focusRequest.zoom ?? 14,
    });
  }, [mapReady, focusRequest, sendToMap]);

  useEffect(() => {
    if (!mapReady) return;
    if (routeTarget && userLocation) {
      sendToMap({
        type: 'SET_ROUTE',
        origin: userLocation,
        target: {
          id: routeTarget.id,
          name: routeTarget.name,
          latitude: routeTarget.latitude,
          longitude: routeTarget.longitude,
        },
      });
    } else {
      sendToMap({ type: 'CLEAR_ROUTE' });
    }
  }, [mapReady, routeTarget, userLocation, sendToMap]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <iframe
          ref={iframeRef}
          srcDoc={html}
          title="ArenaGo Leaflet Map"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block',
          }}
        />
      </View>
    );
  }

  const NativeWebView = WebView as unknown as React.ComponentType<any>;

  return (
    <View style={styles.container}>
      <NativeWebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(event: WebViewMessageEvent) =>
          handleHostMessage(event.nativeEvent.data)
        }
        startInLoadingState={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
    backgroundColor: '#E2E8F0',
  },
  webview: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#E2E8F0',
  },
});
