/**
 * Bintang Antik Sejahtera 3D Showroom — Multi-Booth IKEA-Style WebGL Engine
 * Features:
 * - 5 Themed Showroom Booths with live product placement
 * - Raycasting hover highlight ring + floating tooltip + click-to-focus fly-to camera
 * - Per-product persistent PBR / GLSL / Backlit Onyx / Real-Time Engraving state
 * - Per-booth marble floor picker and a kijing frame that follows the B-05 sample panel
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BOOTHS,
  PRODUCTS,
  STONES,
  LIGHTING_PRESETS,
  createDefaultProductState,
  resolveStoneId,
} from './data.js?v=20261207-21';
import {
  createStoneMaterial,
  createSecondaryStoneMaterial,
  createAccentMaterial,
  createEmissiveCoreMaterial,
  createPlaqueFaceMaterial,
  createShowroomMarbleFloorMaterial,
  updateGlslMarbleUniforms,
  kelvinToColor,
} from './materials.js?v=20261207-21';
import { createProceduralProduct } from './proceduralModels.js?v=20261207-21';
import { buildShowroomBooth } from './boothBuilder.js?v=20261207-21';
import { ShowroomSky } from './sky.js?v=20261207-21';

// Raise whenever the GLBs in assets/models are rebuilt; the query string makes browsers refetch them.
const MODEL_REV = '20261207-21';
const SPACE_FLOOR_COLOR = '#EFECE5';
const OUTLINE_COLOR_REST = new THREE.Color('#2DBEFF');
const OUTLINE_COLOR_SELECTED = new THREE.Color('#38BDF8');
const OUTLINE_COLOR_HOVER = new THREE.Color('#7CE0FF');

/**
 * Averages coincident vertex normals so extruded BackSide silhouettes stay sealed across hard corners.
 */
/** Largest catalogue dimension in metres. */
function productRealSize(prod) {
  const d = prod.dimensions;
  if (d) return Math.max(d.w, d.d, d.h) / 100;
  return prod.framingSize || 0.5;
}

/** Finish multipliers for baked GLB materials, whose roughness comes from the ORM map. */
const FINISH_BAKED = {
  polished: { roughness: 1.0, clearcoat: 1.0, useRoughnessMap: true },
  honed: { roughness: 0.58, clearcoat: 0.0, useRoughnessMap: false },
};

function computeSmoothOutlineGeometry(srcGeometry) {
  if (!srcGeometry || !srcGeometry.attributes?.position) return null;
  const geo = srcGeometry.clone();
  if (!geo.attributes.normal) geo.computeVertexNormals();

  geo.computeBoundingBox();
  const size = new THREE.Vector3();
  geo.boundingBox.getSize(size);
  const prec = 5000 / Math.max(size.length(), 1e-4);

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const accum = new Map();

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * prec)}_${Math.round(pos.getY(i) * prec)}_${Math.round(pos.getZ(i) * prec)}`;
    let acc = accum.get(key);
    if (!acc) {
      acc = [0, 0, 0];
      accum.set(key, acc);
    }
    acc[0] += norm.getX(i);
    acc[1] += norm.getY(i);
    acc[2] += norm.getZ(i);
  }

  const smoothNormals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * prec)}_${Math.round(pos.getY(i) * prec)}_${Math.round(pos.getZ(i) * prec)}`;
    const acc = accum.get(key);
    const len = Math.hypot(acc[0], acc[1], acc[2]);
    const idx = i * 3;
    if (len > 1e-5) {
      smoothNormals[idx] = acc[0] / len;
      smoothNormals[idx + 1] = acc[1] / len;
      smoothNormals[idx + 2] = acc[2] / len;
    } else {
      smoothNormals[idx] = norm.getX(i);
      smoothNormals[idx + 1] = norm.getY(i);
      smoothNormals[idx + 2] = norm.getZ(i);
    }
  }

  geo.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smoothNormals, 3));
  return geo;
}

function createOutlineMaterial(outlineWidth) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uWidth: { value: outlineWidth },
      uColor: { value: OUTLINE_COLOR_REST.clone() },
      uOpacity: { value: 0.78 },
    },
    vertexShader: `
      attribute vec3 aSmoothNormal;
      uniform float uWidth;
      void main() {
        vec3 n = length(aSmoothNormal) > 0.0001 ? normalize(aSmoothNormal) : normalize(normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(0.3, -mvPos.z);
        // Extrude in view space so silhouette thickness stays uniform across GLB/procedural scales
        vec3 viewNormal = normalize(normalMatrix * n);
        mvPos.xyz += viewNormal * (uWidth * clamp(dist * 0.40, 0.55, 2.0));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
}

export class BintangAntikShowroomEngine {
  constructor({
    stageEl,
    onLoadStart,
    onLoadComplete,
    onLoadError,
    onHoverChange,
    onSelectChange,
    onStatsUpdate,
  }) {
    this.stageEl = stageEl;
    this.onLoadStart = onLoadStart || (() => {});
    this.onLoadComplete = onLoadComplete || (() => {});
    this.onLoadError = onLoadError || (() => {});
    this.onHoverChange = onHoverChange || (() => {});
    this.onSelectChange = onSelectChange || (() => {});
    this.onStatsUpdate = onStatsUpdate || (() => {});

    this.glCache = new Map();
    this.productStates = new Map();
    this.activeBoothId = null;
    this.activeBoothObj = null;
    this.activeItems = new Map(); // productId -> itemEntry
    this.interactiveMeshes = [];
    this.hoveredProductId = null;
    this.selectedProductId = null;
    this.highlightEnabled = true;
    this.lightingId = 'gallery';
    this.loadToken = 0;
    this.floorChoices = new Map(); // boothId -> floor stone id ('bawaan' keeps the booth's own tiles)
    this.floorMaterialCache = new Map(); // stone id -> shared tile material, kept for the session

    this.camTransition = {
      active: false,
      targetPos: new THREE.Vector3(),
      targetLook: new THREE.Vector3(),
    };

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-99, -99);
    this.pointerDownXY = { x: 0, y: 0 };

    this.clock = new THREE.Clock();
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.statsTimer = 0;
    this.disposed = false;

    this._initEngine();
  }

  _createResilientRenderer() {
    const attempts = [
      {
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      },
      {
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'low-power',
        failIfMajorPerformanceCaveat: false,
      },
      {
        antialias: false,
        alpha: false,
        preserveDrawingBuffer: false,
        failIfMajorPerformanceCaveat: false,
      },
    ];

    let lastErr = null;
    for (const opts of attempts) {
      try {
        return new THREE.WebGLRenderer(opts);
      } catch (err) {
        lastErr = err;
      }
    }

    // Diagnose exact cause for user-friendly troubleshooting
    const probe = document.createElement('canvas');
    const hasWebGL2 = Boolean(probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false }));
    const hasWebGL1 = Boolean(
      probe.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
        probe.getContext('experimental-webgl', { failIfMajorPerformanceCaveat: false })
    );

    if (!hasWebGL2 && hasWebGL1) {
      throw new Error(
        'Browser hanya mendukung WebGL 1 (WebGL 2 tidak aktif). Aktifkan "Use graphics acceleration / Akselerasi perangkat keras" di pengaturan browser, lalu restart browser.'
      );
    }
    if (!hasWebGL2 && !hasWebGL1) {
      throw new Error(
        'WebGL sedang nonaktif atau diblokir oleh browser/GPU. Buka chrome://settings/system (atau edge://settings/system), aktifkan "Use graphics acceleration", lalu restart browser. Jika membuka lewat preview editor, buka langsung http://127.0.0.1:8765 di Chrome/Edge.'
      );
    }
    throw lastErr || new Error('Gagal membuat konteks WebGL2.');
  }

  _initEngine() {
    if (!this.stageEl) {
      this.onLoadError('Elemen kanvas 3D (#webgl-stage) tidak ditemukan.');
      return;
    }

    try {
      const width = Math.max(300, this.stageEl.clientWidth || 900);
      const height = Math.max(300, this.stageEl.clientHeight || 620);

      this.renderer = this._createResilientRenderer();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.86;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // The booth is static, so the shadow pass (a second draw of every caster)
      // runs only on frames flagged by _invalidateShadows().
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;

      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.onLoadError(
          'Konteks WebGL terputus oleh GPU. Tutup tab 3D lain yang berat lalu muat ulang halaman (F5).'
        );
      });

      this.stageEl.innerHTML = '';
      this.stageEl.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.sky = new ShowroomSky(SPACE_FLOOR_COLOR);
      this.scene.add(this.sky.group);

      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.52;
      roomEnv.dispose();
      pmrem.dispose();

      this.camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 50);
      this.camera.position.set(2.85, 2.25, 3.25);

      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.07;
      this.controls.maxPolarAngle = Math.PI * 0.475;
      this.controls.minPolarAngle = 0.14;
      this.controls.minDistance = 0.45;
      this.controls.maxDistance = 6.2;
      this.controls.autoRotateSpeed = 0.85;

      this.controls.addEventListener('start', () => {
        this.camTransition.active = false;
      });

      this._buildLighting();

      this.boothContainer = new THREE.Group();
      this.boothContainer.name = 'booth_container';
      this.scene.add(this.boothContainer);

      this.loader = new GLTFLoader();
      this._bindPointerEvents();

      this.resizeObserver = new ResizeObserver(() => this._handleResize());
      this.resizeObserver.observe(this.stageEl);

      this._animate();
    } catch (err) {
      this.onLoadError(`Gagal menginisialisasi WebGL: ${err?.message || err}`);
    }
  }

  _buildLighting() {
    this.hemiLight = new THREE.HemisphereLight('#FFEBD2', '#9E856A', 0.56);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFDCB2', 1.55);
    this.keyLight.position.set(2.8, 4.1, 2.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 16;
    this.keyLight.shadow.camera.left = -3.4;
    this.keyLight.shadow.camera.right = 3.4;
    this.keyLight.shadow.camera.top = 3.4;
    this.keyLight.shadow.camera.bottom = -3.4;
    this.keyLight.shadow.bias = -0.0003;
    this.keyLight.shadow.normalBias = 0.012;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#EBD3B4', 0.42);
    this.fillLight.position.set(-2.6, 2.2, 2.2);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#FFC98B', 0.58);
    this.rimLight.position.set(-1.4, 3.0, -2.8);
    this.scene.add(this.rimLight);

    // Warm overhead booth track-light accent
    this.boothSpot = new THREE.SpotLight('#FFD7A3', 0.72, 9.5, Math.PI / 3.0, 0.75, 1.2);
    this.boothSpot.position.set(0.4, 2.35, 0.35);
    this.boothSpot.target.position.set(0, 0.4, -0.3);
    this.scene.add(this.boothSpot);
    this.scene.add(this.boothSpot.target);

    // Internal backlit onyx PointLight
    this.onyxPointLight = new THREE.PointLight('#FFB35A', 0.0, 2.8, 1.8);
    this.onyxPointLight.position.set(0, 0.5, 0);
    this.scene.add(this.onyxPointLight);
  }

  _invalidateShadows() {
    if (this.renderer) this.renderer.shadowMap.needsUpdate = true;
  }

  _bindPointerEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownXY.x = e.clientX;
      this.pointerDownXY.y = e.clientY;
    });

    dom.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const hitId = this._pickProduct();
      if (hitId !== this.hoveredProductId) {
        this.hoveredProductId = hitId;
        dom.style.cursor = hitId ? 'pointer' : 'grab';
      }
      this.onHoverChange(hitId, e.clientX - rect.left, e.clientY - rect.top);
    });

    dom.addEventListener('pointerleave', () => {
      this.hoveredProductId = null;
      dom.style.cursor = 'grab';
      this.onHoverChange(null, 0, 0);
    });

    dom.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(
        e.clientX - this.pointerDownXY.x,
        e.clientY - this.pointerDownXY.y
      );
      if (dist > 6) return; // user was orbiting/dragging

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const hitId = this._pickProduct();
      if (hitId && hitId !== this.selectedProductId) {
        this.selectProduct(hitId);
      }
    });
  }

  _pickProduct() {
    if (!this.interactiveMeshes.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    if (!hits.length) return null;
    for (const h of hits) {
      const pid = h.object?.userData?.productId;
      if (pid && this.activeItems.has(pid)) {
        return pid;
      }
    }
    return null;
  }

  getProductState(productId) {
    if (!this.productStates.has(productId)) {
      this.productStates.set(productId, createDefaultProductState(productId));
    }
    return this.productStates.get(productId);
  }

  async loadBooth(boothId) {
    const boothCfg = BOOTHS[boothId];
    if (!boothCfg || !this.renderer) return;

    const myToken = ++this.loadToken;
    this.onLoadStart(`Menyiapkan ${boothCfg.code} · ${boothCfg.name}...`);

    try {
      this._clearBooth();

      this.activeBoothId = boothId;
      this.selectedProductId = null;
      this.hoveredProductId = null;

      // Build architectural IKEA showroom booth
      this.activeBoothObj = buildShowroomBooth(boothCfg);
      this.boothContainer.add(this.activeBoothObj.group);

      // Load all products in this booth concurrently
      const loadPromises = boothCfg.items.map((slot) =>
        this._spawnBoothItem(slot)
      );
      const entries = await Promise.all(loadPromises);
      if (myToken !== this.loadToken) return;

      for (const entry of entries) {
        if (!entry) continue;
        this.activeItems.set(entry.productId, entry);
        this.boothContainer.add(entry.pivot);
        this.applyItemMaterials(entry.productId);
      }

      this._applyFloorChoice();
      this._syncBoothOnyxLight();
      this._applyBoothCameraLimits(false);
      this.setOverviewCamera(true);
      this.applyLighting(this.lightingId);
      this._invalidateShadows();

      this.onSelectChange(null, null);
      this.onLoadComplete();
    } catch (err) {
      if (myToken !== this.loadToken) return;
      this.onLoadError(`Gagal memuat booth (${boothCfg.name}): ${err?.message || err}`);
    }
  }

  async _spawnBoothItem(slot) {
    const prod = PRODUCTS[slot.productId];
    if (!prod) return null;

    let rawModel;
    if (prod.source === 'glb') {
      if (this.glCache.has(prod.id)) {
        rawModel = this.glCache.get(prod.id).clone(true);
      } else {
        const gltf = await this.loader.loadAsync(`${prod.modelPath}?v=${MODEL_REV}`);
        this.glCache.set(prod.id, gltf.scene);
        rawModel = gltf.scene.clone(true);
      }
    } else {
      rawModel = createProceduralProduct(prod.id);
    }

    // Normalize bounding box so bottom is flush at y = 0 and centered at (0, 0)
    rawModel.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(rawModel);
    const rawSize = new THREE.Vector3();
    const rawCenter = new THREE.Vector3();
    rawBox.getSize(rawSize);
    rawBox.getCenter(rawCenter);

    // Products are shown at their catalogue size, so the 120 cm table and the
    // 11 cm car diffuser keep their real proportions to each other and the booth.
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
    const realSize = productRealSize(prod);
    const baseScale = realSize / maxDim;

    const normalizedRoot = new THREE.Group();
    normalizedRoot.name = `norm_${prod.id}`;
    rawModel.position.set(-rawCenter.x * baseScale, -rawBox.min.y * baseScale, -rawCenter.z * baseScale);
    rawModel.scale.setScalar(baseScale);
    normalizedRoot.add(rawModel);

    // Measure final normalized footprint for highlight ring
    normalizedRoot.updateMatrixWorld(true);
    const normBox = new THREE.Box3().setFromObject(normalizedRoot);
    const normSize = new THREE.Vector3();
    normBox.getSize(normSize);
    const ringRadius = Math.max(0.18, Math.hypot(normSize.x, normSize.z) * 0.56);

    const meshGroups = this._classifyMeshes(rawModel, prod);
    // A wall-hung piece's metal frame is its whole visible silhouette, so it keeps its outline
    const excludedOutlineMeshes = new Set([
      ...meshGroups.plaqueFace,
      ...meshGroups.emissiveCore,
      ...(prod.wallMounted ? [] : meshGroups.accentMetal),
    ]);

    const outlineGroup = new THREE.Group();
    outlineGroup.name = `outline_${prod.id}`;
    outlineGroup.position.copy(rawModel.position);
    outlineGroup.scale.copy(rawModel.scale);
    const outlineMats = [];
    const rawModelInv = new THREE.Matrix4().copy(rawModel.matrixWorld).invert();

    rawModel.traverse((obj) => {
      if (!obj.isMesh || excludedOutlineMeshes.has(obj)) return;
      const outlineGeo = computeSmoothOutlineGeometry(obj.geometry);
      if (!outlineGeo) return;
      const outlineMat = createOutlineMaterial(0.0082);
      const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
      outlineMesh.matrixAutoUpdate = false;
      outlineMesh.matrix.copy(rawModelInv).multiply(obj.matrixWorld);
      outlineMesh.castShadow = false;
      outlineMesh.receiveShadow = false;
      outlineMesh.renderOrder = 2;
      outlineGroup.add(outlineMesh);
      outlineMats.push(outlineMat);
    });
    normalizedRoot.add(outlineGroup);

    // Thin light-blue floor ring at the item's base
    const ringGeo = new THREE.RingGeometry(ringRadius * 0.945, ringRadius * 1.015, 56);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38BDF8'),
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const highlightRing = new THREE.Mesh(ringGeo, ringMat);
    highlightRing.position.y = 0.006;
    highlightRing.name = `ring_${prod.id}`;

    if (!this.contactShadowMat) {
      const cSize = 128;
      const cCanvas = document.createElement('canvas');
      cCanvas.width = cSize;
      cCanvas.height = cSize;
      const cCtx = cCanvas.getContext('2d');
      const grad = cCtx.createRadialGradient(cSize / 2, cSize / 2, 4, cSize / 2, cSize / 2, cSize / 2);
      grad.addColorStop(0.0, 'rgba(20, 15, 11, 0.56)');
      grad.addColorStop(0.55, 'rgba(20, 15, 11, 0.24)');
      grad.addColorStop(1.0, 'rgba(20, 15, 11, 0.0)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(0, 0, cSize, cSize);
      const cTex = new THREE.CanvasTexture(cCanvas);
      this.contactShadowGeo = new THREE.PlaneGeometry(2, 2);
      this.contactShadowGeo.rotateX(-Math.PI / 2);
      this.contactShadowMat = new THREE.MeshBasicMaterial({
        map: cTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
    }
    const contactShadow = new THREE.Mesh(this.contactShadowGeo, this.contactShadowMat);
    contactShadow.scale.set(Math.max(0.14, normSize.x * 0.58), 1, Math.max(0.14, normSize.z * 0.58));
    contactShadow.position.y = 0.002;
    contactShadow.name = `ao_${prod.id}`;

    const pivot = new THREE.Group();
    pivot.name = `item_pivot_${prod.id}`;
    pivot.position.set(...slot.position);
    pivot.rotation.y = slot.rotationY || 0;
    pivot.add(normalizedRoot);
    // A wall-hung piece has no floor under it, so it gets neither the floor ring nor a contact shadow.
    if (!prod.wallMounted) {
      pivot.add(highlightRing);
      pivot.add(contactShadow);
    }

    // Tag all meshes for O(1) Raycaster picking. Cached GLB clones share their
    // materials, so each instance gets its own copy of the baked material to tint.
    const bakedMaterials = [];
    rawModel.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.productId = prod.id;
        if (prod.source === 'glb' && !obj.userData.bakedMaterial) {
          obj.userData.bakedMaterial = obj.material.clone();
          bakedMaterials.push(obj.userData.bakedMaterial);
        }
        this.interactiveMeshes.push(obj);
      }
    });

    const state = this.getProductState(prod.id);
    normalizedRoot.scale.setScalar(state.scale);

    return {
      productId: prod.id,
      product: prod,
      slot,
      pivot,
      normalizedRoot,
      rawModel,
      meshGroups,
      outlineGroup,
      outlineMats,
      highlightRing,
      ringMat,
      normSize,
      realSize,
      bakedMaterials,
      ownedMaterials: [],
    };
  }

  _classifyMeshes(root, product) {
    const groups = {
      mainStone: [],
      secondaryStone: [],
      accentMetal: [],
      emissiveCore: [],
      plaqueFace: [],
    };

    const matchList = (name, parentName, targets) => {
      for (const target of targets) {
        if (
          name === target ||
          name.startsWith(`${target}_`) ||
          name.startsWith(`${target}.`) ||
          parentName === target ||
          parentName.startsWith(`${target}_`)
        ) {
          return true;
        }
      }
      return false;
    };

    root.traverse((obj) => {
      if (!obj.isMesh) return;
      const n = (obj.name || '').toLowerCase();
      const pn = (obj.parent?.name || '').toLowerCase();

      if (matchList(n, pn, product.meshes.plaqueFace)) {
        groups.plaqueFace.push(obj);
        obj.castShadow = false;
        obj.receiveShadow = true;
      } else if (matchList(n, pn, product.meshes.emissiveCore)) {
        groups.emissiveCore.push(obj);
        obj.castShadow = false;
        obj.receiveShadow = false;
      } else if (matchList(n, pn, product.meshes.accentMetal)) {
        groups.accentMetal.push(obj);
        obj.castShadow = true;
        obj.receiveShadow = true;
      } else if (matchList(n, pn, product.meshes.secondaryStone)) {
        groups.secondaryStone.push(obj);
        obj.castShadow = true;
        obj.receiveShadow = true;
      } else if (matchList(n, pn, product.meshes.mainStone)) {
        groups.mainStone.push(obj);
        obj.castShadow = true;
        obj.receiveShadow = true;
      } else {
        groups.mainStone.push(obj);
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    return groups;
  }

  _clearBooth() {
    for (const entry of this.activeItems.values()) {
      for (const mat of entry.ownedMaterials) {
        if (mat && typeof mat.dispose === 'function') mat.dispose();
      }
      if (entry.outlineMats) {
        for (const mat of entry.outlineMats) mat.dispose();
      }
      if (entry.outlineGroup) {
        entry.outlineGroup.traverse((obj) => {
          if (obj.isMesh && obj.geometry) obj.geometry.dispose();
        });
      }
      for (const mat of entry.bakedMaterials || []) mat.dispose();
      entry.ringMat.dispose();
      entry.highlightRing.geometry.dispose();
      if (entry.product.source === 'procedural') {
        entry.rawModel.traverse((obj) => {
          if (obj.isMesh && obj.geometry) obj.geometry.dispose();
        });
      }
    }
    this.activeItems.clear();
    this.interactiveMeshes = [];

    if (this.activeBoothObj) {
      this.activeBoothObj.dispose();
      this.activeBoothObj = null;
    }

    while (this.boothContainer.children.length > 0) {
      this.boothContainer.remove(this.boothContainer.children[0]);
    }
  }

  applyItemMaterials(productId) {
    const entry = this.activeItems.get(productId);
    if (!entry || !this.renderer) return;

    // Dispose old owned materials cleanly
    for (const mat of entry.ownedMaterials) {
      if (mat && typeof mat.dispose === 'function') mat.dispose();
    }
    entry.ownedMaterials = [];

    const rawState = this.getProductState(productId);
    const prod = entry.product;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const useBaked = rawState.stone === 'asli' && prod.source === 'glb';
    const state = this._materialState(productId);

    entry.normalizedRoot.scale.setScalar(state.scale);

    if (useBaked) {
      const finishCfg = FINISH_BAKED[state.finish] || FINISH_BAKED.polished;
      for (const m of [...entry.meshGroups.mainStone, ...entry.meshGroups.secondaryStone]) {
        const baked = m.userData.bakedMaterial;
        if (!baked) continue;
        baked.wireframe = Boolean(state.wireframe);
        if ('clearcoat' in baked) {
          if (baked.userData.baseClearcoat === undefined) baked.userData.baseClearcoat = baked.clearcoat;
          baked.clearcoat = baked.userData.baseClearcoat * finishCfg.clearcoat;
        }
        if (baked.userData.baseRoughnessMap === undefined) {
          baked.userData.baseRoughnessMap = baked.roughnessMap || null;
        }
        baked.roughnessMap = finishCfg.useRoughnessMap ? baked.userData.baseRoughnessMap : null;
        baked.roughness = finishCfg.roughness;
        baked.needsUpdate = true;
        m.material = baked;
      }
    } else {
      const mainMat = createStoneMaterial(
        state,
        prod.uvBaseRepeat,
        maxAniso,
        this.lightingId,
        prod.supportsBacklight
      );
      entry.ownedMaterials.push(mainMat);
      for (const m of entry.meshGroups.mainStone) m.material = mainMat;

      if (entry.meshGroups.secondaryStone.length > 0) {
        const secMat = createSecondaryStoneMaterial(state, maxAniso);
        entry.ownedMaterials.push(secMat);
        for (const m of entry.meshGroups.secondaryStone) m.material = secMat;
      }
    }

    if (entry.meshGroups.accentMetal.length > 0) {
      const accMat = createAccentMaterial(state, maxAniso);
      entry.ownedMaterials.push(accMat);
      for (const m of entry.meshGroups.accentMetal) m.material = accMat;
    }

    if (entry.meshGroups.emissiveCore.length > 0) {
      const coreMat = createEmissiveCoreMaterial(state);
      entry.ownedMaterials.push(coreMat);
      for (const m of entry.meshGroups.emissiveCore) m.material = coreMat;
    }

    if (entry.meshGroups.plaqueFace.length > 0) {
      const plaqueMat = createPlaqueFaceMaterial(state, maxAniso);
      entry.ownedMaterials.push(plaqueMat);
      for (const m of entry.meshGroups.plaqueFace) m.material = plaqueMat;
    }

    if (prod.syncGraveFrame) this._syncGraveFrame(entry, useBaked);

    this._syncBoothOnyxLight();
    this._invalidateShadows();
  }

  /**
   * Dresses the B-05 kijing frame in the stone chosen on the sample panel. With the panel on its
   * own finish the frame keeps the booth's sandstone.
   */
  _syncGraveFrame(entry, useBaked) {
    const frame = this.activeBoothObj?.graveFrameMeshes;
    if (!frame?.length) return;
    let mat = this.activeBoothObj.graveFrameMat;
    if (!useBaked) {
      const state = this._materialState(entry.productId);
      mat = createStoneMaterial(
        { ...state, scale: 1, wireframe: false, lampOn: false },
        { x: 1.6, y: 1.6 },
        this.renderer.capabilities.getMaxAnisotropy(),
        this.lightingId,
        false
      );
      entry.ownedMaterials.push(mat);
    }
    for (const m of frame) m.material = mat;
  }

  /** Floor stone for a booth, or 'bawaan' for the booth's own tiles. */
  getFloorChoice(boothId = this.activeBoothId) {
    return this.floorChoices.get(boothId) || 'bawaan';
  }

  setFloorChoice(stoneId) {
    if (!this.activeBoothId || BOOTHS[this.activeBoothId]?.openAir) return;
    this.floorChoices.set(this.activeBoothId, stoneId || 'bawaan');
    this._applyFloorChoice();
    this._invalidateShadows();
  }

  _applyFloorChoice() {
    const booth = this.activeBoothObj;
    if (!booth?.floorMesh || BOOTHS[this.activeBoothId]?.openAir) return;
    const choice = this.getFloorChoice();
    if (choice === 'bawaan') {
      booth.floorMesh.material = booth.floorMat;
      return;
    }
    let mat = this.floorMaterialCache.get(choice);
    if (!mat) {
      mat = createShowroomMarbleFloorMaterial(choice, 'polished', this.renderer.capabilities.getMaxAnisotropy());
      this.floorMaterialCache.set(choice, mat);
    }
    booth.floorMesh.material = mat;
  }

  /** Product state with 'asli' replaced by the product's native stone. */
  _materialState(productId) {
    const state = this.getProductState(productId);
    if (state.stone !== 'asli') return state;
    return { ...state, stone: resolveStoneId(productId, state.stone) };
  }

  updateGlslLive(productId) {
    const entry = this.activeItems.get(productId);
    if (!entry) return;
    const state = this.getProductState(productId);
    for (const m of entry.meshGroups.mainStone) {
      if (m.material?.userData?.marbleUniforms) {
        updateGlslMarbleUniforms(m.material, state, this.lightingId, entry.product.supportsBacklight);
      }
    }
    if (entry.meshGroups.plaqueFace.length > 0 && state.stone === 'glsl-procedural') {
      this.updatePlaqueLive(productId);
    }
  }

  updatePlaqueLive(productId) {
    const entry = this.activeItems.get(productId);
    if (!entry || !this.renderer || entry.meshGroups.plaqueFace.length === 0) return;
    const state = this._materialState(productId);
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const plaqueMat = createPlaqueFaceMaterial(state, maxAniso);
    entry.ownedMaterials.push(plaqueMat);
    for (const m of entry.meshGroups.plaqueFace) {
      m.material = plaqueMat;
    }
  }

  _syncBoothOnyxLight() {
    if (!this.onyxPointLight) return;

    // The booth has one onyx glow light. The focused item takes it only if it is a backlit product or a
    // translucent stone with its own lamp on; otherwise it stays on the booth's backlit product, so
    // choosing onyx for an unlit piece does not switch off the lamp that lights the room.
    let targetEntry = null;
    if (this.selectedProductId && this.activeItems.has(this.selectedProductId)) {
      const sel = this.activeItems.get(this.selectedProductId);
      const st = this._materialState(sel.productId);
      const stoneCfg = STONES[st.stone] || STONES['kawi-agung'];
      if (sel.product.supportsBacklight || (stoneCfg.isTranslucent && st.lampOn)) {
        targetEntry = sel;
      }
    }
    if (!targetEntry) {
      for (const item of this.activeItems.values()) {
        if (item.product.supportsBacklight) {
          targetEntry = item;
          break;
        }
      }
    }

    if (!targetEntry) {
      this.onyxPointLight.intensity = 0.0;
      return;
    }

    const st = this._materialState(targetEntry.productId);
    const lampColor = kelvinToColor(st.lampTemp);
    const worldPos = new THREE.Vector3();
    targetEntry.pivot.getWorldPosition(worldPos);
    worldPos.y += targetEntry.normSize.y * 0.52;

    this.onyxPointLight.color.copy(lampColor);
    this.onyxPointLight.position.copy(worldPos);
    this.onyxPointLight.intensity = st.lampOn ? st.lampIntensity * 1.9 : 0.0;

    for (const mesh of targetEntry.meshGroups.emissiveCore) {
      if (mesh.material) {
        mesh.material.color.copy(st.lampOn ? lampColor : new THREE.Color('#47423B'));
        mesh.material.emissive.copy(lampColor);
        mesh.material.emissiveIntensity = st.lampOn ? Math.max(0.25, st.lampIntensity * 1.9) : 0.0;
      }
    }
    for (const mesh of targetEntry.meshGroups.mainStone) {
      const stoneCfg = STONES[st.stone] || STONES['kawi-agung'];
      if (mesh.material && mesh.material.isMeshPhysicalMaterial && (targetEntry.product.supportsBacklight || stoneCfg.isTranslucent)) {
        mesh.material.emissive = lampColor.clone();
        mesh.material.emissiveIntensity = st.lampOn
          ? targetEntry.product.supportsBacklight
            ? Math.min(0.52, st.lampIntensity * 0.15)
            : Math.min(0.22, st.lampIntensity * 0.055)
          : 0.0;
      } else if (mesh.material?.userData?.marbleUniforms) {
        updateGlslMarbleUniforms(mesh.material, st, this.lightingId, targetEntry.product.supportsBacklight);
      }
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Focus Selection, Camera Presets & Booth Overview                         */
  /* ------------------------------------------------------------------------ */

  selectProduct(productId) {
    const entry = this.activeItems.get(productId);
    if (!entry) return;

    this.selectedProductId = productId;
    const state = this.getProductState(productId);

    this._applyBoothCameraLimits(true);
    this.setFocusCameraPreset('hero', false);
    this._syncBoothOnyxLight();
    this._invalidateShadows();

    this.onSelectChange(productId, state);
  }

  exitFocusMode() {
    this.selectedProductId = null;
    this._applyBoothCameraLimits(false);
    this.setOverviewCamera(false);
    this._syncBoothOnyxLight();
    this._invalidateShadows();
    this.onSelectChange(null, null);
  }

  _applyBoothCameraLimits(isFocused) {
    if (!this.controls) return;
    const boothCfg = BOOTHS[this.activeBoothId];
    if (isFocused || boothCfg?.openAir) {
      this.controls.minAzimuthAngle = -Infinity;
      this.controls.maxAzimuthAngle = Infinity;
      this.controls.minDistance = isFocused ? 0.35 : 1.5;
      this.controls.maxDistance = isFocused ? 3.6 : 6.0;
    } else {
      // Keep camera inside open front-right viewing bay of the indoor L-booth
      this.controls.minAzimuthAngle = -0.18;
      this.controls.maxAzimuthAngle = Math.PI * 0.56;
      this.controls.minDistance = 1.6;
      this.controls.maxDistance = 5.8;
    }
  }

  setOverviewCamera(immediate = false) {
    const boothCfg = BOOTHS[this.activeBoothId] || BOOTHS['furnitur-lantai'];
    const cam = boothCfg.overviewCamera;
    this._moveCameraTo(cam.position, cam.target, immediate);
  }

  setFocusCameraPreset(presetName, immediate = false) {
    if (!this.selectedProductId || !this.activeItems.has(this.selectedProductId)) {
      this.setOverviewCamera(immediate);
      return;
    }
    const entry = this.activeItems.get(this.selectedProductId);
    const basePos = entry.pivot.position;
    const baseFo = entry.product.focusOffset || { position: [0.95, 0.65, 1.05], targetY: 0.3 };
    const frameK = THREE.MathUtils.clamp(
      (entry.realSize * entry.normalizedRoot.scale.x) / (entry.product.framingSize || entry.realSize),
      0.4,
      1.6
    );
    const fo = {
      position: baseFo.position.map((v) => v * frameK),
      targetY: baseFo.targetY * frameK,
    };

    const target = [basePos.x, basePos.y + fo.targetY, basePos.z];
    let offset = fo.position;

    if (presetName === 'detail') {
      offset = [fo.position[0] * 0.56, fo.position[1] * 0.72, fo.position[2] * 0.58];
    } else if (presetName === 'top') {
      offset = [0.06, Math.max(1.15, fo.position[1] * 1.95), 0.36];
    } else if (presetName === 'side') {
      const dist = Math.hypot(fo.position[0], fo.position[2]);
      offset = [dist * 0.96, fo.position[1] * 0.78, 0.24];
    }

    // Clamp camera away from back/left booth walls on indoor dioramas
    const boothCfg = BOOTHS[this.activeBoothId];
    const camPos = boothCfg?.openAir
      ? [
          basePos.x + offset[0],
          Math.max(0.28, basePos.y + offset[1]),
          basePos.z + offset[2],
        ]
      : [
          Math.max(-1.82, basePos.x + offset[0]),
          Math.max(0.28, basePos.y + offset[1]),
          Math.max(-1.42, basePos.z + offset[2]),
        ];

    this._moveCameraTo(camPos, target, immediate);
  }

  _moveCameraTo(posArr, lookArr, immediate = false) {
    if (immediate) {
      this.camera.position.set(...posArr);
      this.controls.target.set(...lookArr);
      this.camTransition.active = false;
      this.controls.update();
      return;
    }
    this.camTransition.targetPos.set(...posArr);
    this.camTransition.targetLook.set(...lookArr);
    this.camTransition.active = true;
  }

  /* ------------------------------------------------------------------------ */
  /* Lighting, Key Azimuth & Snapshot Export                                  */
  /* ------------------------------------------------------------------------ */

  applyLighting(lightingId) {
    this.lightingId = lightingId;
    const preset = LIGHTING_PRESETS[lightingId] || LIGHTING_PRESETS.gallery;
    if (!this.renderer) return;

    this.renderer.toneMappingExposure = preset.exposure;
    this.scene.environmentIntensity = preset.envIntensity;
    this.sky.setPreset(lightingId);
    this.activeBoothObj?.applyLighting?.(lightingId);

    this.hemiLight.color.set(preset.hemiSky);
    this.hemiLight.groundColor.set(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;

    this.keyLight.color.set(preset.keyColor);
    this.keyLight.intensity = preset.keyIntensity;
    this.keyLight.position.set(...preset.keyPosition);

    this.fillLight.color.set(preset.fillColor);
    this.fillLight.intensity = preset.fillIntensity;
    this.fillLight.position.set(...preset.fillPosition);

    this.rimLight.color.set(preset.rimColor);
    this.rimLight.intensity = preset.rimIntensity;
    this.rimLight.position.set(...preset.rimPosition);
    this._invalidateShadows();

    const baseBoothSpot = lightingId === 'nocturne' ? 0.48 : lightingId === 'quarry-warm' ? 0.82 : 0.72;
    this.boothSpot.intensity = this.activeBoothId === 'dekorasi-seni' ? baseBoothSpot * 0.4 : baseBoothSpot;

    for (const [pid, entry] of this.activeItems.entries()) {
      const st = this.getProductState(pid);
      if (st.stone === 'glsl-procedural') {
        this.updateGlslLive(pid);
      }
    }
  }

  setAutoRotate(enabled) {
    if (this.controls) {
      this.controls.autoRotate = Boolean(enabled);
    }
  }

  captureSnapshot(specReadout, boothName) {
    if (!this.renderer) return;
    this.renderer.render(this.scene, this.camera);

    const srcCanvas = this.renderer.domElement;
    const footerH = 96;
    const out = document.createElement('canvas');
    out.width = srcCanvas.width;
    out.height = srcCanvas.height + footerH;
    const ctx = out.getContext('2d');

    ctx.drawImage(srcCanvas, 0, 0);

    ctx.fillStyle = '#F7F4EE';
    ctx.fillRect(0, srcCanvas.height, out.width, footerH);
    ctx.fillStyle = '#9E7438';
    ctx.fillRect(0, srcCanvas.height, out.width, 3);

    const padX = Math.max(24, Math.round(out.width * 0.03));
    ctx.fillStyle = '#1E1915';
    ctx.font = '600 22px "Space Grotesk", "Segoe UI", sans-serif';
    const title = specReadout
      ? `BINTANG ANTIK SEJAHTERA SHOWROOM · ${specReadout.productName}`
      : `BINTANG ANTIK SEJAHTERA SHOWROOM · ${boothName}`;
    ctx.fillText(title, padX, srcCanvas.height + 38);

    ctx.fillStyle = '#685D51';
    ctx.font = '400 15px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const line2 = specReadout
      ? `${specReadout.stoneOrigin}  |  ${specReadout.dimensions}  |  ${specReadout.weight}  |  ${specReadout.price}`
      : 'Showroom 3D Interaktif Kerajinan Marmer & Onyx Campurdarat, Tulungagung';
    ctx.fillText(line2, padX, srcCanvas.height + 68);

    const link = document.createElement('a');
    link.download = `bintang-antik-sejahtera-${this.selectedProductId || this.activeBoothId}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  }

  setHighlightEnabled(enabled) {
    this.highlightEnabled = Boolean(enabled);
  }

  /* ------------------------------------------------------------------------ */
  /* Animation Loop & Resize                                                  */
  /* ------------------------------------------------------------------------ */

  _handleResize() {
    if (!this.renderer || !this.stageEl) return;
    const width = Math.max(240, this.stageEl.clientWidth);
    const height = Math.max(240, this.stageEl.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (this.camTransition.active) {
      this.camera.position.lerp(this.camTransition.targetPos, 0.085);
      this.controls.target.lerp(this.camTransition.targetLook, 0.085);
      if (
        this.camera.position.distanceTo(this.camTransition.targetPos) < 0.006 &&
        this.controls.target.distanceTo(this.camTransition.targetLook) < 0.006
      ) {
        this.camera.position.copy(this.camTransition.targetPos);
        this.controls.target.copy(this.camTransition.targetLook);
        this.camTransition.active = false;
      }
    }

    // Animate product border highlights and floor rings smoothly
    const pulse = 0.72 + 0.28 * Math.sin(t * 4.2);
    for (const [pid, entry] of this.activeItems.entries()) {
      const isSelected = pid === this.selectedProductId;
      const isHovered = pid === this.hoveredProductId;
      const showHighlight = this.highlightEnabled;

      if (!showHighlight) {
        entry.ringMat.opacity = 0.0;
        entry.highlightRing.visible = false;
        if (entry.outlineGroup && entry.outlineMats) {
          entry.outlineGroup.visible = false;
          for (const oMat of entry.outlineMats) {
            oMat.uniforms.uOpacity.value = 0.0;
          }
        }
        continue;
      }

      const targetRingOpacity = isHovered ? 0.75 * pulse : isSelected ? 0.42 : 0.12;
      entry.ringMat.opacity += (targetRingOpacity - entry.ringMat.opacity) * 0.16;
      entry.highlightRing.visible = entry.ringMat.opacity > 0.015;

      if (entry.outlineGroup && entry.outlineMats) {
        entry.outlineGroup.visible = true;
        const targetOutlineOpacity = isHovered ? 0.98 : isSelected ? 0.45 : 0.78;
        const targetOutlineColor = isHovered
          ? OUTLINE_COLOR_HOVER
          : isSelected
            ? OUTLINE_COLOR_SELECTED
            : OUTLINE_COLOR_REST;
        for (const oMat of entry.outlineMats) {
          oMat.uniforms.uOpacity.value += (targetOutlineOpacity - oMat.uniforms.uOpacity.value) * 0.18;
          oMat.uniforms.uColor.value.lerp(targetOutlineColor, 0.18);
        }
      }
    }

    this.controls.update();
    this.sky.update(this.camera, this.renderer, dt);
    this.renderer.render(this.scene, this.camera);

    // Lightweight FPS & draw-call telemetry update (~2x/sec)
    this.fpsAccum += dt;
    this.fpsFrames += 1;
    this.statsTimer += dt;
    if (this.statsTimer >= 0.5) {
      const fps = Math.round(this.fpsFrames / Math.max(0.001, this.fpsAccum));
      this.onStatsUpdate({
        fps,
        triangles: this.renderer.info.render.triangles,
        calls: this.renderer.info.render.calls,
      });
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      this.statsTimer = 0;
    }
  }
}
