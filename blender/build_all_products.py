"""Build all 17 showroom products as standalone PBR-baked GLBs + .blend sources."""

import math
import os
import sys
import bmesh
import bpy
from mathutils import Vector, Matrix, Euler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from pbr_lib import (
    clear_scene,
    create_pbr_material,
    eval_catmull_2d,
    catmull_rom_3d,
    bezier_2d,
    make_beveled_box,
    make_beveled_prism,
    make_concave_fluted_lathe,
    make_torus,
    make_tube,
    make_uv_sphere,
    make_cylinder,
    voxel_remesh_merge,
    finalize_save_export,
)


def _apply_xform(obj, pos=(0, 0, 0), rot=(0, 0, 0)):
    obj.matrix_world = (
        Matrix.Translation(Vector(pos)) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ obj.matrix_world
    )
    return obj


# ==============================================================================
# B-01 · 1. Coffee Table Monolit (120 x 70 x 42 cm)
# ==============================================================================
def build_coffee_table():
    clear_scene()
    m_kawi = create_pbr_material("KawiAgungMarble", "kawi-agung")
    m_trav = create_pbr_material("TravertinePedestal", "travertine-warm")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")

    # Oval-pill stadium tabletop outline
    pts = []
    hw, hd = 0.27, 0.35
    for i in range(25):
        a = -math.pi * 0.5 + (i / 24) * math.pi
        pts.append((hw + math.cos(a) * hd, math.sin(a) * hd))
    for i in range(25):
        a = math.pi * 0.5 + (i / 24) * math.pi
        pts.append((-hw + math.cos(a) * hd, math.sin(a) * hd))

    tabletop = [make_beveled_prism("top", pts, 0.044, axis="Z", pos=(0, 0, 0.398), bevel=0.008, segs=3, mat=m_kawi)]

    # Twin oval fluted travertine pedestals + dark/travertine recessed shadow-gap neck
    base_parts = []
    brass_parts = []
    for sx in (-0.27, 0.27):
        ped = make_concave_fluted_lathe(
            f"ped_{sx}",
            eval_catmull_2d([(0.001, 0.014), (0.148, 0.014), (0.150, 0.036), (0.146, 0.340), (0.142, 0.362), (0.001, 0.362)], 2),
            segs=144, flutes=24, flute_depth=0.006, flute_z_range=(0.038, 0.336), pos=(sx, 0, 0), mat=m_trav
        )
        ped.scale = (1.0, 1.38, 1.0)
        base_parts.append(ped)

        # Recessed 8mm shadow-reveal neck between pedestal and tabletop
        neck = make_cylinder(f"neck_{sx}", 0.128, 0.128, 0.014, segs=48, pos=(sx, 0, 0.369), mat=m_trav)
        neck.scale = (1.0, 1.36, 1.0)
        base_parts.append(neck)

        foot = make_cylinder(f"foot_{sx}", 0.154, 0.152, 0.014, segs=56, pos=(sx, 0, 0.007), mat=m_brass)
        foot.scale = (1.0, 1.38, 1.0)
        brass_parts.append(foot)

        trim = make_cylinder(f"collar_{sx}", 0.144, 0.144, 0.006, segs=56, pos=(sx, 0, 0.363), mat=m_brass)
        trim.scale = (1.0, 1.38, 1.0)
        brass_parts.append(trim)

    # Connecting bottom plinth stretcher slab
    base_parts.append(make_beveled_box("stretcher", 0.56, 0.22, 0.022, pos=(0, 0, 0.016), bevel=0.004, segs=2, mat=m_trav))

    finalize_save_export(
        "coffee-table", "coffee-table.glb",
        {"tabletop": tabletop, "base_frame": base_parts, "brass_inlay": brass_parts},
        (120, 70, 42), uv_scale=1.35, weighted_normal_nodes={"tabletop"},
    )


# ==============================================================================
# B-01 · 2. Lampu Backlit Onyx (24 x 24 x 44 cm)
# ==============================================================================
def build_lampu_onyx():
    clear_scene()
    m_onyx = create_pbr_material("HoneyOnyxStone", "onyx-madu")
    m_brass = create_pbr_material("LampBronze", "brushed-brass")
    m_core = create_pbr_material("WarmBulbCore", "emissive-core")

    # 192-seg concave fluted onyx drum with solid rounded bullnose rims + top frosted diffuser lid
    prof = eval_catmull_2d([
        (0.088, 0.068), (0.118, 0.072), (0.120, 0.095), (0.118, 0.388),
        (0.120, 0.415), (0.112, 0.432), (0.098, 0.434), (0.094, 0.415),
        (0.096, 0.085), (0.001, 0.085),
    ], 2)
    drum = make_concave_fluted_lathe(
        "onyx_drum", prof, segs=192, flutes=24, flute_depth=0.0055,
        flute_z_range=(0.098, 0.392), mat=m_onyx,
    )
    # Frosted top diffuser cap covering open top cleanly
    cap = make_concave_fluted_lathe(
        "diffuser_cap",
        eval_catmull_2d([(0.001, 0.438), (0.082, 0.436), (0.096, 0.426), (0.096, 0.418), (0.001, 0.420)], 2),
        segs=64, mat=m_onyx,
    )

    metal = [
        make_concave_fluted_lathe(
            "bronze_base",
            eval_catmull_2d([(0.001, 0.0), (0.118, 0.0), (0.118, 0.022), (0.106, 0.045), (0.098, 0.068), (0.001, 0.068)], 2),
            segs=64, mat=m_brass,
        ),
        make_torus("top_baffle", 0.096, 0.0045, maj_segs=56, min_segs=12, pos=(0, 0, 0.425), mat=m_brass),
        make_cylinder("socket", 0.026, 0.028, 0.055, segs=24, pos=(0, 0, 0.112), mat=m_brass),
    ]
    core = [make_uv_sphere("bulb", 0.036, segs=24, rings=16, scale=(1.0, 1.0, 1.45), pos=(0, 0, 0.191), mat=m_core)]

    finalize_save_export(
        "lampu-onyx", "lampu-onyx.glb",
        {"onyx_body": [drum, cap], "lamp_base_metal": metal, "inner_core": core},
        (24, 24, 44), uv_scale=1.6,
    )


# ==============================================================================
# B-01 · 3. Side Table Beralur (44 x 44 x 52 cm)
# ==============================================================================
def build_side_table():
    clear_scene()
    m_car = create_pbr_material("CarraraMarble", "carrara")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")

    sec = [make_concave_fluted_lathe("plinth", eval_catmull_2d([(0.001, 0.0), (0.170, 0.0), (0.172, 0.040), (0.162, 0.048), (0.001, 0.048)], 2), segs=64, mat=m_car)]
    # 144-seg concave U-fluted drum with clean astragal collar terminating flutes smoothly
    drum = make_concave_fluted_lathe(
        "drum",
        eval_catmull_2d([(0.001, 0.048), (0.164, 0.048), (0.166, 0.072), (0.166, 0.428), (0.160, 0.448), (0.001, 0.448)], 2),
        segs=144, flutes=24, flute_depth=0.0065, flute_z_range=(0.072, 0.422), mat=m_car,
    )
    astragal = make_torus("astragal", 0.164, 0.007, maj_segs=64, min_segs=14, pos=(0, 0, 0.446), mat=m_car)
    top = make_concave_fluted_lathe(
        "top",
        eval_catmull_2d([(0.001, 0.468), (0.208, 0.468), (0.220, 0.482), (0.220, 0.506), (0.208, 0.520), (0.001, 0.520)], 2),
        segs=72, mat=m_car,
    )
    brass = [
        make_cylinder("reveal_collar", 0.170, 0.170, 0.018, segs=64, pos=(0, 0, 0.459), mat=m_brass),
        make_torus("foot_ring", 0.172, 0.004, maj_segs=64, min_segs=12, pos=(0, 0, 0.048), mat=m_brass),
    ]
    finalize_save_export(
        "side-table", "side-table.glb",
        {"secondary_stone": sec, "main_stone": [drum, astragal, top], "accent_metal": brass},
        (44, 44, 52), uv_scale=1.5, weighted_normal_nodes={"top"},
    )


# ==============================================================================
# B-01 · 4. Lantai & Slab Marmer Bookmatch (120 x 40 x 135 cm)
# ==============================================================================
def build_lantai_marmer():
    clear_scene()
    m_kawi = create_pbr_material("KawiAgungMarble", "kawi-agung")
    m_steel = create_pbr_material("MatteBlackSteel", "matte-black-steel")
    tilt = -0.155  # Lean slightly back, kept strictly <= 40 cm total depth

    sec = [make_beveled_box("platform", 1.20, 0.40, 0.055, pos=(0, 0, 0.0275), bevel=0.006, segs=2, mat=m_kawi)]

    metal = []
    for x in (-0.48, 0.0, 0.48):
        metal.append(make_beveled_box(f"upright_{x}", 0.032, 0.032, 1.24, pos=(x, 0.075, 0.675), rot=(tilt, 0, 0), bevel=0.003, segs=1, mat=m_steel))
    for x in (-0.48, 0.48):
        metal.append(make_beveled_box(f"brace_{x}", 0.026, 0.026, 0.48, pos=(x, 0.138, 0.28), rot=(0.48, 0, 0), bevel=0.002, segs=1, mat=m_steel))
        metal.append(make_beveled_box(f"gusset_{x}", 0.040, 0.055, 0.060, pos=(x, 0.145, 0.082), bevel=0.003, segs=1, mat=m_steel))
    metal.append(make_beveled_box("top_clamp", 1.04, 0.044, 0.034, pos=(0, 0.165, 1.285), rot=(tilt, 0, 0), bevel=0.003, segs=1, mat=m_steel))
    metal.append(make_beveled_box("mid_tie", 1.00, 0.024, 0.024, pos=(0, 0.105, 0.70), rot=(tilt, 0, 0), bevel=0.002, segs=1, mat=m_steel))
    metal.append(make_beveled_box("front_rail", 1.14, 0.022, 0.028, pos=(0, -0.022, 0.068), bevel=0.003, segs=1, mat=m_steel))
    for x in (-0.36, -0.12, 0.12, 0.36):
        metal.append(make_beveled_box(f"tile_div_{x}", 0.012, 0.14, 0.032, pos=(x, -0.105, 0.068), bevel=0.002, segs=1, mat=m_steel))

    main = [
        make_beveled_box("slab_L", 0.54, 0.026, 1.20, pos=(-0.285, 0.045, 0.665), rot=(tilt, 0, 0), bevel=0.004, segs=2, mat=m_kawi),
        make_beveled_box("slab_R", 0.54, 0.026, 1.20, pos=(0.285, 0.045, 0.665), rot=(tilt, 0, 0), bevel=0.004, segs=2, mat=m_kawi),
    ]
    for idx, (tx, ty, rz) in enumerate(((-0.24, -0.110, 0.04), (0.0, -0.115, 0.0), (0.24, -0.110, -0.04))):
        main.append(make_beveled_box(f"tile_{idx}", 0.21, 0.17, 0.022, pos=(tx, ty, 0.066), rot=(0, 0, rz), bevel=0.003, segs=2, mat=m_kawi))

    finalize_save_export(
        "lantai-marmer", "lantai-marmer.glb",
        {"secondary_stone": sec, "main_stone": main, "accent_metal": metal},
        (120, 40, 135), uv_scale=1.4, weighted_normal_nodes={"secondary_stone", "main_stone", "accent_metal"},
    )


# ==============================================================================
# B-02 · 5. Wastafel Batu Alam (78 x 52 x 86 cm)
# ==============================================================================
def build_wastafel():
    clear_scene()
    m_basin = create_pbr_material("RiverKawiBasin", "carved-marble")
    m_walnut = create_pbr_material("WalnutVanity", "walnut-cabinet")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")

    # Organic river-stone vessel basin
    bm = bmesh.new()
    segs_r, rings_z = 64, 18
    grid = []
    # Smooth outer & inner cup profile
    profile = [
        (0.001, 0.625), (0.14, 0.625), (0.23, 0.642), (0.275, 0.695),
        (0.285, 0.755), (0.276, 0.775), (0.254, 0.772), (0.238, 0.705),
        (0.18, 0.652), (0.001, 0.646),
    ]
    for iz, (r, z) in enumerate(profile):
        if r < 0.01:
            grid.append(("pole", z))
            continue
        ring = []
        for s in range(segs_r):
            ang = (s / segs_r) * math.tau
            sx = r * 1.05
            sy = r * 0.72
            bump = 1.0 + (0.045 * math.sin(ang * 3 + z * 8) + 0.022 * math.cos(ang * 5)) * (1.0 if iz <= 5 else 0.25)
            z_off = 0.004 * math.sin(ang * 4 + 0.8) if iz in (4, 5, 6) else 0.0
            ring.append(bm.verts.new((math.cos(ang) * sx * bump, math.sin(ang) * sy * bump, z + z_off)))
        grid.append(("ring", ring))
    prev_k, prev_d = grid[0]
    for k, d in grid[1:]:
        if prev_k == "pole" and k == "ring":
            p = bm.verts.new((0, 0, prev_d))
            for s in range(segs_r):
                bm.faces.new((p, d[(s + 1) % segs_r], d[s]))
        elif prev_k == "ring" and k == "pole":
            p = bm.verts.new((0, 0, d))
            for s in range(segs_r):
                bm.faces.new((prev_d[s], prev_d[(s + 1) % segs_r], p))
        else:
            for s in range(segs_r):
                s1 = (s + 1) % segs_r
                bm.faces.new((prev_d[s], prev_d[s1], d[s1], d[s]))
        prev_k, prev_d = k, d
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new("basin_raw")
    bm.to_mesh(m); bm.free()
    basin = bpy.data.objects.new("basin", m)
    bpy.context.scene.collection.objects.link(basin)
    # Countertop top face is z 0.622; dropping the basin 4 mm seats its foot on it.
    _apply_xform(basin, (0, -0.035, -0.004))
    m.materials.append(m_basin)

    # Warm walnut architectural vanity: recessed toe-kick, overhanging top, twin doors + wraparound recessed slats
    vanity = [
        make_beveled_box("toe_kick", 0.70, 0.44, 0.06, pos=(0, 0.015, 0.03), bevel=0.003, segs=1, mat=m_walnut),
        make_beveled_box("carcass", 0.72, 0.46, 0.50, pos=(0, 0.005, 0.31), bevel=0.004, segs=1, mat=m_walnut),
        make_beveled_box("countertop", 0.78, 0.52, 0.042, pos=(0, 0, 0.601), bevel=0.006, segs=2, mat=m_walnut),
        # Twin front doors with 4mm shadow gap between them
        make_beveled_box("door_L", 0.354, 0.022, 0.48, pos=(-0.180, -0.232, 0.315), bevel=0.003, segs=2, mat=m_walnut),
        make_beveled_box("door_R", 0.354, 0.022, 0.48, pos=(0.180, -0.232, 0.315), bevel=0.003, segs=2, mat=m_walnut),
    ]
    # Vertical slats recessed 14mm inside countertop perimeter on front AND both sides
    for i in range(15):
        sx = -0.32 + i * (0.64 / 14)
        if abs(sx) > 0.016:
            vanity.append(make_beveled_box(f"slat_f_{i}", 0.014, 0.009, 0.46, pos=(sx, -0.244, 0.315), bevel=0.0015, segs=1, mat=m_walnut))
    for side in (-1, 1):
        for j in range(9):
            sy = -0.20 + j * (0.40 / 8)
            vanity.append(make_beveled_box(f"slat_s_{side}_{j}", 0.009, 0.014, 0.46, pos=(side * 0.362, sy, 0.315), bevel=0.0015, segs=1, mat=m_walnut))

    # Gooseneck faucet + lever + twin cabinet door brass pulls
    faucet = [
        make_cylinder("faucet_base", 0.024, 0.020, 0.016, segs=24, pos=(0, 0.215, 0.630), mat=m_brass),
        make_tube("spout", catmull_rom_3d([(0, 0.215, 0.635), (0, 0.215, 0.79), (0, 0.14, 0.855), (0, 0.045, 0.825), (0, 0.028, 0.795)], 8), 0.011, segs=14, mat=m_brass),
        make_cylinder("lever", 0.006, 0.005, 0.058, segs=12, pos=(0.032, 0.215, 0.672), rot=(0, 1.35, 0), mat=m_brass),
        # Twin vertical door pulls
        make_beveled_box("pull_L", 0.010, 0.018, 0.16, pos=(-0.032, -0.251, 0.36), bevel=0.002, segs=1, mat=m_brass),
        make_beveled_box("pull_R", 0.010, 0.018, 0.16, pos=(0.032, -0.251, 0.36), bevel=0.002, segs=1, mat=m_brass),
    ]
    drain = [
        make_cylinder("drain_flange", 0.034, 0.034, 0.008, segs=28, pos=(0, -0.035, 0.644), mat=m_brass),
        make_cylinder("drain_cap", 0.020, 0.020, 0.010, segs=24, pos=(0, -0.035, 0.650), mat=m_brass),
    ]

    finalize_save_export(
        "wastafel-batu", "wastafel-batu.glb",
        {"basin_stone": [basin], "vanity_base": vanity, "faucet_metal": faucet, "drain_metal": drain},
        (78, 52, 86), uv_scale=1.6, weighted_normal_nodes={"vanity_base"},
    )


# ==============================================================================
# B-02 · 6. Cobek & Ulekan Batu Alam (34 x 34 x 14 cm)
# ==============================================================================
def build_cobek_lumpang():
    clear_scene()
    m_volc = create_pbr_material("VolcanicAndesite", "volcanic-andesite")

    # Smooth continuous curved mortar profile + chiseled stone outer displacement & organic rim
    prof = eval_catmull_2d([
        (0.001, 0.004), (0.092, 0.004), (0.114, 0.002), (0.140, 0.018),
        (0.162, 0.052), (0.171, 0.090), (0.164, 0.114), (0.146, 0.118),
        (0.132, 0.104), (0.112, 0.062), (0.072, 0.036), (0.001, 0.026),
    ], 3)
    bowl = make_concave_fluted_lathe("cobek", prof, segs=72, mat=m_volc)
    mesh = bowl.data
    for v in mesh.vertices:
        r = math.hypot(v.co.x, v.co.y)
        ang = math.atan2(v.co.y, v.co.x)
        # Displace outer walls (large r, outside inner well) & gentle hand-hewn rim irregularity
        if r > 0.132 and v.co.z > 0.012:
            bump = 0.0024 * math.sin(ang * 7 + v.co.z * 55) + 0.0016 * math.cos(ang * 13 - v.co.z * 85)
            v.co.x += (v.co.x / r) * bump
            v.co.y += (v.co.y / r) * bump
        if v.co.z > 0.095:
            v.co.z += 0.0022 * math.sin(ang * 5 + 0.4) + 0.0012 * math.cos(ang * 9)
    mesh.update()

    spine = catmull_rom_3d(
        [(-0.048, -0.016, 0.054), (-0.010, -0.006, 0.064), (0.032, 0.010, 0.088), (0.086, 0.030, 0.128)], 8
    )
    rads = [0.029 if i < len(spine) // 3 else (0.021 + 0.003 * (i / len(spine))) for i in range(len(spine))]
    rads[0] *= 0.68
    rads[-1] *= 0.72
    pestle = make_tube("ulekan", spine, rads, segs=22, mat=m_volc)

    finalize_save_export(
        "cobek-lumpang", "cobek-lumpang.glb", {"main_stone": [bowl, pestle]}, (34, 34, 14), uv_scale=1.9
    )


# ==============================================================================
# B-02 · 7. Talenan & Serving Board Marmer (42 x 28 x 3 cm, NO floating disc!)
# ==============================================================================
def build_talenan_marmer():
    clear_scene()
    m_car = create_pbr_material("CarraraMarble", "carrara")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")

    # Board body + perimeter recessed juice groove via stepped inner face inset + handle with brass grommet
    main = [
        make_beveled_box("board_base", 0.30, 0.275, 0.022, pos=(-0.055, 0, 0.013), bevel=0.005, segs=3, mat=m_car),
        # Raised inner cutting island creating crisp recessed perimeter juice groove channel
        make_beveled_box("inner_deck", 0.252, 0.228, 0.004, pos=(-0.055, 0, 0.0245), bevel=0.002, segs=2, mat=m_car),
    ]
    # Pierced handle connected cleanly to right end
    bm = bmesh.new()
    r_in, r_out, h_segs = 0.011, 0.026, 28
    b_in, b_out, t_in, t_out = [], [], [], []
    for i in range(h_segs):
        a = (i / h_segs) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        xo = ca * r_out if ca >= 0 else ca * r_out * 3.1
        b_in.append(bm.verts.new((0.172 + ca * r_in, sa * r_in, 0.004)))
        b_out.append(bm.verts.new((0.172 + xo, sa * r_out, 0.004)))
        t_in.append(bm.verts.new((0.172 + ca * r_in, sa * r_in, 0.024)))
        t_out.append(bm.verts.new((0.172 + xo, sa * r_out, 0.024)))
    for i in range(h_segs):
        i1 = (i + 1) % h_segs
        bm.faces.new((b_out[i], b_out[i1], b_in[i1], b_in[i]))
        bm.faces.new((t_in[i], t_in[i1], t_out[i1], t_out[i]))
        bm.faces.new((t_out[i], t_out[i1], b_out[i1], b_out[i]))
        bm.faces.new((b_in[i], b_in[i1], t_in[i1], t_in[i]))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.0025, segments=2, affect="EDGES", clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    hm = bpy.data.meshes.new("handle_raw"); bm.to_mesh(hm); bm.free()
    hobj = bpy.data.objects.new("handle", hm); bpy.context.scene.collection.objects.link(hobj)
    hm.materials.append(m_car)
    main.append(hobj)

    brass = [
        make_beveled_box("inlay_1", 0.010, 0.276, 0.024, pos=(0.045, 0, 0.013), bevel=0.001, segs=1, mat=m_brass),
        make_beveled_box("inlay_2", 0.005, 0.276, 0.024, pos=(0.062, 0, 0.013), bevel=0.0008, segs=1, mat=m_brass),
        make_torus("hole_grommet", 0.0115, 0.0025, maj_segs=28, min_segs=10, pos=(0.172, 0, 0.024), mat=m_brass),
        # Flat brass hanging loop lying neatly on the counter plane (z <= 0.03 m!)
        make_torus("hang_ring", 0.015, 0.0026, maj_segs=28, min_segs=10, pos=(0.194, 0, 0.014), mat=m_brass),
    ]
    finalize_save_export(
        "talenan-marmer", "talenan-marmer.glb", {"main_stone": main, "accent_metal": brass},
        (42, 28, 3), uv_scale=1.6, weighted_normal_nodes={"main_stone"},
    )


# ==============================================================================
# B-02 · 8. Mortar & Wadah Bumbu Marmer (18 x 18 x 20 cm)
# ==============================================================================
def build_wadah_bumbu():
    clear_scene()
    m_kawi = create_pbr_material("KawiAgungMarble", "kawi-agung")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")

    jar = make_concave_fluted_lathe(
        "jar",
        eval_catmull_2d([
            (0.001, 0.0), (0.066, 0.0), (0.072, 0.012), (0.088, 0.048),
            (0.088, 0.118), (0.076, 0.144), (0.068, 0.148), (0.062, 0.138),
            (0.062, 0.042), (0.001, 0.034),
        ], 3),
        segs=72, mat=m_kawi,
    )
    lid = make_concave_fluted_lathe(
        "lid",
        eval_catmull_2d([(0.001, 0.136), (0.059, 0.136), (0.059, 0.146), (0.080, 0.146), (0.082, 0.156), (0.064, 0.174), (0.024, 0.181), (0.001, 0.182)], 3),
        segs=72, mat=m_kawi,
    )
    knob = make_concave_fluted_lathe(
        "knob",
        eval_catmull_2d([(0.001, 0.180), (0.016, 0.180), (0.008, 0.190), (0.015, 0.198), (0.014, 0.205), (0.001, 0.207)], 2),
        segs=48, mat=m_brass,
    )
    collar = make_torus("collar", 0.077, 0.0036, maj_segs=64, min_segs=12, pos=(0, 0, 0.144), mat=m_brass)

    finalize_save_export(
        "wadah-bumbu", "wadah-bumbu.glb", {"main_stone": [jar, lid], "accent_metal": [knob, collar]},
        (18, 18, 20), uv_scale=1.9,
    )


# ==============================================================================
# B-03 · 9. Guci Onyx Klasik Tulungagung (34 x 34 x 68 cm, ornate handles + lotus frieze)
# ==============================================================================
def build_guci_onyx():
    clear_scene()
    m_onyx = create_pbr_material("HoneyOnyxStone", "onyx-madu")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")
    m_core = create_pbr_material("WarmOnyxCore", "emissive-core")

    urn = make_concave_fluted_lathe(
        "urn",
        eval_catmull_2d([
            (0.001, 0.014), (0.090, 0.014), (0.084, 0.048), (0.114, 0.135),
            (0.162, 0.275), (0.168, 0.365), (0.144, 0.440), (0.082, 0.495),
            (0.068, 0.528), (0.088, 0.556), (0.092, 0.568), (0.074, 0.568),
            (0.064, 0.545), (0.058, 0.455), (0.001, 0.455),
        ], 4),
        segs=72, mat=m_onyx,
    )
    # Flush-seating lid with shoulder flange nesting cleanly over neck rim (zero gap!)
    lid = make_concave_fluted_lathe(
        "lid",
        eval_catmull_2d([
            (0.001, 0.556), (0.066, 0.556), (0.068, 0.567), (0.090, 0.567),
            (0.088, 0.582), (0.060, 0.612), (0.026, 0.626), (0.001, 0.628),
        ], 3),
        segs=64, mat=m_onyx,
    )

    main = [urn, lid]
    # Carved 24-petal shoulder lotus collar frieze around neck-shoulder transition
    for i in range(24):
        a = (i / 24) * math.tau
        main.append(
            make_uv_sphere(
                f"frieze_petal_{i}", 0.017, segs=12, rings=10, scale=(0.65, 0.36, 1.45),
                pos=(math.sin(a) * 0.116, -math.cos(a) * 0.116, 0.465),
                rot=(-0.58 * math.cos(a), -0.58 * math.sin(a), a), mat=m_onyx,
            )
        )
    # Twin sculpted S-scroll temple lug handles
    brass = [
        make_concave_fluted_lathe("foot_band", [(0.086, 0.0), (0.096, 0.0), (0.096, 0.016), (0.086, 0.016)], segs=56, mat=m_brass),
        make_torus("neck_collar", 0.071, 0.0055, maj_segs=56, min_segs=14, pos=(0, 0, 0.514), mat=m_brass),
        make_torus("lid_bead", 0.088, 0.0040, maj_segs=56, min_segs=12, pos=(0, 0, 0.568), mat=m_brass),
        make_concave_fluted_lathe(
            "finial",
            eval_catmull_2d([(0.001, 0.626), (0.022, 0.626), (0.011, 0.642), (0.020, 0.658), (0.012, 0.676), (0.001, 0.692)], 2),
            segs=40, mat=m_brass,
        ),
    ]
    for s in (-1, 1):
        handle_pts = catmull_rom_3d([(s * 0.082, 0, 0.514), (s * 0.145, 0, 0.500), (s * 0.168, 0, 0.440), (s * 0.152, 0, 0.390)], 7)
        main.append(make_tube(f"lug_{s}", handle_pts, [0.009, 0.012, 0.011, 0.009], segs=14, mat=m_onyx))
        brass.append(make_uv_sphere(f"lug_mount_{s}", 0.013, segs=14, rings=10, scale=(0.6, 1.0, 1.0), pos=(s * 0.154, 0, 0.390), mat=m_brass))

    core = [make_cylinder("core", 0.055, 0.055, 0.28, segs=24, pos=(0, 0, 0.30), mat=m_core)]
    finalize_save_export(
        "guci-onyx", "guci-onyx.glb", {"main_stone": main, "accent_metal": brass, "emissive_core": core},
        (34, 34, 68), uv_scale=1.5,
    )


# ==============================================================================
# B-03 · 10. Arca Padma Nusantara Marmer (30 x 26 x 64 cm — HERO SCULPT)
# ==============================================================================
def build_patung_arca():
    clear_scene()
    m_carved = create_pbr_material("CarvedKawiStone", "carved-marble")
    m_plinth = create_pbr_material("NeroPlinth", "nero-marquina")
    m_brass = create_pbr_material("SacredBrass", "brushed-brass")

    sec = [
        make_beveled_box("plinth_1", 0.30, 0.27, 0.046, pos=(0, 0, 0.023), bevel=0.005, segs=2, mat=m_plinth),
        make_beveled_box("plinth_2", 0.25, 0.24, 0.036, pos=(0, 0, 0.064), bevel=0.004, segs=2, mat=m_plinth),
    ]
    brass = [
        make_beveled_box("plinth_plate", 0.21, 0.16, 0.010, pos=(0, 0, 0.087), bevel=0.002, segs=1, mat=m_brass),
        # Inlaid on the face of front_relief_ring (same radius, front face at y 0.036).
        make_torus("halo_arc", 0.095, 0.0052, maj_segs=40, min_segs=12, pos=(0, 0.036, 0.428), rot=(1.5708, 0.14 * math.pi, 0), arc=math.pi * 1.28, mat=m_brass),
        make_torus("crown_collar", 0.037, 0.0042, maj_segs=32, min_segs=10, pos=(0, -0.012, 0.474), mat=m_brass),
        make_uv_sphere("sacred_orb", 0.017, segs=24, rings=14, pos=(0, -0.068, 0.264), mat=m_brass),
    ]

    # --- Sculpted Body joined via Voxel Remesh so torso, limbs, face, drape fuse organically ---
    body_parts = [
        # Crossed Padmasana legs + knees + ankle overlap
        make_tube("legs", catmull_rom_3d([(-0.094, -0.004, 0.214), (-0.068, -0.058, 0.205), (0, -0.074, 0.202), (0.068, -0.058, 0.205), (0.094, -0.004, 0.214)], 8), 0.034, segs=18),
        make_tube("inner_shin", catmull_rom_3d([(-0.072, -0.042, 0.212), (0, -0.052, 0.218), (0.072, -0.042, 0.212)], 6), 0.026, segs=14),
        make_uv_sphere("knee_L", 0.036, segs=16, rings=12, pos=(-0.092, -0.004, 0.214)),
        make_uv_sphere("knee_R", 0.036, segs=16, rings=12, pos=(0.092, -0.004, 0.214)),
        # Sculpted draped robe pleats across waist/lap
        make_tube("waist_fold", catmull_rom_3d([(-0.076, -0.012, 0.228), (-0.04, -0.054, 0.220), (0, -0.058, 0.216), (0.04, -0.054, 0.220), (0.076, -0.012, 0.228)], 6), 0.016, segs=12),
    ]
    torso = make_concave_fluted_lathe(
        "torso", eval_catmull_2d([(0.001, 0.205), (0.070, 0.216), (0.054, 0.266), (0.068, 0.336), (0.062, 0.376), (0.026, 0.394), (0.001, 0.394)], 2),
        segs=40, pos=(0, -0.008, 0),
    )
    torso.scale = (1.06, 0.80, 1.0)
    body_parts.append(torso)
    # Upavita sacred sash across chest
    body_parts.append(make_tube("upavita", catmull_rom_3d([(-0.044, -0.044, 0.365), (-0.018, -0.058, 0.320), (0.015, -0.055, 0.275), (0.048, -0.042, 0.236)], 6), 0.007, segs=10))

    # Tapered organic upper/forearms + Dhyana Mudra clasped hands (no ball shoulders!)
    for s in (-1, 1):
        arm = catmull_rom_3d([(s * 0.056, -0.008, 0.368), (s * 0.084, -0.012, 0.326), (s * 0.086, -0.024, 0.276), (s * 0.054, -0.054, 0.244), (s * 0.024, -0.068, 0.242)], 6)
        rads = [0.024, 0.023, 0.020, 0.018, 0.015, 0.014, 0.013]
        # Resample radius cleanly to len(arm)
        r_arm = [0.024 - 0.010 * (k / (len(arm) - 1)) for k in range(len(arm))]
        body_parts.append(make_tube(f"arm_{s}", arm, r_arm, segs=16))
        # Hand palms cupping bowl
        body_parts.append(make_uv_sphere(f"hand_{s}", 0.016, segs=14, rings=10, scale=(1.2, 0.75, 0.55), pos=(s * 0.020, -0.068, 0.240), rot=(0, 0, s * 0.3)))

    # Neck + sculpted serene head + brow, eyelids, nose, lips, chin, urna, kundala earlobes
    body_parts += [
        make_cylinder("neck", 0.027, 0.022, 0.032, segs=24, pos=(0, -0.010, 0.402)),
        make_uv_sphere("cranium", 0.042, segs=28, rings=20, scale=(0.88, 0.94, 1.12), pos=(0, -0.012, 0.444)),
        make_tube("brow_ridge", [(-0.022, -0.044, 0.453), (-0.010, -0.049, 0.456), (0, -0.050, 0.454), (0.010, -0.049, 0.456), (0.022, -0.044, 0.453)], 0.0045, segs=10),
        make_tube("nose_bridge", [(0, -0.050, 0.453), (0, -0.054, 0.441), (0, -0.055, 0.435)], [0.004, 0.0048, 0.0055], segs=10),
        make_uv_sphere("eyelid_L", 0.007, segs=12, rings=8, scale=(1.35, 0.65, 0.55), pos=(-0.013, -0.047, 0.447)),
        make_uv_sphere("eyelid_R", 0.007, segs=12, rings=8, scale=(1.35, 0.65, 0.55), pos=(0.013, -0.047, 0.447)),
        make_uv_sphere("lips", 0.009, segs=14, rings=8, scale=(1.45, 0.65, 0.48), pos=(0, -0.049, 0.426)),
        make_uv_sphere("chin", 0.012, segs=12, rings=8, scale=(1.0, 0.85, 0.75), pos=(0, -0.046, 0.415)),
        make_uv_sphere("urna", 0.0032, segs=10, rings=8, pos=(0, -0.051, 0.457)),
        make_uv_sphere("ear_L", 0.011, segs=14, rings=10, scale=(0.65, 0.75, 1.75), pos=(-0.039, -0.010, 0.434)),
        make_uv_sphere("ear_R", 0.011, segs=14, rings=10, scale=(0.65, 0.75, 1.75), pos=(0.039, -0.010, 0.434)),
    ]
    # Facial features are 4-10 mm across, so the voxel must stay well under that size
    # or the remesh melts the face into a blank egg.
    sculpted_body = voxel_remesh_merge(body_parts, voxel_size=0.0016, smooth_iters=2, decimate_ratio=0.16, mat=m_carved)

    main = [sculpted_body]
    # Crisp Makuta 3-tier crown & carved offering bowl
    main.append(
        make_concave_fluted_lathe(
            "makuta_crown",
            eval_catmull_2d([(0.001, 0.474), (0.038, 0.474), (0.035, 0.496), (0.028, 0.500), (0.026, 0.522), (0.018, 0.526), (0.015, 0.544), (0.001, 0.564)], 2),
            segs=36, pos=(0, -0.012, 0), mat=m_carved,
        )
    )
    main.append(make_concave_fluted_lathe("bowl", [(0.001, 0.0), (0.022, 0.0), (0.032, 0.018), (0.026, 0.022), (0.001, 0.008)], segs=32, pos=(0, -0.068, 0.238), mat=m_carved))

    # Double-lotus padmasana pedestal cushion & petals
    main.append(
        make_concave_fluted_lathe(
            "lotus_drum",
            eval_catmull_2d([(0.001, 0.092), (0.104, 0.092), (0.115, 0.114), (0.086, 0.138), (0.117, 0.165), (0.105, 0.186), (0.001, 0.186)], 2),
            segs=48, pos=(0, -0.008, 0), mat=m_carved,
        )
    )
    for i in range(14):
        al = (i / 14) * math.tau
        ah = ((i + 0.5) / 14) * math.tau
        main.append(make_uv_sphere(f"pl_{i}", 0.022, segs=12, rings=10, scale=(0.8, 0.4, 1.45), pos=(math.sin(al) * 0.106, -0.008 - math.cos(al) * 0.106, 0.114), rot=(0.42 * math.cos(al), 0.42 * math.sin(al), al), mat=m_carved))
        main.append(make_uv_sphere(f"ph_{i}", 0.022, segs=12, rings=10, scale=(0.8, 0.4, 1.45), pos=(math.sin(ah) * 0.106, -0.008 - math.cos(ah) * 0.106, 0.163), rot=(-0.36 * math.cos(ah), -0.36 * math.sin(ah), ah), mat=m_carved))

    # Solid Gunungan back-stele with carved front nimbus relief AND sculpted rear lotus panel & flame border
    left_c = bezier_2d((-0.128, 0.092), (-0.150, 0.22), (-0.148, 0.39), (-0.104, 0.50), 14)[:-1] + bezier_2d((-0.104, 0.50), (-0.072, 0.585), (-0.028, 0.630), (0.0, 0.660), 10)[:-1]
    stele_pts = left_c + [(0.0, 0.660)] + [(-x, y) for x, y in reversed(left_c)][1:]
    # Front face stays at y 0.050; the back sits at y 0.116 so the lotus drum and petals
    # (reaching y 0.109 at the back) end inside the stele instead of breaking through it.
    main.append(make_beveled_prism("gunungan_stele", stele_pts, 0.066, axis="Y", pos=(0, 0.083, 0), bevel=0.010, segs=3, mat=m_carved))
    # Prabha flame border: tongues of flame carved along the front edge of the stele,
    # each tilted outward along the outline normal like a Majapahit prabhamandala.
    outline = [Vector((px, 0.0, pz)) for px, pz in stele_pts]
    lengths = [0.0]
    for a, b in zip(outline, outline[1:]):
        lengths.append(lengths[-1] + (b - a).length)
    total = lengths[-1]
    flames = 18
    for k in range(flames):
        target = total * (k + 0.5) / flames
        seg = max(i for i in range(len(lengths) - 1) if lengths[i] <= target)
        t = (target - lengths[seg]) / max(1e-6, lengths[seg + 1] - lengths[seg])
        p = outline[seg].lerp(outline[seg + 1], t)
        tangent = (outline[seg + 1] - outline[seg]).normalized()
        inward = Vector((tangent.z, 0.0, -tangent.x))
        if inward.dot(Vector((0.0, 0.0, 0.35)) - p) < 0:
            inward = -inward
        ang = math.atan2(-inward.x, -inward.z)
        c = p + inward * 0.020
        main.append(make_uv_sphere(
            f"flame_{k}", 0.016, segs=14, rings=10, scale=(0.85, 0.40, 1.55),
            pos=(c.x, 0.047, c.z), rot=(0.0, ang, 0.0), mat=m_carved,
        ))
    # Front halo ring carved in relief + rear carved frame & central 8-petal lotus medallion
    main.append(make_torus("front_relief_ring", 0.096, 0.008, maj_segs=40, min_segs=10, pos=(0, 0.044, 0.425), rot=(1.5708, 0, 0), mat=m_carved))
    rear_pts = [(x * 0.78, y * 0.86 + 0.045) for x, y in stele_pts]
    main.append(make_beveled_prism("rear_panel", rear_pts, 0.012, axis="Y", pos=(0, 0.120, 0), bevel=0.004, segs=2, mat=m_carved))
    for k in range(8):
        ka = (k / 8) * math.tau
        main.append(make_uv_sphere(f"rear_lotus_{k}", 0.018, segs=12, rings=8, scale=(0.55, 0.35, 1.35), pos=(math.sin(ka) * 0.034, 0.127, 0.34 + math.cos(ka) * 0.034), rot=(0, -ka, 0), mat=m_carved))
    main.append(make_uv_sphere("rear_boss", 0.016, segs=16, rings=10, scale=(1.0, 0.5, 1.0), pos=(0, 0.128, 0.34), mat=m_carved))

    finalize_save_export(
        "patung-arca", "patung-arca.glb",
        {"secondary_stone": sec, "main_stone": main, "accent_metal": brass},
        (30, 26, 64), uv_scale=1.7, weighted_normal_nodes={"secondary_stone"},
    )


# ==============================================================================
# B-03 · 11. Vas Bunga Marmer Beralur (22 x 22 x 42 cm, true concave flutes!)
# ==============================================================================
def build_vas_fluted():
    clear_scene()
    m_car = create_pbr_material("CarraraMarble", "carrara")
    m_dark = create_pbr_material("RecessStone", "nero-marquina")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")

    # 192 segs -> 12 segments per flute -> true concave U-channels + crisp flat fillets (NO origami star!)
    prof = eval_catmull_2d([
        (0.001, 0.0), (0.068, 0.0), (0.076, 0.028), (0.106, 0.140),
        (0.112, 0.240), (0.095, 0.320), (0.068, 0.355), (0.074, 0.405),
        (0.076, 0.415), (0.066, 0.420), (0.056, 0.414), (0.052, 0.335), (0.001, 0.332),
    ], 3)
    vase = make_concave_fluted_lathe(
        "vase", prof, segs=192, flutes=16, flute_depth=0.0055,
        flute_z_range=(0.042, 0.332), fillet_ratio=0.34, mat=m_car,
    )
    neck_bead = make_torus("neck_bead", 0.069, 0.0055, maj_segs=72, min_segs=14, pos=(0, 0, 0.348), mat=m_car)
    lip_bead = make_torus("lip_bead", 0.072, 0.0055, maj_segs=72, min_segs=14, pos=(0, 0, 0.376), mat=m_car)
    recess = [make_cylinder("recess", 0.053, 0.053, 0.012, segs=36, pos=(0, 0, 0.334), mat=m_dark)]
    # A ring rather than a solid disc, so the vase mouth stays open down to the recess floor.
    band = make_torus("collar", 0.0665, 0.0045, maj_segs=72, min_segs=12, pos=(0, 0, 0.362), mat=m_brass)
    band.scale = (1.0, 1.0, 1.8)
    collar = [band]

    finalize_save_export(
        "vas-fluted", "vas-fluted.glb",
        {"main_stone": [vase, neck_bead, lip_bead], "secondary_stone": recess, "accent_metal": collar},
        (22, 22, 42), uv_scale=1.6,
    )


# ==============================================================================
# B-04 · 12. Plakat / Vandel Marmer Custom (22 x 8 x 28 cm, authentic Nero Marquina + incised plaque_face)
# ==============================================================================
def build_plakat():
    clear_scene()
    m_nero = create_pbr_material("NeroMarquinaPlakat", "nero-marquina")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")
    m_engr = create_pbr_material("PlakatEngravedFace", "plaque-plakat")

    base = [
        make_beveled_box("base_1", 0.22, 0.08, 0.028, pos=(0, 0, 0.014), bevel=0.004, segs=2, mat=m_nero),
        make_beveled_box("base_2", 0.19, 0.062, 0.020, pos=(0, 0, 0.038), bevel=0.003, segs=2, mat=m_nero),
    ]
    brass = [make_beveled_box("riser", 0.168, 0.044, 0.014, pos=(0, 0, 0.055), bevel=0.002, segs=1, mat=m_brass)]

    # Main chamfered octagon plaque slab + 3D stepped perimeter bezel frame around front inscription
    oct_pts = [(-0.066, 0.0), (0.066, 0.0), (0.088, 0.025), (0.088, 0.185), (0.058, 0.218), (-0.058, 0.218), (-0.088, 0.185), (-0.088, 0.025)]
    stone = [make_beveled_prism("tablet", oct_pts, 0.028, axis="Y", pos=(0, 0, 0.062), bevel=0.005, segs=2, mat=m_nero)]
    # Raised 3D front frame bars framing recessed plaque face cleanly
    for bx, bz, bw, bh in [
        (0, 0.260, 0.132, 0.012), (0, 0.076, 0.146, 0.012),
        (-0.074, 0.168, 0.012, 0.172), (0.074, 0.168, 0.012, 0.172),
    ]:
        stone.append(make_beveled_box(f"frame_{bx}_{bz}", bw, 0.008, bh, pos=(bx, -0.015, bz), bevel=0.002, segs=1, mat=m_nero))

    bm = bmesh.new()
    uv_lay = bm.loops.layers.uv.new("UVMap")
    hw, hh, cz, yf = 0.066, 0.084, 0.168, -0.0150
    f = bm.faces.new((
        bm.verts.new((-hw, yf, cz - hh)), bm.verts.new((hw, yf, cz - hh)),
        bm.verts.new((hw, yf, cz + hh)), bm.verts.new((-hw, yf, cz + hh)),
    ))
    for loop, uv_co in zip(f.loops, ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0))):
        loop[uv_lay].uv = uv_co
    pm = bpy.data.meshes.new("plaque_raw"); bm.to_mesh(pm); bm.free()
    plaque = bpy.data.objects.new("plaque", pm); bpy.context.scene.collection.objects.link(plaque)
    pm.materials.append(m_engr)

    finalize_save_export(
        "plakat-marmer", "plakat-marmer.glb",
        {"plaque_base": base, "brass_accent": brass, "plaque_stone": stone, "plaque_face": [plaque]},
        (22, 8, 28), uv_scale=2.4, weighted_normal_nodes={"plaque_base", "plaque_stone"},
        skip_uv_nodes={"plaque_face"}, skip_recalc_nodes={"plaque_face"},
    )


# ==============================================================================
# B-04 · 13. Tempat Parfum Mobil Onyx (7 x 7 x 11 cm — EXACT size, realistic hanging diffuser)
# ==============================================================================
def build_parfum_mobil():
    clear_scene()
    m_onyx = create_pbr_material("HoneyOnyxStone", "onyx-madu")
    m_walnut = create_pbr_material("DiffuserWalnutCap", "walnut-cabinet")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")
    m_core = create_pbr_material("PerfumeCore", "emissive-core")

    # Crystal-cut 8-facet beveled Honey Onyx flacon (NO clunky dashboard base, NO floating sphere!)
    bottle = make_concave_fluted_lathe(
        "bottle",
        [(0.001, 0.002), (0.025, 0.002), (0.032, 0.012), (0.034, 0.048), (0.024, 0.062), (0.015, 0.068), (0.015, 0.072), (0.001, 0.072)],
        segs=8, mat=m_onyx,
    )
    # Walnut wood/stone vented diffuser cap
    cap = make_concave_fluted_lathe(
        "cap",
        eval_catmull_2d([(0.001, 0.073), (0.016, 0.073), (0.019, 0.078), (0.019, 0.088), (0.014, 0.092), (0.001, 0.093)], 2),
        segs=36, mat=m_walnut,
    )
    # Onyx cinch bead clamped directly around both cord strands (never floating in mid-air!)
    bead = make_uv_sphere("cinch_bead", 0.0052, segs=20, rings=12, pos=(0, -0.001, 0.097), mat=m_onyx)
    core = [make_cylinder("core", 0.017, 0.014, 0.038, segs=18, pos=(0, 0, 0.034), mat=m_core)]

    # Relaxed hanging cord passing directly through bead eye
    cord_pts = catmull_rom_3d([(-0.004, 0.0, 0.090), (-0.004, -0.001, 0.097), (-0.012, -0.003, 0.106), (0.0, -0.004, 0.110), (0.012, -0.003, 0.106), (0.004, -0.001, 0.097), (0.004, 0.0, 0.090)], 6)
    brass = [
        make_torus("base_trim", 0.027, 0.0018, maj_segs=32, min_segs=10, pos=(0, 0, 0.002), mat=m_brass),
        make_cylinder("neck_collar", 0.017, 0.016, 0.006, segs=32, pos=(0, 0, 0.072), mat=m_brass),
        make_torus("cap_ring", 0.019, 0.0015, maj_segs=32, min_segs=10, pos=(0, 0, 0.084), mat=m_brass),
        make_tube("cord", cord_pts, 0.0018, segs=10, mat=m_brass),
    ]
    finalize_save_export(
        "parfum-mobil", "parfum-mobil.glb",
        {"main_stone": [bottle, bead], "secondary_stone": [cap], "accent_metal": brass, "emissive_core": core},
        (7, 7, 11), uv_scale=4.5, default_angle_deg=35,
    )


# ==============================================================================
# B-04 · 14. Set Asbak & Pen Holder Meja Eksekutif (28 x 18 x 14 cm — smooth bowl & exact size)
# ==============================================================================
def build_set_meja_eksekutif():
    clear_scene()
    m_kawi = create_pbr_material("KawiAgungMarble", "kawi-agung")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")

    sec = [make_beveled_box("tray", 0.28, 0.18, 0.020, pos=(0, 0, 0.010), bevel=0.004, segs=2, mat=m_kawi)]

    # Octagonal exterior rim + silky 64-segment circular concave ashtray bowl (zero interior facets!)
    ash_outer = make_concave_fluted_lathe("ash_outer", [(0.001, 0.020), (0.056, 0.020), (0.064, 0.036), (0.062, 0.054), (0.044, 0.054), (0.042, 0.048), (0.001, 0.048)], segs=8, pos=(-0.066, 0.0, 0.0), mat=m_kawi)
    ash_bowl = make_concave_fluted_lathe("ash_bowl", eval_catmull_2d([(0.001, 0.032), (0.036, 0.034), (0.044, 0.054), (0.049, 0.054), (0.046, 0.030), (0.001, 0.028)], 2), segs=64, pos=(-0.066, 0.0, 0.0), mat=m_kawi)

    cup = make_concave_fluted_lathe(
        "pen_cup", eval_catmull_2d([(0.001, 0.020), (0.042, 0.020), (0.045, 0.035), (0.044, 0.105), (0.036, 0.105), (0.034, 0.038), (0.001, 0.038)], 2),
        segs=144, flutes=16, flute_depth=0.0028, flute_z_range=(0.036, 0.096), pos=(0.078, 0.008, 0.0), mat=m_kawi,
    )
    brass = [
        make_beveled_box("tray_trim", 0.26, 0.006, 0.004, pos=(0, -0.076, 0.021), bevel=0.001, segs=1, mat=m_brass),
        make_torus("cup_rim", 0.040, 0.0032, maj_segs=48, min_segs=10, pos=(0.078, 0.008, 0.106), mat=m_brass),
        # Detailed executive pens with collars & pocket clips
        # 106 mm pens stand on the cup floor (z 0.038) and top out near z 0.140, the
        # catalogue height, so export needs no vertical squash.
        make_cylinder("pen_0", 0.0032, 0.0048, 0.106, segs=18, pos=(0.072, 0.010, 0.089), rot=(0.10, -0.18, 0), mat=m_brass),
        make_cylinder("pen_1", 0.0032, 0.0048, 0.106, segs=18, pos=(0.086, 0.002, 0.089), rot=(-0.12, 0.14, 0), mat=m_brass),
    ]
    finalize_save_export(
        "set-meja-eksekutif", "set-meja-eksekutif.glb",
        {"secondary_stone": sec, "main_stone": [ash_outer, ash_bowl, cup], "accent_metal": brass},
        (28, 18, 14), uv_scale=2.2, weighted_normal_nodes={"secondary_stone"}, default_angle_deg=35,
    )


# ==============================================================================
# B-05 · 15. Batu Nisan Buku Terbuka Marmer (60 x 45 x 52 cm — stepped covers & page edges!)
# ==============================================================================
def build_nisan_buku():
    clear_scene()
    m_nero = create_pbr_material("NeroMarquinaNisan", "nero-marquina")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")
    m_engr = create_pbr_material("NisanEngravedFace", "plaque-nisan")

    # Stepped 2-tier Kijing Undak plinth raised so tilted open book hits full 52 cm height
    sec = [
        make_beveled_box("tier1", 0.60, 0.45, 0.085, pos=(0, 0, 0.0425), bevel=0.007, segs=2, mat=m_nero),
        make_beveled_box("tier2", 0.52, 0.37, 0.075, pos=(0, 0, 0.1225), bevel=0.006, segs=2, mat=m_nero),
    ]
    wedge = make_beveled_prism("wedge", [(-0.11, 0.0), (0.11, 0.0), (0.11, 0.215), (-0.11, 0.055)], 0.36, axis="X", pos=(0, 0.02, 0.16), bevel=0.003, segs=1, mat=m_nero)

    def page_top_z(abs_x):
        u = min(1.0, abs_x / 0.255)
        return 0.042 + math.sin(u * math.pi) * 0.024 + u * 0.014

    tilt_x = 0.56
    piv_m = Matrix.Translation(Vector((0.0, -0.015, 0.305))) @ Euler((tilt_x, 0, 0), "XYZ").to_matrix().to_4x4()

    # Outer overhanging hardcover marble binding beneath pages
    cover = _apply_xform(make_beveled_box("cover", 0.535, 0.375, 0.016, bevel=0.003, segs=2, mat=m_nero), pos=(0, 0, -0.002))
    cover.matrix_world = piv_m @ cover.matrix_world

    # Distinct 12 carved horizontal page-edge layers visible around book perimeter
    prof = [(-0.255, 0.006), (0.255, 0.006)]
    for s in range(49):
        x = 0.255 - (s / 48) * 0.51
        prof.append((x, page_top_z(abs(x))))
    page_block = make_beveled_prism("pages", prof, 0.345, axis="Y", bevel=0.004, segs=2, mat=m_nero)
    page_block.matrix_world = piv_m @ page_block.matrix_world

    main = [wedge, cover, page_block]
    for l_i in range(6):
        lz = 0.012 + l_i * 0.0052
        lw = 0.516 - l_i * 0.002
        ld = 0.352 - l_i * 0.002
        edge_layer = make_beveled_box(f"page_edge_{l_i}", lw, ld, 0.0022, pos=(0, 0, lz), bevel=0.0005, segs=1, mat=m_nero)
        edge_layer.matrix_world = piv_m @ edge_layer.matrix_world
        main.append(edge_layer)

    ribbon = make_beveled_box("ribbon", 0.010, 0.348, 0.006, pos=(0, 0, 0.048), bevel=0.001, segs=1, mat=m_brass)
    ribbon.matrix_world = piv_m @ ribbon.matrix_world

    bm = bmesh.new()
    uv_lay = bm.loops.layers.uv.new("UVMap")
    nx, ny, w_p, h_p = 32, 8, 0.465, 0.31
    grid = []
    for iy in range(ny + 1):
        row = []
        tv = iy / ny
        py = -h_p * 0.5 + tv * h_p
        for ix in range(nx + 1):
            tu = ix / nx
            px = -w_p * 0.5 + tu * w_p
            pz = page_top_z(abs(px)) + 0.0075
            row.append((bm.verts.new((px, py, pz)), tu, tv))
        grid.append(row)
    for iy in range(ny):
        for ix in range(nx):
            v00, u00, w00 = grid[iy][ix]
            v10, u10, w10 = grid[iy][ix + 1]
            v11, u11, w11 = grid[iy + 1][ix + 1]
            v01, u01, w01 = grid[iy + 1][ix]
            f = bm.faces.new((v00, v10, v11, v01))
            f.smooth = True
            for loop, uv_co in zip(f.loops, ((u00, w00), (u10, w10), (u11, w11), (u01, w01))):
                loop[uv_lay].uv = uv_co
    pm = bpy.data.meshes.new("plaque_raw"); bm.to_mesh(pm); bm.free()
    plaque = bpy.data.objects.new("plaque", pm); bpy.context.scene.collection.objects.link(plaque)
    plaque.matrix_world = piv_m
    pm.materials.append(m_engr)

    finalize_save_export(
        "nisan-buku", "nisan-buku.glb",
        {"secondary_stone": sec, "main_stone": main, "accent_metal": [ribbon], "plaque_face": [plaque]},
        (60, 45, 52), uv_scale=1.8, weighted_normal_nodes={"secondary_stone"},
        skip_uv_nodes={"plaque_face"}, skip_recalc_nodes={"plaque_face"},
    )


# ==============================================================================
# B-05 · 16. Prasasti Peresmian Marmer (50 x 18 x 68 cm — pediment, rosettes, fluted pilasters, carved frame!)
# ==============================================================================
def build_prasasti_marmer():
    clear_scene()
    m_nero = create_pbr_material("NeroMarquinaPrasasti", "nero-marquina")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")
    m_engr = create_pbr_material("PrasastiEngravedFace", "plaque-prasasti")

    sec = [
        make_beveled_box("base1", 0.50, 0.18, 0.068, pos=(0, 0, 0.034), bevel=0.007, segs=2, mat=m_nero),
        make_beveled_box("base2", 0.44, 0.145, 0.048, pos=(0, 0, 0.092), bevel=0.006, segs=2, mat=m_nero),
    ]
    brass = []
    # Fluted flanking temple pilasters + capitals + brass urn finials
    for sx in (-0.205, 0.205):
        sec.append(make_beveled_box(f"pbase_{sx}", 0.056, 0.092, 0.028, pos=(sx, 0, 0.130), bevel=0.003, segs=2, mat=m_nero))
        sec.append(make_concave_fluted_lathe(f"pilaster_{sx}", [(0.023, 0.144), (0.023, 0.585)], segs=72, flutes=12, flute_depth=0.0022, flute_z_range=(0.16, 0.57), pos=(sx, 0, 0), mat=m_nero))
        sec.append(make_beveled_box(f"pcap_{sx}", 0.058, 0.094, 0.028, pos=(sx, 0, 0.599), bevel=0.004, segs=2, mat=m_nero))
        brass.append(make_concave_fluted_lathe(f"finial_{sx}", eval_catmull_2d([(0.001, 0.613), (0.020, 0.613), (0.012, 0.628), (0.017, 0.644), (0.001, 0.660)], 2), segs=32, pos=(sx, 0, 0), mat=m_brass))

    # Main slab with arched pediment + carved 3D outer frame molding + lotus tympanum medallion
    slab_pts = [(-0.182, 0.0), (0.182, 0.0), (0.182, 0.48), (0.135, 0.535), (0.0, 0.564), (-0.135, 0.535), (-0.182, 0.48)]
    main = [make_beveled_prism("slab", slab_pts, 0.044, axis="Y", pos=(0, 0, 0.116), bevel=0.006, segs=2, mat=m_nero)]
    # Raised architectural perimeter frame molding around inscription bay
    for fx, fz, fw, fh in [(0, 0.580, 0.34, 0.018), (0, 0.155, 0.34, 0.018), (-0.161, 0.368, 0.018, 0.41), (0.161, 0.368, 0.018, 0.41)]:
        main.append(make_beveled_box(f"molding_{fx}_{fz}", fw, 0.010, fh, pos=(fx, -0.024, fz), bevel=0.0025, segs=2, mat=m_nero))
    # Pediment arch tympanum rosette boss
    for p in range(8):
        pa = (p / 8) * math.tau
        main.append(make_uv_sphere(f"tymp_p_{p}", 0.010, segs=10, rings=8, scale=(0.6, 0.4, 1.4), pos=(math.sin(pa) * 0.020, -0.026, 0.625 + math.cos(pa) * 0.020), rot=(0, -pa, 0), mat=m_nero))
    main.append(make_uv_sphere("tymp_boss", 0.009, segs=14, rings=10, scale=(1, 0.45, 1), pos=(0, -0.027, 0.625), mat=m_brass if False else m_nero))
    brass.append(make_uv_sphere("tymp_pearl", 0.006, segs=14, rings=10, pos=(0, -0.029, 0.625), mat=m_brass))

    for idx, (bx, bz) in enumerate(((-0.145, 0.175), (0.145, 0.175), (-0.145, 0.560), (0.145, 0.560))):
        brass.append(make_cylinder(f"bolt_{idx}", 0.010, 0.008, 0.012, segs=20, pos=(bx, -0.029, bz), rot=(1.5708, 0, 0), mat=m_brass))

    bm = bmesh.new()
    uv_lay = bm.loops.layers.uv.new("UVMap")
    hw, hh, cz, yf = 0.148, 0.200, 0.368, -0.0245
    f = bm.faces.new((
        bm.verts.new((-hw, yf, cz - hh)), bm.verts.new((hw, yf, cz - hh)),
        bm.verts.new((hw, yf, cz + hh)), bm.verts.new((-hw, yf, cz + hh)),
    ))
    for loop, uv_co in zip(f.loops, ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0))):
        loop[uv_lay].uv = uv_co
    pm = bpy.data.meshes.new("plaque_raw"); bm.to_mesh(pm); bm.free()
    plaque = bpy.data.objects.new("plaque", pm); bpy.context.scene.collection.objects.link(plaque)
    pm.materials.append(m_engr)

    finalize_save_export(
        "prasasti-marmer", "prasasti-marmer.glb",
        {"secondary_stone": sec, "main_stone": main, "accent_metal": brass, "plaque_face": [plaque]},
        (50, 18, 68), uv_scale=1.7, weighted_normal_nodes={"secondary_stone", "main_stone"},
        skip_uv_nodes={"plaque_face"}, skip_recalc_nodes={"plaque_face"},
    )


# ==============================================================================
# B-05 · 17. Panel Sampel Lantai & Finishing Batu (58 x 22 x 44 cm — 3 distinct surface finishes!)
# ==============================================================================
def build_sampel_finishing():
    clear_scene()
    m_base = create_pbr_material("NeroCradle", "nero-marquina")
    m_brass = create_pbr_material("BrushedBrass", "brushed-brass")
    m_pol = create_pbr_material("FinishPolished", "sample-polished")
    m_hon = create_pbr_material("FinishHoned", "sample-honed")
    m_bhm = create_pbr_material("FinishBushHammered", "sample-bush-hammered")

    # Cradle top at z 0.062: the tilted slabs bottom out at z 0.058, so they sit 4 mm deep in it.
    sec = [make_beveled_box("cradle", 0.58, 0.22, 0.062, pos=(0, 0, 0.031), bevel=0.006, segs=2, mat=m_base)]
    brass = [
        make_beveled_box("rail", 0.54, 0.020, 0.018, pos=(0, -0.075, 0.070), bevel=0.002, segs=1, mat=m_brass),
        make_beveled_box("bracket_L", 0.016, 0.045, 0.030, pos=(-0.275, -0.065, 0.070), bevel=0.002, segs=1, mat=m_brass),
        make_beveled_box("bracket_R", 0.016, 0.045, 0.030, pos=(0.275, -0.065, 0.070), bevel=0.002, segs=1, mat=m_brass),
    ]

    # Left: Polished crisp bevel slab | Center: Honed soft chamfer slab | Right: Bush-hammered rough stone relief
    s_pol = make_beveled_box("sample_polished", 0.16, 0.024, 0.37, pos=(-0.182, -0.012, 0.242), rot=(-0.20, 0, 0.10), bevel=0.004, segs=2, mat=m_pol)
    s_hon = make_beveled_box("sample_honed", 0.16, 0.024, 0.37, pos=(0.0, 0.014, 0.242), rot=(-0.20, 0, 0.0), bevel=0.006, segs=3, mat=m_hon)

    # Subdivided bush-hammered split-face slab with vertex relief on front face
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(0.16, 0.024, 0.37), verts=bm.verts)
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=14, use_grid_fill=True)
    for v in bm.verts:
        if v.co.y < -0.010 and abs(v.co.x) < 0.074 and abs(v.co.z) < 0.175:
            # Chiseled rock-face bush-hammered surface relief inside border margin
            v.co.y -= 0.0025 + 0.0032 * math.sin(v.co.x * 160) * math.cos(v.co.z * 140) + 0.0018 * math.sin((v.co.x + v.co.z) * 230)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    rm = bpy.data.meshes.new("bush_raw"); bm.to_mesh(rm); bm.free()
    s_bhm = bpy.data.objects.new("sample_bush", rm); bpy.context.scene.collection.objects.link(s_bhm)
    _apply_xform(s_bhm, pos=(0.182, -0.012, 0.242), rot=(-0.20, 0, -0.10))
    rm.materials.append(m_bhm)

    finalize_save_export(
        "sampel-finishing", "sampel-finishing.glb",
        {"secondary_stone": sec, "accent_metal": brass, "main_stone": [s_pol, s_hon, s_bhm]},
        (58, 22, 44), uv_scale=2.0, weighted_normal_nodes={"secondary_stone", "main_stone", "accent_metal"},
    )


def main():
    builders = [
        build_coffee_table,
        build_lampu_onyx,
        build_side_table,
        build_lantai_marmer,
        build_wastafel,
        build_cobek_lumpang,
        build_talenan_marmer,
        build_wadah_bumbu,
        build_guci_onyx,
        build_patung_arca,
        build_vas_fluted,
        build_plakat,
        build_parfum_mobil,
        build_set_meja_eksekutif,
        build_nisan_buku,
        build_prasasti_marmer,
        build_sampel_finishing,
    ]
    for fn in builders:
        fn()
    print(f"ALL {len(builders)} PRODUCTS BAKED & EXPORTED SUCCESSFULLY.")


if __name__ == "__main__":
    main()
