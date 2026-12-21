export type FacilityCategory =
  | 'Stadion'
  | 'Lapangan Futsal'
  | 'Lapangan Basket'
  | 'GOR Badminton'
  | 'Taman Olahraga'
  | 'Kolam Renang'
  | 'Trek Lari'
  | 'Gym Outdoor';

export type GeometryType = 'Point' | 'Polyline' | 'Polygon';

export interface LatLngPoint {
  latitude: number;
  longitude: number;
}

export interface ArenaFeature {
  id: string;
  name: string;
  category: FacilityCategory;
  geometryType: GeometryType;
  coordinates?: LatLngPoint[];
  province: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  description: string;
  isPublic: boolean;
  openingHours: string;
  tarif?: string;
  kondisi?: string;
  rating: number;
  imageUrl?: string;
  foto_url?: string;
  user_id?: string;
  createdBy?: string;
  createdByName?: string;
  createdAt: string;
  updatedAt?: string;
}

export type NewArenaFeature = Omit<ArenaFeature, 'id' | 'createdAt' | 'updatedAt'>;

export const GEOMETRY_TYPES: GeometryType[] = ['Point', 'Polyline', 'Polygon'];

export const GEOMETRY_LABELS: Record<GeometryType, string> = {
  Point: 'Point',
  Polyline: 'Polyline',
  Polygon: 'Polygon',
};

export interface RouteSummary {
  destinationId: string;
  destinationName: string;
  distanceKm: number;
  durationMin: number;
}

export interface UserCoordinate {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
}

export const FACILITY_CATEGORIES: FacilityCategory[] = [
  'Stadion',
  'Lapangan Futsal',
  'Lapangan Basket',
  'GOR Badminton',
  'Taman Olahraga',
  'Kolam Renang',
  'Trek Lari',
  'Gym Outdoor',
];

export const CATEGORY_COLORS: Record<FacilityCategory, string> = {
  Stadion: '#0D9488',
  'Lapangan Futsal': '#16A34A',
  'Lapangan Basket': '#EA580C',
  'GOR Badminton': '#2563EB',
  'Taman Olahraga': '#059669',
  'Kolam Renang': '#0284C7',
  'Trek Lari': '#9333EA',
  'Gym Outdoor': '#DC2626',
};

export const CATEGORY_EMOJIS: Record<FacilityCategory, string> = {
  Stadion: '🏟️',
  'Lapangan Futsal': '⚽',
  'Lapangan Basket': '🏀',
  'GOR Badminton': '🏸',
  'Taman Olahraga': '🌳',
  'Kolam Renang': '🏊',
  'Trek Lari': '🏃',
  'Gym Outdoor': '💪',
};
