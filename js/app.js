/**
 * Bintang Antik Sejahtera 3D Showroom — UI Controller & State Binding
 * Front page is a full-viewport 3D showroom with floating HUD, a left scene dock,
 * collapsible right 3D controls drawer, and full architectural Dashboard for descriptions,
 * 5-room/20-product directory, material atlas, and academic FP portfolio.
 */

import { BOOTHS, PRODUCTS, computeSpecReadout, resolveStoneId } from './data.js?v=20261207-21';
import { BintangAntikShowroomEngine } from './scene.js?v=20261207-21';

let engine = null;
let activeBoothId = 'furnitur-lantai';
let selectedProductId = null;
let activeLighting = 'gallery';
let autoRotate = false;
let highlightEnabled = true;
let controlsOpen = false;
let dashboardOpen = false;
let activeDashTab = 'overview';

function setActiveGroup(attr, value) {
  document.querySelectorAll(`[${attr}]`).forEach((el) => {
    const match = el.getAttribute(attr) === value;
    el.classList.toggle('is-active', match);
    if (el.hasAttribute('aria-pressed') || el.tagName === 'BUTTON') {
      el.setAttribute('aria-pressed', match ? 'true' : 'false');
    }
  });
}

function setTxt(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setControlsOpen(open) {
  controlsOpen = Boolean(open);
  const drawer = document.getElementById('controls-drawer');
  const toggleBtn = document.getElementById('btn-toggle-controls');
  if (drawer) drawer.hidden = !controlsOpen;
  if (toggleBtn) {
    toggleBtn.classList.toggle('is-active', controlsOpen);
    toggleBtn.setAttribute('aria-expanded', controlsOpen ? 'true' : 'false');
  }
}

function switchDashboardTab(tabId) {
  activeDashTab = tabId || 'overview';
  document.querySelectorAll('[data-dash-tab]').forEach((btn) => {
    const match = btn.getAttribute('data-dash-tab') === activeDashTab;
    btn.classList.toggle('is-active', match);
    btn.setAttribute('aria-selected', match ? 'true' : 'false');
  });
  document.querySelectorAll('[data-dash-panel]').forEach((panel) => {
    panel.hidden = panel.getAttribute('data-dash-panel') !== activeDashTab;
  });
  const dashMain = document.querySelector('.dashboard-main');
  if (dashMain) dashMain.scrollTop = 0;
}

function openDashboard(tabId = 'overview') {
  dashboardOpen = true;
  switchDashboardTab(tabId);
  const dashEl = document.getElementById('dashboard-view');
  const openBtn = document.getElementById('btn-open-dashboard');
  if (dashEl) dashEl.hidden = false;
  if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
}

function closeDashboard() {
  dashboardOpen = false;
  const dashEl = document.getElementById('dashboard-view');
  const openBtn = document.getElementById('btn-open-dashboard');
  if (dashEl) dashEl.hidden = true;
  if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
}

/** 24px line icons for the scene dock, drawn in currentColor. */
const SCENE_ICONS = {
  sofa: '<path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11"/><path d="M3 13a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v4H3z"/><path d="M5 17v2M19 17v2"/>',
  shower: '<path d="M4 21V7a3 3 0 0 1 3-3h3a3 3 0 0 1 3 3v2"/><path d="M9 11h8"/><path d="M10 14v.5M13 14v.5M16 14v.5M11.5 17v.5M14.5 17v.5M13 20v.5"/>',
  vase: '<path d="M9.5 3h5"/><path d="M10.5 3v2.5C10.5 7 7 8.5 7 13.5 7 17.6 9.2 21 12 21s5-3.4 5-7.5c0-5-3.5-6.5-3.5-8V3"/>',
  pen: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="M14.5 5.5l3 3"/>',
  nisan: '<path d="M7 18V9a5 5 0 0 1 10 0v9"/><path d="M5 21v-3h14v3z"/><path d="M10 11h4M10 14h4"/>',
};

async function switchBooth(nextBoothId) {
  if (!BOOTHS[nextBoothId]) return;
  if (nextBoothId === activeBoothId && !selectedProductId) return;
  activeBoothId = nextBoothId;
  setActiveGroup('data-booth', activeBoothId);
  document.querySelectorAll('[data-booth]').forEach((el) => {
    if (el.getAttribute('data-booth') === activeBoothId) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
  });
  renderBoothItemsList();
  renderDashboardBoothCards();
  syncFloorControls();
  await engine.loadBooth(activeBoothId);
}

function renderBoothTabs() {
  const container = document.getElementById('booth-tabs');
  if (!container) return;
  container.innerHTML = '';

  Object.values(BOOTHS).forEach((booth) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'scene-dot';
    btn.setAttribute('data-booth', booth.id);
    btn.setAttribute('aria-label', booth.name);
    const isActive = booth.id === activeBoothId;
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    if (isActive) {
      btn.classList.add('is-active');
      btn.setAttribute('aria-current', 'true');
    }

    btn.innerHTML = `
      <svg class="scene-dot-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SCENE_ICONS[booth.icon] || ''}</svg>
      <span class="scene-dot-reveal" aria-hidden="true"><span class="scene-dot-label">${booth.name}</span></span>
    `;
    btn.addEventListener('click', () => switchBooth(booth.id));
    container.appendChild(btn);
  });
}

/**
 * The bottom-left dock picks the room floor, or the focused product's stone while a product is selected.
 * The floor row stays hidden in open-air rooms.
 */
function syncFloorControls() {
  const floorDock = document.getElementById('floor-controls');
  const materialDock = document.getElementById('material-controls');
  const productMode = Boolean(selectedProductId);
  if (floorDock) floorDock.hidden = productMode || Boolean(BOOTHS[activeBoothId]?.openAir);
  if (materialDock) materialDock.hidden = !productMode;
  setActiveGroup('data-floor', engine ? engine.getFloorChoice(activeBoothId) : 'bawaan');
  showDockCaption(floorDock);
  showDockCaption(materialDock);
}

/** Names the hovered chip in its dock's caption, or the dock's active chip when `chip` is omitted. */
function showDockCaption(dock, chip) {
  if (!dock) return;
  const target = chip || dock.querySelector('.floor-chip.is-active');
  const nameEl = dock.querySelector('.floor-caption-name');
  if (nameEl) nameEl.textContent = target?.getAttribute('data-chip-name') || '';
}

function renderDashboardBoothCards() {
  const container = document.getElementById('dashboard-booth-cards');
  if (!container) return;
  container.innerHTML = '';

  Object.values(BOOTHS).forEach((booth) => {
    const card = document.createElement('article');
    card.className = 'dash-booth-card';
    if (booth.id === activeBoothId) card.classList.add('is-active');

    card.innerHTML = `
      <div>
        <div class="dash-booth-card-head">
          <span class="booth-code-inline">${booth.code}</span>
          <span class="source-pill">${booth.items.length} Produk</span>
        </div>
        <h3>${booth.name}</h3>
        <p>${booth.description}</p>
      </div>
      <button type="button" class="dash-booth-enter-btn" data-enter-booth="${booth.id}">
        Buka di Showroom 3D
      </button>
    `;
    container.appendChild(card);
  });

  container.querySelectorAll('[data-enter-booth]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextBoothId = btn.getAttribute('data-enter-booth');
      if (!nextBoothId) return;
      closeDashboard();
      await switchBooth(nextBoothId);
    });
  });
}

function renderBoothItemsList() {
  const list = document.getElementById('booth-items-list');
  const booth = BOOTHS[activeBoothId];
  if (!list || !booth) return;

  setTxt('rail-booth-desc', booth.description);
  list.innerHTML = '';

  booth.items.forEach((slot) => {
    const prod = PRODUCTS[slot.productId];
    if (!prod) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'product-btn';
    btn.setAttribute('data-item-btn', prod.id);
    const isActive = prod.id === selectedProductId;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');

    const badges = [];
    if (prod.supportsEngraving) badges.push('Grafir');
    if (prod.supportsBacklight) badges.push('Backlit');
    if (prod.syncGraveFrame) badges.push('Bingkai Kijing');

    btn.innerHTML = `
      <span class="product-btn-top">
        <span class="product-btn-name">${prod.shortName}</span>
        ${badges.length ? `<span class="product-mini-tag">${badges[0]}</span>` : ''}
      </span>
      <span class="product-btn-meta">${prod.category} · ${prod.dimensions.w}×${prod.dimensions.h} cm</span>
    `;
    btn.addEventListener('click', () => {
      engine.selectProduct(prod.id);
    });
    list.appendChild(btn);
  });
}

function renderFullCatalogDirectory() {
  const container = document.getElementById('catalog-directory');
  if (!container) return;
  container.innerHTML = '';

  Object.values(BOOTHS).forEach((booth) => {
    const groupEl = document.createElement('div');
    groupEl.className = 'catalog-booth-group';

    const cardsHtml = booth.items
      .map((slot) => {
        const p = PRODUCTS[slot.productId];
        const specs = computeSpecReadout(p.id, p.defaultStone, 1.0);
        const sourceTag = p.source === 'glb' ? 'Blender GLB' : 'Prosedural 3D';
        return `
          <article class="catalog-card">
            <div class="catalog-card-head">
              <span class="mono-tag">${p.category}</span>
              <span class="source-pill">${sourceTag}</span>
            </div>
            <h3>${p.name}</h3>
            <p>${p.craftStory}</p>
            <div class="catalog-card-foot">
              <span class="mono-inline">${specs.dimensions} · ${specs.price.replace(' (Ilustratif)', '')}</span>
              <div class="catalog-card-actions">
                <button type="button" class="catalog-jump-btn" data-jump-product="${p.id}">
                  Lihat di Ruang
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    groupEl.innerHTML = `
      <div class="catalog-booth-header">
        <div>
          <span class="booth-code-inline">${booth.code}</span>
          <h3>${booth.name}</h3>
        </div>
        <p>${booth.subtitle}</p>
      </div>
      <div class="catalog-grid">${cardsHtml}</div>
    `;
    container.appendChild(groupEl);
  });

  container.querySelectorAll('[data-jump-product]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pid = btn.getAttribute('data-jump-product');
      const prod = PRODUCTS[pid];
      if (!prod) return;

      closeDashboard();

      if (prod.boothId !== activeBoothId) {
        await switchBooth(prod.boothId);
      }
      engine.selectProduct(pid);
    });
  });
}

function updateSpecsAndFocusUI(productId, state) {
  selectedProductId = productId;
  setActiveGroup('data-item-btn', productId || '');

  const backBtn = document.getElementById('btn-back-booth');
  const focusPill = document.getElementById('hud-focus-pill');
  const emptyPrompt = document.getElementById('focus-empty-prompt');
  const storyBlock = document.getElementById('dash-product-story-block');
  const categoryBadge = document.getElementById('detail-category-badge');
  const focusPanels = document.getElementById('focus-detail-panels');
  const cameraGroup = document.getElementById('focus-camera-group');

  const booth = BOOTHS[activeBoothId];

  if (!productId || !state) {
    if (backBtn) backBtn.hidden = true;
    if (focusPill) focusPill.hidden = true;
    if (emptyPrompt) emptyPrompt.hidden = false;
    if (storyBlock) storyBlock.hidden = true;
    if (categoryBadge) categoryBadge.hidden = true;
    if (focusPanels) focusPanels.hidden = true;
    if (cameraGroup) cameraGroup.hidden = true;
    syncFloorControls();

    setTxt('spec-product-name', booth.name);
    setTxt('spec-stone-origin', booth.subtitle);
    setTxt('spec-dimensions', `${booth.items.length} Produk Aktif`);
    setTxt('spec-weight', 'Klik objek di ruang');
    setTxt('spec-price', 'Pilih barang untuk melihat detail');
    setTxt('rail-booth-desc', booth.description);

    // Return to clean unobstructed full-viewport showroom
    setControlsOpen(false);
    return;
  }

  const prod = PRODUCTS[productId];
  const specs = computeSpecReadout(productId, state.stone, state.scale);

  if (backBtn) backBtn.hidden = false;
  if (focusPill) focusPill.hidden = false;
  if (emptyPrompt) emptyPrompt.hidden = true;
  if (storyBlock) storyBlock.hidden = false;
  if (categoryBadge) categoryBadge.hidden = false;
  if (focusPanels) focusPanels.hidden = false;
  if (cameraGroup) cameraGroup.hidden = false;

  setTxt('hud-focus-name', prod.name);
  setTxt('hud-focus-meta', `${specs.dimensions} · ${specs.price.replace(' (Ilustratif)', '')}`);

  // Dashboard spec & narrative readout
  setTxt('spec-product-name', specs.productName);
  setTxt('spec-stone-origin', specs.stoneOrigin);
  setTxt('spec-dimensions', specs.dimensions);
  setTxt('spec-weight', specs.weight);
  setTxt('spec-price', specs.price);
  setTxt('detail-category-badge', prod.category);
  setTxt('detail-craft-story', prod.craftStory);
  setTxt('detail-carving-note', prod.carvingNote);

  // Sync control values with this item's own persistent state
  setActiveGroup('data-stone', state.stone);
  syncFloorControls();
  setActiveGroup('data-finish', state.finish);
  setActiveGroup('data-accent', state.accent);
  setActiveGroup('data-engrave-color', state.engraveColor);
  setActiveGroup('data-camera', 'hero');

  // Conditional sub-panels
  const glslPanel = document.getElementById('glsl-controls');
  if (glslPanel) glslPanel.hidden = state.stone !== 'glsl-procedural';

  const plaquePanel = document.getElementById('plaque-controls');
  if (plaquePanel) {
    plaquePanel.hidden = !prod.supportsEngraving;
    if (prod.supportsEngraving) {
      const labelTitle =
        state.engraveStyle === 'nisan'
          ? 'Kalimat Pembuka / Doa'
          : state.engraveStyle === 'prasasti'
          ? 'Judul Prasasti'
          : 'Judul Acara / Penghargaan';
      setTxt('label-plaque-title', labelTitle);
      const tInput = document.getElementById('input-plaque-title');
      const nInput = document.getElementById('input-plaque-name');
      const sInput = document.getElementById('input-plaque-sub');
      if (tInput) tInput.value = state.plaqueTitle;
      if (nInput) nInput.value = state.plaqueName;
      if (sInput) sInput.value = state.plaqueSub;
    }
  }

  const onyxPanel = document.getElementById('onyx-controls');
  const showOnyx = prod.supportsBacklight || resolveStoneId(prod.id, state.stone) === 'onyx-madu';
  if (onyxPanel) onyxPanel.hidden = !showOnyx;

  // Sync sliders & toggles
  const setSlider = (id, outId, val, fmt) => {
    const s = document.getElementById(id);
    const o = document.getElementById(outId);
    if (s) s.value = String(val);
    if (o) o.textContent = fmt(val);
  };

  setSlider('slider-scale', 'val-scale', state.scale, (v) => `${Math.round(v * 100)}%`);
  setSlider('slider-lamp-intensity', 'val-lamp-intensity', state.lampIntensity, (v) => v.toFixed(1));
  setSlider('slider-lamp-temp', 'val-lamp-temp', state.lampTemp, (v) => `${Math.round(v)} K`);
  setSlider('slider-vein-scale', 'val-vein-scale', state.veinScale, (v) => `${v.toFixed(2)}×`);
  setSlider('slider-vein-turb', 'val-vein-turb', state.veinTurb, (v) => v.toFixed(2));

  const baseColorEl = document.getElementById('input-base-color');
  const veinColorEl = document.getElementById('input-vein-color');
  if (baseColorEl) baseColorEl.value = state.baseColor;
  if (veinColorEl) veinColorEl.value = state.veinColor;

  const lampBtn = document.getElementById('toggle-onyx-lamp');
  if (lampBtn) {
    lampBtn.classList.toggle('is-active', Boolean(state.lampOn));
    lampBtn.setAttribute('aria-pressed', state.lampOn ? 'true' : 'false');
  }

  const wireBtn = document.getElementById('toggle-wireframe');
  if (wireBtn) {
    wireBtn.classList.toggle('is-active', Boolean(state.wireframe));
    wireBtn.setAttribute('aria-pressed', state.wireframe ? 'true' : 'false');
  }

  setControlsOpen(true);
}

function initApp() {
  const stageEl = document.getElementById('webgl-stage');
  const loadingEl = document.getElementById('stage-loading');
  const loadingTextEl = document.getElementById('stage-loading-text');
  const errorEl = document.getElementById('stage-error');
  const hoverTip = document.getElementById('stage-hover-tip');

  const showLoading = (msg) => {
    if (errorEl) errorEl.hidden = true;
    if (loadingTextEl && msg) loadingTextEl.textContent = msg;
    if (loadingEl) loadingEl.hidden = false;
  };

  const hideLoading = () => {
    if (loadingEl) loadingEl.hidden = true;
    if (errorEl) errorEl.hidden = true;
  };

  const showError = (msg) => {
    hideLoading();
    if (errorEl) {
      const detailEl = errorEl.querySelector('.error-detail');
      if (detailEl) detailEl.textContent = msg;
      errorEl.hidden = false;
    }
  };

  engine = new BintangAntikShowroomEngine({
    stageEl,
    onLoadStart: showLoading,
    onLoadComplete: () => {
      hideLoading();
      syncFloorControls();
    },
    onLoadError: showError,
    onHoverChange: (productId, x, y) => {
      if (!hoverTip) return;
      if (!productId || productId === selectedProductId || dashboardOpen) {
        hoverTip.hidden = true;
        return;
      }
      const prod = PRODUCTS[productId];
      if (!prod) {
        hoverTip.hidden = true;
        return;
      }
      hoverTip.innerHTML = `
        <strong>${prod.name}</strong>
        <span>${prod.category} · Klik untuk detail &amp; material</span>
      `;
      hoverTip.style.left = `${Math.min(stageEl.clientWidth - 255, Math.max(12, x + 16))}px`;
      hoverTip.style.top = `${Math.max(70, y - 54)}px`;
      hoverTip.hidden = false;
    },
    onSelectChange: (productId, state) => {
      if (hoverTip) hoverTip.hidden = true;
      updateSpecsAndFocusUI(productId, state);
    },
    onStatsUpdate: ({ fps, triangles, calls }) => {
      const triK = triangles >= 1000 ? `${(triangles / 1000).toFixed(1)}k` : `${triangles}`;
      setTxt('stage-telemetry', `${fps} FPS · ${triK} tri · ${calls} draw`);
    },
  });

  renderBoothTabs();
  renderBoothItemsList();
  renderDashboardBoothCards();
  renderFullCatalogDirectory();

  // Brand pill resets camera/focus to clean booth view
  document.getElementById('brand-reset-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    if (selectedProductId) {
      engine.exitFocusMode();
    } else {
      engine.setOverviewCamera(false);
    }
  });

  // Dashboard & Drawer Navigation
  document.getElementById('btn-open-dashboard')?.addEventListener('click', () => {
    openDashboard('overview');
  });
  document.getElementById('btn-close-dashboard')?.addEventListener('click', closeDashboard);
  document.getElementById('btn-hud-desc')?.addEventListener('click', () => {
    openDashboard('overview');
  });
  document.getElementById('btn-drawer-to-dashboard')?.addEventListener('click', () => {
    openDashboard('overview');
  });

  document.querySelectorAll('[data-dash-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchDashboardTab(btn.getAttribute('data-dash-tab'));
    });
  });

  document.getElementById('btn-toggle-controls')?.addEventListener('click', () => {
    setControlsOpen(!controlsOpen);
  });
  document.getElementById('btn-close-controls')?.addEventListener('click', () => {
    setControlsOpen(false);
  });

  // Back to Booth button & Escape hotkey
  document.getElementById('btn-back-booth')?.addEventListener('click', () => {
    engine.exitFocusMode();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dashboardOpen) {
      closeDashboard();
    } else if (selectedProductId) {
      engine.exitFocusMode();
    } else if (controlsOpen) {
      setControlsOpen(false);
    }
  });

  // Floor stone picker for the indoor rooms
  document.querySelectorAll('[data-floor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      engine.setFloorChoice(btn.getAttribute('data-floor'));
      setActiveGroup('data-floor', engine.getFloorChoice(activeBoothId));
      showDockCaption(btn.closest('.floor-dock'));
    });
  });

  // Hovering or focusing a dock chip previews its name in that dock's caption
  document.querySelectorAll('.floor-dock .floor-chip').forEach((chip) => {
    const dock = chip.closest('.floor-dock');
    chip.addEventListener('pointerenter', () => showDockCaption(dock, chip));
    chip.addEventListener('focus', () => showDockCaption(dock, chip));
    chip.addEventListener('pointerleave', () => showDockCaption(dock));
    chip.addEventListener('blur', () => showDockCaption(dock));
  });

  // Material stone chips (bottom-left dock in product focus + Dashboard Material Atlas)
  document.querySelectorAll('[data-stone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextStone = btn.getAttribute('data-stone');
      if (!nextStone) return;

      if (!selectedProductId) {
        const firstSlot = BOOTHS[activeBoothId]?.items[0];
        if (firstSlot) engine.selectProduct(firstSlot.productId);
      }
      if (!selectedProductId) return;

      const st = engine.getProductState(selectedProductId);
      st.stone = nextStone;
      engine.applyItemMaterials(selectedProductId);
      updateSpecsAndFocusUI(selectedProductId, st);

      if (btn.closest('#dashboard-view')) {
        closeDashboard();
      }
    });
  });

  // Finish buttons
  document.querySelectorAll('[data-finish]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!selectedProductId) return;
      const st = engine.getProductState(selectedProductId);
      st.finish = btn.getAttribute('data-finish');
      setActiveGroup('data-finish', st.finish);
      engine.applyItemMaterials(selectedProductId);
    });
  });

  // Accent buttons
  document.querySelectorAll('[data-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!selectedProductId) return;
      const st = engine.getProductState(selectedProductId);
      st.accent = btn.getAttribute('data-accent');
      setActiveGroup('data-accent', st.accent);
      engine.applyItemMaterials(selectedProductId);
    });
  });

  // Scale slider
  document.getElementById('slider-scale')?.addEventListener('input', (e) => {
    if (!selectedProductId) return;
    const val = parseFloat(e.target.value);
    const st = engine.getProductState(selectedProductId);
    st.scale = val;
    setTxt('val-scale', `${Math.round(val * 100)}%`);
    engine.applyItemMaterials(selectedProductId);
    const specs = computeSpecReadout(selectedProductId, st.stone, st.scale);
    setTxt('spec-dimensions', specs.dimensions);
    setTxt('spec-weight', specs.weight);
    setTxt('spec-price', specs.price);
    setTxt('hud-focus-meta', `${specs.dimensions} · ${specs.price.replace(' (Ilustratif)', '')}`);
  });

  // Onyx Backlight Controls
  document.getElementById('toggle-onyx-lamp')?.addEventListener('click', (e) => {
    if (!selectedProductId) return;
    const st = engine.getProductState(selectedProductId);
    st.lampOn = !st.lampOn;
    e.currentTarget.classList.toggle('is-active', st.lampOn);
    e.currentTarget.setAttribute('aria-pressed', st.lampOn ? 'true' : 'false');
    engine._syncBoothOnyxLight();
  });

  document.getElementById('slider-lamp-intensity')?.addEventListener('input', (e) => {
    if (!selectedProductId) return;
    const val = parseFloat(e.target.value);
    const st = engine.getProductState(selectedProductId);
    st.lampIntensity = val;
    setTxt('val-lamp-intensity', val.toFixed(1));
    engine._syncBoothOnyxLight();
  });

  document.getElementById('slider-lamp-temp')?.addEventListener('input', (e) => {
    if (!selectedProductId) return;
    const val = parseFloat(e.target.value);
    const st = engine.getProductState(selectedProductId);
    st.lampTemp = val;
    setTxt('val-lamp-temp', `${Math.round(val)} K`);
    engine._syncBoothOnyxLight();
  });

  // GLSL Procedural Shader Controls
  document.getElementById('slider-vein-scale')?.addEventListener('input', (e) => {
    if (!selectedProductId) return;
    const val = parseFloat(e.target.value);
    const st = engine.getProductState(selectedProductId);
    st.veinScale = val;
    setTxt('val-vein-scale', `${val.toFixed(2)}×`);
    engine.updateGlslLive(selectedProductId);
  });

  document.getElementById('slider-vein-turb')?.addEventListener('input', (e) => {
    if (!selectedProductId) return;
    const val = parseFloat(e.target.value);
    const st = engine.getProductState(selectedProductId);
    st.veinTurb = val;
    setTxt('val-vein-turb', val.toFixed(2));
    engine.updateGlslLive(selectedProductId);
  });

  document.getElementById('input-base-color')?.addEventListener('input', (e) => {
    if (!selectedProductId) return;
    const st = engine.getProductState(selectedProductId);
    st.baseColor = e.target.value;
    engine.updateGlslLive(selectedProductId);
  });

  document.getElementById('input-vein-color')?.addEventListener('input', (e) => {
    if (!selectedProductId) return;
    const st = engine.getProductState(selectedProductId);
    st.veinColor = e.target.value;
    engine.updateGlslLive(selectedProductId);
  });

  // Engraving inputs (Plakat, Batu Nisan, Prasasti)
  const bindEngrave = (id, key) => {
    document.getElementById(id)?.addEventListener('input', (e) => {
      if (!selectedProductId) return;
      const st = engine.getProductState(selectedProductId);
      st[key] = e.target.value;
      engine.updatePlaqueLive(selectedProductId);
    });
  };
  bindEngrave('input-plaque-title', 'plaqueTitle');
  bindEngrave('input-plaque-name', 'plaqueName');
  bindEngrave('input-plaque-sub', 'plaqueSub');

  document.querySelectorAll('[data-engrave-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!selectedProductId) return;
      const st = engine.getProductState(selectedProductId);
      st.engraveColor = btn.getAttribute('data-engrave-color');
      setActiveGroup('data-engrave-color', st.engraveColor);
      engine.updatePlaqueLive(selectedProductId);
    });
  });

  // Showroom Lighting Presets
  document.querySelectorAll('[data-lighting]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeLighting = btn.getAttribute('data-lighting');
      setActiveGroup('data-lighting', activeLighting);
      engine.applyLighting(activeLighting);
    });
  });

  // Focus Camera Presets
  document.querySelectorAll('[data-camera]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cam = btn.getAttribute('data-camera');
      setActiveGroup('data-camera', cam);
      engine.setFocusCameraPreset(cam, false);
    });
  });

  // Global Viewport Toggles
  const setHighlightEnabled = (enabled) => {
    highlightEnabled = Boolean(enabled);
    for (const id of ['btn-toggle-highlight', 'toggle-highlight']) {
      const btn = document.getElementById(id);
      if (!btn) continue;
      btn.classList.toggle('is-active', highlightEnabled);
      btn.setAttribute('aria-pressed', highlightEnabled ? 'true' : 'false');
    }
    engine.setHighlightEnabled(highlightEnabled);
  };

  document.getElementById('btn-toggle-highlight')?.addEventListener('click', () => {
    setHighlightEnabled(!highlightEnabled);
  });

  document.getElementById('toggle-highlight')?.addEventListener('click', () => {
    setHighlightEnabled(!highlightEnabled);
  });

  document.getElementById('toggle-autorotate')?.addEventListener('click', (e) => {
    autoRotate = !autoRotate;
    e.currentTarget.classList.toggle('is-active', autoRotate);
    e.currentTarget.setAttribute('aria-pressed', autoRotate ? 'true' : 'false');
    engine.setAutoRotate(autoRotate);
  });

  document.getElementById('toggle-wireframe')?.addEventListener('click', (e) => {
    if (!selectedProductId) return;
    const st = engine.getProductState(selectedProductId);
    st.wireframe = !st.wireframe;
    e.currentTarget.classList.toggle('is-active', st.wireframe);
    e.currentTarget.setAttribute('aria-pressed', st.wireframe ? 'true' : 'false');
    engine.applyItemMaterials(selectedProductId);
  });

  // Reset View (resets camera & scale cleanly)
  document.getElementById('btn-reset-view')?.addEventListener('click', () => {
    if (selectedProductId) {
      const st = engine.getProductState(selectedProductId);
      st.scale = 1.0;
      engine.applyItemMaterials(selectedProductId);
      updateSpecsAndFocusUI(selectedProductId, st);
      engine.setFocusCameraPreset('hero', false);
    } else {
      engine.setOverviewCamera(false);
    }
  });

  // Snapshot PNG Export
  document.getElementById('btn-snapshot')?.addEventListener('click', () => {
    const booth = BOOTHS[activeBoothId];
    if (selectedProductId) {
      const st = engine.getProductState(selectedProductId);
      const specs = computeSpecReadout(selectedProductId, st.stone, st.scale);
      engine.captureSnapshot(specs, booth.name);
    } else {
      engine.captureSnapshot(null, `${booth.code} ${booth.name}`);
    }
  });

  // Boot first showroom booth cleanly in full-viewport view
  setControlsOpen(false);
  closeDashboard();
  engine.loadBooth(activeBoothId);

  // `?debug` exposes the engine for scripted camera shots from the browser console.
  if (new URLSearchParams(location.search).has('debug')) window.__showroom = engine;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
