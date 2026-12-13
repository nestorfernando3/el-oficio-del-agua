#!/usr/bin/env python3
"""Headless Blender builder for the 12 hero `encantos_y_mundo` assets of `oficio-del-agua`.

Usage (Kaggle CPU Linux / Blender 3.6 LTS - 4.2 LTS):
    blender --background --factory-startup --python build_encantos_y_mundo.py -- --out-dir <DIR>

Produces in <DIR>:
    - <DIR>/encantos_y_mundo.blend
    - <DIR>/glb/<asset_id>.glb (12 hero GLBs grounded at Z=0 -> glTF Y=0, AO baked in COLOR_0)
    - <DIR>/encantos_y_mundo_manifest.json
"""

from __future__ import annotations

import argparse
import json
import math
import random
import sys
from pathlib import Path
from typing import Callable, Dict, List, Optional, Sequence, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
PARENT_DIR = SCRIPT_DIR.parent
for _p in (str(SCRIPT_DIR), str(PARENT_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

import bpy  # noqa: E402
from mathutils import Euler, Vector  # noqa: E402

from sculpt_core import (  # noqa: E402
    SculptBuilder,
    clamp,
    clear_scene,
    create_material,
    cubic_bezier,
    export_single_glb,
)

try:
    from bake_vertex_ao import bake_vertex_ao  # noqa: E402
except ImportError:  # pragma: no cover
    bake_vertex_ao = None


# ---------------------------------------------------------------------------
# Material Library (semantic names matched by empaquetar.cjs materialKind)
# ---------------------------------------------------------------------------

MATERIAL_SPECS: Dict[str, Dict[str, object]] = {
    # Gold / Bronze / Metals (category 6: /metal|bronce|oro|dorado|laton|brass/i)
    "oro_filigrana": {"hex": "#F5B82E", "roughness": 0.26, "metallic": 0.88, "specular": 0.65},
    "oro_pulido": {"hex": "#FFD659", "roughness": 0.18, "metallic": 0.94, "specular": 0.72},
    "dorado_escama": {"hex": "#D9921D", "roughness": 0.32, "metallic": 0.85, "specular": 0.60},
    "oro_aleta": {"hex": "#FFE27A", "roughness": 0.30, "metallic": 0.78, "specular": 0.62, "double_sided": True},
    "oro_astrolabio": {"hex": "#F8C23B", "roughness": 0.24, "metallic": 0.90, "specular": 0.68},
    "oro_manecillas": {"hex": "#FFE074", "roughness": 0.20, "metallic": 0.92, "specular": 0.70},
    "oro_detalle": {"hex": "#F2BC3C", "roughness": 0.28, "metallic": 0.86, "specular": 0.64},
    "oro_puntero": {"hex": "#F7C340", "roughness": 0.24, "metallic": 0.90, "specular": 0.68},
    "bronce_campana": {"hex": "#C88E2E", "roughness": 0.34, "metallic": 0.84, "specular": 0.58},
    "bronce_relieve": {"hex": "#E4B04A", "roughness": 0.28, "metallic": 0.88, "specular": 0.62},
    "bronce_patina_oscura": {"hex": "#6E5530", "roughness": 0.54, "metallic": 0.64, "specular": 0.44},
    "bronce_aro": {"hex": "#D89E36", "roughness": 0.30, "metallic": 0.85, "specular": 0.60},
    "bronce_astrolabio": {"hex": "#C88D2B", "roughness": 0.32, "metallic": 0.84, "specular": 0.58},
    "bronce_oscuro_aro": {"hex": "#7C5525", "roughness": 0.48, "metallic": 0.72, "specular": 0.48},
    "bronce_envejecido": {"hex": "#A87932", "roughness": 0.42, "metallic": 0.78, "specular": 0.54},
    "bronce_moldura": {"hex": "#CFA03E", "roughness": 0.34, "metallic": 0.82, "specular": 0.58},
    "bronce_remate": {"hex": "#D69E34", "roughness": 0.32, "metallic": 0.84, "specular": 0.60},
    "bronce_tachuela": {"hex": "#D8A13B", "roughness": 0.30, "metallic": 0.85, "specular": 0.60},
    "bronce_veleta": {"hex": "#C78E2F", "roughness": 0.34, "metallic": 0.84, "specular": 0.58},
    "hierro_metal_herraje": {"hex": "#2B282A", "roughness": 0.52, "metallic": 0.74, "specular": 0.45},
    "hierro_forjado": {"hex": "#2D2A2E", "roughness": 0.50, "metallic": 0.72, "specular": 0.46},

    # Terracotta / Coral Stone / Masonry (category 2: /estuco|piedra|ladrillo|barro|coral/i)
    "barro_urna": {"hex": "#B85232", "roughness": 0.78, "metallic": 0.0, "specular": 0.30},
    "barro_relieve": {"hex": "#D46E44", "roughness": 0.74, "metallic": 0.0, "specular": 0.32},
    "piedra_coral_clara": {"hex": "#F5DFB6", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "piedra_coral_calida": {"hex": "#E3BA82", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "piedra_coral_sombra": {"hex": "#BC9467", "roughness": 0.90, "metallic": 0.0, "specular": 0.20},
    "piedra_coral_base": {"hex": "#D8C6A3", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "piedra_sombra_musgo": {"hex": "#56704C", "roughness": 0.90, "metallic": 0.0, "specular": 0.20},
    "piedra_base": {"hex": "#CBB99B", "roughness": 0.85, "metallic": 0.0, "specular": 0.25},

    # Woods & Bark (category 3: /madera|cedro|banca|canoa|mecedora/i — rigid, NO wind sway!)
    "madera_cedro_yugo": {"hex": "#62331A", "roughness": 0.74, "metallic": 0.0, "specular": 0.30},
    "madera_cedro_mecedora": {"hex": "#7D4322", "roughness": 0.62, "metallic": 0.0, "specular": 0.36},
    "madera_oscura_torneada": {"hex": "#4E2916", "roughness": 0.66, "metallic": 0.0, "specular": 0.34},
    "madera_raiz_oscura": {"hex": "#4A3222", "roughness": 0.90, "metallic": 0.0, "specular": 0.20},
    "madera_tronco_oscuro": {"hex": "#5C402B", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "corteza_musgo_humedo": {"hex": "#415A34", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},

    # Foliage & Flowers (category 7: /follaje|hoja|palma|flor|begonia|fronda|blossom|leaf|canopy|manglar/i)
    "follaje_begonia_oscuro": {"hex": "#1B5630", "roughness": 0.50, "metallic": 0.0, "specular": 0.42, "double_sided": True},
    "follaje_begonia_medio": {"hex": "#357B3A", "roughness": 0.46, "metallic": 0.0, "specular": 0.44, "double_sided": True},
    "follaje_begonia_sol": {"hex": "#689F3F", "roughness": 0.44, "metallic": 0.0, "specular": 0.46, "double_sided": True},
    "flor_begonia_rosa": {"hex": "#F0648B", "roughness": 0.52, "metallic": 0.0, "specular": 0.38},
    "flor_begonia_coral": {"hex": "#F58654", "roughness": 0.50, "metallic": 0.0, "specular": 0.38},
    "flor_begonia_sol": {"hex": "#FFCA48", "roughness": 0.48, "metallic": 0.0, "specular": 0.40},
    "follaje_cienaga_oscuro": {"hex": "#16462B", "roughness": 0.72, "metallic": 0.0, "specular": 0.28},
    "follaje_cienaga_medio": {"hex": "#2B6A37", "roughness": 0.66, "metallic": 0.0, "specular": 0.32},
    "follaje_cienaga_sol": {"hex": "#578C36", "roughness": 0.60, "metallic": 0.0, "specular": 0.34},
    "hoja_liana_cienaga": {"hex": "#387237", "roughness": 0.58, "metallic": 0.0, "specular": 0.34, "double_sided": True},

    # Organic / Cane / Feathers / Emissive accents (category 0)
    "tierra_humeda": {"hex": "#3D271A", "roughness": 0.95, "metallic": 0.0, "specular": 0.14},
    "tejido_rejilla_paja": {"hex": "#D7B276", "roughness": 0.78, "metallic": 0.0, "specular": 0.26},
    "pluma_garza_blanca": {"hex": "#FFF9EC", "roughness": 0.56, "metallic": 0.0, "specular": 0.36},
    "pluma_garza_crema": {"hex": "#F3E6CC", "roughness": 0.60, "metallic": 0.0, "specular": 0.34},
    "pluma_garza_sombra": {"hex": "#D5D9D8", "roughness": 0.62, "metallic": 0.0, "specular": 0.32},
    "pluma_garza_punta": {"hex": "#ECE7DA", "roughness": 0.58, "metallic": 0.0, "specular": 0.34, "double_sided": True},
    "pico_ocre": {"hex": "#E8A225", "roughness": 0.40, "metallic": 0.0, "specular": 0.48},
    "pata_oscura": {"hex": "#353A36", "roughness": 0.65, "metallic": 0.0, "specular": 0.32},
    "ojo_negro": {"hex": "#181B20", "roughness": 0.14, "metallic": 0.0, "specular": 0.80, "coat": 0.8},
    "ojo_joya_turquesa_emissive": {
        "hex": "#5EF5E6", "roughness": 0.14, "metallic": 0.0, "specular": 0.82,
        "emission_hex": "#4BF2E2", "emission_strength": 1.4,
    },
    "vidrio_farol_ambar": {
        "hex": "#FFD46B", "roughness": 0.20, "metallic": 0.0, "specular": 0.72,
        "emission_hex": "#FFB838", "emission_strength": 1.8,
    },
}


# ---------------------------------------------------------------------------
# 1. pez_dorado_filigrana (~1.2m long, facing glTF +Z / Blender -Y)
# ---------------------------------------------------------------------------

def build_pez_dorado_filigrana() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("pez_dorado_filigrana")

    # Fusiform golden body oriented head at Blender -Y (+Z glTF), tail at +Y (-Z glTF)
    # Total length ~1.20m: body from y=-0.48 (snout) to y=+0.34 (tail peduncle), caudal fin to y=+0.72
    stations = [
        # (y, rx_width, rz_height, z_off, is_ring)
        (-0.48, 0.012, 0.018, 0.010, False),
        (-0.44, 0.044, 0.068, 0.012, False),
        (-0.37, 0.080, 0.125, 0.014, True),   # head / brow ring
        (-0.29, 0.105, 0.172, 0.015, True),   # gill operculum ridge
        (-0.21, 0.118, 0.202, 0.012, False),
        (-0.13, 0.122, 0.214, 0.008, True),   # filigree scale band 1
        (-0.04, 0.116, 0.208, 0.004, False),
        (0.05, 0.104, 0.188, 0.002, True),    # filigree scale band 2
        (0.14, 0.085, 0.156, 0.000, False),
        (0.22, 0.062, 0.116, 0.000, True),    # filigree scale band 3
        (0.29, 0.040, 0.076, 0.002, False),
        (0.35, 0.028, 0.058, 0.004, True),    # tail collar
        (0.39, 0.022, 0.050, 0.004, False),
    ]
    segs = 14
    rings: List[List] = []
    for idx, (y, rx, rz, z0, is_ring) in enumerate(stations):
        # Gentle living S-swim undulation along X
        sway_x = 0.026 * math.sin((y + 0.48) * 4.2)
        scale_bump = 1.08 if is_ring else 1.0
        ring = []
        for j in range(segs):
            th = (2.0 * math.pi * j) / segs
            # Slightly keeled dorsal/ventral diamond fish cross-section
            keel = 1.0 + 0.06 * math.cos(2.0 * th)
            px = sway_x + math.cos(th) * rx * scale_bump
            pz = 0.26 + z0 + math.sin(th) * rz * scale_bump * keel
            ring.append(sb.new_vert((px, y, pz)))
        rings.append(ring)

    for i in range(len(rings) - 1):
        is_band = stations[i][4] or stations[i + 1][4]
        for j in range(segs):
            jn = (j + 1) % segs
            th_mid = (2.0 * math.pi * (j + 0.5)) / segs
            if i <= 2:
                mat = "oro_pulido"
            elif is_band:
                mat = "oro_filigrana" if (j % 2 == 0) else "oro_pulido"
            else:
                mat = "dorado_escama" if math.sin(th_mid) < 0.25 else "oro_filigrana"
            sb.add_face((rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]), mat_name=mat, smooth=True)

    # Cap snout and tail peduncle
    snout = sb.new_vert((0.0, -0.50, 0.27))
    tail_c = sb.new_vert((0.026 * math.sin(0.90 * 4.2), 0.40, 0.264))
    for j in range(segs):
        jn = (j + 1) % segs
        sb.add_face((snout, rings[0][jn], rings[0][j]), mat_name="oro_pulido", smooth=True)
        sb.add_face((tail_c, rings[-1][j], rings[-1][jn]), mat_name="oro_filigrana", smooth=True)

    # Ornate chased filigree gold rings encircling body at 4 stations
    for y_r, rx_r, rz_r in ((-0.28, 0.112, 0.180), (-0.11, 0.128, 0.220), (0.07, 0.108, 0.190), (0.24, 0.064, 0.118)):
        sway = 0.026 * math.sin((y_r + 0.48) * 4.2)
        pts = []
        rads = []
        for k in range(18):
            a = (2.0 * math.pi * k) / 18
            pts.append(Vector((sway + math.cos(a) * rx_r, y_r, 0.268 + math.sin(a) * rz_r)))
            rads.append(0.0085 + 0.003 * abs(math.sin(6.0 * a)))
        sb.add_tube(pts, rads, radial_segments=5, default_mat="oro_pulido", closed=True)

    # Sweeping ribbed dorsal crest fin (top)
    dorsal_base = [
        Vector((0.026 * math.sin((y + 0.48) * 4.2), y, 0.26 + 0.205 * math.sin(math.pi * clamp((y + 0.32) / 0.65, 0.05, 0.95))))
        for y in (-0.20, -0.11, -0.02, 0.07, 0.16, 0.24)
    ]
    dorsal_tip = [
        Vector((0.026 * math.sin((y + 0.48) * 4.2) + 0.012 * math.sin(i), y + 0.08, z))
        for i, (y, z) in enumerate((
            (-0.18, 0.56), (-0.09, 0.62), (0.01, 0.60), (0.11, 0.55), (0.20, 0.50), (0.28, 0.44),
        ))
    ]
    for i in range(len(dorsal_base) - 1):
        b0, b1 = dorsal_base[i], dorsal_base[i + 1]
        t0, t1 = dorsal_tip[i], dorsal_tip[i + 1]
        m0 = b0.lerp(t0, 0.52) + Vector((0.014, 0.02, 0.02))
        m1 = b1.lerp(t1, 0.52) + Vector((0.014, 0.02, 0.02))
        vb0, vb1 = sb.new_vert(b0), sb.new_vert(b1)
        vm0, vm1 = sb.new_vert(m0), sb.new_vert(m1)
        vt0, vt1 = sb.new_vert(t0), sb.new_vert(t1)
        sb.add_face((vb0, vb1, vm1, vm0), mat_name="oro_aleta", smooth=True, is_solid=False, up_hint=Vector((1, 0, 0)))
        sb.add_face((vm0, vm1, vt1, vt0), mat_name="oro_aleta", smooth=True, is_solid=False, up_hint=Vector((1, 0, 0)))
        sb.add_tube([b0, m0, t0], [0.008, 0.006, 0.003], radial_segments=4, default_mat="oro_pulido")

    # Dramatic forked crescent caudal tail fin (sweeping to y=+0.72 -> total ~1.22m long)
    tail_root = Vector((0.026 * math.sin(0.86 * 4.2), 0.36, 0.264))
    for lobe_sign in (-1.0, 1.0):
        # Upper & lower crescent lobes with gold spine rib
        lobe_pts = [
            tail_root + Vector((0.0, 0.0, lobe_sign * 0.02)),
            tail_root + Vector((0.015 * lobe_sign, 0.15, lobe_sign * 0.14)),
            tail_root + Vector((0.025 * lobe_sign, 0.29, lobe_sign * 0.25)),
            tail_root + Vector((0.018 * lobe_sign, 0.36, lobe_sign * 0.29)),
        ]
        sb.add_tube(lobe_pts, [0.014, 0.010, 0.006, 0.003], radial_segments=5, default_mat="oro_pulido")
        # Inner trailing webbing to forked center notch
        notch_pt = tail_root + Vector((0.0, 0.18, 0.0))
        prev_o = sb.new_vert(lobe_pts[0])
        prev_i = sb.new_vert(tail_root)
        for k in range(1, len(lobe_pts)):
            t = k / (len(lobe_pts) - 1)
            vo = sb.new_vert(lobe_pts[k])
            vi = sb.new_vert(tail_root.lerp(notch_pt, t * 0.85) + Vector((0.0, 0.0, lobe_sign * 0.09 * (t ** 1.5))))
            sb.add_face((prev_i, prev_o, vo, vi), mat_name="oro_aleta", smooth=True, is_solid=False, up_hint=Vector((1, 0, 0)))
            prev_o, prev_i = vo, vi

    # Sweeping paired pectoral & ventral fins
    for side in (-1.0, 1.0):
        # Pectoral wing-fin
        sb.add_curved_blade(
            origin=Vector((side * 0.105, -0.22, 0.21)),
            forward=Vector((side * 0.62, 0.72, -0.24)),
            up=Vector((0.0, 0.15, 1.0)),
            length=0.34,
            max_width=0.14,
            arch_up=0.04,
            tip_drop=0.05,
            mat_name="oro_aleta",
            steps=5,
            twist_rad=side * 0.25,
        )
        # Smaller ventral pelvic fin
        sb.add_curved_blade(
            origin=Vector((side * 0.055, -0.02, 0.10)),
            forward=Vector((side * 0.35, 0.85, -0.35)),
            up=Vector((0.0, 0.2, 1.0)),
            length=0.20,
            max_width=0.08,
            arch_up=0.02,
            tip_drop=0.04,
            mat_name="oro_aleta",
            steps=4,
        )
        # Recessed gold bezel + luminous turquoise jewel eye
        eye_c = Vector((side * 0.072, -0.35, 0.305))
        sb.add_torus(eye_c, major_r=0.026, minor_rx=0.007, axis="X", major_segs=14, minor_segs=6, mat_name="oro_pulido")
        sb.add_ellipsoid(eye_c + Vector((side * 0.008, 0.0, 0.0)), (0.016, 0.022, 0.022), subdiv=1, default_mat="ojo_joya_turquesa_emissive")

    return sb, True


# ---------------------------------------------------------------------------
# 2. campana_horas_bronce (~0.90m tall, cast colonial bronze bell + yoke + clapper)
# ---------------------------------------------------------------------------

def build_campana_horas_bronce() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("campana_horas_bronce")

    # Outer & inner wall bell profile (hollow cast bronze bell, z=0.08..0.68m)
    outer_prof = [
        (0.320, 0.080),  # flared sound-bow outer lip
        (0.335, 0.098),  # thick striking bead
        (0.285, 0.145),  # lower sound-bow cove
        (0.232, 0.220),  # lower waist
        (0.238, 0.235),  # molded relief ring 1
        (0.225, 0.248),
        (0.198, 0.350),  # waist taper
        (0.178, 0.460),  # upper waist
        (0.186, 0.478),  # molded relief ring 2 (inscription band)
        (0.172, 0.495),
        (0.164, 0.565),  # upper inscription band
        (0.170, 0.580),  # molded shoulder ridge
        (0.148, 0.625),  # curved shoulder dome
        (0.088, 0.665),  # crown cap
        (0.020, 0.678),
    ]
    def bell_mat(i: int, _th: float) -> str:
        if i in (0, 1, 4, 8, 11):
            return "bronce_relieve"
        if i in (5, 9):
            return "bronce_patina_oscura"
        return "bronce_campana"

    sb.add_lathe(outer_prof, segments=28, mat_fn=bell_mat, smooth=True, cap_bottom=False, cap_top=True)

    # Inner hollow cavity wall (visible from below!)
    inner_prof = [
        (0.320, 0.080),
        (0.275, 0.095),
        (0.235, 0.155),
        (0.172, 0.340),
        (0.135, 0.540),
        (0.045, 0.630),
    ]
    sb.add_lathe(list(reversed(inner_prof)), segments=22, default_mat="bronce_patina_oscura", smooth=True, cap_bottom=True, cap_top=False)

    # Embossed decorative bronze bead band around waist (16 raised studs)
    for k in range(16):
        a = (2.0 * math.pi * k) / 16
        sb.add_ellipsoid(
            Vector((math.cos(a) * 0.174, math.sin(a) * 0.174, 0.530)),
            (0.015, 0.015, 0.018),
            subdiv=0,
            default_mat="bronce_relieve",
        )

    # Hanging inner clapper rod + heavy spherical striker ball extending down to z=0.0
    sb.add_tube(
        [Vector((0.0, 0.0, 0.61)), Vector((0.0, 0.0, 0.09))],
        [0.014, 0.016],
        radial_segments=8,
        default_mat="hierro_metal_herraje",
    )
    sb.add_ellipsoid(Vector((0.0, 0.0, 0.068)), (0.056, 0.056, 0.068), subdiv=1, default_mat="bronce_relieve")
    sb.add_ellipsoid(Vector((0.0, 0.0, 0.014)), (0.022, 0.022, 0.014), subdiv=0, default_mat="bronce_campana")

    # Sculpted baroque crown loops (canons) attaching bell to cedar yoke
    for k in range(4):
        a = k * (math.pi * 0.5) + math.pi * 0.25
        c_dir = Vector((math.cos(a), math.sin(a), 0.0))
        arc_pts = [
            c_dir * 0.085 + Vector((0.0, 0.0, 0.65)),
            c_dir * 0.105 + Vector((0.0, 0.0, 0.72)),
            c_dir * 0.050 + Vector((0.0, 0.0, 0.76)),
            Vector((0.0, 0.0, 0.74)),
        ]
        sb.add_tube(arc_pts, [0.022, 0.020, 0.018, 0.020], radial_segments=6, default_mat="bronce_relieve")

    # Carved colonial cedar headstock yoke beam + iron straps & pivot gudgeons (top at z=0.90m)
    sb.add_box((0.0, 0.0, 0.795), (0.66, 0.15, 0.12), "madera_cedro_yugo", bevel=0.016)
    sb.add_box((0.0, 0.0, 0.865), (0.34, 0.13, 0.06), "madera_cedro_yugo", bevel=0.012)
    for sx in (-0.16, 0.16):
        sb.add_box((sx, 0.0, 0.795), (0.032, 0.166, 0.138), "hierro_metal_herraje", bevel=0.005)
    # Side iron pivot pins
    sb.add_tube(
        [Vector((-0.38, 0.0, 0.795)), Vector((0.38, 0.0, 0.795))],
        [0.022, 0.022],
        radial_segments=8,
        default_mat="hierro_metal_herraje",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 3. urna_begonias_florida (~1.40m tall, terracotta/brass urn + lush begonias)
# ---------------------------------------------------------------------------

def build_urna_begonias_florida() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("urna_begonias_florida")
    rng = random.Random(307)

    # Stepped octagonal terracotta pedestal plinth
    sb.add_box((0.0, 0.0, 0.045), (0.56, 0.56, 0.09), "barro_urna", bevel=0.05)
    sb.add_box((0.0, 0.0, 0.110), (0.44, 0.44, 0.05), "barro_relieve", bevel=0.04)

    # Fluted classical colonial terracotta urn body (z=0.13..0.82m)
    urn_prof = [
        (0.18, 0.13),
        (0.12, 0.21),  # pedestal waist
        (0.15, 0.27),  # lower collar
        (0.24, 0.34),  # lower belly
        (0.32, 0.48),  # wide fluted belly
        (0.31, 0.58),
        (0.24, 0.68),  # neck cove
        (0.29, 0.74),  # brass collar seat
        (0.34, 0.78),  # flared rim lip
        (0.33, 0.82),  # top rim
        (0.27, 0.81),  # inner rim
        (0.24, 0.72),  # inner bowl
    ]
    def urn_flute(idx: int, th: float) -> float:
        if 3 <= idx <= 5:
            return 1.0 + 0.045 * math.cos(14.0 * th)
        return 1.0

    def urn_mat(i: int, _th: float) -> str:
        if i in (2, 7, 8):
            return "bronce_aro"
        if i in (3, 4):
            return "barro_relieve"
        return "barro_urna"

    sb.add_lathe(urn_prof, segments=24, mat_fn=urn_mat, flute_fn=urn_flute, smooth=True, cap_bottom=True, cap_top=False)

    # Twin scrolled gilded-brass handles
    for side in (-1.0, 1.0):
        h_pts = [
            Vector((side * 0.27, 0.0, 0.74)),
            Vector((side * 0.43, 0.0, 0.71)),
            Vector((side * 0.45, 0.0, 0.56)),
            Vector((side * 0.37, 0.0, 0.47)),
            Vector((side * 0.30, 0.0, 0.48)),
        ]
        sb.add_tube(h_pts, [0.020, 0.022, 0.019, 0.016, 0.018], radial_segments=7, default_mat="bronce_aro")

    # Rich damp potting earth mound inside urn
    sb.add_ellipsoid(Vector((0.0, 0.0, 0.74)), (0.26, 0.26, 0.08), subdiv=1, default_mat="tierra_humeda")

    # 24 Lush overlapping curved heart-shaped begonia leaves in 3 radial tiers
    golden = 2.39996323
    leaf_mats = ("follaje_begonia_oscuro", "follaje_begonia_medio", "follaje_begonia_sol")
    for i in range(24):
        tier = 0 if i < 10 else (1 if i < 18 else 2)
        az = i * golden + rng.uniform(-0.18, 0.18)
        r_off = 0.06 + (0.14 if tier == 0 else (0.09 if tier == 1 else 0.04))
        z_base = 0.77 + tier * 0.05
        orig = Vector((math.cos(az) * r_off, math.sin(az) * r_off, z_base))
        elev = 0.22 + tier * 0.32 + rng.uniform(-0.08, 0.08)
        fwd = Vector((math.cos(az) * math.cos(elev), math.sin(az) * math.cos(elev), math.sin(elev)))
        l_len = (0.38 - tier * 0.04) * rng.uniform(0.88, 1.12)
        l_w = l_len * rng.uniform(0.68, 0.82)
        # Asymmetric begonia heart-wing profile
        sb.add_curved_blade(
            origin=orig,
            forward=fwd,
            up=Vector((0.0, 0.0, 1.0)),
            length=l_len,
            max_width=l_w,
            arch_up=0.07 + 0.04 * tier,
            tip_drop=0.14 - 0.03 * tier,
            mat_name=leaf_mats[tier],
            steps=5,
            width_profile=lambda t: math.sin(math.pi * (0.08 + 0.90 * t)) ** 0.55 * (1.0 + 0.22 * (1.0 - t)),
            cup_depth=0.14,
            twist_rad=rng.uniform(-0.22, 0.22),
        )

    # 18 Blooming pink-coral-gold begonia flower bouquets rising to z ~ 1.40m
    flower_mats = ("flor_begonia_rosa", "flor_begonia_coral", "flor_begonia_sol")
    for i in range(18):
        az = i * golden + 0.5 + rng.uniform(-0.20, 0.20)
        frac = i / 17.0
        rad = 0.24 * (1.0 - 0.65 * frac) + rng.uniform(-0.03, 0.03)
        z_top = 0.98 + 0.38 * math.sin(frac * math.pi * 0.65 + 0.3) + rng.uniform(-0.04, 0.04)
        stem_base = Vector((math.cos(az) * rad * 0.45, math.sin(az) * rad * 0.45, 0.77))
        bloom_c = Vector((math.cos(az) * rad, math.sin(az) * rad, z_top))
        sb.add_tube(
            [stem_base, stem_base.lerp(bloom_c, 0.5) + Vector((0, 0, 0.04)), bloom_c],
            [0.008, 0.006, 0.004],
            radial_segments=4,
            default_mat="follaje_begonia_medio",
        )
        # Sculpted ruffled 5-petal begonia blossom + golden stamen heart
        fmat = flower_mats[i % 3]
        b_rad = rng.uniform(0.055, 0.082)
        sb.add_ellipsoid(
            center=bloom_c,
            radii=(b_rad, b_rad, b_rad * 0.68),
            rot_euler=(rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), az),
            subdiv=1,
            displace_fn=lambda u, ph=az: 1.0 + 0.22 * math.cos(5.0 * math.atan2(u.y, u.x) + ph) * (1.0 - 0.4 * abs(u.z)),
            default_mat=fmat,
            smooth=True,
        )
        sb.add_ellipsoid(bloom_c + Vector((0, 0, b_rad * 0.42)), (b_rad * 0.32, b_rad * 0.32, b_rad * 0.24), subdiv=0, default_mat="flor_begonia_sol")

    return sb, True


# ---------------------------------------------------------------------------
# 4. astrolabio_mural (~3.0m diameter thin brass celestial astrolabe for walls)
# ---------------------------------------------------------------------------

def build_astrolabio_mural() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("astrolabio_mural")
    # Lies flat in Blender XZ plane (depth along Y ~0.16m, facing Blender -Y -> glTF +Z)
    cz = 1.50
    center = Vector((0.0, 0.0, cz))

    # Concentric celestial zodiac & meridian rings (Ø 3.0m outer)
    sb.add_torus(center, major_r=1.45, minor_rx=0.052, minor_ry=0.044, axis="Y", major_segs=48, minor_segs=8, mat_name="bronce_astrolabio")
    sb.add_torus(center, major_r=1.31, minor_rx=0.026, minor_ry=0.032, axis="Y", major_segs=44, minor_segs=6, mat_name="oro_astrolabio")
    sb.add_torus(center, major_r=0.96, minor_rx=0.024, minor_ry=0.026, axis="Y", major_segs=36, minor_segs=6, mat_name="bronce_oscuro_aro")
    # Eccentric ecliptic rete ring (signature astrolabe asymmetry!)
    sb.add_torus(Vector((0.0, -0.022, cz + 0.24)), major_r=0.72, minor_rx=0.032, minor_ry=0.024, axis="Y", major_segs=36, minor_segs=6, mat_name="oro_astrolabio")
    sb.add_torus(center, major_r=0.40, minor_rx=0.022, minor_ry=0.024, axis="Y", major_segs=28, minor_segs=6, mat_name="oro_astrolabio")

    # 24 radial degree ticks + 12 zodiac medallions between outer rings
    for k in range(24):
        a = (2.0 * math.pi * k) / 24
        ca, sa = math.cos(a), math.sin(a)
        is_major = (k % 2 == 0)
        r_in = 1.24 if is_major else 1.31
        r_out = 1.44
        sb.add_tube(
            [Vector((ca * r_in, -0.01, cz + sa * r_in)), Vector((ca * r_out, -0.01, cz + sa * r_out))],
            [0.016 if is_major else 0.010, 0.016 if is_major else 0.010],
            radial_segments=5,
            default_mat="oro_astrolabio" if is_major else "bronce_astrolabio",
        )
        if is_major:
            # Embossed zodiac star stud
            sb.add_ellipsoid(
                Vector((ca * 1.38, -0.032, cz + sa * 1.38)),
                (0.036, 0.022, 0.036),
                subdiv=0,
                default_mat="oro_astrolabio",
            )

    # 4 cardinal meridian bars + diagonal celestial crossbars
    for k in range(4):
        a = k * (math.pi * 0.5)
        ca, sa = math.cos(a), math.sin(a)
        sb.add_tube(
            [Vector((ca * 0.38, 0.0, cz + sa * 0.38)), Vector((ca * 1.31, 0.0, cz + sa * 1.31))],
            [0.022, 0.018],
            radial_segments=6,
            default_mat="bronce_astrolabio",
        )

    # Diagonal ornate alidade pointer rule across the face
    al_ang = math.radians(28.0)
    ca, sa = math.cos(al_ang), math.sin(al_ang)
    sb.add_tube(
        [Vector((-ca * 1.28, -0.042, cz - sa * 1.28)), Vector((ca * 1.28, -0.042, cz + sa * 1.28))],
        [0.016, 0.016],
        radial_segments=6,
        default_mat="oro_astrolabio",
    )
    for sign in (-1.0, 1.0):
        sb.add_ellipsoid(
            Vector((sign * ca * 1.24, -0.046, cz + sign * sa * 1.24)),
            (0.055, 0.020, 0.055),
            subdiv=0,
            default_mat="oro_pulido",
        )

    # 16-ray central golden sunburst boss
    sb.add_ellipsoid(Vector((0.0, -0.025, cz)), (0.19, 0.058, 0.19), subdiv=1, default_mat="oro_astrolabio")
    sb.add_ellipsoid(Vector((0.0, -0.056, cz)), (0.09, 0.035, 0.09), subdiv=1, default_mat="oro_pulido")
    for k in range(16):
        a = (2.0 * math.pi * k) / 16
        r_tip = 0.58 if k % 2 == 0 else 0.42
        sb.add_tube(
            [Vector((math.cos(a) * 0.16, -0.025, cz + math.sin(a) * 0.16)),
             Vector((math.cos(a) * r_tip, -0.028, cz + math.sin(a) * r_tip))],
            [0.018 if k % 2 == 0 else 0.012, 0.004],
            radial_segments=4,
            default_mat="oro_pulido" if k % 2 == 0 else "bronce_astrolabio",
        )

    # Top throne & suspension ring
    sb.add_box((0.0, 0.0, cz + 1.50), (0.24, 0.07, 0.12), "bronce_astrolabio", bevel=0.015)
    sb.add_torus(Vector((0.0, 0.0, cz + 1.62)), major_r=0.095, minor_rx=0.022, axis="Y", major_segs=18, minor_segs=6, mat_name="oro_astrolabio")

    return sb, True


# ---------------------------------------------------------------------------
# 5. manglar_arco_cienaga (~6.5m tall, dramatic arched Caribbean mangrove)
# ---------------------------------------------------------------------------

def build_manglar_arco_cienaga() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("manglar_arco_cienaga")
    rng = random.Random(512)

    # Twisted mossy upper trunk rising from z=1.55m (suspended by stilt roots!) to z=4.55m
    p0 = Vector((0.0, 0.0, 1.45))
    p1 = Vector((0.26, -0.18, 2.45))
    p2 = Vector((-0.18, 0.22, 3.55))
    p3 = Vector((0.06, -0.08, 4.45))
    t_pts = [cubic_bezier(p0, p1, p2, p3, i / 7.0) for i in range(8)]
    t_rads = [0.34, 0.30, 0.27, 0.25, 0.23, 0.22, 0.21, 0.19]
    sb.add_tube(
        t_pts,
        t_rads,
        radial_segments=8,
        mat_fn=lambda i, _th: "corteza_musgo_humedo" if i in (1, 2, 4) else "madera_tronco_oscuro",
        flute_fn=lambda i, th: 1.0 + 0.10 * math.sin(4.0 * th + i * 0.6),
    )

    # 14 Dramatic sweeping arching mangrove stilt/prop-roots plunging into swamp water (z=0)
    for i in range(14):
        az = i * (2.0 * math.pi / 14) + rng.uniform(-0.18, 0.18)
        h = Vector((math.cos(az), math.sin(az), 0.0))
        lat = Vector((-math.sin(az), math.cos(az), 0.0))
        attach_z = rng.uniform(1.45, 2.45)
        reach = rng.uniform(1.35, 2.25)
        arch_peak = attach_z + rng.uniform(0.10, 0.42)
        side_sway = rng.uniform(-0.24, 0.24)

        r0 = Vector((0.0, 0.0, attach_z)) + h * 0.18
        r1 = h * (reach * 0.42) + lat * side_sway + Vector((0.0, 0.0, arch_peak))
        r2 = h * (reach * 0.86) + lat * (side_sway * 0.5) + Vector((0.0, 0.0, attach_z * 0.52))
        r3 = h * reach + Vector((0.0, 0.0, 0.0))
        pts = [cubic_bezier(r0, r1, r2, r3, k / 6.0) for k in range(7)]
        r_base = rng.uniform(0.068, 0.105)
        rads = [r_base * (1.0 - 0.36 * (k / 6.0)) for k in range(7)]
        sb.add_tube(
            pts,
            rads,
            radial_segments=6,
            mat_fn=lambda k, _th: "corteza_musgo_humedo" if k in (1, 2) else "madera_raiz_oscura",
        )
        # Secondary fork prop-root branching mid-arch down to z=0
        if i % 2 == 0:
            sub_az = az + rng.uniform(-0.38, 0.38)
            sh = Vector((math.cos(sub_az), math.sin(sub_az), 0.0))
            s0 = pts[3]
            s1 = s0 + sh * 0.45 + Vector((0.0, 0.0, -s0.z * 0.35))
            s2 = s0 + sh * 0.72 + Vector((0.0, 0.0, -s0.z))
            sb.add_tube([s0, s1, s2], [r_base * 0.64, r_base * 0.50, r_base * 0.38], radial_segments=5, default_mat="madera_raiz_oscura")

    # 5 Wide gnarled mangrove boughs + canopy anchors
    bough_tips: List[Vector] = []
    vine_anchors: List[Vector] = []
    for b_i in range(5):
        az = b_i * (2.0 * math.pi / 5) + rng.uniform(-0.25, 0.25)
        h = Vector((math.cos(az), math.sin(az), 0.0))
        reach = rng.uniform(1.8, 2.5)
        b0 = p3 + Vector((0, 0, -0.20))
        b1 = b0 + h * (reach * 0.45) + Vector((0, 0, 0.65))
        b2 = b0 + h * reach + Vector((0, 0, rng.uniform(0.95, 1.35)))
        sb.add_tube([b0, b1, b2], [0.15, 0.10, 0.048], radial_segments=6, default_mat="madera_tronco_oscuro")
        bough_tips.append(b2)
        vine_anchors.append(b1 + Vector((0, 0, -0.05)))
        vine_anchors.append(b2 + Vector((0, 0, -0.08)))

        # Aerial drop roots descending toward swamp surface
        if b_i < 3:
            drop_top = b1
            drop_bot = Vector((drop_top.x + rng.uniform(-0.2, 0.2), drop_top.y + rng.uniform(-0.2, 0.2), 0.0))
            sb.add_tube(
                [drop_top, drop_top.lerp(drop_bot, 0.5) + Vector((0.12, -0.08, 0.0)), drop_bot],
                [0.032, 0.026, 0.022],
                radial_segments=4,
                default_mat="madera_raiz_oscura",
            )

    # 34 Lush dark-emerald/jade swamp foliage pillows forming a broad arching mangrove crown (z ~ 4.6..6.5m)
    sun_dir = Vector((-0.42, -0.36, 0.83)).normalized()
    for i in range(34):
        az = i * 2.39996323 + rng.uniform(-0.2, 0.2)
        tier = 0 if i < 12 else (1 if i < 24 else 2)
        rad = rng.uniform(0.25, 2.55) * (1.0 if tier < 2 else 0.55)
        z_c = 4.65 + tier * 0.56 + rng.uniform(-0.18, 0.34)
        c_pos = Vector((p3.x + math.cos(az) * rad, p3.y + math.sin(az) * rad, z_c))
        rx = rng.uniform(0.55, 0.92)
        ry = rng.uniform(0.50, 0.86)
        rz = rng.uniform(0.42, 0.68)
        seed_f = rng.uniform(0.0, 12.0)

        def m_disp(u: Vector, s=seed_f) -> float:
            th = math.atan2(u.y, u.x)
            return 1.0 + 0.16 * math.sin(3.0 * th + s) + 0.12 * math.cos(5.0 * th - s * 1.4) + 0.08 * math.sin(3.0 * u.z + s)

        def m_mat(_fc: Vector, fn: Vector) -> str:
            sc = 0.55 * fn.z + 0.45 * fn.dot(sun_dir)
            if sc > 0.32:
                return "follaje_cienaga_sol"
            if fn.z < -0.20:
                return "follaje_cienaga_oscuro"
            return "follaje_cienaga_medio"

        sb.add_ellipsoid(
            center=c_pos,
            radii=(rx, ry, rz),
            rot_euler=(rng.uniform(-0.18, 0.18), rng.uniform(-0.18, 0.18), az),
            subdiv=1,
            displace_fn=m_disp,
            mat_fn=m_mat,
            smooth=True,
        )
        if i % 2 == 0 and tier <= 1:
            vine_anchors.append(c_pos + Vector((0, 0, -rz * 0.6)))

    # 18 Long hanging misty mangrove vine curtains draping gracefully over the swamp
    for v_i in range(min(18, len(vine_anchors))):
        anc = vine_anchors[v_i]
        v_len = rng.uniform(1.15, 2.35)
        az = rng.uniform(0.0, 6.28)
        pts = [
            anc,
            anc + Vector((math.cos(az) * 0.10, math.sin(az) * 0.10, -v_len * 0.33)),
            anc + Vector((math.cos(az + 0.5) * 0.14, math.sin(az + 0.5) * 0.14, -v_len * 0.68)),
            anc + Vector((math.cos(az + 0.2) * 0.08, math.sin(az + 0.2) * 0.08, -v_len)),
        ]
        sb.add_tube(pts, [0.012, 0.010, 0.008, 0.004], radial_segments=3, default_mat="hoja_liana_cienaga")
        for k in range(1, 4):
            node = pts[k]
            for sgn in (-1.0, 1.0):
                la = az + sgn * 1.2 + k * 0.6
                sb.add_curved_blade(
                    origin=node,
                    forward=Vector((math.cos(la), math.sin(la), -0.45)),
                    up=Vector((0, 0, 1)),
                    length=0.22,
                    max_width=0.075,
                    arch_up=0.02,
                    tip_drop=0.06,
                    mat_name="hoja_liana_cienaga",
                    steps=3,
                )

    return sb, False


# ---------------------------------------------------------------------------
# 6. reloj_filigrana_cienaga (~3.6m tall surreal wrought-gold riverside clock)
# ---------------------------------------------------------------------------

def build_reloj_filigrana_cienaga() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("reloj_filigrana_cienaga")
    # Faces Blender -Y -> glTF +Z
    # 1. Carved weathered coral-stone & mossy pedestal base (z=0..1.18m)
    sb.add_box((0.0, 0.0, 0.14), (1.36, 0.92, 0.28), "piedra_coral_base", bevel=0.06)
    sb.add_box((0.0, 0.0, 0.42), (1.02, 0.68, 0.30), "piedra_coral_base", bevel=0.05)
    sb.add_box((0.0, 0.0, 0.72), (0.76, 0.52, 0.34), "piedra_coral_base", bevel=0.04)
    sb.add_box((0.0, 0.0, 0.94), (0.94, 0.62, 0.12), "bronce_envejecido", bevel=0.02)
    # Moss patches clinging to plinth corners
    for mx, my, mz in ((-0.52, -0.32, 0.25), (0.48, 0.28, 0.22), (-0.34, 0.24, 0.55)):
        sb.add_ellipsoid(Vector((mx, my, mz)), (0.20, 0.16, 0.09), subdiv=1, default_mat="piedra_sombra_musgo")

    # Twin sweeping wrought-gold scrollwork stanchions cradling the giant clock ring
    clock_z = 2.15
    clock_c = Vector((0.0, 0.0, clock_z))
    for side in (-1.0, 1.0):
        st_pts = [
            Vector((side * 0.34, 0.0, 0.98)),
            Vector((side * 0.76, 0.0, 1.18)),
            Vector((side * 1.04, 0.0, 1.56)),
            Vector((side * 1.02, 0.0, 1.92)),
        ]
        sb.add_tube(st_pts, [0.055, 0.046, 0.038, 0.032], radial_segments=8, default_mat="bronce_envejecido")
        # Inner decorative scroll volute
        sc_pts = [
            Vector((side * 0.56, 0.0, 1.14)),
            Vector((side * 0.72, 0.0, 1.38)),
            Vector((side * 0.52, 0.0, 1.48)),
            Vector((side * 0.46, 0.0, 1.32)),
        ]
        sb.add_tube(sc_pts, [0.026, 0.022, 0.018, 0.014], radial_segments=6, default_mat="oro_filigrana")

    # 2. Surreal monumental openwork wrought-gold clock rings (Ø 2.18m)
    sb.add_torus(clock_c, major_r=1.06, minor_rx=0.058, minor_ry=0.068, axis="Y", major_segs=44, minor_segs=8, mat_name="oro_filigrana")
    sb.add_torus(clock_c, major_r=0.86, minor_rx=0.028, minor_ry=0.040, axis="Y", major_segs=40, minor_segs=6, mat_name="bronce_envejecido")
    sb.add_torus(clock_c, major_r=0.34, minor_rx=0.022, minor_ry=0.030, axis="Y", major_segs=28, minor_segs=6, mat_name="oro_filigrana")

    # 12 Ornate Roman-style radial hour bars, filigree arches & perimeter jewel finials
    for k in range(12):
        a = (2.0 * math.pi * k) / 12
        ca, sa = math.cos(a), math.sin(a)
        is_card = (k % 3 == 0)
        # Spoke from inner rosette to bezel
        sb.add_tube(
            [Vector((ca * 0.34, 0.0, clock_z + sa * 0.34)), Vector((ca * 0.86, 0.0, clock_z + sa * 0.86))],
            [0.024 if is_card else 0.014, 0.018 if is_card else 0.012],
            radial_segments=5,
            default_mat="oro_filigrana" if is_card else "bronce_envejecido",
        )
        # Roman-style hour marker bar between inner & outer rings
        sb.add_box(
            (ca * 0.96, 0.0, clock_z + sa * 0.96),
            (0.055 if is_card else 0.034, 0.082, 0.16),
            "oro_manecillas" if is_card else "oro_filigrana",
            rot=(0.0, a - math.pi * 0.5, 0.0),
            bevel=0.006,
        )
        # Filigree scallop arch linking adjacent spokes
        a_next = (2.0 * math.pi * (k + 1)) / 12
        a_mid = 0.5 * (a + a_next)
        arc_pts = [
            Vector((math.cos(a) * 0.62, 0.0, clock_z + math.sin(a) * 0.62)),
            Vector((math.cos(a_mid) * 0.78, 0.0, clock_z + math.sin(a_mid) * 0.78)),
            Vector((math.cos(a_next) * 0.62, 0.0, clock_z + math.sin(a_next) * 0.62)),
        ]
        sb.add_tube(arc_pts, [0.014, 0.016, 0.014], radial_segments=4, default_mat="oro_filigrana")

    # Central filigree boss + surreal asymmetric sculpted clock hands (front & back readable!)
    sb.add_ellipsoid(clock_c, (0.14, 0.11, 0.14), subdiv=1, default_mat="oro_manecillas")
    for face_y in (-0.072, 0.072):
        # Hour hand (~10 o'clock)
        ha = math.radians(142.0)
        sb.add_tube(
            [Vector((0.0, face_y, clock_z)), Vector((math.cos(ha) * 0.58, face_y, clock_z + math.sin(ha) * 0.58))],
            [0.034, 0.006],
            radial_segments=5,
            default_mat="oro_manecillas",
        )
        # Long ornate minute hand (~2 o'clock)
        ma = math.radians(32.0)
        sb.add_tube(
            [Vector((-math.cos(ma) * 0.16, face_y * 1.15, clock_z - math.sin(ma) * 0.16)),
             Vector((math.cos(ma) * 0.82, face_y * 1.15, clock_z + math.sin(ma) * 0.82))],
            [0.022, 0.005],
            radial_segments=5,
            default_mat="oro_manecillas",
        )

    # Crowning crescent-moon & spire finial reaching z ~ 3.60m
    sb.add_tube(
        [Vector((0.0, 0.0, clock_z + 1.06)), Vector((0.0, 0.0, 3.58))],
        [0.042, 0.008],
        radial_segments=6,
        default_mat="oro_filigrana",
    )
    cres_pts = [
        Vector((-0.24, 0.0, 3.44)),
        Vector((-0.12, 0.0, 3.24)),
        Vector((0.0, 0.0, 3.19)),
        Vector((0.12, 0.0, 3.24)),
        Vector((0.24, 0.0, 3.44)),
    ]
    sb.add_tube(cres_pts, [0.008, 0.024, 0.032, 0.024, 0.008], radial_segments=6, default_mat="oro_manecillas")
    sb.add_ellipsoid(Vector((0.0, 0.0, 3.46)), (0.055, 0.055, 0.055), subdiv=0, default_mat="oro_manecillas")

    return sb, True


# ---------------------------------------------------------------------------
# 7. arco_patio_coral (~3.2m tall, ~2.4m wide carved colonial coral-stone arch)
# ---------------------------------------------------------------------------

def build_arco_patio_coral() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("arco_patio_coral")
    # Open portal: clear width 1.56m (x in [-0.78, +0.78]), clear height ~2.55m, total ~2.44m x 3.20m x 0.72m
    pil_x = 0.99  # pilaster centers at +/-0.99m, width 0.42m -> inner edge at +/-0.78m, outer at +/-1.20m

    for side in (-1.0, 1.0):
        px = side * pil_x
        # Stepped molded plinth base
        sb.add_box((px, 0.0, 0.11), (0.52, 0.72, 0.22), "piedra_coral_sombra", bevel=0.025)
        sb.add_box((px, 0.0, 0.28), (0.46, 0.64, 0.14), "piedra_coral_calida", bevel=0.02)
        sb.add_box((px, 0.0, 0.365), (0.48, 0.66, 0.035), "bronce_moldura", bevel=0.008)

        # Main carved coral-stone pilaster shaft (stacked ashlar courses for carved relief!)
        for c_i in range(5):
            cz = 0.54 + c_i * 0.30
            mat_c = "piedra_coral_clara" if c_i % 2 == 0 else "piedra_coral_calida"
            sb.add_box((px, 0.0, cz), (0.42, 0.56, 0.292), mat_c, bevel=0.018)

        # Vertical gilded brass inlay trim along inner portal reveal
        sb.add_box((side * 0.775, -0.25, 1.12), (0.04, 0.05, 1.50), "bronce_moldura", bevel=0.006)
        sb.add_box((side * 0.775, 0.25, 1.12), (0.04, 0.05, 1.50), "bronce_moldura", bevel=0.006)

        # Molded Tuscan impost capital at arch springing (z=1.89..2.08m)
        sb.add_box((px, 0.0, 1.94), (0.47, 0.62, 0.08), "piedra_coral_sombra", bevel=0.016)
        sb.add_box((px, 0.0, 2.02), (0.54, 0.70, 0.09), "piedra_coral_clara", bevel=0.02)
        sb.add_box((px, 0.0, 2.075), (0.55, 0.71, 0.028), "oro_detalle", bevel=0.006)

    # 11 Individually beveled radial coral-stone arch voussoirs spanning from x=-0.99 to +0.99
    spring_z = 2.04
    arch_r = 0.96  # inner intrados ~0.76m radius -> arch crown clearance ~2.60m!
    n_v = 11
    for i in range(n_v):
        t = (i + 0.5) / n_v
        ang = math.pi * (1.0 - t)  # pi (left) to 0 (right)
        is_key = (i == n_v // 2)
        vx = math.cos(ang) * arch_r
        vz = spring_z + math.sin(ang) * (arch_r * 0.80)
        w_v = 0.34 if is_key else 0.27
        h_v = 0.44 if is_key else 0.34
        d_v = 0.66 if is_key else 0.56
        mat_v = "piedra_coral_clara" if (is_key or i % 2 == 0) else "piedra_coral_calida"
        sb.add_box(
            (vx, 0.0, vz),
            (w_v, d_v, h_v),
            mat_v,
            rot=(0.0, -(ang - math.pi * 0.5), 0.0),
            bevel=0.02,
        )
        if is_key:
            # Gilded brass emblem medallion on the keystone front & back
            for ky in (-0.34, 0.34):
                sb.add_ellipsoid(Vector((vx, ky, vz)), (0.09, 0.035, 0.11), subdiv=1, default_mat="oro_detalle")

    # Stepped colonial spandrel frieze & dental cornice entablature (z=2.76..3.16m)
    for side in (-1.0, 1.0):
        sb.add_box((side * 0.86, 0.0, 2.66), (0.64, 0.52, 0.34), "piedra_coral_calida", bevel=0.02)
        # Corner brass rosettes on spandrels
        for ry in (-0.27, 0.27):
            sb.add_ellipsoid(Vector((side * 0.94, ry, 2.62)), (0.068, 0.026, 0.068), subdiv=0, default_mat="oro_detalle")

    sb.add_box((0.0, 0.0, 2.92), (2.34, 0.62, 0.14), "piedra_coral_sombra", bevel=0.018)
    sb.add_box((0.0, 0.0, 3.01), (2.42, 0.68, 0.04), "bronce_moldura", bevel=0.008)
    sb.add_box((0.0, 0.0, 3.11), (2.52, 0.74, 0.16), "piedra_coral_clara", bevel=0.024)

    # Small carved stone finial orbs crowning both corners (top z ~ 3.24m)
    for side in (-1.0, 1.0):
        sb.add_ellipsoid(Vector((side * 1.06, 0.0, 3.22)), (0.09, 0.09, 0.08), subdiv=1, default_mat="bronce_moldura")

    return sb, True


# ---------------------------------------------------------------------------
# 8. farol_patio_colgante (~2.2m tall colonial wrought-iron post + amber lantern)
# ---------------------------------------------------------------------------

def build_farol_patio_colgante() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("farol_patio_colgante")

    # Stepped octagonal coral-stone & cast-iron base
    sb.add_lathe(
        [(0.24, 0.0), (0.24, 0.10), (0.19, 0.14), (0.16, 0.26), (0.12, 0.30)],
        segments=8,
        mat_fn=lambda i, _th: "piedra_base" if i < 2 else "hierro_forjado",
        smooth=False,
    )

    # Fluted tapered wrought-iron post rising to z=2.14m
    post_prof = [
        (0.068, 0.30),
        (0.056, 0.85),
        (0.072, 0.90),  # brass mid-collar
        (0.052, 0.94),
        (0.044, 1.72),
        (0.058, 1.77),  # upper collar
        (0.040, 2.08),
        (0.014, 2.16),
    ]
    sb.add_lathe(
        post_prof,
        segments=10,
        mat_fn=lambda i, _th: "bronce_remate" if i in (1, 2, 4, 5) else "hierro_forjado",
        smooth=True,
    )
    sb.add_ellipsoid(Vector((0.0, 0.0, 2.18)), (0.036, 0.036, 0.048), subdiv=1, default_mat="bronce_remate")

    # Sweeping colonial wrought-iron S-scroll bracket extending toward -Y (+Z glTF)
    br_pts = [
        Vector((0.0, -0.04, 1.88)),
        Vector((0.0, -0.22, 2.18)),
        Vector((0.0, -0.44, 2.12)),
        Vector((0.0, -0.52, 1.96)),
    ]
    sb.add_tube(br_pts, [0.022, 0.020, 0.018, 0.016], radial_segments=6, default_mat="hierro_forjado")
    # Lower decorative C-scroll brace under bracket
    brace_pts = [
        Vector((0.0, -0.04, 1.48)),
        Vector((0.0, -0.18, 1.62)),
        Vector((0.0, -0.28, 1.88)),
        Vector((0.0, -0.34, 2.04)),
    ]
    sb.add_tube(brace_pts, [0.016, 0.014, 0.014, 0.013], radial_segments=5, default_mat="hierro_forjado")
    # Small decorative brass rosette inside scroll
    sb.add_ellipsoid(Vector((0.0, -0.20, 1.82)), (0.028, 0.028, 0.028), subdiv=0, default_mat="bronce_remate")

    # Suspension chain & hanging hexagonal colonial amber-glass lantern (centered at y=-0.52)
    ly = -0.52
    sb.add_tube([Vector((0.0, ly, 1.96)), Vector((0.0, ly, 1.82))], [0.010, 0.010], radial_segments=5, default_mat="hierro_forjado")

    # Pagoda lantern roof cap + brass finial
    sb.add_lathe(
        [(0.014, 1.83), (0.045, 1.78), (0.145, 1.70), (0.205, 1.63), (0.170, 1.61)],
        segments=6,
        center=Vector((0.0, ly, 0.0)),
        mat_fn=lambda i, _th: "bronce_remate" if i == 0 else "hierro_forjado",
        smooth=False,
    )
    # Glowing hexagonal amber-glass core
    sb.add_lathe(
        [(0.095, 1.32), (0.145, 1.61)],
        segments=6,
        center=Vector((0.0, ly, 0.0)),
        default_mat="vidrio_farol_ambar",
        smooth=False,
        cap_bottom=True,
        cap_top=True,
    )
    # 6 Wrought-iron corner cage ribs + bottom base cup & drop finial
    for k in range(6):
        a = (2.0 * math.pi * k) / 6
        ca, sa = math.cos(a), math.sin(a)
        sb.add_tube(
            [Vector((ca * 0.112, ly + sa * 0.112, 1.30)), Vector((ca * 0.168, ly + sa * 0.168, 1.62))],
            [0.010, 0.011],
            radial_segments=4,
            default_mat="hierro_forjado",
        )
    sb.add_lathe(
        [(0.012, 1.21), (0.042, 1.26), (0.125, 1.31), (0.105, 1.33)],
        segments=6,
        center=Vector((0.0, ly, 0.0)),
        mat_fn=lambda i, _th: "bronce_remate" if i == 0 else "hierro_forjado",
        smooth=False,
    )

    return sb, True


# ---------------------------------------------------------------------------
# 9. garza_blanca_posada (~0.95m tall graceful perched white Caribbean heron)
# ---------------------------------------------------------------------------

def build_garza_blanca_posada() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("garza_blanca_posada")
    # Faces Blender -Y -> glTF +Z

    # Slender dark stilt legs with slight organic knee bend + splayed 3-toed feet on Z=0
    for side in (-1.0, 1.0):
        lx = side * 0.052
        hip = Vector((lx, 0.02, 0.43))
        knee = Vector((lx * 1.05, 0.045, 0.23))
        ankle = Vector((lx, 0.01, 0.015))
        sb.add_tube([hip, knee, ankle], [0.015, 0.010, 0.008], radial_segments=6, default_mat="pata_oscura")
        # Splayed toes resting flat on Z=0
        for toe_ang, toe_len in ((-0.45, 0.095), (0.0, 0.115), (0.45, 0.095), (math.pi, 0.065)):
            t_dir = Vector((math.sin(toe_ang), -math.cos(toe_ang), 0.0))
            sb.add_tube(
                [ankle, ankle + t_dir * toe_len + Vector((0, 0, -0.008))],
                [0.007, 0.003],
                radial_segments=4,
                default_mat="pata_oscura",
            )

    # Poised sleek teardrop body tilted gently upward toward breast
    body_c = Vector((0.0, 0.02, 0.50))
    sb.add_ellipsoid(
        center=body_c,
        radii=(0.115, 0.245, 0.132),
        rot_euler=(math.radians(24.0), 0.0, 0.0),
        subdiv=2,
        displace_fn=lambda u: 1.0 - 0.18 * max(0.0, u.y) + 0.06 * math.cos(2.0 * u.x),
        mat_fn=lambda _fc, fn: "pluma_garza_sombra" if fn.z < -0.25 else "pluma_garza_blanca",
        smooth=True,
    )

    # Layered folded wing coverts & delicate trailing nuptial back plumes (aigrettes)
    for side in (-1.0, 1.0):
        sb.add_ellipsoid(
            center=Vector((side * 0.092, 0.06, 0.50)),
            radii=(0.042, 0.225, 0.105),
            rot_euler=(math.radians(20.0), side * math.radians(-10.0), side * math.radians(8.0)),
            subdiv=1,
            default_mat="pluma_garza_crema",
        )
    # Tapered tail feathers extending back/down
    sb.add_curved_blade(
        origin=Vector((0.0, 0.19, 0.43)),
        forward=Vector((0.0, 0.90, -0.42)),
        up=Vector((0.0, 0.42, 0.90)),
        length=0.22,
        max_width=0.10,
        arch_up=0.02,
        tip_drop=0.05,
        mat_name="pluma_garza_sombra",
        steps=4,
    )

    # Elegant high S-curved white heron neck rising to head at z ~ 0.90m
    n0 = Vector((0.0, -0.14, 0.57))
    n1 = Vector((0.0, -0.24, 0.67))
    n2 = Vector((0.0, -0.09, 0.80))
    n3 = Vector((0.0, -0.17, 0.905))
    neck_pts = [cubic_bezier(n0, n1, n2, n3, k / 9.0) for k in range(10)]
    neck_rads = [0.058, 0.046, 0.036, 0.031, 0.028, 0.026, 0.025, 0.025, 0.026, 0.028]
    sb.add_tube(neck_pts, neck_rads, radial_segments=8, default_mat="pluma_garza_blanca")

    # Refined heron head + flowing occipital crest plume
    head_c = Vector((0.0, -0.195, 0.918))
    sb.add_ellipsoid(head_c, (0.034, 0.066, 0.036), subdiv=1, default_mat="pluma_garza_blanca")
    # Delicate crest plume trailing backward from crown
    sb.add_tube(
        [head_c + Vector((0, 0.03, 0.022)), head_c + Vector((0, 0.11, 0.026)), head_c + Vector((0, 0.18, 0.005))],
        [0.011, 0.006, 0.002],
        radial_segments=4,
        default_mat="pluma_garza_crema",
    )

    # Sharp golden-ochre dagger beak pointing forward (-Y)
    beak_pts = [
        head_c + Vector((0.0, -0.052, 0.002)),
        head_c + Vector((0.0, -0.135, -0.006)),
        head_c + Vector((0.0, -0.215, -0.014)),
    ]
    sb.add_tube(beak_pts, [0.018, 0.010, 0.0025], radial_segments=6, default_mat="pico_ocre")

    # Glossy dark eyes
    for side in (-1.0, 1.0):
        sb.add_ellipsoid(head_c + Vector((side * 0.028, -0.022, 0.008)), (0.008, 0.009, 0.009), subdiv=0, default_mat="ojo_negro")

    return sb, True


# ---------------------------------------------------------------------------
# 10. garza_blanca_vuelo (~1.60m wingspan soaring white Caribbean heron)
# ---------------------------------------------------------------------------

def build_garza_blanca_vuelo() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("garza_blanca_vuelo")
    # Faces Blender -Y -> glTF +Z; wings span X in [-0.80, +0.80] (~1.60m wingspan)

    # Streamlined aerodynamic body
    sb.add_ellipsoid(
        center=Vector((0.0, 0.0, 0.22)),
        radii=(0.088, 0.235, 0.082),
        subdiv=2,
        mat_fn=lambda _fc, fn: "pluma_garza_sombra" if fn.z < -0.2 else "pluma_garza_blanca",
        smooth=True,
    )

    # Characteristic heron retracted S-curve flight neck + forward head & ochre dagger beak
    n0 = Vector((0.0, -0.18, 0.22))
    n1 = Vector((0.0, -0.26, 0.16))
    n2 = Vector((0.0, -0.19, 0.28))
    n3 = Vector((0.0, -0.29, 0.255))
    n_pts = [cubic_bezier(n0, n1, n2, n3, k / 6.0) for k in range(7)]
    sb.add_tube(n_pts, [0.044, 0.032, 0.026, 0.025, 0.024, 0.025, 0.028], radial_segments=7, default_mat="pluma_garza_blanca")

    head_c = Vector((0.0, -0.325, 0.256))
    sb.add_ellipsoid(head_c, (0.030, 0.058, 0.030), subdiv=1, default_mat="pluma_garza_blanca")
    sb.add_tube(
        [head_c + Vector((0, -0.048, 0.0)), head_c + Vector((0, -0.195, -0.008))],
        [0.016, 0.0025],
        radial_segments=5,
        default_mat="pico_ocre",
    )
    for side in (-1.0, 1.0):
        sb.add_ellipsoid(head_c + Vector((side * 0.025, -0.018, 0.007)), (0.007, 0.008, 0.008), subdiv=0, default_mat="ojo_negro")

    # Sweeping gull-arched wings (8 stations per wing -> 1.60m total wingspan!)
    for side in (-1.0, 1.0):
        # (span_x, y_lead, y_trail, z_arch, thickness)
        wing_stations = [
            (0.06, -0.15, 0.15, 0.23, 0.046),
            (0.20, -0.18, 0.17, 0.30, 0.038),
            (0.36, -0.20, 0.18, 0.36, 0.030),  # wrist / gull elbow high peak
            (0.52, -0.15, 0.16, 0.32, 0.022),
            (0.66, -0.07, 0.15, 0.24, 0.014),
            (0.76, 0.02, 0.14, 0.16, 0.009),
        ]
        rings: List[List] = []
        for sx, yl, yt, za, th in wing_stations:
            ym = 0.5 * (yl + yt)
            # 6-point cambered airfoil cross-section
            pts_sec = [
                Vector((side * sx, yl, za)),                          # leading edge
                Vector((side * sx, yl * 0.65 + ym * 0.35, za + th)),  # upper camber peak
                Vector((side * sx, yt * 0.65 + ym * 0.35, za + th * 0.55)),
                Vector((side * sx, yt, za - th * 0.15)),              # trailing edge
                Vector((side * sx, yt * 0.65 + ym * 0.35, za - th * 0.35)),
                Vector((side * sx, yl * 0.65 + ym * 0.35, za - th * 0.25)),
            ]
            if side < 0:
                pts_sec = [pts_sec[0]] + list(reversed(pts_sec[1:]))
            rings.append([sb.new_vert(p) for p in pts_sec])

        for i in range(len(rings) - 1):
            for j in range(6):
                jn = (j + 1) % 6
                is_under = (j >= 3) if side > 0 else (j < 3)
                mat = "pluma_garza_sombra" if is_under else "pluma_garza_blanca"
                sb.add_face((rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]), mat_name=mat, smooth=True)

        # 5 Sculpted fanned primary flight-feather tips extending to span ~0.82m each side!
        tip_base = Vector((side * 0.70, 0.04, 0.20))
        for f_i in range(5):
            ang = -0.35 + f_i * 0.28
            f_dir = Vector((side * math.cos(ang), math.sin(ang) * 0.75 + 0.18, -0.18 + f_i * 0.04)).normalized()
            sb.add_curved_blade(
                origin=tip_base + Vector((0.0, f_i * 0.025, -f_i * 0.008)),
                forward=f_dir,
                up=Vector((0.0, 0.0, 1.0)),
                length=0.16 - f_i * 0.012,
                max_width=0.034,
                arch_up=0.015,
                tip_drop=0.02,
                mat_name="pluma_garza_punta",
                steps=3,
            )

    # Fanned white tail feathers
    sb.add_curved_blade(
        origin=Vector((0.0, 0.20, 0.21)),
        forward=Vector((0.0, 1.0, -0.05)),
        up=Vector((0.0, 0.0, 1.0)),
        length=0.18,
        max_width=0.14,
        arch_up=0.01,
        tip_drop=0.02,
        mat_name="pluma_garza_blanca",
        steps=3,
    )

    # Long slender dark heron legs trailing cleanly straight behind tail
    for side in (-1.0, 1.0):
        sb.add_tube(
            [Vector((side * 0.036, 0.18, 0.19)), Vector((side * 0.044, 0.54, 0.17))],
            [0.010, 0.006],
            radial_segments=5,
            default_mat="pata_oscura",
        )
        sb.add_tube(
            [Vector((side * 0.044, 0.54, 0.17)), Vector((side * 0.048, 0.62, 0.16))],
            [0.006, 0.003],
            radial_segments=4,
            default_mat="pata_oscura",
        )

    return sb, True


# ---------------------------------------------------------------------------
# 11. mecedora_caribena (~1.05m tall Colombian Caribbean wooden rocking chair)
# ---------------------------------------------------------------------------

def build_mecedora_caribena() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("mecedora_caribena")
    # Faces Blender -Y -> glTF +Z
    half_w = 0.285

    # Two sweeping steam-bent wooden rockers resting smoothly on Z=0
    for side in (-1.0, 1.0):
        sx = side * half_w
        r_pts = []
        for k in range(13):
            t = (k / 12.0) * 2.0 - 1.0  # -1 (front) to +1 (rear)
            ry = t * 0.46
            # Parabolic rocker arc touching z=0.022 at center, curving gently up at ends
            rz = 0.022 + 0.135 * (t * t)
            r_pts.append(Vector((sx, ry, rz)))
        sb.add_tube(r_pts, [0.022] * len(r_pts), radial_segments=6, default_mat="madera_oscura_torneada", scale_xy=(0.75, 1.15))

        # Turned front leg & slightly reclined tall curved rear stile (rising to z=1.05m)
        sb.add_tube(
            [Vector((sx, -0.22, 0.055)), Vector((sx, -0.23, 0.42)), Vector((sx, -0.24, 0.64))],
            [0.022, 0.024, 0.020],
            radial_segments=8,
            default_mat="madera_cedro_mecedora",
        )
        rear_pts = [
            Vector((sx, 0.21, 0.055)),
            Vector((sx, 0.22, 0.40)),
            Vector((sx, 0.27, 0.72)),
            Vector((sx, 0.34, 1.02)),
        ]
        sb.add_tube(rear_pts, [0.024, 0.025, 0.023, 0.020], radial_segments=8, default_mat="madera_cedro_mecedora")
        # Turned top finial knob on each backrest stile
        sb.add_ellipsoid(Vector((sx, 0.345, 1.045)), (0.025, 0.025, 0.032), subdiv=1, default_mat="madera_oscura_torneada")

        # Gracefully scrolled wooden armrest + 2 turned under-arm spindles
        arm_pts = [
            Vector((sx, 0.26, 0.65)),
            Vector((sx * 1.06, 0.04, 0.66)),
            Vector((sx * 1.08, -0.22, 0.65)),
            Vector((sx * 1.06, -0.31, 0.61)),
        ]
        sb.add_tube(arm_pts, [0.024, 0.026, 0.026, 0.020], radial_segments=6, default_mat="madera_cedro_mecedora", scale_xy=(1.25, 0.65))
        for sy_sp in (-0.08, 0.09):
            sb.add_tube(
                [Vector((sx, sy_sp, 0.42)), Vector((sx * 1.05, sy_sp, 0.64))],
                [0.012, 0.011],
                radial_segments=6,
                default_mat="madera_oscura_torneada",
            )

        # Side seat rail
        sb.add_box((sx, 0.0, 0.41), (0.045, 0.48, 0.055), "madera_cedro_mecedora", bevel=0.008)

    # Cross stretchers tying left and right rockers/legs rigidly
    for sy, sz in ((-0.22, 0.20), (0.21, 0.19), (0.0, 0.21)):
        sb.add_tube(
            [Vector((-half_w, sy, sz)), Vector((half_w, sy, sz))],
            [0.016, 0.016],
            radial_segments=6,
            default_mat="madera_oscura_torneada",
        )

    # Front & rear seat rails + recessed woven natural cane (rejilla) seat panel
    sb.add_box((0.0, -0.23, 0.41), (0.58, 0.055, 0.058), "madera_cedro_mecedora", bevel=0.010)
    sb.add_box((0.0, 0.22, 0.40), (0.58, 0.055, 0.055), "madera_cedro_mecedora", bevel=0.010)
    # Woven cane seat with slight ergonomic saddle dip
    sb.add_box((0.0, -0.005, 0.415), (0.52, 0.41, 0.024), "tejido_rejilla_paja", bevel=0.006)
    # Subtle woven cross-cane ribs for crisp AO shadow detail
    for k in range(-3, 4):
        sb.add_box((k * 0.068, -0.005, 0.428), (0.012, 0.39, 0.006), "tejido_rejilla_paja")
    for k in range(-2, 3):
        sb.add_box((0.0, k * 0.075, 0.428), (0.50, 0.012, 0.006), "tejido_rejilla_paja")

    # Tall arched colonial backrest frame + carved crest rail + woven cane backrest panel
    # Arched crest rail curving gently upward at center (z ~ 1.03m)
    crest_pts = [
        Vector((-half_w, 0.335, 0.98)),
        Vector((-0.14, 0.345, 1.035)),
        Vector((0.0, 0.348, 1.052)),
        Vector((0.14, 0.345, 1.035)),
        Vector((half_w, 0.335, 0.98)),
    ]
    sb.add_tube(crest_pts, [0.026, 0.032, 0.036, 0.032, 0.026], radial_segments=6, default_mat="madera_cedro_mecedora", scale_xy=(0.75, 1.35))
    sb.add_box((0.0, 0.245, 0.52), (0.56, 0.038, 0.048), "madera_cedro_mecedora", rot=(math.radians(-11.0), 0.0, 0.0), bevel=0.008)

    # Reclined woven cane backrest panel
    sb.add_box(
        (0.0, 0.292, 0.76),
        (0.51, 0.024, 0.45),
        "tejido_rejilla_paja",
        rot=(math.radians(-11.0), 0.0, 0.0),
        bevel=0.006,
    )
    # Decorative brass studs along seat rail & crest center
    for bx in (-0.24, -0.12, 0.0, 0.12, 0.24):
        sb.add_ellipsoid(Vector((bx, -0.26, 0.41)), (0.009, 0.007, 0.009), subdiv=0, default_mat="bronce_tachuela")
    sb.add_ellipsoid(Vector((0.0, 0.32, 1.045)), (0.022, 0.012, 0.018), subdiv=0, default_mat="bronce_tachuela")

    return sb, True


# ---------------------------------------------------------------------------
# 12. veleta_bronce_mar (~1.40m tall colonial brass & iron maritime weathervane)
# ---------------------------------------------------------------------------

def build_veleta_bronce_mar() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("veleta_bronce_mar")

    # Flanged cast-iron roof mount & tapered mast rising to z=1.38m
    mast_prof = [
        (0.160, 0.00),
        (0.155, 0.04),
        (0.095, 0.09),
        (0.042, 0.14),
        (0.032, 0.55),
        (0.048, 0.59),  # bronze collar 1
        (0.028, 0.63),
        (0.026, 0.94),
        (0.046, 0.98),  # compass hub collar
        (0.024, 1.03),
        (0.022, 1.24),
        (0.036, 1.27),  # vane pivot sphere
        (0.012, 1.38),
    ]
    sb.add_lathe(
        mast_prof,
        segments=12,
        mat_fn=lambda i, _th: "bronce_veleta" if i in (4, 5, 7, 8, 10, 11) else "hierro_forjado",
        smooth=True,
    )

    # 4 Decorative wrought-iron S-scroll braces at the lower mast
    for k in range(4):
        a = k * (math.pi * 0.5) + math.pi * 0.25
        h = Vector((math.cos(a), math.sin(a), 0.0))
        pts = [
            h * 0.12 + Vector((0, 0, 0.06)),
            h * 0.18 + Vector((0, 0, 0.22)),
            h * 0.11 + Vector((0, 0, 0.42)),
            h * 0.035 + Vector((0, 0, 0.54)),
        ]
        sb.add_tube(pts, [0.012, 0.011, 0.010, 0.010], radial_segments=5, default_mat="hierro_forjado")

    # 4 Cardinal compass arms (N/S/E/W) at z=0.98m with forged diamond arrow tips
    for k in range(4):
        a = k * (math.pi * 0.5)
        h = Vector((math.cos(a), math.sin(a), 0.0))
        arm_end = h * 0.34 + Vector((0, 0, 0.98))
        sb.add_tube([Vector((0, 0, 0.98)), arm_end], [0.013, 0.009], radial_segments=5, default_mat="hierro_forjado")
        # Forged brass cardinal diamond finial
        sb.add_ellipsoid(arm_end + h * 0.035, (0.045, 0.018, 0.034), rot_euler=(0.0, 0.0, a), subdiv=0, default_mat="bronce_veleta")

    # Crowning gilded-brass horizontal arrow pointer (y in [-0.44, +0.44], z=1.18m)
    sb.add_tube(
        [Vector((0.0, -0.44, 1.18)), Vector((0.0, 0.42, 1.18))],
        [0.006, 0.014],
        radial_segments=6,
        default_mat="oro_puntero",
    )
    # Barbed arrow head pointing toward -Y (+Z glTF)
    sb.add_curved_blade(
        origin=Vector((0.0, -0.32, 1.18)),
        forward=Vector((0.0, -1.0, 0.0)),
        up=Vector((1.0, 0.0, 0.0)),
        length=0.14,
        max_width=0.12,
        arch_up=0.0,
        tip_drop=0.0,
        mat_name="oro_puntero",
        steps=3,
        width_profile=lambda t: (1.0 - t) ** 0.75,
        cup_depth=0.02,
    )
    # Swallowtail banner vane fletching at +Y rear
    for sign in (-1.0, 1.0):
        sb.add_curved_blade(
            origin=Vector((0.0, 0.22, 1.18)),
            forward=Vector((0.0, 0.94, sign * 0.34)),
            up=Vector((1.0, 0.0, 0.0)),
            length=0.22,
            max_width=0.11,
            arch_up=0.0,
            tip_drop=0.0,
            mat_name="bronce_veleta",
            steps=3,
            cup_depth=0.02,
        )

    # Stylized leaping Caribbean sea-bird / fish crest perched atop the arrow (z ~ 1.24..1.40m)
    crest_pts = [
        Vector((0.0, -0.24, 1.27)),  # beak/nose
        Vector((0.0, -0.13, 1.32)),  # arched back
        Vector((0.0, 0.02, 1.33)),   # crest center
        Vector((0.0, 0.16, 1.28)),   # tail stem
        Vector((0.0, 0.25, 1.34)),   # upturned tail fin
    ]
    sb.add_tube(crest_pts, [0.008, 0.036, 0.044, 0.022, 0.008], radial_segments=7, default_mat="oro_puntero", scale_xy=(0.45, 1.0))
    # Sweeping brass sea-bird wings arching upward on both sides
    for side in (-1.0, 1.0):
        sb.add_curved_blade(
            origin=Vector((side * 0.015, -0.02, 1.32)),
            forward=Vector((side * 0.55, 0.45, 0.70)),
            up=Vector((0.0, -1.0, 0.4)),
            length=0.20,
            max_width=0.085,
            arch_up=0.03,
            tip_drop=0.03,
            mat_name="oro_puntero",
            steps=4,
        )

    return sb, True


# ---------------------------------------------------------------------------
# Registry, Metadata & Headless Runner
# ---------------------------------------------------------------------------

ASSET_REGISTRY: List[Dict[str, object]] = [
    {"asset_id": "pez_dorado_filigrana", "category": "encantos", "builder": build_pez_dorado_filigrana, "gallery_pos": [-10.0, 8.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "campana_horas_bronce", "category": "encantos", "builder": build_campana_horas_bronce, "gallery_pos": [-6.0, 8.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "urna_begonias_florida", "category": "encantos", "builder": build_urna_begonias_florida, "gallery_pos": [-2.0, 8.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "astrolabio_mural", "category": "encantos", "builder": build_astrolabio_mural, "gallery_pos": [3.5, 8.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "manglar_arco_cienaga", "category": "cienaga", "builder": build_manglar_arco_cienaga, "gallery_pos": [-8.0, 0.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "reloj_filigrana_cienaga", "category": "cienaga", "builder": build_reloj_filigrana_cienaga, "gallery_pos": [0.0, 0.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "arco_patio_coral", "category": "patio", "builder": build_arco_patio_coral, "gallery_pos": [6.5, 0.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "farol_patio_colgante", "category": "patio", "builder": build_farol_patio_colgante, "gallery_pos": [11.0, 0.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "garza_blanca_posada", "category": "fauna", "builder": build_garza_blanca_posada, "gallery_pos": [-8.0, -7.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "garza_blanca_vuelo", "category": "fauna", "builder": build_garza_blanca_vuelo, "gallery_pos": [-3.0, -7.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "mecedora_caribena", "category": "pueblo", "builder": build_mecedora_caribena, "gallery_pos": [2.0, -7.0, 0.0], "facing_axis": "+Z"},
    {"asset_id": "veleta_bronce_mar", "category": "pueblo", "builder": build_veleta_bronce_mar, "gallery_pos": [6.5, -7.0, 0.0], "facing_axis": "+Z"},
]


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    raw = list(sys.argv if argv is None else argv)
    user_args = raw[raw.index("--") + 1 :] if "--" in raw else raw[1:]
    p = argparse.ArgumentParser(prog="build_encantos_y_mundo.py")
    p.add_argument("--out-dir", required=True)
    p.add_argument("--only", nargs="*", default=None)
    return p.parse_args(user_args)


def build_library(out_dir: Path, only_ids: Optional[Sequence[str]] = None) -> Dict[str, object]:
    out_dir = out_dir.resolve()
    glb_dir = out_dir / "glb"
    glb_dir.mkdir(parents=True, exist_ok=True)

    clear_scene()
    materials_map = {name: create_material(name, cfg) for name, cfg in MATERIAL_SPECS.items()}

    only_set = set(only_ids) if only_ids else None
    manifest_assets: List[Dict[str, object]] = []
    built_objects: List[Tuple[object, List[float]]] = []

    for meta in ASSET_REGISTRY:
        aid = str(meta["asset_id"])
        if only_set is not None and aid not in only_set:
            continue

        builder_fn: Callable = meta["builder"]  # type: ignore[assignment]
        sb, center_xy = builder_fn()
        obj, stats = sb.finalize(materials_map=materials_map, center_xy=center_xy, ground_z=0.0)

        ao_stats = bake_vertex_ao(obj, num_rays=56) if bake_vertex_ao is not None else None

        glb_rel = f"glb/{aid}.glb"
        glb_abs = glb_dir / f"{aid}.glb"
        glb_bytes = export_single_glb(obj, str(glb_abs))

        entry: Dict[str, object] = {
            "asset_id": aid,
            "category": meta["category"],
            "glb_file": glb_rel,
            "glb_bytes": glb_bytes,
            "vertices": stats["vertices"],
            "triangles": stats["triangles"],
            "bbox_m": stats["bbox_m"],
            "facing_axis": meta["facing_axis"],
            "materials": stats["materials"],
            "ao_bake": ao_stats,
        }
        manifest_assets.append(entry)
        built_objects.append((obj, list(meta["gallery_pos"])))  # type: ignore[arg-type]

    # Arrange gallery layout in encantos_y_mundo.blend AFTER exporting GLBs at origin!
    for obj, gpos in built_objects:
        obj.location = Vector((float(gpos[0]), float(gpos[1]), float(gpos[2])))
    bpy.context.view_layer.update()

    blend_path = out_dir / "encantos_y_mundo.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    blender_ver = ".".join(str(x) for x in getattr(bpy.app, "version", (0, 0, 0)))
    manifest: Dict[str, object] = {
        "schema_version": 1,
        "library": "encantos_y_mundo",
        "project": "oficio-del-agua",
        "blender_version": blender_ver,
        "units": "meters",
        "blend_file": "encantos_y_mundo.blend",
        "asset_count": len(manifest_assets),
        "total_triangles": sum(int(a["triangles"]) for a in manifest_assets),
        "total_glb_bytes": sum(int(a["glb_bytes"]) for a in manifest_assets),
        "assets": manifest_assets,
    }
    (out_dir / "encantos_y_mundo_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(
        f"[encantos_y_mundo] Built {manifest['asset_count']} assets | "
        f"{manifest['total_triangles']} tris | "
        f"{int(manifest['total_glb_bytes']) / 1024:.1f} KiB GLB | Blender {blender_ver}"
    )
    for a in manifest_assets:
        sz = a["bbox_m"]["size"]  # type: ignore[index]
        print(
            f"  - {str(a['asset_id']):26s} [{str(a['category']):8s}] "
            f"verts={int(a['vertices']):4d} tris={int(a['triangles']):4d} "
            f"size=({sz[0]:.2f}x{sz[1]:.2f}x{sz[2]:.2f}m) bytes={a['glb_bytes']}"
        )
    return manifest


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    build_library(out_dir=Path(args.out_dir), only_ids=args.only)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
