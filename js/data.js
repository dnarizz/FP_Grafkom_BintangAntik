/**
 * Bintang Antik Sejahtera 3D Showroom — Katalog 5 Booth Tematik ala IKEA & 20 Produk Marmer/Onyx
 * Studi Kasus UMKM Kerajinan Batu Alam Campurdarat, Kabupaten Tulungagung
 */

export const BOOTHS = {
  'furnitur-lantai': {
    id: 'furnitur-lantai',
    code: 'B-01',
    name: 'Ruang Tamu',
    shortName: 'Ruang Tamu',
    icon: 'sofa',
    subtitle: 'Ruang tamu dengan meja kopi monolit, meja sisi, lampu onyx, dan mangkuk hias marmer',
    description:
      'Ruang tamu keluarga dengan sofa tiga dudukan, sepasang kursi berlengan, meja kopi marmer monolit, meja sisi beralur, lampu onyx di atas bufet, dan mangkuk hias marmer di tengah meja.',
    wallColor: '#4E6357',
    accentWallColor: '#A96146',
    floorColor: '#DFD4C3',
    wainscotColor: '#3C4D43',
    overviewCamera: {
      position: [2.95, 2.25, 3.30],
      target: [-0.05, 0.50, -0.15],
    },
    items: [
      { productId: 'coffee-table', position: [-0.14, 0.01, 0.2], rotationY: 0.0 },
      { productId: 'lampu-onyx', position: [-1.93, 0.44, -0.78], rotationY: 0.35 },
      { productId: 'side-table', position: [1.04, 0.0, -0.92], rotationY: 0.0 },
      { productId: 'mangkuk-hias', position: [-0.36, 0.43, 0.14], rotationY: 0.4 },
    ],
  },

  'dapur-sanitasi': {
    id: 'dapur-sanitasi',
    code: 'B-02',
    name: 'Dapur & Kamar Mandi',
    shortName: 'Dapur & Kamar Mandi',
    icon: 'shower',
    subtitle: 'Dapur bersih berdampingan dengan kamar mandi berwastafel batu alam',
    description:
      'Dapur dan kamar mandi yang dipisah dinding partisi berpintu geser, lengkap dengan meja counter walnut, sink, kulkas bawah counter, backsplash zellige, kloset, shower berkaca, cermin vanity, wastafel pahatan, cobek batu, talenan marmer, dan wadah bumbu.',
    wallColor: '#2F5258',
    accentWallColor: '#B87A61',
    floorColor: '#D0C2AC',
    wainscotColor: '#EDE6DA',
    overviewCamera: {
      position: [2.52, 2.02, 2.88],
      target: [-0.08, 0.78, -0.84],
    },
    items: [
      { productId: 'wastafel', position: [-1.34, 0.0, -1.51], rotationY: 0.0 },
      { productId: 'talenan-marmer', position: [0.7, 0.86, -1.3], rotationY: 0.5 },
      { productId: 'cobek-lumpang', position: [1.2, 0.86, -1.16], rotationY: -0.4 },
      { productId: 'wadah-bumbu', position: [1.39, 0.86, -1.6], rotationY: 0.6 },
    ],
  },

  'dekorasi-seni': {
    id: 'dekorasi-seni',
    code: 'B-03',
    name: 'Galeri Museum',
    shortName: 'Galeri Museum',
    icon: 'vase',
    subtitle: 'Galeri museum untuk guci onyx, arca batu, vas beralur, dan relief dinding',
    description:
      'Aula museum seni pahat berdinding burgundy & biru Prusia dengan relung lengkung bercahaya, rotunda pusat bertingkat, tali beludru, bangku galeri, dan relief marmer tiga panel di dinding samping.',
    wallColor: '#6B302E',
    accentWallColor: '#2C4050',
    floorColor: '#6A5645',
    wainscotColor: '#4F2220',
    overviewCamera: {
      position: [2.50, 2.08, 3.12],
      target: [0.0, 0.72, -0.32],
    },
    items: [
      { productId: 'guci-onyx', position: [-1.08, 0.5, -0.62], rotationY: 0.22 },
      { productId: 'patung-arca', position: [0.0, 0.48, -0.26], rotationY: 0.06 },
      { productId: 'vas-fluted', position: [1.16, 0.78, -0.52], rotationY: -0.24 },
      { productId: 'relief-dinding', position: [-2.125, 0.97, 0.08], rotationY: Math.PI / 2 },
    ],
  },

  'aksesoris-souvenir': {
    id: 'aksesoris-souvenir',
    code: 'B-04',
    name: 'Ruang Kerja',
    shortName: 'Ruang Kerja',
    icon: 'pen',
    subtitle: 'Ruang kerja direktur dengan plakat, piagam, papan nama, dan set meja marmer',
    description:
      'Ruang kerja direktur dengan meja walnut, laptop, lampu baca, set meja marmer, papan nama berukir di tepi meja, credenza untuk plakat penghargaan, dan piagam marmer di dinding samping.',
    wallColor: '#22423A',
    accentWallColor: '#9E683B',
    floorColor: '#DDD2C1',
    wainscotColor: '#19312B',
    overviewCamera: {
      position: [2.2, 2.05, 3.05],
      target: [-0.38, 0.72, -0.16],
    },
    items: [
      { productId: 'piagam-marmer', position: [-2.145, 1.18, 1.0], rotationY: Math.PI / 2 },
      { productId: 'plakat', position: [0.64, 0.82, -1.38], rotationY: -0.18 },
      { productId: 'set-meja-eksekutif', position: [0.42, 0.74, 0.28], rotationY: -0.22 },
      { productId: 'papan-nama', position: [-0.16, 0.74, 0.55], rotationY: 0.0 },
    ],
  },

  'nisan-prasasti': {
    id: 'nisan-prasasti',
    code: 'B-05',
    name: 'Taman Makam',
    shortName: 'Taman Makam',
    icon: 'nisan',
    subtitle: 'Taman makam terbuka dengan kijing, nisan buku, prasasti, dan bangku marmer',
    description:
      'Taman makam terbuka tanpa tembok: nisan buku menjadi kepala kijing bertabur kelopak kamboja, prasasti berdiri di atas tugu, bangku marmer untuk peziarah, dan panel sampel batu di halaman depan yang menentukan batu bingkai kijing.',
    openAir: true,
    wallColor: '#96604A',
    accentWallColor: '#566A5C',
    floorColor: '#4E7D3F',
    wainscotColor: '#774B39',
    overviewCamera: {
      position: [2.78, 2.16, 3.24],
      target: [0.02, 0.38, -0.04],
    },
    items: [
      { productId: 'nisan-buku', position: [-0.72, 0.08, -0.78], rotationY: 0.0 },
      { productId: 'prasasti-marmer', position: [0.55, 0.56, -1.25], rotationY: 0.0 },
      { productId: 'sampel-finishing', position: [1.72, 0.78, 1.16], rotationY: -0.35 },
      { productId: 'bangku-taman', position: [-1.92, 0.024, 1.0], rotationY: Math.PI / 2 },
    ],
  },
};

/** Floor stones offered in the UI for the indoor booths; 'bawaan' keeps each booth's own tiles. */
export const FLOOR_OPTIONS = [
  { id: 'bawaan', label: 'Bawaan' },
  { id: 'kawi-agung', label: 'Kawi Agung' },
  { id: 'carrara', label: 'Carrara' },
  { id: 'nero-marquina', label: 'Nero Marquina' },
  { id: 'onyx-madu', label: 'Onyx Putih' },
];

export const PRODUCTS = {
  /* ---------------------------- BOOTH 1: RUANG TAMU ---------------------------- */
  'coffee-table': {
    id: 'coffee-table',
    boothId: 'furnitur-lantai',
    source: 'glb',
    modelPath: './assets/models/coffee-table.glb',
    name: 'Meja Kopi Monolit',
    shortName: 'Coffee Table',
    category: 'Furnitur',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 120, d: 70, h: 42 },
    baseWeightKg: 68,
    basePriceIdr: 4850000,
    framingSize: 1.24,
    uvBaseRepeat: { x: 1.35, y: 1.35 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Daun meja marmer siluet oval-pill berbevel tebal 4 cm yang dipotong dari satu lempeng utuh, bertumpu pada kaki pedestal beralur dengan inlay kuningan.',
    carvingNote:
      'Dimulai dari blok marmer 130×80×50 cm, dipotong gergaji diamond, dibentuk profil bevel oval, lalu dipoles 7 tahap grit hingga kilap cermin.',
    meshes: {
      mainStone: ['tabletop'],
      secondaryStone: ['base_frame'],
      accentMetal: ['brass_inlay'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [1.22, 0.78, 1.32], targetY: 0.24 },
  },

  'lampu-onyx': {
    id: 'lampu-onyx',
    boothId: 'furnitur-lantai',
    source: 'glb',
    modelPath: './assets/models/lampu-onyx.glb',
    name: 'Lampu Backlit Onyx',
    shortName: 'Lampu Onyx',
    category: 'Pencahayaan',
    nativeStone: 'onyx-madu',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 24, d: 24, h: 44 },
    baseWeightKg: 11.5,
    basePriceIdr: 1450000,
    framingSize: 0.58,
    uvBaseRepeat: { x: 1.15, y: 1.15 },
    supportsBacklight: true,
    supportsEngraving: false,
    craftStory:
      'Silinder batu onyx yang dibubut berongga dengan dinding setebal 1,2 cm agar cahaya bohlam hangat menembus serat mineral berlapis alami.',
    carvingNote:
      'Bongkahan onyx dilubangi dengan mesin bor inti (core drill), dibubut beralur di luar, lalu dipasang inti lampu LED hangat ber-dudukan kuningan.',
    meshes: {
      mainStone: ['onyx_body'],
      secondaryStone: [],
      accentMetal: ['lamp_base_metal'],
      emissiveCore: ['inner_core'],
      plaqueFace: [],
    },
    focusOffset: { position: [0.82, 0.46, 0.92], targetY: 0.28 },
  },

  'side-table': {
    id: 'side-table',
    boothId: 'furnitur-lantai',
    source: 'glb',
    modelPath: './assets/models/side-table.glb',
    name: 'Stool & Meja Sisi Beralur',
    shortName: 'Side Table',
    category: 'Furnitur',
    nativeStone: 'carrara',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 44, d: 44, h: 52 },
    baseWeightKg: 34,
    basePriceIdr: 1850000,
    framingSize: 0.60,
    uvBaseRepeat: { x: 1.25, y: 1.25 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Meja sisi sekaligus stool silinder pejal dengan pahatan alur vertikal (fluted) dan cincin kuningan pemisah antara lempeng atas dan kolom kaki.',
    carvingNote:
      'Kolom batu dibubut bulat simetris kemudian dikikis profil galur satu per satu menggunakan mata router intan sebelum dipoles.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.86, 0.56, 0.96], targetY: 0.28 },
  },

  'mangkuk-hias': {
    id: 'mangkuk-hias',
    boothId: 'furnitur-lantai',
    source: 'procedural',
    name: 'Mangkuk Hias & Bola Marmer',
    shortName: 'Mangkuk Hias',
    category: 'Dekorasi Meja',
    nativeStone: 'carrara',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 34, d: 34, h: 12 },
    baseWeightKg: 5.2,
    basePriceIdr: 425000,
    framingSize: 0.5,
    uvBaseRepeat: { x: 1.2, y: 1.2 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Mangkuk saji lebar bertepi tipis dengan kaki cincin kuningan, berisi tiga bola marmer poles sebagai hiasan tengah meja tamu.',
    carvingNote:
      'Mangkuk dibubut dari satu bongkah marmer lalu dikerok bagian dalamnya; bola hiasan digerinda bulat dan dipoles bertahap hingga mengilap.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.52, 0.42, 0.6], targetY: 0.06 },
  },

  /* ------------------------ BOOTH 2: DAPUR & KAMAR MANDI ----------------------- */
  wastafel: {
    id: 'wastafel',
    boothId: 'dapur-sanitasi',
    source: 'glb',
    modelPath: './assets/models/wastafel-batu.glb',
    name: 'Wastafel Batu Alam',
    shortName: 'Wastafel',
    category: 'Sanitasi',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 78, d: 52, h: 86 },
    baseWeightKg: 54,
    basePriceIdr: 3600000,
    framingSize: 1.06,
    uvBaseRepeat: { x: 1.2, y: 1.2 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Wastafel vessel pahatan organik berbibir halus yang banyak dipesan vila dan hotel resort, dipadukan kabinet arsitektural serta keran lengkung logam.',
    carvingNote:
      'Batu utuh dicekungkan bagian tengahnya menggunakan pahat dan gerinda mangkuk berlapis intan, kemudian diberi lubang pembuangan standar.',
    meshes: {
      mainStone: ['basin_stone'],
      secondaryStone: ['vanity_base'],
      accentMetal: ['faucet_metal', 'drain_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [1.12, 0.96, 1.34], targetY: 0.56 },
  },

  'cobek-lumpang': {
    id: 'cobek-lumpang',
    boothId: 'dapur-sanitasi',
    source: 'glb',
    modelPath: './assets/models/cobek-lumpang.glb',
    name: 'Cobek & Ulekan Batu Alam',
    shortName: 'Cobek Batu',
    category: 'Barang Dapur',
    nativeStone: 'nero-marquina',
    defaultStone: 'asli',
    defaultAccent: 'stone',
    dimensions: { w: 34, d: 34, h: 14 },
    baseWeightKg: 8.4,
    basePriceIdr: 385000,
    framingSize: 0.44,
    uvBaseRepeat: { x: 1.3, y: 1.3 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Peralatan dapur tradisional khas Tulungagung dari batu padat anti-rontok. Cekungan dalam bertekstur halus-kesat ideal untuk mengulek bumbu.',
    carvingNote:
      'Bongkahan batu dibubut bulat dan dikikis cekungan mangkuknya bersama pasangan ulekan ergonomis tanpa sambungan lem.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: [],
      accentMetal: [],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.56, 0.42, 0.62], targetY: 0.10 },
  },

  'talenan-marmer': {
    id: 'talenan-marmer',
    boothId: 'dapur-sanitasi',
    source: 'glb',
    modelPath: './assets/models/talenan-marmer.glb',
    name: 'Talenan & Serving Board Marmer',
    shortName: 'Talenan Marmer',
    category: 'Barang Dapur',
    nativeStone: 'carrara',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 42, d: 28, h: 3 },
    baseWeightKg: 4.8,
    basePriceIdr: 420000,
    framingSize: 0.48,
    uvBaseRepeat: { x: 1.15, y: 1.15 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Papan saji pastry dan talenan marmer ber-handle ergonomis dengan strip inlay kuningan. Permukaan batu yang dingin alami menjaga adonan tetap stabil.',
    carvingNote:
      'Lempengan marmer 2,5 cm dipotong pola lengkung handle, dibuat lubang gantung dan alur inlay, lalu dipoles food-safe.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: [],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.54, 0.46, 0.58], targetY: 0.06 },
  },

  'wadah-bumbu': {
    id: 'wadah-bumbu',
    boothId: 'dapur-sanitasi',
    source: 'glb',
    modelPath: './assets/models/wadah-bumbu.glb',
    name: 'Mortar & Wadah Bumbu Marmer',
    shortName: 'Wadah Bumbu',
    category: 'Barang Dapur',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 18, d: 18, h: 20 },
    baseWeightKg: 3.6,
    basePriceIdr: 295000,
    framingSize: 0.34,
    uvBaseRepeat: { x: 1.1, y: 1.1 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Lumpang mini sekaligus wadah simpan rempah dari marmer padat dengan tutup berknop kuningan untuk menjaga aroma bumbu dapur tetap kering.',
    carvingNote:
      'Silinder marmer dibubut halus bagian luar dan dikikis rongga dalam, dipasangkan tutup presisi dengan knop logam.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: [],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.48, 0.36, 0.54], targetY: 0.14 },
  },

  /* --------------------------- BOOTH 3: GALERI MUSEUM -------------------------- */
  'guci-onyx': {
    id: 'guci-onyx',
    boothId: 'dekorasi-seni',
    source: 'glb',
    modelPath: './assets/models/guci-onyx.glb',
    name: 'Guci Onyx Klasik Tulungagung',
    shortName: 'Guci Onyx',
    category: 'Guci',
    nativeStone: 'onyx-madu',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 34, d: 34, h: 68 },
    baseWeightKg: 18.5,
    basePriceIdr: 2450000,
    framingSize: 0.78,
    uvBaseRepeat: { x: 1.2, y: 1.2 },
    supportsBacklight: true,
    supportsEngraving: false,
    craftStory:
      'Ikon kerajinan Campurdarat: guci perut lebar berleher ramping dan tutup mahkota dari onyx berlapis yang memancarkan gradasi hangat saat tersorot cahaya.',
    carvingNote:
      'Bongkahan onyx besar dibentuk lewat mesin bubut batu tradisional dengan kikisan berlapis hingga mendapatkan lengkung klasik simetris.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: [],
      accentMetal: ['accent_metal'],
      emissiveCore: ['emissive_core'],
      plaqueFace: [],
    },
    focusOffset: { position: [0.92, 0.54, 1.05], targetY: 0.38 },
  },

  'patung-arca': {
    id: 'patung-arca',
    boothId: 'dekorasi-seni',
    source: 'glb',
    modelPath: './assets/models/patung-arca.glb',
    name: 'Arca Padma Nusantara Marmer',
    shortName: 'Arca Padma',
    category: 'Patung',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 30, d: 26, h: 64 },
    baseWeightKg: 26.0,
    basePriceIdr: 3250000,
    framingSize: 0.78,
    uvBaseRepeat: { x: 1.25, y: 1.25 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Arca figur meditasi bermahkota Makuta di atas singgasana teratai ganda (padmasana) dengan relung prabhamandala gunungan dan mutiara api kuningan—ikon keahlian pahat tradisional Campurdarat.',
    carvingNote:
      'Dipahat dari satu blok marmer solid: membentuk kelopak teratai bertingkat, figur duduk bersila dengan detail lipatan jubah, serta sandaran gunungan berprofil bevel halus.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.92, 0.54, 1.06], targetY: 0.38 },
  },

  'vas-fluted': {
    id: 'vas-fluted',
    boothId: 'dekorasi-seni',
    source: 'glb',
    modelPath: './assets/models/vas-fluted.glb',
    name: 'Vas Bunga Marmer Beralur',
    shortName: 'Vas Marmer',
    category: 'Vas',
    nativeStone: 'carrara',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 22, d: 22, h: 42 },
    baseWeightKg: 9.2,
    basePriceIdr: 890000,
    framingSize: 0.62,
    uvBaseRepeat: { x: 1.2, y: 1.2 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Vas bunga kontemporer dengan 16 alur rusuk vertikal dan kerah cincin kuningan di bagian leher untuk memberi kesan sejuk pada sudut ruang tamu.',
    carvingNote:
      'Tabung batu marmer dilubangi bagian tengahnya untuk air bunga, kemudian sisi luarnya diukir galur seragam dan dipoles halus.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.76, 0.44, 0.88], targetY: 0.30 },
  },

  /* ---------------------------- BOOTH 4: RUANG KERJA --------------------------- */
  'relief-dinding': {
    id: 'relief-dinding',
    boothId: 'dekorasi-seni',
    source: 'procedural',
    name: 'Relief Dinding Marmer Tiga Panel',
    shortName: 'Relief Dinding',
    category: 'Relief & Panel',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 148, d: 5, h: 90 },
    baseWeightKg: 96,
    basePriceIdr: 7800000,
    framingSize: 1.48,
    uvBaseRepeat: { x: 1.3, y: 1.3 },
    supportsBacklight: false,
    supportsEngraving: false,
    wallMounted: true,
    craftStory:
      'Relief dinding tiga panel: dua medali bunga teratai mengapit panel tengah bermotif gunungan, dibingkai kayu walnut dan list kuningan untuk lobi, masjid, maupun ruang galeri.',
    carvingNote:
      'Tiap panel dipahat timbul dari lempeng marmer setebal 5 cm; latar diturunkan dengan pahat datar, motif dihaluskan amplas, lalu panel dipasang pada rangka walnut.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [1.7, 0.18, 0.32], targetY: 0.45 },
  },

  'piagam-marmer': {
    id: 'piagam-marmer',
    boothId: 'aksesoris-souvenir',
    source: 'procedural',
    name: 'Piagam Penghargaan Marmer',
    shortName: 'Piagam',
    category: 'Piagam & Plakat',
    nativeStone: 'carrara',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 60, d: 4, h: 45 },
    baseWeightKg: 9.5,
    basePriceIdr: 1250000,
    framingSize: 0.66,
    uvBaseRepeat: { x: 1.0, y: 1.0 },
    supportsBacklight: false,
    supportsEngraving: true,
    wallMounted: true,
    engravingDefaults: {
      title: 'PIAGAM PENGHARGAAN',
      name: 'Dr. Hendra Wijaya',
      sub: 'UMKM Kriya Batu Teladan · Kabupaten Tulungagung 2026',
      color: 'gold',
      style: 'piagam',
    },
    craftStory:
      'Piagam lempeng marmer berbingkai kuningan untuk penghargaan instansi, wisuda, atau ulang tahun perusahaan, dipajang di dinding seperti piagam kertas berbingkai namun awet seumur hidup.',
    carvingNote:
      'Lempeng marmer 2 cm dikalibrasi rata, teks dan ornamen digrafir laser lalu diisi tinta emas, kemudian dipasang pada bingkai kuningan bergantungan dinding.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: ['plaque_face'],
    },
    focusOffset: { position: [1.05, 0.08, 0.06], targetY: 0.22 },
  },

  plakat: {
    id: 'plakat',
    boothId: 'aksesoris-souvenir',
    source: 'glb',
    modelPath: './assets/models/plakat-marmer.glb',
    name: 'Plakat / Vandel Marmer Custom',
    shortName: 'Plakat Custom',
    category: 'Plakat & Vandel',
    nativeStone: 'nero-marquina',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 22, d: 8, h: 28 },
    baseWeightKg: 6.2,
    basePriceIdr: 550000,
    framingSize: 0.66,
    uvBaseRepeat: { x: 1.0, y: 1.0 },
    supportsBacklight: false,
    supportsEngraving: true,
    engravingDefaults: {
      title: 'PENGHARGAAN',
      name: 'Dr. Hendra Wijaya',
      sub: 'Campurdarat, Tulungagung',
      color: 'gold',
      style: 'plakat',
    },
    craftStory:
      'Plakat marmer segi delapan berundak untuk kenang-kenangan seminar, wisuda, dan kunjungan instansi dengan bidang grafir teks real-time.',
    carvingNote:
      'Lempeng marmer dipotong bentuk oktagon berbevel, disatukan dengan alas bertingkat, lalu diukir huruf dan diisi cat tinta emas/obsidian.',
    meshes: {
      mainStone: ['plaque_stone', 'plaque_base'],
      secondaryStone: [],
      accentMetal: ['brass_accent'],
      emissiveCore: [],
      plaqueFace: ['plaque_face'],
    },
    focusOffset: { position: [0.32, 0.36, 0.86], targetY: 0.26 },
  },

  'set-meja-eksekutif': {
    id: 'set-meja-eksekutif',
    boothId: 'aksesoris-souvenir',
    source: 'glb',
    modelPath: './assets/models/set-meja-eksekutif.glb',
    name: 'Set Asbak & Pen Holder Marmer',
    shortName: 'Set Meja',
    category: 'Aksesoris Meja',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 28, d: 18, h: 14 },
    baseWeightKg: 4.1,
    basePriceIdr: 460000,
    framingSize: 0.56,
    uvBaseRepeat: { x: 1.15, y: 1.15 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Set souvenir meja kerja khas Tulungagung terdiri dari alas baki marmer, tabung pen holder berbibir kuningan, dan asbak segi delapan berlekuk.',
    carvingNote:
      'Tiga komponen dibentuk dari satu bongkahan batu seragam agar pola urat mineral menyatu selaras di atas meja kerja.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.62, 0.42, 0.68], targetY: 0.14 },
  },

  'papan-nama': {
    id: 'papan-nama',
    boothId: 'aksesoris-souvenir',
    source: 'procedural',
    name: 'Papan Nama Meja Marmer',
    shortName: 'Papan Nama',
    category: 'Aksesoris Meja',
    nativeStone: 'nero-marquina',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 30, d: 7, h: 9 },
    baseWeightKg: 1.6,
    basePriceIdr: 285000,
    framingSize: 0.42,
    uvBaseRepeat: { x: 1.0, y: 1.0 },
    supportsBacklight: false,
    supportsEngraving: true,
    engravingDefaults: {
      title: 'DIREKTUR UTAMA',
      name: 'Dr. Hendra Wijaya',
      sub: '',
      color: 'gold',
      style: 'papan',
    },
    craftStory:
      'Papan nama meja berbentuk prisma miring dengan alas kuningan, menghadap tamu di tepi meja kerja dan menampilkan nama serta jabatan yang digrafir.',
    carvingNote:
      'Balok marmer dipotong miring 70°, bidang depan dipoles cermin, lalu nama dan jabatan digrafir dan diisi tinta emas.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: [],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: ['plaque_face'],
    },
    focusOffset: { position: [0.12, 0.26, 0.62], targetY: 0.05 },
  },

  /* ---------------------------- BOOTH 5: TAMAN MAKAM --------------------------- */
  'nisan-buku': {
    id: 'nisan-buku',
    boothId: 'nisan-prasasti',
    source: 'glb',
    modelPath: './assets/models/nisan-buku.glb',
    name: 'Batu Nisan Buku Terbuka Marmer',
    shortName: 'Nisan Buku',
    category: 'Nisan & Kijing',
    nativeStone: 'nero-marquina',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 60, d: 45, h: 52 },
    baseWeightKg: 48.0,
    basePriceIdr: 1950000,
    framingSize: 0.86,
    uvBaseRepeat: { x: 1.2, y: 1.2 },
    supportsBacklight: false,
    supportsEngraving: true,
    engravingDefaults: {
      title: 'INNA LILLAHI WA INNA ILAIHI RAJIUN',
      name: 'Alm. H. Slamet Raharjo',
      sub: 'Lahir: 12 Mei 1948 · Wafat: 04 Nov 2025',
      color: 'gold',
      style: 'nisan',
    },
    craftStory:
      'Produk unggulan legendaris Campurdarat: batu nisan model buku terbuka di atas alas undak dua tingkat tahan cuaca, mendukung pratinjau grafir nama & tanggal secara langsung.',
    carvingNote:
      'Bongkahan marmer/granit solid dibentuk miring 32° dengan lekukan punggung buku, dihaluskan tahan hujan, lalu diukir pahat dalam berisi tinta emas.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: ['plaque_face'],
    },
    focusOffset: { position: [0.48, 0.72, 1.08], targetY: 0.28 },
  },

  'prasasti-marmer': {
    id: 'prasasti-marmer',
    boothId: 'nisan-prasasti',
    source: 'glb',
    modelPath: './assets/models/prasasti-marmer.glb',
    name: 'Prasasti Peresmian Marmer',
    shortName: 'Prasasti',
    category: 'Prasasti',
    nativeStone: 'nero-marquina',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 50, d: 18, h: 68 },
    baseWeightKg: 32.0,
    basePriceIdr: 1650000,
    framingSize: 0.92,
    uvBaseRepeat: { x: 1.1, y: 1.1 },
    supportsBacklight: false,
    supportsEngraving: true,
    engravingDefaults: {
      title: 'PRASASTI PERESMIAN',
      name: 'Taman Makam Keluarga Besar Raharjo',
      sub: 'Campurdarat, Tulungagung · 2026',
      color: 'gold',
      style: 'prasasti',
    },
    craftStory:
      'Lempeng prasasti marmer tebal berbingkai pilar dan baut tutup kuningan untuk peresmian gedung, masjid, maupun monumen dengan grafir teks langsung.',
    carvingNote:
      'Slab marmer dipotong presisi, tepiannya dibevel 45°, diberi lubang pin kuningan sudut, lalu dilakukan etsa grafir dan pewarnaan tinta tahan UV.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: ['plaque_face'],
    },
    focusOffset: { position: [0.36, 0.56, 1.24], targetY: 0.44 },
  },

  'bangku-taman': {
    id: 'bangku-taman',
    boothId: 'nisan-prasasti',
    source: 'procedural',
    name: 'Bangku Taman Marmer',
    shortName: 'Bangku Taman',
    category: 'Furnitur Taman',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'stone',
    dimensions: { w: 120, d: 42, h: 45 },
    baseWeightKg: 160,
    basePriceIdr: 4200000,
    framingSize: 1.2,
    uvBaseRepeat: { x: 1.4, y: 1.4 },
    supportsBacklight: false,
    supportsEngraving: false,
    craftStory:
      'Bangku taman tanpa sandaran dari dudukan marmer tebal di atas dua kaki pejal, tahan hujan dan panas untuk taman makam, masjid, maupun halaman rumah.',
    carvingNote:
      'Dudukan dipotong dari slab 8 cm dengan tepi dibulatkan, kaki dibentuk dari balok pejal, lalu disambung pasak baja tahan karat dan dipoles honed agar tidak licin.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [1.25, 0.72, 0.55], targetY: 0.24 },
  },

  'sampel-finishing': {
    id: 'sampel-finishing',
    boothId: 'nisan-prasasti',
    source: 'glb',
    modelPath: './assets/models/sampel-finishing.glb',
    name: 'Panel Sampel Batu Kijing',
    shortName: 'Sampel Kijing',
    category: 'Lantai & Sampel',
    nativeStone: 'kawi-agung',
    defaultStone: 'asli',
    defaultAccent: 'brass',
    dimensions: { w: 58, d: 22, h: 44 },
    baseWeightKg: 14.0,
    basePriceIdr: 780000,
    framingSize: 0.54,
    uvBaseRepeat: { x: 1.1, y: 1.1 },
    supportsBacklight: false,
    supportsEngraving: false,
    syncGraveFrame: true,
    craftStory:
      'Rak berisi 3 lempeng sampel marmer untuk memilih batu bingkai kijing. Batu yang dipilih pada panel ini langsung dipasang pada bingkai kijing makam di sebelahnya.',
    carvingNote:
      'Potongan lempeng 30×30 cm diproses dengan tingkat grit berbeda agar klien dapat memeriksa pantulan cahaya secara langsung.',
    meshes: {
      mainStone: ['main_stone'],
      secondaryStone: ['secondary_stone'],
      accentMetal: ['accent_metal'],
      emissiveCore: [],
      plaqueFace: [],
    },
    focusOffset: { position: [0.58, 0.40, 0.72], targetY: 0.20 },
  },
};

export const STONES = {
  asli: {
    id: 'asli',
    name: 'Finishing Asli',
    origin: 'Tekstur PBR produk jadi',
    priceMultiplier: 1.0,
    weightMultiplier: 1.0,
    isTranslucent: false,
    isShader: false,
    isBaked: true,
    baseColorHex: '#E6DCCB',
    veinColorHex: '#8D6D47',
    attenuationColor: '#DFB684',
    attenuationDistance: 0.35,
  },
  'kawi-agung': {
    id: 'kawi-agung',
    name: 'Kawi Agung',
    origin: 'Campurdarat, Tulungagung',
    priceMultiplier: 1.0,
    weightMultiplier: 1.0,
    isTranslucent: false,
    isShader: false,
    baseColorHex: '#ECE2CF',
    veinColorHex: '#8D6D47',
    attenuationColor: '#DFB684',
    attenuationDistance: 0.35,
  },
  carrara: {
    id: 'carrara',
    name: 'Carrara Alpine',
    origin: 'Seri Putih Alabaster',
    priceMultiplier: 1.25,
    weightMultiplier: 1.02,
    isTranslucent: false,
    isShader: false,
    baseColorHex: '#EFF1F2',
    veinColorHex: '#878E96',
    attenuationColor: '#D6DCE2',
    attenuationDistance: 0.35,
  },
  'nero-marquina': {
    id: 'nero-marquina',
    name: 'Nero Marquina',
    origin: 'Seri Hitam Kalsit Tulungagung',
    priceMultiplier: 1.32,
    weightMultiplier: 1.06,
    isTranslucent: false,
    isShader: false,
    baseColorHex: '#181A1C',
    veinColorHex: '#EAE5DA',
    attenuationColor: '#4A4338',
    attenuationDistance: 0.25,
  },
  'onyx-madu': {
    id: 'onyx-madu',
    name: 'Onyx Putih',
    origin: 'Tambang Onyx Campurdarat',
    priceMultiplier: 1.45,
    weightMultiplier: 0.96,
    isTranslucent: true,
    isShader: false,
    baseColorHex: '#F1EBDF',
    veinColorHex: '#B8A07A',
    attenuationColor: '#F2E4C8',
    attenuationDistance: 0.22,
  },
  'glsl-procedural': {
    id: 'glsl-procedural',
    name: 'Calacatta Gold',
    origin: 'Pola urat shader GLSL real-time',
    priceMultiplier: 1.18,
    weightMultiplier: 1.0,
    isTranslucent: false,
    isShader: true,
    baseColorHex: '#F3F0EA',
    veinColorHex: '#6B6358',
    attenuationColor: '#E8DCC6',
    attenuationDistance: 0.3,
  },
};

export const FINISHES = {
  polished: {
    id: 'polished',
    label: 'Poles Kilap',
    roughness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.07,
  },
  honed: {
    id: 'honed',
    label: 'Honed Matte',
    roughness: 0.58,
    clearcoat: 0.0,
    clearcoatRoughness: 0.45,
  },
};

export const ACCENTS = {
  brass: {
    id: 'brass',
    label: 'Kuningan',
    color: '#C79A4B',
    metalness: 0.88,
    roughness: 0.26,
  },
  'matte-black': {
    id: 'matte-black',
    label: 'Hitam Matte',
    color: '#1E2022',
    metalness: 0.42,
    roughness: 0.54,
  },
  stone: {
    id: 'stone',
    label: 'Batu Senada',
    color: '#A79E90',
    metalness: 0.04,
    roughness: 0.62,
  },
};

export const LIGHTING_PRESETS = {
  gallery: {
    id: 'gallery',
    label: 'Showroom Hangat',
    exposure: 0.86,
    envIntensity: 0.52,
    hemiSky: '#FFEBD2',
    hemiGround: '#9E856A',
    hemiIntensity: 0.56,
    keyColor: '#FFDCB2',
    keyIntensity: 1.55,
    keyPosition: [2.8, 4.1, 2.8],
    fillColor: '#EBD3B4',
    fillIntensity: 0.42,
    fillPosition: [-2.6, 2.2, 2.2],
    rimColor: '#FFC98B',
    rimIntensity: 0.58,
    rimPosition: [-1.4, 3.0, -2.8],
    bgHex: '#F1ECE3',
  },
  nocturne: {
    id: 'nocturne',
    label: 'Nocturne Onyx',
    exposure: 0.84,
    envIntensity: 0.28,
    hemiSky: '#4A3C30',
    hemiGround: '#18130E',
    hemiIntensity: 0.24,
    keyColor: '#FFCA8A',
    keyIntensity: 1.05,
    keyPosition: [2.4, 3.8, 2.4],
    fillColor: '#7A624E',
    fillIntensity: 0.25,
    fillPosition: [-2.5, 1.8, 1.7],
    rimColor: '#D4924A',
    rimIntensity: 1.15,
    rimPosition: [-1.4, 2.5, -2.6],
    bgHex: '#151311',
  },
  'quarry-warm': {
    id: 'quarry-warm',
    label: 'Senja Kuari',
    exposure: 0.88,
    envIntensity: 0.48,
    hemiSky: '#FFE2BD',
    hemiGround: '#8B6D52',
    hemiIntensity: 0.48,
    keyColor: '#FFC47E',
    keyIntensity: 1.65,
    keyPosition: [3.2, 3.2, 2.4],
    fillColor: '#D9B68E',
    fillIntensity: 0.36,
    fillPosition: [-2.4, 2.0, 2.2],
    rimColor: '#F0A454',
    rimIntensity: 0.72,
    rimPosition: [-1.8, 2.6, -2.6],
    bgHex: '#EAE0D1',
  },
};

export const ENGRAVE_COLORS = {
  gold: {
    id: 'gold',
    primary: '#DFB459',
    highlight: '#F6DF9F',
    shadow: '#5D4010',
  },
  obsidian: {
    id: 'obsidian',
    primary: '#16181A',
    highlight: '#3D4145',
    shadow: '#050606',
  },
  chalk: {
    id: 'chalk',
    primary: '#F3F0E9',
    highlight: '#FFFFFF',
    shadow: '#8D877D',
  },
};

export function createDefaultProductState(productId) {
  const prod = PRODUCTS[productId] || PRODUCTS['coffee-table'];
  const eng = prod.engravingDefaults || {
    title: 'PENGHARGAAN',
    name: 'Dr. Hendra Wijaya',
    sub: 'Campurdarat, Tulungagung',
    color: 'gold',
    style: 'plakat',
  };

  return {
    product: prod.id,
    stone: prod.defaultStone || 'kawi-agung',
    finish: 'polished',
    accent: prod.defaultAccent || 'brass',
    scale: 1.0,
    wireframe: false,
    lampOn: prod.supportsBacklight,
    lampIntensity: prod.supportsBacklight ? 2.2 : 1.6,
    lampTemp: 2800,
    veinScale: 2.6,
    veinTurb: 1.35,
    baseColor: '#F3F0EA',
    veinColor: '#6B6358',
    plaqueTitle: eng.title,
    plaqueName: eng.name,
    plaqueSub: eng.sub,
    engraveColor: eng.color,
    engraveStyle: eng.style,
  };
}

/**
 * 'asli' keeps the product's baked GLB materials. Anything that needs a concrete
 * stone (price, weight, plaque background, kijing frame) reads the
 * product's native stone instead.
 */
export function resolveStoneId(productId, stoneId) {
  if (stoneId !== 'asli') return stoneId;
  const product = PRODUCTS[productId];
  return product?.nativeStone || 'kawi-agung';
}

export function computeSpecReadout(productId, stoneId, scale = 1.0) {
  const product = PRODUCTS[productId] || PRODUCTS['coffee-table'];
  const stone = STONES[resolveStoneId(productId, stoneId)] || STONES['kawi-agung'];

  const w = Math.max(1, Math.round(product.dimensions.w * scale));
  const d = Math.max(1, Math.round(product.dimensions.d * scale));
  const h = Math.max(1, Math.round(product.dimensions.h * scale));

  const massScale = Math.pow(scale, 2.4);
  const weightKg = product.baseWeightKg * stone.weightMultiplier * massScale;
  const formattedWeight =
    weightKg >= 20
      ? `${Math.round(weightKg)} kg`
      : weightKg >= 1
      ? `${weightKg.toFixed(1)} kg`
      : `${Math.round(weightKg * 1000)} gr`;

  const priceScale = Math.pow(scale, 1.5);
  const rawPrice = product.basePriceIdr * stone.priceMultiplier * priceScale;
  const step = rawPrice < 500000 ? 5000 : 25000;
  const roundedPrice = Math.round(rawPrice / step) * step;
  const unit = product.priceUnit ? ` ${product.priceUnit}` : '';
  const formattedPrice = `Rp ${roundedPrice.toLocaleString('id-ID')}${unit} (Ilustratif)`;

  return {
    productName: product.name,
    category: product.category,
    dimensions: `${w} × ${d} × ${h} cm`,
    weight: formattedWeight,
    price: formattedPrice,
    stoneOrigin: `${stone.name} · ${stone.origin}`,
  };
}
