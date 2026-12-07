/**
 * Bintang Antik Sejahtera 3D Showroom — Procedural PBR Stone Textures, Backlit Onyx,
 * 3D Simplex/fBm GLSL Marble Shader, Live Tile Floor, and Multi-Style Engraving
 * (Plakat, Batu Nisan Buku Terbuka, Prasasti Peresmian).
 */

import * as THREE from 'three';
import { STONES, FINISHES, ACCENTS, ENGRAVE_COLORS } from './data.js?v=20261207-17';

const TEX_SIZE = 768;
const textureCache = new Map();
const engravingCanvasCache = new Map();

/* -------------------------------------------------------------------------- */
/* Fast Deterministic 2D Noise & Sobel Heightfield Pipeline                   */
/* -------------------------------------------------------------------------- */

function createPermutation(seed) {
  const p = new Uint8Array(512);
  const perm = new Uint8Array(256);
  for (let i = 0; i < 256; i++) perm[i] = i;
  let s = seed >>> 0;
  for (let i = 255; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  return p;
}

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function grad2(hash, x, y) {
  const h = hash & 7;
  const u = h < 4 ? x : y;
  const v = h < 4 ? y : x;
  return ((h & 1) !== 0 ? -u : u) + ((h & 2) !== 0 ? -2.0 * v : 2.0 * v);
}

function noise2D(perm, x, y) {
  const xi = Math.floor(x) & 255;
  const yi = Math.floor(y) & 255;
  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);
  const u = fade(xf);
  const v = fade(yf);

  const aa = perm[perm[xi] + yi];
  const ab = perm[perm[xi] + yi + 1];
  const ba = perm[perm[xi + 1] + yi];
  const bb = perm[perm[xi + 1] + yi + 1];

  const x1 = lerp(grad2(aa, xf, yf), grad2(ba, xf - 1, yf), u);
  const x2 = lerp(grad2(ab, xf, yf - 1), grad2(bb, xf - 1, yf - 1), u);
  return lerp(x1, x2, v) * 0.45;
}

function fbm2D(perm, x, y, octaves) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2D(perm, x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return val;
}

function ridgedFbm2D(perm, x, y, octaves) {
  let val = 0;
  let amp = 0.5;
  let weight = 0;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    const ridge = 1.0 - Math.min(1.0, Math.abs(noise2D(perm, x * freq, y * freq)) * 2.1);
    val += amp * ridge * ridge;
    weight += amp;
    freq *= 2.12;
    amp *= 0.5;
  }
  return weight > 0 ? val / weight : 0;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function buildStoneTextureSet(stoneId, maxAnisotropy = 8) {
  if (textureCache.has(stoneId)) {
    return textureCache.get(stoneId);
  }

  const size = TEX_SIZE;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d');
  const albedoImg = albedoCtx.createImageData(size, size);
  const albedoData = albedoImg.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx.createImageData(size, size);
  const roughData = roughImg.data;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d');
  const normalImg = normalCtx.createImageData(size, size);
  const normalData = normalImg.data;

  const heightField = new Float32Array(size * size);

  const seedMap = {
    'kawi-agung': 4109,
    carrara: 7321,
    'nero-marquina': 9817,
    'onyx-madu': 5527,
  };
  const perm = createPermutation(seedMap[stoneId] || 1337);
  const perm2 = createPermutation((seedMap[stoneId] || 1337) + 911);
  const invSize = 1.0 / size;

  for (let y = 0; y < size; y++) {
    const ny = y * invSize;
    for (let x = 0; x < size; x++) {
      const nx = x * invSize;
      const idx = y * size + x;
      const pIdx = idx * 4;

      const wx = fbm2D(perm, nx * 2.6 + 1.1, ny * 2.6 + 0.7, 4);
      const wy = fbm2D(perm2, nx * 2.6 + 4.2, ny * 2.6 + 1.9, 4);
      const wx2 = fbm2D(perm2, nx * 5.2 + wx * 1.4, ny * 5.2 + wy * 1.4, 3);
      const wy2 = fbm2D(perm, nx * 5.2 + wy * 1.4 + 3.1, ny * 5.2 + wx * 1.4 + 2.3, 3);
      const grain = noise2D(perm2, nx * 42.0, ny * 42.0);
      const cloud = fbm2D(perm, nx * 4.2 + wx * 1.25, ny * 4.2 + wy * 1.25, 4);

      let r = 220;
      let g = 212;
      let b = 198;
      let hVal = 0.5;
      let roughByte = 220;

      if (stoneId === 'kawi-agung') {
        const rx = nx * 2.3 + wx * 1.35 + wx2 * 0.45;
        const ry = ny * 2.3 + wy * 1.35 + wy2 * 0.45;
        const mainFissure = Math.pow(clamp01(ridgedFbm2D(perm, rx, ry, 4)), 6.0);
        const branchFissure = Math.pow(clamp01(ridgedFbm2D(perm2, rx * 1.7 + 2.4, ry * 1.7 + 1.3, 3)), 9.0);
        const calciteDrift = clamp01(0.45 + cloud * 0.65);

        r = lerp(218, 241, clamp01(0.5 + cloud * 0.55 + grain * 0.08));
        g = lerp(199, 228, clamp01(0.5 + cloud * 0.55 + grain * 0.08));
        b = lerp(170, 206, clamp01(0.5 + cloud * 0.55 + grain * 0.08));

        r = lerp(r, 248, calciteDrift * 0.28);
        g = lerp(g, 240, calciteDrift * 0.28);
        b = lerp(b, 224, calciteDrift * 0.28);

        r = lerp(r, 142, mainFissure * 0.78);
        g = lerp(g, 96, mainFissure * 0.78);
        b = lerp(b, 54, mainFissure * 0.78);

        r = lerp(r, 168, branchFissure * 0.52);
        g = lerp(g, 134, branchFissure * 0.52);
        b = lerp(b, 92, branchFissure * 0.52);

        hVal = 0.56 + cloud * 0.14 - mainFissure * 0.26 - branchFissure * 0.15 + grain * 0.05;
        roughByte = Math.round(clamp01(0.86 - mainFissure * 0.18 + grain * 0.06) * 255);
      } else if (stoneId === 'carrara') {
        const cx = nx * 2.1 + wx * 1.45;
        const cy = ny * 2.1 + wy * 1.45;
        const mistyCloud = clamp01(0.38 + fbm2D(perm2, cx * 1.6, cy * 1.6, 4) * 1.05);
        const wisp = Math.pow(clamp01(ridgedFbm2D(perm, cx * 1.8 + 0.6, cy * 1.8 + 1.9, 4)), 5.5);
        const fineWisp = Math.pow(clamp01(ridgedFbm2D(perm2, cx * 3.1 + 3.2, cy * 3.1 + 2.1, 3)), 8.0);

        r = lerp(228, 246, clamp01(0.58 + cloud * 0.42 + grain * 0.05));
        g = lerp(233, 248, clamp01(0.58 + cloud * 0.42 + grain * 0.05));
        b = lerp(240, 251, clamp01(0.58 + cloud * 0.42 + grain * 0.05));

        r = lerp(r, 154, mistyCloud * 0.24);
        g = lerp(g, 166, mistyCloud * 0.24);
        b = lerp(b, 180, mistyCloud * 0.24);

        const fracture = clamp01(wisp * 0.62 + fineWisp * 0.48);
        r = lerp(r, 112, fracture);
        g = lerp(g, 124, fracture);
        b = lerp(b, 138, fracture);

        hVal = 0.55 + cloud * 0.09 - fracture * 0.18 + grain * 0.04;
        roughByte = Math.round(clamp01(0.83 - fracture * 0.16 + grain * 0.05) * 255);
      } else if (stoneId === 'nero-marquina') {
        const mx = nx * 2.4 + wx * 1.15 + wx2 * 0.55;
        const my = ny * 2.4 + wy * 1.15 + wy2 * 0.55;
        const sharpWhite = Math.pow(clamp01(ridgedFbm2D(perm, mx, my, 4)), 12.0);
        const goldHairline = Math.pow(clamp01(ridgedFbm2D(perm2, mx * 1.65 + 4.1, my * 1.65 + 2.7, 3)), 16.0);

        const soot = clamp01(0.45 + cloud * 0.45 + grain * 0.08);
        r = lerp(15, 29, soot);
        g = lerp(17, 31, soot);
        b = lerp(20, 36, soot);

        r = lerp(r, 244, sharpWhite * 0.94);
        g = lerp(g, 240, sharpWhite * 0.94);
        b = lerp(b, 232, sharpWhite * 0.94);

        r = lerp(r, 206, goldHairline * 0.78);
        g = lerp(g, 162, goldHairline * 0.78);
        b = lerp(b, 88, goldHairline * 0.78);

        hVal = 0.52 + cloud * 0.08 + sharpWhite * 0.24 - goldHairline * 0.14 + grain * 0.05;
        roughByte = Math.round(clamp01(0.82 - sharpWhite * 0.24 + grain * 0.07) * 255);
      } else {
        const sx = nx * 1.35 + wx * 1.25;
        const sy = ny * 3.8 + wy * 1.15;
        const strata = clamp01(0.5 + fbm2D(perm, sx, sy, 4) * 1.15);
        const amberRidge = Math.pow(clamp01(ridgedFbm2D(perm2, sx * 1.6, sy * 1.6 + 1.8, 3)), 4.2);
        const quartzBand = clamp01(Math.pow(clamp01(1.0 - Math.abs(strata - 0.55) * 2.6), 1.8));

        // White onyx: ivory layers, milky translucent bands and thin caramel seams
        r = lerp(222, 246, strata);
        g = lerp(212, 241, strata);
        b = lerp(193, 230, strata);

        r = lerp(r, 252, quartzBand * 0.55);
        g = lerp(g, 250, quartzBand * 0.55);
        b = lerp(b, 243, quartzBand * 0.55);

        r = lerp(r, 184, amberRidge * 0.42);
        g = lerp(g, 156, amberRidge * 0.42);
        b = lerp(b, 116, amberRidge * 0.42);

        hVal = 0.55 + strata * 0.16 - amberRidge * 0.2 + grain * 0.04;
        roughByte = Math.round(clamp01(0.62 - quartzBand * 0.14 + amberRidge * 0.1) * 255);
      }

      albedoData[pIdx] = Math.min(255, Math.max(0, Math.round(r)));
      albedoData[pIdx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      albedoData[pIdx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      albedoData[pIdx + 3] = 255;

      roughData[pIdx] = roughByte;
      roughData[pIdx + 1] = roughByte;
      roughData[pIdx + 2] = roughByte;
      roughData[pIdx + 3] = 255;

      heightField[idx] = hVal;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Sobel 3x3 heightfield -> Tangent-space Normal map
  const strength = 2.8;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const tl = heightField[ym * size + xm];
      const t = heightField[ym * size + x];
      const tr = heightField[ym * size + xp];
      const l = heightField[y * size + xm];
      const r = heightField[y * size + xp];
      const bl = heightField[yp * size + xm];
      const b = heightField[yp * size + x];
      const br = heightField[yp * size + xp];

      const gx = tr + 2 * r + br - (tl + 2 * l + bl);
      const gy = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -gx * strength;
      let ny = -gy * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const pIdx = (y * size + x) * 4;
      normalData[pIdx] = Math.round((nx * 0.5 + 0.5) * 255);
      normalData[pIdx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalData[pIdx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalData[pIdx + 3] = 255;
    }
  }
  normalCtx.putImageData(normalImg, 0, 0);

  const configureTex = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const entry = {
    albedoCanvas,
    albedoMap: configureTex(albedoCanvas, true),
    roughnessMap: configureTex(roughCanvas, false),
    normalMap: configureTex(normalCanvas, false),
  };

  textureCache.set(stoneId, entry);
  return entry;
}

/* -------------------------------------------------------------------------- */
/* Kelvin-to-RGB Color Conversion (2200K - 5500K)                             */
/* -------------------------------------------------------------------------- */

export function kelvinToColor(kelvin) {
  const temp = Math.max(1500, Math.min(10000, kelvin)) / 100.0;
  let r, g, b;

  if (temp <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(temp) - 161.1195681661;
    b = temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
    b = 255;
  }

  return new THREE.Color(clamp01(r / 255), clamp01(g / 255), clamp01(b / 255));
}

/* -------------------------------------------------------------------------- */
/* Custom GLSL 3D Simplex Noise + fBm Procedural Marble Shader                */
/* -------------------------------------------------------------------------- */

/**
 * Simplex noise and fBm marble pattern, injected into MeshPhysicalMaterial through onBeforeCompile so
 * the procedural albedo is lit by the scene's own lights, environment reflections, clearcoat and shadows.
 * The pattern is sampled in world space, so a piece's veins run continuously across all of its parts.
 */
const MARBLE_PATTERN_GLSL = /* glsl */ `
  uniform float uScale;
  uniform float uTurbulence;
  uniform vec3 uColorBase;
  uniform vec3 uColorVein;
  varying vec3 vMarblePos;
  float marbleVeinMask;

  vec4 permute(vec4 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }
  vec4 taylorInvSqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
  }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float fbm(vec3 p) {
    float val = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 4; i++) {
      val += amp * snoise(p);
      p = p * 1.98 + vec3(7.3, 4.1, 2.9);
      amp *= 0.48;
    }
    return val;
  }

  // Calacatta-style marble: warm white cloud, primary veins in uColorVein, fine secondary veins in gold
  vec3 marbleAlbedo(vec3 worldPos) {
    vec3 p = worldPos * (2.2 + uScale * 0.7);
    float turbAmp = 0.32 + uTurbulence * 0.25;

    float warp = fbm(p * 0.6 + vec3(1.7, 5.2, 3.4));
    float turb = fbm(p * 0.9 + vec3(warp * turbAmp, -warp * turbAmp * 0.65, warp * turbAmp * 0.45));

    float veinWave = abs(sin((p.x * 0.92 + p.y * 1.25 + p.z * 0.58) * 1.65 + turb * turbAmp * 2.15));
    float primary = pow(clamp(1.0 - veinWave, 0.0, 1.0), 6.0);
    float halo = pow(clamp(1.0 - veinWave, 0.0, 1.0), 1.6) * 0.22;

    float secWave = abs(sin((p.x * 1.45 - p.z * 1.22 + p.y * 0.7) * 3.2 + warp * turbAmp * 2.4));
    float secondary = pow(clamp(1.0 - secWave, 0.0, 1.0), 12.0) * 0.7;

    float cloudMix = clamp(0.5 + 0.5 * fbm(p * 1.7 + vec3(3.1, 0.4, 6.2)), 0.0, 1.0);
    vec3 cloud = mix(uColorBase * 0.95, uColorBase, cloudMix);
    vec3 gold = mix(uColorBase, vec3(0.62, 0.43, 0.17), 0.65);

    vec3 albedo = mix(cloud, uColorVein, halo);
    albedo = mix(albedo, uColorVein, primary);
    albedo = mix(albedo, gold, secondary);
    marbleVeinMask = clamp(primary + secondary, 0.0, 1.0);
    return albedo;
  }
`;

export function createGlslMarbleMaterial(state, lightingId, supportsBacklight = false) {
  const finishCfg = FINISHES[state.finish] || FINISHES.polished;
  const uniforms = {
    uScale: { value: state.veinScale },
    uTurbulence: { value: state.veinTurb },
    uColorBase: { value: new THREE.Color(state.baseColor) },
    uColorVein: { value: new THREE.Color(state.veinColor) },
  };

  const mat = new THREE.MeshPhysicalMaterial({
    roughness: finishCfg.roughness,
    metalness: 0.02,
    clearcoat: finishCfg.clearcoat,
    clearcoatRoughness: finishCfg.clearcoatRoughness,
    ior: 1.52,
    reflectivity: state.finish === 'polished' ? 0.9 : 0.45,
    wireframe: Boolean(state.wireframe),
  });
  mat.userData.marbleUniforms = uniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMarblePos;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvMarblePos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${MARBLE_PATTERN_GLSL}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = marbleAlbedo(vMarblePos);')
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + marbleVeinMask * 0.06, 0.0, 1.0);'
      );
  };
  mat.customProgramCacheKey = () => 'procedural-marble';
  applyMarbleGlow(mat, state, supportsBacklight);
  return mat;
}

function applyMarbleGlow(mat, state, supportsBacklight) {
  if (supportsBacklight && state.lampOn) {
    mat.emissive = kelvinToColor(state.lampTemp);
    mat.emissiveIntensity = Math.min(0.52, state.lampIntensity * 0.15);
  } else {
    mat.emissiveIntensity = 0.0;
  }
}

export function updateGlslMarbleUniforms(mat, state, lightingId, supportsBacklight = false) {
  const uniforms = mat?.userData?.marbleUniforms;
  if (!uniforms) return;
  const finishCfg = FINISHES[state.finish] || FINISHES.polished;

  mat.wireframe = Boolean(state.wireframe);
  mat.roughness = finishCfg.roughness;
  mat.clearcoat = finishCfg.clearcoat;
  mat.clearcoatRoughness = finishCfg.clearcoatRoughness;
  mat.reflectivity = state.finish === 'polished' ? 0.9 : 0.45;
  uniforms.uScale.value = state.veinScale;
  uniforms.uTurbulence.value = state.veinTurb;
  uniforms.uColorBase.value.set(state.baseColor);
  uniforms.uColorVein.value.set(state.veinColor);
  applyMarbleGlow(mat, state, supportsBacklight);
}

/* -------------------------------------------------------------------------- */
/* PBR Stone, Secondary Stone, Accent Metal & Live Tile Floor Materials       */
/* -------------------------------------------------------------------------- */

export function createStoneMaterial(state, uvBaseRepeat, maxAnisotropy, lightingId = 'gallery', supportsBacklight = false) {
  if (state.stone === 'glsl-procedural') {
    return createGlslMarbleMaterial(state, lightingId, supportsBacklight);
  }

  const stoneCfg = STONES[state.stone] || STONES['kawi-agung'];
  const finishCfg = FINISHES[state.finish] || FINISHES.polished;
  const texSet = buildStoneTextureSet(stoneCfg.id, maxAnisotropy);

  const isTranslucent = stoneCfg.isTranslucent || supportsBacklight;
  const lampColor = kelvinToColor(state.lampTemp);

  const mat = new THREE.MeshPhysicalMaterial({
    map: texSet.albedoMap,
    roughnessMap: texSet.roughnessMap,
    normalMap: texSet.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: finishCfg.roughness,
    metalness: 0.02,
    clearcoat: finishCfg.clearcoat,
    clearcoatRoughness: finishCfg.clearcoatRoughness,
    ior: 1.52,
    reflectivity: state.finish === 'polished' ? 0.9 : 0.45,
    wireframe: Boolean(state.wireframe),
  });

  if (isTranslucent) {
    // Translucency is faked with sheen and a warm emissive glow. Real transmission makes three.js
    // render the whole booth a second time into a mip-mapped target on every frame.
    mat.sheen = 0.35;
    mat.sheenColor = new THREE.Color(stoneCfg.attenuationColor);
    mat.sheenRoughness = 0.45;

    if (state.lampOn) {
      mat.emissive = lampColor.clone();
      mat.emissiveIntensity = supportsBacklight
        ? Math.min(0.52, state.lampIntensity * 0.15)
        : stoneCfg.id === 'onyx-madu'
        ? Math.min(0.22, state.lampIntensity * 0.055)
        : 0.0;
    }
  }

  return mat;
}

export function createSecondaryStoneMaterial(state, maxAnisotropy) {
  const finishCfg = FINISHES[state.finish] || FINISHES.polished;

  if (state.accent === 'stone' && state.stone !== 'glsl-procedural') {
    const texSet = buildStoneTextureSet(state.stone, maxAnisotropy);
    return new THREE.MeshPhysicalMaterial({
      map: texSet.albedoMap,
      roughnessMap: texSet.roughnessMap,
      normalMap: texSet.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      color: new THREE.Color('#DDD8CE'),
      roughness: Math.max(0.45, finishCfg.roughness),
      metalness: 0.03,
      clearcoat: finishCfg.clearcoat * 0.35,
      wireframe: Boolean(state.wireframe),
    });
  }

  const texSet = buildStoneTextureSet('nero-marquina', maxAnisotropy);
  return new THREE.MeshStandardMaterial({
    normalMap: texSet.normalMap,
    normalScale: new THREE.Vector2(0.25, 0.25),
    color: state.accent === 'stone' ? new THREE.Color(state.baseColor).multiplyScalar(0.85) : new THREE.Color('#252726'),
    roughness: 0.62,
    metalness: 0.08,
    wireframe: Boolean(state.wireframe),
  });
}

export function createAccentMaterial(state, maxAnisotropy) {
  const accentCfg = ACCENTS[state.accent] || ACCENTS.brass;

  if (state.accent === 'stone') {
    const stoneCfg = STONES[state.stone] || STONES['kawi-agung'];
    if (state.stone !== 'glsl-procedural') {
      const texSet = buildStoneTextureSet(stoneCfg.id, maxAnisotropy);
      return new THREE.MeshStandardMaterial({
        map: texSet.albedoMap,
        normalMap: texSet.normalMap,
        normalScale: new THREE.Vector2(0.3, 0.3),
        roughness: 0.56,
        metalness: 0.04,
        wireframe: Boolean(state.wireframe),
      });
    }
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(state.veinColor),
      roughness: 0.56,
      metalness: 0.05,
      wireframe: Boolean(state.wireframe),
    });
  }

  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentCfg.color),
    metalness: accentCfg.metalness,
    roughness:
      state.accent === 'brass'
        ? state.finish === 'polished'
          ? 0.22
          : 0.36
        : accentCfg.roughness,
    envMapIntensity: 1.15,
    wireframe: Boolean(state.wireframe),
  });
}

export function createEmissiveCoreMaterial(state) {
  const lampColor = kelvinToColor(state.lampTemp);
  const intensity = state.lampOn ? Math.max(0.25, state.lampIntensity * 1.9) : 0.0;

  return new THREE.MeshStandardMaterial({
    color: state.lampOn ? lampColor : new THREE.Color('#47423B'),
    emissive: lampColor,
    emissiveIntensity: intensity,
    roughness: 0.28,
    metalness: 0.0,
    wireframe: Boolean(state.wireframe),
  });
}

/**
 * Marble tile floor material for an indoor booth, built from the stone picked in the floor picker.
 */
export function createShowroomMarbleFloorMaterial(stoneId, finishId, maxAnisotropy) {
  const validStone = stoneId === 'glsl-procedural' ? 'kawi-agung' : stoneId;
  const texSet = buildStoneTextureSet(validStone, maxAnisotropy);
  const finishCfg = FINISHES[finishId] || FINISHES.polished;

  const size = 1024;
  const cols = 4;
  const tilePx = size / cols;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Compose a 4x4 non-repeating 16-slab sheet using shifted crops, rotations, and subtle tone shifts
  for (let row = 0; row < cols; row++) {
    for (let col = 0; col < cols; col++) {
      const tx = col * tilePx;
      const ty = row * tilePx;
      const sx = ((row * 3 + col * 5) % 4) * 96;
      const sy = ((row * 5 + col * 2) % 4) * 96;
      const rot = ((row + col * 2) % 4) * (Math.PI / 2);
      const flip = (row + col) % 2 === 1 ? -1 : 1;

      ctx.save();
      ctx.beginPath();
      ctx.rect(tx, ty, tilePx, tilePx);
      ctx.clip();
      ctx.translate(tx + tilePx / 2, ty + tilePx / 2);
      ctx.rotate(rot);
      ctx.scale(flip, 1);
      ctx.drawImage(texSet.albedoCanvas, sx, sy, 384, 384, -tilePx / 2, -tilePx / 2, tilePx, tilePx);
      ctx.restore();

      const toneShift = (row * 4 + col) % 3;
      if (toneShift === 1) {
        ctx.fillStyle = 'rgba(255, 249, 238, 0.035)';
        ctx.fillRect(tx, ty, tilePx, tilePx);
      } else if (toneShift === 2) {
        ctx.fillStyle = 'rgba(72, 54, 34, 0.035)';
        ctx.fillRect(tx, ty, tilePx, tilePx);
      }
    }
  }

  ctx.strokeStyle = 'rgba(130, 108, 82, 0.44)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= cols; i++) {
    const p = Math.min(size - 1.25, Math.max(1.25, i * tilePx));
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tileTex = new THREE.CanvasTexture(canvas);
  tileTex.wrapS = THREE.RepeatWrapping;
  tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(1.25, 1.05);
  tileTex.anisotropy = Math.min(8, maxAnisotropy);
  tileTex.colorSpace = THREE.SRGBColorSpace;

  return new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: Math.max(0.28, finishCfg.roughness + 0.16),
    metalness: 0.06,
  });
}

/* -------------------------------------------------------------------------- */
/* Live 3D Engraving for Plakat, Batu Nisan Buku Terbuka & Prasasti           */
/* -------------------------------------------------------------------------- */

const ENGRAVING_CANVAS_SIZES = {
  portrait: [1024, 1280],
  landscape: [1280, 820],
  strip: [1600, 480],
};

function ensureEngravingCanvases(productId, layout = 'portrait') {
  const key = `${productId}_${layout}`;
  if (engravingCanvasCache.has(key)) {
    return engravingCanvasCache.get(key);
  }

  const [w, h] = ENGRAVING_CANVAS_SIZES[layout] || ENGRAVING_CANVAS_SIZES.portrait;

  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;

  const albedoTex = new THREE.CanvasTexture(albedo);
  albedoTex.flipY = false;
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(bump);
  bumpTex.flipY = false;
  bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.anisotropy = 8;

  const entry = { w, h, albedo, bump, albedoTex, bumpTex };
  engravingCanvasCache.set(key, entry);
  return entry;
}

function drawFittedText(ctx, text, x, y, maxWidth, basePx, fontFamily, weight = '600') {
  let px = basePx;
  ctx.font = `${weight} ${px}px ${fontFamily}`;
  while (ctx.measureText(text).width > maxWidth && px > 20) {
    px -= 2;
    ctx.font = `${weight} ${px}px ${fontFamily}`;
  }
  ctx.fillText(text, x, y);
  return px;
}

function drawWrappedText(ctx, text, x, startY, maxWidth, lineHeight, basePx, fontFamily, weight = '400') {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return;
  ctx.font = `${weight} ${basePx}px ${fontFamily}`;

  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);

  const totalHeight = (lines.length - 1) * lineHeight;
  let y = startY - totalHeight * 0.5;
  for (const line of lines) {
    drawFittedText(ctx, line, x, y, maxWidth, basePx, fontFamily, weight);
    y += lineHeight;
  }
}

export function createPlaqueFaceMaterial(state, maxAnisotropy) {
  const style = state.engraveStyle || 'plakat';
  const isNisan = style === 'nisan';
  const isStrip = style === 'papan';
  const layout = isStrip ? 'strip' : isNisan || style === 'piagam' ? 'landscape' : 'portrait';
  const { w, h, albedo, bump, albedoTex, bumpTex } = ensureEngravingCanvases(state.product || 'plakat', layout);
  const actx = albedo.getContext('2d');
  const bctx = bump.getContext('2d');

  // 1. Stone background
  if (state.stone === 'glsl-procedural') {
    const grad = actx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, state.baseColor);
    grad.addColorStop(0.55, state.baseColor);
    grad.addColorStop(1, state.veinColor);
    actx.fillStyle = grad;
    actx.fillRect(0, 0, w, h);
  } else {
    const texSet = buildStoneTextureSet(state.stone, maxAnisotropy);
    actx.drawImage(texSet.albedoCanvas, 0, 0, w, h);
  }

  // Subtle book crease shading for open-book Nisan
  if (isNisan) {
    const spineGrad = actx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
    spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
    spineGrad.addColorStop(0.5, 'rgba(0,0,0,0.42)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
    actx.fillStyle = spineGrad;
    actx.fillRect(w * 0.44, 0, w * 0.12, h);
  }

  // Neutral raised stone base on bump map
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, w, h);

  const eng = ENGRAVE_COLORS[state.engraveColor] || ENGRAVE_COLORS.gold;

  // 2. Style-specific Ornamental Frame
  const drawFrame = (ctx, strokeMain, strokeInner, lineW) => {
    ctx.save();
    if (isStrip) {
      const pad = 26;
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = Math.max(2, lineW * 0.6);
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
    } else if (isNisan) {
      // Twin open-book page borders
      const pad = 42;
      const midGap = 36;
      const pageW = w * 0.5 - pad - midGap;
      const pageH = h - pad * 2;
      for (const px of [pad, w * 0.5 + midGap]) {
        ctx.strokeStyle = strokeMain;
        ctx.lineWidth = lineW;
        ctx.strokeRect(px, pad, pageW, pageH);
        ctx.strokeStyle = strokeInner;
        ctx.lineWidth = Math.max(2, lineW * 0.5);
        ctx.strokeRect(px + 14, pad + 14, pageW - 28, pageH - 28);
      }
      // Subtle calligraphic medallion ornament on left page
      const lx = pad + pageW * 0.5;
      const ly = h * 0.48;
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = lineW * 0.8;
      ctx.beginPath();
      ctx.arc(lx, ly, 128, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lx, ly, 108, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const pad = 70;
      const innerPad = 92;
      ctx.strokeStyle = strokeMain;
      ctx.lineWidth = lineW;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
      ctx.strokeStyle = strokeInner;
      ctx.lineWidth = Math.max(2, lineW * 0.5);
      ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);

      // Stepped corner diamonds
      for (const [cx, cy] of [
        [pad, pad],
        [w - pad, pad],
        [pad, h - pad],
        [w - pad, h - pad],
      ]) {
        ctx.fillStyle = strokeMain;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16);
        ctx.lineTo(cx + 16, cy);
        ctx.lineTo(cx, cy + 16);
        ctx.lineTo(cx - 16, cy);
        ctx.closePath();
        ctx.fill();
      }

      // Top & bottom dividers
      for (const cy of [pad + 86, h - pad - 86]) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 140, cy);
        ctx.lineTo(w * 0.5 - 24, cy);
        ctx.moveTo(w * 0.5 + 24, cy);
        ctx.lineTo(w * 0.5 + 140, cy);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(w * 0.5, cy - 12);
        ctx.lineTo(w * 0.5 + 12, cy);
        ctx.lineTo(w * 0.5, cy + 12);
        ctx.lineTo(w * 0.5 - 12, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  };

  drawFrame(actx, eng.shadow, eng.shadow, 7);
  drawFrame(actx, eng.primary, eng.highlight, 5);
  drawFrame(bctx, '#181818', '#222222', 8);

  // 3. Engraved Typography
  const titleText = (state.plaqueTitle || 'PENGHARGAAN').toUpperCase();
  const nameText = state.plaqueName || 'Bintang Antik Sejahtera';
  const subText = state.plaqueSub || 'Campurdarat, Tulungagung';

  const renderTypography = (ctx, color, offsetY = 0) => {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;

    if (isStrip) {
      drawFittedText(ctx, titleText, w * 0.5, h * 0.3 + offsetY, w - 160, 46, '"Hanken Grotesk", sans-serif', '600');
      drawFittedText(ctx, nameText, w * 0.5, h * 0.64 + offsetY, w - 140, 120, '"Marcellus", Georgia, serif', '500');
    } else if (isNisan) {
      // Left page: ceremonial header inside medallion
      const lx = w * 0.255;
      drawWrappedText(ctx, titleText, lx, h * 0.48 + offsetY, 190, 34, 24, '"Hanken Grotesk", sans-serif', '600');
      drawFittedText(ctx, 'DOA & KENANGAN', lx, h * 0.80 + offsetY, 360, 22, '"Hanken Grotesk", sans-serif', '500');

      // Right page: Name & dates
      const rx = w * 0.745;
      drawFittedText(ctx, 'MENGENANG', rx, h * 0.24 + offsetY, 420, 26, '"Hanken Grotesk", sans-serif', '600');
      drawWrappedText(ctx, nameText, rx, h * 0.48 + offsetY, 440, 60, 48, '"Marcellus", Georgia, serif', '500');
      drawWrappedText(ctx, subText, rx, h * 0.73 + offsetY, 440, 38, 28, '"Hanken Grotesk", sans-serif', '500');
    } else {
      drawFittedText(ctx, titleText, w * 0.5, h * 0.29 + offsetY, w - 240, 44, '"Hanken Grotesk", sans-serif', '600');
      drawWrappedText(ctx, nameText, w * 0.5, h * 0.50 + offsetY, w - 230, 80, 68, '"Marcellus", Georgia, serif', '500');
      drawWrappedText(ctx, subText, w * 0.5, h * 0.71 + offsetY, w - 250, 46, 36, '"Hanken Grotesk", sans-serif', '500');
    }
    ctx.restore();
  };

  renderTypography(actx, eng.shadow, 3);
  renderTypography(actx, eng.primary, 0);
  renderTypography(bctx, '#121212', 0);

  albedoTex.anisotropy = Math.min(8, maxAnisotropy);
  bumpTex.anisotropy = Math.min(8, maxAnisotropy);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;

  const finishCfg = FINISHES[state.finish] || FINISHES.polished;
  return new THREE.MeshPhysicalMaterial({
    map: albedoTex,
    bumpMap: bumpTex,
    bumpScale: 0.018,
    roughness: finishCfg.roughness,
    metalness: state.engraveColor === 'gold' ? 0.25 : 0.04,
    clearcoat: finishCfg.clearcoat * 0.85,
    clearcoatRoughness: finishCfg.clearcoatRoughness,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    wireframe: Boolean(state.wireframe),
  });
}
