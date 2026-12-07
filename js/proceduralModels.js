/**
 * Bintang Antik Sejahtera 3D Showroom — Procedural 3D Craft Models
 * 18 Authentic Campurdarat Tulungagung Marble & Onyx Crafts built with Three.js
 * LatheGeometry, ExtrudeGeometry, TubeGeometry, and custom UV mapping.
 */

import * as THREE from 'three';

function tagMesh(mesh, name) {
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Generates clean box-projected UVs for extruded or custom geometries
 * so procedural marble veins wrap naturally without stretching.
 */
function applyBoxUVs(geometry, scale = 1.6) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const uvs = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u, v;
    if (ny >= nx && ny >= nz) {
      u = x * scale + 0.5;
      v = z * scale + 0.5;
    } else if (nx >= ny && nx >= nz) {
      u = z * scale + 0.5;
      v = y * scale + 0.5;
    } else {
      u = x * scale + 0.5;
      v = y * scale + 0.5;
    }
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Flips V coordinate on PlaneGeometry so CanvasTexture(flipY=false) renders upright,
 * matching the UV convention exported by Blender for plakat-marmer.glb.
 */
function createEngravingPlane(width, height, segX = 1, segY = 1) {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, 1.0 - uv.getY(i));
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Helper to create a radially fluted cylinder/vase via LatheGeometry + cosine modulation.
 */
function createFlutedLathe(profilePoints, radialSegments = 96, flutes = 18, fluteDepth = 0.012, minY = 0.05, maxY = 0.95) {
  const geo = new THREE.LatheGeometry(profilePoints, radialSegments);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.004 && y >= minY && y <= maxY) {
      const t = Math.sin(((y - minY) / Math.max(0.001, maxY - minY)) * Math.PI);
      const angle = Math.atan2(z, x);
      const wave = Math.cos(angle * flutes) * fluteDepth * Math.pow(t, 0.35);
      const nextR = Math.max(0.004, r + wave);
      const ratio = nextR / r;
      pos.setX(i, x * ratio);
      pos.setZ(i, z * ratio);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/* 1. Side Table / Fluted Marble Stool                                        */
/* -------------------------------------------------------------------------- */
function buildSideTable() {
  const group = new THREE.Group();

  // Recessed shadow base
  const baseGeo = new THREE.CylinderGeometry(0.165, 0.175, 0.045, 48);
  const base = tagMesh(new THREE.Mesh(baseGeo), 'secondary_stone_base');
  base.position.y = 0.0225;
  group.add(base);

  // Fluted drum column
  const colProfile = [
    new THREE.Vector2(0.175, 0.045),
    new THREE.Vector2(0.185, 0.065),
    new THREE.Vector2(0.185, 0.415),
    new THREE.Vector2(0.172, 0.435),
  ];
  const colGeo = createFlutedLathe(colProfile, 96, 20, 0.009, 0.07, 0.41);
  const col = tagMesh(new THREE.Mesh(colGeo), 'main_stone_column');
  group.add(col);

  // Brass collar inlay ring
  const ringGeo = new THREE.CylinderGeometry(0.178, 0.178, 0.018, 64);
  const ring = tagMesh(new THREE.Mesh(ringGeo), 'accent_metal_collar');
  ring.position.y = 0.444;
  group.add(ring);

  // Thick beveled round marble tabletop
  const topProfile = [
    new THREE.Vector2(0.001, 0.453),
    new THREE.Vector2(0.205, 0.453),
    new THREE.Vector2(0.222, 0.466),
    new THREE.Vector2(0.224, 0.506),
    new THREE.Vector2(0.212, 0.520),
    new THREE.Vector2(0.001, 0.520),
  ];
  const topGeo = new THREE.LatheGeometry(topProfile, 64);
  const top = tagMesh(new THREE.Mesh(topGeo), 'main_stone_top');
  group.add(top);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 2. Lantai & Slab Marmer Bookmatch Display Rack                             */
/* -------------------------------------------------------------------------- */
function buildLantaiMarmer() {
  const group = new THREE.Group();

  // Architectural steel / dark frame stand
  const baseDeckGeo = applyBoxUVs(new THREE.BoxGeometry(1.16, 0.08, 0.42));
  const baseDeck = tagMesh(new THREE.Mesh(baseDeckGeo), 'secondary_stone_deck');
  baseDeck.position.set(0, 0.04, 0);
  group.add(baseDeck);

  // Left & right angled frame uprights + crossbar
  const uprightGeo = new THREE.BoxGeometry(0.036, 1.24, 0.045);
  for (const x of [-0.52, 0.52]) {
    const post = tagMesh(new THREE.Mesh(uprightGeo), 'accent_metal_post');
    post.position.set(x, 0.66, -0.06);
    post.rotation.x = -0.11;
    group.add(post);

    const rearLeg = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.72, 0.032)), 'accent_metal_leg');
    rearLeg.position.set(x, 0.36, -0.18);
    rearLeg.rotation.x = 0.32;
    group.add(rearLeg);
  }

  const topBar = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.032, 0.04)), 'accent_metal_bar');
  topBar.position.set(0, 1.26, -0.125);
  group.add(topBar);

  const lipBar = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.035, 0.06)), 'accent_metal_lip');
  lipBar.position.set(0, 0.14, 0.065);
  group.add(lipBar);

  // Twin large bookmatch marble slabs (beveled)
  const slabShape = new THREE.Shape();
  slabShape.moveTo(-0.24, 0);
  slabShape.lineTo(0.24, 0);
  slabShape.lineTo(0.24, 1.06);
  slabShape.lineTo(-0.24, 1.06);
  slabShape.closePath();

  const slabGeo = applyBoxUVs(
    new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
    1.1
  );

  const leftSlab = tagMesh(new THREE.Mesh(slabGeo), 'main_stone_slab_left');
  leftSlab.position.set(-0.255, 0.145, 0.015);
  leftSlab.rotation.x = -0.11;
  group.add(leftSlab);

  const rightSlab = tagMesh(new THREE.Mesh(slabGeo.clone()), 'main_stone_slab_right');
  rightSlab.position.set(0.255, 0.145, 0.015);
  rightSlab.rotation.x = -0.11;
  group.add(rightSlab);

  // Front sample floor tiles lying on the display deck (60x60 scale samples)
  const tileGeo = applyBoxUVs(new THREE.BoxGeometry(0.28, 0.024, 0.24), 2.2);
  for (let i = 0; i < 3; i++) {
    const tile = tagMesh(new THREE.Mesh(tileGeo), `main_stone_tile_${i}`);
    tile.position.set(-0.32 + i * 0.32, 0.095, 0.14);
    tile.rotation.x = 0.05;
    group.add(tile);
  }

  return group;
}

/* -------------------------------------------------------------------------- */
/* 3. Cobek & Ulekan Batu Alam (Dapur Tradisional Tulungagung)                */
/* -------------------------------------------------------------------------- */
function buildCobekLumpang() {
  const group = new THREE.Group();

  // Thick carved stone bowl profile (outer + inner cavity)
  const bowlProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.145, 0.018),
    new THREE.Vector2(0.168, 0.062),
    new THREE.Vector2(0.174, 0.102),
    new THREE.Vector2(0.166, 0.114),
    new THREE.Vector2(0.146, 0.112),
    new THREE.Vector2(0.132, 0.082),
    new THREE.Vector2(0.095, 0.044),
    new THREE.Vector2(0.045, 0.028),
    new THREE.Vector2(0.001, 0.024),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlProfile, 56);
  const bowl = tagMesh(new THREE.Mesh(bowlGeo), 'main_stone_cobek');
  group.add(bowl);

  // Sculpted ergonomic stone pestle (ulekan) resting inside the cobek
  const ulekanProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.032, 0.006),
    new THREE.Vector2(0.038, 0.032),
    new THREE.Vector2(0.028, 0.075),
    new THREE.Vector2(0.021, 0.130),
    new THREE.Vector2(0.024, 0.175),
    new THREE.Vector2(0.018, 0.198),
    new THREE.Vector2(0.001, 0.204),
  ];
  const ulekanGeo = new THREE.LatheGeometry(ulekanProfile, 36);
  const ulekan = tagMesh(new THREE.Mesh(ulekanGeo), 'main_stone_ulekan');
  ulekan.position.set(-0.02, 0.046, 0.02);
  ulekan.rotation.z = -1.16;
  ulekan.rotation.y = 0.42;
  group.add(ulekan);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 4. Talenan & Serving Board Marmer                                          */
/* -------------------------------------------------------------------------- */
function buildTalenanMarmer() {
  const group = new THREE.Group();

  // Rounded serving paddle silhouette with handle & hanging hole
  const shape = new THREE.Shape();
  shape.moveTo(-0.18, -0.11);
  shape.lineTo(0.11, -0.11);
  shape.quadraticCurveTo(0.15, -0.11, 0.15, -0.07);
  shape.quadraticCurveTo(0.15, -0.032, 0.19, -0.028);
  shape.lineTo(0.255, -0.026);
  shape.absarc(0.255, 0.0, 0.026, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(0.19, 0.028);
  shape.quadraticCurveTo(0.15, 0.032, 0.15, 0.07);
  shape.quadraticCurveTo(0.15, 0.11, 0.11, 0.11);
  shape.lineTo(-0.18, 0.11);
  shape.quadraticCurveTo(-0.215, 0.11, -0.215, 0.075);
  shape.lineTo(-0.215, -0.075);
  shape.quadraticCurveTo(-0.215, -0.11, -0.18, -0.11);

  const hole = new THREE.Path();
  hole.absarc(0.252, 0.0, 0.011, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const boardGeo = applyBoxUVs(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 24,
    }),
    2.2
  );
  boardGeo.rotateX(-Math.PI / 2);

  const board = tagMesh(new THREE.Mesh(boardGeo), 'main_stone_board');
  board.position.y = 0.004;
  group.add(board);

  // Brass inlay stripe across the marble board
  const inlayGeo = new THREE.BoxGeometry(0.012, 0.027, 0.218);
  const inlay = tagMesh(new THREE.Mesh(inlayGeo), 'accent_metal_inlay');
  inlay.position.set(0.055, 0.0155, 0);
  group.add(inlay);

  // Brass hanging ring on handle
  const ringGeo = new THREE.TorusGeometry(0.018, 0.003, 12, 32);
  ringGeo.rotateX(Math.PI / 2);
  const ring = tagMesh(new THREE.Mesh(ringGeo), 'accent_metal_ring');
  ring.position.set(0.276, 0.015, 0);
  group.add(ring);

  // Small leaning coaster plate paired beside the board
  const coasterGeo = new THREE.CylinderGeometry(0.056, 0.058, 0.014, 36);
  const coaster = tagMesh(new THREE.Mesh(coasterGeo), 'main_stone_coaster');
  coaster.position.set(-0.14, 0.04, -0.125);
  coaster.rotation.x = 0.95;
  group.add(coaster);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 5. Mortar & Wadah Bumbu Marmer                                             */
/* -------------------------------------------------------------------------- */
function buildWadahBumbu() {
  const group = new THREE.Group();

  // Turned stone spice jar body
  const jarProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.082, 0.022),
    new THREE.Vector2(0.088, 0.075),
    new THREE.Vector2(0.084, 0.135),
    new THREE.Vector2(0.076, 0.152),
    new THREE.Vector2(0.062, 0.152),
    new THREE.Vector2(0.060, 0.050),
    new THREE.Vector2(0.001, 0.042),
  ];
  const jar = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(jarProfile, 48)), 'main_stone_jar');
  group.add(jar);

  // Fitted beveled marble lid
  const lidProfile = [
    new THREE.Vector2(0.001, 0.150),
    new THREE.Vector2(0.079, 0.150),
    new THREE.Vector2(0.082, 0.162),
    new THREE.Vector2(0.068, 0.178),
    new THREE.Vector2(0.001, 0.184),
  ];
  const lid = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(lidProfile, 48)), 'main_stone_lid');
  group.add(lid);

  // Brass finial knob & collar ring
  const collar = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.004, 12, 48)), 'accent_metal_collar');
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.151;
  group.add(collar);

  const knobStem = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.016, 24)), 'accent_metal_stem');
  knobStem.position.y = 0.189;
  group.add(knobStem);

  const knobBall = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.017, 24, 18)), 'accent_metal_knob');
  knobBall.position.y = 0.205;
  group.add(knobBall);

  // Mini spice spoon resting on side
  const spoonHandle = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0035, 0.13, 16)), 'accent_metal_spoon');
  spoonHandle.position.set(0.115, 0.014, 0.02);
  spoonHandle.rotation.z = Math.PI / 2;
  spoonHandle.rotation.y = 0.45;
  group.add(spoonHandle);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 6. Guci Onyx Klasik Tulungagung                                            */
/* -------------------------------------------------------------------------- */
function buildGuciOnyx() {
  const group = new THREE.Group();

  // Classic wide-bellied Campurdarat urn silhouette
  const urnProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.115, 0.022),
    new THREE.Vector2(0.092, 0.055),
    new THREE.Vector2(0.118, 0.125),
    new THREE.Vector2(0.168, 0.255),
    new THREE.Vector2(0.182, 0.365),
    new THREE.Vector2(0.165, 0.455),
    new THREE.Vector2(0.110, 0.515),
    new THREE.Vector2(0.088, 0.560),
    new THREE.Vector2(0.104, 0.592),
    new THREE.Vector2(0.098, 0.605),
    new THREE.Vector2(0.074, 0.598),
    new THREE.Vector2(0.070, 0.540),
  ];
  const urn = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(urnProfile, 64)), 'main_stone_guci');
  group.add(urn);

  // Sculpted lotus-dome lid
  const lidProfile = [
    new THREE.Vector2(0.072, 0.596),
    new THREE.Vector2(0.102, 0.604),
    new THREE.Vector2(0.096, 0.630),
    new THREE.Vector2(0.064, 0.658),
    new THREE.Vector2(0.024, 0.680),
    new THREE.Vector2(0.001, 0.686),
  ];
  const lid = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(lidProfile, 48)), 'main_stone_lid');
  group.add(lid);

  // Brass foot band, neck collar & lotus crown finial
  const footRing = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.006, 12, 56)), 'accent_metal_foot');
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.022;
  group.add(footRing);

  const neckRing = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.091, 0.006, 12, 48)), 'accent_metal_neck');
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = 0.556;
  group.add(neckRing);

  const finial = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 18)), 'accent_metal_finial');
  finial.scale.set(1, 1.35, 1);
  finial.position.y = 0.706;
  group.add(finial);

  // Internal glowing core for backlit onyx mode
  const coreGeo = new THREE.CylinderGeometry(0.042, 0.052, 0.34, 24);
  const core = new THREE.Mesh(coreGeo);
  core.name = 'emissive_core_guci';
  core.position.y = 0.30;
  group.add(core);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 7. Vas Bunga Marmer Beralur (Fluted Vase)                                  */
/* -------------------------------------------------------------------------- */
function buildVasFluted() {
  const group = new THREE.Group();

  const vaseProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.092, 0.0),
    new THREE.Vector2(0.102, 0.032),
    new THREE.Vector2(0.118, 0.135),
    new THREE.Vector2(0.114, 0.255),
    new THREE.Vector2(0.088, 0.345),
    new THREE.Vector2(0.072, 0.405),
    new THREE.Vector2(0.082, 0.445),
    new THREE.Vector2(0.074, 0.455),
    new THREE.Vector2(0.058, 0.445),
    new THREE.Vector2(0.056, 0.340),
  ];
  const vaseGeo = createFlutedLathe(vaseProfile, 96, 18, 0.0075, 0.04, 0.36);
  const vase = tagMesh(new THREE.Mesh(vaseGeo), 'main_stone_vas');
  group.add(vase);

  // Brass neck accent collar
  const neckCollar = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.082, 0.022, 48)), 'accent_metal_collar');
  neckCollar.position.y = 0.388;
  group.add(neckCollar);

  // Dark inner recess disc
  const innerDisc = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.01, 32)), 'secondary_stone_inner');
  innerDisc.position.y = 0.36;
  group.add(innerDisc);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 8. Arca Padma Nusantara Marmer (Carved Lotus Throne & Meditative Figure)   */
/* -------------------------------------------------------------------------- */
function buildPatungArca() {
  const group = new THREE.Group();

  // Stepped architectural pedestal base
  const base1 = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.30, 0.046, 0.24))), 'secondary_stone_base1');
  base1.position.y = 0.023;
  group.add(base1);

  const base2 = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.25, 0.036, 0.20))), 'secondary_stone_base2');
  base2.position.y = 0.064;
  group.add(base2);

  const plate = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.010, 0.16)), 'accent_metal_plate');
  plate.position.y = 0.087;
  group.add(plate);

  // Double-lotus padmasana cushion with carved petal rings
  const lotusGroup = new THREE.Group();
  lotusGroup.position.set(0, 0, 0.008);
  const lotusProfile = [
    new THREE.Vector2(0.001, 0.092),
    new THREE.Vector2(0.102, 0.092),
    new THREE.Vector2(0.114, 0.115),
    new THREE.Vector2(0.084, 0.138),
    new THREE.Vector2(0.116, 0.165),
    new THREE.Vector2(0.104, 0.185),
    new THREE.Vector2(0.001, 0.185),
  ];
  const lotusDrum = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(lotusProfile, 40)), 'main_stone_lotus_drum');
  lotusGroup.add(lotusDrum);

  const petalGeo = new THREE.SphereGeometry(0.024, 12, 10);
  petalGeo.scale(0.86, 1.45, 0.42);
  const petalCount = 10;
  for (let i = 0; i < petalCount; i++) {
    const lowPivot = new THREE.Group();
    lowPivot.rotation.y = (i / petalCount) * Math.PI * 2;
    const lowPetal = tagMesh(new THREE.Mesh(petalGeo), `main_stone_petal_low_${i}`);
    lowPetal.position.set(0, 0.114, 0.106);
    lowPetal.rotation.x = -0.45;
    lowPivot.add(lowPetal);
    lotusGroup.add(lowPivot);

    const highPivot = new THREE.Group();
    highPivot.rotation.y = ((i + 0.5) / petalCount) * Math.PI * 2;
    const highPetal = tagMesh(new THREE.Mesh(petalGeo), `main_stone_petal_high_${i}`);
    highPetal.position.set(0, 0.162, 0.106);
    highPetal.rotation.x = 0.36;
    highPivot.add(highPetal);
    lotusGroup.add(highPivot);
  }
  group.add(lotusGroup);

  // Solid Javanese gunungan prabhamandala back-stele behind figure
  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.125, 0.092);
  steleShape.bezierCurveTo(-0.145, 0.22, -0.146, 0.38, -0.105, 0.49);
  steleShape.bezierCurveTo(-0.072, 0.575, -0.028, 0.625, 0.0, 0.655);
  steleShape.bezierCurveTo(0.028, 0.625, 0.072, 0.575, 0.105, 0.49);
  steleShape.bezierCurveTo(0.146, 0.38, 0.145, 0.22, 0.125, 0.092);
  steleShape.closePath();

  const steleGeo = applyBoxUVs(
    new THREE.ExtrudeGeometry(steleShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.011,
      bevelSize: 0.011,
      bevelSegments: 4,
      curveSegments: 28,
    }),
    1.8
  );
  steleGeo.translate(0, 0, -0.068);
  const stele = tagMesh(new THREE.Mesh(steleGeo), 'main_stone_stele');
  group.add(stele);

  const haloArc = tagMesh(
    new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.006, 12, 32, Math.PI * 1.16)),
    'accent_metal_halo'
  );
  haloArc.position.set(0, 0.425, -0.022);
  haloArc.rotation.z = -Math.PI * 0.08;
  group.add(haloArc);

  // Seated meditative figure in crossed-leg padmasana pose
  const legArcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.094, 0.214, 0.004),
    new THREE.Vector3(-0.068, 0.205, 0.056),
    new THREE.Vector3(0.0, 0.202, 0.072),
    new THREE.Vector3(0.068, 0.205, 0.056),
    new THREE.Vector3(0.094, 0.214, 0.004),
  ]);
  const legs = tagMesh(new THREE.Mesh(new THREE.TubeGeometry(legArcCurve, 28, 0.034, 14, false)), 'main_stone_legs');
  group.add(legs);

  for (const side of [-1, 1]) {
    const knee = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12)), `main_stone_knee_${side}`);
    knee.position.set(side * 0.092, 0.214, 0.004);
    group.add(knee);
  }

  const torsoProfile = [
    new THREE.Vector2(0.001, 0.205),
    new THREE.Vector2(0.068, 0.215),
    new THREE.Vector2(0.054, 0.262),
    new THREE.Vector2(0.068, 0.332),
    new THREE.Vector2(0.062, 0.376),
    new THREE.Vector2(0.026, 0.394),
    new THREE.Vector2(0.001, 0.394),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 32);
  torsoGeo.scale(1.06, 1.0, 0.78);
  const torso = tagMesh(new THREE.Mesh(torsoGeo), 'main_stone_torso');
  torso.position.set(0, 0, 0.008);
  group.add(torso);

  // Arms curved symmetrically toward lap holding offering bowl & sacred brass pearl
  for (const side of [-1, 1]) {
    const shoulder = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 12)), `main_stone_shoulder_${side}`);
    shoulder.position.set(side * 0.068, 0.365, 0.008);
    group.add(shoulder);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.068, 0.365, 0.008),
      new THREE.Vector3(side * 0.088, 0.286, 0.018),
      new THREE.Vector3(side * 0.056, 0.244, 0.052),
      new THREE.Vector3(side * 0.018, 0.242, 0.066),
    ]);
    const arm = tagMesh(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 22, 0.017, 12, false)), `main_stone_arm_${side}`);
    group.add(arm);
  }

  const bowlProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.032, 0.018),
    new THREE.Vector2(0.026, 0.022),
    new THREE.Vector2(0.001, 0.008),
  ];
  const offeringBowl = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 24)), 'main_stone_bowl');
  offeringBowl.position.set(0, 0.238, 0.066);
  group.add(offeringBowl);

  const pearlOrb = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.018, 22, 16)), 'accent_metal_orb');
  pearlOrb.position.set(0, 0.264, 0.066);
  group.add(pearlOrb);

  // Calm head, elongated ear ornaments & 3-tier Javanese Makuta crown
  const neck = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.028, 20)), 'main_stone_neck');
  neck.position.set(0, 0.402, 0.010);
  group.add(neck);

  const headGeo = new THREE.SphereGeometry(0.042, 24, 20);
  headGeo.scale(0.88, 1.12, 0.94);
  const head = tagMesh(new THREE.Mesh(headGeo), 'main_stone_head');
  head.position.set(0, 0.444, 0.012);
  group.add(head);

  for (const side of [-1, 1]) {
    const ear = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.018, 6, 10)), `main_stone_ear_${side}`);
    ear.position.set(side * 0.038, 0.436, 0.010);
    group.add(ear);
  }

  const crownCollar = tagMesh(
    new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 10, 28)),
    'accent_metal_crown'
  );
  crownCollar.rotation.x = Math.PI / 2;
  crownCollar.position.set(0, 0.474, 0.012);
  group.add(crownCollar);

  const crownProfile = [
    new THREE.Vector2(0.001, 0.474),
    new THREE.Vector2(0.038, 0.474),
    new THREE.Vector2(0.035, 0.496),
    new THREE.Vector2(0.028, 0.500),
    new THREE.Vector2(0.026, 0.522),
    new THREE.Vector2(0.018, 0.526),
    new THREE.Vector2(0.015, 0.544),
    new THREE.Vector2(0.001, 0.562),
  ];
  const crown = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(crownProfile, 28)), 'main_stone_crown');
  crown.position.set(0, 0, 0.012);
  group.add(crown);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 9. Tempat Parfum Mobil Onyx (Car Perfume Diffuser — User Special Request!) */
/* -------------------------------------------------------------------------- */
function buildParfumMobil() {
  const group = new THREE.Group();

  // Sleek dashboard display puck base (so it displays cleanly on showroom riser)
  const puck = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.022, 48)), 'secondary_stone_puck');
  puck.position.y = 0.011;
  group.add(puck);

  // Brass cradle ring on dashboard puck
  const baseRing = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0055, 12, 40)), 'accent_metal_cradle');
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.024;
  group.add(baseRing);

  // Faceted octagonal translucent Onyx perfume bottle body
  const bottleProfile = [
    new THREE.Vector2(0.001, 0.024),
    new THREE.Vector2(0.056, 0.024),
    new THREE.Vector2(0.072, 0.044),
    new THREE.Vector2(0.076, 0.145),
    new THREE.Vector2(0.056, 0.185),
    new THREE.Vector2(0.034, 0.198),
    new THREE.Vector2(0.034, 0.214),
    new THREE.Vector2(0.026, 0.214),
  ];
  const bottleGeo = new THREE.LatheGeometry(bottleProfile, 8);
  bottleGeo.computeVertexNormals();
  const bottle = tagMesh(new THREE.Mesh(bottleGeo), 'main_stone_bottle');
  group.add(bottle);

  // Glowing perfume oil / backlit onyx core inside the faceted bottle
  const coreGeo = new THREE.CylinderGeometry(0.034, 0.040, 0.105, 16);
  const core = new THREE.Mesh(coreGeo);
  core.name = 'emissive_core_parfum';
  core.position.y = 0.102;
  group.add(core);

  // Brass diffuser neck collar
  const neck = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.018, 32)), 'accent_metal_neck');
  neck.position.y = 0.214;
  group.add(neck);

  // Vented diffuser cap (curved top with aroma vents)
  const capProfile = [
    new THREE.Vector2(0.036, 0.222),
    new THREE.Vector2(0.044, 0.232),
    new THREE.Vector2(0.044, 0.264),
    new THREE.Vector2(0.034, 0.278),
    new THREE.Vector2(0.001, 0.282),
  ];
  const cap = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(capProfile, 32)), 'secondary_stone_cap');
  group.add(cap);

  // Brass crown ring + aroma diffuser vents on cap
  const capRing = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0035, 10, 32)), 'accent_metal_capring');
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = 0.248;
  group.add(capRing);

  // Braided rear-view mirror hanging cord loop (TubeGeometry along smooth arch)
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.014, 0.278, 0),
    new THREE.Vector3(-0.036, 0.345, 0.008),
    new THREE.Vector3(0.0, 0.405, 0.012),
    new THREE.Vector3(0.036, 0.345, 0.008),
    new THREE.Vector3(0.014, 0.278, 0),
  ]);
  const cordGeo = new THREE.TubeGeometry(cordCurve, 40, 0.0042, 10, false);
  const cord = tagMesh(new THREE.Mesh(cordGeo), 'accent_metal_cord');
  group.add(cord);

  // Adjuster bead on cord
  const bead = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.013, 18, 14)), 'main_stone_bead');
  bead.position.set(0, 0.312, 0.006);
  group.add(bead);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 10. Set Asbak & Pen Holder Meja Eksekutif                                  */
/* -------------------------------------------------------------------------- */
function buildSetMejaEksekutif() {
  const group = new THREE.Group();

  // Beveled rectangular desk tray
  const trayShape = new THREE.Shape();
  trayShape.moveTo(-0.18, -0.11);
  trayShape.lineTo(0.18, -0.11);
  trayShape.lineTo(0.18, 0.11);
  trayShape.lineTo(-0.18, 0.11);
  trayShape.closePath();

  const trayGeo = applyBoxUVs(
    new THREE.ExtrudeGeometry(trayShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
    2.2
  );
  trayGeo.rotateX(-Math.PI / 2);
  const tray = tagMesh(new THREE.Mesh(trayGeo), 'secondary_stone_tray');
  tray.position.y = 0.005;
  group.add(tray);

  // Brass inlay frame strip along tray front
  const trayTrim = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.006, 0.008)), 'accent_metal_trim');
  trayTrim.position.set(0, 0.025, 0.092);
  group.add(trayTrim);

  // Octagonal carved ashtray on left side
  const ashProfile = [
    new THREE.Vector2(0.001, 0.024),
    new THREE.Vector2(0.068, 0.024),
    new THREE.Vector2(0.076, 0.042),
    new THREE.Vector2(0.074, 0.068),
    new THREE.Vector2(0.056, 0.068),
    new THREE.Vector2(0.050, 0.042),
    new THREE.Vector2(0.001, 0.038),
  ];
  const ashtray = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(ashProfile, 8)), 'main_stone_ashtray');
  ashtray.position.set(-0.085, 0, 0.0);
  group.add(ashtray);

  // Fluted pen holder cup on right side
  const cupProfile = [
    new THREE.Vector2(0.001, 0.024),
    new THREE.Vector2(0.048, 0.024),
    new THREE.Vector2(0.052, 0.040),
    new THREE.Vector2(0.050, 0.135),
    new THREE.Vector2(0.042, 0.135),
    new THREE.Vector2(0.040, 0.045),
    new THREE.Vector2(0.001, 0.045),
  ];
  const cupGeo = createFlutedLathe(cupProfile, 64, 14, 0.0035, 0.045, 0.125);
  const cup = tagMesh(new THREE.Mesh(cupGeo), 'main_stone_cup');
  cup.position.set(0.095, 0, -0.01);
  group.add(cup);

  // Brass rim on pen holder + 2 sleek executive pens
  const cupRim = tagMesh(new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.004, 10, 36)), 'accent_metal_rim');
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.set(0.095, 0.136, -0.01);
  group.add(cupRim);

  for (let i = 0; i < 2; i++) {
    const pen = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.0035, 0.165, 16)), `accent_metal_pen_${i}`);
    pen.position.set(0.088 + i * 0.016, 0.122, -0.012 + i * 0.01);
    pen.rotation.z = i === 0 ? 0.18 : -0.14;
    pen.rotation.x = i === 0 ? -0.10 : 0.12;
    group.add(pen);
  }

  return group;
}

/* -------------------------------------------------------------------------- */
/* 11. Batu Nisan Buku Terbuka Marmer (Authentic Campurdarat Memorial Craft)  */
/* -------------------------------------------------------------------------- */
function buildNisanBuku() {
  const group = new THREE.Group();

  // Two-tier stepped memorial plinth (Kijing Undak)
  const tier1 = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.68, 0.075, 0.48))), 'secondary_stone_tier1');
  tier1.position.y = 0.0375;
  group.add(tier1);

  const tier2 = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.58, 0.065, 0.40))), 'secondary_stone_tier2');
  tier2.position.y = 0.1075;
  group.add(tier2);

  // Recessed support wedge beneath the book (never penetrates bookMesh bevel)
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(0.24, 0);
  wedgeShape.lineTo(0.24, 0.168);
  wedgeShape.lineTo(0, 0.04);
  wedgeShape.closePath();

  const wedgeGeo = applyBoxUVs(
    new THREE.ExtrudeGeometry(wedgeShape, {
      depth: 0.42,
      bevelEnabled: false,
    }),
    1.5
  );
  wedgeGeo.translate(-0.12, 0, -0.21);
  wedgeGeo.rotateY(Math.PI / 2);

  const wedge = tagMesh(new THREE.Mesh(wedgeGeo), 'main_stone_wedge');
  wedge.position.set(0, 0.14, 0.0);
  group.add(wedge);

  // Open Marble Book Pivot (tilted ~28° toward the viewer)
  const bookPivot = new THREE.Group();
  bookPivot.position.set(0, 0.258, 0.0);
  bookPivot.rotation.x = 0.49;

  // Shared top-arch profile so plaqueFace tracks the beveled marble book contour uniformly
  const getPageTopY = (absX) => {
    const u = Math.min(1, absX / 0.275);
    return 0.034 + Math.sin(u * Math.PI) * 0.022 + u * 0.014;
  };

  const bookProfile = new THREE.Shape();
  bookProfile.moveTo(-0.275, 0.0);
  bookProfile.lineTo(0.275, 0.0);
  const archSteps = 48;
  for (let s = 0; s <= archSteps; s++) {
    const x = 0.275 - (s / archSteps) * 0.55;
    bookProfile.lineTo(x, getPageTopY(Math.abs(x)));
  }
  bookProfile.closePath();

  const bookGeo = applyBoxUVs(
    new THREE.ExtrudeGeometry(bookProfile, {
      depth: 0.355,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 3,
      curveSegments: 24,
    }),
    1.6
  );
  bookGeo.translate(0, 0, -0.1775);

  const bookMesh = tagMesh(new THREE.Mesh(bookGeo), 'main_stone_book');
  bookPivot.add(bookMesh);

  // Brass spine bookmark resting cleanly proud of the center crease without casting shadow bands
  const spineRibbon = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.005, 0.355)), 'accent_metal_ribbon');
  spineRibbon.position.set(0, 0.0462, 0.0);
  spineRibbon.castShadow = false;
  bookPivot.add(spineRibbon);

  // Conformal engraving plane riding 3mm above the +6mm beveled book surface across entire width
  const faceGeo = createEngravingPlane(0.5, 0.32, 32, 2);
  faceGeo.rotateX(-Math.PI / 2);
  const fPos = faceGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    fPos.setY(i, getPageTopY(Math.abs(x)) + 0.009);
  }
  fPos.needsUpdate = true;
  faceGeo.computeVertexNormals();

  const plaqueFace = new THREE.Mesh(faceGeo);
  plaqueFace.name = 'plaque_face';
  plaqueFace.castShadow = false;
  plaqueFace.receiveShadow = true;
  bookPivot.add(plaqueFace);

  group.add(bookPivot);
  return group;
}

/* -------------------------------------------------------------------------- */
/* 12. Prasasti Peresmian Marmer                                              */
/* -------------------------------------------------------------------------- */
function buildPrasastiMarmer() {
  const group = new THREE.Group();

  // Stepped monument base
  const base1 = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.62, 0.075, 0.26))), 'secondary_stone_base1');
  base1.position.y = 0.0375;
  group.add(base1);

  const base2 = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.54, 0.055, 0.20))), 'secondary_stone_base2');
  base2.position.y = 0.1025;
  group.add(base2);

  // Twin side architectural stone pilasters
  for (const x of [-0.245, 0.245]) {
    const pillar = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.052, 0.56, 0.095))), 'secondary_stone_pillar');
    pillar.position.set(x, 0.41, 0);
    group.add(pillar);

    const cap = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.022, 0.11)), 'accent_metal_cap');
    cap.position.set(x, 0.70, 0);
    group.add(cap);
  }

  // Main beveled prasasti slab
  const slabShape = new THREE.Shape();
  slabShape.moveTo(-0.22, 0);
  slabShape.lineTo(0.22, 0);
  slabShape.lineTo(0.22, 0.56);
  slabShape.lineTo(0.16, 0.61);
  slabShape.lineTo(-0.16, 0.61);
  slabShape.lineTo(-0.22, 0.56);
  slabShape.closePath();

  const slabGeo = applyBoxUVs(
    new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }),
    1.5
  );
  slabGeo.translate(0, 0, -0.022);

  const slab = tagMesh(new THREE.Mesh(slabGeo), 'main_stone_slab');
  slab.position.set(0, 0.13, 0);
  group.add(slab);

  // Dedicated upright engraving face
  const faceGeo = createEngravingPlane(0.39, 0.50);
  const plaqueFace = new THREE.Mesh(faceGeo);
  plaqueFace.name = 'plaque_face';
  plaqueFace.position.set(0, 0.415, 0.0325);
  plaqueFace.castShadow = false;
  plaqueFace.receiveShadow = true;
  group.add(plaqueFace);

  // 4 Decorative brass mounting bolts
  const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 20);
  boltGeo.rotateX(Math.PI / 2);
  for (const [bx, by] of [
    [-0.175, 0.185],
    [0.175, 0.185],
    [-0.175, 0.64],
    [0.175, 0.64],
  ]) {
    const bolt = tagMesh(new THREE.Mesh(boltGeo), 'accent_metal_bolt');
    bolt.position.set(bx, by, 0.033);
    group.add(bolt);
  }

  return group;
}

/* -------------------------------------------------------------------------- */
/* 13. Panel Sampel Lantai & Finishing Batu                                   */
/* -------------------------------------------------------------------------- */
function buildSampelFinishing() {
  const group = new THREE.Group();

  // Stepped display cradle
  const cradle = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.56, 0.048, 0.22))), 'secondary_stone_cradle');
  cradle.position.y = 0.024;
  group.add(cradle);

  // Brass holding rail
  const rail = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.016, 0.02)), 'accent_metal_rail');
  rail.position.set(0, 0.056, 0.075);
  group.add(rail);

  // 3 Angled overlapping beveled marble slab samples
  const sampleGeo = applyBoxUVs(new THREE.BoxGeometry(0.155, 0.34, 0.024), 2.1);
  const configs = [
    { x: -0.175, z: 0.01, ry: 0.12 },
    { x: 0.0, z: -0.015, ry: 0.0 },
    { x: 0.175, z: 0.01, ry: -0.12 },
  ];
  configs.forEach((cfg, idx) => {
    const tile = tagMesh(new THREE.Mesh(sampleGeo), `main_stone_sample_${idx}`);
    tile.position.set(cfg.x, 0.215, cfg.z);
    tile.rotation.x = -0.22;
    tile.rotation.y = cfg.ry;
    group.add(tile);
  });

  return group;
}

/* -------------------------------------------------------------------------- */
/* 14. Mangkuk Hias & Bola Marmer                                             */
/* -------------------------------------------------------------------------- */
function buildMangkukHias() {
  const group = new THREE.Group();

  const foot = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.086, 0.014, 48)), 'accent_metal_foot');
  foot.position.y = 0.007;
  group.add(foot);

  const profile = [
    new THREE.Vector2(0.0, 0.014),
    new THREE.Vector2(0.07, 0.014),
    new THREE.Vector2(0.11, 0.03),
    new THREE.Vector2(0.15, 0.068),
    new THREE.Vector2(0.17, 0.114),
    new THREE.Vector2(0.168, 0.12),
    new THREE.Vector2(0.158, 0.119),
    new THREE.Vector2(0.141, 0.076),
    new THREE.Vector2(0.1, 0.043),
    new THREE.Vector2(0.06, 0.031),
    new THREE.Vector2(0.0, 0.029),
  ];
  const bowl = tagMesh(new THREE.Mesh(new THREE.LatheGeometry(profile, 72)), 'main_stone_bowl');
  bowl.geometry.computeVertexNormals();
  group.add(bowl);

  // Three polished spheres resting on the bowl floor
  for (const [bx, by, bz, br, idx] of [
    [-0.038, 0.071, 0.012, 0.04, 0],
    [0.042, 0.066, -0.022, 0.035, 1],
    [0.006, 0.062, 0.05, 0.031, 2],
  ]) {
    const ball = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(br, 32, 24)), `secondary_stone_ball_${idx}`);
    ball.position.set(bx, by, bz);
    group.add(ball);
  }

  return group;
}

/* -------------------------------------------------------------------------- */
/* 15. Relief Dinding Marmer Tiga Panel (faces +Z, hung flat on a wall)        */
/* -------------------------------------------------------------------------- */
function buildReliefDinding() {
  const group = new THREE.Group();

  const frame = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(1.48, 0.9, 0.034), 1.2)), 'secondary_stone_frame');
  group.add(frame);
  const border = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.82, 0.018)), 'accent_metal_border');
  border.position.z = 0.01;
  group.add(border);

  const panelGeo = applyBoxUVs(new THREE.BoxGeometry(0.38, 0.74, 0.02), 1.6);
  const medGeo = new THREE.CylinderGeometry(0.125, 0.135, 0.018, 40);
  medGeo.rotateX(Math.PI / 2);
  const lobeGeo = new THREE.SphereGeometry(0.038, 16, 12);
  for (const px of [-0.44, 0.0, 0.44]) {
    const panel = tagMesh(new THREE.Mesh(panelGeo), 'main_stone_panel');
    panel.position.set(px, 0, 0.016);
    group.add(panel);

    if (px === 0) {
      const gunungan = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.24, 0.56, 0.022), 1.6)), 'main_stone_gunungan');
      gunungan.position.set(0, -0.02, 0.024);
      group.add(gunungan);
      const inset = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.16, 0.42, 0.02), 1.6)), 'secondary_stone_inset');
      inset.position.set(0, -0.05, 0.03);
      group.add(inset);
      const crest = tagMesh(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.13, 4)), 'accent_metal_crest');
      crest.scale.z = 0.25;
      crest.position.set(0, 0.26, 0.028);
      group.add(crest);
    } else {
      const med = tagMesh(new THREE.Mesh(medGeo), 'main_stone_medallion');
      med.position.set(px, 0, 0.026);
      group.add(med);
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2;
        const lobe = tagMesh(new THREE.Mesh(lobeGeo), 'main_stone_lobe');
        lobe.scale.set(0.7, 1.1, 0.42);
        lobe.position.set(px + Math.cos(ang) * 0.06, Math.sin(ang) * 0.06, 0.034);
        lobe.rotation.z = ang;
        group.add(lobe);
      }
      const stud = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12)), 'accent_metal_stud');
      stud.position.set(px, 0, 0.038);
      group.add(stud);
    }
  }

  return group;
}

/* -------------------------------------------------------------------------- */
/* 16. Piagam Penghargaan Marmer (landscape, faces +Z, hung on a wall)        */
/* -------------------------------------------------------------------------- */
function buildPiagamMarmer() {
  const group = new THREE.Group();

  const slab = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.56, 0.41, 0.02), 1.4)), 'main_stone_slab');
  group.add(slab);

  // Brass frame bars around the slab
  for (const [w, h, x, y] of [
    [0.6, 0.02, 0, 0.215],
    [0.6, 0.02, 0, -0.215],
    [0.02, 0.41, -0.29, 0],
    [0.02, 0.41, 0.29, 0],
  ]) {
    const bar = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03)), 'accent_metal_frame');
    bar.position.set(x, y, 0);
    group.add(bar);
  }

  const face = new THREE.Mesh(createEngravingPlane(0.52, 0.34));
  face.name = 'plaque_face';
  face.position.set(0, 0, 0.0108);
  face.castShadow = false;
  face.receiveShadow = true;
  group.add(face);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 17. Papan Nama Meja Marmer (slanted prism, engraved face toward +Z)        */
/* -------------------------------------------------------------------------- */
function buildPapanNama() {
  const group = new THREE.Group();

  const base = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.008, 0.075)), 'accent_metal_base');
  base.position.y = 0.004;
  group.add(base);

  // Profile in (z, y): flat back, front face leaning back 18 degrees
  const profile = new THREE.Shape();
  profile.moveTo(-0.035, 0);
  profile.lineTo(0.035, 0);
  profile.lineTo(0.005, 0.09);
  profile.lineTo(-0.035, 0.09);
  profile.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: 0.3, bevelEnabled: false });
  bodyGeo.rotateY(-Math.PI / 2);
  bodyGeo.translate(0.15, 0.008, 0);
  const body = tagMesh(new THREE.Mesh(applyBoxUVs(bodyGeo, 2.0)), 'main_stone_body');
  group.add(body);

  const tilt = Math.atan2(0.03, 0.09);
  const face = new THREE.Mesh(createEngravingPlane(0.27, 0.08));
  face.name = 'plaque_face';
  face.rotation.x = -tilt;
  face.position.set(0, 0.008 + 0.045 + Math.sin(tilt) * 0.0012, 0.02 + Math.cos(tilt) * 0.0012);
  face.castShadow = false;
  face.receiveShadow = true;
  group.add(face);

  return group;
}

/* -------------------------------------------------------------------------- */
/* 18. Bangku Taman Marmer (backless, long axis along X)                      */
/* -------------------------------------------------------------------------- */
function buildBangkuTaman() {
  const group = new THREE.Group();

  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.58, -0.19);
  seatShape.lineTo(0.58, -0.19);
  seatShape.lineTo(0.58, 0.19);
  seatShape.lineTo(-0.58, 0.19);
  seatShape.closePath();
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  seatGeo.rotateX(-Math.PI / 2);
  seatGeo.translate(0, 0.38, 0);
  const seat = tagMesh(new THREE.Mesh(applyBoxUVs(seatGeo, 1.3)), 'main_stone_seat');
  group.add(seat);

  for (const lx of [-0.42, 0.42]) {
    const leg = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.1, 0.37, 0.36), 1.6)), 'secondary_stone_leg');
    leg.position.set(lx, 0.185, 0);
    group.add(leg);
    const plinth = tagMesh(new THREE.Mesh(applyBoxUVs(new THREE.BoxGeometry(0.14, 0.03, 0.4), 1.6)), 'secondary_stone_foot');
    plinth.position.set(lx, 0.015, 0);
    group.add(plinth);
  }

  return group;
}

/* -------------------------------------------------------------------------- */
/* Public Factory                                                             */
/* -------------------------------------------------------------------------- */
const BUILDERS = {
  'side-table': buildSideTable,
  'lantai-marmer': buildLantaiMarmer,
  'cobek-lumpang': buildCobekLumpang,
  'talenan-marmer': buildTalenanMarmer,
  'wadah-bumbu': buildWadahBumbu,
  'guci-onyx': buildGuciOnyx,
  'vas-fluted': buildVasFluted,
  'patung-arca': buildPatungArca,
  'parfum-mobil': buildParfumMobil,
  'set-meja-eksekutif': buildSetMejaEksekutif,
  'nisan-buku': buildNisanBuku,
  'prasasti-marmer': buildPrasastiMarmer,
  'sampel-finishing': buildSampelFinishing,
  'mangkuk-hias': buildMangkukHias,
  'relief-dinding': buildReliefDinding,
  'piagam-marmer': buildPiagamMarmer,
  'papan-nama': buildPapanNama,
  'bangku-taman': buildBangkuTaman,
};

export function createProceduralProduct(productId) {
  const fn = BUILDERS[productId];
  if (!fn) {
    throw new Error(`Model prosedural '${productId}' tidak ditemukan.`);
  }
  const root = fn();
  root.name = `procedural_${productId}`;
  return root;
}
