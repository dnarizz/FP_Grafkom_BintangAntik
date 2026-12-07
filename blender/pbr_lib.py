"""Shared procedural PBR material bakery, geometry helpers, and glTF/blend exporter."""

import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler

ENGRAVE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "engrave")
SHOWROOM_ROOT = r"C:\AbrarM\College\Grafika Komputer F\Final Project\watu-agung-showroom (2)\watu-agung-showroom"
LEGACY_ROOT = r"C:\AbrarM\College\Grafika Komputer F\Final Project\watu-agung-3d"
LEGACY_GLB_NAMES = {"coffee-table.glb", "lampu-onyx.glb", "plakat-marmer.glb", "wastafel-batu.glb"}

_MAT_CACHE = {}


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _MAT_CACHE.clear()


# ---------------------------------------------------------------------------
# Tileable Seamless Procedural PBR Map Synthesis (NumPy)
# ---------------------------------------------------------------------------

def _periodic_value_noise(res, freq, rng):
    grid = rng.uniform(0.0, 1.0, (freq, freq)).astype(np.float32)
    coords = np.arange(res, dtype=np.float32) * (freq / float(res))
    idx0 = np.floor(coords).astype(np.int32) % freq
    idx1 = (idx0 + 1) % freq
    f = coords - np.floor(coords)
    s = f * f * f * (f * (f * 6.0 - 15.0) + 10.0)
    c00 = grid[np.ix_(idx0, idx0)]
    c10 = grid[np.ix_(idx0, idx1)]
    c01 = grid[np.ix_(idx1, idx0)]
    c11 = grid[np.ix_(idx1, idx1)]
    return (c00 * (1.0 - s[None, :]) + c10 * s[None, :]) * (1.0 - s[:, None]) + (
        c01 * (1.0 - s[None, :]) + c11 * s[None, :]
    ) * s[:, None]


def _periodic_fbm(res, base_freq, octaves, seed):
    rng = np.random.default_rng(seed)
    acc = np.zeros((res, res), dtype=np.float32)
    amp = 0.5
    wsum = 0.0
    for oct_i in range(octaves):
        acc += amp * _periodic_value_noise(res, base_freq * (1 << oct_i), rng)
        wsum += amp
        amp *= 0.5
    return acc / max(1e-5, wsum)


def _periodic_ridged(res, base_freq, octaves, seed):
    rng = np.random.default_rng(seed)
    acc = np.zeros((res, res), dtype=np.float32)
    amp = 0.5
    wsum = 0.0
    for oct_i in range(octaves):
        n = _periodic_value_noise(res, base_freq * (1 << oct_i), rng) * 2.0 - 1.0
        r = 1.0 - np.abs(n)
        acc += amp * (r * r)
        wsum += amp
        amp *= 0.5
    return acc / max(1e-5, wsum)


def _periodic_sampler(freq, rng):
    """Value noise that can be sampled at arbitrary (u, v) and repeats every 1.0 in both axes."""
    grid = rng.uniform(0.0, 1.0, (freq, freq)).astype(np.float32)

    def sample(u, v):
        x = np.mod(u, 1.0) * freq
        y = np.mod(v, 1.0) * freq
        x0 = np.floor(x).astype(np.int32)
        y0 = np.floor(y).astype(np.int32)
        fx = x - x0
        fy = y - y0
        x0 %= freq
        y0 %= freq
        x1 = (x0 + 1) % freq
        y1 = (y0 + 1) % freq
        sx = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0)
        sy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0)
        top = grid[y0, x0] * (1.0 - sx) + grid[y0, x1] * sx
        bot = grid[y1, x0] * (1.0 - sx) + grid[y1, x1] * sx
        return top * (1.0 - sy) + bot * sy

    return sample


def _scatter_blobs(size, count, sigma, seed, lobes=3):
    """Tileable field of small irregular blobs, peak ~1.0.

    Each blob is a few jittered impulses blurred by a Gaussian. The blur is an FFT
    convolution, which wraps at the edges, so the result tiles. Grid-based value noise
    is not used here because thresholding it gives axis-aligned square specks.
    """
    rng = np.random.default_rng(seed)
    imp = np.zeros((size, size), dtype=np.float32)
    cx = rng.uniform(0, size, count)
    cy = rng.uniform(0, size, count)
    w = rng.uniform(0.6, 1.0, count)
    for _ in range(lobes):
        jx = (cx + rng.normal(0, sigma * 0.9, count)).astype(np.int64) % size
        jy = (cy + rng.normal(0, sigma * 0.9, count)).astype(np.int64) % size
        np.add.at(imp, (jy, jx), w)
    k = np.fft.fftfreq(size)
    g = np.exp(-2.0 * (math.pi * sigma) ** 2 * (k[:, None] ** 2 + k[None, :] ** 2))
    field = np.real(np.fft.ifft2(np.fft.fft2(imp) * g)).astype(np.float32)
    peak = 1.0 / (2.0 * math.pi * sigma * sigma)
    return np.clip(field / (peak * 1.2), 0.0, 1.0)


def _fbm_at(u, v, base_freq, octaves, seed):
    rng = np.random.default_rng(seed)
    acc = np.zeros_like(u, dtype=np.float32)
    amp, wsum = 0.5, 0.0
    for o in range(octaves):
        acc += amp * _periodic_sampler(base_freq * (1 << o), rng)(u, v)
        wsum += amp
        amp *= 0.5
    return acc / wsum


def _warped_field(x, y, kx, ky, warp, seed, warp_freq=2):
    """Directional phase field kx*x + ky*y bent by domain-warped fBm.

    kx and ky must be integers: the field then shifts by a whole number across one
    tile, so anything built from its fractional part stays tileable.
    """
    wx = _fbm_at(x, y, warp_freq, 5, seed) - 0.5
    wy = _fbm_at(x + 0.37, y + 0.71, warp_freq, 5, seed + 1) - 0.5
    bend = _fbm_at(x + 0.6 * wx, y + 0.6 * wy, warp_freq, 5, seed + 2) - 0.5
    return kx * x + ky * y + warp * bend


def _line_mask(field, width):
    """1.0 on integer iso-lines of field, falling off with a Gaussian of the given width."""
    d = np.abs(np.mod(field + 0.5, 1.0) - 0.5)
    return np.exp(-np.square(d / np.maximum(width, 1e-4)))


def _marble_veins(x, y, seed):
    """Long, broken, branching veins instead of parallel stripes or closed blobs.

    Each family uses a different integer direction so no single vein lines up with
    the tile edge, which keeps the repeat hard to spot on large slabs.
    """
    field_a = _warped_field(x, y, 2, 1, 1.5, seed)
    fade_a = np.clip((_fbm_at(x, y, 3, 4, seed + 10) - 0.26) * 3.0, 0.0, 1.0)
    width_a = 0.010 + 0.020 * _fbm_at(x, y, 4, 3, seed + 11)
    primary = (_line_mask(field_a, width_a) + 0.22 * _line_mask(field_a, width_a * 5.0)) * fade_a

    fade_b = np.clip((_fbm_at(x, y, 4, 4, seed + 20) - 0.36) * 2.8, 0.0, 1.0)
    width_b = 0.005 + 0.009 * _fbm_at(x, y, 6, 3, seed + 21)
    secondary = _line_mask(_warped_field(x, y, 1, -2, 1.3, seed + 30, 3), width_b) * fade_b

    fade_c = np.clip((_fbm_at(x, y, 6, 3, seed + 40) - 0.40) * 2.5, 0.0, 1.0)
    hair = _line_mask(_warped_field(x, y, 3, 4, 1.1, seed + 50, 4), 0.0035) * fade_c
    return np.clip(primary, 0.0, 1.0), secondary, hair


def _height_to_normal(height, strength=1.8):
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(height, dtype=np.float32)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-12)
    out = np.empty((height.shape[0], height.shape[1], 3), dtype=np.float32)
    out[:, :, 0] = np.clip(0.5 + 0.5 * nx * inv_len, 0.0, 1.0)
    out[:, :, 1] = np.clip(0.5 + 0.5 * ny * inv_len, 0.0, 1.0)
    out[:, :, 2] = np.clip(0.5 + 0.5 * nz * inv_len, 0.0, 1.0)
    return out


def _box_blur(arr, passes=2):
    out = arr.copy()
    for _ in range(passes):
        out = (
            out
            + np.roll(out, 1, 0)
            + np.roll(out, -1, 0)
            + np.roll(out, 1, 1)
            + np.roll(out, -1, 1)
        ) * 0.2
    return out


def _make_blender_image(name, rgb, colorspace):
    h, w, _ = rgb.shape
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb, 0.0, 1.0)
    img = bpy.data.images.new(name, width=w, height=h, alpha=False, is_data=(colorspace == "Non-Color"))
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def _load_mask_array(mask_path, size):
    img = bpy.data.images.load(mask_path, check_existing=False)
    if img.size[0] != size or img.size[1] != size:
        img.scale(size, size)
    buf = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    bpy.data.images.remove(img)
    arr = buf.reshape((size, size, 4))[:, :, :3].mean(axis=2)
    return np.clip(arr, 0.0, 1.0)


def _synth_maps(preset, size=512):
    rng = np.random.default_rng(abs(hash(preset)) % (2 ** 31))
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) / float(size)

    def flow_veins(k1, k2, distort, power, seed):
        w1 = _periodic_fbm(size, 3, 4, seed) - 0.5
        w2 = _periodic_ridged(size, 4, 4, seed + 13) - 0.5
        phase = math.pi * (k1 * x + k2 * y + distort * (w1 + 0.55 * w2))
        return np.power(1.0 - np.abs(np.sin(phase)), power)

    metal_val = 0.0
    emissive = None

    if preset in ("kawi-agung", "carrara", "carved-marble", "sample-polished", "sample-honed", "sample-bush-hammered"):
        is_carrara = preset == "carrara"
        seed = 101 if is_carrara else 42
        base_c = np.array([0.92, 0.93, 0.94] if is_carrara else [0.91, 0.87, 0.79], dtype=np.float32)
        vein_c = np.array([0.52, 0.56, 0.61] if is_carrara else [0.54, 0.42, 0.27], dtype=np.float32)
        accent_c = np.array([0.74, 0.77, 0.81] if is_carrara else [0.76, 0.61, 0.40], dtype=np.float32)

        cloud = _fbm_at(x, y, 3, 5, seed + 60)
        prim, sec_v, hair = _marble_veins(x, y, seed)
        v_main = np.clip(prim * 0.85, 0.0, 1.0)
        v_fine = np.clip(sec_v * 0.60 + hair * 0.35, 0.0, 1.0)
        color = np.empty((size, size, 3), dtype=np.float32)
        for c in range(3):
            col = base_c[c] * (0.94 + 0.09 * cloud)
            col = col * (1.0 - v_fine * 0.55) + accent_c[c] * (v_fine * 0.55)
            col = col * (1.0 - v_main) + vein_c[c] * v_main
            color[:, :, c] = col

        micro = _periodic_fbm(size, 24, 3, seed + 31)
        if preset == "sample-bush-hammered":
            pits = _periodic_ridged(size, 28, 3, 777)
            color *= (0.86 + 0.14 * pits)[:, :, None]
            height = 0.45 * pits + 0.35 * micro + 0.20 * cloud
            rough = np.clip(0.80 + 0.14 * (1.0 - pits), 0.72, 0.95)
            ao = np.clip(0.62 + 0.38 * pits, 0.45, 1.0)
            nrm_strength = 4.2
        elif preset in ("carved-marble", "sample-honed"):
            height = 0.25 * micro + 0.15 * cloud - 0.10 * v_main
            r_base = 0.48 if preset == "sample-honed" else 0.40
            rough = np.clip(r_base + 0.10 * (1.0 - micro), 0.30, 0.62)
            ao = np.clip(0.86 + 0.14 * micro, 0.72, 1.0)
            nrm_strength = 1.6 if preset == "sample-honed" else 2.2
        else:
            r_base = 0.09 if preset == "sample-polished" else 0.15
            height = 0.12 * micro - 0.14 * v_main
            rough = np.clip(r_base + 0.08 * v_main + 0.04 * (1.0 - cloud), 0.06, 0.30)
            ao = np.clip(0.94 - 0.12 * v_main, 0.78, 1.0)
            nrm_strength = 0.75

    elif preset == "nero-marquina" or preset.startswith("plaque-"):
        # Authentic deep obsidian black marble with razor-thin crisp calcite fracture veins
        fbm = _periodic_fbm(size, 4, 4, 307)
        r1 = _periodic_ridged(size, 2, 5, 311)
        r2 = _periodic_ridged(size, 3, 4, 317)
        calcite1 = np.power(np.clip(r1, 0.0, 1.0), 18.0)
        calcite2 = np.power(np.clip(r2, 0.0, 1.0), 26.0)
        # Shear into long diagonal fractures without closing into thick grey clouds
        diag = flow_veins(2.0, 1.0, 0.55, 24.0, 331)
        vein = np.clip(calcite1 * 0.95 + calcite2 * 0.65 + diag * 0.75, 0.0, 1.0)
        vein_gold = flow_veins(-1.0, 2.0, 0.45, 28.0, 349) * 0.35

        base_c = np.array([0.075, 0.080, 0.088], dtype=np.float32)
        white_c = np.array([0.91, 0.89, 0.86], dtype=np.float32)
        gold_c = np.array([0.62, 0.50, 0.31], dtype=np.float32)
        color = np.empty((size, size, 3), dtype=np.float32)
        for c in range(3):
            col = base_c[c] * (0.90 + 0.18 * fbm)
            col = col * (1.0 - vein_gold) + gold_c[c] * vein_gold
            col = col * (1.0 - vein) + white_c[c] * vein
            color[:, :, c] = col

        micro = _periodic_fbm(size, 20, 3, 353)
        height = 0.10 * micro - 0.18 * vein
        rough = np.clip(0.13 + 0.07 * vein + 0.04 * micro, 0.09, 0.28)
        ao = np.clip(0.92 - 0.10 * vein, 0.75, 1.0)
        nrm_strength = 0.85

        if preset.startswith("plaque-"):
            mask_map = {
                "plaque-plakat": os.path.join(ENGRAVE_DIR, "engrave_plakat.png"),
                "plaque-nisan": os.path.join(ENGRAVE_DIR, "engrave_nisan.png"),
                "plaque-prasasti": os.path.join(ENGRAVE_DIR, "engrave_prasasti.png"),
            }
            mask = _load_mask_array(mask_map[preset], size)
            halo = _box_blur(mask, passes=2)
            leaf_gold = np.array([0.88, 0.71, 0.32], dtype=np.float32)
            for c in range(3):
                color[:, :, c] = color[:, :, c] * (1.0 - mask) + leaf_gold[c] * mask
            height = height - 0.65 * mask - 0.25 * halo
            rough = rough * (1.0 - mask) + 0.22 * mask
            ao = np.clip(ao * (1.0 - 0.32 * np.clip(halo - mask * 0.4, 0.0, 1.0)), 0.55, 1.0)
            metal_val = np.clip(mask * 0.88, 0.0, 0.90)
            nrm_strength = 2.8

    elif preset == "onyx-madu":
        # Banded calcite onyx: wavy growth layers of honey, cream and amber with thin
        # bright layer lines, bent by domain warping so the bands never run parallel.
        field = _warped_field(x, y, 1, 2, 1.5, 503, 2)
        broad = 0.5 + 0.5 * np.sin(math.tau * field)
        mid = 0.5 + 0.5 * np.sin(math.tau * (field * 3.0) + 2.0 * _fbm_at(x, y, 3, 3, 507))
        lines = _line_mask(field * 6.0, 0.02) * np.clip((_fbm_at(x, y, 4, 3, 509) - 0.40) * 2.5, 0.0, 1.0)
        cloud = _fbm_at(x, y, 4, 4, 511)
        v = np.clip(0.45 * broad + 0.25 * mid + 0.30 * cloud, 0.0, 1.0)
        stops = np.array([0.0, 0.30, 0.55, 0.80, 1.0], dtype=np.float32)
        palette = np.array([
            [0.62, 0.38, 0.15],
            [0.80, 0.56, 0.28],
            [0.91, 0.76, 0.50],
            [0.96, 0.89, 0.73],
            [0.99, 0.97, 0.91],
        ], dtype=np.float32)
        color = np.empty((size, size, 3), dtype=np.float32)
        for c in range(3):
            col = np.interp(v.ravel(), stops, palette[:, c]).reshape(size, size).astype(np.float32)
            color[:, :, c] = col * (1.0 - 0.25 * lines) + 0.99 * (0.25 * lines)
        micro = _periodic_fbm(size, 18, 3, 513)
        height = 0.10 * broad + 0.06 * micro + 0.08 * lines
        rough = np.clip(0.10 + 0.08 * (1.0 - v) + 0.03 * micro, 0.08, 0.24)
        ao = np.clip(0.93 + 0.07 * v, 0.85, 1.0)
        nrm_strength = 0.6
        emissive = (0.94, 0.60, 0.26, 1.0)

    elif preset == "travertine-warm":
        fbm = _periodic_fbm(size, 4, 4, 601)
        # Horizontal sedimentary bands along U/V
        strata = 0.5 + 0.5 * np.sin(math.tau * (y * 7.0 + 0.18 * (fbm - 0.5)))
        pores = (_periodic_fbm(size, 22, 2, 607) > 0.72).astype(np.float32) * _periodic_fbm(size, 40, 2, 613)
        c_base = np.array([0.84, 0.76, 0.64], dtype=np.float32)
        c_band = np.array([0.70, 0.60, 0.48], dtype=np.float32)
        color = np.empty((size, size, 3), dtype=np.float32)
        for c in range(3):
            color[:, :, c] = (c_base[c] * (0.88 + 0.16 * fbm)) * (1.0 - 0.40 * strata) + c_band[c] * (0.40 * strata)
            color[:, :, c] *= (1.0 - 0.24 * pores)
        height = 0.25 * strata - 0.55 * pores
        rough = np.clip(0.32 + 0.45 * pores + 0.08 * (1.0 - strata), 0.24, 0.85)
        ao = np.clip(0.95 - 0.35 * pores, 0.55, 1.0)
        nrm_strength = 2.6

    elif preset == "volcanic-andesite":
        # Grey andesite: low-contrast mottling, small gas pores and pale feldspar
        # specks at a fine scale, plus a mid-scale chisel relief for the normal map.
        mott = _fbm_at(x, y, 5, 4, 701)
        chisel = _periodic_ridged(size, 10, 3, 703)
        pores = np.clip(_scatter_blobs(size, 2600, 1.1, 709, lobes=2) * 1.6, 0.0, 1.0)
        speck = 0.55 * np.clip(_scatter_blobs(size, 4200, 0.8, 719, lobes=3) * 1.4, 0.0, 1.0)
        grain = rng.uniform(0.0, 1.0, (size, size)).astype(np.float32)
        c_dark = np.array([0.20, 0.200, 0.205], dtype=np.float32)
        c_light = np.array([0.31, 0.300, 0.290], dtype=np.float32)
        c_speck = np.array([0.58, 0.56, 0.53], dtype=np.float32)
        color = np.empty((size, size, 3), dtype=np.float32)
        t = np.clip(0.35 + 0.65 * (mott - 0.5) * 1.6 + 0.08 * (grain - 0.5), 0.0, 1.0)
        for c in range(3):
            col = c_dark[c] * (1.0 - t) + c_light[c] * t
            col = col * (1.0 - 0.55 * pores)
            color[:, :, c] = col * (1.0 - speck) + c_speck[c] * speck
        height = 0.35 * chisel + 0.15 * mott - 0.45 * pores + 0.05 * grain
        rough = np.clip(0.84 + 0.10 * pores - 0.06 * chisel, 0.74, 0.97)
        ao = np.clip(0.88 + 0.12 * chisel - 0.35 * pores, 0.50, 1.0)
        nrm_strength = 3.0

    elif preset == "walnut-cabinet":
        # Quarter-sawn walnut: thin dark growth lines about 8 mm apart over a mid
        # brown, long streaks stretched along the grain, and short open-pore dashes.
        # Integer multipliers on x keep every term tileable.
        rings = _warped_field(x, y, 64, 0, 2.5, 809, warp_freq=2)
        lines = _line_mask(rings, 0.10)
        streak = _fbm_at(x * 12.0, y, 3, 4, 813)
        pore_n = _fbm_at(x * 48.0, y * 3.0, 4, 1, 817)
        pores = np.clip((pore_n - 0.80) / 0.08, 0.0, 1.0)
        c_light = np.array([0.34, 0.215, 0.13], dtype=np.float32)
        c_dark = np.array([0.15, 0.085, 0.05], dtype=np.float32)
        color = np.empty((size, size, 3), dtype=np.float32)
        mix = np.clip(0.30 + 0.75 * (streak - 0.5) * 1.6 + 0.25, 0.0, 1.0)
        mix = np.clip(mix * (1.0 - 0.40 * lines) - 0.25 * pores, 0.0, 1.0)
        for c in range(3):
            color[:, :, c] = c_dark[c] * (1.0 - mix) + c_light[c] * mix
        height = 0.25 * streak - 0.20 * lines - 0.35 * pores
        rough = np.clip(0.40 + 0.10 * lines + 0.15 * pores, 0.34, 0.62)
        ao = np.clip(0.92 - 0.10 * lines - 0.20 * pores, 0.68, 1.0)
        nrm_strength = 1.2

    elif preset == "brushed-brass":
        streak = 0.5 + 0.5 * np.sin(math.tau * (y * 32.0 + 0.2 * (_periodic_fbm(size, 8, 2, 907) - 0.5)))
        micro = _periodic_fbm(size, 24, 2, 911)
        c_hi = np.array([0.84, 0.66, 0.33], dtype=np.float32)
        c_lo = np.array([0.66, 0.48, 0.21], dtype=np.float32)
        color = np.empty((size, size, 3), dtype=np.float32)
        for c in range(3):
            color[:, :, c] = c_lo[c] * (1.0 - 0.6 * streak - 0.4 * micro) + c_hi[c] * (0.6 * streak + 0.4 * micro)
        height = 0.20 * streak + 0.15 * micro
        rough = np.clip(0.22 + 0.09 * (1.0 - streak), 0.18, 0.36)
        ao = np.clip(0.90 + 0.10 * micro, 0.78, 1.0)
        metal_val = 0.92
        nrm_strength = 0.8

    elif preset == "matte-black-steel":
        grit = _periodic_fbm(size, 36, 3, 941)
        color = np.empty((size, size, 3), dtype=np.float32)
        base = np.array([0.13, 0.14, 0.155], dtype=np.float32)
        for c in range(3):
            color[:, :, c] = base[c] * (0.90 + 0.20 * grit)
        height = 0.30 * grit
        rough = np.clip(0.46 + 0.14 * (1.0 - grit), 0.38, 0.64)
        ao = np.clip(0.85 + 0.15 * grit, 0.72, 1.0)
        metal_val = 0.62
        nrm_strength = 1.2

    else:  # emissive-core
        glow = _periodic_fbm(size, 6, 3, 977)
        color = np.empty((size, size, 3), dtype=np.float32)
        color[:, :, 0] = 1.0
        color[:, :, 1] = 0.72 + 0.16 * glow
        color[:, :, 2] = 0.36 + 0.14 * glow
        height = 0.1 * glow
        rough = np.full((size, size), 0.25, dtype=np.float32)
        ao = np.ones((size, size), dtype=np.float32)
        nrm_strength = 0.3
        emissive = (1.0, 0.74, 0.36, 1.0)

    orm = np.empty((size, size, 3), dtype=np.float32)
    orm[:, :, 0] = np.clip(ao, 0.0, 1.0)
    orm[:, :, 1] = np.clip(rough, 0.02, 1.0)
    if isinstance(metal_val, np.ndarray):
        orm[:, :, 2] = np.clip(metal_val, 0.0, 1.0)
    else:
        orm[:, :, 2] = float(metal_val)

    normal = _height_to_normal(height, strength=nrm_strength)
    return color, orm, normal, emissive


def create_pbr_material(mat_name, preset):
    if mat_name in _MAT_CACHE and _MAT_CACHE[mat_name].name in bpy.data.materials:
        return _MAT_CACHE[mat_name]

    small_presets = ("brushed-brass", "matte-black-steel", "emissive-core")
    tex_size = 512 if preset in small_presets else 1024
    color, orm, normal, emissive = _synth_maps(preset, size=tex_size)

    img_bc = _make_blender_image(f"{mat_name}_bc", color, "sRGB")
    img_orm = _make_blender_image(f"{mat_name}_orm", orm, "Non-Color")
    img_nrm = _make_blender_image(f"{mat_name}_nrm", normal, "Non-Color")

    mat = bpy.data.materials.new(name=mat_name)
    if not mat.use_nodes:
        mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["IOR"].default_value = 1.54
    if preset in ("kawi-agung", "carrara", "nero-marquina", "onyx-madu", "sample-polished") or preset.startswith("plaque-"):
        coat = {"sample-polished": 0.90, "onyx-madu": 0.30}.get(preset, 0.65)
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.07

    if emissive is not None:
        bsdf.inputs["Emission Color"].default_value = emissive
        bsdf.inputs["Emission Strength"].default_value = 2.6 if preset == "emissive-core" else 0.16

    t_bc = nt.nodes.new("ShaderNodeTexImage")
    t_bc.image = img_bc
    t_orm = nt.nodes.new("ShaderNodeTexImage")
    t_orm.image = img_orm
    t_nrm = nt.nodes.new("ShaderNodeTexImage")
    t_nrm.image = img_nrm

    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nrm_node = nt.nodes.new("ShaderNodeNormalMap")
    nrm_node.inputs["Strength"].default_value = 0.85 if preset.startswith("plaque-") else 0.65

    nt.links.new(t_bc.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(t_orm.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
    nt.links.new(t_nrm.outputs["Color"], nrm_node.inputs["Color"])
    nt.links.new(nrm_node.outputs["Normal"], bsdf.inputs["Normal"])

    # glTF 2.0 exporter maps this node group input directly to occlusionTexture
    grp = bpy.data.node_groups.get("glTF Material Output")
    if grp is None:
        grp = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        grp.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    gn = nt.nodes.new("ShaderNodeGroup")
    gn.node_tree = grp
    nt.links.new(sep.outputs["Red"], gn.inputs["Occlusion"])

    _MAT_CACHE[mat_name] = mat
    return mat


# ---------------------------------------------------------------------------
# Geometry, UV & Shading Helpers
# ---------------------------------------------------------------------------

def eval_catmull_2d(pts, subdiv=6):
    p_ext = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(p_ext) - 2):
        p0, p1, p2, p3 = Vector(p_ext[i - 1]), Vector(p_ext[i]), Vector(p_ext[i + 1]), Vector(p_ext[i + 2])
        steps = subdiv if i < len(p_ext) - 3 else subdiv + 1
        for s in range(steps):
            t = s / subdiv
            t2, t3 = t * t, t * t * t
            v = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append((v.x, v.y))
    return out


def catmull_rom_3d(ctrl, samples_per_seg=10):
    pts = [Vector(p) for p in ctrl]
    ext = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        steps = samples_per_seg if i < len(ext) - 3 else samples_per_seg + 1
        for s in range(steps):
            t = s / samples_per_seg
            t2, t3 = t * t, t * t * t
            pos = 0.5 * (
                (2 * p1)
                + (-p0 + p2) * t
                + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
            )
            out.append(pos)
    return out


def bezier_2d(p0, p1, p2, p3, steps=14):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0]
        y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1]
        pts.append((x, y))
    return pts


def _make_obj(name, bm, pos=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_raw")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = Matrix.Translation(Vector(pos)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    if mat is not None:
        mesh.materials.append(mat)
    return obj


def _apply_bevel(bm, offset, segments=2):
    if offset <= 0 or not bm.edges:
        return
    bmesh.ops.bevel(
        bm,
        geom=list(bm.edges),
        offset=offset,
        offset_type="OFFSET",
        segments=segments,
        profile=0.5,
        affect="EDGES",
        clamp_overlap=True,
    )
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)


def make_beveled_box(name, sx, sy, sz, pos=(0, 0, 0), rot=(0, 0, 0), bevel=0.005, segs=2, mat=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    _apply_bevel(bm, bevel, segs)
    return _make_obj(name, bm, pos, rot, mat)


def make_beveled_prism(name, pts_2d, depth, axis="Y", pos=(0, 0, 0), rot=(0, 0, 0), bevel=0.005, segs=2, mat=None):
    bm = bmesh.new()
    verts = []
    for px, py in pts_2d:
        if axis == "Z":
            verts.append(bm.verts.new((px, py, -depth * 0.5)))
        elif axis == "Y":
            verts.append(bm.verts.new((px, -depth * 0.5, py)))
        else:
            verts.append(bm.verts.new((-depth * 0.5, px, py)))
    face = bm.faces.new(verts)
    ret = bmesh.ops.extrude_face_region(bm, geom=[face])
    ext_verts = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]
    vec = (0, 0, depth) if axis == "Z" else ((0, depth, 0) if axis == "Y" else (depth, 0, 0))
    bmesh.ops.translate(bm, verts=ext_verts, vec=vec)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _apply_bevel(bm, bevel, segs)
    return _make_obj(name, bm, pos, rot, mat)


def _flute_groove_profile(ang, flutes, depth, fillet_ratio=0.30):
    """Architectural concave U-channel flutes separated by flat cylindrical fillets."""
    cycle = (ang / math.tau * flutes) % 1.0
    if cycle < fillet_ratio:
        return 0.0
    t = (cycle - fillet_ratio) / (1.0 - fillet_ratio)
    return -depth * math.sin(math.pi * t)


def make_concave_fluted_lathe(
    name,
    profile_rz,
    segs=144,
    pos=(0, 0, 0),
    rot=(0, 0, 0),
    flutes=0,
    flute_depth=0.0,
    flute_z_range=None,
    fillet_ratio=0.30,
    mat=None,
):
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        if r < 1e-4:
            rings.append(("pole", z))
            continue
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.tau
            rr = r
            if flutes > 0 and flute_z_range is not None:
                z0, z1 = flute_z_range
                if z0 < z < z1 and z1 > z0:
                    u = (z - z0) / (z1 - z0)
                    # Smoothstep arch at top & bottom ends so flutes terminate softly
                    fade_z = min(1.0, min(u, 1.0 - u) / 0.14)
                    fade_z = fade_z * fade_z * (3.0 - 2.0 * fade_z)
                    rr = max(0.002, r + _flute_groove_profile(ang, flutes, flute_depth * fade_z, fillet_ratio))
            ring.append(bm.verts.new((math.cos(ang) * rr, math.sin(ang) * rr, z)))
        rings.append(("ring", ring))

    prev_kind, prev_data = rings[0]
    for kind, data in rings[1:]:
        if prev_kind == "pole" and kind == "ring":
            pole = bm.verts.new((0, 0, prev_data))
            for s in range(segs):
                bm.faces.new((pole, data[(s + 1) % segs], data[s]))
        elif prev_kind == "ring" and kind == "pole":
            pole = bm.verts.new((0, 0, data))
            for s in range(segs):
                bm.faces.new((prev_data[s], prev_data[(s + 1) % segs], pole))
        elif prev_kind == "ring" and kind == "ring":
            for s in range(segs):
                s1 = (s + 1) % segs
                bm.faces.new((prev_data[s], prev_data[s1], data[s1], data[s]))
        prev_kind, prev_data = kind, data

    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)
    obj = _make_obj(name, bm, pos, rot, mat)
    obj["uv_mode"] = "lathe"
    return obj


def make_torus(name, major_r, minor_r, maj_segs=48, min_segs=14, pos=(0, 0, 0), rot=(0, 0, 0), arc=math.tau, mat=None):
    bm = bmesh.new()
    closed = abs(arc - math.tau) < 1e-4
    steps = maj_segs if closed else maj_segs + 1
    rings = []
    for i in range(steps):
        u = (i / maj_segs) * arc
        cu, su = math.cos(u), math.sin(u)
        center = Vector((cu * major_r, su * major_r, 0.0))
        rad_dir = Vector((cu, su, 0.0))
        up_dir = Vector((0.0, 0.0, 1.0))
        ring = []
        for j in range(min_segs):
            v = (j / min_segs) * math.tau
            ring.append(bm.verts.new(center + rad_dir * (math.cos(v) * minor_r) + up_dir * (math.sin(v) * minor_r)))
        rings.append(ring)

    limit = len(rings) if closed else len(rings) - 1
    for i in range(limit):
        r0 = rings[i]
        r1 = rings[(i + 1) % len(rings)]
        for j in range(min_segs):
            j1 = (j + 1) % min_segs
            bm.faces.new((r0[j], r1[j], r1[j1], r0[j1]))
    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(list(rings[-1]))
    return _make_obj(name, bm, pos, rot, mat)


def make_tube(name, points, radii, segs=14, cap_ends=True, pos=(0, 0, 0), rot=(0, 0, 0), mat=None):
    pts = [Vector(p) for p in points]
    if isinstance(radii, (int, float)):
        rads = [float(radii)] * len(pts)
    elif len(radii) == len(pts):
        rads = [float(r) for r in radii]
    else:
        rads = [float(r) for r in np.interp(np.linspace(0.0, 1.0, len(pts)), np.linspace(0.0, 1.0, len(radii)), radii)]
    bm = bmesh.new()
    rings = []
    tangent = (pts[1] - pts[0]).normalized()
    ref = Vector((0, 1, 0)) if abs(tangent.y) < 0.85 else Vector((1, 0, 0))
    normal = tangent.cross(ref).normalized()
    binorm = tangent.cross(normal).normalized()

    for idx, p in enumerate(pts):
        if idx == 0:
            t_cur = (pts[1] - pts[0]).normalized()
        elif idx == len(pts) - 1:
            t_cur = (pts[-1] - pts[-2]).normalized()
        else:
            t_cur = (pts[idx + 1] - pts[idx - 1]).normalized()
        normal = (tangent.rotation_difference(t_cur) @ normal).normalized()
        binorm = t_cur.cross(normal).normalized()
        tangent = t_cur
        r = rads[idx]
        ring = []
        for s in range(segs):
            a = (s / segs) * math.tau
            ring.append(bm.verts.new(p + normal * (math.cos(a) * r) + binorm * (math.sin(a) * r)))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segs):
            s1 = (s + 1) % segs
            bm.faces.new((r0[s], r1[s], r1[s1], r0[s1]))
    if cap_ends:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(list(rings[-1]))
    return _make_obj(name, bm, pos, rot, mat)


def make_uv_sphere(name, r, segs=24, rings=16, scale=(1, 1, 1), pos=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return _make_obj(name, bm, pos, rot, mat)


def make_cylinder(name, r1, r2, depth, segs=32, pos=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    return _make_obj(name, bm, pos, rot, mat)


def apply_box_uv(mesh, scale=1.8):
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            co = verts[mesh.loops[li].vertex_index].co
            if ay >= ax and ay >= az:
                u, v = co.x * scale + 0.5, co.z * scale + 0.5
            elif ax >= ay and ax >= az:
                u, v = co.y * scale + 0.5, co.z * scale + 0.5
            else:
                u, v = co.x * scale + 0.5, co.y * scale + 0.5
            uv_layer[li].uv = (u, v)


def apply_world_uvs(obj, scale=1.8):
    """UVs in world metres so every part of a product shares one texel density.

    Objects tagged uv_mode="lathe" get a cylindrical wrap on their walls, because a
    box projection on a round surface leaves a hard texture seam every 90 degrees.
    The wrap count is rounded to a whole number so the tileable texture closes
    seamlessly where the angle jumps from +pi to -pi. Near-horizontal faces (lids,
    table tops, bowl floors) keep a planar projection to avoid a pinch at the axis.
    """
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv = mesh.uv_layers.active.data
    mw = obj.matrix_world
    nrm_mat = mw.to_3x3().inverted_safe().transposed()
    wco = [mw @ v.co for v in mesh.vertices]
    is_lathe = obj.get("uv_mode") == "lathe"
    if is_lathe:
        axis = mw.translation
        r_max = max((math.hypot(c.x - axis.x, c.y - axis.y) for c in wco), default=0.01)
        repeats = max(1, round(math.tau * r_max * scale))

    for poly in mesh.polygons:
        n = (nrm_mat @ poly.normal).normalized()
        loops = list(poly.loop_indices)
        if is_lathe and abs(n.z) < 0.72:
            angs = []
            for li in loops:
                c = wco[mesh.loops[li].vertex_index]
                angs.append(math.atan2(c.y - axis.y, c.x - axis.x))
            ref = angs[0]
            for k in range(len(angs)):
                while angs[k] - ref > math.pi:
                    angs[k] -= math.tau
                while angs[k] - ref < -math.pi:
                    angs[k] += math.tau
            for li, a in zip(loops, angs):
                c = wco[mesh.loops[li].vertex_index]
                uv[li].uv = (a / math.tau * repeats, c.z * scale + 0.5)
            continue
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in loops:
            c = wco[mesh.loops[li].vertex_index]
            if ay >= ax and ay >= az:
                uv[li].uv = (c.x * scale + 0.5, c.z * scale + 0.5)
            elif ax >= ay and ax >= az:
                uv[li].uv = (c.y * scale + 0.5, c.z * scale + 0.5)
            else:
                uv[li].uv = (c.x * scale + 0.5, c.y * scale + 0.5)


def apply_weighted_normals(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()
    mod = obj.modifiers.new("WN", "WEIGHTED_NORMAL")
    mod.keep_sharp = True
    mod.weight = 50
    bpy.ops.object.modifier_apply(modifier="WN")


def voxel_remesh_merge(objs, voxel_size=0.0042, smooth_iters=6, decimate_ratio=0.55, mat=None):
    """Join overlapping sculptural parts via Voxel Remesh so limbs fuse seamlessly without ball-joint seams."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    merged = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    merged.data.remesh_voxel_size = voxel_size
    merged.data.use_remesh_preserve_volume = True
    bpy.ops.object.voxel_remesh()

    smod = merged.modifiers.new("Smooth", "SMOOTH")
    smod.factor = 0.55
    smod.iterations = smooth_iters
    bpy.ops.object.modifier_apply(modifier="Smooth")

    if decimate_ratio < 0.99:
        dmod = merged.modifiers.new("Decimate", "DECIMATE")
        dmod.ratio = decimate_ratio
        bpy.ops.object.modifier_apply(modifier="Decimate")

    if mat is not None:
        merged.data.materials.clear()
        merged.data.materials.append(mat)
    return merged


def _join_node_group(node_name, parts):
    if not parts:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = node_name
    joined.data.name = node_name + "_mesh"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return joined


def finalize_save_export(
    product_id,
    glb_name,
    node_groups,
    target_dim_cm,
    uv_scale=1.8,
    weighted_normal_nodes=(),
    angle_smooth_nodes=(),
    skip_uv_nodes=(),
    skip_recalc_nodes=(),
    default_angle_deg=38,
):
    """Join parts per node, enforce exact WxDxH (cm) bounds, bake UVs/normals, save .blend & export .glb."""
    bpy.context.view_layer.update()
    for node_name, objs in node_groups.items():
        if node_name in skip_uv_nodes:
            continue
        for o in objs:
            apply_world_uvs(o, scale=uv_scale)

    joined = {}
    for node_name, objs in node_groups.items():
        if not objs:
            continue
        obj = _join_node_group(node_name, objs)
        if obj is not None:
            joined[node_name] = obj

    # Compute raw combined world bounds (Blender X=W, Y=D, Z=H)
    xs, ys, zs = [], [], []
    for obj in joined.values():
        for v in obj.data.vertices:
            xs.append(v.co.x)
            ys.append(v.co.y)
            zs.append(v.co.z)
    raw_w = max(1e-5, max(xs) - min(xs))
    raw_d = max(1e-5, max(ys) - min(ys))
    raw_h = max(1e-5, max(zs) - min(zs))
    tw, td, th = [dim / 100.0 for dim in target_dim_cm]
    sx, sy, sz = tw / raw_w, td / raw_d, th / raw_h
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))
    mz = min(zs)

    for node_name, obj in joined.items():
        mesh = obj.data
        for v in mesh.vertices:
            v.co.x = (v.co.x - cx) * sx
            v.co.y = (v.co.y - cy) * sy
            v.co.z = (v.co.z - mz) * sz
        mesh.update()

        if node_name not in skip_recalc_nodes:
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(mesh)
            bm.free()

        if node_name in weighted_normal_nodes:
            apply_weighted_normals(obj)
        elif node_name not in skip_recalc_nodes:
            deg = angle_smooth_nodes.get(node_name, default_angle_deg) if isinstance(angle_smooth_nodes, dict) else default_angle_deg
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))

    bpy.ops.file.pack_all()

    for bdir in (os.path.join(SHOWROOM_ROOT, "blender"), os.path.join(LEGACY_ROOT, "blender")):
        os.makedirs(bdir, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(bdir, f"{product_id}.blend"))

    bpy.ops.object.select_all(action="SELECT")
    out_paths = [os.path.join(SHOWROOM_ROOT, "assets", "models", glb_name)]
    if glb_name in LEGACY_GLB_NAMES:
        out_paths.append(os.path.join(LEGACY_ROOT, "assets", "models", glb_name))

    for out_p in out_paths:
        os.makedirs(os.path.dirname(out_p), exist_ok=True)
        bpy.ops.export_scene.gltf(
            filepath=out_p,
            export_format="GLB",
            export_yup=True,
            export_normals=True,
            export_texcoords=True,
            export_materials="EXPORT",
            export_image_format="JPEG",
            export_jpeg_quality=90,
            export_draco_mesh_compression_enable=False,
        )
    kb = os.path.getsize(out_paths[0]) // 1024
    print(
        f"BUILT {glb_name:24s} ({kb:4d} KB) dim={target_dim_cm[0]}x{target_dim_cm[1]}x{target_dim_cm[2]}cm "
        f"fit-scale=({sx:.3f}, {sy:.3f}, {sz:.3f})"
    )
