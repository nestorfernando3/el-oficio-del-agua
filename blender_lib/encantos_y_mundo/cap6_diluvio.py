#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Headless Blender builder for the 7 sculptural Cap. 6 assets (`cap-06-diluvio-y-pergaminos`).

Obra y geometría procedural 100% originales para *Oficio del Agua* (Época VI:
*El diluvio y los pergaminos* — Gran Final). Compatible con Blender 3.6 LTS y
4.2 LTS en modo headless (`--background --factory-startup`).

Uso:
    blender --background --factory-startup --python cap6_diluvio.py -- \
        --out-dir <DIR> [--only id1,id2 ...] [--skip-blend]

Produce en <DIR>:
    - <DIR>/glb/<asset_id>.glb (7 GLB en origen con transformación identidad y AO en COLOR_0)
    - <DIR>/cap6_diluvio_manifest.json
    - <DIR>/cap6_diluvio.blend (salvo si se pasa --skip-blend)
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Callable, Dict, List, Optional, Sequence, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
PARENT_DIR = SCRIPT_DIR.parent
_SEARCH_PATHS: List[Path] = [SCRIPT_DIR, PARENT_DIR]
for _anc in SCRIPT_DIR.parents:
    _eym = _anc / "blender_lib" / "encantos_y_mundo"
    _blib = _anc / "blender_lib"
    if (_eym / "sculpt_core.py").is_file():
        _SEARCH_PATHS.extend([_eym, _blib])
        break
for _p in _SEARCH_PATHS:
    _ps = str(_p)
    if _ps not in sys.path:
        sys.path.insert(0, _ps)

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
# Biblioteca de materiales (nombres compatibles con empaquetar.cjs classifyMaterial
# y bake_vertex_ao.py)
# ---------------------------------------------------------------------------
# Categorías empaquetar.cjs:
#   2 -> estuco|piedra|ladrillo|barro|coral
#   3 -> madera|cedro|banca|canoa|mecedora|carpinteria
#   6 -> metal|bronce|oro|dorado|laton|brass|hierro
#   8 -> vidrio_farol|ambar_luz|farol_luz|emissive

MATERIAL_SPECS: Dict[str, Dict[str, object]] = {
    # Maderas húmedas de diluvio, cedro colonial y caoba tallada (categoría 3)
    "madera_tabla_lluvia": {"hex": "#5E4634", "roughness": 0.78, "metallic": 0.0, "specular": 0.28},
    "madera_cedro_humedo": {"hex": "#4D3524", "roughness": 0.72, "metallic": 0.0, "specular": 0.34},
    "madera_tabla_deslavada": {"hex": "#7A634C", "roughness": 0.82, "metallic": 0.0, "specular": 0.24},
    "madera_caoba_oscura": {"hex": "#4A2318", "roughness": 0.56, "metallic": 0.0, "specular": 0.42},
    "madera_caoba_tallada": {"hex": "#693220", "roughness": 0.60, "metallic": 0.0, "specular": 0.38},
    "madera_cedro_archivo": {"hex": "#6E3E22", "roughness": 0.64, "metallic": 0.0, "specular": 0.36},
    "madera_cedro_clara": {"hex": "#8D5933", "roughness": 0.68, "metallic": 0.0, "specular": 0.32},
    "madera_canoa_casco": {"hex": "#5A3A26", "roughness": 0.70, "metallic": 0.0, "specular": 0.34},

    # Piedras coralinas, basalto, estucos, pergaminos, cuero, cuerdas y lonas (categoría 2)
    "piedra_coral_plinto": {"hex": "#B9AA92", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "piedra_basalto_oscura": {"hex": "#565D66", "roughness": 0.84, "metallic": 0.0, "specular": 0.26},
    "piedra_talla_caliza": {"hex": "#CFC2A8", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "piedra_sombra_zocalo": {"hex": "#787066", "roughness": 0.88, "metallic": 0.0, "specular": 0.20},
    "estuco_cal_lluvia": {"hex": "#C8BCA4", "roughness": 0.86, "metallic": 0.0, "specular": 0.22},
    "estuco_cuerda_canamo": {"hex": "#B59668", "roughness": 0.88, "metallic": 0.0, "specular": 0.18},
    "estuco_pergamino_claro": {"hex": "#E8D5AA", "roughness": 0.80, "metallic": 0.0, "specular": 0.22, "double_sided": True},
    "estuco_pergamino_dorado": {"hex": "#D7BA82", "roughness": 0.78, "metallic": 0.0, "specular": 0.24},
    "estuco_cuero_tomo": {"hex": "#6F2D22", "roughness": 0.70, "metallic": 0.0, "specular": 0.32},
    "estuco_cuero_ocre": {"hex": "#9E6428", "roughness": 0.72, "metallic": 0.0, "specular": 0.30},
    "estuco_cuero_indigo": {"hex": "#2B3D5E", "roughness": 0.74, "metallic": 0.0, "specular": 0.28},
    "estuco_cinta_carmin": {"hex": "#A82C28", "roughness": 0.78, "metallic": 0.0, "specular": 0.24},
    "estuco_lona_indigo": {
        "hex": "#2A415D", "roughness": 0.84, "metallic": 0.0, "specular": 0.22, "double_sided": True,
    },

    # Metales: oro dorado, bronce envejecido, latón y hierro forjado (categoría 6)
    "oro_dorado": {"hex": "#F2BC38", "roughness": 0.24, "metallic": 0.92, "specular": 0.72},
    "bronce_astrolabio": {"hex": "#C5892E", "roughness": 0.32, "metallic": 0.86, "specular": 0.62},
    "bronce_envejecido": {"hex": "#8C6530", "roughness": 0.42, "metallic": 0.80, "specular": 0.54},
    "laton_cifra": {"hex": "#E0AF46", "roughness": 0.28, "metallic": 0.88, "specular": 0.64},
    "hierro_forjado": {"hex": "#333840", "roughness": 0.50, "metallic": 0.78, "specular": 0.48},
    "hierro_herraje": {"hex": "#2A2B30", "roughness": 0.54, "metallic": 0.74, "specular": 0.46},

    # Vidrios emisivos, pergaminos iluminados, llama de tormenta y cristal de agua (categoría 8)
    "vidrio_farol_ambar": {
        "hex": "#FFD268", "roughness": 0.16, "metallic": 0.0, "specular": 0.80,
        "emission_hex": "#FFB232", "emission_strength": 1.95,
    },
    "vidrio_farol_llama_emissive": {
        "hex": "#FFF0B0", "roughness": 0.10, "metallic": 0.0, "specular": 0.90,
        "emission_hex": "#FF9E1E", "emission_strength": 2.60,
    },
    "vidrio_farol_pergamino_emissive": {
        "hex": "#FFF0BF", "roughness": 0.24, "metallic": 0.0, "specular": 0.65, "double_sided": True,
        "emission_hex": "#FFD672", "emission_strength": 1.55,
    },
    "vidrio_farol_agua_cristal_emissive": {
        "hex": "#7AEFF7", "roughness": 0.10, "metallic": 0.0, "specular": 0.90, "coat": 1.0,
        "emission_hex": "#3CDCEB", "emission_strength": 1.75,
    },
    "vidrio_farol_agua_nucleo_emissive": {
        "hex": "#E2FDFF", "roughness": 0.08, "metallic": 0.0, "specular": 0.94, "coat": 1.0,
        "emission_hex": "#92F5FF", "emission_strength": 2.45,
    },
}


# ---------------------------------------------------------------------------
# Utilidades geométricas compartidas
# ---------------------------------------------------------------------------

def _add_storm_lantern(
    sb: SculptBuilder,
    hang_top: Vector,
    rod_len: float,
    scale: float,
    glass_mat: str = "vidrio_farol_ambar",
    metal_mat: str = "bronce_envejecido",
) -> None:
    """Agrega un farol hexagonal de tormenta colgando desde `hang_top` hacia -Z."""
    x0, y0, z_top = hang_top.x, hang_top.y, hang_top.z
    z_cap = z_top - rod_len

    # Argolla y varilla de suspensión
    if rod_len > 0.015:
        sb.add_tube(
            [Vector((x0, y0, z_top)), Vector((x0, y0, z_cap + 0.02 * scale))],
            [0.012 * scale, 0.011 * scale],
            radial_segments=5,
            default_mat="hierro_forjado",
        )

    # Capucha de tormenta con chimenea
    cap_prof = [
        (0.014 * scale, z_cap + 0.04 * scale),
        (0.052 * scale, z_cap - 0.015 * scale),
        (0.155 * scale, z_cap - 0.10 * scale),
        (0.215 * scale, z_cap - 0.155 * scale),
        (0.160 * scale, z_cap - 0.175 * scale),
    ]
    sb.add_lathe(
        cap_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: "oro_dorado" if i == 0 else metal_mat,
        smooth=False,
    )

    # Vidrio emisivo hexagonal
    z_g_top = z_cap - 0.175 * scale
    z_g_bot = z_cap - 0.46 * scale
    sb.add_lathe(
        [(0.095 * scale, z_g_bot), (0.145 * scale, z_g_top)],
        segments=6,
        center=Vector((x0, y0, 0.0)),
        default_mat=glass_mat,
        smooth=False,
    )

    # 6 barrotes de jaula metálica
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [
                Vector((x0 + ca * 0.108 * scale, y0 + sa * 0.108 * scale, z_g_bot - 0.01 * scale)),
                Vector((x0 + ca * 0.160 * scale, y0 + sa * 0.160 * scale, z_g_top + 0.01 * scale)),
            ],
            [0.010 * scale, 0.011 * scale],
            radial_segments=4,
            default_mat="hierro_forjado",
        )

    # Base metálica y remate inferior
    bot_prof = [
        (0.014 * scale, z_g_bot - 0.09 * scale),
        (0.048 * scale, z_g_bot - 0.05 * scale),
        (0.125 * scale, z_g_bot - 0.008 * scale),
        (0.102 * scale, z_g_bot + 0.01 * scale),
    ]
    sb.add_lathe(
        bot_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: "oro_dorado" if i == 0 else metal_mat,
        smooth=False,
    )


def _add_crystal_prism(
    sb: SculptBuilder,
    base_center: Vector,
    direction: Vector,
    length: float,
    radius: float,
    sides: int,
    mat_name: str,
    seed: int = 0,
) -> None:
    """Esculpe un prisma cristalino facetado con punta piramidal."""
    d = direction.normalized()
    ref = Vector((1.0, 0.0, 0.0)) if abs(d.x) < 0.8 else Vector((0.0, 1.0, 0.0))
    u = d.cross(ref).normalized()
    v = d.cross(u).normalized()

    s = max(5, int(sides))
    r_mods = [0.88 + 0.22 * math.sin(seed * 1.7 + k * 2.1) for k in range(s)]
    ring_bot, ring_mid, ring_sh = [], [], []
    for k in range(s):
        ang = (2.0 * math.pi * k) / s + seed * 0.31
        ca, sa = math.cos(ang), math.sin(ang)
        radial = u * ca + v * sa
        rb = radius * 0.72 * r_mods[k]
        rm = radius * 1.06 * r_mods[k]
        rs = radius * 0.76 * r_mods[k]
        ring_bot.append(sb.new_vert(base_center + radial * rb))
        ring_mid.append(sb.new_vert(base_center + d * (length * 0.36) + radial * rm))
        ring_sh.append(sb.new_vert(base_center + d * (length * 0.72) + radial * rs))

    c_bot = sb.new_vert(base_center - d * (length * 0.14))
    c_tip = sb.new_vert(base_center + d * length)
    for k in range(s):
        kn = (k + 1) % s
        sb.add_face((c_bot, ring_bot[kn], ring_bot[k]), mat_name=mat_name, smooth=False)
        sb.add_face((ring_bot[k], ring_bot[kn], ring_mid[kn], ring_mid[k]), mat_name=mat_name, smooth=False)
        sb.add_face((ring_mid[k], ring_mid[kn], ring_sh[kn], ring_sh[k]), mat_name=mat_name, smooth=False)
        sb.add_face((ring_sh[k], ring_sh[kn], c_tip), mat_name=mat_name, smooth=False)


def _add_rope_lashing(
    sb: SculptBuilder,
    center: Vector,
    radius: float,
    turns: int = 3,
    pitch: float = 0.026,
    axis: str = "Z",
    rot_euler: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> None:
    """Agrega atadura de cuerda trenzada en espiral de anillos apretados."""
    half = 0.5 * (turns - 1) * pitch
    for t_i in range(turns):
        off = -half + t_i * pitch
        if axis == "Z":
            c = center + Vector((0.0, 0.0, off))
        elif axis == "X":
            c = center + Vector((off, 0.0, 0.0))
        else:
            c = center + Vector((0.0, off, 0.0))
        sb.add_torus(
            center=c,
            major_r=radius,
            minor_rx=0.015,
            axis=axis,
            major_segs=10,
            minor_segs=5,
            mat_name="estuco_cuerda_canamo",
            rot_euler=rot_euler,
        )


def _add_scroll_tube(
    sb: SculptBuilder,
    center: Vector,
    length: float,
    radius: float,
    rot_euler: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    parchment_mat: str = "estuco_pergamino_claro",
    ribbon_mat: str = "estuco_cinta_carmin",
    gold_caps: bool = False,
) -> None:
    """Agrega un rollo de pergamino con cinta central y opcionales remates de latón."""
    rot_m = Euler(rot_euler, "XYZ").to_matrix()
    p0 = center + (rot_m @ Vector((-length * 0.5, 0.0, 0.0)))
    p1 = center + (rot_m @ Vector((length * 0.5, 0.0, 0.0)))
    sb.add_tube([p0, p1], [radius, radius], radial_segments=7, default_mat=parchment_mat, smooth=True)
    # Cinta de amarre en el centro
    r0 = center + (rot_m @ Vector((-0.022, 0.0, 0.0)))
    r1 = center + (rot_m @ Vector((0.022, 0.0, 0.0)))
    sb.add_tube([r0, r1], [radius * 1.14, radius * 1.14], radial_segments=7, default_mat=ribbon_mat, smooth=False)
    if gold_caps:
        for sx in (-1.0, 1.0):
            c_in = center + (rot_m @ Vector((sx * (length * 0.46), 0.0, 0.0)))
            c_out = center + (rot_m @ Vector((sx * (length * 0.54), 0.0, 0.0)))
            sb.add_tube([c_in, c_out], [radius * 1.08, radius * 0.72], radial_segments=7, default_mat="bronce_astrolabio")


# ---------------------------------------------------------------------------
# 1. pasarela_lluvia_tablas (~5.2 x 1.9 x 1.75 m, puente elevado sobre diluvio)
# ---------------------------------------------------------------------------

def build_pasarela_lluvia_tablas() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("pasarela_lluvia_tablas")

    # 8 pilotes de madera húmeda (4 pares en X) con bases ensanchadas por el lodo,
    # aros de hierro y amarres de cuerda de cáñamo
    piling_xs = (-2.12, -0.72, 0.72, 2.12)
    rail_y = 0.76
    deck_z_base = 0.56

    def deck_camber(x: float) -> float:
        u = clamp(x / 2.45, -1.0, 1.0)
        return deck_z_base + 0.14 * math.cos(u * math.pi * 0.5)

    for idx_x, px in enumerate(piling_xs):
        cz = deck_camber(px)
        is_end = idx_x in (0, 3)
        top_z = cz + (0.96 if is_end else 0.86)
        for sy in (-1.0, 1.0):
            py = sy * rail_y
            # Pilote tallado con ligera conicidad y remate biselado
            sb.add_lathe(
                [
                    (0.115, 0.0),
                    (0.105, 0.14),
                    (0.088, cz - 0.08),
                    (0.082, top_z - 0.09),
                    (0.090, top_z - 0.05),
                    (0.058, top_z + 0.02),
                    (0.015, top_z + 0.05),
                ],
                segments=8,
                center=Vector((px, py, 0.0)),
                mat_fn=lambda i, _th: "hierro_herraje" if i == 4 else ("madera_cedro_humedo" if i < 2 else "madera_tabla_lluvia"),
                smooth=True,
            )
            # Amarre de cuerda en la unión con los largueros bajo la cubierta
            _add_rope_lashing(sb, Vector((px, py, cz - 0.09)), radius=0.098, turns=3, pitch=0.024, axis="Z")
            # Herraje de hierro en L sujetando pilote y travesaño
            sb.add_box((px, py - sy * 0.075, cz - 0.07), (0.14, 0.09, 0.045), "hierro_herraje", bevel=0.006)
            sb.add_box((px, py - sy * 0.095, cz - 0.14), (0.12, 0.032, 0.12), "hierro_herraje", bevel=0.004)

        # Travesaño inferior entre par de pilotes + refuerzos en X
        sb.add_box((px, 0.0, cz - 0.10), (0.11, rail_y * 2.0 + 0.22, 0.12), "madera_cedro_humedo", bevel=0.012)
        if not is_end:
            for sy in (-1.0, 1.0):
                sb.add_tube(
                    [Vector((px, sy * (rail_y - 0.06), 0.14)), Vector((px, -sy * (rail_y - 0.06), cz - 0.12))],
                    [0.036, 0.036],
                    radial_segments=5,
                    default_mat="madera_cedro_humedo",
                )

    # Dos vigas larguero longitudinales arqueadas bajo el entablado
    for sy in (-1.0, 1.0):
        beam_pts = [Vector((x, sy * (rail_y - 0.16), deck_camber(x) - 0.06)) for x in (-2.42, -1.42, 0.0, 1.42, 2.42)]
        sb.add_tube(beam_pts, [0.068] * 5, radial_segments=6, default_mat="madera_cedro_humedo", scale_xy=(0.85, 1.25))
        # Contrafuertes diagonales longitudinales bajo las vigas
        for px0, px1 in ((-2.12, -0.72), (0.72, 2.12)):
            xm = 0.5 * (px0 + px1)
            sb.add_tube(
                [Vector((px0, sy * (rail_y - 0.14), 0.18)), Vector((xm, sy * (rail_y - 0.14), deck_camber(xm) - 0.08))],
                [0.038, 0.036],
                radial_segments=5,
                default_mat="madera_tabla_lluvia",
            )
            sb.add_tube(
                [Vector((px1, sy * (rail_y - 0.14), 0.18)), Vector((xm, sy * (rail_y - 0.14), deck_camber(xm) - 0.08))],
                [0.038, 0.036],
                radial_segments=5,
                default_mat="madera_tabla_lluvia",
            )

    # 16 tablas irregulares y curtidas por la lluvia con ligera combadura y rampas de acceso
    plank_mats = ("madera_tabla_lluvia", "madera_tabla_deslavada", "madera_cedro_humedo")
    n_planks = 16
    for i in range(n_planks):
        u = i / (n_planks - 1)
        px = -2.36 + 4.72 * u
        pz = deck_camber(px) + 0.025 + 0.008 * math.sin(i * 2.3)
        # Pendiente tangente del arco
        dz_dx = (deck_camber(px + 0.05) - deck_camber(px - 0.05)) / 0.10
        pitch_y = -math.atan(dz_dx)
        roll_x = 0.015 * math.sin(i * 1.9)
        yaw_z = 0.022 * math.cos(i * 2.7)
        plen = 1.62 + 0.12 * math.sin(i * 3.1)
        pwid = 0.245 + 0.02 * math.cos(i * 1.7)
        sb.add_box(
            (px, 0.02 * math.sin(i * 1.3), pz),
            (pwid, plen, 0.052),
            plank_mats[i % len(plank_mats)],
            rot=(roll_x, pitch_y, yaw_z),
            bevel=0.009,
        )
        # Flejes y pernos de hierro cada 3 tablas
        if i % 3 == 0:
            for sy in (-1.0, 1.0):
                sb.add_box(
                    (px, sy * 0.62, pz + 0.028),
                    (0.055, 0.14, 0.014),
                    "hierro_herraje",
                    rot=(0.0, pitch_y, 0.0),
                )

    # Rampas cortas de tablas inclinadas en ambos extremos (bajando hasta Z = 0.02 m)
    for sx in (-1.0, 1.0):
        x_start = sx * 2.46
        x_end = sx * 2.94
        z_start = deck_camber(sx * 2.45) - 0.01
        for sy in (-0.54, 0.54):
            sb.add_tube(
                [Vector((x_start, sy, z_start - 0.06)), Vector((x_end, sy, 0.04))],
                [0.052, 0.045],
                radial_segments=5,
                default_mat="madera_cedro_humedo",
            )
        for k in range(2):
            t = 0.28 + 0.46 * k
            rx = x_start + (x_end - x_start) * t
            rz = z_start * (1.0 - t) + 0.045 * t
            slope = sx * math.atan2(z_start - 0.04, abs(x_end - x_start))
            sb.add_box((rx, 0.0, rz), (0.22, 1.56, 0.05), "madera_tabla_deslavada", rot=(0.0, slope, 0.0), bevel=0.008)

    # Barandales dobles con pasamanos de madera, amarres de cuerda y tirante inferior
    for sy in (-1.0, 1.0):
        py = sy * rail_y
        top_rail_pts = [Vector((x, py, deck_camber(x) + 0.78)) for x in (-2.24, -0.72, 0.72, 2.24)]
        mid_rail_pts = [Vector((x, py, deck_camber(x) + 0.42)) for x in (-2.18, -0.72, 0.72, 2.18)]
        sb.add_tube(top_rail_pts, [0.044] * 4, radial_segments=6, default_mat="madera_tabla_lluvia")
        sb.add_tube(mid_rail_pts, [0.026] * 4, radial_segments=5, default_mat="estuco_cuerda_canamo")
        for px in piling_xs:
            _add_rope_lashing(sb, Vector((px, py, deck_camber(px) + 0.76)), radius=0.088, turns=2, pitch=0.024, axis="Z")

    # Soporte de hierro forjado + farol de lluvia ámbar en el poste frontal izquierdo (-X, -Y)
    post_x, post_y = -2.12, -rail_y
    arm_base_z = deck_camber(post_x) + 0.88
    arm_pts = [
        Vector((post_x, post_y, arm_base_z)),
        Vector((post_x - 0.06, post_y - 0.14, arm_base_z + 0.18)),
        Vector((post_x - 0.14, post_y - 0.28, arm_base_z + 0.26)),
        Vector((post_x - 0.18, post_y - 0.34, arm_base_z + 0.18)),
    ]
    sb.add_tube(arm_pts, [0.022, 0.018, 0.016, 0.014], radial_segments=5, default_mat="hierro_forjado")
    _add_storm_lantern(
        sb,
        hang_top=Vector((post_x - 0.18, post_y - 0.34, arm_base_z + 0.17)),
        rod_len=0.08,
        scale=0.68,
        glass_mat="vidrio_farol_ambar",
        metal_mat="bronce_envejecido",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 2. mesa_pergaminos_luz (~2.35 x 1.35 x 1.72 m, atril de caoba y astrolabio)
# ---------------------------------------------------------------------------

def build_mesa_pergaminos_luz() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("mesa_pergaminos_luz")

    # 4 patas torneadas de caoba oscura con zapatas de bronce (Z = 0.0 .. 0.80 m)
    leg_xs = (-0.96, 0.96)
    leg_ys = (-0.48, 0.48)
    for lx in leg_xs:
        for ly in leg_ys:
            sb.add_lathe(
                [
                    (0.068, 0.0), (0.072, 0.04), (0.048, 0.09),
                    (0.064, 0.18), (0.042, 0.26), (0.056, 0.34),
                    (0.040, 0.48), (0.066, 0.58), (0.050, 0.66),
                    (0.068, 0.72), (0.066, 0.80),
                ],
                segments=10,
                center=Vector((lx, ly, 0.0)),
                mat_fn=lambda i, _th: "bronce_astrolabio" if i in (0, 6) else "madera_caoba_oscura",
                smooth=True,
            )

    # Chambrana en H con remate central torneado
    for lx in leg_xs:
        sb.add_box((lx, 0.0, 0.22), (0.065, 0.92, 0.065), "madera_caoba_oscura", bevel=0.01)
    sb.add_box((0.0, 0.0, 0.22), (1.92, 0.085, 0.070), "madera_caoba_tallada", bevel=0.012)
    sb.add_lathe(
        [(0.065, 0.25), (0.045, 0.31), (0.072, 0.37), (0.036, 0.44), (0.014, 0.49)],
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_dorado" if i >= 2 else "madera_caoba_tallada",
        smooth=True,
    )

    # Faldón tallado con dos cajones frontales y tiradores de bronce
    sb.add_box((0.0, 0.0, 0.74), (2.02, 1.04, 0.14), "madera_caoba_oscura", bevel=0.012)
    for sx in (-0.52, 0.52):
        sb.add_box((sx, -0.528, 0.74), (0.76, 0.025, 0.095), "madera_caoba_tallada", bevel=0.006)
        sb.add_ellipsoid(Vector((sx, -0.550, 0.74)), (0.036, 0.016, 0.024), subdiv=0, default_mat="bronce_astrolabio")
        sb.add_torus(
            center=Vector((sx, -0.562, 0.725)),
            major_r=0.032,
            minor_rx=0.008,
            axis="Y",
            major_segs=10,
            minor_segs=5,
            mat_name="oro_dorado",
        )

    # Tablero principal de caoba con moldura escalonada y esquineros de latón (Z = 0.80 .. 0.88 m)
    sb.add_box((0.0, 0.0, 0.825), (2.24, 1.24, 0.042), "madera_caoba_oscura", bevel=0.012)
    sb.add_box((0.0, 0.0, 0.862), (2.32, 1.30, 0.044), "madera_caoba_tallada", bevel=0.014)
    # Inlay perimetral de latón en el borde del tablero
    for sy in (-0.58, 0.58):
        sb.add_box((0.0, sy, 0.886), (2.16, 0.024, 0.008), "laton_cifra")
    for sx in (-1.08, 1.08):
        sb.add_box((sx, 0.0, 0.886), (0.024, 1.18, 0.008), "laton_cifra")

    # Atril tallado inclinado en el centro de la mesa (mirando hacia -Y / +Z glTF)
    lect_tilt = math.radians(22.0)
    sb.add_box((0.0, 0.06, 0.94), (1.06, 0.54, 0.11), "madera_caoba_oscura", bevel=0.014)
    for sx in (-0.48, 0.48):
        sb.add_box((sx, 0.05, 1.01), (0.06, 0.50, 0.16), "madera_caoba_tallada", rot=(lect_tilt * 0.5, 0.0, 0.0), bevel=0.008)
    # Tabla inclinada del atril + tope inferior de bronce
    sb.add_box((0.0, 0.04, 1.06), (1.14, 0.68, 0.045), "madera_caoba_tallada", rot=(lect_tilt, 0.0, 0.0), bevel=0.010)
    sb.add_box((0.0, -0.26, 0.96), (1.16, 0.045, 0.042), "bronce_astrolabio", rot=(lect_tilt, 0.0, 0.0), bevel=0.006)

    # Pergamino principal desenrollado y luminoso (kind=8) sobre el atril con rodillos dorados
    scroll_cols = 8
    scroll_rows = 5
    scroll_pts: List[List[Vector]] = []
    rot_lect = Euler((lect_tilt, 0.0, 0.0), "XYZ").to_matrix()
    lect_origin = Vector((0.0, 0.04, 1.095))
    for i in range(scroll_cols):
        u = i / (scroll_cols - 1)
        sx_loc = -0.44 + 0.88 * u
        col = []
        for j in range(scroll_rows):
            v = j / (scroll_rows - 1)
            sy_loc = -0.26 + 0.52 * v
            wave = 0.014 * math.sin(u * math.pi * 2.0) + 0.010 * math.cos(v * math.pi * 2.0)
            p_loc = Vector((sx_loc, sy_loc, wave))
            col.append(lect_origin + (rot_lect @ p_loc))
        scroll_pts.append(col)

    s_top = [[sb.new_vert(p) for p in col] for col in scroll_pts]
    s_bot = [[sb.new_vert(p + (rot_lect @ Vector((0.0, 0.0, -0.014)))) for p in col] for col in scroll_pts]
    up_hint = rot_lect @ Vector((0.0, 0.0, 1.0))
    for i in range(scroll_cols - 1):
        for j in range(scroll_rows - 1):
            sb.add_face(
                (s_top[i][j], s_top[i + 1][j], s_top[i + 1][j + 1], s_top[i][j + 1]),
                mat_name="vidrio_farol_pergamino_emissive",
                smooth=True,
                is_solid=False,
                up_hint=up_hint,
            )
            sb.add_face(
                (s_bot[i][j + 1], s_bot[i + 1][j + 1], s_bot[i + 1][j], s_bot[i][j]),
                mat_name="estuco_pergamino_dorado",
                smooth=True,
                is_solid=False,
                up_hint=up_hint * -1.0,
            )

    # Rodillos laterales del pergamino principal con perillas de oro (kind=6)
    for sx_end in (-0.45, 0.45):
        p_a = lect_origin + (rot_lect @ Vector((sx_end, -0.29, 0.012)))
        p_b = lect_origin + (rot_lect @ Vector((sx_end, 0.29, 0.012)))
        sb.add_tube([p_a, p_b], [0.036, 0.036], radial_segments=8, default_mat="vidrio_farol_pergamino_emissive")
        for sy_cap in (-0.33, 0.33):
            c_in = lect_origin + (rot_lect @ Vector((sx_end, sy_cap * 0.88, 0.012)))
            c_out = lect_origin + (rot_lect @ Vector((sx_end, sy_cap * 1.12, 0.012)))
            sb.add_tube([c_in, c_out], [0.024, 0.014], radial_segments=7, default_mat="oro_dorado")
            sb.add_ellipsoid(c_out, (0.024, 0.024, 0.024), subdiv=0, default_mat="oro_dorado")

    # Segundo pergamino luminoso semi-desenrollado cayendo por el borde izquierdo de la mesa
    drape_pts = [
        Vector((-0.82, 0.18, 0.905)),
        Vector((-0.82, -0.18, 0.905)),
        Vector((-0.82, -0.52, 0.902)),
        Vector((-0.82, -0.66, 0.84)),
        Vector((-0.82, -0.69, 0.66)),
    ]
    d_left = [sb.new_vert(p + Vector((-0.14, 0.0, 0.0))) for p in drape_pts]
    d_right = [sb.new_vert(p + Vector((0.14, 0.0, 0.0))) for p in drape_pts]
    for i in range(len(drape_pts) - 1):
        oh = Vector((0.0, -0.7, 0.7)).normalized() if i >= 2 else Vector((0.0, 0.0, 1.0))
        sb.add_face(
            (d_left[i], d_right[i], d_right[i + 1], d_left[i + 1]),
            mat_name="vidrio_farol_pergamino_emissive",
            smooth=True,
            is_solid=False,
            up_hint=oh,
        )
    _add_scroll_tube(sb, Vector((-0.82, 0.22, 0.93)), length=0.34, radius=0.036, parchment_mat="vidrio_farol_pergamino_emissive", ribbon_mat="oro_dorado", gold_caps=True)

    # Anillo cifrador de astrolabio concéntrico en bronce y oro elevado sobre el atril (Z = 1.24 .. 1.72 m)
    astro_c = Vector((0.0, 0.18, 1.44))
    # Arco soporte trasero de bronce anclado al atril
    cradle_pts = [
        Vector((-0.34, 0.34, 1.04)),
        Vector((-0.38, 0.30, 1.24)),
        Vector((-0.32, 0.24, 1.42)),
        Vector((0.0, 0.24, 1.14)),
        Vector((0.32, 0.24, 1.42)),
        Vector((0.38, 0.30, 1.24)),
        Vector((0.34, 0.34, 1.04)),
    ]
    sb.add_tube(cradle_pts[:3], [0.022, 0.018, 0.016], radial_segments=6, default_mat="bronce_astrolabio")
    sb.add_tube(cradle_pts[4:], [0.016, 0.018, 0.022], radial_segments=6, default_mat="bronce_astrolabio")
    sb.add_lathe(
        [(0.072, 0.88), (0.048, 0.96), (0.032, 1.12), (0.048, 1.16)],
        segments=8,
        center=Vector((0.0, 0.26, 0.0)),
        default_mat="bronce_astrolabio",
    )

    # 3 anillos concéntricos girados con marcas de grado y alidada cifradora
    ring_specs = [
        (0.30, 0.018, (math.radians(-16.0), 0.0, 0.0), "oro_dorado", 24),
        (0.225, 0.015, (math.radians(18.0), math.radians(24.0), 0.0), "bronce_astrolabio", 20),
        (0.145, 0.013, (math.radians(-28.0), math.radians(-30.0), 0.0), "laton_cifra", 18),
    ]
    for mr, mnr, rot_e, mat_r, segs in ring_specs:
        sb.add_torus(
            center=astro_c,
            major_r=mr,
            minor_rx=mnr,
            minor_ry=mnr * 0.65,
            axis="Y",
            major_segs=segs,
            minor_segs=5,
            mat_name=mat_r,
            rot_euler=rot_e,
        )
    # 8 marcas radiales y puntero alidada sobre el anillo exterior
    rot_out = Euler((math.radians(-16.0), 0.0, 0.0), "XYZ").to_matrix()
    for k in range(8):
        a = (2.0 * math.pi * k) / 8.0
        p_in = astro_c + (rot_out @ Vector((math.cos(a) * 0.26, 0.0, math.sin(a) * 0.26)))
        p_out = astro_c + (rot_out @ Vector((math.cos(a) * 0.34, 0.0, math.sin(a) * 0.34)))
        sb.add_tube([p_in, p_out], [0.011, 0.005], radial_segments=4, default_mat="oro_dorado")
    # Alidada diagonal + lente núcleo luminoso en el centro del cifrador
    p_al0 = astro_c + (rot_out @ Vector((-0.27, -0.02, -0.14)))
    p_al1 = astro_c + (rot_out @ Vector((0.27, -0.02, 0.14)))
    sb.add_tube([p_al0, p_al1], [0.011, 0.011], radial_segments=4, default_mat="oro_dorado")
    sb.add_ellipsoid(astro_c, (0.056, 0.056, 0.056), subdiv=1, default_mat="vidrio_farol_ambar")

    # Pila de tomos encuadernados y tintero con lámpara de mesa a la derecha (+X)
    sb.add_box((0.84, 0.20, 0.915), (0.32, 0.24, 0.056), "estuco_cuero_tomo", rot=(0.0, 0.0, 0.18), bevel=0.008)
    sb.add_box((0.82, 0.19, 0.968), (0.28, 0.21, 0.048), "estuco_cuero_indigo", rot=(0.0, 0.0, -0.14), bevel=0.007)
    # Candelero / lámpara de erudito en bronce + llama ámbar (kind=6/8)
    lamp_xy = (0.86, -0.24)
    sb.add_lathe(
        [(0.095, 0.885), (0.088, 0.91), (0.032, 0.96), (0.024, 1.12), (0.072, 1.15), (0.052, 1.18)],
        segments=8,
        center=Vector((lamp_xy[0], lamp_xy[1], 0.0)),
        default_mat="bronce_astrolabio",
    )
    sb.add_ellipsoid(Vector((lamp_xy[0], lamp_xy[1], 1.24)), (0.055, 0.055, 0.085), subdiv=1, default_mat="vidrio_farol_llama_emissive")
    # 2 rollos cerrados sobre el lateral izquierdo
    _add_scroll_tube(sb, Vector((-0.88, 0.40, 0.922)), length=0.36, radius=0.034, rot_euler=(0.0, 0.0, 0.24), gold_caps=True)
    _add_scroll_tube(sb, Vector((-0.74, 0.44, 0.920)), length=0.32, radius=0.030, rot_euler=(0.0, 0.0, -0.18), parchment_mat="estuco_pergamino_dorado")

    return sb, True


# ---------------------------------------------------------------------------
# 3. estanteria_manuscritos (~2.50 x 0.86 x 3.42 m, archivo colonial en cedro)
# ---------------------------------------------------------------------------

def build_estanteria_manuscritos() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("estanteria_manuscritos")

    w_body = 2.26
    d_body = 0.64
    arch_z = 2.48
    arch_r = w_body * 0.5 - 0.14

    # Zócalo escalonado de cedro oscuro (Z = 0.0 .. 0.22 m)
    sb.add_box((0.0, 0.0, 0.06), (w_body + 0.22, d_body + 0.16, 0.12), "madera_caoba_oscura", bevel=0.014)
    sb.add_box((0.0, 0.0, 0.165), (w_body + 0.12, d_body + 0.08, 0.095), "madera_cedro_archivo", bevel=0.012)

    # Respaldo artesonado + costados macizos de cedro
    sb.add_box((0.0, d_body * 0.5 - 0.03, 1.38), (w_body - 0.08, 0.06, 2.36), "madera_caoba_oscura", bevel=0.008)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (w_body * 0.5 - 0.055), 0.0, 1.38), (0.11, d_body, 2.34), "madera_cedro_archivo", bevel=0.012)
        # Pilastra frontal tallada con basa y capitel moldurado
        px = sx * (w_body * 0.5 - 0.04)
        sb.add_box((px, -d_body * 0.5 - 0.02, 1.38), (0.14, 0.09, 2.26), "madera_cedro_clara", bevel=0.012)
        sb.add_box((px, -d_body * 0.5 - 0.035, 0.28), (0.19, 0.12, 0.12), "madera_caoba_oscura", bevel=0.010)
        sb.add_box((px, -d_body * 0.5 - 0.035, 2.48), (0.20, 0.13, 0.12), "madera_caoba_oscura", bevel=0.010)
        # Herraje / medalla de bronce en el capitel
        sb.add_box((px, -d_body * 0.5 - 0.095, 2.48), (0.09, 0.022, 0.07), "bronce_astrolabio", bevel=0.004)

    # Divisor vertical central inferior y 4 entrepaños gruesos
    shelf_zs = (0.24, 0.80, 1.36, 1.92, 2.46)
    for sz in shelf_zs:
        sb.add_box((0.0, -0.01, sz), (w_body - 0.16, d_body - 0.04, 0.056), "madera_cedro_archivo", bevel=0.008)
    sb.add_box((0.0, 0.02, 1.35), (0.075, d_body - 0.10, 2.22), "madera_caoba_oscura", bevel=0.008)

    # Arco semicircular colonial coronando la estantería (Z = 2.46 .. 3.42 m)
    n_arch = 12
    arch_center = Vector((0.0, 0.0, arch_z))
    outer_pts = []
    for i in range(n_arch + 1):
        ang = math.pi * (i / n_arch)
        ca, sa = math.cos(ang), math.sin(ang)
        outer_pts.append(Vector((ca * (arch_r + 0.08), -0.02, arch_z + sa * 0.80)))
    # Dovelas del arco frontal + fondo semicircular
    sb.add_tube(outer_pts, [0.10] * (n_arch + 1), radial_segments=6, default_mat="madera_caoba_oscura", scale_xy=(0.70, 2.6))
    # Cornisa interior dorada siguiendo el arco
    inner_pts = [Vector((math.cos(math.pi * i / n_arch) * (arch_r - 0.04), -d_body * 0.5 + 0.04, arch_z + math.sin(math.pi * i / n_arch) * 0.68)) for i in range(n_arch + 1)]
    sb.add_tube(inner_pts, [0.024] * (n_arch + 1), radial_segments=5, default_mat="oro_dorado")
    # Respaldo del luneto arqueado (segmentos en abanico)
    c_back = sb.new_vert(Vector((0.0, d_body * 0.5 - 0.04, arch_z)))
    back_ring = [sb.new_vert(Vector((math.cos(math.pi * i / n_arch) * (arch_r + 0.04), d_body * 0.5 - 0.04, arch_z + math.sin(math.pi * i / n_arch) * 0.76))) for i in range(n_arch + 1)]
    for i in range(n_arch):
        sb.add_face((c_back, back_ring[i + 1], back_ring[i]), mat_name="madera_caoba_oscura", smooth=False, is_solid=False, up_hint=Vector((0.0, -1.0, 0.0)))
    # Clave del arco + emblema solar de oro en la cumbre (Z = 3.24 .. 3.44 m)
    sb.add_box((0.0, -d_body * 0.5 - 0.04, arch_z + 0.80), (0.20, 0.12, 0.22), "madera_cedro_clara", bevel=0.012)
    sb.add_lathe(
        [(0.055, arch_z + 0.90), (0.035, arch_z + 0.96), (0.068, arch_z + 1.03), (0.025, arch_z + 1.12), (0.008, arch_z + 1.18)],
        segments=8,
        center=Vector((0.0, -0.02, 0.0)),
        default_mat="oro_dorado",
    )

    # Reliquia central en el luneto arqueado: cojín y pergamino radiante (kind=8)
    sb.add_box((0.0, 0.0, arch_z + 0.06), (0.64, 0.30, 0.065), "estuco_cuero_tomo", bevel=0.012)
    _add_scroll_tube(
        sb,
        Vector((0.0, -0.02, arch_z + 0.16)),
        length=0.56,
        radius=0.062,
        parchment_mat="vidrio_farol_pergamino_emissive",
        ribbon_mat="oro_dorado",
        gold_caps=True,
    )

    # Riel metálico horizontal de escalera de archivo (kind=6)
    sb.add_tube(
        [Vector((-w_body * 0.5 - 0.04, -d_body * 0.5 - 0.09, 2.34)), Vector((w_body * 0.5 + 0.04, -d_body * 0.5 - 0.09, 2.34))],
        [0.018, 0.018],
        radial_segments=6,
        default_mat="hierro_forjado",
    )

    # Tomos de cuero y tubos de pergamino en los 4 niveles (variación orgánica real)
    leather_mats = ("estuco_cuero_tomo", "estuco_cuero_ocre", "estuco_cuero_indigo", "madera_caoba_oscura")
    # Estante 0 (Z=0.27): tomos grandes de gran folio a izquierda y pilas horizontales a derecha
    for k in range(11):
        bx = -0.96 + k * 0.082
        bh = 0.34 + 0.07 * math.sin(k * 1.9)
        bt = 0.056 + 0.012 * math.cos(k * 2.3)
        tilt = 0.16 if k == 10 else (0.04 * math.sin(k * 2.7))
        sb.add_box((bx, -0.04 + 0.03 * math.sin(k), 0.27 + bh * 0.5), (bt, 0.36, bh), leather_mats[k % 4], rot=(0.0, tilt, 0.0), bevel=0.005)
    # Estante 0 derecha: pirámide de 6 tubos de pergamino grandes + 2 estuches de bronce
    tube_offsets_0 = [(0.24, 0.33), (0.42, 0.33), (0.60, 0.33), (0.78, 0.33), (0.33, 0.45), (0.51, 0.45), (0.69, 0.45), (0.51, 0.56)]
    for idx, (tx, tz) in enumerate(tube_offsets_0):
        p_mat = "bronce_astrolabio" if idx in (2, 7) else ("estuco_pergamino_claro" if idx % 2 == 0 else "estuco_pergamino_dorado")
        _add_scroll_tube(
            sb,
            Vector((tx, -0.02, tz)),
            length=0.46,
            radius=0.054,
            rot_euler=(0.0, 0.0, math.pi * 0.5 + 0.04 * math.sin(idx * 2.1)),
            parchment_mat=p_mat,
            ribbon_mat="estuco_cinta_carmin",
        )

    # Estante 1 (Z=0.83): tubos de pergamino a izquierda, tomos inclinados a derecha
    for row in range(3):
        n_r = 5 - row
        for k in range(n_r):
            tx = -0.88 + row * 0.08 + k * 0.17
            tz = 0.89 + row * 0.115
            p_mat = "vidrio_farol_pergamino_emissive" if (row == 2 and k == 1) else ("estuco_pergamino_claro" if (k + row) % 2 == 0 else "estuco_pergamino_dorado")
            _add_scroll_tube(
                sb,
                Vector((tx, -0.02, tz)),
                length=0.44,
                radius=0.048,
                rot_euler=(0.0, 0.0, math.pi * 0.5),
                parchment_mat=p_mat,
                ribbon_mat="oro_dorado" if row == 2 else "estuco_cinta_carmin",
            )
    for k in range(10):
        bx = 0.14 + k * 0.084
        bh = 0.32 + 0.08 * math.cos(k * 1.6)
        tilt = -0.18 if k == 0 else (0.03 * math.sin(k * 3.1))
        sb.add_box((bx, -0.03, 0.83 + bh * 0.5), (0.062, 0.34, bh), leather_mats[(k + 1) % 4], rot=(0.0, tilt, 0.0), bevel=0.005)

    # Estante 2 (Z=1.39): mezcla de tomos con broches dorados y pergaminos cruzados
    for side in (-1.0, 1.0):
        base_x = -0.94 if side < 0 else 0.14
        for k in range(6):
            bx = base_x + k * 0.082
            bh = 0.30 + 0.06 * math.sin(k * 2.4 + side)
            sb.add_box((bx, -0.04, 1.39 + bh * 0.5), (0.060, 0.34, bh), leather_mats[(k + int(side > 0) * 2) % 4], bevel=0.005)
            if k % 2 == 0:
                sb.add_box((bx, -0.215, 1.39 + bh * 0.52), (0.056, 0.012, 0.032), "oro_dorado")
        # Pila de pergaminos junto a los tomos
        sx_roll = base_x + 0.64
        for r_i in range(3):
            _add_scroll_tube(
                sb,
                Vector((sx_roll + 0.04 * (r_i - 1), -0.04, 1.44 + r_i * 0.095)),
                length=0.40,
                radius=0.044,
                rot_euler=(0.0, 0.0, math.pi * 0.5 + 0.08 * (r_i - 1)),
                parchment_mat="estuco_pergamino_claro" if r_i % 2 == 0 else "estuco_pergamino_dorado",
                gold_caps=(r_i == 2),
            )

    # Estante 3 (Z=1.95): libros apilados horizontalmente + rollos sellados con luz
    for sx in (-0.56, 0.56):
        for k in range(4):
            sb.add_box(
                (sx + 0.03 * math.sin(k), -0.02, 1.98 + k * 0.072),
                (0.42 - k * 0.02, 0.32, 0.062),
                leather_mats[(k + (1 if sx > 0 else 0)) % 4],
                rot=(0.0, 0.0, 0.08 * math.cos(k * 2.0)),
                bevel=0.006,
            )
    for sx in (-0.94, 0.94):
        _add_scroll_tube(sb, Vector((sx, -0.02, 2.04)), length=0.42, radius=0.050, rot_euler=(0.0, 0.0, math.pi * 0.5), gold_caps=True)
        _add_scroll_tube(sb, Vector((sx, -0.02, 2.15)), length=0.40, radius=0.046, rot_euler=(0.0, 0.0, math.pi * 0.5), parchment_mat="vidrio_farol_pergamino_emissive", gold_caps=True)

    # Dos apliques de bronce esculpidos (kind=6) con tulipas luminosas ámbar (kind=8) en las pilastras
    for sx in (-1.0, 1.0):
        ax = sx * (w_body * 0.5 - 0.04)
        ay = -d_body * 0.5 - 0.07
        az = 1.88
        # Placa mural de bronce
        sb.add_ellipsoid(Vector((ax, ay, az)), (0.068, 0.024, 0.115), subdiv=1, default_mat="bronce_astrolabio")
        # Brazo curvo en S hacia el frente (-Y)
        sconce_pts = [
            Vector((ax, ay - 0.01, az - 0.02)),
            Vector((ax + sx * 0.04, ay - 0.11, az - 0.07)),
            Vector((ax + sx * 0.08, ay - 0.21, az - 0.01)),
            Vector((ax + sx * 0.08, ay - 0.24, az + 0.06)),
        ]
        sb.add_tube(sconce_pts, [0.018, 0.015, 0.014, 0.016], radial_segments=6, default_mat="oro_dorado")
        # Platillo y tulipa de vidrio ámbar con llama interior
        cup_p = sconce_pts[-1]
        sb.add_lathe(
            [(0.020, cup_p.z - 0.01), (0.068, cup_p.z + 0.015), (0.052, cup_p.z + 0.032)],
            segments=8,
            center=Vector((cup_p.x, cup_p.y, 0.0)),
            default_mat="bronce_astrolabio",
        )
        sb.add_lathe(
            [(0.046, cup_p.z + 0.032), (0.078, cup_p.z + 0.11), (0.062, cup_p.z + 0.21), (0.040, cup_p.z + 0.24)],
            segments=8,
            center=Vector((cup_p.x, cup_p.y, 0.0)),
            default_mat="vidrio_farol_ambar",
            smooth=True,
        )
        sb.add_ellipsoid(Vector((cup_p.x, cup_p.y, cup_p.z + 0.13)), (0.032, 0.032, 0.056), subdiv=0, default_mat="vidrio_farol_llama_emissive")

    return sb, True


# ---------------------------------------------------------------------------
# 4. veleta_viento_final (~1.52 x 1.52 x 4.08 m, aguja de hierro y brújula dorada)
# ---------------------------------------------------------------------------

def build_veleta_viento_final() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("veleta_viento_final")

    # Plinto octogonal escalonado de piedra coralina y estuco de lluvia (Z = 0.0 .. 1.18 m)
    plinth_prof = [
        (0.74, 0.0), (0.74, 0.14), (0.64, 0.20),
        (0.60, 0.24), (0.54, 0.30), (0.48, 0.94),
        (0.56, 1.00), (0.58, 1.08), (0.46, 1.15), (0.36, 1.18),
    ]
    sb.add_lathe(
        plinth_prof,
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "piedra_sombra_zocalo" if i in (0, 1) else ("piedra_talla_caliza" if i in (6, 7) else "piedra_coral_plinto"),
        smooth=False,
    )
    # 4 placas en relieve y grapas de anclaje de hierro en los flancos del plinto
    for k in range(4):
        ang = (math.pi * 0.5) * k
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_box((ca * 0.49, sa * 0.49, 0.62), (0.04, 0.32, 0.44), "estuco_cal_lluvia", rot=(0.0, 0.0, ang), bevel=0.008)
        sb.add_box((ca * 0.515, sa * 0.515, 0.62), (0.02, 0.14, 0.14), "bronce_envejecido", rot=(0.0, 0.0, ang + math.pi * 0.25), bevel=0.004)
        # Grapa de anclaje en la coronación del plinto
        sb.add_box((ca * 0.32, sa * 0.32, 1.18), (0.20, 0.06, 0.045), "hierro_forjado", rot=(0.0, 0.0, ang), bevel=0.005)

    # Mástil central de hierro forjado con collarines torneados de bronce (Z = 1.16 .. 3.74 m)
    sb.add_lathe(
        [
            (0.24, 1.16), (0.14, 1.26), (0.068, 1.38),
            (0.056, 2.02), (0.088, 2.08), (0.052, 2.15),
            (0.044, 2.86), (0.095, 2.94), (0.048, 3.04),
            (0.036, 3.54), (0.062, 3.62), (0.022, 3.76),
        ],
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_dorado" if i in (4, 7, 10) else ("bronce_astrolabio" if i == 0 else "hierro_forjado"),
        smooth=True,
    )

    # 4 volutas caladas en S de hierro forjado rodeando la aguja (Z = 1.22 .. 2.86 m)
    for k in range(4):
        ang = (math.pi * 0.5) * k + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        rad_dir = Vector((ca, sa, 0.0))
        # Voluta baja amplia
        lo_pts = [
            cubic_bezier(
                rad_dir * 0.34 + Vector((0.0, 0.0, 1.19)),
                rad_dir * 0.44 + Vector((0.0, 0.0, 1.48)),
                rad_dir * 0.14 + Vector((0.0, 0.0, 1.78)),
                rad_dir * 0.07 + Vector((0.0, 0.0, 2.08)),
                i / 7.0,
            )
            for i in range(8)
        ]
        sb.add_tube(lo_pts, [0.022 - 0.006 * (i / 7.0) for i in range(8)], radial_segments=5, default_mat="hierro_forjado")
        # Voluta alta estilizada hasta el anillo de los vientos
        hi_pts = [
            cubic_bezier(
                rad_dir * 0.07 + Vector((0.0, 0.0, 2.10)),
                rad_dir * 0.28 + Vector((0.0, 0.0, 2.34)),
                rad_dir * 0.24 + Vector((0.0, 0.0, 2.66)),
                rad_dir * 0.06 + Vector((0.0, 0.0, 2.92)),
                i / 6.0,
            )
            for i in range(7)
        ]
        sb.add_tube(hi_pts, [0.017 - 0.004 * (i / 6.0) for i in range(7)], radial_segments=5, default_mat="hierro_forjado")
        # Rizo dorado decorativo en la panza de la voluta baja
        sb.add_ellipsoid(rad_dir * 0.29 + Vector((0.0, 0.0, 1.48)), (0.030, 0.030, 0.030), subdiv=0, default_mat="oro_dorado")

    # Dos anillos horizontales de amarre en bronce/oro alrededor de la celosía
    sb.add_torus(Vector((0.0, 0.0, 1.56)), major_r=0.30, minor_rx=0.018, axis="Z", major_segs=18, minor_segs=5, mat_name="bronce_astrolabio")
    sb.add_torus(Vector((0.0, 0.0, 2.48)), major_r=0.21, minor_rx=0.015, axis="Z", major_segs=16, minor_segs=5, mat_name="oro_dorado")

    # Rosa de los vientos cardinal (4 brazos N/S/E/W + 4 secundarios en Z = 2.94 m)
    z_rose = 2.94
    for k in range(4):
        ang = (math.pi * 0.5) * k
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [Vector((ca * 0.08, sa * 0.08, z_rose)), Vector((ca * 0.66, sa * 0.66, z_rose))],
            [0.018, 0.013],
            radial_segments=5,
            default_mat="hierro_forjado",
        )
        # Punta cardinal de bronce dorado en forma de rombo / flor de lis
        sb.add_box((ca * 0.68, sa * 0.68, z_rose), (0.14, 0.032, 0.14), "oro_dorado", rot=(0.0, math.pi * 0.25, ang), bevel=0.004)
        sb.add_ellipsoid(Vector((ca * 0.78, sa * 0.78, z_rose)), (0.028, 0.028, 0.028), subdiv=0, default_mat="oro_dorado")
    # 4 puntas diagonales más cortas
    for k in range(4):
        ang = (math.pi * 0.5) * k + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [Vector((ca * 0.08, sa * 0.08, z_rose)), Vector((ca * 0.44, sa * 0.44, z_rose))],
            [0.013, 0.005],
            radial_segments=4,
            default_mat="bronce_astrolabio",
        )
    # Aro de la brújula envolviendo los puntos secundarios
    sb.add_torus(Vector((0.0, 0.0, z_rose)), major_r=0.38, minor_rx=0.014, axis="Z", major_segs=24, minor_segs=5, mat_name="oro_dorado")

    # Flecha giratoria de la veleta y gallardete del viento final (Z = 3.54 m, orientada en X con leve giro)
    z_vane = 3.54
    vane_yaw = math.radians(18.0)
    rot_v = Euler((0.0, 0.0, vane_yaw), "XYZ").to_matrix()
    # Eje de la flecha
    p_tail = Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((-0.78, 0.0, 0.0)))
    p_head = Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((0.76, 0.0, 0.0)))
    sb.add_tube([p_tail, p_head], [0.018, 0.015], radial_segments=6, default_mat="oro_dorado")
    # Punta de lanza esculpida
    tip_base = Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((0.64, 0.0, 0.0)))
    tip_end = Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((0.92, 0.0, 0.0)))
    sb.add_tube([tip_base, tip_end], [0.058, 0.004], radial_segments=4, default_mat="oro_dorado", scale_xy=(0.35, 1.5))
    # Cola calada en bandera ondulante / remolino dorado
    sb.add_box(
        tuple(Vector((0.0, 0.0, z_vane + 0.04)) + (rot_v @ Vector((-0.56, 0.0, 0.0)))),
        (0.46, 0.026, 0.28),
        "bronce_astrolabio",
        rot=(0.0, 0.08, vane_yaw),
        bevel=0.006,
    )
    # Dos ráfagas curvas doradas brotando de la cola de la veleta
    for sz_s in (-1.0, 1.0):
        gust = [
            Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((-0.34, 0.0, sz_s * 0.06))),
            Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((-0.58, 0.0, sz_s * 0.20))),
            Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((-0.84, 0.0, sz_s * 0.14))),
            Vector((0.0, 0.0, z_vane)) + (rot_v @ Vector((-0.76, 0.0, sz_s * 0.24))),
        ]
        sb.add_tube(gust, [0.015, 0.013, 0.010, 0.006], radial_segments=5, default_mat="oro_dorado")

    # Corona esférica con núcleo luminoso de tormenta en el remate supremo (Z = 3.74 .. 4.08 m)
    orb_c = Vector((0.0, 0.0, 3.86))
    sb.add_ellipsoid(orb_c, (0.092, 0.092, 0.092), subdiv=1, default_mat="vidrio_farol_ambar")
    sb.add_torus(orb_c, major_r=0.135, minor_rx=0.012, axis="Y", major_segs=18, minor_segs=5, mat_name="oro_dorado")
    sb.add_torus(orb_c, major_r=0.135, minor_rx=0.012, axis="X", major_segs=18, minor_segs=5, mat_name="oro_dorado")
    sb.add_lathe(
        [(0.024, 3.96), (0.016, 4.03), (0.005, 4.10)],
        segments=6,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="oro_dorado",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 5. barca_refugio_diluvio (~4.55 x 1.80 x 1.62 m, barca caribeña de refugio)
# ---------------------------------------------------------------------------

def build_barca_refugio_diluvio() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("barca_refugio_diluvio")

    # Casco caribeño real lofted en 11 estaciones (X: -2.10 popa .. +2.22 proa alzada)
    # Se construye con pared exterior e interior hueca para mostrar cuadernas y carga
    stations: List[Tuple[float, float, float, float, float]] = [
        # (x, half_beam_bot, half_beam_top, z_keel, z_gunwale)
        (-2.06, 0.26, 0.44, 0.14, 0.72),
        (-1.72, 0.42, 0.66, 0.04, 0.66),
        (-1.26, 0.56, 0.80, 0.01, 0.62),
        (-0.72, 0.64, 0.88, 0.00, 0.60),
        (-0.15, 0.66, 0.90, 0.00, 0.60),
        (0.42, 0.64, 0.88, 0.00, 0.62),
        (0.96, 0.54, 0.80, 0.02, 0.66),
        (1.44, 0.36, 0.64, 0.06, 0.74),
        (1.82, 0.18, 0.42, 0.16, 0.84),
        (2.08, 0.05, 0.20, 0.34, 0.96),
        (2.22, 0.015, 0.035, 0.56, 1.06),
    ]

    # Perfil transversal de 7 puntos de babor a estribor (de regala a quilla a regala)
    def station_profile(x: float, wb: float, wt: float, zk: float, zg: float, inset: float = 0.0) -> List[Vector]:
        w_t = max(0.01, wt - inset)
        w_b = max(0.008, wb - inset * 0.85)
        z_k = zk + inset * 0.65
        z_m = zk + (zg - zk) * 0.42 + inset * 0.25
        w_m = w_b + (w_t - w_b) * 0.62
        return [
            Vector((x, -w_t, zg)),
            Vector((x, -w_m, z_m)),
            Vector((x, -w_b * 0.78, z_k + 0.05)),
            Vector((x, 0.0, z_k)),
            Vector((x, w_b * 0.78, z_k + 0.05)),
            Vector((x, w_m, z_m)),
            Vector((x, w_t, zg)),
        ]

    out_rings = [[sb.new_vert(p) for p in station_profile(*st, inset=0.0)] for st in stations]
    in_rings = [[sb.new_vert(p) for p in station_profile(*st, inset=0.065)] for st in stations]
    n_st = len(stations)
    n_pr = 7

    for i in range(n_st - 1):
        for j in range(n_pr - 1):
            # Tracas exteriores (casco oscuro abajo, cedro medio arriba)
            m_out = "madera_cedro_humedo" if j in (2, 3) else "madera_canoa_casco"
            sb.add_face(
                (out_rings[i][j], out_rings[i][j + 1], out_rings[i + 1][j + 1], out_rings[i + 1][j]),
                mat_name=m_out,
                smooth=True,
                is_solid=True,
            )
            # Forro interior
            sb.add_face(
                (in_rings[i][j + 1], in_rings[i][j], in_rings[i + 1][j], in_rings[i + 1][j + 1]),
                mat_name="madera_tabla_lluvia",
                smooth=True,
                is_solid=True,
            )
        # Borde superior de la regala cerrando exterior con interior en babor y estribor
        sb.add_face(
            (out_rings[i][0], out_rings[i + 1][0], in_rings[i + 1][0], in_rings[i][0]),
            mat_name="madera_cedro_clara",
            smooth=False,
            is_solid=True,
        )
        sb.add_face(
            (out_rings[i][-1], in_rings[i][-1], in_rings[i + 1][-1], out_rings[i + 1][-1]),
            mat_name="madera_cedro_clara",
            smooth=False,
            is_solid=True,
        )

    # Espejo de popa (cierra estación 0) y roda de proa (cierra estación final)
    for j in range(n_pr - 1):
        sb.add_face(
            (out_rings[0][j + 1], out_rings[0][j], in_rings[0][j], in_rings[0][j + 1]),
            mat_name="madera_cedro_humedo",
            smooth=False,
            is_solid=True,
        )
    # Tapa interior del espejo de popa
    stern_c_out = sb.new_vert(Vector((-2.06, 0.0, 0.46)))
    stern_c_in = sb.new_vert(Vector((-2.00, 0.0, 0.46)))
    for j in range(n_pr - 1):
        sb.add_face((stern_c_out, out_rings[0][j], out_rings[0][j + 1]), mat_name="madera_canoa_casco", smooth=False)
        sb.add_face((stern_c_in, in_rings[0][j + 1], in_rings[0][j]), mat_name="madera_tabla_lluvia", smooth=False)
    sb.add_face((stern_c_out, out_rings[0][-1], out_rings[0][0]), mat_name="madera_canoa_casco", smooth=False)
    sb.add_face((stern_c_in, in_rings[0][0], in_rings[0][-1]), mat_name="madera_tabla_lluvia", smooth=False)

    # Quilla maciza inferior (descansando en Z = 0.0) + roda curva de proa con herraje
    keel_pts = [Vector((st[0], 0.0, max(0.02, st[3]))) for st in stations]
    sb.add_tube(keel_pts, [0.045] * len(keel_pts), radial_segments=6, default_mat="madera_caoba_oscura", scale_xy=(0.75, 1.15))
    # Herraje metálico en la proa y argolla de amarre
    sb.add_tube(
        [Vector((2.08, 0.0, 0.34)), Vector((2.23, 0.0, 0.62)), Vector((2.24, 0.0, 1.07))],
        [0.030, 0.028, 0.026],
        radial_segments=5,
        default_mat="hierro_herraje",
    )
    sb.add_torus(Vector((2.28, 0.0, 0.84)), major_r=0.068, minor_rx=0.015, axis="Y", major_segs=12, minor_segs=5, mat_name="bronce_envejecido")

    # 7 cuadernas curvas interiores (costillas en U) visibles a lo largo del casco
    for st_idx in (1, 2, 3, 4, 5, 6, 7):
        rib_pts = station_profile(*stations[st_idx], inset=0.082)
        sb.add_tube(rib_pts, [0.032] * len(rib_pts), radial_segments=5, default_mat="madera_caoba_oscura", smooth=False)

    # Entarimado de fondo (pana / piso interior) y 3 bancadas transversales (thwarts)
    for py in (-0.34, -0.12, 0.12, 0.34):
        sb.add_box((-0.15, py, 0.12), (2.56, 0.17, 0.032), "madera_tabla_deslavada", bevel=0.005)
    for tx, tw, tz in ((-1.45, 1.24, 0.49), (-0.18, 1.60, 0.47), (1.06, 1.34, 0.52)):
        sb.add_box((tx, 0.0, tz), (0.28, tw, 0.048), "madera_cedro_clara", bevel=0.008)
        for sy in (-1.0, 1.0):
            sb.add_box((tx, sy * (tw * 0.44), tz - 0.06), (0.09, 0.12, 0.09), "hierro_herraje", bevel=0.004)
    # Cubierta triangular de proa (castillo) para la cuerda y el farol
    sb.add_box((1.62, 0.0, 0.72), (0.72, 0.82, 0.052), "madera_cedro_clara", rot=(0.0, -0.18, 0.0), bevel=0.008)

    # Cajas de carga apiladas, barril trincado y lona impermeable en la mitad trasera
    sb.add_box((-0.86, -0.14, 0.42), (0.64, 0.52, 0.46), "madera_tabla_deslavada", rot=(0.0, 0.0, 0.14), bevel=0.010)
    sb.add_box((-0.86, -0.14, 0.42), (0.66, 0.54, 0.05), "hierro_herraje", rot=(0.0, 0.0, 0.14))
    sb.add_box((-0.78, 0.18, 0.74), (0.48, 0.42, 0.32), "madera_cedro_archivo", rot=(0.0, 0.0, -0.22), bevel=0.008)
    # Barril de provisiones en el costado estribor
    sb.add_lathe(
        [(0.18, 0.14), (0.23, 0.30), (0.24, 0.44), (0.23, 0.58), (0.18, 0.72)],
        segments=10,
        center=Vector((-0.26, 0.24, 0.0)),
        mat_fn=lambda i, _th: "hierro_herraje" if i in (0, 3) else "madera_canoa_casco",
    )
    # Lona impermeable índigo doblada sobre la carga trasera
    sb.add_box((-1.38, 0.04, 0.58), (0.52, 0.78, 0.12), "estuco_lona_indigo", rot=(0.08, -0.12, 0.06), bevel=0.025, smooth=True)

    # Cuerda de amarre enrollada en espiral sobre la cubierta de proa + cabo colgante
    for r_i, mr in enumerate((0.18, 0.125, 0.072)):
        sb.add_torus(Vector((1.56, -0.08, 0.77 + r_i * 0.012)), major_r=mr, minor_rx=0.024, axis="Z", major_segs=14, minor_segs=5, mat_name="estuco_cuerda_canamo")
    rope_trail = [
        Vector((1.72, -0.12, 0.78)),
        Vector((1.96, -0.24, 0.88)),
        Vector((2.18, -0.18, 0.86)),
        Vector((2.28, -0.02, 0.82)),
        Vector((2.32, -0.10, 0.44)),
        Vector((2.28, -0.16, 0.06)),
    ]
    sb.add_tube(rope_trail, [0.020] * len(rope_trail), radial_segments=5, default_mat="estuco_cuerda_canamo")

    # Dos remos tallados descansando a lo largo de la regala de babor (-Y)
    for k, y_off in enumerate((-0.66, -0.56)):
        p_grip = Vector((-1.42 + k * 0.12, y_off, 0.65 + k * 0.03))
        p_mid = Vector((0.35 + k * 0.12, y_off - 0.04, 0.67 + k * 0.02))
        p_blade = Vector((0.92 + k * 0.12, y_off - 0.06, 0.68 + k * 0.02))
        sb.add_tube([p_grip, p_mid], [0.022, 0.026], radial_segments=6, default_mat="madera_cedro_clara")
        sb.add_tube([p_mid, p_blade], [0.026, 0.068], radial_segments=6, default_mat="madera_tabla_deslavada", scale_xy=(0.35, 1.3))

    # Pescante curvo de hierro en la proa con farol de tormenta luminoso (kind=6/8)
    davit_pts = [
        Vector((1.92, 0.0, 0.78)),
        Vector((1.96, 0.0, 1.24)),
        Vector((2.06, 0.0, 1.52)),
        Vector((2.26, 0.0, 1.62)),
        Vector((2.38, 0.0, 1.54)),
    ]
    sb.add_tube(davit_pts, [0.030, 0.025, 0.022, 0.019, 0.016], radial_segments=6, default_mat="hierro_forjado")
    _add_storm_lantern(
        sb,
        hang_top=Vector((2.38, 0.0, 1.53)),
        rod_len=0.06,
        scale=0.80,
        glass_mat="vidrio_farol_ambar",
        metal_mat="bronce_envejecido",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 6. farol_tormenta_bronce (~1.36 x 1.36 x 2.58 m, brasero trípode de bronce)
# ---------------------------------------------------------------------------

def build_farol_tormenta_bronce() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("farol_tormenta_bronce")

    # 3 patas pesadas de trípode en bronce fundido con zapatas anchas (Z = 0.0 .. 1.34 m)
    for k in range(3):
        ang = (2.0 * math.pi * k) / 3.0 - math.pi * 0.5
        ca, sa = math.cos(ang), math.sin(ang)
        r_dir = Vector((ca, sa, 0.0))
        # Zapato / garra de bronce apoyada en Z = 0
        foot_c = r_dir * 0.56
        sb.add_lathe(
            [(0.125, 0.0), (0.118, 0.045), (0.088, 0.09), (0.058, 0.13)],
            segments=8,
            center=foot_c,
            default_mat="bronce_envejecido",
        )
        # Pata curva en S hacia el fuste central
        leg_pts = [
            cubic_bezier(
                r_dir * 0.56 + Vector((0.0, 0.0, 0.09)),
                r_dir * 0.52 + Vector((0.0, 0.0, 0.44)),
                r_dir * 0.24 + Vector((0.0, 0.0, 0.88)),
                r_dir * 0.16 + Vector((0.0, 0.0, 1.30)),
                i / 8.0,
            )
            for i in range(9)
        ]
        sb.add_tube(leg_pts, [0.056 - 0.012 * (i / 8.0) for i in range(9)], radial_segments=7, default_mat="bronce_envejecido")
        # Voluta exterior de refuerzo en oro/bronce
        scroll_pts = [
            r_dir * 0.46 + Vector((0.0, 0.0, 0.48)),
            r_dir * 0.54 + Vector((0.0, 0.0, 0.72)),
            r_dir * 0.36 + Vector((0.0, 0.0, 1.04)),
            r_dir * 0.28 + Vector((0.0, 0.0, 1.28)),
        ]
        sb.add_tube(scroll_pts, [0.022, 0.020, 0.018, 0.016], radial_segments=5, default_mat="bronce_astrolabio")
        # Riostra horizontal hacia el cubo central inferior
        sb.add_tube(
            [r_dir * 0.08 + Vector((0.0, 0.0, 0.52)), r_dir * 0.44 + Vector((0.0, 0.0, 0.52))],
            [0.026, 0.024],
            radial_segments=6,
            default_mat="hierro_forjado",
        )

    # Anillo de amarre del trípode y fuste central estriado (Z = 0.44 .. 1.36 m)
    sb.add_torus(Vector((0.0, 0.0, 0.52)), major_r=0.41, minor_rx=0.024, axis="Z", major_segs=24, minor_segs=6, mat_name="bronce_astrolabio")
    sb.add_lathe(
        [
            (0.032, 0.34), (0.095, 0.46), (0.120, 0.54),
            (0.085, 0.62), (0.072, 0.94), (0.118, 1.02),
            (0.092, 1.12), (0.165, 1.24), (0.240, 1.34),
        ],
        segments=12,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_dorado" if i in (1, 5) else "bronce_envejecido",
        flute_fn=lambda i, th: (1.0 + 0.07 * math.cos(th * 8.0)) if i in (4, 6) else 1.0,
        smooth=True,
    )

    # Copa pesada del brasero de tormenta con gallones y 3 argollas colgantes (Z = 1.32 .. 1.66 m)
    sb.add_lathe(
        [
            (0.22, 1.32), (0.36, 1.40), (0.44, 1.52),
            (0.46, 1.60), (0.41, 1.65), (0.32, 1.63),
        ],
        segments=14,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_dorado" if i == 3 else "bronce_astrolabio",
        flute_fn=lambda i, th: (1.0 + 0.055 * math.cos(th * 14.0)) if i in (1, 2) else 1.0,
        smooth=True,
    )
    for k in range(3):
        ang = (2.0 * math.pi * k) / 3.0 + math.pi / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_ellipsoid(Vector((ca * 0.44, sa * 0.44, 1.54)), (0.045, 0.045, 0.045), subdiv=0, default_mat="oro_dorado")
        sb.add_torus(
            center=Vector((ca * 0.48, sa * 0.48, 1.45)),
            major_r=0.082,
            minor_rx=0.015,
            axis="X",
            major_segs=14,
            minor_segs=5,
            mat_name="oro_dorado",
            rot_euler=(0.0, 0.0, ang),
        )

    # Jaula de vidrio emisivo de tormenta + 6 costillas robustas de bronce (Z = 1.63 .. 2.22 m)
    z_cage_bot = 1.64
    z_cage_top = 2.20
    # Cilindro facetado de vidrio ámbar cálido (kind=8)
    sb.add_lathe(
        [(0.24, z_cage_bot), (0.28, 1.92), (0.26, z_cage_top)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="vidrio_farol_ambar",
        smooth=False,
    )
    # Núcleo de llama intensa esculpido dentro/destacando en la cámara (kind=8)
    flame_specs = [
        (Vector((0.0, 0.0, 1.66)), Vector((0.03, -0.02, 1.0)), 0.50, 0.16, 6, "vidrio_farol_llama_emissive", 1),
        (Vector((-0.07, 0.04, 1.68)), Vector((-0.14, 0.10, 0.96)), 0.38, 0.11, 5, "vidrio_farol_llama_emissive", 2),
        (Vector((0.08, -0.05, 1.68)), Vector((0.16, -0.10, 0.96)), 0.36, 0.10, 5, "vidrio_farol_llama_emissive", 3),
    ]
    for bc, bd, bl, br, bs, bm, bseed in flame_specs:
        _add_crystal_prism(sb, bc, bd, bl, br, bs, bm, seed=bseed)

    # 6 costillas curvas de bronce protegiendo la linterna + 2 anillos protectores
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        rib_pts = [
            Vector((ca * 0.35, sa * 0.35, z_cage_bot - 0.02)),
            Vector((ca * 0.37, sa * 0.37, 1.92)),
            Vector((ca * 0.34, sa * 0.34, z_cage_top + 0.02)),
        ]
        sb.add_tube(rib_pts, [0.024, 0.020, 0.022], radial_segments=5, default_mat="hierro_forjado")
    sb.add_torus(Vector((0.0, 0.0, 1.92)), major_r=0.36, minor_rx=0.017, axis="Z", major_segs=18, minor_segs=5, mat_name="bronce_astrolabio")
    sb.add_torus(Vector((0.0, 0.0, z_cage_top)), major_r=0.34, minor_rx=0.020, axis="Z", major_segs=18, minor_segs=5, mat_name="bronce_envejecido")

    # Capucha de tormenta escalonada con chimenea ventilada y remate dorado (Z = 2.18 .. 2.58 m)
    hood_prof = [
        (0.46, 2.18), (0.50, 2.21), (0.36, 2.32),
        (0.22, 2.38), (0.24, 2.43), (0.14, 2.48),
        (0.06, 2.52), (0.015, 2.58),
    ]
    sb.add_lathe(
        hood_prof,
        segments=12,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_dorado" if i in (0, 5, 6) else "bronce_envejecido",
        smooth=False,
    )
    sb.add_ellipsoid(Vector((0.0, 0.0, 2.53)), (0.048, 0.048, 0.048), subdiv=0, default_mat="oro_dorado")

    return sb, True


# ---------------------------------------------------------------------------
# 7. monolito_circulo_agua (~2.60 x 2.60 x 3.44 m, monumento circular de épocas)
# ---------------------------------------------------------------------------

def build_monolito_circulo_agua() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("monolito_circulo_agua")

    # Podio circular de 3 gradas en piedra coralina y basalto con anillos incrustados de latón (Z = 0.0 .. 0.58 m)
    dais_prof = [
        (1.30, 0.0), (1.30, 0.16), (1.24, 0.19),
        (1.06, 0.20), (1.06, 0.36), (1.00, 0.39),
        (0.84, 0.40), (0.84, 0.55), (0.78, 0.58),
    ]
    sb.add_lathe(
        dais_prof,
        segments=18,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "piedra_basalto_oscura" if i in (0, 3, 6) else "piedra_coral_plinto",
        smooth=False,
    )
    # 3 aros de latón incrustados en los bordes de las gradas (kind=6)
    for mr, mz in ((1.26, 0.192), (1.02, 0.392), (0.80, 0.582)):
        sb.add_torus(Vector((0.0, 0.0, mz)), major_r=mr, minor_rx=0.018, axis="Z", major_segs=24, minor_segs=5, mat_name="oro_dorado")

    # 6 hitos de piedra y bronce en torno al podio (las 6 épocas de Macondo)
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0 + math.pi / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        bc = Vector((ca * 1.12, sa * 1.12, 0.0))
        sb.add_lathe(
            [(0.11, 0.18), (0.095, 0.54), (0.115, 0.58), (0.075, 0.66), (0.025, 0.72)],
            segments=6,
            center=bc,
            mat_fn=lambda i, _th: "oro_dorado" if i >= 2 else "piedra_talla_caliza",
            smooth=False,
        )

    # Pedestal central esculpido sosteniendo el gran anillo de piedra (Z = 0.56 .. 1.06 m)
    sb.add_box((0.0, 0.0, 0.80), (1.16, 0.56, 0.48), "piedra_basalto_oscura", bevel=0.028)
    sb.add_box((0.0, 0.0, 1.04), (1.28, 0.64, 0.10), "piedra_talla_caliza", bevel=0.016)
    # Placa frontal incrustada en bronce dorado
    sb.add_box((0.0, -0.295, 0.80), (0.64, 0.032, 0.24), "bronce_astrolabio", bevel=0.006)
    sb.add_box((0.0, -0.312, 0.80), (0.50, 0.018, 0.14), "oro_dorado", bevel=0.004)

    # Gran monolito anular esculpido en piedra con incrustaciones de bronce (plano XZ, mira a -Y / +Z glTF)
    ring_c = Vector((0.0, 0.0, 2.02))
    ring_r = 0.96
    n_vous = 20
    for i in range(n_vous):
        a = (2.0 * math.pi * i) / n_vous
        # Dejamos una muesca sutil en la base donde se funde con el pedestal
        px = math.cos(a) * ring_r
        pz = ring_c.z + math.sin(a) * ring_r
        if pz < 1.02:
            continue
        mat_v = "piedra_talla_caliza" if (i % 2 == 0) else "piedra_coral_plinto"
        sb.add_box(
            (px, 0.0, pz),
            (0.28, 0.36, 0.32),
            mat_v,
            rot=(0.0, -a, 0.0),
            bevel=0.020,
        )
        # Banda de bronce incrustada cada 2 dovelas
        if i % 2 == 0:
            sb.add_box(
                (px, 0.0, pz),
                (0.30, 0.39, 0.055),
                "bronce_astrolabio",
                rot=(0.0, -a, 0.0),
                bevel=0.006,
            )

    # Dos aros continuos de oro y bronce abrazando el intradós y el trasdós del anillo de piedra
    sb.add_torus(ring_c, major_r=ring_r - 0.14, minor_rx=0.026, axis="Y", major_segs=28, minor_segs=6, mat_name="oro_dorado")
    sb.add_torus(ring_c, major_r=ring_r + 0.15, minor_rx=0.028, axis="Y", major_segs=28, minor_segs=6, mat_name="bronce_astrolabio")

    # Cresta superior del monolito con volutas doradas de oleaje (Z = 3.12 .. 3.44 m)
    sb.add_box((0.0, 0.0, 3.16), (0.34, 0.40, 0.24), "piedra_basalto_oscura", bevel=0.018)
    sb.add_lathe(
        [(0.11, 3.26), (0.06, 3.33), (0.085, 3.38), (0.020, 3.45)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="oro_dorado",
    )
    for sx in (-1.0, 1.0):
        wave_pts = [
            Vector((sx * 0.12, 0.0, 3.20)),
            Vector((sx * 0.32, 0.0, 3.34)),
            Vector((sx * 0.50, 0.0, 3.22)),
            Vector((sx * 0.44, 0.0, 3.10)),
        ]
        sb.add_tube(wave_pts, [0.024, 0.020, 0.016, 0.010], radial_segments=5, default_mat="oro_dorado")

    # 6 rayos de bronce convergiendo desde el anillo de piedra hacia el emblema central (las 6 épocas)
    for k in range(6):
        a = (2.0 * math.pi * k) / 6.0 + math.pi / 6.0
        ca, sa = math.cos(a), math.sin(a)
        p_out = ring_c + Vector((ca * (ring_r - 0.14), 0.0, sa * (ring_r - 0.14)))
        p_in = ring_c + Vector((ca * 0.44, 0.0, sa * 0.44))
        sb.add_tube([p_out, p_in], [0.020, 0.014], radial_segments=5, default_mat="bronce_astrolabio")
        # Chispa ámbar marcando cada época en la órbita interior (kind=8)
        spark_p = ring_c + Vector((ca * 0.62, 0.0, sa * 0.62))
        sb.add_ellipsoid(spark_p, (0.044, 0.044, 0.044), subdiv=0, default_mat="vidrio_farol_ambar")

    # Cardán dorado central acunando el emblema radiante de cristal de agua (kind=6 + kind=8)
    sb.add_torus(ring_c, major_r=0.44, minor_rx=0.022, axis="Y", major_segs=22, minor_segs=6, mat_name="oro_dorado")
    sb.add_torus(
        ring_c,
        major_r=0.36,
        minor_rx=0.016,
        axis="Y",
        major_segs=20,
        minor_segs=5,
        mat_name="laton_cifra",
        rot_euler=(math.radians(24.0), math.radians(32.0), 0.0),
    )

    # Gota / cristal central de agua radiante (facetas talladas + núcleo de luz pura)
    _add_crystal_prism(
        sb,
        base_center=ring_c + Vector((0.0, 0.0, -0.24)),
        direction=Vector((0.0, 0.0, 1.0)),
        length=0.58,
        radius=0.19,
        sides=7,
        mat_name="vidrio_farol_agua_cristal_emissive",
        seed=1,
    )
    _add_crystal_prism(
        sb,
        base_center=ring_c + Vector((0.0, 0.0, 0.24)),
        direction=Vector((0.0, 0.0, -1.0)),
        length=0.46,
        radius=0.15,
        sides=7,
        mat_name="vidrio_farol_agua_nucleo_emissive",
        seed=2,
    )
    for sx in (-1.0, 1.0):
        _add_crystal_prism(
            sb,
            base_center=ring_c + Vector((sx * 0.06, 0.0, -0.10)),
            direction=Vector((sx * 0.42, 0.08 * sx, 0.90)),
            length=0.36,
            radius=0.095,
            sides=5,
            mat_name="vidrio_farol_agua_nucleo_emissive",
            seed=3 if sx < 0 else 4,
        )

    return sb, True


# ---------------------------------------------------------------------------
# Registro de los 7 modelos y corredor headless
# ---------------------------------------------------------------------------

ASSET_REGISTRY: List[Dict[str, object]] = [
    {
        "asset_id": "pasarela_lluvia_tablas",
        "category": "cap6_diluvio",
        "builder": build_pasarela_lluvia_tablas,
        "gallery_pos": [-9.0, 5.5, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "mesa_pergaminos_luz",
        "category": "cap6_diluvio",
        "builder": build_mesa_pergaminos_luz,
        "gallery_pos": [-2.5, 5.5, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "estanteria_manuscritos",
        "category": "cap6_diluvio",
        "builder": build_estanteria_manuscritos,
        "gallery_pos": [3.0, 5.5, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "veleta_viento_final",
        "category": "cap6_diluvio",
        "builder": build_veleta_viento_final,
        "gallery_pos": [8.5, 5.5, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "barca_refugio_diluvio",
        "category": "cap6_diluvio",
        "builder": build_barca_refugio_diluvio,
        "gallery_pos": [-6.5, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "farol_tormenta_bronce",
        "category": "cap6_diluvio",
        "builder": build_farol_tormenta_bronce,
        "gallery_pos": [0.5, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "monolito_circulo_agua",
        "category": "cap6_diluvio",
        "builder": build_monolito_circulo_agua,
        "gallery_pos": [6.5, -4.0, 0.0],
        "facing_axis": "+Z",
    },
]


def _normalize_only_ids(raw_only: Optional[Sequence[str]]) -> Optional[List[str]]:
    if not raw_only:
        return None
    ids: List[str] = []
    for token in raw_only:
        for piece in str(token).split(","):
            clean = piece.strip()
            if clean:
                ids.append(clean)
    return ids or None


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    raw = list(sys.argv if argv is None else argv)
    user_args = raw[raw.index("--") + 1 :] if "--" in raw else raw[1:]
    p = argparse.ArgumentParser(prog="cap6_diluvio.py")
    p.add_argument("--out-dir", required=True, help="Directorio destino para glb/ y cap6_diluvio_manifest.json")
    p.add_argument("--only", nargs="*", default=None, help="Lista opcional de IDs (CSV o separados por espacio)")
    p.add_argument("--skip-blend", action="store_true", help="Omitir escritura de cap6_diluvio.blend")
    return p.parse_args(user_args)


def build_library(
    out_dir: Path,
    only_ids: Optional[Sequence[str]] = None,
    skip_blend: bool = False,
) -> Dict[str, object]:
    out_dir = out_dir.resolve()
    glb_dir = out_dir / "glb"
    glb_dir.mkdir(parents=True, exist_ok=True)

    clear_scene()
    materials_map = {name: create_material(name, cfg) for name, cfg in MATERIAL_SPECS.items()}

    norm_only = _normalize_only_ids(only_ids)
    only_set = set(norm_only) if norm_only else None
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

    blend_rel: Optional[str] = None
    if not skip_blend:
        for obj, gpos in built_objects:
            obj.location = Vector((float(gpos[0]), float(gpos[1]), float(gpos[2])))
        bpy.context.view_layer.update()

        blend_path = out_dir / "cap6_diluvio.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        blend_rel = "cap6_diluvio.blend"

    blender_ver = ".".join(str(x) for x in getattr(bpy.app, "version", (0, 0, 0)))
    manifest: Dict[str, object] = {
        "schema_version": 1,
        "library": "cap6_diluvio",
        "chapter": "cap-06-diluvio-y-pergaminos",
        "project": "oficio-del-agua",
        "blender_version": blender_ver,
        "units": "meters",
        "blend_file": blend_rel,
        "asset_count": len(manifest_assets),
        "total_triangles": sum(int(a["triangles"]) for a in manifest_assets),
        "total_glb_bytes": sum(int(a["glb_bytes"]) for a in manifest_assets),
        "assets": manifest_assets,
    }
    (out_dir / "cap6_diluvio_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(
        f"[cap6_diluvio] Built {manifest['asset_count']} assets | "
        f"{manifest['total_triangles']} tris | "
        f"{int(manifest['total_glb_bytes']) / 1024:.1f} KiB GLB | Blender {blender_ver}"
    )
    for a in manifest_assets:
        sz = a["bbox_m"]["size"]  # type: ignore[index]
        print(
            f"  - {str(a['asset_id']):26s} [{str(a['category']):13s}] "
            f"verts={int(a['vertices']):4d} tris={int(a['triangles']):4d} "
            f"size=({sz[0]:.2f}x{sz[1]:.2f}x{sz[2]:.2f}m) bytes={a['glb_bytes']}"
        )
    return manifest


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    build_library(
        out_dir=Path(args.out_dir),
        only_ids=args.only,
        skip_blend=bool(args.skip_blend),
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
