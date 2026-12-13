#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Headless Blender builder for the 7 sculptural Cap. 2 assets (`cap-02-caravana-del-hielo`).

Obra y geometría procedural 100% originales para *Oficio del Agua* (Época II:
*La caravana del hielo y el imán*). Compatible con Blender 3.6 LTS y 4.2 LTS
en modo headless (`--background --factory-startup`).

Uso:
    blender --background --factory-startup --python cap2_caravana.py -- \\
        --out-dir <DIR> [--only id1,id2 ...] [--skip-blend]

Produce en <DIR>:
    - <DIR>/glb/<asset_id>.glb (7 GLB en origen con transformación identidad y AO en COLOR_0)
    - <DIR>/cap2_caravana_manifest.json
    - <DIR>/cap2_caravana.blend (salvo si se pasa --skip-blend)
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
# Biblioteca de materiales (nombres compatibles con empaquetar.cjs classifyMaterial)
# ---------------------------------------------------------------------------
# Categorías empaquetar.cjs:
#   2 -> estuco|piedra|ladrillo|barro|coral
#   3 -> madera|cedro|banca|canoa|mecedora|carpinteria
#   6 -> metal|bronce|oro|dorado|laton|brass|hierro
#   8 -> vidrio_farol|ambar_luz|farol_luz|emissive

MATERIAL_SPECS: Dict[str, Dict[str, object]] = {
    # Maderas cálidas y talladas (categoría 3)
    "madera_cedro_carpa": {"hex": "#7D4423", "roughness": 0.68, "metallic": 0.0, "specular": 0.34},
    "madera_cedro_oscura": {"hex": "#5C321A", "roughness": 0.64, "metallic": 0.0, "specular": 0.36},
    "madera_roble_carro": {"hex": "#8F562E", "roughness": 0.72, "metallic": 0.0, "specular": 0.32},
    "madera_tallada_arco": {"hex": "#6E3B1F", "roughness": 0.64, "metallic": 0.0, "specular": 0.36},
    "madera_banco_alquimista": {"hex": "#744022", "roughness": 0.68, "metallic": 0.0, "specular": 0.34},
    "madera_clara_marco": {"hex": "#A36E3E", "roughness": 0.64, "metallic": 0.0, "specular": 0.34},

    # Lonas, estucos, pergaminos, piedra tallada y barro (categoría 2)
    "estuco_lona_carmin": {
        "hex": "#B9342E", "roughness": 0.84, "metallic": 0.0, "specular": 0.22, "double_sided": True,
    },
    "estuco_lona_ocre": {
        "hex": "#E39F38", "roughness": 0.82, "metallic": 0.0, "specular": 0.24, "double_sided": True,
    },
    "estuco_lona_indigo": {
        "hex": "#294173", "roughness": 0.86, "metallic": 0.0, "specular": 0.20, "double_sided": True,
    },
    "estuco_lona_crema": {
        "hex": "#EFE0C2", "roughness": 0.82, "metallic": 0.0, "specular": 0.24, "double_sided": True,
    },
    "estuco_pergamino_mapa": {"hex": "#EBD6A8", "roughness": 0.82, "metallic": 0.0, "specular": 0.22},
    "estuco_cuero_folio": {"hex": "#7D3726", "roughness": 0.72, "metallic": 0.0, "specular": 0.30},
    "piedra_pedestal_clara": {"hex": "#DAC8A8", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "piedra_pedestal_azulada": {"hex": "#72869E", "roughness": 0.84, "metallic": 0.0, "specular": 0.26},
    "piedra_talla_sombra": {"hex": "#928473", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "barro_mortero": {"hex": "#B85535", "roughness": 0.78, "metallic": 0.0, "specular": 0.30},
    "barro_crisol": {"hex": "#CE744A", "roughness": 0.76, "metallic": 0.0, "specular": 0.30},

    # Metales: oro, bronce, latón, cobre (prefijo metal_) y hierro pavonado/forjado (categoría 6)
    "oro_armilar": {"hex": "#F7C03A", "roughness": 0.24, "metallic": 0.92, "specular": 0.70},
    "bronce_astrolabio": {"hex": "#C98E2D", "roughness": 0.32, "metallic": 0.86, "specular": 0.60},
    "bronce_lupa": {"hex": "#D69C36", "roughness": 0.30, "metallic": 0.86, "specular": 0.62},
    "laton_pesa": {"hex": "#E2B044", "roughness": 0.28, "metallic": 0.88, "specular": 0.64},
    "metal_cobre_alambique": {"hex": "#CB6A38", "roughness": 0.30, "metallic": 0.88, "specular": 0.66},
    "metal_cobre_bobina": {"hex": "#D87844", "roughness": 0.32, "metallic": 0.86, "specular": 0.64},
    "hierro_pavonado": {"hex": "#3E485A", "roughness": 0.44, "metallic": 0.82, "specular": 0.54},
    "hierro_iman_rojo": {"hex": "#B2362F", "roughness": 0.46, "metallic": 0.68, "specular": 0.50},
    "hierro_herraje": {"hex": "#343238", "roughness": 0.52, "metallic": 0.76, "specular": 0.48},

    # Vidrios emisivos, hielo cristalino y núcleos luminosos (categoría 8)
    "vidrio_farol_ambar": {
        "hex": "#FFD670", "roughness": 0.18, "metallic": 0.0, "specular": 0.76,
        "emission_hex": "#FFB838", "emission_strength": 1.85,
    },
    "vidrio_farol_turquesa": {
        "hex": "#6EF2E8", "roughness": 0.16, "metallic": 0.0, "specular": 0.80,
        "emission_hex": "#3DE6DC", "emission_strength": 1.65,
    },
    "vidrio_farol_hielo_emissive": {
        "hex": "#8DF4FA", "roughness": 0.12, "metallic": 0.0, "specular": 0.88, "coat": 0.9,
        "emission_hex": "#48DCE8", "emission_strength": 1.50,
    },
    "vidrio_farol_hielo_nucleo_emissive": {
        "hex": "#DBFCFF", "roughness": 0.08, "metallic": 0.0, "specular": 0.92, "coat": 1.0,
        "emission_hex": "#8CF6FF", "emission_strength": 2.20,
    },
    "vidrio_farol_lente_emissive": {
        "hex": "#FFF0BA", "roughness": 0.10, "metallic": 0.0, "specular": 0.90, "coat": 1.0,
        "emission_hex": "#FFD97A", "emission_strength": 1.35,
    },
    "vidrio_farol_astrolabio_emissive": {
        "hex": "#FFE798", "roughness": 0.12, "metallic": 0.0, "specular": 0.88,
        "emission_hex": "#FFC642", "emission_strength": 2.10,
    },
    "vidrio_farol_redoma_emissive": {
        "hex": "#76EACA", "roughness": 0.14, "metallic": 0.0, "specular": 0.82,
        "emission_hex": "#46D8B4", "emission_strength": 1.35,
    },
}


# ---------------------------------------------------------------------------
# Utilidades geométricas compartidas
# ---------------------------------------------------------------------------

def _add_hanging_lantern(
    sb: SculptBuilder,
    hang_top: Vector,
    rod_len: float,
    scale: float,
    glass_mat: str,
) -> None:
    """Agrega un farol hexagonal de feria colgando desde `hang_top` hacia -Z."""
    x0, y0, z_top = hang_top.x, hang_top.y, hang_top.z
    z_cap_top = z_top - rod_len

    # Cadena / varilla superior y argolla
    sb.add_tube(
        [Vector((x0, y0, z_top)), Vector((x0, y0, z_cap_top + 0.02 * scale))],
        [0.012 * scale, 0.011 * scale],
        radial_segments=5,
        default_mat="hierro_herraje",
    )

    # Capucha pagoda hexagonal + remate en bronce
    cap_prof = [
        (0.016 * scale, z_cap_top + 0.04 * scale),
        (0.055 * scale, z_cap_top - 0.02 * scale),
        (0.165 * scale, z_cap_top - 0.11 * scale),
        (0.225 * scale, z_cap_top - 0.17 * scale),
        (0.175 * scale, z_cap_top - 0.19 * scale),
    ]
    sb.add_lathe(
        cap_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: "oro_armilar" if i == 0 else "hierro_herraje",
        smooth=False,
    )

    # Núcleo de vidrio emisivo hexagonal (facetas limpias)
    z_glass_top = z_cap_top - 0.19 * scale
    z_glass_bot = z_cap_top - 0.50 * scale
    sb.add_lathe(
        [(0.105 * scale, z_glass_bot), (0.155 * scale, z_glass_top)],
        segments=6,
        center=Vector((x0, y0, 0.0)),
        default_mat=glass_mat,
        smooth=False,
    )

    # 6 nervaduras metálicas en las aristas del farol
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [
                Vector((x0 + ca * 0.118 * scale, y0 + sa * 0.118 * scale, z_glass_bot - 0.01 * scale)),
                Vector((x0 + ca * 0.174 * scale, y0 + sa * 0.174 * scale, z_glass_top + 0.01 * scale)),
            ],
            [0.011 * scale, 0.012 * scale],
            radial_segments=4,
            default_mat="hierro_herraje",
        )

    # Copa inferior y perilla de bronce
    bot_prof = [
        (0.014 * scale, z_glass_bot - 0.11 * scale),
        (0.045 * scale, z_glass_bot - 0.06 * scale),
        (0.132 * scale, z_glass_bot - 0.01 * scale),
        (0.110 * scale, z_glass_bot + 0.01 * scale),
    ]
    sb.add_lathe(
        bot_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: "oro_armilar" if i == 0 else "hierro_herraje",
        smooth=False,
    )


def _add_pennant_triangle(
    sb: SculptBuilder,
    p_left: Vector,
    p_right: Vector,
    drop: float,
    outward: Vector,
    mat_name: str,
) -> None:
    """Agrega un banderín triangular de tela con ambas caras (visible desde frente y dorso)."""
    mid_top = (p_left + p_right) * 0.5
    out_u = outward.normalized()
    tip = mid_top + Vector((0.0, 0.0, -drop)) + out_u * (drop * 0.16)
    v0 = sb.new_vert(p_left)
    v1 = sb.new_vert(p_right)
    v2 = sb.new_vert(tip)
    sb.add_face((v0, v1, v2), mat_name=mat_name, smooth=False, is_solid=False, up_hint=out_u)
    # Cara posterior separada 8 mm para visibilidad bajo culling de una cara
    off = out_u * (-0.008)
    b0 = sb.new_vert(p_left + off)
    b1 = sb.new_vert(p_right + off)
    b2 = sb.new_vert(tip + off)
    sb.add_face((b1, b0, b2), mat_name=mat_name, smooth=False, is_solid=False, up_hint=out_u * -1.0)


def _add_double_quad(
    sb: SculptBuilder,
    p0: Vector,
    p1: Vector,
    p2: Vector,
    p3: Vector,
    mat_outer: str,
    mat_inner: str,
    out_hint: Vector,
    thickness: float = 0.018,
    smooth: bool = True,
) -> None:
    """Agrega un paño de lona con cara exterior e interior separadas por `thickness`."""
    oh = out_hint.normalized()
    v0, v1, v2, v3 = sb.new_vert(p0), sb.new_vert(p1), sb.new_vert(p2), sb.new_vert(p3)
    sb.add_face((v0, v1, v2, v3), mat_name=mat_outer, smooth=smooth, is_solid=False, up_hint=oh)
    off = oh * (-thickness)
    i0, i1, i2, i3 = sb.new_vert(p0 + off), sb.new_vert(p1 + off), sb.new_vert(p2 + off), sb.new_vert(p3 + off)
    sb.add_face((i3, i2, i1, i0), mat_name=mat_inner, smooth=smooth, is_solid=False, up_hint=oh * -1.0)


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
    """Esculpe un prisma cristalino facetado con punta piramidal biselada."""
    d = direction.normalized()
    ref = Vector((1.0, 0.0, 0.0)) if abs(d.x) < 0.8 else Vector((0.0, 1.0, 0.0))
    u = d.cross(ref).normalized()
    v = d.cross(u).normalized()

    s = max(5, int(sides))
    r_mods = [0.84 + 0.30 * math.sin(seed * 1.9 + k * 2.13) for k in range(s)]
    z_shoulder = length * 0.72

    ring_bot = []
    ring_mid = []
    ring_sh = []
    for k in range(s):
        ang = (2.0 * math.pi * k) / s + seed * 0.37
        ca, sa = math.cos(ang), math.sin(ang)
        radial = u * ca + v * sa
        rb = radius * r_mods[k]
        rm = radius * 1.06 * r_mods[k]
        rs = radius * 0.78 * r_mods[k]
        sh_jitter = 1.0 + 0.09 * math.cos(seed * 3.1 + k * 1.7)
        ring_bot.append(sb.new_vert(base_center + radial * rb))
        ring_mid.append(sb.new_vert(base_center + d * (length * 0.34) + radial * rm))
        ring_sh.append(sb.new_vert(base_center + d * (z_shoulder * sh_jitter) + radial * rs))

    c_bot = sb.new_vert(base_center)
    tip_off = (u * math.sin(seed * 2.3) + v * math.cos(seed * 1.7)) * (radius * 0.16)
    c_tip = sb.new_vert(base_center + d * length + tip_off)

    for k in range(s):
        kn = (k + 1) % s
        sb.add_face((c_bot, ring_bot[kn], ring_bot[k]), mat_name=mat_name, smooth=False)
        sb.add_face((ring_bot[k], ring_bot[kn], ring_mid[kn], ring_mid[k]), mat_name=mat_name, smooth=False)
        sb.add_face((ring_mid[k], ring_mid[kn], ring_sh[kn], ring_sh[k]), mat_name=mat_name, smooth=False)
        sb.add_face((ring_sh[k], ring_sh[kn], c_tip), mat_name=mat_name, smooth=False)


# ---------------------------------------------------------------------------
# 1. carpa_caravana_feria (~6.8 x 4.8 x 4.6 m, frente abierto hacia -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_carpa_caravana_feria() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("carpa_caravana_feria")

    # Huella interior de postes: X en [-3.12, +3.12], Y en [-2.12, +2.12]
    # Aleros y estacas alcanzan X = +-3.38 (~6.76 m), Y = +-2.38 (~4.76 m), remates Z = 4.60 m
    pole_x = 3.12
    pole_y = 2.12
    eave_x = 3.38
    eave_y = 2.38
    eave_z = 2.48
    ridge_x = 1.64
    ridge_y = 0.18
    ridge_z = 3.96

    # Dos mástiles maestros interiores (amplia zona central libre de ~3.1 m para el cofre de hielo)
    for sx in (-1.0, 1.0):
        kx = sx * ridge_x
        sb.add_lathe(
            [
                (0.14, 0.0), (0.14, 0.14), (0.10, 0.22),
                (0.088, 0.24), (0.078, 2.35), (0.092, 2.44),
                (0.074, 2.52), (0.066, 3.96), (0.084, 4.02),
                (0.042, 4.12), (0.022, 4.44), (0.008, 4.58),
            ],
            segments=10,
            center=Vector((kx, ridge_y, 0.0)),
            mat_fn=lambda i, _th: "oro_armilar" if i >= 7 else ("bronce_astrolabio" if i in (0, 4, 5) else "madera_cedro_carpa"),
            smooth=True,
        )
        sb.add_ellipsoid(Vector((kx, ridge_y, 4.30)), (0.068, 0.068, 0.068), subdiv=1, default_mat="oro_armilar")
        # Banderín alto ondeando sobre cada mástil maestro (con espesor en doble cara)
        p_mat = "estuco_lona_carmin" if sx < 0 else "estuco_lona_ocre"
        for sign_face in (1.0, -1.0):
            sb.add_curved_blade(
                origin=Vector((kx, ridge_y + sign_face * 0.006, 4.42)),
                forward=Vector((sx * 0.88, 0.42, -0.06)),
                up=Vector((0.0, 0.0, sign_face)),
                length=0.68,
                max_width=0.26,
                arch_up=0.05 * sign_face,
                tip_drop=0.08 * sign_face,
                mat_name=p_mat,
                steps=4,
                width_profile=lambda t: max(0.05, 1.0 - 0.92 * t),
                cup_depth=0.06,
            )

    # Cumbrera superior de cedro entre los dos mástiles maestros
    sb.add_tube(
        [Vector((-ridge_x - 0.14, ridge_y, ridge_z - 0.04)), Vector((ridge_x + 0.14, ridge_y, ridge_z - 0.04))],
        [0.056, 0.056],
        radial_segments=8,
        default_mat="madera_cedro_carpa",
    )

    # 6 postes perimetrales de cedro con bases de hierro y remates de latón
    perim_poles = [
        (-pole_x, -pole_y), (pole_x, -pole_y),
        (-pole_x, 0.0), (pole_x, 0.0),
        (-pole_x, pole_y), (pole_x, pole_y),
    ]
    for px, py in perim_poles:
        sb.add_lathe(
            [
                (0.092, 0.0), (0.088, 0.16), (0.064, 0.20),
                (0.056, 2.46), (0.072, 2.52), (0.032, 2.68), (0.012, 2.78),
            ],
            segments=8,
            center=Vector((px, py, 0.0)),
            mat_fn=lambda i, _th: "hierro_herraje" if i == 0 else ("laton_pesa" if i >= 4 else "madera_cedro_carpa"),
            smooth=True,
        )

    # Vigas de alero laterales y trasera (frente en Y = -pole_y queda totalmente libre para el acceso)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * pole_x, 0.0, eave_z - 0.06), (0.09, pole_y * 2.0 + 0.16, 0.10), "madera_cedro_oscura", bevel=0.012)
    sb.add_box((0.0, pole_y, eave_z - 0.06), (pole_x * 2.0 + 0.16, 0.09, 0.10), "madera_cedro_oscura", bevel=0.012)
    # Viga de dintel frontal con arco rebajado para enmarcar la entrada abierta
    lintel_pts = [
        Vector((-pole_x, -pole_y, eave_z - 0.08)),
        Vector((-1.55, -pole_y, eave_z + 0.12)),
        Vector((0.0, -pole_y, eave_z + 0.22)),
        Vector((1.55, -pole_y, eave_z + 0.12)),
        Vector((pole_x, -pole_y, eave_z - 0.08)),
    ]
    sb.add_tube(lintel_pts, [0.052, 0.052, 0.056, 0.052, 0.052], radial_segments=6, default_mat="madera_cedro_carpa")

    # Techo de pabellón de feria rayado (ocre, carmín e índigo) con caída catenaria
    # Recorremos 24 estaciones alrededor del perímetro rectangular suavizado
    stripe_mats = ("estuco_lona_carmin", "estuco_lona_ocre", "estuco_lona_indigo")
    perim_pts: List[Tuple[float, float]] = []
    # 7 tramos en frente (-Y), 5 en derecha (+X), 7 en fondo (+Y), 5 en izquierda (-X) = 24 paños
    n_front, n_side = 7, 5
    for i in range(n_front):
        t = i / n_front
        perim_pts.append((-eave_x + 2.0 * eave_x * t, -eave_y))
    for i in range(n_side):
        t = i / n_side
        perim_pts.append((eave_x, -eave_y + 2.0 * eave_y * t))
    for i in range(n_front):
        t = i / n_front
        perim_pts.append((eave_x - 2.0 * eave_x * t, eave_y))
    for i in range(n_side):
        t = i / n_side
        perim_pts.append((-eave_x, eave_y - 2.0 * eave_y * t))

    n_p = len(perim_pts)
    roof_steps = 5
    roof_pts_grid: List[List[Vector]] = []
    valance_pts: List[Vector] = []

    for idx, (ex, ey) in enumerate(perim_pts):
        # Punto correspondiente en la cumbrera central (proyección hacia [-ridge_x, +ridge_x])
        rx = clamp(ex * 0.52, -ridge_x, ridge_x)
        top_p = Vector((rx, ridge_y, ridge_z))
        eave_p = Vector((ex, ey, eave_z))
        # Arco frontal ligeramente elevado en el centro de la entrada
        if ey < -eave_y + 0.05 and abs(ex) < 2.2:
            eave_p.z += 0.16 * math.cos((ex / 2.2) * math.pi * 0.5)

        col_pts: List[Vector] = []
        for s_i in range(roof_steps):
            u = s_i / (roof_steps - 1)
            # Curva cóncava elegante de lona tensada (catenaria)
            p = top_p.lerp(eave_p, u)
            p.z -= 0.24 * math.sin(u * math.pi)
            col_pts.append(p)
        roof_pts_grid.append(col_pts)

        # Faldón festoneado colgante (borde ondulado bajo el alero)
        scallop_drop = 0.24 if (idx % 2 == 0) else 0.36
        valance_pts.append(Vector((eave_p.x, eave_p.y, eave_p.z - scallop_drop)))

    # Malla exterior + forro interior (visible tanto desde fuera como dentro de la carpa)
    roof_out = [[sb.new_vert(p) for p in col] for col in roof_pts_grid]
    roof_in = [[sb.new_vert(p + Vector((0.0, 0.0, -0.028))) for p in col] for col in roof_pts_grid]
    val_out = [sb.new_vert(p) for p in valance_pts]
    val_in = [
        sb.new_vert(p + Vector((-p.x * 0.008, -p.y * 0.008, 0.0)))
        for p in valance_pts
    ]

    for idx in range(n_p):
        inext = (idx + 1) % n_p
        mat_s = stripe_mats[idx % len(stripe_mats)]
        ex0, ey0 = perim_pts[idx]
        ex1, ey1 = perim_pts[inext]
        out_hint = Vector(((ex0 + ex1) * 0.5, (ey0 + ey1) * 0.5, 2.2)).normalized()

        for s_i in range(roof_steps - 1):
            sb.add_face(
                (roof_out[idx][s_i], roof_out[inext][s_i], roof_out[inext][s_i + 1], roof_out[idx][s_i + 1]),
                mat_name=mat_s,
                smooth=True,
                is_solid=False,
                up_hint=out_hint,
            )
            sb.add_face(
                (roof_in[idx][s_i + 1], roof_in[inext][s_i + 1], roof_in[inext][s_i], roof_in[idx][s_i]),
                mat_name="estuco_lona_crema" if (idx % 2 == 0) else "estuco_lona_indigo",
                smooth=True,
                is_solid=False,
                up_hint=out_hint * -1.0,
            )

        # Faldón festoneado (exterior + cara interior)
        v_mat = "estuco_lona_crema" if (idx % 3 == 1) else mat_s
        out_val = Vector(((ex0 + ex1) * 0.5, (ey0 + ey1) * 0.5, 0.15)).normalized()
        sb.add_face(
            (roof_out[idx][-1], roof_out[inext][-1], val_out[inext], val_out[idx]),
            mat_name=v_mat,
            smooth=False,
            is_solid=False,
            up_hint=out_val,
        )
        sb.add_face(
            (val_in[idx], val_in[inext], roof_in[inext][-1], roof_in[idx][-1]),
            mat_name=v_mat,
            smooth=False,
            is_solid=False,
            up_hint=out_val * -1.0,
        )

    # Paredes de lona trasera y laterales con cara interior y exterior (frente Y = -pole_y abierto)
    n_back_panels = 6
    wall_z_levels = (0.04, 0.88, 1.72, eave_z - 0.04)
    back_pts: List[List[Vector]] = []
    for i in range(n_back_panels + 1):
        t = i / n_back_panels
        wx = -pole_x + 2.0 * pole_x * t
        col = []
        for zi, wz in enumerate(wall_z_levels):
            billow = 0.06 * math.sin(t * math.pi * 3.0) * math.sin((zi / 3.0) * math.pi)
            col.append(Vector((wx, pole_y + billow, wz)))
        back_pts.append(col)
    back_out = [[sb.new_vert(p) for p in col] for col in back_pts]
    back_in = [[sb.new_vert(p + Vector((0.0, -0.025, 0.0))) for p in col] for col in back_pts]
    for i in range(n_back_panels):
        mat_w = stripe_mats[i % len(stripe_mats)]
        for zi in range(len(wall_z_levels) - 1):
            sb.add_face(
                (back_out[i][zi], back_out[i + 1][zi], back_out[i + 1][zi + 1], back_out[i][zi + 1]),
                mat_name=mat_w,
                smooth=True,
                is_solid=False,
                up_hint=Vector((0.0, 1.0, 0.0)),
            )
            sb.add_face(
                (back_in[i][zi + 1], back_in[i + 1][zi + 1], back_in[i + 1][zi], back_in[i][zi]),
                mat_name=mat_w,
                smooth=True,
                is_solid=False,
                up_hint=Vector((0.0, -1.0, 0.0)),
            )

    # Paredes laterales izquierda y derecha (X = +-pole_x, cara interior y exterior)
    n_side_panels = 4
    for sx in (-1.0, 1.0):
        s_pts: List[List[Vector]] = []
        for i in range(n_side_panels + 1):
            t = i / n_side_panels
            wy = -pole_y + 2.0 * pole_y * t
            col = []
            for zi, wz in enumerate(wall_z_levels):
                billow = sx * 0.05 * math.sin(t * math.pi * 2.0) * math.sin((zi / 3.0) * math.pi)
                col.append(Vector((sx * pole_x + billow, wy, wz)))
            s_pts.append(col)
        s_out = [[sb.new_vert(p) for p in col] for col in s_pts]
        s_in = [[sb.new_vert(p + Vector((-sx * 0.025, 0.0, 0.0))) for p in col] for col in s_pts]
        for i in range(n_side_panels):
            mat_w = stripe_mats[(i + (1 if sx > 0 else 0)) % len(stripe_mats)]
            for zi in range(len(wall_z_levels) - 1):
                sb.add_face(
                    (s_out[i][zi], s_out[i + 1][zi], s_out[i + 1][zi + 1], s_out[i][zi + 1]),
                    mat_name=mat_w,
                    smooth=True,
                    is_solid=False,
                    up_hint=Vector((sx, 0.0, 0.0)),
                )
                sb.add_face(
                    (s_in[i][zi + 1], s_in[i + 1][zi + 1], s_in[i + 1][zi], s_in[i][zi]),
                    mat_name=mat_w,
                    smooth=True,
                    is_solid=False,
                    up_hint=Vector((-sx, 0.0, 0.0)),
                )

    # Cortinas frontales recogidas a ambos lados de la entrada (doble cara, paso libre ~4.1 m)
    for sx in (-1.0, 1.0):
        curtain_pts = []
        for zi in range(5):
            u = zi / 4.0
            wz = 0.06 + u * (eave_z - 0.14)
            pinch = 1.0 - 0.58 * math.exp(-((u - 0.48) / 0.24) ** 2)
            x_out = sx * (pole_x - 0.04)
            x_in = sx * (pole_x - 1.02 * pinch)
            y_bow = -pole_y - 0.08 * math.sin(u * math.pi)
            curtain_pts.append((
                Vector((x_out, -pole_y, wz)),
                Vector(((x_out + x_in) * 0.5, y_bow, wz)),
                Vector((x_in, -pole_y - 0.03, wz)),
            ))
        c_mat = "estuco_lona_carmin" if sx < 0 else "estuco_lona_indigo"
        for zi in range(4):
            r0, r1 = curtain_pts[zi], curtain_pts[zi + 1]
            _add_double_quad(sb, r0[0], r0[1], r1[1], r1[0], c_mat, c_mat, Vector((0.0, -1.0, 0.0)), thickness=0.02)
            _add_double_quad(sb, r0[1], r0[2], r1[2], r1[1], "estuco_lona_ocre", "estuco_lona_ocre", Vector((0.0, -1.0, 0.0)), thickness=0.02)
        # Cordón dorado abrazando la cortina
        sb.add_torus(
            center=Vector((sx * (pole_x - 0.24), -pole_y - 0.03, 1.18)),
            major_r=0.22,
            minor_rx=0.024,
            axis="Z",
            major_segs=12,
            minor_segs=5,
            mat_name="oro_armilar",
        )

    # Guirnalda frontal de 7 banderines triangulares bajo el dintel de acceso
    for b_i in range(7):
        t0 = (b_i + 0.15) / 7.0
        t1 = (b_i + 0.85) / 7.0
        x0 = -2.45 + 4.90 * t0
        x1 = -2.45 + 4.90 * t1
        zm = 0.5 * (x0 + x1)
        z_arch = eave_z + 0.18 * math.cos((zm / 2.6) * math.pi * 0.5) - 0.10
        _add_pennant_triangle(
            sb,
            Vector((x0, -pole_y - 0.06, z_arch)),
            Vector((x1, -pole_y - 0.06, z_arch)),
            drop=0.34,
            outward=Vector((0.0, -1.0, 0.0)),
            mat_name=stripe_mats[b_i % len(stripe_mats)],
        )

    # 4 vientos (cuerdas) y estacas de cedro en las esquinas
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            top_pt = Vector((sx * pole_x, sy * pole_y, eave_z - 0.06))
            stake_pt = Vector((sx * eave_x, sy * eave_y, 0.08))
            sb.add_tube([top_pt, stake_pt], [0.011, 0.010], radial_segments=4, default_mat="estuco_lona_crema")
            sb.add_tube(
                [Vector((sx * eave_x, sy * eave_y, 0.0)), Vector((sx * (eave_x + 0.03), sy * (eave_y + 0.03), 0.28))],
                [0.026, 0.018],
                radial_segments=5,
                default_mat="madera_cedro_oscura",
            )

    # Farol central colgante en el interior del pabellón (brillo ámbar cálido)
    _add_hanging_lantern(sb, Vector((0.0, ridge_y, ridge_z - 0.06)), rod_len=0.72, scale=1.25, glass_mat="vidrio_farol_ambar")

    return sb, True


# ---------------------------------------------------------------------------
# 2. cofre_hielo_cristal (~2.2 x 1.5 x 1.7 m, frente abierto hacia -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_cofre_hielo_cristal() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("cofre_hielo_cristal")

    # Caballete robusto de cedro oscuro (Z = 0.0 .. 0.44 m, ancho 2.16 m, fondo 1.44 m)
    for sx in (-1.0, 1.0):
        # Patín inferior longitudinal
        sb.add_box((sx * 0.88, 0.0, 0.06), (0.16, 1.38, 0.12), "madera_cedro_oscura", bevel=0.016)
        # Patas en tijera / caballete en X-Y
        for sy in (-1.0, 1.0):
            sb.add_tube(
                [Vector((sx * 0.88, sy * 0.54, 0.10)), Vector((sx * 0.80, -sy * 0.36, 0.44))],
                [0.052, 0.048],
                radial_segments=6,
                default_mat="madera_cedro_oscura",
            )
            # Escuadra de hierro en apoyo del patín
            sb.add_box((sx * 0.88, sy * 0.56, 0.13), (0.18, 0.10, 0.05), "hierro_herraje", bevel=0.006)

    # Travesaño central de amarre con cuñas
    sb.add_box((0.0, 0.0, 0.24), (2.12, 0.12, 0.10), "madera_cedro_carpa", bevel=0.014)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 1.04, 0.0, 0.24), (0.05, 0.06, 0.18), "madera_clara_marco", rot=(0.0, sx * 0.18, 0.0))

    # Cuerpo del arcón abierto de cedro (hueco interior para acunar el bloque de hielo)
    # Dimensiones exteriores: X = 2.04 m, Y = 1.08 m, Z = 0.44 .. 0.98 m
    chest_w, chest_d = 2.04, 1.08
    z_base, z_top = 0.44, 0.98
    wall_t = 0.09
    z_mid = 0.5 * (z_base + z_top)
    wall_h = z_top - z_base

    # Fondo del arcón + moldura inferior
    sb.add_box((0.0, 0.0, z_base + 0.045), (chest_w + 0.06, chest_d + 0.06, 0.09), "madera_cedro_oscura", bevel=0.016)
    # 4 paredes perimetrales (interior vacío real)
    sb.add_box((0.0, -chest_d * 0.5 + wall_t * 0.5, z_mid), (chest_w, wall_t, wall_h), "madera_cedro_carpa", bevel=0.012)
    sb.add_box((0.0, chest_d * 0.5 - wall_t * 0.5, z_mid), (chest_w, wall_t, wall_h), "madera_cedro_carpa", bevel=0.012)
    sb.add_box((-chest_w * 0.5 + wall_t * 0.5, 0.0, z_mid), (wall_t, chest_d - 2.0 * wall_t, wall_h), "madera_cedro_carpa", bevel=0.012)
    sb.add_box((chest_w * 0.5 - wall_t * 0.5, 0.0, z_mid), (wall_t, chest_d - 2.0 * wall_t, wall_h), "madera_cedro_carpa", bevel=0.012)

    # Moldura superior del borde del arcón
    for sy in (-1.0, 1.0):
        sb.add_box((0.0, sy * (chest_d * 0.5 - 0.03), z_top + 0.025), (chest_w + 0.06, 0.11, 0.05), "madera_cedro_oscura", bevel=0.008)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (chest_w * 0.5 - 0.03), 0.0, z_top + 0.025), (0.11, chest_d + 0.04, 0.05), "madera_cedro_oscura", bevel=0.008)

    # Flejes verticales de hierro forjado, esquineros, argollas laterales y bocallave frontal
    for bx in (-0.82, -0.34, 0.34, 0.82):
        for sy in (-1.0, 1.0):
            sb.add_box((bx, sy * (chest_d * 0.5 + 0.012), z_mid), (0.075, 0.024, wall_h + 0.02), "hierro_herraje", bevel=0.004)
            # Remaches de latón
            for rz in (0.56, 0.72, 0.88):
                sb.add_ellipsoid(Vector((bx, sy * (chest_d * 0.5 + 0.026), rz)), (0.016, 0.010, 0.016), subdiv=0, default_mat="laton_pesa")

    # Esquineros de hierro y argollas laterales de transporte
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_box((sx * (chest_w * 0.5 + 0.008), sy * (chest_d * 0.5 + 0.008), z_mid), (0.08, 0.08, wall_h + 0.04), "hierro_herraje", bevel=0.008)
        # Argolla lateral colgante
        sb.add_ellipsoid(Vector((sx * (chest_w * 0.5 + 0.02), 0.0, 0.76)), (0.028, 0.055, 0.055), subdiv=0, default_mat="bronce_astrolabio")
        sb.add_torus(
            center=Vector((sx * (chest_w * 0.5 + 0.06), 0.0, 0.69)),
            major_r=0.085,
            minor_rx=0.016,
            axis="X",
            major_segs=14,
            minor_segs=6,
            mat_name="hierro_herraje",
        )

    # Placa de cerradura de bronce al frente (-Y)
    sb.add_box((0.0, -chest_d * 0.5 - 0.018, 0.84), (0.24, 0.028, 0.22), "bronce_astrolabio", bevel=0.006)
    sb.add_box((0.0, -chest_d * 0.5 - 0.032, 0.88), (0.06, 0.022, 0.09), "oro_armilar", bevel=0.004)

    # Tapa abovedada abierta hacia atrás (+Y, abriendo ~102° para enmarcar el hielo)
    hinge_y = chest_d * 0.5 - 0.02
    hinge_z = z_top + 0.04
    lid_tilt = math.radians(-14.0)  # ligeramente inclinada hacia atrás (+Y)
    lid_len = 0.76
    lid_segs = 5
    for k in range(lid_segs):
        u0 = k / lid_segs
        u1 = (k + 1) / lid_segs
        um = 0.5 * (u0 + u1)
        # Perfil abovedado en arco suave
        bulge = 0.14 * math.sin(um * math.pi)
        ly = hinge_y + bulge * math.cos(lid_tilt) + (um * lid_len) * math.sin(-lid_tilt) + 0.04
        lz = hinge_z + (um * lid_len) * math.cos(lid_tilt)
        pitch = lid_tilt + 0.34 * math.cos(um * math.pi)
        sb.add_box(
            (0.0, ly, lz),
            (chest_w + 0.02, 0.08, lid_len / lid_segs + 0.02),
            "madera_cedro_oscura" if k % 2 == 0 else "madera_cedro_carpa",
            rot=(pitch, 0.0, 0.0),
            bevel=0.01,
        )
    # Costados de la tapa abierta + 3 bandas curvas de hierro + bisagras
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (chest_w * 0.5 - 0.02), hinge_y + 0.14, hinge_z + 0.36), (0.08, 0.26, 0.72), "madera_cedro_oscura", rot=(lid_tilt, 0.0, 0.0), bevel=0.01)
    for bx in (-0.82, 0.0, 0.82):
        # Bisagra en el lomo trasero
        sb.add_tube(
            [Vector((bx - 0.06, hinge_y + 0.04, hinge_z)), Vector((bx + 0.06, hinge_y + 0.04, hinge_z))],
            [0.026, 0.026],
            radial_segments=6,
            default_mat="hierro_herraje",
        )
        strap_pts = []
        for s_i in range(6):
            u = s_i / 5.0
            bulge = 0.175 * math.sin(u * math.pi)
            ly = hinge_y + bulge + (u * lid_len) * math.sin(-lid_tilt) + 0.05
            lz = hinge_z + (u * lid_len) * math.cos(lid_tilt)
            strap_pts.append(Vector((bx, ly, lz)))
        sb.add_tube(strap_pts, [0.024] * 6, radial_segments=4, default_mat="hierro_herraje", scale_xy=(1.5, 0.45))

    # Lecho de viruta/aserrín aislante en el fondo del arcón
    sb.add_box((0.0, 0.0, 0.56), (chest_w - 0.20, chest_d - 0.20, 0.12), "estuco_pergamino_mapa", bevel=0.02)

    # Gran monolito facetado de hielo turquesa-cristal emisivo emergiendo del arcón (Z = 0.56 .. 1.66 m)
    # Aguja central monumental
    _add_crystal_prism(
        sb,
        base_center=Vector((0.0, -0.02, 0.56)),
        direction=Vector((0.06, -0.08, 1.0)),
        length=1.12,
        radius=0.38,
        sides=7,
        mat_name="vidrio_farol_hielo_emissive",
        seed=1,
    )
    # Núcleo interior resplandeciente de escarcha pura
    _add_crystal_prism(
        sb,
        base_center=Vector((-0.05, -0.06, 0.62)),
        direction=Vector((-0.14, -0.12, 1.0)),
        length=0.92,
        radius=0.25,
        sides=6,
        mat_name="vidrio_farol_hielo_nucleo_emissive",
        seed=2,
    )
    # 6 cristales secundarios facetados rodeando el monolito central
    shards = [
        (Vector((-0.44, -0.04, 0.56)), Vector((-0.34, -0.12, 0.92)), 0.78, 0.24, 6, "vidrio_farol_hielo_emissive", 3),
        (Vector((0.46, 0.02, 0.56)), Vector((0.36, -0.08, 0.92)), 0.84, 0.26, 6, "vidrio_farol_hielo_emissive", 4),
        (Vector((-0.26, 0.16, 0.58)), Vector((-0.22, 0.18, 0.95)), 0.72, 0.21, 5, "vidrio_farol_hielo_nucleo_emissive", 5),
        (Vector((0.28, -0.18, 0.56)), Vector((0.25, -0.32, 0.90)), 0.66, 0.20, 6, "vidrio_farol_hielo_nucleo_emissive", 6),
        (Vector((-0.66, -0.12, 0.56)), Vector((-0.52, -0.20, 0.82)), 0.52, 0.16, 5, "vidrio_farol_hielo_emissive", 7),
        (Vector((0.68, -0.10, 0.56)), Vector((0.50, -0.22, 0.84)), 0.56, 0.17, 5, "vidrio_farol_hielo_emissive", 8),
    ]
    for b_c, b_d, b_l, b_r, b_s, b_m, b_seed in shards:
        _add_crystal_prism(sb, b_c, b_d, b_l, b_r, b_s, b_m, seed=b_seed)

    # Fragmentos sueltos de hielo cristalino sobre el borde frontal
    for fx, fy, fz, fr in (
        (-0.56, -0.28, 0.68, 0.12),
        (0.08, -0.32, 0.70, 0.14),
        (0.54, -0.26, 0.68, 0.11),
    ):
        sb.add_ellipsoid(
            Vector((fx, fy, fz)),
            (fr * 1.2, fr * 0.9, fr * 0.85),
            rot_euler=(0.3, -0.2, fx * 2.0),
            subdiv=0,
            default_mat="vidrio_farol_hielo_nucleo_emissive",
            smooth=False,
        )

    return sb, True


# ---------------------------------------------------------------------------
# 3. imanes_lingotes_carro (~3.2 x 1.9 x 1.8 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def _add_wagon_wheel(sb: SculptBuilder, center: Vector, radius: float) -> None:
    """Construye una rueda de carreta de madera con 10 radios y llanta de hierro."""
    # Eje/cubo torneado de madera oscura + tapacubo de latón
    sb.add_tube(
        [center + Vector((0.0, -0.11, 0.0)), center + Vector((0.0, 0.11, 0.0))],
        [0.095, 0.095],
        radial_segments=10,
        default_mat="madera_cedro_oscura",
    )
    side_sign = 1.0 if center.y >= 0.0 else -1.0
    sb.add_ellipsoid(
        center + Vector((0.0, side_sign * 0.125, 0.0)),
        (0.055, 0.038, 0.055),
        subdiv=0,
        default_mat="laton_pesa",
    )
    # Pina de madera (aro interior) y llanta metálica (aro exterior)
    sb.add_torus(
        center=center,
        major_r=radius - 0.045,
        minor_rx=0.040,
        minor_ry=0.046,
        axis="Y",
        major_segs=20,
        minor_segs=6,
        mat_name="madera_roble_carro",
    )
    sb.add_torus(
        center=center,
        major_r=radius - 0.012,
        minor_rx=0.016,
        minor_ry=0.048,
        axis="Y",
        major_segs=20,
        minor_segs=5,
        mat_name="hierro_herraje",
    )
    # 10 radios torneados
    n_spokes = 10
    for k in range(n_spokes):
        ang = (2.0 * math.pi * k) / n_spokes
        p_in = center + Vector((math.cos(ang) * 0.075, 0.0, math.sin(ang) * 0.075))
        p_out = center + Vector((math.cos(ang) * (radius - 0.06), 0.0, math.sin(ang) * (radius - 0.06)))
        sb.add_tube([p_in, p_out], [0.022, 0.017], radial_segments=5, default_mat="madera_roble_carro")


def _add_horseshoe_magnet(
    sb: SculptBuilder,
    center: Vector,
    yaw_rad: float,
    tilt_rad: float,
    span: float,
    height: float,
    thick: float,
) -> None:
    """Esculpe un gran imán de herradura en hierro pavonado con polos rojos y armadura de latón."""
    rot_m = Euler((tilt_rad, 0.0, yaw_rad), "XYZ").to_matrix()
    half_s = span * 0.5
    arch_r = half_s
    leg_h = max(0.14, height - arch_r)

    # Curva continua en U invertida (arco arriba, polos abajo o viceversa: arco arriba luce escultórico!)
    raw_pts: List[Vector] = []
    # Pata izquierda subiendo
    for k in range(5):
        u = k / 4.0
        raw_pts.append(Vector((-half_s, 0.0, u * leg_h)))
    # Semicírculo superior (10 pasos)
    for k in range(1, 10):
        ang = math.pi - (math.pi * k) / 10.0
        raw_pts.append(Vector((math.cos(ang) * arch_r, 0.0, leg_h + math.sin(ang) * arch_r)))
    # Pata derecha bajando
    for k in range(5):
        u = k / 4.0
        raw_pts.append(Vector((half_s, 0.0, (1.0 - u) * leg_h)))

    w_pts = [center + (rot_m @ p) for p in raw_pts]
    n_pts = len(w_pts)
    radii = [thick] * n_pts

    def mag_mat(seg_idx: int, _th: float) -> str:
        if seg_idx <= 2 or seg_idx >= n_pts - 4:
            return "hierro_iman_rojo"
        if seg_idx in (3, n_pts - 5):
            return "laton_pesa"
        return "hierro_pavonado"

    sb.add_tube(
        w_pts,
        radii,
        radial_segments=8,
        mat_fn=mag_mat,
        smooth=True,
        scale_xy=(0.75, 1.15),
    )

    # Barra transversal de latón (armadura / yugo de sujeción)
    bar_l = center + (rot_m @ Vector((-half_s - 0.05, 0.0, leg_h * 0.55)))
    bar_r = center + (rot_m @ Vector((half_s + 0.05, 0.0, leg_h * 0.55)))
    sb.add_tube([bar_l, bar_r], [0.022, 0.022], radial_segments=6, default_mat="laton_pesa")


def build_imanes_lingotes_carro() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("imanes_lingotes_carro")

    # 4 ruedas radiales (radio 0.44 m -> ejes a Z = 0.44 m, huella Y = +-0.80 m -> ~1.90 m total)
    wheel_r = 0.44
    axle_z = wheel_r
    for wx in (-0.68, 0.72):
        for sy in (-1.0, 1.0):
            _add_wagon_wheel(sb, Vector((wx, sy * 0.80, axle_z)), wheel_r)
        # Eje transversal y traviesa de apoyo
        sb.add_box((wx, 0.0, axle_z), (0.11, 1.68, 0.11), "madera_cedro_oscura", bevel=0.012)
        sb.add_box((wx, 0.0, axle_z + 0.11), (0.14, 1.44, 0.12), "madera_roble_carro", bevel=0.014)

    # Largueros del chasis y varas de tiro hacia -X (longitud total X ~ 3.20 m)
    for sy in (-1.0, 1.0):
        sb.add_box((-0.18, sy * 0.58, 0.62), (2.78, 0.09, 0.10), "madera_cedro_oscura", bevel=0.012)
        # Varas curvas extendiéndose hasta X = -1.88 m (longitud total ~3.18 m)
        shaft_pts = [
            Vector((-0.95, sy * 0.56, 0.64)),
            Vector((-1.42, sy * 0.46, 0.71)),
            Vector((-1.88, sy * 0.36, 0.78)),
        ]
        sb.add_tube(shaft_pts, [0.040, 0.035, 0.030], radial_segments=6, default_mat="madera_roble_carro")
    # Travesaño empuñadura de tiro en -X
    sb.add_tube(
        [Vector((-1.84, -0.44, 0.78)), Vector((-1.84, 0.44, 0.78))],
        [0.028, 0.028],
        radial_segments=6,
        default_mat="madera_clara_marco",
    )

    # Plataforma entablada de la carreta (X en [-0.95, +1.28], Y en [-0.74, +0.74], Z = 0.68 .. 0.75 m)
    deck_x0, deck_x1 = -0.92, 1.28
    deck_cx = 0.5 * (deck_x0 + deck_x1)
    deck_len = deck_x1 - deck_x0
    deck_z = 0.72
    n_planks = 6
    for i in range(n_planks):
        py = -0.62 + (1.24 * i) / (n_planks - 1)
        sb.add_box(
            (deck_cx, py, deck_z),
            (deck_len, 0.21, 0.065),
            "madera_roble_carro" if i % 2 == 0 else "madera_cedro_carpa",
            bevel=0.008,
        )

    # Barandillas laterales y testera trasera con postes esquineros y herrajes
    for sy in (-1.0, 1.0):
        for px in (-0.86, 0.18, 1.22):
            sb.add_box((px, sy * 0.70, 0.94), (0.075, 0.075, 0.42), "madera_cedro_oscura", bevel=0.008)
        for rz in (0.90, 1.08):
            sb.add_box((deck_cx, sy * 0.70, rz), (deck_len, 0.045, 0.08), "madera_roble_carro", bevel=0.006)
    # Testera trasera (+X)
    for rz in (0.88, 1.06):
        sb.add_box((1.24, 0.0, rz), (0.055, 1.42, 0.10), "madera_roble_carro", bevel=0.006)

    # Pórtico de exhibición y pesaje sobre la mitad trasera (alcanza Z = 1.78 m)
    gantry_x = 0.34
    for sy in (-1.0, 1.0):
        sb.add_box((gantry_x, sy * 0.68, 1.24), (0.085, 0.085, 1.04), "madera_cedro_oscura", bevel=0.01)
    # Travesaño superior arqueado con adorno de latón y gancho colgante
    arch_pts = [
        Vector((gantry_x, -0.74, 1.70)),
        Vector((gantry_x, -0.36, 1.77)),
        Vector((gantry_x, 0.0, 1.80)),
        Vector((gantry_x, 0.36, 1.77)),
        Vector((gantry_x, 0.74, 1.70)),
    ]
    sb.add_tube(arch_pts, [0.044, 0.046, 0.050, 0.046, 0.044], radial_segments=6, default_mat="madera_cedro_carpa")
    sb.add_tube(
        [Vector((gantry_x, 0.0, 1.76)), Vector((gantry_x, 0.0, 1.48))],
        [0.014, 0.012],
        radial_segments=5,
        default_mat="hierro_herraje",
    )
    # Balanza colgante de latón bajo el pórtico
    sb.add_tube(
        [Vector((gantry_x, -0.26, 1.48)), Vector((gantry_x, 0.26, 1.48))],
        [0.014, 0.014],
        radial_segments=5,
        default_mat="laton_pesa",
    )
    for sy in (-0.24, 0.24):
        sb.add_tube(
            [Vector((gantry_x, sy, 1.48)), Vector((gantry_x, sy, 1.30))],
            [0.007, 0.007],
            radial_segments=4,
            default_mat="hierro_herraje",
        )
        sb.add_lathe(
            [(0.015, 1.26), (0.11, 1.30), (0.12, 1.32)],
            segments=10,
            center=Vector((gantry_x, sy, 0.0)),
            default_mat="laton_pesa",
        )

    # Dos grandes imanes de herradura en hierro pavonado sobre cunas de madera
    # Imán 1 (delantero izquierdo, levemente girado hacia el espectador)
    sb.add_box((-0.34, -0.24, 0.80), (0.66, 0.26, 0.10), "madera_cedro_oscura", rot=(0.0, 0.0, 0.26), bevel=0.01)
    _add_horseshoe_magnet(
        sb,
        center=Vector((-0.34, -0.24, 0.84)),
        yaw_rad=0.26,
        tilt_rad=-0.10,
        span=0.46,
        height=0.66,
        thick=0.056,
    )
    # Imán 2 (trasero derecho, girado en contrapunto)
    sb.add_box((0.84, 0.16, 0.80), (0.64, 0.26, 0.10), "madera_cedro_oscura", rot=(0.0, 0.0, -0.34), bevel=0.01)
    _add_horseshoe_magnet(
        sb,
        center=Vector((0.84, 0.16, 0.84)),
        yaw_rad=-0.34,
        tilt_rad=0.08,
        span=0.44,
        height=0.62,
        thick=0.054,
    )

    # 3 bobinas de alambre de cobre sobre carretes de madera
    coils = [
        (Vector((-0.56, 0.36, 0.76)), 0.14, 0.26),
        (Vector((-0.20, 0.42, 0.76)), 0.12, 0.22),
        (Vector((0.20, -0.44, 0.76)), 0.13, 0.24),
    ]
    for c_pos, c_rad, c_h in coils:
        # Carrete superior e inferior de madera + cuerpo bobinado de cobre con estrías
        sb.add_lathe(
            [
                (c_rad * 1.15, 0.0), (c_rad * 1.15, 0.03),
                (c_rad * 0.96, 0.035), (c_rad * 1.02, c_h * 0.28),
                (c_rad * 0.96, c_h * 0.50), (c_rad * 1.02, c_h * 0.74),
                (c_rad * 0.96, c_h - 0.035), (c_rad * 1.15, c_h - 0.03),
                (c_rad * 1.15, c_h), (0.04, c_h + 0.04),
            ],
            segments=12,
            center=c_pos,
            mat_fn=lambda i, _th: "madera_cedro_oscura" if i in (0, 7) else ("laton_pesa" if i == 8 else "metal_cobre_bobina"),
            smooth=True,
        )

    # Juego de 5 pesas calibradas de latón + lingotes férricos apilados
    weights = [
        (0.72, -0.42, 0.095, 0.20),
        (0.92, -0.44, 0.078, 0.17),
        (1.07, -0.34, 0.064, 0.14),
        (0.86, -0.24, 0.054, 0.12),
        (1.02, -0.18, 0.044, 0.10),
    ]
    for wx, wy, wr, wh in weights:
        sb.add_lathe(
            [
                (wr, 0.0), (wr * 0.96, wh * 0.65),
                (wr * 0.42, wh * 0.78), (wr * 0.62, wh * 0.92), (wr * 0.18, wh),
            ],
            segments=10,
            center=Vector((wx, wy, 0.755)),
            default_mat="laton_pesa",
            smooth=True,
        )

    # Pila de lingotes de hierro pavonado y cobre en la esquina delantera
    for ix, iy, iz, yaw, mat_i in (
        (-0.76, -0.42, 0.79, 0.12, "hierro_pavonado"),
        (-0.74, -0.24, 0.79, -0.08, "hierro_pavonado"),
        (-0.75, -0.33, 0.86, 0.04, "metal_cobre_alambique"),
    ):
        sb.add_box((ix, iy, iz), (0.28, 0.11, 0.075), mat_i, rot=(0.0, 0.0, yaw), bevel=0.012)

    return sb, True


# ---------------------------------------------------------------------------
# 4. lupa_solar_pedestal (~2.1 x 2.1 x 2.6 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_lupa_solar_pedestal() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("lupa_solar_pedestal")

    # Pedestal octogonal escalonado de piedra tallada (diámetro ~2.08 m en la base, altura mesa 0.98 m)
    sb.add_lathe(
        [
            (1.04, 0.0), (1.04, 0.12), (0.94, 0.16), (0.92, 0.26),
            (0.66, 0.30), (0.58, 0.38), (0.50, 0.78),
            (0.64, 0.84), (0.96, 0.90), (0.98, 0.96),
        ],
        segments=8,
        mat_fn=lambda i, _th: (
            "piedra_pedestal_azulada" if i in (0, 1, 7)
            else ("piedra_talla_sombra" if i in (4, 5) else "piedra_pedestal_clara")
        ),
        smooth=False,
    )

    # 4 contrafuertes / ménsulas talladas bajo el tablero
    for k in range(4):
        ang = math.radians(45.0 + 90.0 * k)
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_box(
            (ca * 0.64, sa * 0.64, 0.60),
            (0.18, 0.34, 0.56),
            "piedra_talla_sombra",
            rot=(0.0, 0.0, ang - math.pi * 0.5),
            bevel=0.02,
        )

    # Tablero cartográfico octogonal en madera de cedro con bisel de bronce (Z = 0.96 .. 1.05 m)
    sb.add_lathe(
        [(0.98, 0.95), (1.03, 0.98), (1.03, 1.04), (0.97, 1.05)],
        segments=16,
        mat_fn=lambda i, _th: "bronce_lupa" if i == 1 else "madera_banco_alquimista",
        smooth=False,
    )
    # 8 tachuelas cardinales de oro alrededor del borde de la mesa
    for k in range(8):
        ang = (2.0 * math.pi * k) / 8.0
        sb.add_ellipsoid(
            Vector((math.cos(ang) * 0.92, math.sin(ang) * 0.92, 1.055)),
            (0.036, 0.036, 0.016),
            subdiv=0,
            default_mat="oro_armilar",
        )

    # Pergamino cartográfico desenrollado sobre la mesa (X en [-0.62, +0.62], Y en [-0.46, +0.46])
    sb.add_box((0.0, -0.02, 1.062), (1.16, 0.84, 0.018), "estuco_pergamino_mapa", bevel=0.004)
    # Rodillos de madera con remates de latón en ambos extremos del mapa
    for sx in (-1.0, 1.0):
        sb.add_tube(
            [Vector((sx * 0.60, -0.46, 1.08)), Vector((sx * 0.60, 0.44, 1.08))],
            [0.034, 0.034],
            radial_segments=8,
            default_mat="estuco_pergamino_mapa",
        )
        for sy in (-0.49, 0.47):
            sb.add_ellipsoid(Vector((sx * 0.60, sy, 1.08)), (0.040, 0.032, 0.040), subdiv=0, default_mat="laton_pesa")

    # Compás cartográfico y pisapapeles de latón descansando sobre el mapa
    sb.add_ellipsoid(Vector((-0.44, -0.32, 1.09)), (0.065, 0.065, 0.026), subdiv=1, default_mat="bronce_lupa")
    sb.add_tube(
        [Vector((0.36, -0.34, 1.08)), Vector((0.50, -0.18, 1.09)), Vector((0.44, -0.36, 1.08))],
        [0.010, 0.016, 0.010],
        radial_segments=5,
        default_mat="oro_armilar",
    )

    # Bastidor articulado de bronce que sostiene la gran lente solar (Z = 1.04 .. 2.58 m)
    # Dos columnas laterales curvas de bronce ancladas en zapatas de hierro
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 0.72, 0.08, 1.09), (0.16, 0.20, 0.08), "hierro_herraje", bevel=0.012)
        arm_pts = [
            Vector((sx * 0.72, 0.08, 1.12)),
            Vector((sx * 0.78, 0.14, 1.54)),
            Vector((sx * 0.66, 0.06, 1.98)),
            Vector((sx * 0.36, 0.04, 2.34)),
            Vector((0.0, 0.04, 2.46)),
        ]
        sb.add_tube(arm_pts, [0.044, 0.038, 0.036, 0.032, 0.030], radial_segments=8, default_mat="bronce_lupa")

        # Engranaje / rueda de ajuste de altura focal en cada pivote (Z = 1.88 m)
        sb.add_torus(
            center=Vector((sx * 0.72, 0.04, 1.88)),
            major_r=0.11,
            minor_rx=0.018,
            axis="X",
            major_segs=14,
            minor_segs=5,
            mat_name="oro_armilar",
        )
        sb.add_tube(
            [Vector((sx * 0.54, -0.02, 1.88)), Vector((sx * 0.80, 0.04, 1.88))],
            [0.024, 0.026],
            radial_segments=6,
            default_mat="bronce_astrolabio",
        )

    # Remate solar coronando el arco de bronce (Z = 2.46 .. 2.60 m)
    sb.add_lathe(
        [(0.052, 2.44), (0.032, 2.50), (0.056, 2.54), (0.010, 2.61)],
        segments=8,
        center=Vector((0.0, 0.04, 0.0)),
        default_mat="oro_armilar",
    )

    # Aro cardánico y gran lente solar cristalina (centro en (0, -0.02, 1.88), inclinada 28° hacia el mapa)
    lens_c = Vector((0.0, -0.02, 1.88))
    lens_tilt = math.radians(28.0)  # inclinada hacia -Y (frente/mapa)

    # Aro exterior de sujeción en bronce con 8 tornillos radiales de latón
    sb.add_torus(
        center=lens_c,
        major_r=0.50,
        minor_rx=0.042,
        minor_ry=0.056,
        axis="Z",
        major_segs=28,
        minor_segs=8,
        mat_name="bronce_lupa",
        rot_euler=(lens_tilt, 0.0, 0.0),
    )
    sb.add_torus(
        center=lens_c,
        major_r=0.455,
        minor_rx=0.018,
        minor_ry=0.026,
        axis="Z",
        major_segs=28,
        minor_segs=6,
        mat_name="oro_armilar",
        rot_euler=(lens_tilt, 0.0, 0.0),
    )

    rot_l = Euler((lens_tilt, 0.0, 0.0), "XYZ").to_matrix()
    for k in range(8):
        ang = (2.0 * math.pi * k) / 8.0
        knob_p = lens_c + (rot_l @ Vector((math.cos(ang) * 0.54, math.sin(ang) * 0.54, 0.0)))
        sb.add_ellipsoid(knob_p, (0.024, 0.024, 0.024), subdiv=0, default_mat="laton_pesa")

    # Gran lente cristalina biconvexa emisiva (radio 0.45 m, espesor 0.16 m)
    sb.add_ellipsoid(
        center=lens_c,
        radii=(0.455, 0.455, 0.088),
        rot_euler=(lens_tilt, 0.0, 0.0),
        subdiv=2,
        default_mat="vidrio_farol_lente_emissive",
        smooth=True,
    )

    return sb, True


# ---------------------------------------------------------------------------
# 5. taller_alquimista_mesa (~2.6 x 1.1 x 1.7 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_taller_alquimista_mesa() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("taller_alquimista_mesa")

    # Banco robusto de alquimista: X = 2.56 m, Y = 1.06 m, tablero a Z = 0.88 m
    bench_w, bench_d = 2.54, 1.04
    top_z = 0.88

    # 4 patas macizas con refuerzos y estante inferior (Z = 0.24 m)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_box((sx * 1.14, sy * 0.42, top_z * 0.5), (0.11, 0.11, top_z), "madera_cedro_oscura", bevel=0.012)
            # Zapato metálico en la base de cada pata
            sb.add_box((sx * 1.14, sy * 0.42, 0.05), (0.125, 0.125, 0.10), "hierro_herraje", bevel=0.008)
        # Travesaño lateral
        sb.add_box((sx * 1.14, 0.0, 0.24), (0.08, 0.82, 0.075), "madera_cedro_oscura", bevel=0.008)

    # Estante inferior continuo + 2 tinajas de barro + pila de libros debajo
    sb.add_box((0.0, 0.0, 0.24), (2.28, 0.78, 0.05), "madera_banco_alquimista", bevel=0.008)
    for jx, jy, j_sc in ((-0.76, 0.06, 1.0), (-0.44, -0.08, 0.82)):
        sb.add_lathe(
            [
                (0.11 * j_sc, 0.265), (0.17 * j_sc, 0.42),
                (0.15 * j_sc, 0.54), (0.085 * j_sc, 0.62), (0.105 * j_sc, 0.66),
            ],
            segments=10,
            center=Vector((jx, jy, 0.0)),
            default_mat="barro_mortero",
        )
    # Pila de 3 gruesos tomos en el estante inferior derecho
    for bi, (bz, yaw, mat_b) in enumerate((
        (0.30, 0.08, "estuco_cuero_folio"),
        (0.365, -0.14, "estuco_lona_indigo"),
        (0.425, 0.05, "estuco_cuero_folio"),
    )):
        sb.add_box((0.68, 0.0, bz), (0.34, 0.26, 0.058), mat_b, rot=(0.0, 0.0, yaw), bevel=0.006)

    # Faldón superior con 3 cajones frontales (-Y) y tiradores de latón
    sb.add_box((0.0, 0.0, 0.74), (2.34, 0.88, 0.20), "madera_cedro_oscura", bevel=0.01)
    for dx in (-0.72, 0.0, 0.72):
        sb.add_box((dx, -0.455, 0.74), (0.64, 0.035, 0.15), "madera_clara_marco", bevel=0.006)
        sb.add_torus(
            center=Vector((dx, -0.485, 0.74)),
            major_r=0.034,
            minor_rx=0.009,
            axis="Y",
            major_segs=10,
            minor_segs=4,
            mat_name="laton_pesa",
        )

    # Tablero grueso de trabajo (Z = 0.85 .. 0.92 m)
    sb.add_box((0.0, 0.0, 0.885), (bench_w, bench_d, 0.075), "madera_banco_alquimista", bevel=0.014)

    # Alzadera trasera con repisa de frascos (Y = +0.38, Z = 0.92 .. 1.44 m)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 1.12, 0.38, 1.18), (0.07, 0.24, 0.52), "madera_cedro_oscura", bevel=0.008)
    sb.add_box((0.0, 0.45, 1.18), (2.26, 0.04, 0.52), "madera_cedro_oscura")
    sb.add_box((0.0, 0.36, 1.24), (2.32, 0.24, 0.04), "madera_banco_alquimista", bevel=0.006)
    sb.add_box((0.0, 0.38, 1.45), (2.38, 0.26, 0.045), "madera_cedro_oscura", bevel=0.008)

    # --- Alambique de cobre con hornillo de barro a la izquierda (X = -0.84) ---
    al_x, al_y = -0.84, -0.04
    # Hornillo de barro refractario con ranura de brasa ámbar
    sb.add_lathe(
        [(0.22, 0.92), (0.24, 0.98), (0.21, 1.14), (0.23, 1.17)],
        segments=12,
        center=Vector((al_x, al_y, 0.0)),
        default_mat="barro_crisol",
    )
    sb.add_box((al_x, al_y - 0.21, 1.03), (0.12, 0.05, 0.09), "vidrio_farol_ambar", bevel=0.006)

    # Caldera bulbosa y capitel de cobre martillado (hasta Z = 1.68 m)
    sb.add_lathe(
        [
            (0.18, 1.16), (0.24, 1.28), (0.22, 1.40),
            (0.13, 1.48), (0.15, 1.51), (0.12, 1.56),
            (0.16, 1.62), (0.09, 1.68), (0.035, 1.70),
        ],
        segments=14,
        center=Vector((al_x, al_y, 0.0)),
        mat_fn=lambda i, _th: "bronce_astrolabio" if i == 3 else "metal_cobre_alambique",
        smooth=True,
    )

    # Cuello de cisne de cobre conectando alambique con el serpentín condensador
    neck_pts = [
        Vector((al_x + 0.04, al_y, 1.68)),
        Vector((al_x + 0.22, al_y, 1.72)),
        Vector((al_x + 0.44, al_y - 0.02, 1.60)),
        Vector((al_x + 0.58, al_y - 0.02, 1.42)),
    ]
    sb.add_tube(neck_pts, [0.032, 0.028, 0.024, 0.020], radial_segments=7, default_mat="metal_cobre_alambique")

    # Cubeta de enfriamiento + serpentín helicoidal de cobre (X = -0.22, Y = -0.04)
    tub_x, tub_y = -0.22, -0.04
    sb.add_lathe(
        [(0.17, 0.92), (0.19, 1.04), (0.195, 1.22), (0.175, 1.23)],
        segments=12,
        center=Vector((tub_x, tub_y, 0.0)),
        mat_fn=lambda i, _th: "bronce_astrolabio" if i == 1 else "madera_cedro_oscura",
    )
    # Espiral helicoidal de cobre (3.5 vueltas) sobresaliendo claramente
    coil_pts: List[Vector] = []
    n_c = 28
    for k in range(n_c):
        u = k / (n_c - 1)
        ang = u * 3.5 * 2.0 * math.pi
        z_c = 1.44 - u * 0.44
        r_c = 0.105
        coil_pts.append(Vector((tub_x + math.cos(ang) * r_c, tub_y + math.sin(ang) * r_c, z_c)))
    coil_pts.append(Vector((tub_x + 0.22, tub_y - 0.06, 1.02)))
    sb.add_tube(coil_pts, [0.017] * len(coil_pts), radial_segments=5, default_mat="metal_cobre_bobina")

    # Redoma receptora de vidrio emisivo verde-turquesa bajo la salida del serpentín
    sb.add_lathe(
        [(0.065, 0.92), (0.105, 0.99), (0.088, 1.07), (0.032, 1.12), (0.038, 1.16)],
        segments=10,
        center=Vector((tub_x + 0.26, tub_y - 0.08, 0.0)),
        default_mat="vidrio_farol_redoma_emissive",
    )

    # Mortero de barro con mano/pilón (X = +0.34, Y = -0.22)
    mort_c = Vector((0.34, -0.22, 0.0))
    sb.add_lathe(
        [(0.085, 0.92), (0.135, 1.02), (0.145, 1.09), (0.115, 1.09), (0.085, 0.98)],
        segments=12,
        center=mort_c,
        default_mat="barro_mortero",
        cap_top=False,
    )
    sb.add_tube(
        [Vector((0.33, -0.22, 0.99)), Vector((0.44, -0.14, 1.17))],
        [0.026, 0.018],
        radial_segments=6,
        default_mat="piedra_pedestal_clara",
    )

    # Folio abierto sobre atril inclinado de cedro (X = +0.86, Y = -0.12)
    fx, fy = 0.86, -0.12
    sb.add_box((fx, fy + 0.05, 0.99), (0.52, 0.34, 0.04), "madera_cedro_oscura", rot=(0.30, 0.0, -0.12), bevel=0.006)
    sb.add_box((fx, fy + 0.16, 0.96), (0.46, 0.06, 0.10), "madera_cedro_oscura", rot=(0.0, 0.0, -0.12))
    # Tapas de cuero + páginas curvas abiertas
    rot_f = Euler((0.30, 0.0, -0.12), "XYZ").to_matrix()
    folio_c = Vector((fx, fy + 0.03, 1.03))
    sb.add_box((folio_c.x, folio_c.y, folio_c.z), (0.50, 0.34, 0.022), "estuco_cuero_folio", rot=(0.30, 0.0, -0.12), bevel=0.004)
    for side in (-1.0, 1.0):
        p_pts = []
        for k in range(5):
            u = k / 4.0
            lx = side * (0.01 + u * 0.22)
            lz = 0.018 + 0.032 * math.sin(u * math.pi)
            p_pts.append((
                folio_c + (rot_f @ Vector((lx, -0.15, lz))),
                folio_c + (rot_f @ Vector((lx, 0.15, lz))),
            ))
        up_f = Vector((0.0, -0.3, 1.0)).normalized()
        for k in range(4):
            a0, b0 = p_pts[k]
            a1, b1 = p_pts[k + 1]
            if side > 0:
                _add_double_quad(sb, a0, a1, b1, b0, "estuco_pergamino_mapa", "estuco_pergamino_mapa", up_f, thickness=0.010)
            else:
                _add_double_quad(sb, a1, a0, b0, b1, "estuco_pergamino_mapa", "estuco_pergamino_mapa", up_f, thickness=0.010)

    # Redomas y frascos luminosos alineados en la repisa trasera (Z = 1.26 y Z = 1.47 m)
    shelf_flasks = [
        (-0.88, 0.36, 1.26, 0.062, 0.16, "vidrio_farol_ambar"),
        (-0.58, 0.36, 1.26, 0.055, 0.14, "vidrio_farol_turquesa"),
        (-0.26, 0.36, 1.26, 0.068, 0.17, "vidrio_farol_redoma_emissive"),
        (0.16, 0.36, 1.26, 0.058, 0.15, "vidrio_farol_ambar"),
        (0.52, 0.36, 1.26, 0.065, 0.16, "vidrio_farol_turquesa"),
        (0.88, 0.36, 1.26, 0.056, 0.14, "vidrio_farol_redoma_emissive"),
        # Redoma grande en el borde superior de la repisa
        (0.42, 0.38, 1.47, 0.085, 0.21, "vidrio_farol_ambar"),
        (-0.38, 0.38, 1.47, 0.075, 0.19, "vidrio_farol_turquesa"),
    ]
    for rx, ry, rz, rr, rh, rmat in shelf_flasks:
        sb.add_lathe(
            [
                (rr * 0.65, rz), (rr, rz + rh * 0.35),
                (rr * 0.82, rz + rh * 0.66), (rr * 0.30, rz + rh * 0.82),
                (rr * 0.36, rz + rh),
            ],
            segments=8,
            center=Vector((rx, ry, 0.0)),
            default_mat=rmat,
        )

    return sb, True


# ---------------------------------------------------------------------------
# 6. astrolabio_esfera_armilar (~2.2 x 2.2 x 3.4 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_astrolabio_esfera_armilar() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("astrolabio_esfera_armilar")

    # Pedestal octogonal monumental de piedra tallada (ancho 2.18 m, Z = 0.0 .. 1.16 m)
    sb.add_lathe(
        [
            (1.09, 0.0), (1.09, 0.14), (0.94, 0.18), (0.92, 0.30),
            (0.76, 0.35), (0.68, 0.42), (0.62, 0.94),
            (0.74, 1.00), (0.86, 1.06), (0.86, 1.14), (0.78, 1.16),
        ],
        segments=8,
        mat_fn=lambda i, _th: (
            "piedra_pedestal_azulada" if i in (0, 1, 7, 8)
            else ("piedra_talla_sombra" if i in (4, 5) else "piedra_pedestal_clara")
        ),
        smooth=False,
    )

    # 4 medallones cardinales de bronce empotrados en el tambor del pedestal
    for k in range(4):
        ang = (2.0 * math.pi * k) / 4.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_ellipsoid(
            Vector((ca * 0.63, sa * 0.63, 0.68)),
            (0.14, 0.14, 0.18) if abs(ca) < 0.5 else (0.04, 0.14, 0.18),
            rot_euler=(0.0, 0.0, ang),
            subdiv=1,
            default_mat="bronce_astrolabio",
        )

    # Centro de la gran esfera armilar en Z = 2.10 m
    sc = Vector((0.0, 0.0, 2.10))
    tilt = math.radians(23.5)

    # 4 brazos curvos de bronce sosteniendo el anillo horizontal desde el pedestal
    for k in range(4):
        ang = math.radians(45.0 + 90.0 * k)
        ca, sa = math.cos(ang), math.sin(ang)
        arm_pts = [
            Vector((ca * 0.54, sa * 0.54, 1.14)),
            Vector((ca * 0.78, sa * 0.78, 1.44)),
            Vector((ca * 0.98, sa * 0.98, 1.76)),
            Vector((ca * 1.02, sa * 1.02, 2.04)),
        ]
        sb.add_tube(arm_pts, [0.056, 0.046, 0.042, 0.038], radial_segments=7, default_mat="bronce_astrolabio")
        # Voluta decorativa bajo el codo
        sb.add_ellipsoid(Vector((ca * 0.72, sa * 0.72, 1.42)), (0.068, 0.068, 0.068), subdiv=0, default_mat="oro_armilar")

    # Columna axial corta desde el pedestal hasta el polo sur del meridiano
    sb.add_lathe(
        [(0.18, 1.14), (0.12, 1.24), (0.07, 1.48), (0.11, 1.56)],
        segments=10,
        default_mat="bronce_astrolabio",
    )

    # 1. Anillo horizontal del horizonte (R = 1.04 m -> diámetro exterior ~2.18 m)
    sb.add_torus(
        center=Vector((0.0, 0.0, 2.08)),
        major_r=1.02,
        minor_rx=0.056,
        minor_ry=0.036,
        axis="Z",
        major_segs=32,
        minor_segs=7,
        mat_name="bronce_astrolabio",
    )
    # 12 tachones dorados graduados sobre el horizonte
    for k in range(12):
        ang = (2.0 * math.pi * k) / 12.0
        sb.add_ellipsoid(
            Vector((math.cos(ang) * 1.02, math.sin(ang) * 1.02, 2.125)),
            (0.032, 0.032, 0.020),
            subdiv=0,
            default_mat="oro_armilar",
        )

    # 2. Gran anillo meridiano exterior vertical (R = 0.94 m, plano XZ / axis="Y")
    sb.add_torus(
        center=sc,
        major_r=0.94,
        minor_rx=0.040,
        minor_ry=0.052,
        axis="Y",
        major_segs=32,
        minor_segs=7,
        mat_name="oro_armilar",
    )

    # 3. Coluro equinoccial perpendicular (R = 0.87 m, axis="X")
    sb.add_torus(
        center=sc,
        major_r=0.87,
        minor_rx=0.032,
        minor_ry=0.038,
        axis="X",
        major_segs=28,
        minor_segs=6,
        mat_name="bronce_astrolabio",
    )

    # 4. Banda ancha de la Eclíptica inclinada 23.5° (R = 0.80 m)
    sb.add_torus(
        center=sc,
        major_r=0.80,
        minor_rx=0.022,
        minor_ry=0.072,
        axis="Z",
        major_segs=30,
        minor_segs=6,
        mat_name="oro_armilar",
        rot_euler=(tilt, 0.14, 0.0),
    )

    # 5. Ecuador celeste y dos trópicos concéntricos inclinados
    sb.add_torus(
        center=sc,
        major_r=0.72,
        minor_rx=0.024,
        minor_ry=0.024,
        axis="Z",
        major_segs=26,
        minor_segs=6,
        mat_name="bronce_astrolabio",
        rot_euler=(-tilt, 0.0, 0.0),
    )
    pole_dir = Euler((-tilt, 0.0, 0.0), "XYZ").to_matrix() @ Vector((0.0, 0.0, 1.0))
    for sign in (-1.0, 1.0):
        sb.add_torus(
            center=sc + pole_dir * (sign * 0.30),
            major_r=0.62,
            minor_rx=0.020,
            minor_ry=0.020,
            axis="Z",
            major_segs=24,
            minor_segs=5,
            mat_name="oro_armilar",
            rot_euler=(-tilt, 0.0, 0.0),
        )

    # 6. Eje polar con flecha celeste atravesando la esfera
    p_south = sc - pole_dir * 0.98
    p_north = sc + pole_dir * 1.08
    sb.add_tube([p_south, p_north], [0.022, 0.018], radial_segments=6, default_mat="oro_armilar")
    # Punta de lanza polar en el extremo norte
    sb.add_tube(
        [p_north - pole_dir * 0.06, p_north + pole_dir * 0.14],
        [0.055, 0.008],
        radial_segments=5,
        default_mat="oro_armilar",
    )

    # 7. Remate cenital (media luna y aguja solar alcanzando Z = 3.40 m)
    sb.add_lathe(
        [(0.062, 3.04), (0.036, 3.12), (0.068, 3.18), (0.026, 3.26), (0.010, 3.40)],
        segments=8,
        default_mat="oro_armilar",
    )
    sb.add_ellipsoid(Vector((0.0, 0.0, 3.28)), (0.055, 0.055, 0.055), subdiv=1, default_mat="oro_armilar")

    # 8. Núcleo solar emisivo suspendido en el corazón de la esfera + 2 aros íntimos y 3 lunas turquesa
    sb.add_ellipsoid(
        center=sc,
        radii=(0.20, 0.20, 0.20),
        subdiv=2,
        default_mat="vidrio_farol_astrolabio_emissive",
        smooth=False,
    )
    sb.add_torus(
        center=sc,
        major_r=0.33,
        minor_rx=0.014,
        axis="Z",
        major_segs=20,
        minor_segs=5,
        mat_name="oro_armilar",
        rot_euler=(0.55, 0.40, 0.0),
    )
    for k in range(3):
        ang = (2.0 * math.pi * k) / 3.0 + 0.4
        moon_p = sc + Vector((math.cos(ang) * 0.44, math.sin(ang) * 0.44, 0.12 * math.sin(ang * 2.0)))
        sb.add_ellipsoid(moon_p, (0.052, 0.052, 0.052), subdiv=1, default_mat="vidrio_farol_turquesa")

    return sb, True


# ---------------------------------------------------------------------------
# 7. farol_caravana_arco (~8.4 x 1.2 x 4.5 m, paso central libre, 5 faroles)
# ---------------------------------------------------------------------------

def build_farol_caravana_arco() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("farol_caravana_arco")

    # Dos pilares festivos tallados en X = +-3.88 m (ancho total ~8.40 m, fondo ~1.18 m, paso central ~7.3 m)
    pil_x = 3.88
    for sx in (-1.0, 1.0):
        px = sx * pil_x
        # Plinto escalonado de piedra azulada y zócalo de cedro oscuro (ancho exterior 8.40 m)
        sb.add_box((px, 0.0, 0.14), (0.64, 1.16, 0.28), "piedra_pedestal_azulada", bevel=0.022)
        sb.add_box((px, 0.0, 0.36), (0.54, 1.02, 0.18), "madera_cedro_oscura", bevel=0.016)
        sb.add_box((px, 0.0, 0.47), (0.56, 1.04, 0.045), "hierro_herraje", bevel=0.008)

        # Pareja de columnas de madera tallada por lado (Y = +-0.28 m)
        for sy in (-1.0, 1.0):
            sb.add_box((px, sy * 0.28, 2.22), (0.22, 0.22, 3.48), "madera_tallada_arco", bevel=0.018)
            # Anillos decorativos en bronce
            for cz in (1.15, 2.35, 3.55):
                sb.add_box((px, sy * 0.28, cz), (0.25, 0.25, 0.07), "bronce_astrolabio", bevel=0.008)

        # Celosía tallada uniendo las dos columnas de cada pilar
        for cz in (1.05, 1.85, 2.65, 3.45):
            sb.add_box((px, 0.0, cz), (0.12, 0.42, 0.10), "madera_cedro_oscura", bevel=0.008)
        for cz in (1.45, 2.25, 3.05):
            sb.add_box((px, 0.0, cz), (0.10, 0.48, 0.075), "madera_clara_marco", rot=(0.68, 0.0, 0.0))
            sb.add_box((px, 0.0, cz), (0.10, 0.48, 0.075), "madera_clara_marco", rot=(-0.68, 0.0, 0.0))

        # Ménsula curva tallada hacia el paso central (Z = 3.10 .. 3.84 m)
        corbel_pts = [
            Vector((px - sx * 0.10, 0.0, 3.12)),
            Vector((px - sx * 0.28, 0.0, 3.48)),
            Vector((px - sx * 0.62, 0.0, 3.74)),
            Vector((px - sx * 0.92, 0.0, 3.84)),
        ]
        sb.add_tube(corbel_pts, [0.068, 0.062, 0.056, 0.048], radial_segments=6, default_mat="madera_tallada_arco")

        # Capitel y remate pagoda sobre cada pilar (alcanza Z = 4.46 m)
        sb.add_box((px, 0.0, 3.98), (0.58, 1.06, 0.14), "madera_cedro_oscura", bevel=0.018)
        sb.add_box((px, 0.0, 4.10), (0.64, 1.14, 0.09), "madera_tallada_arco", bevel=0.016)
        sb.add_lathe(
            [(0.18, 4.14), (0.12, 4.24), (0.048, 4.34), (0.016, 4.46)],
            segments=8,
            center=Vector((px, 0.0, 0.0)),
            mat_fn=lambda i, _th: "oro_armilar" if i >= 1 else "madera_cedro_oscura",
        )
        sb.add_ellipsoid(Vector((px, 0.0, 4.38)), (0.075, 0.075, 0.075), subdiv=1, default_mat="oro_armilar")

    # Gran dintel arqueado doble en madera tallada salvando toda la luz (X = -4.08 .. +4.08 m)
    n_arch = 17
    for sy in (-0.26, 0.26):
        lo_pts: List[Vector] = []
        hi_pts: List[Vector] = []
        for i in range(n_arch):
            u = i / (n_arch - 1)
            ax = -4.06 + 8.12 * u
            curve = math.sin(u * math.pi)
            lo_pts.append(Vector((ax, sy, 3.76 + 0.40 * curve)))
            hi_pts.append(Vector((ax, sy, 3.98 + 0.42 * curve)))
        sb.add_tube(lo_pts, [0.078] * n_arch, radial_segments=6, default_mat="madera_tallada_arco")
        sb.add_tube(hi_pts, [0.064] * n_arch, radial_segments=6, default_mat="madera_cedro_oscura")

    # Barrotes verticales decorativos y travesaños de unión entre las dos vigas del arco
    for i in range(1, n_arch - 1):
        u = i / (n_arch - 1)
        ax = -4.06 + 8.12 * u
        curve = math.sin(u * math.pi)
        z_lo = 3.76 + 0.40 * curve
        z_hi = 3.98 + 0.42 * curve
        sb.add_box((ax, 0.0, 0.5 * (z_lo + z_hi)), (0.08, 0.56, 0.24), "madera_clara_marco", bevel=0.008)
        if i % 2 == 0:
            sb.add_box((ax, 0.0, z_hi + 0.02), (0.09, 0.62, 0.05), "hierro_herraje", bevel=0.005)

    # Emblema solar dorado coronando el centro del arco (alcanza Z = 4.52 m)
    sb.add_torus(
        center=Vector((0.0, 0.0, 4.30)),
        major_r=0.22,
        minor_rx=0.028,
        axis="Y",
        major_segs=18,
        minor_segs=6,
        mat_name="oro_armilar",
    )
    sb.add_ellipsoid(Vector((0.0, 0.0, 4.30)), (0.11, 0.06, 0.11), subdiv=1, default_mat="vidrio_farol_ambar")
    for k in range(8):
        ang = (2.0 * math.pi * k) / 8.0
        sb.add_tube(
            [
                Vector((math.cos(ang) * 0.22, 0.0, 4.30 + math.sin(ang) * 0.22)),
                Vector((math.cos(ang) * 0.30, 0.0, 4.30 + math.sin(ang) * 0.30)),
            ],
            [0.018, 0.006],
            radial_segments=4,
            default_mat="oro_armilar",
        )

    # Guirnalda catenaria metálica y banderines de feria bajo el arco
    n_g = 15
    garland_pts: List[Vector] = []
    for i in range(n_g):
        u = i / (n_g - 1)
        gx = -3.66 + 7.32 * u
        gz = 3.80 - 0.30 * math.sin(u * math.pi)
        garland_pts.append(Vector((gx, 0.0, gz)))
    sb.add_tube(garland_pts, [0.016] * n_g, radial_segments=5, default_mat="hierro_herraje")

    # 10 banderines festivos triangulares intercalados en la guirnalda
    pennant_mats = ("estuco_lona_carmin", "estuco_lona_ocre", "estuco_lona_indigo")
    for i in range(n_g - 1):
        p0, p1 = garland_pts[i], garland_pts[i + 1]
        if abs(0.5 * (p0.x + p1.x)) < 3.45:
            _add_pennant_triangle(
                sb,
                p0.lerp(p1, 0.15),
                p0.lerp(p1, 0.85),
                drop=0.28,
                outward=Vector((0.0, -1.0, 0.0)),
                mat_name=pennant_mats[i % len(pennant_mats)],
            )

    # 5 faroles colgantes de vidrio ámbar-turquesa alternados (parte baja a Z >= 2.84 m, paso totalmente libre)
    lantern_xs = (-2.60, -1.30, 0.0, 1.30, 2.60)
    for idx, lx in enumerate(lantern_xs):
        u = (lx + 3.66) / 7.32
        z_wire = 3.80 - 0.30 * math.sin(u * math.pi)
        glass_mat = "vidrio_farol_ambar" if (idx % 2 == 0) else "vidrio_farol_turquesa"
        rod = 0.16 if idx == 2 else 0.14
        _add_hanging_lantern(sb, Vector((lx, 0.0, z_wire)), rod_len=rod, scale=0.88, glass_mat=glass_mat)

    return sb, True


# ---------------------------------------------------------------------------
# Registro de los 7 modelos y corredor headless
# ---------------------------------------------------------------------------

ASSET_REGISTRY: List[Dict[str, object]] = [
    {
        "asset_id": "carpa_caravana_feria",
        "category": "cap2_caravana",
        "builder": build_carpa_caravana_feria,
        "gallery_pos": [-9.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "cofre_hielo_cristal",
        "category": "cap2_caravana",
        "builder": build_cofre_hielo_cristal,
        "gallery_pos": [-2.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "imanes_lingotes_carro",
        "category": "cap2_caravana",
        "builder": build_imanes_lingotes_carro,
        "gallery_pos": [3.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "lupa_solar_pedestal",
        "category": "cap2_caravana",
        "builder": build_lupa_solar_pedestal,
        "gallery_pos": [8.5, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "taller_alquimista_mesa",
        "category": "cap2_caravana",
        "builder": build_taller_alquimista_mesa,
        "gallery_pos": [-6.0, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "astrolabio_esfera_armilar",
        "category": "cap2_caravana",
        "builder": build_astrolabio_esfera_armilar,
        "gallery_pos": [0.0, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "farol_caravana_arco",
        "category": "cap2_caravana",
        "builder": build_farol_caravana_arco,
        "gallery_pos": [8.5, -4.0, 0.0],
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
    p = argparse.ArgumentParser(prog="cap2_caravana.py")
    p.add_argument("--out-dir", required=True, help="Directorio destino para glb/ y cap2_caravana_manifest.json")
    p.add_argument("--only", nargs="*", default=None, help="Lista opcional de IDs (CSV o separados por espacio)")
    p.add_argument("--skip-blend", action="store_true", help="Omitir escritura de cap2_caravana.blend")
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
        # Disponer galería en .blend DESPUÉS de exportar los GLB en origen con transformación identidad
        for obj, gpos in built_objects:
            obj.location = Vector((float(gpos[0]), float(gpos[1]), float(gpos[2])))
        bpy.context.view_layer.update()

        blend_path = out_dir / "cap2_caravana.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        blend_rel = "cap2_caravana.blend"

    blender_ver = ".".join(str(x) for x in getattr(bpy.app, "version", (0, 0, 0)))
    manifest: Dict[str, object] = {
        "schema_version": 1,
        "library": "cap2_caravana",
        "chapter": "cap-02-caravana-del-hielo",
        "project": "oficio-del-agua",
        "blender_version": blender_ver,
        "units": "meters",
        "blend_file": blend_rel,
        "asset_count": len(manifest_assets),
        "total_triangles": sum(int(a["triangles"]) for a in manifest_assets),
        "total_glb_bytes": sum(int(a["glb_bytes"]) for a in manifest_assets),
        "assets": manifest_assets,
    }
    (out_dir / "cap2_caravana_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(
        f"[cap2_caravana] Built {manifest['asset_count']} assets | "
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
