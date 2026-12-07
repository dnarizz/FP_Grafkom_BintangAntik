# Bintang Antik Sejahtera Showroom 3D — Multi-Booth Marmer & Onyx Campurdarat

Pengembangan lanjutan dari proyek *Bintang Antik Sejahtera 3D* menjadi **Showroom 3D Multi-Ruang** berbasis **Three.js (WebGL ES Modules)** tanpa *build step* untuk studi kasus UMKM kerajinan batu alam **Bintang Antik Sejahtera**, Kecamatan Campurdarat, Kabupaten Tulungagung.

## Fitur Utama Pengembangan

1. **5 Diorama Ruang Tematik, Masing-Masing 4 Produk (20 Produk Kerajinan):**
   - **Ruang Tamu:** Meja Kopi Monolit *(GLB)*, Lampu Backlit Onyx *(GLB)*, Stool & Meja Sisi Beralur *(GLB)*, serta Mangkuk Hias & Bola Marmer *(prosedural)*.
   - **Dapur & Kamar Mandi:** Wastafel Batu Alam, Cobek & Ulekan Batu Alam, Talenan & Serving Board Marmer, serta Mortar & Wadah Bumbu Marmer *(semua GLB)*.
   - **Galeri Museum:** Guci Onyx Klasik Tulungagung *(mendukung Backlit Onyx)*, Arca Padma Nusantara Marmer, Vas Bunga Marmer Beralur *(GLB)*, serta Relief Dinding Marmer Tiga Panel *(prosedural)*.
   - **Ruang Kerja:** Piagam Penghargaan Marmer *(prosedural + grafir real-time)*, Plakat / Vandel Marmer Custom *(GLB + grafir real-time)*, Set Asbak & Pen Holder Marmer *(GLB)*, serta Papan Nama Meja Marmer *(prosedural + grafir real-time)*.
   - **Taman Makam:** Batu Nisan Buku Terbuka Marmer *(grafir nama & tanggal real-time)*, Prasasti Peresmian Marmer *(grafir real-time)*, Bangku Taman Marmer *(prosedural)*, serta Panel Sampel Batu Kijing *(mengubah batunya ikut mengganti bingkai kijing makam)*.

2. **Pemilih Lantai Ruangan:**
   - Deretan cip batu bulat di kiri bawah layar (di luar panel Kontrol 3D) mengganti ubin lantai Ruang Tamu, Dapur & Kamar Mandi, Galeri Museum, dan Ruang Kerja ke Kawi Agung, Carrara Alpine, Nero Marquina, atau Onyx Putih. Pilihan disimpan per ruang. Deretan ini disembunyikan di Taman Makam karena ruang terbuka berumput.
   - Saat sebuah produk dipilih, deretan cip yang sama berganti fungsi menjadi pemilih material produk (Finishing Asli, Kawi Agung, Carrara, Nero Marquina, Onyx Putih, Calacatta Gold); pilihan batu tidak lagi ada di panel Kontrol 3D.

3. **Raycasting Highlight & Navigasi Kamera Fly-To:**
   - Arahkan kursor (*hover*) pada produk mana saja di dalam ruang untuk melihat pendar cincin highlight dan tooltip nama produk.
   - Klik produk untuk memindahkan kamera secara halus (*smooth lerp*) ke mode fokus, melihat detail kriya, dan mengustomisasi material tiap barang secara independen.

4. **Navigasi Ruang Minimalis:**
   - Ikon bulat abu-abu yang berdiri sendiri di sisi kiri layar (sofa, shower, vas, pena, nisan). Saat di-*hover* atau difokus, ikon melebar ke kanan dan nama ruang tersingkap seperti tirai. Ikon ruang yang sedang tampil berwarna biru.
   - Preset pencahayaan (Showroom, Nocturne, Senja Kuari) berupa ikon bulat serupa di sisi kanan layar, sejajar dengan ikon ruang, dan melebar ke kiri saat di-*hover*. Preset aktif berwarna biru.
   - Latar ruang berupa langit prosedural (`js/sky.js`) di atas lantai putih: biru polos dengan matahari dan awan untuk Showroom, biru lebih tua dengan matahari rendah keemasan untuk Senja Kuari, serta biru malam dengan bulan, bintang berkelip, dan awan redup untuk Nocturne. Semuanya digambar shader tanpa file gambar, hanya 3–4 *draw call*, dan berganti halus saat preset diganti.

## Cara Menjalankan (Zero Build Step)

Jalankan HTTP server lokal dari direktori `bintang-antik-sejahtera-showroom/`:

```bash
python -m http.server 8765
```

Lalu buka di browser modern:

```text
http://127.0.0.1:8765
```

## Struktur Direktori

```text
bintang-antik-sejahtera-showroom/
├── index.html
├── README.md
├── css/
│   └── styles.css
├── js/
│   ├── data.js              # Katalog 5 ruang, 20 produk, material, lantai & spesifikasi
│   ├── proceduralModels.js  # Generator geometri prosedural Three.js (5 produk prosedural + cadangan)
│   ├── boothBuilder.js      # Arsitektur 5 diorama ruang tematik
│   ├── materials.js         # Tekstur PBR Sobel, GLSL marmer, lantai & grafir multi-gaya
│   ├── scene.js             # Engine showroom, raycasting & kamera fly-to
│   └── app.js               # Pengikat antarmuka, navigasi ruang & pemilih lantai
└── assets/
    ├── models/              # Model produk Blender .glb bertekstur PBR (15 dipakai katalog)
    └── renders/             # Render studio Blender referensi
├── blender/                 # 17 file sumber .blend & skrip generator PBR Blender 5.2
```
