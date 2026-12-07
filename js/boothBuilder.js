/**
 * Bintang Antik Sejahtera 3D Showroom — Immersive Real-World Habitat Diorama Builder
 * Builds 5 distinct architectural & outdoor environments where every marble/onyx
 * product lives naturally inside its real setting:
 * - B-01: Living Room (sunlit window, 3-seater sofa, facing armchair pair, sideboard, arc floor lamp)
 * - B-02: Kitchen & Bathroom split by a partition wall with a sliding door (toilet, glazed shower, sink, fridge)
 * - B-03: Sculptural Art Museum Hall (arched lit alcoves, circular rotunda dais, roped exhibit zone, bench)
 * - B-04: Executive Director's Study (desk with visitor chairs, credenza trophy shelf, console under the piagam)
 * - B-05: Open-Air Memorial Cemetery (NO walls, fenced grave plot, dedication stone, mason's apron outside)
 * Wall-hung products (B-03 relief, B-04 piagam) and the B-05 bench are catalogue items placed from data.js.
 */

import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/* -------------------------------------------------------------------------- */
/* Procedural Architectural & Natural Surface Textures                        */
/* -------------------------------------------------------------------------- */

function createTileGridTexture(baseHex = '#DFD4C3', groutHex = '#C5B8A3') {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2200; i++) {
    const x = (i * 73) % size;
    const y = (i * 197 + Math.floor(i / 7) * 31) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 3.8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrassTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#53823D';
  ctx.fillRect(0, 0, size, size);

  const paintSoftZone = (cx, cy, r, rgbaCenter) => {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    grad.addColorStop(0, rgbaCenter);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Cool dark mossy shade beneath kamboja canopies & along perimeter borders
  paintSoftZone(140, 180, 290, 'rgba(26, 56, 20, 0.62)');
  paintSoftZone(875, 175, 280, 'rgba(28, 58, 22, 0.58)');
  paintSoftZone(130, 820, 220, 'rgba(32, 62, 24, 0.42)');

  // Bright warm sunlit meadow patches across open mid-lawn
  paintSoftZone(520, 560, 290, 'rgba(154, 192, 82, 0.48)');
  paintSoftZone(350, 740, 220, 'rgba(144, 184, 78, 0.38)');
  paintSoftZone(730, 660, 240, 'rgba(150, 188, 80, 0.4)');

  // Worn golden-olive tones along stepping-stone corridors
  for (const [px, py, pr] of [
    [512, 950, 105],
    [535, 810, 95],
    [560, 650, 90],
    [580, 500, 85],
    [400, 825, 90],
    [710, 845, 105],
  ]) {
    paintSoftZone(px, py, pr, 'rgba(138, 144, 68, 0.36)');
  }

  // Organic mottled meadow pockets
  for (let i = 0; i < 160; i++) {
    const x = (i * 211 + (i % 7) * 59) % size;
    const y = (i * 337 + Math.floor(i / 5) * 43) % size;
    const r = 36 + (i % 6) * 20;
    const color =
      i % 3 === 0
        ? 'rgba(136, 184, 80, 0.22)'
        : i % 3 === 1
          ? 'rgba(34, 68, 26, 0.24)'
          : 'rgba(156, 174, 82, 0.16)';
    paintSoftZone(x, y, r, color);
  }

  // Multi-angle blade strokes tinted by local shade vs. sunlit zone
  const shadeBlades = ['#264A1D', '#325B26', '#3D6C2F'];
  const sunBlades = ['#649744', '#79AB4E', '#8CB858'];
  const midBlades = ['#467534', '#55883F', '#5E9246'];
  ctx.lineCap = 'round';
  for (let i = 0; i < 12000; i++) {
    const x = (i * 173 + (i % 19) * 31) % size;
    const y = (i * 293 + Math.floor(i / 23) * 37) % size;
    const inTreeShade = Math.hypot(x - 140, y - 180) < 220 || Math.hypot(x - 875, y - 175) < 210;
    const inSunMeadow = Math.hypot(x - 520, y - 560) < 230 || Math.hypot(x - 730, y - 660) < 170;
    const palette = inTreeShade ? shadeBlades : inSunMeadow ? sunBlades : midBlades;
    const len = 4 + (i % 6) * 1.1;
    const tilt = ((i % 13) - 6) * 0.14;
    const dx = Math.sin(tilt) * len;
    const dy = -Math.cos(tilt) * len;
    ctx.strokeStyle = palette[i % palette.length];
    ctx.lineWidth = 1.2 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }

  // Subtle wild clover & moss flecks
  for (let i = 0; i < 550; i++) {
    const cx = (i * 409 + (i % 11) * 29) % size;
    const cy = (i * 577 + (i % 17) * 19) % size;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(238, 236, 198, 0.34)' : 'rgba(56, 104, 44, 0.36)';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodGrainTexture(baseHex = '#5B3E29', grainHex = '#3D2718') {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = grainHex;
  for (let y = 0; y < size; y += 5) {
    ctx.globalAlpha = 0.14 + ((y * 7) % 10) * 0.025;
    ctx.lineWidth = 1.2 + (y % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + y * 0.12) * 3.5);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.0);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlasterTexture(baseHex) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 90; i++) {
    const x = (i * 137) % size;
    const y = (i * 251) % size;
    const r = 28 + (i % 5) * 18;
    const innerColor = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        const cx = x + dx;
        const cy = y + dy;
        if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
        grad.addColorStop(0, innerColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  for (let i = 0; i < 2400; i++) {
    const x = (i * 89) % size;
    const y = (i * 173 + Math.floor(i / 11) * 19) % size;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 1.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createZelligeTileTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#BEB6A8';
  ctx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const w = size / cols;
  const h = size / rows;
  const shades = ['#EAE3D6', '#E4DCCD', '#DCE3DA', '#ECE6DA', '#D6DDD4'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = shades[(r * 5 + c + 7) % shades.length];
      ctx.fillStyle = shade;
      ctx.fillRect(c * w + offset + 2, r * h + 2, w - 4, h - 4);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(c * w + offset + 3, r * h + 3, w - 6, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 1.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWovenRugTexture(primaryHex, stripeHex, accentHex) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 6) {
    ctx.fillStyle = 'rgba(0,0,0,0.03)';
    ctx.fillRect(x, 0, 2, size);
  }

  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(48, 48, size - 96, size - 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createAbstractArtTexture(bgHex, shape1Hex, shape2Hex, accentHex, variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 640);

  if (variant === 1) {
    // Architectural mountain horizon layers & vertical gold leaf divider
    ctx.fillStyle = shape1Hex;
    ctx.beginPath();
    ctx.moveTo(64, 520);
    ctx.quadraticCurveTo(185, 290, 290, 390);
    ctx.quadraticCurveTo(375, 250, 448, 520);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(64, 520);
    ctx.quadraticCurveTo(155, 420, 270, 465);
    ctx.quadraticCurveTo(360, 415, 448, 520);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shape2Hex;
    ctx.beginPath();
    ctx.arc(335, 175, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = shape2Hex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(158, 120);
    ctx.lineTo(158, 540);
    ctx.stroke();
  } else if (variant === 2) {
    // Fine botanical silhouette study on warm paper
    ctx.strokeStyle = shape1Hex;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(256, 545);
    ctx.quadraticCurveTo(238, 355, 268, 155);
    ctx.stroke();

    const leafAngles = [
      [252, 430, -0.75, 74],
      [250, 360, 0.72, 82],
      [254, 295, -0.68, 72],
      [259, 230, 0.65, 66],
    ];
    for (const [lx, ly, ang, len] of leafAngles) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.fillStyle = ang < 0 ? shape1Hex : shape2Hex;
      ctx.beginPath();
      ctx.ellipse(0, -len * 0.52, 22, len * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(86, 86, 340, 468);
  } else {
    // Mid-century terracotta arch & sunlit ochre orb
    ctx.fillStyle = shape1Hex;
    ctx.beginPath();
    ctx.arc(256, 260, 145, Math.PI, 0);
    ctx.lineTo(401, 520);
    ctx.lineTo(111, 520);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = shape2Hex;
    ctx.beginPath();
    ctx.arc(312, 224, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(210, 385, 118, 0.2, Math.PI * 1.35);
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.fillRect(111, 542, 290, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFabricTexture(baseHex, weaveHex) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = weaveHex;
  for (let y = 0; y < size; y += 4) {
    ctx.globalAlpha = y % 8 === 0 ? 0.14 : 0.06;
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.globalAlpha = x % 8 === 0 ? 0.12 : 0.05;
    ctx.fillRect(x, 0, 1.5, size);
  }
  ctx.globalAlpha = 1.0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDaylightWindowTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const skyGrad = ctx.createLinearGradient(0, 0, 0, size);
  skyGrad.addColorStop(0.0, '#CFE3F2');
  skyGrad.addColorStop(0.55, '#F5F7F2');
  skyGrad.addColorStop(0.84, '#FFF8EB');
  skyGrad.addColorStop(1.0, '#E9EFE1');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Soft sunlit exterior foliage silhouettes along the lower sill edge
  ctx.fillStyle = 'rgba(130, 162, 126, 0.34)';
  for (const [cx, cy, r] of [
    [90, 495, 95],
    [210, 505, 110],
    [350, 498, 92],
    [455, 504, 88],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLaptopScreenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#182530';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#233645';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#D8AE5E';
  ctx.fillRect(20, 12, 68, 10);

  ctx.fillStyle = '#EFE9DD';
  ctx.fillRect(26, 54, 286, 224);
  ctx.fillStyle = '#C9A86A';
  ctx.fillRect(42, 74, 110, 8);
  ctx.fillStyle = '#4A5B68';
  ctx.fillRect(42, 98, 240, 10);
  ctx.fillRect(42, 118, 210, 10);
  ctx.fillRect(42, 138, 185, 10);

  ctx.fillStyle = '#334C5E';
  ctx.fillRect(42, 174, 246, 84);
  ctx.fillStyle = '#253846';
  ctx.fillRect(332, 54, 154, 224);
  ctx.fillStyle = '#D8AE5E';
  ctx.fillRect(350, 74, 96, 8);
  ctx.fillStyle = '#4B677A';
  ctx.fillRect(350, 104, 116, 48);
  ctx.fillRect(350, 168, 116, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------- */
/* Reusable Non-Product Prop & Architectural Helpers                          */
/* -------------------------------------------------------------------------- */

function createRoundedBoxGeometry(w, h, d, radius = 0.035, bevel = 0.018, segments = 3) {
  const b = Math.min(bevel, w * 0.22, h * 0.22, d * 0.35);
  const hw = Math.max(0.004, w / 2 - b);
  const hh = Math.max(0.004, h / 2 - b);
  const r = Math.max(0.002, Math.min(radius - b, hw - 0.001, hh - 0.001));

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, d - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: segments,
    curveSegments: 6,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function addRoundedBox(parent, w, h, d, mat, x, y, z, radius = 0.035, bevel = 0.018, shadow = true) {
  const mesh = new THREE.Mesh(createRoundedBoxGeometry(w, h, d, radius, bevel), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBox(parent, w, h, d, mat, x, y, z, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createContactShadowTexture(shape = 'round') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (shape === 'rect') {
    const cx = size / 2;
    const gx = ctx.createLinearGradient(0, 0, size, 0);
    gx.addColorStop(0.0, 'rgba(18, 14, 10, 0.0)');
    gx.addColorStop(0.18, 'rgba(18, 14, 10, 0.56)');
    gx.addColorStop(0.82, 'rgba(18, 14, 10, 0.56)');
    gx.addColorStop(1.0, 'rgba(18, 14, 10, 0.0)');
    ctx.fillStyle = gx;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'destination-in';
    const gy = ctx.createLinearGradient(0, 0, 0, size);
    gy.addColorStop(0.0, 'rgba(0,0,0,0)');
    gy.addColorStop(0.2, 'rgba(0,0,0,1)');
    gy.addColorStop(0.8, 'rgba(0,0,0,1)');
    gy.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = gy;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(18, 14, 10, 0.62)');
    grad.addColorStop(0.55, 'rgba(18, 14, 10, 0.25)');
    grad.addColorStop(1.0, 'rgba(18, 14, 10, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addContactShadow(parent, track, x, z, w, d, opacity = 0.34, shape = 'round', y = 0.0025, rotY = 0) {
  const tex = track(createContactShadowTexture(shape));
  const mat = track(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const geo = track(new THREE.PlaneGeometry(w, d));
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  parent.add(mesh);
  return mesh;
}

function addWallFloorAO(group, track) {
  const makeStripTex = (vertical = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = vertical ? 128 : 64;
    canvas.height = vertical ? 64 : 128;
    const ctx = canvas.getContext('2d');
    const grad = vertical
      ? ctx.createLinearGradient(0, 0, canvas.width, 0)
      : ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0.0, 'rgba(18, 13, 10, 0.36)');
    grad.addColorStop(0.45, 'rgba(18, 13, 10, 0.12)');
    grad.addColorStop(1.0, 'rgba(18, 13, 10, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  };

  const floorSeamTex = track(makeStripTex(false));
  const seamMat = track(
    new THREE.MeshBasicMaterial({
      map: floorSeamTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const backAoGeo = track(new THREE.PlaneGeometry(4.48, 0.24));
  backAoGeo.rotateX(-Math.PI / 2);
  const backAo = new THREE.Mesh(backAoGeo, seamMat);
  backAo.position.set(0.04, 0.002, -1.65);
  group.add(backAo);

  const sideAoGeo = track(new THREE.PlaneGeometry(3.64, 0.24));
  sideAoGeo.rotateX(-Math.PI / 2);
  sideAoGeo.rotateY(Math.PI / 2);
  const sideAo = new THREE.Mesh(sideAoGeo, seamMat);
  sideAo.position.set(-2.05, 0.002, 0.01);
  group.add(sideAo);

  const cornerTex = track(makeStripTex(true));
  const cornerMat = track(
    new THREE.MeshBasicMaterial({
      map: cornerTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  const cornerGeo = track(new THREE.PlaneGeometry(0.18, 2.42));
  const cornerAo = new THREE.Mesh(cornerGeo, cornerMat);
  cornerAo.position.set(-2.08, 1.24, -1.772);
  group.add(cornerAo);
}

function addUnifiedDioramaTray(group, track, w, d, code, name, darkWalnutMat, brassMat) {
  addBox(group, w + 0.14, 0.08, d + 0.14, darkWalnutMat, 0, -0.18, 0, true);
  addBox(group, w + 0.17, 0.018, d + 0.17, brassMat, 0, -0.212, 0, false);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#231B15';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#C99B52';
  ctx.lineWidth = 5;
  ctx.strokeRect(7, 7, 498, 82);
  ctx.font = '700 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F5EFE3';
  ctx.fillText(name.toUpperCase(), 256, 49, 452);

  const plaqueTex = track(new THREE.CanvasTexture(canvas));
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  plaqueTex.anisotropy = 4;

  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(-1.0, -0.175, (d + 0.14) / 2 + 0.012);
  plaqueGroup.rotation.x = -0.22;
  addBox(plaqueGroup, 0.86, 0.14, 0.022, brassMat, 0, 0, -0.004, false);
  const faceMat = track(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35, metalness: 0.25 }));
  const faceGeo = track(new THREE.PlaneGeometry(0.82, 0.116));
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = 0.008;
  plaqueGroup.add(faceMesh);
  group.add(plaqueGroup);
}

function addPracticalSpot(group, colorHex, intensity, distance, angle, penumbra, pos, targetPos) {
  const spot = new THREE.SpotLight(colorHex, intensity, distance, angle, penumbra, 1.4);
  spot.position.set(...pos);
  spot.target.position.set(...targetPos);
  spot.castShadow = false;
  group.add(spot);
  group.add(spot.target);
  return spot;
}

function addPracticalPoint(group, colorHex, intensity, distance, pos, decay = 1.6) {
  const pt = new THREE.PointLight(colorHex, intensity, distance, decay);
  pt.position.set(...pos);
  pt.castShadow = false;
  group.add(pt);
  return pt;
}

function createLeafBladeGeometry() {
  const geo = new THREE.PlaneGeometry(0.11, 0.23, 4, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Clamp Float32 PlaneGeometry endpoints to [0, 1] before fractional Math.pow() to avoid NaN normals
    const t = Math.max(0, Math.min(1, (y + 0.115) / 0.23));
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const midribFold = Math.abs(x) * 0.16;
    const archCurve = Math.pow(t, 1.8) * 0.048;
    pos.setX(i, x * (0.18 + widthProfile * 0.95));
    pos.setZ(i, midribFold + archCurve);
  }
  pos.needsUpdate = true;
  geo.translate(0, 0.115, 0);
  geo.computeVertexNormals();
  return geo;
}

function addPottedPlant(
  group,
  track,
  x,
  y,
  z,
  scale = 1.0,
  potHex = '#B36146',
  leafHexes = ['#3B684B', '#4F7D5B'],
  species = 'broadleaf'
) {
  const plant = new THREE.Group();
  plant.position.set(x, y, z);
  plant.scale.setScalar(scale);

  addContactShadow(plant, track, 0, 0, 0.38, 0.38, 0.34, 'round', 0.002);

  const potMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(potHex), roughness: 0.72, metalness: 0.04 })
  );
  const soilMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#2E251F'), roughness: 0.94 })
  );

  const hasSaucer = scale >= 0.85;
  const potYOffset = hasSaucer ? 0.012 : 0.0;
  const isUrn = species === 'olive';
  const potH = isUrn ? 0.36 : 0.28;
  const potTopR = isUrn ? 0.132 : 0.14;

  if (hasSaucer) {
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.014, 20), potMat);
    saucer.position.y = 0.007;
    saucer.castShadow = true;
    saucer.receiveShadow = true;
    plant.add(saucer);
  }

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(potTopR, isUrn ? 0.115 : 0.1, potH, 20), potMat);
  pot.position.y = potH / 2 + potYOffset;
  pot.castShadow = true;
  pot.receiveShadow = true;
  plant.add(pot);

  const potLip = new THREE.Mesh(new THREE.TorusGeometry(potTopR + 0.002, 0.014, 10, 24), potMat);
  potLip.rotation.x = Math.PI / 2;
  potLip.position.y = potH - 0.005 + potYOffset;
  potLip.castShadow = true;
  plant.add(potLip);

  const potGroove = new THREE.Mesh(new THREE.TorusGeometry(potTopR - 0.008, 0.0045, 8, 22), soilMat);
  potGroove.rotation.x = Math.PI / 2;
  potGroove.position.y = potH - 0.042 + potYOffset;
  plant.add(potGroove);

  const soil = new THREE.Mesh(new THREE.CircleGeometry(potTopR - 0.01, 18), soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = potH - 0.012 + potYOffset;
  plant.add(soil);

  const leafMats = leafHexes.map((hex) =>
    track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex),
        roughness: 0.54,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    )
  );
  const stemMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#5A4634'), roughness: 0.78 })
  );

  if (species === 'ficus') {
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, potH + potYOffset - 0.02, 0),
      new THREE.Vector3(0.02, potH + potYOffset + 0.16, -0.01),
      new THREE.Vector3(-0.015, potH + potYOffset + 0.34, 0.015),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.014, 8, false), stemMat);
    trunk.castShadow = true;
    plant.add(trunk);

    const canopyOffsets = [
      [0.0, potH + potYOffset + 0.39, 0.0, 0.15, 0],
      [-0.09, potH + potYOffset + 0.31, 0.05, 0.11, 1],
      [0.09, potH + potYOffset + 0.33, -0.04, 0.115, 0],
      [0.02, potH + potYOffset + 0.28, -0.08, 0.095, 1],
      [-0.03, potH + potYOffset + 0.45, 0.03, 0.105, 1],
    ];
    for (const [cx, cy, cz, cr, mIdx] of canopyOffsets) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), leafMats[mIdx % leafMats.length]);
      puff.scale.set(1.15, 0.8, 1.15);
      puff.position.set(cx, cy, cz);
      puff.castShadow = true;
      puff.receiveShadow = true;
      plant.add(puff);
    }
  } else if (species === 'snake') {
    const bladeGeo = track(new THREE.PlaneGeometry(0.052, 0.44, 2, 6));
    const bPos = bladeGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const bx = bPos.getX(i);
      const by = bPos.getY(i);
      const t = Math.max(0, Math.min(1, (by + 0.22) / 0.44));
      bPos.setX(i, bx * Math.pow(1 - t * 0.82, 0.7));
      bPos.setZ(i, Math.sin(t * Math.PI) * 0.016);
    }
    bPos.needsUpdate = true;
    bladeGeo.translate(0, 0.22, 0);
    bladeGeo.computeVertexNormals();

    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + (i % 2) * 0.2;
      const r = 0.02 + (i % 3) * 0.022;
      const blade = new THREE.Mesh(bladeGeo, leafMats[i % leafMats.length]);
      blade.scale.set(1, 0.72 + (i % 3) * 0.2, 1);
      blade.position.set(Math.cos(ang) * r, potH - 0.02 + potYOffset, Math.sin(ang) * r);
      blade.rotation.y = -ang + Math.PI / 2;
      blade.rotation.x = 0.08 + (i % 3) * 0.06;
      blade.castShadow = true;
      blade.receiveShadow = false;
      plant.add(blade);
    }
  } else if (species === 'olive') {
    const limbs = [
      [
        [0, potH - 0.02 + potYOffset, 0],
        [-0.04, potH + 0.16 + potYOffset, 0.02],
        [-0.09, potH + 0.34 + potYOffset, 0.04],
      ],
      [
        [0, potH + 0.08 + potYOffset, 0],
        [0.05, potH + 0.24 + potYOffset, -0.02],
        [0.11, potH + 0.4 + potYOffset, -0.03],
      ],
    ];
    limbs.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.012, 8, false), stemMat);
      limb.castShadow = true;
      plant.add(limb);
    });
    const clusters = [
      [-0.09, potH + 0.36 + potYOffset, 0.04, 0.11, 0],
      [0.11, potH + 0.42 + potYOffset, -0.03, 0.12, 1],
      [0.01, potH + 0.46 + potYOffset, 0.01, 0.095, 0],
      [-0.02, potH + 0.28 + potYOffset, -0.06, 0.085, 1],
    ];
    for (const [cx, cy, cz, cr, mIdx] of clusters) {
      const cluster = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), leafMats[mIdx % leafMats.length]);
      cluster.scale.set(1.25, 0.7, 1.15);
      cluster.position.set(cx, cy, cz);
      cluster.castShadow = true;
      plant.add(cluster);
    }
  } else {
    const leafBladeGeo = track(createLeafBladeGeometry());
    const leafCount = 12;
    for (let i = 0; i < leafCount; i++) {
      const angle = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.24;
      const tier = i % 3;
      const h = 0.22 + tier * 0.12;
      const tilt = 0.32 + tier * 0.16;

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, h, 8), stemMat);
      stem.position.set(Math.cos(angle) * 0.03, 0.25 + potYOffset + h * 0.4, Math.sin(angle) * 0.03);
      stem.rotation.z = -Math.cos(angle) * tilt * 0.45;
      stem.rotation.x = Math.sin(angle) * tilt * 0.45;
      stem.castShadow = true;
      plant.add(stem);

      const leaf = new THREE.Mesh(leafBladeGeo, leafMats[i % leafMats.length]);
      const leafScale = 0.85 + tier * 0.16;
      leaf.scale.setScalar(leafScale);
      const rOut = 0.045 + tier * 0.032;
      leaf.position.set(Math.cos(angle) * rOut, 0.25 + potYOffset + h * 0.85, Math.sin(angle) * rOut);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -angle + Math.PI / 2;
      leaf.rotation.x = 0.62 + tier * 0.18;
      leaf.castShadow = true;
      leaf.receiveShadow = false;
      plant.add(leaf);
    }
  }

  group.add(plant);
  return plant;
}

function addKambojaTree(group, track, x, y, z, scale = 1.0, rotY = 0) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);
  tree.rotation.y = rotY;
  tree.scale.setScalar(scale);

  const barkMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#6F6354'), roughness: 0.9 })
  );
  const foliageDarkMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#355E34'), roughness: 0.72 })
  );
  const foliageMidMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#42703E'), roughness: 0.7 })
  );
  const foliageLightMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#53874B'), roughness: 0.68 })
  );
  const petalMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#FAF6EE'), roughness: 0.42 })
  );
  const centerMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#E3AA3B'), roughness: 0.4 })
  );

  // Curved forked trunk with flared ground collar
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.02, 0.36, 0.01),
    new THREE.Vector3(0.03, 0.72, -0.02),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.068, 10, false), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.115, 0.085, 12), barkMat);
  rootFlare.position.y = 0.042;
  rootFlare.castShadow = true;
  rootFlare.receiveShadow = true;
  tree.add(rootFlare);

  const branches = [
    { end: [0.36, 1.18, 0.14], mid: [0.16, 0.92, 0.06] },
    { end: [-0.34, 1.14, 0.22], mid: [-0.14, 0.9, 0.1] },
    { end: [-0.26, 1.24, -0.32], mid: [-0.1, 0.96, -0.14] },
    { end: [0.3, 1.22, -0.26], mid: [0.14, 0.95, -0.12] },
  ];

  const leafMats = [foliageDarkMat, foliageMidMat, foliageLightMat];
  branches.forEach((b, idx) => {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.68, -0.01),
      new THREE.Vector3(...b.mid),
      new THREE.Vector3(...b.end),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 10, 0.034, 8, false), barkMat);
    limb.castShadow = true;
    tree.add(limb);

    // 2-tier Plumeria (kamboja) leaf rosette at each branch tip + blossoms
    const [ex, ey, ez] = b.end;
    const leafGeo = track(new THREE.SphereGeometry(0.055, 8, 6));
    for (let l = 0; l < 6; l++) {
      const la = idx * 0.6 + (l / 6) * Math.PI * 2 + 0.3;
      const underLeaf = new THREE.Mesh(leafGeo, foliageDarkMat);
      underLeaf.scale.set(0.68, 0.14, 2.55);
      underLeaf.position.set(ex + Math.cos(la) * 0.17, ey - 0.015, ez + Math.sin(la) * 0.17);
      underLeaf.rotation.y = -la + Math.PI / 2;
      underLeaf.rotation.x = 0.42;
      underLeaf.castShadow = true;
      underLeaf.receiveShadow = true;
      tree.add(underLeaf);
    }
    for (let l = 0; l < 7; l++) {
      const la = idx * 0.9 + (l / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, leafMats[(idx + l) % leafMats.length]);
      leaf.scale.set(0.62, 0.14, 2.35);
      leaf.position.set(ex + Math.cos(la) * 0.14, ey + 0.03 + (l % 2) * 0.025, ez + Math.sin(la) * 0.14);
      leaf.rotation.y = -la + Math.PI / 2;
      leaf.rotation.x = 0.28 + (l % 3) * 0.1;
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      tree.add(leaf);
    }

    for (let k = 0; k < 4; k++) {
      const ba = idx * 1.4 + k * 1.55;
      const bx = ex + Math.cos(ba) * 0.085;
      const bz = ez + Math.sin(ba) * 0.085;
      const by = ey + 0.075 + (k % 2) * 0.02;
      const blossom = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.01, 0.014, 5), petalMat);
      blossom.position.set(bx, by, bz);
      blossom.rotation.set(0.24, ba, 0.22);
      tree.add(blossom);

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), centerMat);
      core.position.set(bx, by + 0.007, bz);
      tree.add(core);
    }
  });

  // Central leader branch carrying the top leaf rosette
  const leaderCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.68, -0.01),
    new THREE.Vector3(0.0, 1.0, 0.02),
    new THREE.Vector3(0.0, 1.3, 0.0),
  ]);
  const leader = new THREE.Mesh(new THREE.TubeGeometry(leaderCurve, 10, 0.032, 8, false), barkMat);
  leader.castShadow = true;
  tree.add(leader);

  // Top center leaf rosette + blossoms + scattered fallen petals beneath trunk
  const topLeafGeo = track(new THREE.SphereGeometry(0.058, 8, 6));
  for (let l = 0; l < 8; l++) {
    const la = (l / 8) * Math.PI * 2 + 0.25;
    const leaf = new THREE.Mesh(topLeafGeo, leafMats[l % leafMats.length]);
    leaf.scale.set(0.64, 0.14, 2.45);
    leaf.position.set(Math.cos(la) * 0.15, 1.32 + (l % 2) * 0.03, Math.sin(la) * 0.15);
    leaf.rotation.y = -la + Math.PI / 2;
    leaf.rotation.x = 0.25 + (l % 2) * 0.12;
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    tree.add(leaf);
  }
  for (let k = 0; k < 3; k++) {
    const ka = k * 2.09;
    const kx = Math.cos(ka) * 0.07;
    const kz = Math.sin(ka) * 0.07;
    const blossom = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.01, 0.014, 5), petalMat);
    blossom.position.set(kx, 1.37, kz);
    blossom.rotation.set(0.18, ka, 0.18);
    tree.add(blossom);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), centerMat);
    core.position.set(kx, 1.378, kz);
    tree.add(core);
  }
  for (let fp = 0; fp < 6; fp++) {
    const fa = fp * 1.15 + 0.4;
    const fr = 0.18 + (fp % 3) * 0.11;
    const fx = Math.cos(fa) * fr;
    const fz = Math.sin(fa) * fr;
    const fBlossom = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.008, 0.008, 5), petalMat);
    fBlossom.position.set(fx, 0.006, fz);
    fBlossom.rotation.y = fa;
    tree.add(fBlossom);
    const fCore = new THREE.Mesh(new THREE.SphereGeometry(0.008, 5, 5), centerMat);
    fCore.position.set(fx, 0.011, fz);
    tree.add(fCore);
  }

  group.add(tree);
  return tree;
}

function addBookStack(group, track, x, y, z, colors = ['#8F3B2E', '#2D4F4B', '#D9A441'], rotY = 0) {
  const stack = new THREE.Group();
  stack.position.set(x, y, z);
  stack.rotation.y = rotY;

  const pageMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#F3EDE0'), roughness: 0.85 })
  );

  let curY = 0;
  colors.forEach((hex, idx) => {
    const bw = 0.18 - idx * 0.014;
    const bd = 0.24 - idx * 0.015;
    const bh = 0.026;
    const coverMat = track(
      new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.62 })
    );
    const book = new THREE.Group();
    book.position.y = curY + bh / 2;
    book.rotation.y = (idx - 1) * 0.14;

    addBox(book, bw, bh, bd, coverMat, 0, 0, 0, true);
    addBox(book, bw - 0.008, bh - 0.007, bd - 0.01, pageMat, 0.005, 0, 0, false);
    stack.add(book);
    curY += bh;
  });

  group.add(stack);
  return stack;
}

function addWallFrame(group, track, x, y, z, w, h, rotY, artTex, frameMat) {
  const frameGroup = new THREE.Group();
  frameGroup.position.set(x, y, z);
  frameGroup.rotation.y = rotY;

  const border = 0.032;
  const depth = 0.028;

  addBox(frameGroup, w + border * 2, border, depth, frameMat, 0, h / 2 + border / 2, 0, true);
  addBox(frameGroup, w + border * 2, border, depth, frameMat, 0, -h / 2 - border / 2, 0, true);
  addBox(frameGroup, border, h, depth, frameMat, -w / 2 - border / 2, 0, 0, true);
  addBox(frameGroup, border, h, depth, frameMat, w / 2 + border / 2, 0, 0, true);

  const matBoardMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#F6F2EA'), roughness: 0.88 })
  );
  addBox(frameGroup, w, h, 0.012, matBoardMat, 0, 0, -0.004, false);

  const artMat = track(
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.72, metalness: 0.02 })
  );
  const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), artMat);
  artPlane.position.z = 0.004;
  frameGroup.add(artPlane);

  group.add(frameGroup);
  return frameGroup;
}

function addWallSconce(group, track, x, y, z, rotY, brassMat) {
  const sconce = new THREE.Group();
  sconce.position.set(x, y, z);
  sconce.rotation.y = rotY;

  const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 18), brassMat);
  backPlate.rotation.x = Math.PI / 2;
  sconce.add(backPlate);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.075, 10), brassMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, 0, 0.04);
  sconce.add(arm);

  const shadeMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFF5E2'),
      emissive: new THREE.Color('#FFA84C'),
      emissiveIntensity: 0.85,
      roughness: 0.35,
    })
  );
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.14, 18), shadeMat);
  shade.position.set(0, 0.04, 0.078);
  shade.castShadow = true;
  sconce.add(shade);

  group.add(sconce);
  return sconce;
}

function addWainscotPanels(group, wallMat, trimMat) {
  const railH = 0.88;
  addBox(group, 4.54, 0.045, 0.032, trimMat, 0.03, railH, -1.768, false);
  addBox(group, 0.032, 0.045, 3.66, trimMat, -2.168, railH, 0.01, false);

  addBox(group, 4.52, railH - 0.09, 0.016, wallMat, 0.03, (railH + 0.09) / 2, -1.774, false);
  addBox(group, 0.016, railH - 0.09, 3.64, wallMat, -2.174, (railH + 0.09) / 2, 0.01, false);

  for (let bx = -1.85; bx <= 1.95; bx += 0.64) {
    addBox(group, 0.04, railH - 0.12, 0.022, trimMat, bx, (railH + 0.06) / 2, -1.768, false);
  }
  for (let bz = -1.45; bz <= 1.55; bz += 0.62) {
    addBox(group, 0.022, railH - 0.12, 0.04, trimMat, -2.168, (railH + 0.06) / 2, bz, false);
  }
}

/* -------------------------------------------------------------------------- */
/* Open-Air Diorama: B-05 Outdoor Green Grass Cemetery & Memorial Lawn        */
/* -------------------------------------------------------------------------- */

function buildOpenAirMemorialLawn(group, track, brassMat, warmWoodMat, darkWalnutMat, boothCfg) {
  const grassTex = track(createGrassTexture());
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  // Unified gallery plinth tray + visible soil cross-section + manicured turf lawn
  addUnifiedDioramaTray(group, track, 4.82, 4.02, boothCfg.code, boothCfg.name, darkWalnutMat, brassMat);

  const soilMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#5C4735'), roughness: 0.96 })
  );
  addBox(group, 4.82, 0.11, 4.02, soilMat, 0, -0.085, 0, true);

  const floorGeo = track(new THREE.BoxGeometry(4.82, 0.03, 4.02));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.name = 'booth_floor';
  floorMesh.position.set(0, -0.015, 0);
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const wroughtIronMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#2D302E'), roughness: 0.45, metalness: 0.72 })
  );
  const edgeStoneMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#787268'), roughness: 0.85 })
  );
  const pierCapMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#979084'), roughness: 0.82 })
  );

  // Sandstone curb + waist-high wrought-iron boundary fence + twin entrance gateposts. The front-right
  // corner (x 1.05..2.34, z 0.75..1.92) is left outside the fence as the stonemason's display apron.
  addBox(group, 4.76, 0.12, 0.09, edgeStoneMat, 0, 0.06, -1.94, true);
  addBox(group, 0.09, 0.12, 3.94, edgeStoneMat, -2.34, 0.06, 0, true);
  addBox(group, 1.84, 0.12, 0.09, edgeStoneMat, -1.46, 0.06, 1.92, true);
  addBox(group, 0.555, 0.12, 0.09, edgeStoneMat, 0.8175, 0.06, 1.92, true);
  addBox(group, 0.09, 0.12, 1.26, edgeStoneMat, 1.05, 0.06, 1.335, true);
  addBox(group, 1.38, 0.12, 0.09, edgeStoneMat, 1.695, 0.06, 0.75, true);
  addBox(group, 0.09, 0.12, 2.78, edgeStoneMat, 2.34, 0.06, -0.595, true);

  const addGardenPier = (px, pz, tall = false) => {
    const h = tall ? 1.05 : 0.82;
    const w = tall ? 0.22 : 0.16;
    addBox(group, w, h, w, edgeStoneMat, px, h / 2, pz, true);
    addBox(group, w + 0.05, 0.045, w + 0.05, pierCapMat, px, h + 0.022, pz, true);
    if (tall) {
      addBox(group, 0.12, 0.025, 0.12, pierCapMat, px, h + 0.055, pz, false);
    }
  };

  for (const [px, pz] of [
    [-2.34, -1.94],
    [-0.78, -1.94],
    [0.78, -1.94],
    [2.34, -1.94],
    [-2.34, -0.64],
    [-2.34, 0.66],
    [-2.34, 1.92],
    [2.34, -0.64],
    [2.34, 0.75],
    [1.05, 0.75],
    [1.05, 1.92],
  ]) {
    addGardenPier(px, pz, false);
  }
  addGardenPier(-0.58, 1.92, true);
  addGardenPier(0.58, 1.92, true);

  const runFenceSpan = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const spanGroup = new THREE.Group();
    spanGroup.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    spanGroup.rotation.y = angle;
    addBox(spanGroup, 0.022, 0.022, len, wroughtIronMat, 0, 0.2, 0, true);
    addBox(spanGroup, 0.026, 0.024, len, wroughtIronMat, 0, 0.72, 0, true);
    const picketCount = Math.max(2, Math.floor((len - 0.18) / 0.14));
    for (let i = 0; i <= picketCount; i++) {
      const zPos = -len / 2 + 0.12 + (i / Math.max(1, picketCount)) * (len - 0.24);
      addBox(spanGroup, 0.014, 0.64, 0.014, wroughtIronMat, 0, 0.44, zPos, true);
    }
    group.add(spanGroup);
  };

  runFenceSpan(-2.34, -1.94, -0.78, -1.94);
  runFenceSpan(-0.78, -1.94, 0.78, -1.94);
  runFenceSpan(0.78, -1.94, 2.34, -1.94);
  runFenceSpan(-2.34, -1.94, -2.34, -0.64);
  runFenceSpan(-2.34, -0.64, -2.34, 0.66);
  runFenceSpan(-2.34, 0.66, -2.34, 1.92);
  runFenceSpan(-2.34, 1.92, -0.58, 1.92);
  runFenceSpan(0.58, 1.92, 1.05, 1.92);
  runFenceSpan(1.05, 1.92, 1.05, 0.75);
  runFenceSpan(1.05, 0.75, 2.34, 0.75);
  runFenceSpan(2.34, 0.75, 2.34, -0.64);
  runFenceSpan(2.34, -0.64, 2.34, -1.94);

  // 1. GRAVE PLOT (MAKAM) coaxial with nisan-buku at (-0.72, 0.08, -0.78), square to the fence.
  //    Adult-length kijing: 2.15 m outer, 1.86 m earth bed from headstone to footstone.
  const gravePlot = new THREE.Group();
  gravePlot.position.set(-0.72, 0, -0.78);
  addContactShadow(gravePlot, track, 0, 0.72, 1.18, 2.3, 0.34, 'rect', 0.0025);

  const kijingStoneMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#ABA497'), roughness: 0.84 })
  );
  // Dark earthy cemetery soil & moss bed so white/gold frangipani petals stand out crisply
  const graveEarthMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#4C4338'), roughness: 0.96 })
  );

  // 2-tier rounded kijing curb (flush top y = 0.08) + dome-capped footstone. These parts share
  // graveFrameMat, which the engine swaps for the stone picked on the sampel-finishing panel.
  const graveFrameMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#ABA497'), roughness: 0.84 })
  );
  const graveFrameMeshes = [
    addRoundedBox(gravePlot, 1.04, 0.044, 2.15, graveFrameMat, 0, 0.022, 0.72, 0.02, 0.008, true),
    addRoundedBox(gravePlot, 0.94, 0.044, 2.05, graveFrameMat, 0, 0.058, 0.72, 0.02, 0.008, true),
    addBox(gravePlot, 0.24, 0.12, 0.08, graveFrameMat, 0, 0.14, 1.64, true),
  ];
  addBox(gravePlot, 0.7, 0.016, 1.86, graveEarthMat, 0, 0.082, 0.72, false);
  const footCapGeo = track(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16, 1, false, -Math.PI / 2, Math.PI));
  footCapGeo.rotateX(-Math.PI / 2);
  const footCap = new THREE.Mesh(footCapGeo, graveFrameMat);
  footCap.position.set(0, 0.2, 1.64);
  footCap.castShadow = true;
  gravePlot.add(footCap);
  graveFrameMeshes.push(footCap);

  // Terracotta flower-water pitcher (kendi) on a flat foot ring, standing on the 0.12 m kijing rim
  const kendiMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#A8583B'), roughness: 0.72 }));
  const kendiFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.014, 14), kendiMat);
  kendiFoot.position.set(0.415, 0.087, 1.45);
  gravePlot.add(kendiFoot);
  const kendiBody = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), kendiMat);
  kendiBody.position.set(0.415, 0.139, 1.45);
  kendiBody.castShadow = true;
  gravePlot.add(kendiBody);
  const kendiNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.065, 12), kendiMat);
  kendiNeck.position.set(0.415, 0.199, 1.45);
  kendiNeck.castShadow = true;
  gravePlot.add(kendiNeck);
  const kendiRim = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0045, 8, 16), kendiMat);
  kendiRim.rotation.x = Math.PI / 2;
  kendiRim.position.set(0.415, 0.232, 1.45);
  gravePlot.add(kendiRim);
  const kendiSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, 0.045, 10), kendiMat);
  kendiSpout.position.set(0.375, 0.164, 1.48);
  kendiSpout.rotation.z = 0.65;
  kendiSpout.rotation.y = 0.55;
  gravePlot.add(kendiSpout);

  // Organic non-repeating pseudo-random scatter of frangipani petals over the grave earth bed
  const petalGeo = track(new THREE.CylinderGeometry(0.023, 0.008, 0.006, 5));
  const petalMat = track(new THREE.MeshStandardMaterial({ roughness: 0.52 }));
  const petalCount = 56;
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const pDummy = new THREE.Object3D();
  const petalColors = ['#FAF6EE', '#F3E19D', '#FFFFFF', '#E9C45A'];
  const hash01 = (n) => {
    const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let i = 0; i < petalCount; i++) {
    const u = hash01(i * 2 + 1);
    const v = hash01(i * 2 + 2);
    const px = -0.3 + u * 0.6;
    const pz = 0.2 + v * 1.3;
    pDummy.position.set(px, 0.093, pz);
    pDummy.rotation.set(0.14 * hash01(i + 19), hash01(i + 37) * Math.PI * 2, 0.12 * hash01(i + 53));
    pDummy.scale.setScalar(0.75 + hash01(i + 71) * 0.55);
    pDummy.updateMatrix();
    petals.setMatrixAt(i, pDummy.matrix);
    petals.setColorAt(i, new THREE.Color(petalColors[i % petalColors.length]));
  }
  petals.instanceMatrix.needsUpdate = true;
  if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  gravePlot.add(petals);
  group.add(gravePlot);

  // 2. STEPPED STONE PEDESTAL (TUGU) FOR THE DEDICATION PRASASTI at the head of the central path
  //    (0.55, 0, -1.25), square to the fence, top y = 0.56
  const monumentPad = new THREE.Group();
  monumentPad.position.set(0.55, 0, -1.25);
  addContactShadow(monumentPad, track, 0, 0, 1.02, 0.78, 0.32, 'rect', 0.0025);
  const padStoneMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#8E877C'), roughness: 0.82 })
  );
  addBox(monumentPad, 0.94, 0.06, 0.7, padStoneMat, 0, 0.03, 0, true);
  addBox(monumentPad, 0.82, 0.06, 0.58, kijingStoneMat, 0, 0.09, 0, true);
  addBox(monumentPad, 0.66, 0.34, 0.42, padStoneMat, 0, 0.29, 0, true);
  addBox(monumentPad, 0.74, 0.1, 0.5, kijingStoneMat, 0, 0.51, 0, true);
  group.add(monumentPad);

  // Stone entrance threshold slab between gateposts + branching stepping-stone paths
  addRoundedBox(group, 1.04, 0.024, 0.34, padStoneMat, 0, 0.012, 1.9, 0.02, 0.008, true);
  const stepPositions = [
    [0.0, 1.62, 0.05],
    [0.1, 1.24, 0.1],
    [0.22, 0.72, -0.06],
    [0.3, 0.18, -0.12],
    [0.36, -0.2, -0.15],
    [0.48, -0.66, -0.05],
    [-0.36, 1.36, 0.32],
    [-0.94, 1.42, 0.2],
    [-0.08, 0.5, -0.1],
    [-0.08, -0.06, 0.15],
  ];
  for (const [sx, sz, ry] of stepPositions) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.022, 7), kijingStoneMat);
    step.scale.set(1.15, 1, 0.82);
    step.position.set(sx, 0.011, sz);
    step.rotation.y = ry;
    step.receiveShadow = true;
    group.add(step);
  }

  // 3. STONEMASON'S DISPLAY APRON OUTSIDE THE FENCE: paved corner beside the gate with a slim
  //    waist-high granite podium for sampel-finishing (1.72, 0, 1.16), rotY = -0.35, top y = 0.78
  addBox(group, 1.28, 0.02, 1.18, padStoneMat, 1.75, 0.01, 1.4, true);
  const samplePodium = new THREE.Group();
  samplePodium.position.set(1.72, 0, 1.16);
  samplePodium.rotation.y = -0.35;
  addContactShadow(samplePodium, track, 0, 0, 0.82, 0.54, 0.32, 'rect', 0.021);
  addBox(samplePodium, 0.72, 0.06, 0.44, edgeStoneMat, 0, 0.05, 0, true);
  addBox(samplePodium, 0.58, 0.68, 0.32, padStoneMat, 0, 0.42, 0, true);
  addRoundedBox(samplePodium, 0.7, 0.04, 0.42, kijingStoneMat, 0, 0.76, 0, 0.02, 0.008, true);
  group.add(samplePodium);

  // 4. TWO SCULPTED KAMBOJA TREES + LIT STONE LANTERNS + PEBBLES + LOW MOSS SHRUBS
  addKambojaTree(group, track, -1.88, 0, -1.36, 1.4, 0.4);
  addKambojaTree(group, track, 1.72, 0, -1.36, 1.32, -0.8);
  addContactShadow(group, track, -1.88, -1.36, 0.52, 0.52, 0.38, 'round', 0.0025);
  addContactShadow(group, track, 1.72, -1.36, 0.52, 0.52, 0.38, 'round', 0.0025);

  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFF0CC'),
      emissive: new THREE.Color('#FFA942'),
      emissiveIntensity: 1.5,
      roughness: 0.25,
    })
  );
  const warmHaloCanvas = document.createElement('canvas');
  warmHaloCanvas.width = 128;
  warmHaloCanvas.height = 128;
  const wCtx = warmHaloCanvas.getContext('2d');
  const wGrad = wCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
  wGrad.addColorStop(0.0, 'rgba(255, 198, 96, 0.38)');
  wGrad.addColorStop(0.55, 'rgba(255, 178, 72, 0.14)');
  wGrad.addColorStop(1.0, 'rgba(255, 165, 58, 0.0)');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 128, 128);
  const warmHaloTex = track(new THREE.CanvasTexture(warmHaloCanvas));
  warmHaloTex.colorSpace = THREE.SRGBColorSpace;
  const warmHaloMat = track(
    new THREE.MeshBasicMaterial({
      map: warmHaloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  for (const [gx, gz] of [
    [-0.58, 1.92],
    [0.58, 1.92],
  ]) {
    addBox(group, 0.09, 0.09, 0.09, lanternGlowMat, gx, 1.16, gz, false);
    for (const mx of [-0.044, 0.044]) {
      for (const mz of [-0.044, 0.044]) {
        addBox(group, 0.014, 0.095, 0.014, wroughtIronMat, gx + mx, 1.16, gz + mz, true);
      }
    }
    const gCap = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.065, 4), edgeStoneMat);
    gCap.rotation.y = Math.PI / 4;
    gCap.position.set(gx, 1.235, gz);
    gCap.castShadow = true;
    group.add(gCap);
    addPracticalPoint(group, '#FFB755', 1.65, 2.3, [gx, 1.16, gz], 1.5);
  }
  // Two low path bollards lighting the grave and the dedication stone
  const mullionMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#3F3A34'), roughness: 0.78 }));
  for (const [lx, lz] of [
    [-1.7, 0.24],
    [1.08, -0.48],
  ]) {
    addContactShadow(group, track, lx, lz, 0.34, 0.34, 0.32, 'round', 0.0025);
    addBox(group, 0.22, 0.06, 0.22, padStoneMat, lx, 0.03, lz, true);
    addBox(group, 0.11, 0.24, 0.11, padStoneMat, lx, 0.18, lz, true);
    addBox(group, 0.12, 0.11, 0.12, lanternGlowMat, lx, 0.36, lz, false);
    for (const mx of [-0.058, 0.058]) {
      for (const mz of [-0.058, 0.058]) {
        addBox(group, 0.018, 0.12, 0.018, mullionMat, lx + mx, 0.36, lz + mz, true);
      }
    }
    // Flat stone cap: a plain garden bollard light, as used along memorial-park paths
    addBox(group, 0.17, 0.04, 0.17, padStoneMat, lx, 0.435, lz, true);
    addPracticalPoint(group, '#FFB755', 1.65, 2.3, [lx, 0.36, lz], 1.5);
    const haloPoolGeo = track(new THREE.PlaneGeometry(0.95, 0.95));
    haloPoolGeo.rotateX(-Math.PI / 2);
    const haloPool = new THREE.Mesh(haloPoolGeo, warmHaloMat);
    haloPool.position.set(lx, 0.003, lz);
    group.add(haloPool);
  }

  // Instanced smooth river pebbles around both tree roots
  const pebbleGeo = track(new THREE.SphereGeometry(0.05, 9, 7));
  const pebbleMat = track(new THREE.MeshStandardMaterial({ roughness: 0.78 }));
  const pebbleCount = 32;
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  pebbles.castShadow = true;
  pebbles.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const pColors = ['#69645D', '#8C8477', '#CFC7B8', '#52504C'];
  for (let i = 0; i < pebbleCount; i++) {
    const px = i < 16 ? -1.88 + ((i * 37) % 100) / 100 - 0.5 : 1.42 + ((i * 53) % 60) / 100;
    const pz = i < 16 ? -1.55 + ((i * 29) % 70) / 100 : -1.78 + ((i * 41) % 50) / 100;
    dummy.position.set(px, 0.015, pz);
    dummy.scale.set(0.8 + (i % 4) * 0.22, 0.42, 0.75 + (i % 3) * 0.2);
    dummy.rotation.y = i * 0.85;
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
    pebbles.setColorAt(i, new THREE.Color(pColors[i % pColors.length]));
  }
  pebbles.instanceMatrix.needsUpdate = true;
  if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true;
  group.add(pebbles);

  // Soft low garden shrubs & ornamental stone border tufts near perimeter & trees
  const shrubGeo = track(new THREE.DodecahedronGeometry(0.09, 1));
  const shrubMat = track(new THREE.MeshStandardMaterial({ roughness: 0.88 }));
  const shrubPositions = [
    [-2.08, -1.62, 1.3],
    [-1.62, -1.65, 1.0],
    [-2.12, -1.12, 1.1],
    [1.62, -1.62, 1.15],
    [2.08, -1.58, 1.35],
    [2.12, -1.08, 1.05],
    [-1.94, 0.22, 0.95],
    [1.92, -0.68, 1.0],
    [-2.14, 1.8, 0.9],
    [2.14, 0.32, 1.05],
  ];
  const shrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubPositions.length);
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  const sColors = ['#3B6B36', '#4E8242', '#2E562A'];
  shrubPositions.forEach(([sx, sz, sc], idx) => {
    dummy.position.set(sx, 0.042 * sc, sz);
    dummy.scale.set(sc * 1.2, sc * 0.65, sc * 1.1);
    dummy.rotation.set(0.1, idx * 0.9, 0);
    dummy.updateMatrix();
    shrubs.setMatrixAt(idx, dummy.matrix);
    shrubs.setColorAt(idx, new THREE.Color(sColors[idx % sColors.length]));
  });
  shrubs.instanceMatrix.needsUpdate = true;
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  group.add(shrubs);

  // 3D instanced multi-blade meadow clumps & wildflowers across lawn
  const tuftGeo = track(new THREE.ConeGeometry(0.022, 0.105, 4));
  const tuftMat = track(new THREE.MeshStandardMaterial({ roughness: 0.84 }));
  const tuftCount = 192;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const tuftColors = ['#4B7C3B', '#689C4A', '#345E2B', '#7BA852'];
  const tuftAnchors = [
    [-1.42, -0.22],
    [-1.48, 0.32],
    [-1.52, 0.84],
    [-0.24, 0.98],
    [-0.12, 0.25],
    [0.02, -0.9],
    [1.18, -0.82],
    [1.04, -0.44],
    [1.68, -0.74],
    [-1.88, -1.24],
    [1.72, -1.24],
    [-0.78, -1.78],
    [0.78, -1.78],
    [-2.18, -0.64],
    [-2.18, 1.72],
    [-0.72, 1.78],
    [0.72, 1.78],
    [2.05, -0.2],
    [1.3, 0.5],
    [-0.12, -1.42],
    [0.98, 0.08],
    [-1.25, -1.55],
    [0.0, 0.45],
    [1.45, 0.45],
    [-0.3, 1.62],
    [2.12, 0.62],
    [-2.05, -0.15],
  ];
  for (let i = 0; i < tuftCount; i++) {
    const [ax, az] = tuftAnchors[i % tuftAnchors.length];
    const blade = Math.floor(i / tuftAnchors.length);
    const fanAngle = (blade / 6.5) * Math.PI * 2 + (i % 3) * 0.4;
    const ox = Math.cos(fanAngle) * (0.025 + (blade % 2) * 0.025);
    const oz = Math.sin(fanAngle) * (0.025 + (blade % 2) * 0.025);
    dummy.position.set(ax + ox, 0.044, az + oz);
    dummy.scale.set(1, 0.75 + (i % 4) * 0.22, 1);
    dummy.rotation.set(Math.sin(fanAngle) * 0.34, fanAngle, -Math.cos(fanAngle) * 0.34);
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
    tufts.setColorAt(i, new THREE.Color(tuftColors[i % tuftColors.length]));
  }
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  group.add(tufts);

  // Paver pad (top y = 0.024) under the bangku-taman product at (-1.92, 0.024, 1.0), set beside the grave
  addBox(group, 0.6, 0.024, 1.36, padStoneMat, -1.92, 0.012, 1.0, false);

  void brassMat;
  return { floorMesh, floorMat, graveFrameMat, graveFrameMeshes };
}

/* -------------------------------------------------------------------------- */
/* Main Diorama Builder                                                       */
/* -------------------------------------------------------------------------- */

export function buildShowroomBooth(boothCfg) {
  const group = new THREE.Group();
  group.name = `booth_${boothCfg.id}`;
  const disposables = [];

  const track = (res) => {
    disposables.push(res);
    return res;
  };

  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#AE8140'), roughness: 0.28, metalness: 0.85 })
  );
  const warmWoodMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#7C5B3C'), roughness: 0.62, metalness: 0.04 })
  );
  const darkWalnutTex = track(createWoodGrainTexture('#5B3E29', '#3B2516'));
  const darkWalnutMat = track(
    new THREE.MeshStandardMaterial({ map: darkWalnutTex, roughness: 0.48, metalness: 0.04 })
  );
  const lightOakMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#B58E63'), roughness: 0.65, metalness: 0.03 })
  );
  const trimDarkMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#342A22'), roughness: 0.48, metalness: 0.35 })
  );
  const trimIvoryMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#EAE2D4'), roughness: 0.72, metalness: 0.04 })
  );
  const plinthMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#EFE9DE'), roughness: 0.72, metalness: 0.04 })
  );
  const stoneCounterMat = track(
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#DDD3C3'), roughness: 0.48, metalness: 0.06 })
  );

  // Branch directly to Open-Air Lawn for B-05 (no tall walls)
  if (boothCfg.openAir) {
    const { floorMesh, floorMat, graveFrameMat, graveFrameMeshes } = buildOpenAirMemorialLawn(
      group,
      track,
      brassMat,
      warmWoodMat,
      darkWalnutMat,
      boothCfg
    );
    return {
      group,
      floorMesh,
      floorMat,
      graveFrameMat,
      graveFrameMeshes,
      dispose() {
        group.traverse((obj) => {
          if (obj.isMesh && obj.geometry) obj.geometry.dispose();
        });
        for (const item of disposables) {
          if (item && typeof item.dispose === 'function') item.dispose();
        }
      },
    };
  }

  /* ---------------------- INDOOR ARCHITECTURAL DIORAMAS ------------------- */
  const windowMaterials = [];
  const glassMaterials = [];
  const sunPatchMaterials = [];
  const daylightSpots = [];
  const isDarkFloor = boothCfg.id === 'dekorasi-seni';
  const groutHex = isDarkFloor ? '#524132' : boothCfg.id === 'dapur-sanitasi' ? '#9B8C76' : '#C5B8A3';
  const floorTex = track(createTileGridTexture(boothCfg.floorColor || '#DFD4C3', groutHex));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: isDarkFloor ? 0.52 : 0.66,
      metalness: 0.04,
    })
  );

  const backWallTex = track(createPlasterTexture(boothCfg.wallColor || '#4E6357'));
  const backWallMat = track(
    new THREE.MeshStandardMaterial({ map: backWallTex, roughness: 0.88, metalness: 0.02 })
  );
  const sideWallTex = track(createPlasterTexture(boothCfg.accentWallColor || '#A96146'));
  const sideWallMat = track(
    new THREE.MeshStandardMaterial({ map: sideWallTex, roughness: 0.88, metalness: 0.02 })
  );
  const wainscotMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(boothCfg.wainscotColor || '#3C4D43'),
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  // 1. Floor Deck (flush y = 0) + Unified Gallery Plinth Tray + Wall-Floor AO
  const floorGeo = track(new THREE.BoxGeometry(4.6, 0.14, 3.8));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.name = 'booth_floor';
  floorMesh.position.set(0, -0.07, 0);
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  addUnifiedDioramaTray(group, track, 4.6, 3.8, boothCfg.code, boothCfg.name, darkWalnutMat, brassMat);
  addWallFloorAO(group, track);

  // 2. Colored Architectural L-Walls (No store signboard, no industrial track rail)
  const wallH = 2.52;
  addBox(group, 4.6, wallH, 0.12, backWallMat, 0, wallH / 2, -1.84, true);
  if (boothCfg.id === 'furnitur-lantai') {
    addBox(group, 0.12, wallH, 2.18, sideWallMat, -2.24, wallH / 2, -0.81, true);
    addBox(group, 0.12, wallH, 0.48, sideWallMat, -2.24, wallH / 2, 1.60, true);
    addBox(group, 0.12, 0.97, 1.08, sideWallMat, -2.24, 0.485, 0.82, true);
    addBox(group, 0.12, 0.35, 1.08, sideWallMat, -2.24, 2.345, 0.82, true);
  } else {
    addBox(group, 0.12, wallH, 3.74, sideWallMat, -2.24, wallH / 2, -0.03, true);
  }

  const moldingMat = boothCfg.id === 'dapur-sanitasi' ? trimIvoryMat : trimDarkMat;
  addBox(group, 4.54, 0.09, 0.028, moldingMat, 0.03, 0.045, -1.77, false);
  addBox(group, 0.028, 0.09, 3.66, moldingMat, -2.17, 0.045, 0.01, false);
  addBox(group, 4.62, 0.055, 0.15, trimDarkMat, 0, wallH + 0.027, -1.84, false);
  addBox(group, 0.15, 0.055, 3.76, trimDarkMat, -2.24, wallH + 0.027, -0.03, false);

  if (boothCfg.id !== 'dekorasi-seni') {
    addWainscotPanels(group, wainscotMat, moldingMat);
  }

  /* ------------------------------------------------------------------------ */
  /* B-01: Lived-In Contemporary Living Room                                  */
  /* ------------------------------------------------------------------------ */
  if (boothCfg.id === 'furnitur-lantai') {
    const rugTex = track(createWovenRugTexture('#DFD4C1', '#9F5841', '#4E6357'));
    const rugMat = track(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.94 }));
    addBox(group, 2.85, 0.01, 2.1, rugMat, -0.14, 0.005, 0.25, false);

    // 3-Seater Terracotta Linen Sofa at (-0.14, 0, -0.96)
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(-0.14, 0, -0.96);
    addContactShadow(sofaGroup, track, 0, 0, 1.94, 0.92, 0.36, 'rect', 0.0025);
    const sofaTex = track(createFabricTexture('#B45A3E', '#96442C'));
    const sofaFabMat = track(new THREE.MeshStandardMaterial({ map: sofaTex, roughness: 0.9 }));
    const mustardTex = track(createFabricTexture('#D69C3B', '#BA8128'));
    const pillowMustardMat = track(new THREE.MeshStandardMaterial({ map: mustardTex, roughness: 0.88 }));
    const creamTex = track(createFabricTexture('#EFE6D6', '#DDD0BC'));
    const pillowCreamMat = track(new THREE.MeshStandardMaterial({ map: creamTex, roughness: 0.88 }));
    const pillowSageMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#5B7566'), roughness: 0.86 }));

    for (const [lx, lz] of [
      [-0.8, -0.3],
      [0.8, -0.3],
      [-0.8, 0.3],
      [0.8, 0.3],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.14, 12), darkWalnutMat);
      leg.position.set(lx, 0.07, lz);
      leg.castShadow = true;
      sofaGroup.add(leg);
    }
    addBox(sofaGroup, 1.74, 0.035, 0.72, darkWalnutMat, 0, 0.135, 0, false);
    addRoundedBox(sofaGroup, 1.78, 0.13, 0.76, sofaFabMat, 0, 0.215, 0, 0.04, 0.022, true);
    for (const cx of [-0.52, 0.0, 0.52]) {
      addRoundedBox(sofaGroup, 0.5, 0.11, 0.68, sofaFabMat, cx, 0.33, 0.03, 0.045, 0.024, true);
      addRoundedBox(sofaGroup, 0.49, 0.3, 0.12, sofaFabMat, cx, 0.5, -0.22, 0.045, 0.024, true);
    }
    addRoundedBox(sofaGroup, 1.78, 0.44, 0.14, sofaFabMat, 0, 0.48, -0.32, 0.045, 0.024, true);
    addRoundedBox(sofaGroup, 0.15, 0.34, 0.76, sofaFabMat, -0.82, 0.42, 0, 0.045, 0.022, true);
    addRoundedBox(sofaGroup, 0.15, 0.34, 0.76, sofaFabMat, 0.82, 0.42, 0, 0.045, 0.022, true);

    const p1 = addRoundedBox(sofaGroup, 0.24, 0.22, 0.1, pillowMustardMat, -0.62, 0.47, -0.08, 0.045, 0.025, true);
    p1.rotation.set(-0.22, 0.28, 0.12);
    const p2 = addRoundedBox(sofaGroup, 0.22, 0.22, 0.1, pillowCreamMat, -0.34, 0.46, -0.1, 0.045, 0.025, true);
    p2.rotation.set(-0.25, -0.1, -0.05);
    const p3 = addRoundedBox(sofaGroup, 0.24, 0.22, 0.1, pillowSageMat, 0.62, 0.47, -0.08, 0.045, 0.025, true);
    p3.rotation.set(-0.22, -0.28, -0.12);
    group.add(sofaGroup);

    // Woven rattan basket + rolled knit throw under the window sill, beside the left armchair
    addContactShadow(group, track, -1.96, 0.98, 0.34, 0.34, 0.34, 'round', 0.0025);
    const basketTex = track(createFabricTexture('#C59B68', '#966F41'));
    const basketMat = track(new THREE.MeshStandardMaterial({ map: basketTex, roughness: 0.9 }));
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 18), basketMat);
    basket.position.set(-1.96, 0.12, 0.98);
    basket.castShadow = true;
    basket.receiveShadow = true;
    group.add(basket);
    const rolledThrow = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16), pillowCreamMat);
    rolledThrow.position.set(-1.96, 0.23, 0.98);
    group.add(rolledThrow);

    // Matched pair of mustard bouclé armchairs facing each other across the coffee table,
    // so the sofa and both chairs form one conversation group around it.
    const addArmchair = (x, z, rotY) => {
      const chairGroup = new THREE.Group();
      chairGroup.position.set(x, 0, z);
      chairGroup.rotation.y = rotY;
      addContactShadow(chairGroup, track, 0, 0, 0.74, 0.72, 0.34, 'round', 0.0025);
      for (const [lx, lz] of [
        [-0.23, -0.23],
        [0.23, -0.23],
        [-0.23, 0.23],
        [0.23, 0.23],
      ]) {
        const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.011, 0.26, 10), darkWalnutMat);
        cLeg.position.set(lx, 0.13, lz);
        cLeg.castShadow = true;
        chairGroup.add(cLeg);
      }
      // Seat cushion top at y 0.42, a standard lounge-chair seat height
      addRoundedBox(chairGroup, 0.6, 0.16, 0.58, pillowMustardMat, 0, 0.34, 0, 0.05, 0.026, true);
      addRoundedBox(chairGroup, 0.6, 0.4, 0.14, pillowMustardMat, 0, 0.58, -0.22, 0.05, 0.026, true);
      addRoundedBox(chairGroup, 0.12, 0.24, 0.54, pillowMustardMat, -0.245, 0.49, 0, 0.04, 0.022, true);
      addRoundedBox(chairGroup, 0.12, 0.24, 0.54, pillowMustardMat, 0.245, 0.49, 0, 0.04, 0.022, true);
      const chairLumbar = addRoundedBox(chairGroup, 0.34, 0.16, 0.09, sofaFabMat, 0, 0.49, -0.1, 0.035, 0.018, true);
      chairLumbar.rotation.x = -0.18;
      group.add(chairGroup);
    };
    addArmchair(-1.34, 0.42, Math.PI / 2);
    addArmchair(1.06, 0.42, -Math.PI / 2);

    // Transparent Architectural Glass Window Opening Through Left Wall
    const windowGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#E6F3FC'),
        transparent: true,
        opacity: 0.15,
        roughness: 0.06,
        metalness: 0.05,
        reflectivity: 0.85,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    glassMaterials.push(windowGlassMat);
    addBox(group, 0.008, 1.2, 1.08, windowGlassMat, -2.24, 1.57, 0.82, false);
    addBox(group, 0.19, 0.028, 1.24, darkWalnutMat, -2.18, 0.945, 0.82, true);
    addBox(group, 0.15, 1.26, 0.045, trimDarkMat, -2.235, 1.57, 0.26, false);
    addBox(group, 0.15, 1.26, 0.045, trimDarkMat, -2.235, 1.57, 1.38, false);
    addBox(group, 0.15, 0.045, 1.16, trimDarkMat, -2.235, 2.19, 0.82, false);
    addBox(group, 0.15, 0.045, 1.16, trimDarkMat, -2.235, 0.96, 0.82, false);
    addBox(group, 0.035, 1.2, 0.03, trimDarkMat, -2.23, 1.57, 0.82, false);
    addBox(group, 0.035, 0.03, 1.08, trimDarkMat, -2.23, 1.57, 0.82, false);
    // Floor-to-ceiling sheer curtain rod on three wall brackets with end finials, brass rings + pleated folds
    const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.56, 12), brassMat);
    curtainRod.rotation.x = Math.PI / 2;
    curtainRod.position.set(-2.09, 2.3, 0.82);
    group.add(curtainRod);
    for (const bz of [0.14, 0.82, 1.5]) {
      addBox(group, 0.1, 0.02, 0.02, brassMat, -2.13, 2.3, bz, false);
    }
    for (const fz of [0.03, 1.61]) {
      const rodFinial = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), brassMat);
      rodFinial.position.set(-2.09, 2.3, fz);
      group.add(rodFinial);
    }
    const curtainMat = track(
      new THREE.MeshStandardMaterial({ map: creamTex, roughness: 0.92 })
    );
    for (const czBase of [0.18, 1.42]) {
      for (let f = 0; f < 4; f++) {
        const fz = czBase - 0.09 + f * 0.055;
        const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.18, 12), curtainMat);
        fold.position.set(-2.08, 1.17, fz);
        fold.castShadow = true;
        group.add(fold);
        const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0035, 6, 12), brassMat);
        cRing.position.set(-2.09, 2.29, fz);
        group.add(cRing);
      }
    }

    // Sunlit window daylight projection onto living rug & armchair
    daylightSpots.push(
      addPracticalSpot(group, '#FFF4DF', 2.4, 5.2, Math.PI / 4.2, 0.68, [-2.08, 1.6, 0.82], [-0.35, 0.0, 0.65])
    );
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = 256;
    sunCanvas.height = 256;
    const sCtx = sunCanvas.getContext('2d');
    const sGrad = sCtx.createLinearGradient(0, 128, 256, 128);
    sGrad.addColorStop(0.0, 'rgba(255, 240, 206, 0.0)');
    sGrad.addColorStop(0.22, 'rgba(255, 240, 206, 0.68)');
    sGrad.addColorStop(0.76, 'rgba(255, 232, 188, 0.32)');
    sGrad.addColorStop(1.0, 'rgba(255, 232, 188, 0.0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 26, 256, 204);
    sCtx.clearRect(122, 0, 12, 256);
    sCtx.clearRect(0, 122, 256, 12);
    const sunTex = track(new THREE.CanvasTexture(sunCanvas));
    sunTex.colorSpace = THREE.SRGBColorSpace;
    const sunPatchMat = track(
      new THREE.MeshBasicMaterial({
        map: sunTex,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sunPatchMaterials.push(sunPatchMat);
    const sunPatchGeo = track(new THREE.PlaneGeometry(1.45, 0.95));
    sunPatchGeo.rotateX(-Math.PI / 2);
    const sunPatch = new THREE.Mesh(sunPatchGeo, sunPatchMat);
    sunPatch.position.set(-0.88, 0.014, 0.78);
    group.add(sunPatch);

    // Elevated walnut sideboard on tapered legs with 2 fluted doors (-1.93, 0, -0.72, 0.45 x 0.9, top y = 0.44)
    addContactShadow(group, track, -1.93, -0.72, 0.6, 1.04, 0.32, 'rect', 0.0025);
    for (const [lx, lz] of [
      [-2.11, -1.12],
      [-1.75, -1.12],
      [-2.11, -0.32],
      [-1.75, -0.32],
    ]) {
      const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.011, 0.1, 10), darkWalnutMat);
      sLeg.position.set(lx, 0.05, lz);
      sLeg.castShadow = true;
      group.add(sLeg);
      const sTip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.022, 10), brassMat);
      sTip.position.set(lx, 0.011, lz);
      group.add(sTip);
    }
    addBox(group, 0.45, 0.31, 0.9, darkWalnutMat, -1.93, 0.255, -0.72, true);
    // Two doors meeting in the middle, each pull on the meeting edge
    for (const [dz, pullZ] of [
      [-0.94, -0.76],
      [-0.5, -0.68],
    ]) {
      addBox(group, 0.01, 0.25, 0.4, trimDarkMat, -1.703, 0.255, dz, false);
      addBox(group, 0.012, 0.09, 0.01, brassMat, -1.693, 0.28, pullZ, false);
    }
    addBox(group, 0.48, 0.03, 0.93, stoneCounterMat, -1.93, 0.425, -0.72, true);
    addBox(group, 0.018, 0.015, 0.88, brassMat, -1.69, 0.41, -0.72, false);
    addBookStack(group, track, -1.93, 0.44, -0.38, ['#2E5247', '#C88D38', '#EFE6D6'], 0.22);

    // Slatted oak feature panel starting just above the 0.88 m wainscot rail, with a snake plant in the corner
    for (let i = 0; i < 9; i++) {
      addBox(group, 0.024, 1.5, 0.044, lightOakMat, -2.162, 1.653, -1.08 + i * 0.13, false);
    }
    addPottedPlant(group, track, -1.93, 0, -1.48, 0.62, '#C88E40', ['#3F7151', '#5D8E6B'], 'snake');

    // Gooseneck brass floor lamp tucked in the back-right wall corner beside the side table, leaving the right walkway clear
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.035, 24), brassMat);
    lampBase.position.set(1.44, 0.0175, -1.52);
    lampBase.castShadow = true;
    group.add(lampBase);
    addContactShadow(group, track, 1.44, -1.52, 0.36, 0.36, 0.34, 'round', 0.0025);
    addPracticalPoint(group, '#FFD79A', 1.75, 2.8, [1.26, 1.36, -1.26], 1.5);
    const archPoleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.44, 0.035, -1.52),
      new THREE.Vector3(1.44, 1.56, -1.52),
      new THREE.Vector3(1.4, 1.72, -1.44),
      new THREE.Vector3(1.31, 1.73, -1.32),
      new THREE.Vector3(1.26, 1.56, -1.26),
    ]);
    const archPole = new THREE.Mesh(new THREE.TubeGeometry(archPoleCurve, 32, 0.012, 10, false), brassMat);
    archPole.castShadow = true;
    group.add(archPole);
    const shadeFinial = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), brassMat);
    shadeFinial.position.set(1.26, 1.59, -1.26);
    group.add(shadeFinial);
    const drumShadeMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#F7EFE0'),
        emissive: new THREE.Color('#FFBD68'),
        emissiveIntensity: 0.72,
        roughness: 0.65,
        side: THREE.DoubleSide,
      })
    );
    const drumShade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.24, 24, 1, true), drumShadeMat);
    drumShade.position.set(1.26, 1.46, -1.26);
    drumShade.castShadow = true;
    group.add(drumShade);

    // Framed Abstract Canvas above sofa + lit sconces
    const livingArtTex = track(createAbstractArtTexture('#F4EDE0', '#C46848', '#4A6858', '#9E7438', 0));
    addWallFrame(group, track, -0.14, 1.48, -1.76, 1.02, 0.72, 0, livingArtTex, brassMat);
    addWallSconce(group, track, -0.86, 1.52, -1.76, 0, brassMat);
    addWallSconce(group, track, 0.58, 1.52, -1.76, 0, brassMat);
    addPracticalPoint(group, '#FFD9A0', 0.95, 2.4, [-0.14, 1.55, -1.52], 1.6);

    // Tall broadleaf plant filling the back-right corner beside the floor lamp
    addPottedPlant(group, track, 1.9, 0, -1.34, 1.32, '#EAE1D2', ['#2D5D48', '#4F8467'], 'broadleaf');

    addPottedPlant(group, track, -1.86, 0, 1.54, 0.92, '#B55D41', ['#335E43', '#497A57'], 'ficus');
  } else if (boothCfg.id === 'dapur-sanitasi') {
    /* ---------------------------------------------------------------------- */
    /* B-02: Unified Kitchen & Walk-In Rain-Shower Spa Bathroom               */
    /* ---------------------------------------------------------------------- */
    // Full-height partition wall (x -0.41..-0.31) closing the bathroom off from the kitchen.
    // Door opening z 0.00..0.82, 2.05 m clear height, with a walnut barn door on the kitchen side.
    const partitionTex = track(createPlasterTexture('#E7DED0'));
    const partitionMat = track(new THREE.MeshStandardMaterial({ map: partitionTex, roughness: 0.88, metalness: 0.02 }));
    const pX = -0.36;
    addBox(group, 0.1, wallH, 1.78, partitionMat, pX, wallH / 2, -0.89, true);
    addBox(group, 0.1, wallH, 1.02, partitionMat, pX, wallH / 2, 1.33, true);
    addBox(group, 0.1, wallH - 2.05, 0.82, partitionMat, pX, (wallH + 2.05) / 2, 0.41, true);
    addBox(group, 0.15, 0.055, 3.66, trimDarkMat, pX, wallH + 0.027, 0.03, false);
    for (const side of [-1, 1]) {
      const faceX = pX + side * 0.064;
      addBox(group, 0.028, 0.09, 1.76, moldingMat, faceX, 0.045, -0.89, false);
      addBox(group, 0.028, 0.09, 1.0, moldingMat, faceX, 0.045, 1.33, false);
      // Door casing: two jambs and a head on each face of the wall
      addBox(group, 0.03, 2.1, 0.06, darkWalnutMat, faceX, 1.05, -0.02, false);
      addBox(group, 0.03, 2.1, 0.06, darkWalnutMat, faceX, 1.05, 0.84, false);
      addBox(group, 0.03, 0.06, 0.92, darkWalnutMat, faceX, 2.07, 0.41, false);
    }
    addBox(group, 0.1, 0.012, 0.82, stoneCounterMat, pX, 0.006, 0.41, false);
    // Sliding door hung from a brass track, parked fully open so the whole 0.82 m opening stays clear
    addBox(group, 0.02, 0.03, 1.89, brassMat, -0.3, 2.16, 0.875, false);
    const barnDoor = new THREE.Group();
    barnDoor.position.set(-0.262, 0, 1.32);
    addBox(barnDoor, 0.036, 2.06, 0.9, darkWalnutMat, 0, 1.05, 0, true);
    for (const dz of [-0.3, -0.1, 0.1, 0.3]) {
      addBox(barnDoor, 0.006, 1.9, 0.012, trimDarkMat, 0.02, 1.05, dz, false);
    }
    addBox(barnDoor, 0.016, 0.34, 0.02, brassMat, 0.03, 1.02, -0.38, false);
    // Flush pull on the bathroom-facing side so the door can be closed from inside
    addBox(barnDoor, 0.008, 0.16, 0.045, brassMat, -0.016, 1.02, -0.38, false);
    for (const hz of [-0.3, 0.3]) {
      addBox(barnDoor, 0.024, 0.16, 0.03, brassMat, -0.018, 2.13, hz, false);
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 16), brassMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(-0.038, 2.205, hz);
      barnDoor.add(roller);
    }
    group.add(barnDoor);

    // Left Spa Bathroom: Single plush mat, live Reflector mirror, frosted transom & walk-in shower
    addContactShadow(group, track, -1.34, -1.4, 0.92, 0.68, 0.34, 'rect', 0.0025);
    const bathMatTex = track(createWovenRugTexture('#EFE7DA', '#C77C3A', '#2F5258'));
    const bathMat = track(new THREE.MeshStandardMaterial({ map: bathMatTex, roughness: 0.95 }));
    addBox(group, 0.72, 0.012, 0.4, bathMat, -1.26, 0.006, -0.9, false);

    // Close-coupled toilet against the left wall under the bottle shelf, facing into the room,
    // its centreline 0.56 m from the shower glass
    const ceramicMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#F5F2EB'), roughness: 0.22, metalness: 0.02 }));
    const steelHoseMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#A9B0B3'), roughness: 0.3, metalness: 0.8 }));
    const toilet = new THREE.Group();
    toilet.position.set(-1.86, 0, -0.52);
    toilet.rotation.y = Math.PI / 2;
    addContactShadow(toilet, track, 0, 0.04, 0.46, 0.66, 0.3, 'round', 0.0025);
    addRoundedBox(toilet, 0.24, 0.34, 0.4, ceramicMat, 0, 0.17, 0.02, 0.05, 0.02, true);
    const bowlGeo = track(new THREE.CylinderGeometry(0.185, 0.15, 0.1, 28));
    bowlGeo.scale(1, 1, 1.22);
    const toiletBowl = new THREE.Mesh(bowlGeo, ceramicMat);
    toiletBowl.position.set(0, 0.37, 0.1);
    toiletBowl.castShadow = true;
    toilet.add(toiletBowl);
    addRoundedBox(toilet, 0.37, 0.026, 0.45, ceramicMat, 0, 0.434, 0.1, 0.06, 0.01, true);
    addRoundedBox(toilet, 0.36, 0.022, 0.44, ceramicMat, 0, 0.458, 0.1, 0.06, 0.01, true);
    addRoundedBox(toilet, 0.4, 0.36, 0.17, ceramicMat, 0, 0.62, -0.2, 0.03, 0.014, true);
    const flushButton = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16), brassMat);
    flushButton.position.set(0, 0.804, -0.2);
    toilet.add(flushButton);
    group.add(toilet);
    // Freestanding brass paper stand on the seated user's right, in front of the bowl
    addContactShadow(group, track, -1.58, -0.14, 0.2, 0.2, 0.3, 'round', 0.0025);
    const paperStandBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.012, 20), brassMat);
    paperStandBase.position.set(-1.58, 0.006, -0.14);
    group.add(paperStandBase);
    const paperStandPole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 10), brassMat);
    paperStandPole.position.set(-1.58, 0.32, -0.14);
    group.add(paperStandPole);
    const paperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.13, 10), brassMat);
    paperArm.rotation.z = Math.PI / 2;
    paperArm.position.set(-1.645, 0.56, -0.14);
    group.add(paperArm);
    const paperRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 18), ceramicMat);
    paperRoll.rotation.z = Math.PI / 2;
    paperRoll.position.set(-1.66, 0.56, -0.14);
    paperRoll.castShadow = true;
    group.add(paperRoll);
    const spareRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 18), ceramicMat);
    spareRoll.position.set(-1.58, 0.68, -0.14);
    group.add(spareRoll);
    // Hand-held bidet sprayer (jet washer) on the wall at the seated user's right hand
    addBox(group, 0.02, 0.07, 0.05, brassMat, -2.17, 0.56, -0.22, false);
    const sprayerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.13, 12), brassMat);
    sprayerHead.position.set(-2.145, 0.6, -0.22);
    sprayerHead.rotation.x = -0.25;
    group.add(sprayerHead);
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.16, 0.36, -0.26),
      new THREE.Vector3(-2.12, 0.24, -0.2),
      new THREE.Vector3(-2.14, 0.4, -0.16),
      new THREE.Vector3(-2.15, 0.54, -0.2),
    ]);
    const sprayerHose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 16, 0.006, 8, false), steelHoseMat);
    group.add(sprayerHose);
    addBox(group, 0.02, 0.04, 0.04, brassMat, -2.17, 0.36, -0.26, false);

    const haloMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFEAC6'),
        emissive: new THREE.Color('#FFA94D'),
        emissiveIntensity: 0.95,
        roughness: 0.3,
      })
    );
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.012, 12, 48), haloMat);
    haloRing.position.set(-1.34, 1.44, -1.766);
    group.add(haloRing);
    const mirrorFrame = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.022, 16, 48), brassMat);
    mirrorFrame.position.set(-1.34, 1.44, -1.756);
    group.add(mirrorFrame);

    const mirrorGlass = new Reflector(new THREE.CircleGeometry(0.38, 48), {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0xd0dadf,
    });
    mirrorGlass.position.set(-1.34, 1.44, -1.754);
    track(mirrorGlass);
    group.add(mirrorGlass);

    // Centered brass & frosted-glass overhead vanity bar with real PointLight
    const vanityBarGlow = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFF3DD'),
        emissive: new THREE.Color('#FFBE6B'),
        emissiveIntensity: 0.48,
        roughness: 0.28,
      })
    );
    addBox(group, 0.34, 0.048, 0.018, brassMat, -1.34, 1.94, -1.77, false);
    addBox(group, 0.022, 0.022, 0.06, brassMat, -1.46, 1.94, -1.74, false);
    addBox(group, 0.022, 0.022, 0.06, brassMat, -1.22, 1.94, -1.74, false);
    const vanityTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.54, 16), vanityBarGlow);
    vanityTube.rotation.z = Math.PI / 2;
    vanityTube.position.set(-1.34, 1.94, -1.71);
    group.add(vanityTube);
    for (const capX of [-1.615, -1.065]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.022, 14), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(capX, 1.94, -1.71);
      group.add(cap);
    }
    addPracticalPoint(group, '#FFE0AE', 1.5, 2.2, [-1.34, 1.88, -1.58], 1.6);

    // Frosted clerestory transom window anchoring upper terracotta wall
    const transomTex = track(createDaylightWindowTexture());
    const transomMat = track(
      new THREE.MeshStandardMaterial({
        map: transomTex,
        emissive: new THREE.Color('#FFE8C4'),
        emissiveMap: transomTex,
        emissiveIntensity: 0.32,
        roughness: 0.35,
      })
    );
    windowMaterials.push({ mat: transomMat, baseEmissive: 0.32 });
    addBox(group, 0.022, 0.42, 1.3, transomMat, -2.165, 1.98, -0.83, false);
    addBox(group, 0.036, 0.032, 1.36, brassMat, -2.155, 2.2, -0.83, false);
    addBox(group, 0.036, 0.032, 1.36, brassMat, -2.155, 1.76, -0.83, false);
    addBox(group, 0.036, 0.46, 0.032, brassMat, -2.155, 1.98, -1.48, false);
    addBox(group, 0.036, 0.46, 0.032, brassMat, -2.155, 1.98, -0.18, false);
    addBox(group, 0.032, 0.42, 0.026, brassMat, -2.155, 1.98, -0.83, false);

    // Towel bar & shortened walnut apothecary shelf (dry vanity zone z < 0.0)
    const towelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.46, 12), brassMat);
    towelBar.rotation.x = Math.PI / 2;
    towelBar.position.set(-2.12, 0.98, -1.2);
    group.add(towelBar);
    const ochreTowelTex = track(createFabricTexture('#C77C3A', '#A86224'));
    const ochreTowelMat = track(new THREE.MeshStandardMaterial({ map: ochreTowelTex, roughness: 0.92 }));
    const towelTopFold = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 12), ochreTowelMat);
    towelTopFold.rotation.x = Math.PI / 2;
    towelTopFold.position.set(-2.11, 0.98, -1.2);
    group.add(towelTopFold);
    addRoundedBox(group, 0.028, 0.32, 0.34, ochreTowelMat, -2.095, 0.82, -1.2, 0.012, 0.006, true);
    addRoundedBox(group, 0.024, 0.28, 0.34, ochreTowelMat, -2.125, 0.84, -1.2, 0.012, 0.006, false);
    for (const bz of [-1.42, -0.98]) {
      addBox(group, 0.06, 0.03, 0.03, brassMat, -2.15, 0.98, bz, false);
    }

    addBox(group, 0.24, 0.03, 0.46, darkWalnutMat, -2.06, 1.18, -0.52, true);
    const amberGlassMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#9E5220'), roughness: 0.18 }));
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.13, 14), amberGlassMat);
    bottle.position.set(-2.04, 1.26, -0.62);
    bottle.castShadow = true;
    group.add(bottle);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.035, 10), brassMat);
    pump.position.set(-2.04, 1.34, -0.62);
    group.add(pump);

    const towelCreamMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#F3ECE0'), roughness: 0.92 }));
    for (const tz of [-0.46, -0.38]) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 14), towelCreamMat);
      roll.rotation.z = Math.PI / 2;
      roll.position.set(-2.04, 1.23, tz);
      roll.castShadow = true;
      group.add(roll);
    }

    // Walk-in stone-curbed rain shower zone (x: -2.14..-1.16, z: 0.04..1.16)
    const showerPanMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#4B5553'), roughness: 0.72 }));
    const showerGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#DCE8EB'),
        transparent: true,
        opacity: 0.24,
        roughness: 0.08,
        metalness: 0.12,
        depthWrite: false,
      })
    );
    addContactShadow(group, track, -1.65, 0.6, 1.08, 1.24, 0.28, 'rect', 0.002);
    addBox(group, 0.94, 0.022, 1.06, showerPanMat, -1.65, 0.011, 0.6, false);
    addBox(group, 0.04, 0.004, 0.76, brassMat, -2.02, 0.024, 0.6, false);
    addBox(group, 0.08, 0.056, 1.18, stoneCounterMat, -1.16, 0.028, 0.6, true);
    addBox(group, 1.02, 0.056, 0.08, stoneCounterMat, -1.65, 0.028, 1.16, true);
    addBox(group, 1.02, 0.056, 0.08, stoneCounterMat, -1.65, 0.028, 0.04, true);

    // Tiled wet wall behind the shower so the wainscot and plaster stop at the glass
    const wetTileTex = track(createTileGridTexture('#DCD6CB', '#A99F90'));
    const wetTileMat = track(new THREE.MeshStandardMaterial({ map: wetTileTex, roughness: 0.3, metalness: 0.04 }));
    addBox(group, 0.025, 2.2, 1.14, wetTileMat, -2.168, 1.1, 0.6, false);

    // Glass on three sides: vanity side (z 0.04), front (z 1.16) and a short return (x -1.16, z 0.04..0.54);
    // the 0.62 m entry faces the bathroom door between z 0.54 and z 1.16
    addBox(group, 0.96, 1.88, 0.014, showerGlassMat, -1.65, 0.99, 0.04, false);
    addBox(group, 0.98, 0.022, 0.026, brassMat, -1.65, 0.066, 0.04, false);
    addBox(group, 0.98, 0.022, 0.026, brassMat, -1.65, 1.94, 0.04, false);
    addBox(group, 0.024, 1.89, 0.026, brassMat, -2.14, 0.99, 0.04, false);
    addBox(group, 0.96, 1.88, 0.014, showerGlassMat, -1.65, 0.99, 1.16, false);
    addBox(group, 0.98, 0.022, 0.026, brassMat, -1.65, 0.066, 1.16, false);
    addBox(group, 0.98, 0.022, 0.026, brassMat, -1.65, 1.94, 1.16, false);
    addBox(group, 0.024, 1.89, 0.026, brassMat, -2.14, 0.99, 1.16, false);
    addBox(group, 0.014, 1.88, 0.5, showerGlassMat, -1.16, 0.99, 0.29, false);
    addBox(group, 0.026, 0.022, 0.52, brassMat, -1.16, 0.066, 0.29, false);
    for (const postZ of [0.04, 0.54, 1.16]) {
      addBox(group, 0.026, 1.89, 0.026, brassMat, -1.16, 0.99, postZ, false);
    }
    addBox(group, 0.026, 0.022, 1.14, brassMat, -1.16, 1.94, 0.6, false);

    // Tall brushed-brass rainfall shower column + wide overhead shower head + wall soap niche
    const showerRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.02, 12), brassMat);
    showerRiser.position.set(-2.1, 1.48, 0.6);
    group.add(showerRiser);
    const showerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 10), brassMat);
    showerArm.rotation.z = Math.PI / 2;
    showerArm.position.set(-1.94, 1.98, 0.6);
    group.add(showerArm);
    const rainHead = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.122, 0.018, 24), brassMat);
    rainHead.position.set(-1.78, 1.96, 0.6);
    rainHead.castShadow = true;
    group.add(rainHead);
    addBox(group, 0.05, 0.045, 0.22, brassMat, -2.13, 0.98, 0.6, true);
    addBox(group, 0.04, 0.26, 0.32, trimIvoryMat, -2.155, 1.2, 0.9, false);
    addBox(group, 0.046, 0.02, 0.34, stoneCounterMat, -2.15, 1.07, 0.9, true);
    const soapGel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.11, 12), amberGlassMat);
    soapGel.position.set(-2.13, 1.135, 0.95);
    group.add(soapGel);

    // Floor hamper, teak stool & upright snake plant positioned outside shower curb
    addPottedPlant(group, track, -1.98, 0, 1.54, 0.92, '#BA6C50', ['#2D5D48', '#86AC5E'], 'snake');

    addContactShadow(group, track, -1.54, 1.54, 0.36, 0.36, 0.34, 'round', 0.0025);
    const hamperTex = track(createFabricTexture('#C59B68', '#966F41'));
    const hamperMat = track(new THREE.MeshStandardMaterial({ map: hamperTex, roughness: 0.9 }));
    const hamper = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.38, 18), hamperMat);
    hamper.position.set(-1.54, 0.19, 1.54);
    hamper.castShadow = true;
    hamper.receiveShadow = true;
    group.add(hamper);
    const hamperTowel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 16), towelCreamMat);
    hamperTowel.position.set(-1.54, 0.375, 1.54);
    group.add(hamperTowel);

    addContactShadow(group, track, -0.84, 1.38, 0.4, 0.48, 0.32, 'rect', 0.0025);
    for (const [slx, slz] of [
      [-0.96, 1.22],
      [-0.72, 1.22],
      [-0.96, 1.54],
      [-0.72, 1.54],
    ]) {
      const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.34, 10), warmWoodMat);
      sLeg.position.set(slx, 0.17, slz);
      sLeg.castShadow = true;
      group.add(sLeg);
    }
    for (const bxOff of [-0.095, 0, 0.095]) {
      addRoundedBox(group, 0.075, 0.026, 0.42, warmWoodMat, -0.84 + bxOff, 0.35, 1.38, 0.008, 0.004, true);
    }
    addRoundedBox(group, 0.22, 0.036, 0.28, towelCreamMat, -0.84, 0.381, 1.38, 0.014, 0.008, true);

    // Right Culinary Kitchen: Full-width Olive fluted cabinet & Dark Walnut countertop (z = -1.36)
    addContactShadow(group, track, 0.91, -1.36, 2.5, 0.88, 0.36, 'rect', 0.0025);
    const runnerTex = track(createWovenRugTexture('#D48D72', '#EDE5D7', '#2F5258'));
    const runnerMat = track(new THREE.MeshStandardMaterial({ map: runnerTex, roughness: 0.92 }));
    addBox(group, 2.22, 0.008, 0.88, runnerMat, 0.88, 0.004, -0.34, false);

    const oliveCabMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#3B5242'), roughness: 0.62 }));
    const oliveFluteMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#2B3D31'), roughness: 0.68 }));
    addBox(group, 2.28, 0.16, 0.7, oliveFluteMat, 0.91, 0.08, -1.38, false);
    // Parts above the 0.16 m toe-kick use a 0.78 m worktop height in local coordinates;
    // this node lifts them 0.08 m so the finished worktop is at 0.86 m
    const kitchen = new THREE.Group();
    kitchen.position.y = 0.08;
    group.add(kitchen);
    addBox(kitchen, 2.36, 0.66, 0.76, oliveCabMat, 0.91, 0.41, -1.36, true);
    for (let sx = -0.2; sx <= 2.02; sx += 0.11) {
      addBox(kitchen, 0.022, 0.6, 0.012, oliveFluteMat, sx, 0.41, -0.976, false);
    }
    for (const seamX of [0.48, 1.3]) {
      addBox(kitchen, 0.012, 0.64, 0.016, trimDarkMat, seamX, 0.41, -0.974, false);
    }
    addBox(kitchen, 2.42, 0.04, 0.8, darkWalnutMat, 0.91, 0.76, -1.36, true);
    for (const dx of [0.12, 1.7]) {
      addBox(kitchen, 0.22, 0.016, 0.022, brassMat, dx, 0.63, -0.96, false);
    }
    // Integrated under-counter refrigerator in the middle bay: steel door, bar handle, toe vent
    const fridgeSteelMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#C3C8CA'), roughness: 0.3, metalness: 0.75 }));
    addBox(kitchen, 0.78, 0.6, 0.014, fridgeSteelMat, 0.89, 0.41, -0.962, false);
    addBox(kitchen, 0.018, 0.42, 0.024, trimDarkMat, 1.22, 0.41, -0.944, false);
    addBox(kitchen, 0.6, 0.03, 0.006, trimDarkMat, 0.89, 0.14, -0.953, false);

    // Built-in 2-burner matte-black glass cooktop with cast-iron grates, warm rings & knobs
    const glassHobMat = track(
      new THREE.MeshStandardMaterial({ color: new THREE.Color('#191B1C'), roughness: 0.18, metalness: 0.25 })
    );
    const burnerGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#3A2820'),
        emissive: new THREE.Color('#FF6A2B'),
        emissiveIntensity: 0.32,
        roughness: 0.4,
      })
    );
    addBox(kitchen, 0.52, 0.008, 0.48, brassMat, 1.76, 0.784, -1.36, false);
    addBox(kitchen, 0.5, 0.014, 0.46, glassHobMat, 1.76, 0.786, -1.36, true);
    for (const bz of [-1.5, -1.22]) {
      // Only the rear burner under the kettle is lit
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.006, 8, 24), bz === -1.5 ? burnerGlowMat : trimDarkMat);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(1.76, 0.793, bz);
      kitchen.add(glowRing);
      const burnerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.01, 18), brassMat);
      burnerCap.position.set(1.76, 0.796, bz);
      kitchen.add(burnerCap);
      addBox(kitchen, 0.17, 0.008, 0.012, trimDarkMat, 1.76, 0.797, bz, false);
      addBox(kitchen, 0.012, 0.008, 0.17, trimDarkMat, 1.76, 0.797, bz, false);
      addBox(kitchen, 0.18, 0.007, 0.01, trimDarkMat, 1.76, 0.795, bz - 0.085, false);
      addBox(kitchen, 0.18, 0.007, 0.01, trimDarkMat, 1.76, 0.795, bz + 0.085, false);
      addBox(kitchen, 0.01, 0.007, 0.18, trimDarkMat, 1.675, 0.795, bz, false);
      addBox(kitchen, 0.01, 0.007, 0.18, trimDarkMat, 1.845, 0.795, bz, false);
    }
    for (const kx of [1.66, 1.86]) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.014, 14), brassMat);
      knob.position.set(kx, 0.799, -1.16);
      kitchen.add(knob);
    }

    // Full-width Zellige Tile Backsplash + Brass Edging + Oak Shelf + Olive Chimney Range Hood
    const zelligeTex = track(createZelligeTileTexture());
    const zelligeMat = track(new THREE.MeshStandardMaterial({ map: zelligeTex, roughness: 0.28, metalness: 0.05 }));
    addBox(kitchen, 2.44, 0.78, 0.028, zelligeMat, 0.9, 1.17, -1.76, false);
    addBox(kitchen, 2.46, 0.022, 0.036, brassMat, 0.9, 1.56, -1.76, false);
    addBox(kitchen, 0.022, 0.8, 0.036, brassMat, 2.12, 1.17, -1.76, false);

    addBox(kitchen, 1.34, 0.034, 0.22, lightOakMat, 0.38, 1.56, -1.66, true);
    const underShelfGlow = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFF5E0'),
        emissive: new THREE.Color('#FFC070'),
        emissiveIntensity: 1.0,
        roughness: 0.3,
      })
    );
    addBox(kitchen, 1.26, 0.012, 0.018, underShelfGlow, 0.38, 1.538, -1.66, false);

    // Wall-mounted olive & brass chimney range hood lowered cleanly over cooktop
    addBox(kitchen, 0.58, 0.03, 0.44, brassMat, 1.76, 1.46, -1.52, true);
    addBox(kitchen, 0.56, 0.14, 0.42, oliveCabMat, 1.76, 1.545, -1.53, true);
    addBox(kitchen, 0.42, 0.05, 0.3, oliveFluteMat, 1.76, 1.64, -1.58, true);
    addBox(kitchen, 0.22, 0.38, 0.22, oliveCabMat, 1.76, 1.855, -1.62, true);
    addBox(kitchen, 0.42, 0.01, 0.018, underShelfGlow, 1.76, 1.442, -1.52, false);

    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 12), brassMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0.85, 1.36, -1.71);
    for (const rx of [0.47, 1.23]) {
      addBox(kitchen, 0.016, 0.03, 0.05, brassMat, rx, 1.36, -1.735, false);
    }
    kitchen.add(rail);
    const copperMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#C56D3B'), roughness: 0.3, metalness: 0.82 }));
    for (const [ux, uMat] of [
      [0.6, copperMat],
      [0.85, lightOakMat],
      [1.1, copperMat],
    ]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 12, Math.PI * 1.4), brassMat);
      hook.position.set(ux, 1.352, -1.71);
      kitchen.add(hook);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.22, 8), uMat);
      handle.position.set(ux, 1.23, -1.71);
      kitchen.add(handle);
      const spoonHead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), uMat);
      spoonHead.scale.set(1, 0.55, 1.25);
      spoonHead.position.set(ux, 1.11, -1.71);
      kitchen.add(spoonHead);
    }

    const jarColors = ['#C46444', '#2F5B78', '#D79E3B'];
    jarColors.forEach((hex, idx) => {
      const jMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.35 }));
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.13, 16), jMat);
      jar.position.set(-0.18 + idx * 0.11, 1.64, -1.65);
      jar.castShadow = true;
      kitchen.add(jar);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 16), lightOakMat);
      lid.position.set(-0.18 + idx * 0.11, 1.71, -1.65);
      kitchen.add(lid);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), lightOakMat);
      knob.position.set(-0.18 + idx * 0.11, 1.724, -1.65);
      kitchen.add(knob);
    });
    const oilMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#476F3E'), roughness: 0.18 }));
    const oilBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.16, 14), oilMat);
    oilBottle.position.set(0.26, 1.655, -1.65);
    oilBottle.castShadow = true;
    kitchen.add(oilBottle);
    const oilNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.055, 12), oilMat);
    oilNeck.position.set(0.26, 1.76, -1.65);
    kitchen.add(oilNeck);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.01, 0.02, 10), warmWoodMat);
    cork.position.set(0.26, 1.795, -1.65);
    kitchen.add(cork);
    const oilLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.0385, 0.04, 0.06, 14), trimIvoryMat);
    oilLabel.position.set(0.26, 1.655, -1.65);
    kitchen.add(oilLabel);
    for (let s = 0; s < 3; s++) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.024, 20), trimIvoryMat);
      plate.position.set(0.56, 1.59 + s * 0.026, -1.65);
      plate.castShadow = true;
      kitchen.add(plate);
    }
    addPottedPlant(kitchen, track, 0.88, 1.577, -1.65, 0.48, '#C46444', ['#45774B', '#5E9263'], 'snake');

    // Inset steel sink with brass gooseneck at the left end of the run (x -0.15..0.35)
    const steelMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#B8C0C4'), roughness: 0.25, metalness: 0.88 }));
    const sinkWellMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#5D6366'), roughness: 0.35, metalness: 0.7 }));
    addBox(kitchen, 0.5, 0.006, 0.4, steelMat, 0.1, 0.783, -1.34, false);
    addBox(kitchen, 0.44, 0.004, 0.33, sinkWellMat, 0.1, 0.787, -1.33, false);
    const sinkDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.003, 18), steelMat);
    sinkDrain.position.set(0.1, 0.79, -1.3);
    kitchen.add(sinkDrain);
    const faucetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.1, 0.78, -1.64),
      new THREE.Vector3(0.1, 1.06, -1.64),
      new THREE.Vector3(0.1, 1.13, -1.57),
      new THREE.Vector3(0.1, 1.09, -1.46),
      new THREE.Vector3(0.1, 1.02, -1.43),
    ]);
    const kitchenFaucet = new THREE.Mesh(new THREE.TubeGeometry(faucetCurve, 28, 0.011, 10, false), brassMat);
    kitchenFaucet.castShadow = true;
    kitchen.add(kitchenFaucet);
    const faucetBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.02, 16), brassMat);
    faucetBase.position.set(0.1, 0.79, -1.64);
    kitchen.add(faucetBase);
    const faucetLever = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 10), brassMat);
    faucetLever.rotation.z = Math.PI / 2;
    faucetLever.position.set(0.14, 0.9, -1.64);
    kitchen.add(faucetLever);

    // Sambal ingredients beside the cobek; knife and fruit behind the talenan
    const chiliMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#B82B24'), roughness: 0.4 }));
    for (let c = 0; c < 3; c++) {
      const chili = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.065, 8), chiliMat);
      chili.position.set(1.0 + c * 0.022, 0.788, -1.47 + (c % 2) * 0.025);
      chili.rotation.set(Math.PI / 2, 0.4 * c, 0.2);
      kitchen.add(chili);
    }
    const garlic = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), trimIvoryMat);
    garlic.scale.set(1, 0.78, 1);
    garlic.position.set(1.12, 0.798, -1.42);
    kitchen.add(garlic);

    addBox(kitchen, 0.14, 0.004, 0.028, steelMat, 0.98, 0.782, -1.62, false);
    addBox(kitchen, 0.09, 0.014, 0.022, warmWoodMat, 1.09, 0.787, -1.62, false);

    // Copper kettle seated on rear cooktop burner + citrus bowl behind the talenan
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.13, 18), copperMat);
    kettle.position.set(1.76, 0.858, -1.5);
    kettle.castShadow = true;
    kitchen.add(kettle);
    const kettleLid = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), brassMat);
    kettleLid.position.set(1.76, 0.935, -1.5);
    kitchen.add(kettleLid);
    const kettleHandle = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.008, 8, 18, Math.PI), trimDarkMat);
    kettleHandle.position.set(1.76, 0.923, -1.5);
    kitchen.add(kettleHandle);
    const kettleSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.075, 10), copperMat);
    kettleSpout.position.set(1.675, 0.883, -1.5);
    kettleSpout.rotation.z = 0.78;
    kitchen.add(kettleSpout);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.055, 0.055, 20), trimIvoryMat);
    bowl.position.set(0.5, 0.808, -1.62);
    bowl.castShadow = true;
    kitchen.add(bowl);
    const lemonMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#E8B028'), roughness: 0.45 }));
    const orangeMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#D96828'), roughness: 0.5 }));
    for (const [fx, fy, fz, fMat] of [
      [0.48, 0.845, -1.64, lemonMat],
      [0.52, 0.845, -1.61, orangeMat],
      [0.49, 0.862, -1.6, lemonMat],
    ]) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), fMat);
      fruit.position.set(fx, fy, fz);
      kitchen.add(fruit);
    }

    // Dishcloth draped over left cabinet handle + lowered walnut ceiling bulkhead beam (y = 2.08)
    const drawerClothFold = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 12), towelCreamMat);
    drawerClothFold.rotation.z = Math.PI / 2;
    drawerClothFold.position.set(0.12, 0.632, -0.955);
    kitchen.add(drawerClothFold);
    addRoundedBox(kitchen, 0.16, 0.16, 0.016, towelCreamMat, 0.12, 0.55, -0.945, 0.008, 0.004, true);
    addBox(kitchen, 2.5, 0.075, 0.84, darkWalnutMat, 0.91, 2.08, -1.38, true);
    addBox(kitchen, 2.52, 0.012, 0.022, brassMat, 0.91, 2.042, -0.97, false);
    // Recessed downlights flush in the bulkhead underside, clear of head height and the open shelf
    const downlightGlow = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFF6E4'),
        emissive: new THREE.Color('#FFD08A'),
        emissiveIntensity: 1.2,
        roughness: 0.3,
      })
    );
    for (const dx of [0.18, 0.86, 1.4]) {
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.006, 24), brassMat);
      trim.position.set(dx, 2.04, -1.16);
      kitchen.add(trim);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.004, 24), downlightGlow);
      lens.position.set(dx, 2.036, -1.16);
      kitchen.add(lens);
    }
    addPracticalSpot(kitchen, '#FFE1B0', 2.4, 3.2, Math.PI / 4.2, 0.65, [0.18, 2.02, -1.16], [0.2, 0.78, -1.3]);
    addPracticalSpot(kitchen, '#FFE1B0', 2.4, 3.2, Math.PI / 4.2, 0.65, [0.86, 2.02, -1.16], [0.9, 0.78, -1.3]);
  } else if (boothCfg.id === 'dekorasi-seni') {
    /* ---------------------------------------------------------------------- */
    /* B-03: Sculptural Art Museum Hall                                       */
    /* ---------------------------------------------------------------------- */
    const alcoveBackMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#EDE5D7'), roughness: 0.85 }));
    const stripGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFF1D4'),
        emissive: new THREE.Color('#FFB863'),
        emissiveIntensity: 1.0,
        roughness: 0.3,
      })
    );

    for (const wx of [-1.74, -0.58, 0.58, 1.74]) {
      addBox(group, 0.18, 2.46, 0.08, plinthMat, wx, 1.23, -1.75, true);
      addBox(group, 0.22, 0.14, 0.11, trimDarkMat, wx, 0.07, -1.75, false);
      addBox(group, 0.21, 0.05, 0.11, brassMat, wx, 2.42, -1.75, false);
    }
    [-1.14, 0.0, 1.14].forEach((ax, idx) => {
      // Recessed lit arched alcoves with travertine ledges, small stone carvings & full-height reliefs
      addBox(group, 0.76, 1.24, 0.03, alcoveBackMat, ax, 1.04, -1.768, false);
      const archDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.03, 28, 1, false, 0, Math.PI),
        alcoveBackMat
      );
      archDisc.rotation.z = Math.PI / 2;
      archDisc.rotation.y = Math.PI / 2;
      archDisc.position.set(ax, 1.66, -1.768);
      group.add(archDisc);

      const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.016, 10, 32, Math.PI), brassMat);
      archRing.position.set(ax, 1.66, -1.746);
      group.add(archRing);

      addBox(group, 0.68, 0.014, 0.02, stripGlowMat, ax, 0.43, -1.74, false);

      // Cantilevered travertine ledge populated with small carved studio ornaments
      addBox(group, 0.58, 0.036, 0.12, stoneCounterMat, ax, 0.64, -1.705, true);
      addBox(group, 0.59, 0.012, 0.13, brassMat, ax, 0.62, -1.705, false);

      // Arched limestone relief panel scaled to fill niche cleanly
      addBox(group, 0.6, 0.58, 0.024, plinthMat, ax, 1.1, -1.74, true);
      const reliefArch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.024, 24, 1, false, 0, Math.PI),
        plinthMat
      );
      reliefArch.rotation.z = Math.PI / 2;
      reliefArch.rotation.y = Math.PI / 2;
      reliefArch.position.set(ax, 1.39, -1.74);
      group.add(reliefArch);
      const reliefArchRim = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.011, 8, 28, Math.PI), brassMat);
      reliefArchRim.position.set(ax, 1.39, -1.726);
      group.add(reliefArchRim);
      addBox(group, 0.62, 0.016, 0.032, brassMat, ax, 0.81, -1.734, false);
      addBox(group, 0.016, 0.59, 0.032, brassMat, ax - 0.302, 1.1, -1.734, false);
      addBox(group, 0.016, 0.59, 0.032, brassMat, ax + 0.302, 1.1, -1.734, false);

      if (idx === 0) {
        // 12-petal double lotus rosette mandala + ledge lotus cup & brass orb
        const medDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.02, 28), stoneCounterMat);
        medDisc.rotation.x = Math.PI / 2;
        medDisc.position.set(ax, 1.24, -1.72);
        medDisc.castShadow = true;
        group.add(medDisc);
        for (let p = 0; p < 12; p++) {
          const ang = (p / 12) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), plinthMat);
          petal.scale.set(0.6, 1.35, 0.42);
          petal.position.set(ax + Math.cos(ang) * 0.125, 1.24 + Math.sin(ang) * 0.125, -1.71);
          petal.rotation.z = ang - Math.PI / 2;
          group.add(petal);
        }
        for (let p = 0; p < 8; p++) {
          const ang = (p / 8) * Math.PI * 2 + 0.2;
          const innerP = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), stoneCounterMat);
          innerP.scale.set(0.65, 1.15, 0.45);
          innerP.position.set(ax + Math.cos(ang) * 0.068, 1.24 + Math.sin(ang) * 0.068, -1.704);
          innerP.rotation.z = ang - Math.PI / 2;
          group.add(innerP);
        }
        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), brassMat);
        boss.scale.set(1, 1, 0.55);
        boss.position.set(ax, 1.24, -1.7);
        group.add(boss);

        const ledgeBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.024, 0.038, 14), stoneCounterMat);
        ledgeBowl.position.set(ax - 0.14, 0.677, -1.695);
        ledgeBowl.castShadow = true;
        group.add(ledgeBowl);
        const ledgeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), brassMat);
        ledgeOrb.position.set(ax + 0.15, 0.686, -1.695);
        group.add(ledgeOrb);
      } else if (idx === 1) {
        // Large Javanese gunungan crest + flanking carved scrolls + twin miniature stone stupas
        const gunShape = new THREE.Shape();
        gunShape.moveTo(-0.16, -0.22);
        gunShape.bezierCurveTo(-0.18, -0.04, -0.14, 0.12, 0.0, 0.28);
        gunShape.bezierCurveTo(0.14, 0.12, 0.18, -0.04, 0.16, -0.22);
        gunShape.closePath();
        const gunGeo = new THREE.ExtrudeGeometry(gunShape, {
          depth: 0.026,
          bevelEnabled: true,
          bevelThickness: 0.01,
          bevelSize: 0.01,
          bevelSegments: 3,
        });
        const gunMesh = new THREE.Mesh(gunGeo, stoneCounterMat);
        gunMesh.position.set(ax, 1.19, -1.724);
        gunMesh.castShadow = true;
        group.add(gunMesh);
        const crestBar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.015, 0.34, 10), brassMat);
        crestBar.position.set(ax, 1.2, -1.694);
        group.add(crestBar);
        for (const sx of [-0.14, 0.14]) {
          const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 16, Math.PI * 1.4), brassMat);
          scroll.position.set(ax + sx, 0.99, -1.714);
          group.add(scroll);
        }

        for (const sx of [-0.15, 0.15]) {
          addBox(group, 0.056, 0.026, 0.056, plinthMat, ax + sx, 0.671, -1.695, true);
          const stupa = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 10), stoneCounterMat);
          stupa.position.set(ax + sx, 0.72, -1.695);
          stupa.castShadow = true;
          group.add(stupa);
        }
      } else {
        // Tall classical fluted amphora bas-relief framed by brass laurel arch + ledge vessels
        const amphProfile = [
          new THREE.Vector2(0.001, -0.22),
          new THREE.Vector2(0.072, -0.22),
          new THREE.Vector2(0.044, -0.17),
          new THREE.Vector2(0.132, -0.02),
          new THREE.Vector2(0.108, 0.11),
          new THREE.Vector2(0.046, 0.18),
          new THREE.Vector2(0.068, 0.23),
          new THREE.Vector2(0.001, 0.23),
        ];
        const amphGeo = new THREE.LatheGeometry(amphProfile, 26);
        amphGeo.scale(1, 1, 0.34);
        const amph = new THREE.Mesh(amphGeo, stoneCounterMat);
        amph.position.set(ax, 1.22, -1.722);
        amph.castShadow = true;
        group.add(amph);
        addBox(group, 0.1, 0.014, 0.024, brassMat, ax, 1.39, -1.706, false);
        const laurelArch = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.007, 8, 24, Math.PI), brassMat);
        laurelArch.position.set(ax, 1.35, -1.72);
        group.add(laurelArch);

        const sealStone = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.072, 12), stoneCounterMat);
        sealStone.position.set(ax - 0.14, 0.694, -1.695);
        sealStone.castShadow = true;
        group.add(sealStone);
        const chalice = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.056, 14), brassMat);
        chalice.position.set(ax + 0.14, 0.686, -1.695);
        group.add(chalice);
      }
    });

    // Central Stepped Circular Museum Rotunda Dais for Patung Arca (0.0, 0.48, -0.26)
    addContactShadow(group, track, 0, -0.26, 1.56, 1.56, 0.36, 'round', 0.0025);
    const daisDarkMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#2B2623'), roughness: 0.5 }));
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.05, 40), daisDarkMat);
    step1.position.set(0, 0.025, -0.26);
    step1.castShadow = true;
    step1.receiveShadow = true;
    group.add(step1);
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.04, 40), trimDarkMat);
    step2.position.set(0, 0.07, -0.26);
    step2.castShadow = true;
    step2.receiveShadow = true;
    group.add(step2);
    const step1Trim = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.006, 8, 40), brassMat);
    step1Trim.rotation.x = Math.PI / 2;
    step1Trim.position.set(0, 0.049, -0.26);
    group.add(step1Trim);
    const step2Trim = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.006, 8, 40), brassMat);
    step2Trim.rotation.x = Math.PI / 2;
    step2Trim.position.set(0, 0.089, -0.26);
    group.add(step2Trim);
    const coveGlow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.008, 8, 40), stripGlowMat);
    coveGlow.rotation.x = Math.PI / 2;
    coveGlow.position.set(0, 0.052, -0.26);
    group.add(coveGlow);

    // Flush inlaid brass floor border tracing the roped exhibit zone (x -1.40..1.55, z back wall..0.72);
    // the left edge stops at -1.40 to keep a 0.78 m walkway in front of the wall relief
    addBox(group, 2.97, 0.004, 0.02, brassMat, 0.075, 0.002, 0.72, false);
    addBox(group, 0.02, 0.004, 2.5, brassMat, -1.4, 0.002, -0.53, false);
    addBox(group, 0.02, 0.004, 2.5, brassMat, 1.55, 0.002, -0.53, false);

    // Fluted travertine plinths (tops: 0.50, 0.48, 0.78) sized so each piece tops out near eye level
    const colConfigs = [
      { x: -1.08, z: -0.62, r: 0.25, h: 0.5, baseY: 0 },
      { x: 0.0, z: -0.26, r: 0.31, h: 0.39, baseY: 0.09 },
      { x: 1.16, z: -0.52, r: 0.2, h: 0.78, baseY: 0 },
    ];
    for (const c of colConfigs) {
      if (c.baseY === 0) {
        addContactShadow(group, track, c.x, c.z, c.r * 2.38, c.r * 2.38, 0.34, 'round', 0.0025);
      }
      const topY = c.baseY + c.h;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r * 1.05, c.h - 0.03, 28), plinthMat);
      shaft.position.set(c.x, c.baseY + (c.h - 0.03) / 2, c.z);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      group.add(shaft);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(c.r * 1.08, c.r * 1.02, 0.03, 28), stoneCounterMat);
      cap.position.set(c.x, topY - 0.015, c.z);
      cap.castShadow = true;
      cap.receiveShadow = true;
      group.add(cap);
      const brassCollar = new THREE.Mesh(new THREE.TorusGeometry(c.r * 1.05, 0.007, 10, 32), brassMat);
      brassCollar.rotation.x = Math.PI / 2;
      brassCollar.position.set(c.x, topY - 0.03, c.z);
      group.add(brassCollar);

      const ribCount = 16;
      for (let rIdx = 0; rIdx < ribCount; rIdx++) {
        const ang = (rIdx / ribCount) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, c.h - 0.05, 6), stoneCounterMat);
        rib.position.set(c.x + Math.cos(ang) * c.r, c.baseY + (c.h - 0.03) / 2, c.z + Math.sin(ang) * c.r);
        group.add(rib);
      }

      // Brass object label fixed to the plinth front, just under the cap
      addBox(group, 0.12, 0.07, 0.008, brassMat, c.x, topY - 0.1, c.z + c.r + 0.016, false);
    }

    // 8-post gallery stanchions & crimson velvet ropes enclosing the exhibit zone on three sides
    const velvetRopeMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#8E2427'), roughness: 0.78 }));
    // Side runs reach the back wall so the plinths and wall alcoves cannot be reached around the rope ends
    const stanchionCoords = [
      [-1.4, -1.6],
      [-1.4, -0.44],
      [-1.4, 0.72],
      [-0.45, 0.72],
      [0.55, 0.72],
      [1.55, 0.72],
      [1.55, -0.44],
      [1.55, -1.6],
    ];
    for (const [sx, sz] of stanchionCoords) {
      addContactShadow(group, track, sx, sz, 0.26, 0.26, 0.28, 'round', 0.0025);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.025, 20), brassMat);
      base.position.set(sx, 0.0125, sz);
      base.castShadow = true;
      group.add(base);
      // Hip-height 0.88 m posts, the usual gallery stanchion size
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.86, 14), brassMat);
      post.position.set(sx, 0.455, sz);
      post.castShadow = true;
      group.add(post);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), brassMat);
      finial.position.set(sx, 0.9, sz);
      group.add(finial);
    }
    for (let i = 0; i < stanchionCoords.length - 1; i++) {
      const [x1, z1] = stanchionCoords[i];
      const [x2, z2] = stanchionCoords[i + 1];
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x1, 0.84, z1),
        new THREE.Vector3((x1 + x2) / 2, 0.68, (z1 + z2) / 2),
        new THREE.Vector3(x2, 0.84, z2),
      ]);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.014, 10, false), velvetRopeMat);
      rope.castShadow = true;
      group.add(rope);
    }

    // Channel-tufted cognac leather museum bench centred in front of the rope, facing the exhibits
    const leatherMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#9F5A32'), roughness: 0.52 }));
    const museumBench = new THREE.Group();
    museumBench.position.set(0, 0, 1.5);
    museumBench.rotation.y = Math.PI / 2;
    addContactShadow(museumBench, track, 0, 0, 0.54, 0.96, 0.34, 'rect', 0.0025);
    addBox(museumBench, 0.42, 0.04, 0.86, darkWalnutMat, 0, 0.295, 0, true);
    for (const cz of [-0.27, 0, 0.27]) {
      addRoundedBox(museumBench, 0.44, 0.095, 0.265, leatherMat, 0, 0.36, cz, 0.035, 0.018, true);
    }
    for (const [lx, lz] of [
      [-0.16, -0.34],
      [0.16, -0.34],
      [-0.16, 0.34],
      [0.16, 0.34],
    ]) {
      const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.011, 0.28, 10), trimDarkMat);
      bLeg.position.set(lx, 0.14, lz);
      bLeg.castShadow = true;
      museumBench.add(bLeg);
      const bTip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.011, 0.025, 10), brassMat);
      bTip.position.set(lx, 0.0125, lz);
      museumBench.add(bTip);
    }
    group.add(museumBench);
    // Picture light over the relief-dinding product on the left Prussian-blue wall (centre z = 0.08)
    addBox(group, 0.14, 0.022, 0.48, brassMat, -2.11, 1.94, 0.08, false);
    addPracticalSpot(group, '#FFE0AE', 2.0, 2.8, Math.PI / 4.2, 0.65, [-2.0, 1.92, 0.08], [-2.16, 1.38, 0.08]);

    addPottedPlant(group, track, 1.96, 0, -1.3, 1.28, '#262524', ['#4E6150', '#6B7E6B'], 'olive');

    // Overhead spotlight track at z 0.10, in front of every exhibit so the spots light their faces.
    // It is anchored into the left wall and carried by three braced arms fixed to the pilasters.
    addBox(group, 3.98, 0.038, 0.046, trimDarkMat, -0.19, 2.34, 0.1, true);
    addBox(group, 4.0, 0.008, 0.05, brassMat, -0.19, 2.36, 0.1, false);
    addBox(group, 0.02, 0.12, 0.12, trimDarkMat, -2.17, 2.34, 0.1, false);
    for (const strutX of [-0.58, 0.58, 1.74]) {
      addBox(group, 0.04, 0.04, 1.84, trimDarkMat, strutX, 2.34, -0.8, true);
      const brace = addBox(group, 0.03, 0.03, 0.9, trimDarkMat, strutX, 2.15, -1.305, true);
      brace.rotation.x = -0.439;
    }
    const spotCanGeo = track(new THREE.CylinderGeometry(0.03, 0.034, 0.11, 16));
    spotCanGeo.rotateX(Math.PI / 2);
    const lensGeo = track(new THREE.CircleGeometry(0.027, 16));
    for (const [sx, tx, ty, tz] of [
      [-1.08, -1.08, 0.84, -0.62],
      [0.0, 0.0, 0.8, -0.26],
      [1.16, 1.16, 0.99, -0.52],
    ]) {
      addBox(group, 0.016, 0.06, 0.016, brassMat, sx, 2.3, 0.1, false);
      const spotPivot = new THREE.Group();
      spotPivot.position.set(sx, 2.26, 0.1);
      spotPivot.lookAt(tx, ty, tz);
      const can = new THREE.Mesh(spotCanGeo, brassMat);
      can.castShadow = true;
      spotPivot.add(can);
      const lens = new THREE.Mesh(lensGeo, stripGlowMat);
      lens.position.z = 0.056;
      spotPivot.add(lens);
      group.add(spotPivot);
      addPracticalSpot(group, '#FFE3B5', 4.4, 3.8, Math.PI / 7.0, 0.52, [sx, 2.22, 0.1], [tx, ty - 0.16, tz]);
    }
  } else if (boothCfg.id === 'aksesoris-souvenir') {
    /* ---------------------------------------------------------------------- */
    /* B-04: Executive Boutique Souvenir Gallery & Study Desk                 */
    /* ---------------------------------------------------------------------- */
    const carpetTex = track(createWovenRugTexture('#2D4B43', '#B68A47', '#EFE6D6'));
    const carpetMat = track(new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92 }));
    addBox(group, 3.2, 0.008, 2.6, carpetMat, 0.02, 0.004, 0.1, false);

    // 1. WALNUT EXECUTIVE DESK, 1.68 m wide with a 0.88 m knee-well (centre z = 0.28, top y = 0.74 for set-meja-eksekutif).
    // Desk parts use desk-local coordinates; the desk node sits 0.12 m toward the visitors.
    const desk = new THREE.Group();
    desk.position.z = 0.12;
    group.add(desk);
    addContactShadow(desk, track, -0.62, 0.16, 0.44, 0.7, 0.34, 'rect', 0.0025);
    addContactShadow(desk, track, 0.62, 0.16, 0.44, 0.7, 0.34, 'rect', 0.0025);
    const navyPedMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#1F2B38'), roughness: 0.58 }));
    addBox(desk, 0.36, 0.7, 0.62, navyPedMat, -0.62, 0.35, 0.16, true);
    addBox(desk, 0.36, 0.7, 0.62, navyPedMat, 0.62, 0.35, 0.16, true);
    addBox(desk, 0.88, 0.56, 0.03, navyPedMat, 0.0, 0.41, 0.44, true);
    for (let fx = -0.36; fx <= 0.361; fx += 0.08) {
      addBox(desk, 0.022, 0.52, 0.018, darkWalnutMat, fx, 0.41, 0.46, false);
    }
    for (const px of [-0.62, 0.62]) {
      addBox(desk, 0.26, 0.012, 0.01, brassMat, px, 0.62, 0.475, false);
      addBox(desk, 0.26, 0.012, 0.01, brassMat, px, 0.12, 0.475, false);
      addBox(desk, 0.012, 0.5, 0.01, brassMat, px - 0.124, 0.37, 0.475, false);
      addBox(desk, 0.012, 0.5, 0.01, brassMat, px + 0.124, 0.37, 0.475, false);
      for (const py of [0.22, 0.44, 0.6]) {
        addBox(desk, 0.12, 0.014, 0.02, brassMat, px, py, -0.155, false);
      }
    }
    addBox(desk, 1.68, 0.04, 0.7, darkWalnutMat, 0.0, 0.72, 0.16, true);
    addBox(desk, 1.69, 0.01, 0.71, brassMat, 0.0, 0.695, 0.16, false);

    // Desk blotter, laptop facing chair, espresso cup & banker's lamp on left half (right half dedicated to hero set);
    // the lamp's long green shade runs parallel to the desk edge so it lights the blotter
    const leatherMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#8E4F2C'), roughness: 0.58 }));
    addBox(desk, 0.6, 0.006, 0.4, leatherMat, -0.16, 0.743, 0.16, false);

    const aluMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#C4C8CC'), roughness: 0.28, metalness: 0.82 }));
    const laptopTex = track(createLaptopScreenTexture());
    const screenMat = track(
      new THREE.MeshStandardMaterial({
        map: laptopTex,
        emissive: new THREE.Color('#476F82'),
        emissiveMap: laptopTex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-0.2, 0.746, 0.12);
    laptopGroup.rotation.y = Math.PI - 0.18;
    addBox(laptopGroup, 0.32, 0.012, 0.22, aluMat, 0, 0.006, 0, true);
    addBox(laptopGroup, 0.26, 0.002, 0.1, trimDarkMat, 0, 0.013, -0.02, false);
    addBox(laptopGroup, 0.09, 0.002, 0.06, trimDarkMat, 0, 0.013, 0.06, false);
    const laptopScreen = new THREE.Group();
    laptopScreen.position.set(0, 0.012, -0.11);
    laptopScreen.rotation.x = -0.35;
    addBox(laptopScreen, 0.32, 0.21, 0.008, aluMat, 0, 0.105, 0, true);
    addBox(laptopScreen, 0.295, 0.185, 0.004, screenMat, 0, 0.105, 0.005, false);
    const lidEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.003, 14), brassMat);
    lidEmblem.rotation.x = Math.PI / 2;
    lidEmblem.position.set(0, 0.11, -0.005);
    laptopScreen.add(lidEmblem);
    laptopGroup.add(laptopScreen);
    desk.add(laptopGroup);

    const cupSaucer = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.01, 18), trimIvoryMat);
    cupSaucer.position.set(-0.52, 0.745, -0.04);
    desk.add(cupSaucer);
    const espressoCup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.048, 16), trimIvoryMat);
    espressoCup.position.set(-0.52, 0.77, -0.04);
    espressoCup.castShadow = true;
    desk.add(espressoCup);

    const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.02, 18), brassMat);
    lampFoot.position.set(-0.58, 0.75, 0.28);
    desk.add(lampFoot);
    const bankerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.58, 0.76, 0.28),
      new THREE.Vector3(-0.59, 0.88, 0.29),
      new THREE.Vector3(-0.56, 0.98, 0.26),
      new THREE.Vector3(-0.54, 0.99, 0.24),
    ]);
    const lampStem = new THREE.Mesh(new THREE.TubeGeometry(bankerCurve, 18, 0.009, 8, false), brassMat);
    lampStem.castShadow = true;
    desk.add(lampStem);
    const greenGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#2E6F4E'),
        emissive: new THREE.Color('#8EE3A4'),
        emissiveIntensity: 0.24,
        roughness: 0.25,
      })
    );
    const bankerShade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 16, 1, false, 0, Math.PI), greenGlassMat);
    bankerShade.rotation.z = Math.PI / 2;
    bankerShade.rotation.y = 0.15;
    bankerShade.position.set(-0.54, 0.99, 0.24);
    bankerShade.castShadow = true;
    desk.add(bankerShade);
    addPracticalPoint(desk, '#C9F5CD', 1.15, 1.7, [-0.52, 0.91, 0.22], 1.7);

    // Executive swivel chair centred on the 0.88 m knee-well, armrests (y 0.67) clear of the desk underside (y 0.70)
    const execChair = new THREE.Group();
    execChair.position.set(0, 0, -0.4);
    execChair.rotation.y = 0.08;
    addContactShadow(execChair, track, 0, 0, 0.66, 0.66, 0.34, 'round', 0.0025);
    const chairPed = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.32, 12), brassMat);
    chairPed.position.y = 0.21;
    execChair.add(chairPed);
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const spoke = addBox(execChair, 0.028, 0.022, 0.28, trimDarkMat, Math.sin(ang) * 0.14, 0.055, Math.cos(ang) * 0.14, true);
      spoke.rotation.y = ang;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10), brassMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(Math.sin(ang) * 0.27, 0.022, Math.cos(ang) * 0.27);
      execChair.add(wheel);
    }
    addRoundedBox(execChair, 0.54, 0.032, 0.52, darkWalnutMat, 0, 0.36, -0.01, 0.025, 0.01, true);
    addRoundedBox(execChair, 0.52, 0.1, 0.5, leatherMat, 0, 0.415, 0, 0.045, 0.022, true);
    addRoundedBox(execChair, 0.52, 0.62, 0.032, darkWalnutMat, 0, 0.73, -0.268, 0.025, 0.01, true);
    for (const by of [0.54, 0.72, 0.9]) {
      addRoundedBox(execChair, 0.48, 0.165, 0.11, leatherMat, 0, by, -0.22, 0.04, 0.02, true);
    }
    addRoundedBox(execChair, 0.38, 0.1, 0.1, leatherMat, 0, 1.04, -0.22, 0.04, 0.02, true);
    for (const side of [-1, 1]) {
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, 0.37, -0.08),
        new THREE.Vector3(side * 0.29, 0.49, -0.08),
        new THREE.Vector3(side * 0.285, 0.635, -0.14),
        new THREE.Vector3(side * 0.285, 0.635, 0.02),
      ]);
      const armBracket = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.012, 10, false), brassMat);
      armBracket.castShadow = true;
      execChair.add(armBracket);
      addRoundedBox(execChair, 0.075, 0.042, 0.34, leatherMat, side * 0.285, 0.652, -0.02, 0.022, 0.01, true);
    }
    group.add(execChair);

    // Two visitor chairs across the desk from the director, toed in slightly toward the desk centre.
    // Backs stop at y 0.78 so the desk set stays visible from the open front.
    for (const [gx, gRot] of [
      [-0.46, Math.PI - 0.15],
      [0.46, Math.PI + 0.15],
    ]) {
      const guestChair = new THREE.Group();
      guestChair.position.set(gx, 0, 1.12);
      guestChair.rotation.y = gRot;
      addContactShadow(guestChair, track, 0, 0, 0.6, 0.6, 0.32, 'rect', 0.0025);
      for (const [lx, lz] of [
        [-0.21, -0.2],
        [0.21, -0.2],
        [-0.21, 0.2],
        [0.21, 0.2],
      ]) {
        const gLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.42, 10), darkWalnutMat);
        gLeg.position.set(lx, 0.21, lz);
        gLeg.castShadow = true;
        guestChair.add(gLeg);
      }
      addBox(guestChair, 0.48, 0.03, 0.46, darkWalnutMat, 0, 0.415, 0, true);
      addRoundedBox(guestChair, 0.46, 0.06, 0.44, leatherMat, 0, 0.46, 0.01, 0.03, 0.014, true);
      for (const side of [-1, 1]) {
        addBox(guestChair, 0.026, 0.36, 0.026, darkWalnutMat, side * 0.21, 0.6, -0.205, true);
        addBox(guestChair, 0.04, 0.026, 0.4, darkWalnutMat, side * 0.235, 0.63, 0.0, true);
        addBox(guestChair, 0.022, 0.2, 0.022, darkWalnutMat, side * 0.235, 0.52, 0.17, false);
      }
      const guestBack = addRoundedBox(guestChair, 0.44, 0.22, 0.04, leatherMat, 0, 0.66, -0.21, 0.02, 0.01, true);
      guestBack.rotation.x = -0.1;
      group.add(guestChair);
    }

    // 2. BACK-WALL CREDENZA & LIT PLAKAT SHOWCASE BAY (shelf 1 y = 1.54 clears plakat 0.82+0.66)
    addContactShadow(group, track, 0.08, -1.42, 2.08, 0.62, 0.36, 'rect', 0.0025);
    addBox(group, 1.96, 0.74, 0.48, darkWalnutMat, 0.08, 0.37, -1.42, true);
    addBox(group, 2.0, 0.04, 0.52, stoneCounterMat, 0.08, 0.76, -1.42, true);
    // Two pairs of cabinet doors across the credenza base, pulls on the meeting edge of each pair
    for (const seamX of [-0.41, 0.08, 0.57]) {
      addBox(group, 0.008, 0.66, 0.006, trimDarkMat, seamX, 0.37, -1.178, false);
    }
    for (const pullX of [-0.47, -0.35, 0.51, 0.63]) {
      addBox(group, 0.012, 0.12, 0.016, brassMat, pullX, 0.5, -1.17, false);
    }
    for (const sx of [-0.88, 0.08, 1.04]) {
      addBox(group, 0.028, 1.1, 0.28, brassMat, sx, 1.33, -1.62, true);
    }
    addBox(group, 1.96, 0.03, 0.3, darkWalnutMat, 0.08, 1.54, -1.62, true);
    addBox(group, 1.96, 0.03, 0.3, darkWalnutMat, 0.08, 1.86, -1.62, true);

    // Cream linen showcase backdrop & walnut/brass riser framing hero plakat + real downward SpotLight
    const linenBackMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color('#BFAE93'), roughness: 0.9 }));
    addBox(group, 1.96, 0.74, 0.012, linenBackMat, 0.08, 1.15, -1.74, false);
    const plakatRiser = new THREE.Group();
    plakatRiser.position.set(0.64, 0, -1.38);
    plakatRiser.rotation.y = -0.18;
    addBox(plakatRiser, 0.44, 0.04, 0.28, darkWalnutMat, 0, 0.8, 0, true);
    addBox(plakatRiser, 0.45, 0.01, 0.29, brassMat, 0, 0.785, 0, false);
    group.add(plakatRiser);
    const plakatSpotGlow = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#FFF4DE'),
        emissive: new THREE.Color('#FFC070'),
        emissiveIntensity: 0.95,
        roughness: 0.3,
      })
    );
    addBox(group, 0.48, 0.012, 0.024, plakatSpotGlow, 0.62, 1.52, -1.5, false);
    addPracticalSpot(group, '#FFE3B5', 3.2, 2.2, Math.PI / 4.8, 0.55, [0.64, 1.5, -1.38], [0.64, 0.92, -1.38]);

    const shelfBookColors = ['#9B3030', '#243D5C', '#315447', '#C68B2E', '#6D4532'];
    for (let bIdx = 0; bIdx < 5; bIdx++) {
      const bMat = track(new THREE.MeshStandardMaterial({ color: new THREE.Color(shelfBookColors[bIdx]), roughness: 0.6 }));
      const bh = 0.18 + (bIdx % 3) * 0.03;
      addBox(group, 0.036, bh, 0.16, bMat, -0.74 + bIdx * 0.042, 1.555 + bh / 2, -1.62, true);
    }
    for (const [endX, footX] of [
      [-0.768, -0.79],
      [-0.544, -0.522],
    ]) {
      addBox(group, 0.006, 0.17, 0.12, brassMat, endX, 1.64, -1.62, true);
      addBox(group, 0.05, 0.004, 0.12, brassMat, footX, 1.557, -1.62, false);
    }
    addBookStack(group, track, -0.58, 0.78, -1.42, ['#9B3030', '#243D5C', '#D69C3B'], 0.1);
    addBookStack(group, track, -0.28, 1.555, -1.62, ['#9B3030', '#EDE3D0', '#243D5C'], -0.15);
    addBookStack(group, track, 0.62, 1.555, -1.62, ['#243D5C', '#C68B2E'], 0.1);

    const botArtTex = track(createAbstractArtTexture('#F4EDE0', '#2D5446', '#9B4B3B', '#B68A47', 2));
    addBookStack(group, track, -0.54, 1.875, -1.62, ['#315447', '#C68B2E', '#EDE3D0'], 0.06);
    addWallFrame(group, track, -0.12, 2.007, -1.62, 0.16, 0.2, 0, botArtTex, brassMat);
    const easelA = addBox(group, 0.03, 0.18, 0.008, darkWalnutMat, -0.12, 1.982, -1.665, false);
    easelA.rotation.x = -0.35;
    addPottedPlant(group, track, 0.52, 1.875, -1.62, 0.32, '#C88E40', ['#3F7151', '#5D8E6B'], 'snake');
    addWallFrame(group, track, -0.78, 0.922, -1.42, 0.18, 0.22, 0.18, botArtTex, brassMat);
    const easelB = addBox(group, 0.03, 0.2, 0.008, darkWalnutMat, -0.787, 0.897, -1.462, false);
    easelB.rotation.set(-0.35, 0.18, 0);

    // 3. LEFT-WALL CONSOLE under the piagam-marmer product (wall-hung at z 1.0, bottom y 1.18):
    //    walnut console with a leather key tray, and a brass picture light above the piagam
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(-1.9, 0, 1.0);
    consoleGroup.rotation.y = Math.PI / 2;
    addContactShadow(consoleGroup, track, 0, 0, 0.68, 0.54, 0.34, 'rect', 0.0025);
    for (const [lx, lz] of [
      [-0.24, -0.17],
      [0.24, -0.17],
      [-0.24, 0.17],
      [0.24, 0.17],
    ]) {
      const vLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, 0.54, 10), darkWalnutMat);
      vLeg.position.set(lx, 0.27, lz);
      vLeg.castShadow = true;
      consoleGroup.add(vLeg);
    }
    addBox(consoleGroup, 0.016, 0.016, 0.34, brassMat, -0.24, 0.16, 0, false);
    addBox(consoleGroup, 0.016, 0.016, 0.34, brassMat, 0.24, 0.16, 0, false);
    addBox(consoleGroup, 0.48, 0.016, 0.016, brassMat, 0, 0.16, 0, false);
    addBox(consoleGroup, 0.58, 0.14, 0.44, darkWalnutMat, 0, 0.61, 0, true);
    addBox(consoleGroup, 0.62, 0.024, 0.48, darkWalnutMat, 0, 0.692, 0, true);
    addRoundedBox(consoleGroup, 0.3, 0.016, 0.22, leatherMat, -0.1, 0.712, 0.04, 0.025, 0.007, true);
    addBox(consoleGroup, 0.05, 0.014, 0.08, trimDarkMat, -0.17, 0.727, 0.08, true);
    const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 8, 18), brassMat);
    keyRing.rotation.x = Math.PI / 2;
    keyRing.position.set(-0.05, 0.726, 0.03);
    consoleGroup.add(keyRing);
    group.add(consoleGroup);
    addBookStack(group, track, -1.92, 0.704, 1.2, ['#315447', '#EDE3D0'], 0.3);
    addBox(group, 0.012, 0.07, 0.05, brassMat, -2.174, 1.7, 1.0, false);
    addBox(group, 0.1, 0.014, 0.014, brassMat, -2.13, 1.7, 1.0, false);
    addBox(group, 0.04, 0.024, 0.5, brassMat, -2.075, 1.7, 1.0, false);
    addBox(group, 0.02, 0.006, 0.46, plakatSpotGlow, -2.075, 1.685, 1.0, false);
    addPracticalSpot(group, '#FFE3B5', 1.4, 1.6, Math.PI / 3.6, 0.6, [-2.08, 1.68, 1.0], [-2.16, 1.36, 1.0]);

    // Back-left reading corner floor lamp + right palm + unique wall mountain-gold study
    addContactShadow(group, track, -1.88, -1.42, 0.34, 0.34, 0.34, 'round', 0.0025);
    const cornerLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.03, 20), brassMat);
    cornerLampBase.position.set(-1.88, 0.015, -1.42);
    cornerLampBase.castShadow = true;
    group.add(cornerLampBase);
    const cornerLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 1.48, 10), brassMat);
    cornerLampPole.position.set(-1.88, 0.76, -1.42);
    cornerLampPole.castShadow = true;
    group.add(cornerLampPole);
    const execShadeMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#F5EDE0'),
        emissive: new THREE.Color('#FFBE6B'),
        emissiveIntensity: 0.72,
        roughness: 0.62,
        side: THREE.DoubleSide,
      })
    );
    const cornerShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.21, 20, 1, true), execShadeMat);
    cornerShade.position.set(-1.88, 1.5, -1.42);
    cornerShade.castShadow = true;
    group.add(cornerShade);
    addPracticalPoint(group, '#FFD79A', 1.6, 2.6, [-1.88, 1.42, -1.42], 1.5);

    addPottedPlant(group, track, 1.82, 0, -1.32, 1.32, '#EAE1D2', ['#2D5D48', '#4F8467'], 'broadleaf');
    const boutiqueArtTex = track(createAbstractArtTexture('#F6EFE2', '#22423A', '#C68B2E', '#9B3030', 1));
    addWallFrame(group, track, -2.16, 1.48, -0.28, 0.72, 0.88, Math.PI / 2, boutiqueArtTex, brassMat);
    addWallSconce(group, track, -2.16, 1.52, -0.9, Math.PI / 2, brassMat);
    addWallSconce(group, track, -2.16, 1.52, 0.34, Math.PI / 2, brassMat);
    addPracticalPoint(group, '#FFD9A0', 0.85, 2.2, [-1.92, 1.52, -0.28], 1.6);
  }

  return {
    group,
    floorMesh,
    floorMat,
    applyLighting(lightingId) {
      const isNight = lightingId === 'nocturne';
      const isSunset = lightingId === 'quarry-warm';
      for (const { mat, baseEmissive } of windowMaterials) {
        mat.color.set(isNight ? '#29406B' : isSunset ? '#FFD3A6' : '#FFFFFF');
        mat.emissive.set(isNight ? '#28457D' : isSunset ? '#FF9A4E' : '#FFE4B8');
        mat.emissiveIntensity = isNight ? 0.16 : isSunset ? baseEmissive + 0.1 : baseEmissive;
      }
      for (const mat of glassMaterials) {
        mat.color.set(isNight ? '#8EB4E6' : isSunset ? '#FFE0C2' : '#E6F3FC');
        mat.opacity = isNight ? 0.18 : isSunset ? 0.16 : 0.15;
      }
      for (const mat of sunPatchMaterials) {
        mat.color.set(isNight ? '#7CA6E8' : isSunset ? '#FFB36B' : '#FFFFFF');
        mat.opacity = isNight ? 0.04 : isSunset ? 0.2 : 0.16;
      }
      for (const spot of daylightSpots) {
        spot.color.set(isNight ? '#82A8E8' : isSunset ? '#FFB46E' : '#FFF4DF');
        spot.intensity = isNight ? 0.42 : isSunset ? 2.5 : 2.4;
      }
    },
    dispose() {
      group.traverse((obj) => {
        if (obj.isMesh && obj.geometry) obj.geometry.dispose();
      });
      for (const item of disposables) {
        if (item && typeof item.dispose === 'function') item.dispose();
      }
    },
  };
}
