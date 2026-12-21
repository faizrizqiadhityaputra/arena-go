# ArenaGo: Aplikasi Mobile GIS Berbasis Crowdsourcing untuk Pemetaan Persebaran Fasilitas Olahraga, Lintasan Lari, dan Navigasi Rute di Indonesia

## a. Nama Produk
**ArenaGo**

## b. Deskripsi Produk
**ArenaGo** adalah aplikasi *mobile* berbasis Sistem Informasi Geografis (SIG) partisipatif (*crowdsourcing*) yang dirancang untuk memetakan, mengelola, dan mencari persebaran fasilitas olahraga (seperti stadion, GOR bulutangkis, lapangan futsal, dan basket), lintasan lari (*jogging track*), serta area penunjang seperti lahan parkir di seluruh wilayah Indonesia.

Fitur utama yang tersedia pada aplikasi ini meliputi:
- **Autentikasi & Keamanan Akses:** Sistem *Login* dan *Register* berbasis email/kata sandi dengan proteksi rute (*Auth Guard*).
- **Peta Eksplorasi Interaktif (`Explore` / `Map`):** Visualisasi persebaran fasilitas dalam 3 tipe geometri (**Point**, **Polyline**, dan **Polygon**) lengkap dengan filter kategori olahraga, pencarian nama fasilitas atau kota, serta kontrol *layer*.
- **Pelacakan GPS & Navigasi Rute:** Deteksi lokasi pengguna secara *real-time* dan navigasi rute menuju fasilitas olahraga pilihan menggunakan **Leaflet Routing Machine**.
- **Kontribusi Spasial (`Tambah Data`):** Input data spasial baru secara interaktif melalui peta mini (`GeometryPickerMap`) untuk menggambar titik, garis rute, maupun area poligon, dilengkapi dokumentasi foto dari kamera atau galeri perangkat.
- **Manajemen Data (`Data Saya`):** Fitur *Create, Read, Update, dan Delete* (CRUD) data fasilitas secara *real-time* yang terhubung langsung ke Cloud Firestore.

## c. Komponen Pembangun Produk
| Komponen | Teknologi / Pustaka |
| :--- | :--- |
| **Framework Mobile** | Expo (React Native) & Expo Router |
| **Bahasa Pemrograman** | TypeScript / JavaScript |
| **Pemetaan & Navigasi** | Leaflet, Leaflet Routing Machine, & `react-native-webview` |
| **Backend & Database** | Firebase Authentication (Email/Password) & Cloud Firestore (`arenago_features`) |
| **Sensor Perangkat** | `expo-location` (Geolocation GPS) & `expo-image-picker` (Kamera & Galeri) |
| **Desain UI/UX** | React Native `StyleSheet.create()` (Palet Deep Navy `#0F172A` & Sport Emerald `#10B981`) |

## d. Sumber Data
- **Basemap:** OpenStreetMap (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`)
- **Data Spasial Fasilitas:** Data primer hasil survei mandiri dan input partisipatif (*crowdsourcing*) pengguna yang tersimpan secara *real-time* pada koleksi **`arenago_features`** di Cloud Firestore (mencakup data geometri *Point*, *Polyline*, dan *Polygon*, atribut operasional, serta foto lapangan).

## e. Tangkapan Layar Komponen Penting Produk
> *Simpan tangkapan layar aplikasi ke dalam folder `assets/screenshots/` di repositori ini, lalu sesuaikan nama file di bawah:*

| Halaman Login & Register | Peta Eksplorasi & Filter (`Explore`) |
| :---: | :---: |
| ![Halaman Login](assets/screenshots/01-login.png) | ![Peta Explore](assets/screenshots/02-explore.png) |

| Form Tambah Data & Kamera (`Add`) | Kelola Data Saya (Edit & Hapus) |
| :---: | :---: |
| ![Tambah Data](assets/screenshots/03-tambah-data.png) | ![Data Saya](assets/screenshots/04-data-saya.png) |