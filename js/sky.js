/**
 * Procedural atmospheric sky dome: multi-stop sky gradient, harmonized studio floor,
 * volumetric-style layered fBm clouds, sun, waxing gibbous moon, and twinkling stars.
 *
 * The dome remains locked in world space at a fixed showroom horizon angle so tilting or
 * orbiting the camera vertically moves the entire sky and clouds 1:1 with zero swimming.
 */

import * as THREE from 'three';

const DOME_RADIUS = 30;
const DEG = Math.PI / 180;
const HORIZON_ANGLE = -18.8 * DEG;

const SKY_PRESETS = {
  gallery: {
    zenith: '#1F64BE',
    midSky: '#4E9AE9',
    horizon: '#AED5F8',
    floor: '#EFECE5',
    sun: {
      opacity: 1,
      azimuth: 243,
      aboveDeg: 11.4,
      size: 3.4,
      core: '#FFFDF4',
      glow: '#FFE092',
      glowStrength: 0.85,
    },
    moon: { opacity: 0 },
    stars: 0,
    clouds: {
      lit: '#FFFFFF',
      shadow: '#9BB9DF',
      rim: '#FFF8E6',
      coverage: 0.50,
      opacity: 0.94,
      cirrus: 0.20,
    },
  },
  'quarry-warm': {
    zenith: '#254278',
    midSky: '#986475',
    horizon: '#F4A66A',
    floor: '#E5D8C6',
    sun: {
      opacity: 1,
      azimuth: 214,
      aboveDeg: 11.2,
      size: 4.2,
      core: '#FFF0C2',
      glow: '#FF8438',
      glowStrength: 1.10,
    },
    moon: { opacity: 0 },
    stars: 0,
    clouds: {
      lit: '#FFE8CA',
      shadow: '#78506A',
      rim: '#FFB166',
      coverage: 0.49,
      opacity: 0.95,
      cirrus: 0.24,
    },
  },
  nocturne: {
    zenith: '#070E20',
    midSky: '#0E1C38',
    horizon: '#1B2D4F',
    floor: '#121826',
    sun: { opacity: 0 },
    moon: { opacity: 1, azimuth: 214, aboveDeg: 11.8, size: 2.35 },
    stars: 1,
    clouds: {
      lit: '#516A99',
      shadow: '#131E36',
      rim: '#A4C0EB',
      coverage: 0.58,
      opacity: 0.45,
      cirrus: 0.16,
    },
  },
};

/** Deterministic PRNG for star layout consistency across loads. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function skyDirectionRad(azRad, elRad, target = new THREE.Vector3()) {
  const cosEl = Math.cos(elRad);
  return target.set(Math.sin(azRad) * cosEl, Math.sin(elRad), Math.cos(azRad) * cosEl);
}

/**
 * Sky layers draw in the opaque pass at negative renderOrders ahead of booth geometry.
 * CustomBlending keeps soft alpha transitions intact when transparent is false.
 */
function backdropMaterial(params) {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    ...params,
  });
}

function makeDome(uniforms) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uFloor: uniforms.uFloor,
      uZenith: uniforms.uZenith,
      uMidSky: uniforms.uMidSky,
      uHorizon: uniforms.uHorizon,
      uHorizonAngle: uniforms.uHorizonAngle,
      uLightDir: uniforms.uLightDir,
      uGlowColor: uniforms.uGlowColor,
      uGlowStrength: uniforms.uDomeGlow,
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFloor;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform float uHorizonAngle;
      uniform vec3 uLightDir;
      uniform vec3 uGlowColor;
      uniform float uGlowStrength;
      varying vec3 vDir;

      void main() {
        vec3 dir = normalize(vDir);
        float rawElev = asin(clamp(dir.y, -1.0, 1.0));
        float above = rawElev - uHorizonAngle;

        float skyBand = clamp(above / 0.34, 0.0, 1.0);
        vec3 skyCol = mix(uHorizon, uMidSky, smoothstep(0.0, 0.42, skyBand));
        skyCol = mix(skyCol, uZenith, smoothstep(0.32, 1.0, skyBand));

        float sunDot = max(dot(dir, normalize(uLightDir)), 0.0);
        float scatter = (pow(sunDot, 4.0) * 0.28 + pow(sunDot, 18.0) * 0.22) * uGlowStrength;
        skyCol += uGlowColor * scatter * smoothstep(-0.02, 0.16, above);

        // Soft mist seam between horizon sky and showroom ground surround
        vec3 horizonFloor = mix(uFloor, uHorizon, 0.14 * exp(-abs(above) * 28.0));
        float skyMask = smoothstep(-0.014, 0.018, above);
        gl_FragColor = vec4(mix(horizonFloor, skyCol, skyMask), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(DOME_RADIUS, 48, 24), material);
  dome.renderOrder = -100;
  dome.frustumCulled = false;
  return dome;
}

const BILLBOARD_VERTEX = /* glsl */ `
  uniform float uSize;
  uniform float uWorldElev;
  varying vec2 vUv;
  varying float vRawElev;
  void main() {
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uSize;
    vUv = position.xy;
    vRawElev = uWorldElev + position.y * uSize / ${(DOME_RADIUS * 0.9).toFixed(1)};
    gl_Position = projectionMatrix * mv;
  }
`;

function makeSun(uniforms) {
  const material = backdropMaterial({
    uniforms: {
      uSize: { value: 1 },
      uWorldElev: { value: 0 },
      uOpacity: { value: 0 },
      uCore: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uGlowStrength: { value: 0.5 },
      uHorizonAngle: uniforms.uHorizonAngle,
    },
    vertexShader: BILLBOARD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uCore;
      uniform vec3 uGlow;
      uniform float uGlowStrength;
      uniform float uHorizonAngle;
      varying vec2 vUv;
      varying float vRawElev;
      void main() {
        float r = length(vUv);
        float aa = fwidth(r) + 0.002;
        float disc = 1.0 - smoothstep(0.22 - aa, 0.22 + aa, r);
        float corona = exp(-r * 5.2) * 0.55;
        float halo = pow(max(0.0, 1.0 - r), 2.1) * 0.52 * uGlowStrength;
        float horiz = smoothstep(-0.006, 0.024, vRawElev - uHorizonAngle);
        float alpha = clamp(max(disc, corona + halo), 0.0, 1.0) * uOpacity * horiz;
        vec3 col = mix(uGlow, uCore, clamp(disc + exp(-r * 8.0) * 0.45, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  sun.renderOrder = -98;
  sun.frustumCulled = false;
  return sun;
}

function makeMoon(uniforms) {
  const material = backdropMaterial({
    uniforms: {
      uSize: { value: 1 },
      uWorldElev: { value: 0 },
      uOpacity: { value: 0 },
      uHorizonAngle: uniforms.uHorizonAngle,
    },
    vertexShader: BILLBOARD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uHorizonAngle;
      varying vec2 vUv;
      varying float vRawElev;

      float crater(vec2 q, vec2 c, float radius) {
        return 1.0 - smoothstep(radius * 0.55, radius, length(q - c));
      }

      void main() {
        const float DISC = 0.36;
        float r = length(vUv);
        float aa = fwidth(r) + 0.002;
        float inside = 1.0 - smoothstep(DISC - aa, DISC + aa, r);

        vec2 q = vUv / DISC;
        vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
        float lit = smoothstep(-0.12, 0.14, dot(n, normalize(vec3(0.62, 0.18, 0.42))));

        float maria = crater(q, vec2(-0.22, 0.28), 0.34) * 0.55
                    + crater(q, vec2(0.18, -0.12), 0.26) * 0.6
                    + crater(q, vec2(0.42, 0.36), 0.16) * 0.7
                    + crater(q, vec2(-0.05, -0.52), 0.14) * 0.7
                    + crater(q, vec2(0.55, -0.32), 0.1) * 0.8;
        vec3 surface = mix(vec3(0.97, 0.95, 0.89), vec3(0.79, 0.77, 0.72), clamp(maria, 0.0, 1.0));
        vec3 earthshine = vec3(0.13, 0.19, 0.34);
        vec3 moonColor = mix(earthshine, surface, lit);

        float halo = pow(max(0.0, 1.0 - r), 2.2) * 0.44;
        vec3 color = mix(vec3(0.74, 0.84, 1.0), moonColor, inside);
        float horiz = smoothstep(-0.006, 0.024, vRawElev - uHorizonAngle);
        float alpha = max(inside, halo) * uOpacity * horiz;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  moon.renderOrder = -98;
  moon.frustumCulled = false;
  return moon;
}

function makeStars(uniforms) {
  const COUNT = 560;
  const rand = mulberry32(7331);
  const positions = new Float32Array(COUNT * 3);
  const azimuths = new Float32Array(COUNT);
  const aboves = new Float32Array(COUNT);
  const sizes = new Float32Array(COUNT);
  const phases = new Float32Array(COUNT);
  const speeds = new Float32Array(COUNT);
  const tints = new Float32Array(COUNT * 3);
  const warm = new THREE.Color('#FFE8C4');
  const cool = new THREE.Color('#CFE0FF');
  const tint = new THREE.Color();

  for (let i = 0; i < COUNT; i += 1) {
    azimuths[i] = rand() * Math.PI * 2;
    // Concentrate evenly across the visible 2 deg..42 deg sky band above the horizon.
    aboves[i] = 0.03 + Math.pow(rand(), 0.76) * 0.70;
    const bright = rand() < 0.065;
    sizes[i] = bright ? 11 + rand() * 5 : 2.2 + rand() * 2.1;
    phases[i] = rand() * Math.PI * 2;
    speeds[i] = 0.8 + rand() * 2.2;
    tint.copy(warm).lerp(cool, rand());
    tints.set([tint.r, tint.g, tint.b], i * 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aAzimuth', new THREE.BufferAttribute(azimuths, 1));
  geometry.setAttribute('aAbove', new THREE.BufferAttribute(aboves, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geometry.setAttribute('aTint', new THREE.BufferAttribute(tints, 3));

  const material = backdropMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uPixelRatio: { value: 1 },
      uOpacity: { value: 0 },
      uHorizonAngle: uniforms.uHorizonAngle,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uHorizonAngle;
      attribute float aAzimuth;
      attribute float aAbove;
      attribute float aSize;
      attribute float aPhase;
      attribute float aSpeed;
      attribute vec3 aTint;
      varying vec3 vTint;
      varying float vTwinkle;
      varying float vSparkle;
      varying float vAbove;
      void main() {
        vTint = aTint;
        vTwinkle = 0.7 + 0.3 * sin(uTime * aSpeed + aPhase);
        vSparkle = step(6.0, aSize);
        vAbove = aAbove;
        float el = clamp(uHorizonAngle + aAbove, -1.45, 1.54);
        vec3 pos = vec3(sin(aAzimuth) * cos(el), sin(el), cos(aAzimuth) * cos(el)) * ${(DOME_RADIUS * 0.96).toFixed(2)};
        gl_PointSize = aSize * uPixelRatio;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vTint;
      varying float vTwinkle;
      varying float vSparkle;
      varying float vAbove;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float core = exp(-dot(p, p) * mix(3.2, 14.0, vSparkle));
        vec2 a = abs(p);
        float arms = (exp(-a.x * 16.0) * exp(-a.y * 3.2) + exp(-a.y * 16.0) * exp(-a.x * 3.2)) * vSparkle;
        float horizonFade = smoothstep(0.025, 0.11, vAbove);
        float alpha = clamp(core * 1.25 + arms * 0.9, 0.0, 1.0) * vTwinkle * uOpacity * horizonFade;
        gl_FragColor = vec4(vTint, alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  const stars = new THREE.Points(geometry, material);
  stars.renderOrder = -99;
  stars.frustumCulled = false;
  return stars;
}

/**
 * Full-dome procedural fBm cloud canopy drawn above uHorizonAngle with perspective projection,
 * domain warping, directional self-shadowing, and forward-scattered silver lining.
 */
function makeCloudDome(uniforms) {
  const material = backdropMaterial({
    side: THREE.BackSide,
    uniforms: {
      uDrift: uniforms.uDrift,
      uHorizonAngle: uniforms.uHorizonAngle,
      uHorizon: uniforms.uHorizon,
      uLightDir: uniforms.uLightDir,
      uLit: { value: new THREE.Color('#FFFFFF') },
      uShadow: { value: new THREE.Color('#B2C9E4') },
      uRim: { value: new THREE.Color('#FFF7E2') },
      uCoverage: { value: 0.47 },
      uOpacity: { value: 0.92 },
      uCirrus: { value: 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uDrift;
      uniform float uHorizonAngle;
      uniform vec3 uHorizon;
      uniform vec3 uLightDir;
      uniform vec3 uLit;
      uniform vec3 uShadow;
      uniform vec3 uRim;
      uniform float uCoverage;
      uniform float uOpacity;
      uniform float uCirrus;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm5(vec2 p) {
        float s = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          s += a * vnoise(p);
          p = rot * p * 2.03 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return s;
      }

      float fbm3(vec2 p) {
        float s = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          s += a * vnoise(p);
          p = p * 2.12 + vec2(5.1, 9.4);
          a *= 0.48;
        }
        return s;
      }

      float cumulusDensity(vec2 p) {
        vec2 q = vec2(fbm3(p * 0.65 + vec2(1.4, 3.1)), fbm3(p * 0.65 + vec2(7.8, 2.3)));
        float base = fbm5(p + 0.72 * (q - 0.5));
        // Rounded cumulus billows blended with smooth fBm keep puffs volumetric rather than flat smears
        float billow = 1.0 - abs(vnoise(p * 1.45 + q * 0.6) * 2.0 - 1.0);
        return mix(base, billow * 0.55 + base * 0.45, 0.36);
      }

      void main() {
        vec3 dir = normalize(vDir);
        float rawElev = asin(clamp(dir.y, -1.0, 1.0));
        float above = rawElev - uHorizonAngle;
        if (above <= 0.015) {
          gl_FragColor = vec4(0.0);
          return;
        }

        // Singularity-free spherical projection avoids both zenith pinch and horizon rubber-stretching
        float skySin = sin(clamp(above, 0.0, 1.5707963));
        vec2 cloudBase = dir.xz / (skySin * 0.95 + 0.34);
        vec2 wind = vec2(uDrift, uDrift * 0.30);
        vec2 uvCumulus = cloudBase * 1.45 + wind;
        vec2 uvCirrus = cloudBase * vec2(2.2, 0.85) + wind * 0.65;

        float rawD = cumulusDensity(uvCumulus);
        float fillCumulus = smoothstep(uCoverage, uCoverage + 0.14, rawD);

        float rawC = fbm3(uvCirrus + 0.35 * rawD);
        float fillCirrus = smoothstep(0.57, 0.80, rawC) * uCirrus * smoothstep(0.07, 0.25, above);

        vec3 sunDir = normalize(uLightDir);
        vec2 sunStep = sunDir.xz * 0.14;
        float litSample = cumulusDensity(uvCumulus + sunStep);
        float sunSlope = clamp((rawD - litSample) * 3.8 + 0.62, 0.0, 1.0);
        float heightShade = smoothstep(uCoverage - 0.02, uCoverage + 0.22, rawD);
        float topLight = clamp(heightShade * 0.62 + sunSlope * 0.52, 0.0, 1.0);

        float forwardScatter = pow(max(dot(dir, sunDir), 0.0), 6.0);
        float rimMask = smoothstep(uCoverage + 0.01, uCoverage + 0.08, rawD) * (1.0 - smoothstep(uCoverage + 0.10, uCoverage + 0.22, rawD));

        vec3 col = mix(uShadow, uLit, topLight);
        col = mix(col, uRim, clamp((rimMask * 0.38 + forwardScatter * 0.68) * (0.45 + 0.55 * sunSlope), 0.0, 1.0));

        float mist = smoothstep(0.11, 0.018, above);
        col = mix(col, mix(uHorizon, uLit, 0.45), mist * 0.55);

        float horizFade = smoothstep(0.018, 0.095, above);
        float alpha = clamp(fillCumulus + fillCirrus * (1.0 - fillCumulus * 0.75), 0.0, 1.0) * uOpacity * horizFade;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  const clouds = new THREE.Mesh(new THREE.SphereGeometry(DOME_RADIUS * 0.97, 48, 24), material);
  clouds.renderOrder = -97;
  clouds.frustumCulled = false;
  return clouds;
}

export class ShowroomSky {
  constructor(floorColor) {
    this.defaultFloor = new THREE.Color(floorColor);
    this.shared = {
      uFloor: { value: new THREE.Color(floorColor) },
      uZenith: { value: new THREE.Color(SKY_PRESETS.gallery.zenith) },
      uMidSky: { value: new THREE.Color(SKY_PRESETS.gallery.midSky) },
      uHorizon: { value: new THREE.Color(SKY_PRESETS.gallery.horizon) },
      uHorizonAngle: { value: HORIZON_ANGLE },
      uLightDir: { value: new THREE.Vector3(-0.85, -0.05, -0.5).normalize() },
      uGlowColor: { value: new THREE.Color(SKY_PRESETS.gallery.sun.glow) },
      uDomeGlow: { value: 0.7 },
      uTime: { value: 0 },
      uDrift: { value: 0 },
    };

    this.group = new THREE.Group();
    this.group.name = 'procedural_sky';
    this.dome = makeDome(this.shared);
    this.stars = makeStars(this.shared);
    this.sun = makeSun(this.shared);
    this.moon = makeMoon(this.shared);
    this.clouds = makeCloudDome(this.shared);
    this.group.add(this.dome, this.stars, this.sun, this.moon, this.clouds);

    this.reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.target = null;
    this.horizonAngle = HORIZON_ANGLE;
    this.sunPose = { azimuth: 243, aboveDeg: 11.4, size: 3.4 };
    this.moonPose = { azimuth: 214, aboveDeg: 11.8, size: 2.35 };
    this.setPreset('gallery', true);
  }

  setPreset(lightingId, immediate = false) {
    const preset = SKY_PRESETS[lightingId] || SKY_PRESETS.gallery;
    const isNight = lightingId === 'nocturne';
    this.target = {
      floor: new THREE.Color(preset.floor || this.defaultFloor),
      zenith: new THREE.Color(preset.zenith),
      midSky: new THREE.Color(preset.midSky),
      horizon: new THREE.Color(preset.horizon),
      sunOpacity: preset.sun.opacity,
      sunCore: preset.sun.core ? new THREE.Color(preset.sun.core) : null,
      sunGlow: preset.sun.glow ? new THREE.Color(preset.sun.glow) : null,
      sunGlowStrength: preset.sun.glowStrength ?? 0.5,
      sunPose: preset.sun.opacity ? { ...preset.sun } : null,
      moonOpacity: preset.moon.opacity,
      moonPose: preset.moon.opacity ? { ...preset.moon } : null,
      domeGlowColor: new THREE.Color(isNight ? '#4F72B8' : preset.sun.glow || '#FFE29C'),
      domeGlowStrength: isNight ? 0.45 : preset.sun.glowStrength ?? 0.85,
      stars: preset.stars,
      cloudLit: new THREE.Color(preset.clouds.lit),
      cloudShadow: new THREE.Color(preset.clouds.shadow),
      cloudRim: new THREE.Color(preset.clouds.rim),
      cloudCoverage: preset.clouds.coverage,
      cloudOpacity: preset.clouds.opacity,
      cloudCirrus: preset.clouds.cirrus,
    };
    if (immediate || this.reduceMotion) this._approach(1);
  }

  _approach(k) {
    const t = this.target;
    const sunU = this.sun.material.uniforms;
    const moonU = this.moon.material.uniforms;
    const cloudU = this.clouds.material.uniforms;

    this.shared.uFloor.value.lerp(t.floor, k);
    this.shared.uZenith.value.lerp(t.zenith, k);
    this.shared.uMidSky.value.lerp(t.midSky, k);
    this.shared.uHorizon.value.lerp(t.horizon, k);
    this.shared.uGlowColor.value.lerp(t.domeGlowColor, k);
    this.shared.uDomeGlow.value += (t.domeGlowStrength - this.shared.uDomeGlow.value) * k;

    sunU.uOpacity.value += (t.sunOpacity - sunU.uOpacity.value) * k;
    if (t.sunCore) sunU.uCore.value.lerp(t.sunCore, k);
    if (t.sunGlow) sunU.uGlow.value.lerp(t.sunGlow, k);
    sunU.uGlowStrength.value += (t.sunGlowStrength - sunU.uGlowStrength.value) * k;
    moonU.uOpacity.value += (t.moonOpacity - moonU.uOpacity.value) * k;
    this.stars.material.uniforms.uOpacity.value += (t.stars - this.stars.material.uniforms.uOpacity.value) * k;

    cloudU.uLit.value.lerp(t.cloudLit, k);
    cloudU.uShadow.value.lerp(t.cloudShadow, k);
    cloudU.uRim.value.lerp(t.cloudRim, k);
    cloudU.uCoverage.value += (t.cloudCoverage - cloudU.uCoverage.value) * k;
    cloudU.uOpacity.value += (t.cloudOpacity - cloudU.uOpacity.value) * k;
    cloudU.uCirrus.value += (t.cloudCirrus - cloudU.uCirrus.value) * k;

    for (const [pose, goal] of [[this.sunPose, t.sunPose], [this.moonPose, t.moonPose]]) {
      if (!goal) continue;
      pose.azimuth += (goal.azimuth - pose.azimuth) * k;
      pose.aboveDeg += (goal.aboveDeg - pose.aboveDeg) * k;
      pose.size += (goal.size - pose.size) * k;
    }
  }

  _placeBillboard(mesh, pose) {
    const worldElevRad = THREE.MathUtils.clamp(this.horizonAngle + pose.aboveDeg * DEG, -1.4, 1.5);
    skyDirectionRad(pose.azimuth * DEG, worldElevRad, mesh.position).multiplyScalar(DOME_RADIUS * 0.9);
    mesh.material.uniforms.uSize.value = pose.size;
    mesh.material.uniforms.uWorldElev.value = worldElevRad;
    return worldElevRad;
  }

  update(camera, renderer, dt) {
    if (!this.reduceMotion) {
      this.shared.uTime.value += dt;
      this.shared.uDrift.value += dt * 0.012;
      this._approach(1 - Math.exp(-dt * 4.5));
    }

    this.group.position.copy(camera.position);
    this.horizonAngle = HORIZON_ANGLE;
    this.shared.uHorizonAngle.value = HORIZON_ANGLE;

    this._placeBillboard(this.sun, this.sunPose);
    this._placeBillboard(this.moon, this.moonPose);

    const useMoonLight = this.moon.material.uniforms.uOpacity.value > this.sun.material.uniforms.uOpacity.value;
    const activeBody = useMoonLight ? this.moon : this.sun;
    this.shared.uLightDir.value.copy(activeBody.position).normalize();

    this.sun.visible = this.sun.material.uniforms.uOpacity.value > 0.003;
    this.moon.visible = this.moon.material.uniforms.uOpacity.value > 0.003;
    this.stars.visible = this.stars.material.uniforms.uOpacity.value > 0.003;
    this.stars.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  }

  get skyColor() {
    return this.shared.uHorizon.value;
  }
}
