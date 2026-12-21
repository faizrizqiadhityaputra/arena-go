import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import * as Location from 'expo-location';
import { subscribeFeatures } from '@/lib/features';
import { ArenaFeature, UserCoordinate } from '@/types/arena';

interface ArenaContextValue {
  features: ArenaFeature[];
  loading: boolean;
  error: string | null;
  userLocation: UserCoordinate | null;
  locating: boolean;
  refreshLocation: () => Promise<UserCoordinate | null>;
  focusedFeatureId: string | null;
  setFocusedFeatureId: (id: string | null) => void;
  routeTargetId: string | null;
  setRouteTargetId: (id: string | null) => void;
  pickedCoordinate: UserCoordinate | null;
  setPickedCoordinate: (coord: UserCoordinate | null) => void;
}

const ArenaContext = createContext<ArenaContextValue | undefined>(undefined);

export function ArenaProvider({ children }: { children: React.ReactNode }) {
  const [features, setFeatures] = useState<ArenaFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<UserCoordinate | null>(null);
  const [locating, setLocating] = useState(false);
  const [focusedFeatureId, setFocusedFeatureId] = useState<string | null>(null);
  const [routeTargetId, setRouteTargetId] = useState<string | null>(null);
  const [pickedCoordinate, setPickedCoordinate] = useState<UserCoordinate | null>(
    null
  );

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeFeatures(
      (data) => {
        setFeatures(data);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Gagal memuat data dari Cloud Firestore.');
        setLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  const refreshLocation = useCallback(async (): Promise<UserCoordinate | null> => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocating(false);
        return null;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coord: UserCoordinate = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
      setUserLocation(coord);
      return coord;
    } catch (err) {
      console.warn('Location error:', err);
      return null;
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  return (
    <ArenaContext.Provider
      value={{
        features,
        loading,
        error,
        userLocation,
        locating,
        refreshLocation,
        focusedFeatureId,
        setFocusedFeatureId,
        routeTargetId,
        setRouteTargetId,
        pickedCoordinate,
        setPickedCoordinate,
      }}>
      {children}
    </ArenaContext.Provider>
  );
}

export function useArena() {
  const ctx = useContext(ArenaContext);
  if (!ctx) {
    throw new Error('useArena must be used inside ArenaProvider');
  }
  return ctx;
}
