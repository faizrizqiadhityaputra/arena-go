import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { GeometryType, LatLngPoint } from '@/types/arena';
import { INDONESIA_CENTER } from '@/utils/geo';

interface GeometryPickerMapProps {
  geometryType: GeometryType;
  points: LatLngPoint[];
  center?: { latitude: number; longitude: number; zoom?: number } | null;
  onAddPoint: (point: LatLngPoint) => void;
}

function buildPickerHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; overflow: hidden; background: #e2e8f0; cursor: crosshair; }
    .leaflet-control-zoom { border: none !important; box-shadow: 0 2px 8px rgba(15,23,42,0.16) !important; border-radius: 10px !important; overflow: hidden; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    (function() {
      function postToHost(payload) {
        var msg = JSON.stringify(payload);
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(msg);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(msg, '*');
        }
      }

      var map = L.map('map', {
        zoomControl: true,
        attributionControl: false
      }).setView([${INDONESIA_CENTER.latitude}, ${INDONESIA_CENTER.longitude}], 5);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      }).addTo(map);

      var previewLayer = L.layerGroup().addTo(map);
      var currentType = 'Point';
      var currentPoints = [];

      function renderGeometry() {
        previewLayer.clearLayers();
        if (!currentPoints || currentPoints.length === 0) return;

        var latlngs = currentPoints.map(function(p) { return [p.latitude, p.longitude]; });

        if (currentType === 'Point') {
          var p = latlngs[0];
          L.circleMarker(p, {
            radius: 9,
            color: '#ffffff',
            weight: 3,
            fillColor: '#10B981',
            fillOpacity: 1
          }).addTo(previewLayer);
        } else if (currentType === 'Polyline') {
          if (latlngs.length >= 2) {
            L.polyline(latlngs, {
              color: '#0D9488',
              weight: 4,
              opacity: 0.95
            }).addTo(previewLayer);
          }
          latlngs.forEach(function(pt, idx) {
            L.circleMarker(pt, {
              radius: idx === 0 ? 7 : 5,
              color: '#ffffff',
              weight: 2,
              fillColor: idx === 0 ? '#10B981' : '#0F766E',
              fillOpacity: 1
            }).addTo(previewLayer);
          });
        } else if (currentType === 'Polygon') {
          if (latlngs.length >= 3) {
            L.polygon(latlngs, {
              color: '#0D9488',
              weight: 3,
              fillColor: '#10B981',
              fillOpacity: 0.28
            }).addTo(previewLayer);
          } else if (latlngs.length === 2) {
            L.polyline(latlngs, {
              color: '#0D9488',
              weight: 3,
              dashArray: '6 4'
            }).addTo(previewLayer);
          }
          latlngs.forEach(function(pt) {
            L.circleMarker(pt, {
              radius: 5,
              color: '#ffffff',
              weight: 2,
              fillColor: '#10B981',
              fillOpacity: 1
            }).addTo(previewLayer);
          });
        }
      }

      map.on('click', function(e) {
        postToHost({
          type: 'TAP_POINT',
          point: {
            latitude: e.latlng.lat,
            longitude: e.latlng.lng
          }
        });
      });

      function handleMessage(raw) {
        var data = raw;
        if (typeof raw === 'string') {
          try { data = JSON.parse(raw); } catch (e) { return; }
        }
        if (!data || !data.type) return;

        if (data.type === 'UPDATE_STATE') {
          currentType = data.geometryType || 'Point';
          currentPoints = data.points || [];
          renderGeometry();
        } else if (data.type === 'SET_CENTER' && data.center) {
          map.setView([data.center.latitude, data.center.longitude], data.center.zoom || 14);
        }
      }

      window.addEventListener('message', function(e) { handleMessage(e.data); });
      document.addEventListener('message', function(e) { handleMessage(e.data); });

      setTimeout(function() {
        map.invalidateSize({ animate: false });
        postToHost({ type: 'PICKER_READY' });
      }, 200);
      setTimeout(function() { map.invalidateSize({ animate: false }); }, 600);
    })();
  </script>
</body>
</html>`;
}

export function GeometryPickerMap({
  geometryType,
  points,
  center = null,
  onAddPoint,
}: GeometryPickerMapProps) {
  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);

  const html = useMemo(() => buildPickerHtml(), []);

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
        if (msg.type === 'PICKER_READY') {
          setReady(true);
        } else if (msg.type === 'TAP_POINT' && msg.point) {
          onAddPoint(msg.point as LatLngPoint);
        }
      } catch {
        // Ignore unrelated postMessage events
      }
    },
    [onAddPoint]
  );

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
    if (!ready) return;
    sendToMap({
      type: 'UPDATE_STATE',
      geometryType,
      points,
    });
  }, [ready, geometryType, points, sendToMap]);

  useEffect(() => {
    if (!ready || !center) return;
    sendToMap({
      type: 'SET_CENTER',
      center,
    });
  }, [ready, center, sendToMap]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <iframe
          ref={iframeRef}
          srcDoc={html}
          title="Geometry Picker Map"
          style={{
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
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 230,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#E2E8F0',
  },
  webview: {
    flex: 1,
    backgroundColor: '#E2E8F0',
  },
});
