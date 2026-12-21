import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, FEATURES_COLLECTION } from '@/lib/firebase';
import { ArenaFeature, NewArenaFeature } from '@/types/arena';

const featuresRef = collection(db, FEATURES_COLLECTION);

export function subscribeFeatures(
  onData: (features: ArenaFeature[]) => void,
  onError?: (error: Error) => void
) {
  const q = query(featuresRef, orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ArenaFeature[] = snapshot.docs.map((d) => {
        const data = d.data();
        const geometryType =
          data.geometryType === 'Polyline' || data.geometryType === 'Polygon'
            ? data.geometryType
            : 'Point';
        const rawCoords = Array.isArray(data.coordinates)
          ? data.coordinates
              .map((c: any) => ({
                latitude: Number(c?.latitude),
                longitude: Number(c?.longitude),
              }))
              .filter(
                (c: { latitude: number; longitude: number }) =>
                  !Number.isNaN(c.latitude) && !Number.isNaN(c.longitude)
              )
          : undefined;
        const photo = data.foto_url || data.imageUrl;
        const ownerId = data.user_id || data.createdBy;
        return {
          id: d.id,
          name: String(data.nama ?? data.name ?? ''),
          category: data.kategori ?? data.category ?? 'Stadion',
          geometryType,
          coordinates: rawCoords,
          province: String(data.province ?? ''),
          city: String(data.kota ?? data.city ?? ''),
          address: String(data.address ?? ''),
          latitude: Number(data.latitude ?? 0),
          longitude: Number(data.longitude ?? 0),
          description: String(data.deskripsi ?? data.description ?? ''),
          isPublic: Boolean(data.isPublic ?? true),
          openingHours: String(data.jam_operasional ?? data.openingHours ?? '06:00 - 22:00'),
          tarif: String(data.tarif ?? (data.isPublic === false ? 'Berbayar' : 'Gratis / Umum')),
          kondisi: String(data.kondisi ?? 'Baik'),
          rating: Number(data.rating ?? 4.5),
          imageUrl: photo ? String(photo) : undefined,
          foto_url: photo ? String(photo) : undefined,
          user_id: ownerId ? String(ownerId) : undefined,
          createdBy: ownerId ? String(ownerId) : undefined,
          createdByName: data.createdByName ? String(data.createdByName) : undefined,
          createdAt: String(data.createdAt ?? new Date().toISOString()),
          updatedAt: data.updatedAt ? String(data.updatedAt) : undefined,
        };
      });
      onData(items);
    },
    (err) => {
      console.warn('Firestore snapshot error:', err);
      onError?.(err);
    }
  );
}

export async function addFeature(input: NewArenaFeature): Promise<string> {
  const now = new Date().toISOString();
  const photo = input.foto_url || input.imageUrl;
  const ownerId = input.user_id || input.createdBy;
  const payload = {
    name: input.name.trim(),
    nama: input.name.trim(),
    category: input.category,
    kategori: input.category,
    geometryType: input.geometryType ?? 'Point',
    ...(input.coordinates && input.coordinates.length > 0
      ? { coordinates: input.coordinates }
      : {}),
    province: input.province.trim(),
    city: input.city.trim(),
    kota: input.city.trim(),
    address: input.address.trim(),
    latitude: Number(input.latitude),
    longitude: Number(input.longitude),
    description: input.description.trim(),
    deskripsi: input.description.trim(),
    isPublic: Boolean(input.isPublic),
    openingHours: input.openingHours.trim() || '06:00 - 22:00',
    jam_operasional: input.openingHours.trim() || '06:00 - 22:00',
    tarif: (input.tarif ?? (input.isPublic ? 'Gratis / Umum' : 'Berbayar')).trim(),
    kondisi: (input.kondisi ?? 'Baik').trim(),
    rating: Math.min(5, Math.max(1, Number(input.rating) || 4.5)),
    ...(photo ? { imageUrl: photo, foto_url: photo } : {}),
    ...(ownerId ? { createdBy: ownerId, user_id: ownerId } : {}),
    ...(input.createdByName ? { createdByName: input.createdByName } : {}),
    createdAt: now,
    updatedAt: now,
  };
  const docRef = await addDoc(featuresRef, payload);
  return docRef.id;
}

export async function updateFeature(
  id: string,
  updates: Partial<NewArenaFeature>
): Promise<void> {
  const ref = doc(db, FEATURES_COLLECTION, id);
  const cleaned: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };
  if (updates.name !== undefined) {
    cleaned.name = updates.name.trim();
    cleaned.nama = updates.name.trim();
  }
  if (updates.category !== undefined) {
    cleaned.category = updates.category;
    cleaned.kategori = updates.category;
  }
  if (updates.province !== undefined) cleaned.province = updates.province.trim();
  if (updates.city !== undefined) {
    cleaned.city = updates.city.trim();
    cleaned.kota = updates.city.trim();
  }
  if (updates.address !== undefined) cleaned.address = updates.address.trim();
  if (updates.latitude !== undefined) cleaned.latitude = Number(updates.latitude);
  if (updates.longitude !== undefined) cleaned.longitude = Number(updates.longitude);
  if (updates.description !== undefined) {
    cleaned.description = updates.description.trim();
    cleaned.deskripsi = updates.description.trim();
  }
  if (updates.isPublic !== undefined) cleaned.isPublic = Boolean(updates.isPublic);
  if (updates.openingHours !== undefined) {
    cleaned.openingHours = updates.openingHours.trim();
    cleaned.jam_operasional = updates.openingHours.trim();
  }
  if (updates.tarif !== undefined) cleaned.tarif = updates.tarif.trim();
  if (updates.kondisi !== undefined) cleaned.kondisi = updates.kondisi.trim();
  if (updates.rating !== undefined)
    cleaned.rating = Math.min(5, Math.max(1, Number(updates.rating)));
  if (updates.foto_url !== undefined || updates.imageUrl !== undefined) {
    const photo = updates.foto_url ?? updates.imageUrl;
    cleaned.foto_url = photo;
    cleaned.imageUrl = photo;
  }

  await updateDoc(ref, cleaned);
}

export async function deleteFeature(id: string): Promise<void> {
  const ref = doc(db, FEATURES_COLLECTION, id);
  await deleteDoc(ref);
}

export const SAMPLE_INDONESIA_FEATURES: NewArenaFeature[] = [
  {
    name: 'Stadion Utama Gelora Bung Karno',
    category: 'Stadion',
    geometryType: 'Point',
    province: 'DKI Jakarta',
    city: 'Jakarta Pusat',
    address: 'Jl. Pintu Satu Senayan, Gelora, Tanah Abang',
    latitude: -6.2183,
    longitude: 106.8026,
    description:
      'Kompleks olahraga ikonik nasional dengan lintasan lari ring road yang populer untuk jogging pagi dan sore bersama komunitas.',
    isPublic: true,
    openingHours: '05:00 - 22:00',
    rating: 4.9,
  },
  {
    name: 'Stadion Mandala Krida',
    category: 'Stadion',
    geometryType: 'Point',
    province: 'DI Yogyakarta',
    city: 'Yogyakarta',
    address: 'Jl. Kemuning No. 1, Semaki, Umbulharjo',
    latitude: -7.7959,
    longitude: 110.3849,
    description:
      'Stadion kebanggaan warga Yogyakarta dengan area lapangan luar yang sering digunakan untuk sepak bola, senam, dan jogging.',
    isPublic: true,
    openingHours: '05:30 - 21:00',
    rating: 4.6,
  },
  {
    name: 'GOR Pajajaran Bandung',
    category: 'GOR Badminton',
    geometryType: 'Point',
    province: 'Jawa Barat',
    city: 'Bandung',
    address: 'Jl. Pajajaran No. 37, Pasir Kaliki, Cicendo',
    latitude: -6.9062,
    longitude: 107.6012,
    description:
      'Pusat olahraga terpadu di pusat Kota Bandung dengan arena bulu tangkis, lapangan basket, dan area jogging.',
    isPublic: true,
    openingHours: '06:00 - 22:00',
    rating: 4.7,
  },
  {
    name: 'Stadion Gelora Bung Tomo',
    category: 'Stadion',
    geometryType: 'Point',
    province: 'Jawa Timur',
    city: 'Surabaya',
    address: 'Benowo, Pakal, Surabaya Barat',
    latitude: -7.2233,
    longitude: 112.6203,
    description:
      'Stadion berstandar internasional di Surabaya Barat lengkap dengan lapangan latihan dan area parkir luas.',
    isPublic: true,
    openingHours: '06:00 - 20:00',
    rating: 4.8,
  },
  {
    name: 'Lapangan Puputan Badung (I Gusti Ngurah Made Agung)',
    category: 'Taman Olahraga',
    geometryType: 'Polygon',
    coordinates: [
      { latitude: -8.6552, longitude: 115.2156 },
      { latitude: -8.6552, longitude: 115.2178 },
      { latitude: -8.6574, longitude: 115.2178 },
      { latitude: -8.6574, longitude: 115.2156 },
    ],
    province: 'Bali',
    city: 'Denpasar',
    address: 'Jl. Surapati, Dangin Puri, Denpasar Timur',
    latitude: -8.6563,
    longitude: 115.2167,
    description:
      'Ruang terbuka hijau favorit masyarakat Denpasar untuk lari, futsal komunitas, dan senam bersama di akhir pekan.',
    isPublic: true,
    openingHours: '05:00 - 22:00',
    rating: 4.7,
  },
  {
    name: 'Stadion Teladan Medan',
    category: 'Trek Lari',
    geometryType: 'Polyline',
    coordinates: [
      { latitude: 3.5618, longitude: 98.6922 },
      { latitude: 3.5625, longitude: 98.6931 },
      { latitude: 3.5633, longitude: 98.6938 },
      { latitude: 3.5629, longitude: 98.6946 },
    ],
    province: 'Sumatera Utara',
    city: 'Medan',
    address: 'Jl. Stadion No. 1, Teladan Barat, Medan Kota',
    latitude: 3.5625,
    longitude: 98.6931,
    description:
      'Fasilitas olahraga bersejarah di Kota Medan yang menjadi pusat latihan atletik dan aktivitas kebugaran warga.',
    isPublic: true,
    openingHours: '05:30 - 21:00',
    rating: 4.4,
  },
  {
    name: 'Lapangan Karebosi Makassar',
    category: 'Taman Olahraga',
    geometryType: 'Polygon',
    coordinates: [
      { latitude: -5.1332, longitude: 119.4128 },
      { latitude: -5.1332, longitude: 119.4150 },
      { latitude: -5.1352, longitude: 119.4150 },
      { latitude: -5.1352, longitude: 119.4128 },
    ],
    province: 'Sulawesi Selatan',
    city: 'Makassar',
    address: 'Jl. Jenderal Ahmad Yani, Baru, Ujung Pandang',
    latitude: -5.1342,
    longitude: 119.4139,
    description:
      'Ruang publik olahraga ikonik di jantung Makassar dengan lapangan bola, jogging track, basket, dan area kebugaran outdoor.',
    isPublic: true,
    openingHours: '05:00 - 22:00',
    rating: 4.6,
  },
  {
    name: 'Stadion Utama Palaran',
    category: 'Stadion',
    geometryType: 'Point',
    province: 'Kalimantan Timur',
    city: 'Samarinda',
    address: 'Jl. H. A. M. M. Rifaddin, Simpang Pasir, Palaran',
    latitude: -0.5797,
    longitude: 117.1319,
    description:
      'Kompleks stadion besar di Kalimantan Timur dengan sarana lintasan atletik dan kolam renang berstandar nasional.',
    isPublic: true,
    openingHours: '06:00 - 18:00',
    rating: 4.5,
  },
];

export async function seedIndonesiaFeatures(
  createdBy?: string,
  createdByName?: string
): Promise<number> {
  const existingSnap = await getDocs(featuresRef);
  const existingNames = new Set(
    existingSnap.docs.map((d) => String(d.data().name ?? '').toLowerCase())
  );

  const toInsert = SAMPLE_INDONESIA_FEATURES.filter(
    (item) => !existingNames.has(item.name.toLowerCase())
  );

  if (toInsert.length === 0) {
    return 0;
  }

  const batch = writeBatch(db);
  const now = new Date().toISOString();
  toInsert.forEach((item) => {
    const newDoc = doc(featuresRef);
    batch.set(newDoc, {
      ...item,
      ...(createdBy ? { createdBy } : {}),
      ...(createdByName ? { createdByName } : {}),
      createdAt: now,
      updatedAt: now,
    });
  });
  await batch.commit();
  return toInsert.length;
}
