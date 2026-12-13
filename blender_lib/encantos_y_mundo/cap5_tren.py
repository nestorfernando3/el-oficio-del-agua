#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Headless Blender builder for the 7 sculptural Cap. 5 assets (`cap-05-tren-amarillo`).

Obra y geometría procedural 100% originales para *Oficio del Agua* (Época V:
*El tren amarillo y el salitre*). Compatible con Blender 3.6 LTS y 4.2 LTS
en modo headless (`--background --factory-startup`).

Uso:
    blender --background --factory-startup --python cap5_tren.py -- \\
        --out-dir <DIR> [--only id1,id2 ...] [--skip-blend]

Produce en <DIR>:
    - <DIR>/glb/<asset_id>.glb (7 GLB en origen con transformación identidad y AO en COLOR_0)
    - <DIR>/cap5_tren_manifest.json
    - <DIR>/cap5_tren.blend (salvo si se pasa --skip-blend)
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Callable, Dict, List, Optional, Sequence, Tuple

# Resolver imports de sculpt_core y bake_vertex_ao tanto desde staging como desde blender_lib
SCRIPT_DIR = Path(__file__).resolve().parent
_CANDIDATE_DIRS: List[Path] = [SCRIPT_DIR, SCRIPT_DIR.parent]
for _anc in SCRIPT_DIR.parents:
    _bl = _anc / "blender_lib"
    if _bl.is_dir():
        _CANDIDATE_DIRS.append(_bl / "encantos_y_mundo")
        _CANDIDATE_DIRS.append(_bl)
        break
for _p in _CANDIDATE_DIRS:
    _ps = str(_p)
    if _p.is_dir() and _ps not in sys.path:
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
# Biblioteca de materiales (nombres compatibles con empaquetar.cjs classifyMaterial)
# ---------------------------------------------------------------------------
# Categorías empaquetar.cjs:
#   1 -> teja
#   2 -> estuco|piedra|ladrillo|barro|coral
#   3 -> madera|cedro|banca|canoa|mecedora|carpinteria
#   6 -> metal|bronce|oro|dorado|laton|brass|hierro
#   7 -> follaje|hoja|flor|blossom (sin carpinteria/tronco/etc.)
#   8 -> vidrio_farol|ambar_luz|farol_luz|emissive

MATERIAL_SPECS: Dict[str, Dict[str, object]] = {
    # Tejas y techos cálidos (categoría 1)
    "teja_techo_torre": {"hex": "#A94A2E", "roughness": 0.78, "metallic": 0.0, "specular": 0.28},
    "teja_techo_quiosco": {"hex": "#B65233", "roughness": 0.76, "metallic": 0.0, "specular": 0.28},

    # Estucos, lonas, terciopelos, esferas de reloj y piedra (categoría 2)
    "estuco_lona_carmin": {
        "hex": "#B4292B", "roughness": 0.84, "metallic": 0.0, "specular": 0.22, "double_sided": True,
    },
    "estuco_lona_crema": {
        "hex": "#F1E3C6", "roughness": 0.82, "metallic": 0.0, "specular": 0.24, "double_sided": True,
    },
    "estuco_terciopelo_carmin": {
        "hex": "#7D1620", "roughness": 0.90, "metallic": 0.0, "specular": 0.18, "double_sided": True,
    },
    "estuco_cenefa_crema": {"hex": "#EFE1C4", "roughness": 0.80, "metallic": 0.0, "specular": 0.24},
    "estuco_esfera_reloj": {"hex": "#F7EED7", "roughness": 0.62, "metallic": 0.0, "specular": 0.34},
    "estuco_brazo_rojo": {"hex": "#C83028", "roughness": 0.62, "metallic": 0.0, "specular": 0.36},
    "estuco_brazo_crema": {"hex": "#F4EBD3", "roughness": 0.64, "metallic": 0.0, "specular": 0.32},
    "piedra_anden_base": {"hex": "#B9AA92", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "piedra_pedestal_via": {"hex": "#9E9484", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "piedra_base_torre": {"hex": "#A99B86", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "piedra_pedestal_quiosco": {"hex": "#CBB99C", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "ladrillo_anden": {"hex": "#A5563C", "roughness": 0.84, "metallic": 0.0, "specular": 0.24},

    # Maderas caribeñas y carpintería ferroviaria (categoría 3)
    "madera_cabina_cedro": {"hex": "#7A3E1F", "roughness": 0.62, "metallic": 0.0, "specular": 0.36},
    "madera_anden_roble": {"hex": "#8D5830", "roughness": 0.72, "metallic": 0.0, "specular": 0.30},
    "madera_cedro_oscura": {"hex": "#582F18", "roughness": 0.66, "metallic": 0.0, "specular": 0.34},
    "madera_banca_espera": {"hex": "#9C6436", "roughness": 0.64, "metallic": 0.0, "specular": 0.34},
    "madera_cedro_carpa": {"hex": "#763D1F", "roughness": 0.68, "metallic": 0.0, "specular": 0.32},
    "madera_tripode_caoba": {"hex": "#662C1A", "roughness": 0.56, "metallic": 0.0, "specular": 0.40},
    "madera_trestle_roble": {"hex": "#7B4A26", "roughness": 0.74, "metallic": 0.0, "specular": 0.28},
    "madera_duela_tanque": {"hex": "#8B5A32", "roughness": 0.72, "metallic": 0.0, "specular": 0.30},
    "madera_quiosco_clara": {"hex": "#A97442", "roughness": 0.64, "metallic": 0.0, "specular": 0.34},

    # Metales, latones, bronces, chapa amarilla lacada y hierro forjado (categoría 6)
    "metal_amarillo_locomotora": {
        "hex": "#F4BC24", "roughness": 0.30, "metallic": 0.42, "specular": 0.68, "coat": 0.65,
    },
    "metal_amarillo_sombra": {
        "hex": "#D89A16", "roughness": 0.36, "metallic": 0.45, "specular": 0.62, "coat": 0.50,
    },
    "metal_rojo_tope": {
        "hex": "#B72D24", "roughness": 0.38, "metallic": 0.38, "specular": 0.58,
    },
    "metal_zinc_corrugado": {
        "hex": "#7C8894", "roughness": 0.48, "metallic": 0.72, "specular": 0.52,
    },
    "bronce_locomotora": {"hex": "#D59C32", "roughness": 0.26, "metallic": 0.88, "specular": 0.66},
    "oro_campana": {"hex": "#F8C842", "roughness": 0.20, "metallic": 0.94, "specular": 0.74},
    "laton_caldera": {"hex": "#E6B446", "roughness": 0.24, "metallic": 0.90, "specular": 0.68},
    "bronce_reloj_estacion": {"hex": "#CF952F", "roughness": 0.28, "metallic": 0.88, "specular": 0.64},
    "bronce_proyector": {"hex": "#D8A138", "roughness": 0.26, "metallic": 0.90, "specular": 0.68},
    "laton_engranaje": {"hex": "#EBC054", "roughness": 0.24, "metallic": 0.92, "specular": 0.70},
    "bronce_surtidor": {"hex": "#C88E2E", "roughness": 0.32, "metallic": 0.86, "specular": 0.62},
    "bronce_mecanismo": {"hex": "#D19834", "roughness": 0.30, "metallic": 0.88, "specular": 0.64},
    "bronce_farol": {"hex": "#CE9230", "roughness": 0.28, "metallic": 0.88, "specular": 0.64},
    "oro_remate": {"hex": "#F6C23A", "roughness": 0.22, "metallic": 0.92, "specular": 0.72},
    "hierro_caldera": {"hex": "#2A2E35", "roughness": 0.46, "metallic": 0.80, "specular": 0.54},
    "hierro_herraje": {"hex": "#34373F", "roughness": 0.50, "metallic": 0.78, "specular": 0.50},
    "hierro_semaforo": {"hex": "#3B434E", "roughness": 0.44, "metallic": 0.82, "specular": 0.54},
    "hierro_fleje_torre": {"hex": "#32343A", "roughness": 0.54, "metallic": 0.76, "specular": 0.48},
    "hierro_pelicula": {"hex": "#1F2126", "roughness": 0.36, "metallic": 0.52, "specular": 0.56},

    # Follaje y flores amarillas de Macondo (categoría 7)
    "flor_amarilla_macondo": {"hex": "#F9CE26", "roughness": 0.56, "metallic": 0.0, "specular": 0.36},
    "flor_dorada_clara": {"hex": "#FFE264", "roughness": 0.52, "metallic": 0.0, "specular": 0.38},
    "hoja_verde_tropico": {"hex": "#3B7A3B", "roughness": 0.64, "metallic": 0.0, "specular": 0.32},

    # Vidrios emisivos, bombillas de marquesina, faros y lentes (categoría 8)
    "vidrio_farol_ambar": {
        "hex": "#FFD672", "roughness": 0.16, "metallic": 0.0, "specular": 0.78,
        "emission_hex": "#FFB838", "emission_strength": 1.90,
    },
    "vidrio_farol_locomotora_emissive": {
        "hex": "#FFF2BD", "roughness": 0.10, "metallic": 0.0, "specular": 0.90, "coat": 1.0,
        "emission_hex": "#FFD966", "emission_strength": 2.40,
    },
    "vidrio_farol_brasa_emissive": {
        "hex": "#FF9844", "roughness": 0.22, "metallic": 0.0, "specular": 0.64,
        "emission_hex": "#FF6A1A", "emission_strength": 1.85,
    },
    "vidrio_farol_marquesina_emissive": {
        "hex": "#FFE89A", "roughness": 0.12, "metallic": 0.0, "specular": 0.86,
        "emission_hex": "#FFC94A", "emission_strength": 2.25,
    },
    "vidrio_farol_lente_cine_emissive": {
        "hex": "#FFF4C8", "roughness": 0.08, "metallic": 0.0, "specular": 0.94, "coat": 1.0,
        "emission_hex": "#FFDC78", "emission_strength": 2.30,
    },
    "vidrio_farol_verde_emissive": {
        "hex": "#64F59C", "roughness": 0.12, "metallic": 0.0, "specular": 0.86,
        "emission_hex": "#2EE076", "emission_strength": 2.15,
    },
    "vidrio_farol_rojo_emissive": {
        "hex": "#FF6B54", "roughness": 0.12, "metallic": 0.0, "specular": 0.86,
        "emission_hex": "#F53824", "emission_strength": 2.10,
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
    glass_mat: str = "vidrio_farol_ambar",
    frame_mat: str = "bronce_farol",
    finial_mat: str = "oro_remate",
) -> None:
    """Agrega un farol hexagonal de bronce y vidrio cálido colgando hacia -Z."""
    x0, y0, z_top = hang_top.x, hang_top.y, hang_top.z
    z_cap_top = z_top - rod_len

    # Varilla / cadena de suspensión
    sb.add_tube(
        [Vector((x0, y0, z_top)), Vector((x0, y0, z_cap_top + 0.02 * scale))],
        [0.011 * scale, 0.010 * scale],
        radial_segments=5,
        default_mat=frame_mat,
    )

    # Capucha hexagonal
    cap_prof = [
        (0.016 * scale, z_cap_top + 0.04 * scale),
        (0.056 * scale, z_cap_top - 0.02 * scale),
        (0.165 * scale, z_cap_top - 0.11 * scale),
        (0.215 * scale, z_cap_top - 0.16 * scale),
        (0.165 * scale, z_cap_top - 0.18 * scale),
    ]
    sb.add_lathe(
        cap_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: finial_mat if i == 0 else frame_mat,
        smooth=False,
    )

    # Núcleo luminoso hexagonal
    z_glass_top = z_cap_top - 0.18 * scale
    z_glass_bot = z_cap_top - 0.46 * scale
    sb.add_lathe(
        [(0.100 * scale, z_glass_bot), (0.148 * scale, z_glass_top)],
        segments=6,
        center=Vector((x0, y0, 0.0)),
        default_mat=glass_mat,
        smooth=False,
    )

    # 6 nervaduras metálicas en las aristas
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [
                Vector((x0 + ca * 0.112 * scale, y0 + sa * 0.112 * scale, z_glass_bot - 0.01 * scale)),
                Vector((x0 + ca * 0.164 * scale, y0 + sa * 0.164 * scale, z_glass_top + 0.01 * scale)),
            ],
            [0.010 * scale, 0.011 * scale],
            radial_segments=4,
            default_mat=frame_mat,
        )

    # Base y perilla de oro
    bot_prof = [
        (0.014 * scale, z_glass_bot - 0.10 * scale),
        (0.045 * scale, z_glass_bot - 0.05 * scale),
        (0.125 * scale, z_glass_bot - 0.01 * scale),
        (0.102 * scale, z_glass_bot + 0.01 * scale),
    ]
    sb.add_lathe(
        bot_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: finial_mat if i == 0 else frame_mat,
        smooth=False,
    )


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
    """Agrega un paño de lona/terciopelo con cara exterior e interior."""
    oh = out_hint.normalized()
    v0, v1, v2, v3 = sb.new_vert(p0), sb.new_vert(p1), sb.new_vert(p2), sb.new_vert(p3)
    sb.add_face((v0, v1, v2, v3), mat_name=mat_outer, smooth=smooth, is_solid=False, up_hint=oh)
    off = oh * (-thickness)
    i0, i1, i2, i3 = sb.new_vert(p0 + off), sb.new_vert(p1 + off), sb.new_vert(p2 + off), sb.new_vert(p3 + off)
    sb.add_face((i3, i2, i1, i0), mat_name=mat_inner, smooth=smooth, is_solid=False, up_hint=oh * -1.0)


def _add_spoked_wheel(
    sb: SculptBuilder,
    center: Vector,
    radius: float,
    tire_width: float,
    spokes: int = 10,
    rim_mat: str = "metal_rojo_tope",
    tire_mat: str = "hierro_caldera",
    hub_mat: str = "bronce_locomotora",
    major_segs: int = 18,
) -> None:
    """Esculpe una rueda ferroviaria con pestaña, llanta, cubo y radios (eje X)."""
    cx, cy, cz = center.x, center.y, center.z
    # Llanta de acero exterior
    sb.add_torus(
        center=center,
        major_r=radius,
        minor_rx=0.055 * (radius / 0.65),
        minor_ry=tire_width * 0.5,
        axis="X",
        major_segs=major_segs,
        minor_segs=6,
        mat_name=tire_mat,
        smooth=True,
    )
    # Aro interior pintado (carmín o bronce)
    sb.add_torus(
        center=center,
        major_r=radius * 0.88,
        minor_rx=0.042 * (radius / 0.65),
        minor_ry=tire_width * 0.40,
        axis="X",
        major_segs=major_segs,
        minor_segs=5,
        mat_name=rim_mat,
        smooth=True,
    )
    # Cubo central cilíndrico
    sb.add_tube(
        [Vector((cx - tire_width * 0.65, cy, cz)), Vector((cx + tire_width * 0.65, cy, cz))],
        [radius * 0.24, radius * 0.24],
        radial_segments=8,
        default_mat=hub_mat,
    )
    # Radios radiales
    r_inner = radius * 0.20
    r_outer = radius * 0.86
    spoke_r = max(0.014, 0.022 * (radius / 0.65))
    for k in range(spokes):
        ang = (2.0 * math.pi * k) / spokes
        dy = math.cos(ang)
        dz = math.sin(ang)
        sb.add_tube(
            [
                Vector((cx, cy + dy * r_inner, cz + dz * r_inner)),
                Vector((cx, cy + dy * r_outer, cz + dz * r_outer)),
            ],
            [spoke_r * 1.15, spoke_r * 0.88],
            radial_segments=4,
            default_mat=rim_mat,
        )


def _add_horiz_lathe_y(
    sb: SculptBuilder,
    profile: Sequence[Tuple[float, float]],
    segments: int = 16,
    center: Vector = Vector((0.0, 0.0, 0.0)),
    mat_fn: Optional[Callable[[int, float], str]] = None,
    default_mat: str = "metal_amarillo_locomotora",
    smooth: bool = True,
    cap_start: bool = True,
    cap_end: bool = True,
) -> None:
    """Revoluciona un perfil `(radio, y)` alrededor del eje Y (ideal para calderas y lentes)."""
    segs = max(6, int(segments))
    rings: List[List] = []
    for rad, y in profile:
        ring = []
        for j in range(segs):
            th = (2.0 * math.pi * j) / segs
            r = max(0.001, float(rad))
            ring.append(sb.new_vert(center + Vector((math.cos(th) * r, y, math.sin(th) * r))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        for j in range(segs):
            jn = (j + 1) % segs
            th_mid = (2.0 * math.pi * (j + 0.5)) / segs
            mname = default_mat if mat_fn is None else mat_fn(i, th_mid)
            sb.add_face(
                (rings[i][j], rings[i + 1][j], rings[i + 1][jn], rings[i][jn]),
                mat_name=mname,
                smooth=smooth,
                is_solid=True,
            )
    if cap_start and profile[0][0] > 0.002:
        c0 = sb.new_vert(center + Vector((0.0, profile[0][1], 0.0)))
        m0 = default_mat if mat_fn is None else mat_fn(0, 0.0)
        for j in range(segs):
            jn = (j + 1) % segs
            sb.add_face((c0, rings[0][j], rings[0][jn]), mat_name=m0, smooth=False, is_solid=True)
    if cap_end and profile[-1][0] > 0.002:
        c1 = sb.new_vert(center + Vector((0.0, profile[-1][1], 0.0)))
        m1 = default_mat if mat_fn is None else mat_fn(len(profile) - 2, 0.0)
        for j in range(segs):
            jn = (j + 1) % segs
            sb.add_face((c1, rings[-1][jn], rings[-1][j]), mat_name=m1, smooth=False, is_solid=True)


# ---------------------------------------------------------------------------
# 1. locomotora_tren_amarillo (~2.8 x 8.8 x 4.2 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_locomotora_tren_amarillo() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("locomotora_tren_amarillo")

    # Eje longitudinal Y: frente (botavacas y faro) en Y ~ -4.3, cabina en Y ~ +2.6..+4.1
    # Bastidor principal de acero oscuro y viga paragolpes roja
    sb.add_box((0.0, 0.15, 0.92), (1.76, 7.20, 0.24), "hierro_caldera", bevel=0.02)
    sb.add_box((0.0, -3.52, 0.90), (2.28, 0.28, 0.34), "metal_rojo_tope", bevel=0.02)
    # Dos topes circulares frontales de bronce/hierro
    for sx in (-0.72, 0.72):
        _add_horiz_lathe_y(
            sb,
            [(0.11, -3.66), (0.11, -3.80), (0.16, -3.82), (0.16, -3.88)],
            segments=10,
            center=Vector((sx, 0.0, 0.90)),
            mat_fn=lambda i, _th: "bronce_locomotora" if i >= 2 else "hierro_caldera",
            smooth=True,
        )
    # Placa gancho central
    sb.add_box((0.0, -3.72, 0.88), (0.24, 0.16, 0.18), "bronce_locomotora")

    # Botavacas (cowcatcher) escultórico en cuña con barrotes inclinados
    cow_tip = Vector((0.0, -4.42, 0.18))
    # Marco triangular inferior y superior del botavacas
    sb.add_tube(
        [Vector((-1.02, -3.48, 0.22)), cow_tip, Vector((1.02, -3.48, 0.22))],
        [0.048, 0.056, 0.048],
        radial_segments=6,
        default_mat="metal_rojo_tope",
    )
    sb.add_tube(
        [Vector((-1.04, -3.48, 0.76)), Vector((0.0, -3.70, 0.76)), Vector((1.04, -3.48, 0.76))],
        [0.042, 0.046, 0.042],
        radial_segments=6,
        default_mat="hierro_caldera",
    )
    # 11 barrotes del botavacas convergiendo hacia el frente
    for k in range(-5, 6):
        u = k / 5.0
        p_top = Vector((u * 0.96, -3.48 - (1.0 - abs(u)) * 0.20, 0.74))
        p_bot = Vector((u * 0.96, -3.48 - (1.0 - abs(u)) * 0.86, 0.22))
        sb.add_tube([p_top, p_bot], [0.024, 0.024], radial_segments=4, default_mat="hierro_caldera")

    # Pasarelas laterales amarillas con ribete de latón a lo largo de la caldera
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 1.12, -0.50, 1.56), (0.34, 5.20, 0.08), "metal_amarillo_sombra")
        sb.add_box((sx * 1.28, -0.50, 1.56), (0.04, 5.24, 0.10), "laton_caldera")
        # Baranda de latón lateral a lo largo de la caldera
        sb.add_tube(
            [Vector((sx * 0.96, -3.05, 2.28)), Vector((sx * 0.96, 1.85, 2.28))],
            [0.022, 0.022],
            radial_segments=6,
            default_mat="laton_caldera",
        )
        for py in (-2.75, -1.35, 0.05, 1.45):
            sb.add_tube(
                [Vector((sx * 0.82, py, 2.20)), Vector((sx * 0.97, py, 2.28))],
                [0.018, 0.018],
                radial_segments=4,
                default_mat="bronce_locomotora",
            )

    # Cilindros de vapor delanteros a ambos lados (Y = -2.75)
    for sx in (-1.0, 1.0):
        _add_horiz_lathe_y(
            sb,
            [(0.28, -3.26), (0.32, -3.20), (0.32, -2.30), (0.28, -2.24)],
            segments=12,
            center=Vector((sx * 1.06, 0.0, 0.78)),
            mat_fn=lambda i, _th: "bronce_locomotora" if i in (0, 2) else "hierro_caldera",
            smooth=True,
        )

    # Ruedas con radios: 2 ruedas guía delanteras + 2 parejas de grandes ruedas motrices + 1 par trasero
    track_half = 0.86
    # Ruedas delanteras (pilot truck)
    for wy in (-3.05, -2.25):
        for sx in (-1.0, 1.0):
            _add_spoked_wheel(sb, Vector((sx * track_half, wy, 0.42)), radius=0.40, tire_width=0.12, spokes=8, major_segs=14)
        sb.add_tube([Vector((-track_half, wy, 0.42)), Vector((track_half, wy, 0.42))], [0.06, 0.06], radial_segments=6, default_mat="hierro_caldera")

    # 4 grandes ruedas motrices (2 ejes, radio 0.72 m)
    drive_ys = (-0.75, 0.85)
    for wy in drive_ys:
        for sx in (-1.0, 1.0):
            _add_spoked_wheel(sb, Vector((sx * track_half, wy, 0.74)), radius=0.72, tire_width=0.16, spokes=10, major_segs=18)
        sb.add_tube([Vector((-track_half, wy, 0.74)), Vector((track_half, wy, 0.74))], [0.09, 0.09], radial_segments=8, default_mat="hierro_caldera")

    # Par de ruedas traseras bajo cabina
    for sx in (-1.0, 1.0):
        _add_spoked_wheel(sb, Vector((sx * track_half, 2.75, 0.50)), radius=0.48, tire_width=0.14, spokes=8, major_segs=14)
    sb.add_tube([Vector((-track_half, 2.75, 0.50)), Vector((track_half, 2.75, 0.50))], [0.07, 0.07], radial_segments=6, default_mat="hierro_caldera")

    # Bielas horizontales de bronce y acero conectando cilindros y ruedas motrices
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 1.04, 0.05, 0.72), (0.06, 2.05, 0.11), "laton_caldera")
        sb.add_tube(
            [Vector((sx * 1.04, -2.28, 0.78)), Vector((sx * 1.04, 0.85, 0.72))],
            [0.042, 0.048],
            radial_segments=6,
            default_mat="bronce_locomotora",
        )

    # Gran caldera cilíndrica horizontal (amarillo tropical brillante + caja de humos delantera negra + bandas de bronce)
    boiler_z = 2.04
    boiler_profile = [
        (0.20, -3.44),
        (0.68, -3.34),
        (0.84, -3.24),
        (0.84, -2.24),  # Caja de humos en hierro oscuro
        (0.88, -2.20),  # Banda frontal de latón
        (0.88, -2.10),
        (0.86, -2.06),  # Cuerpo principal amarillo brillante
        (0.86, -0.78),
        (0.89, -0.74),  # Banda central de latón 1
        (0.89, -0.64),
        (0.86, -0.60),
        (0.86, 0.68),
        (0.89, 0.72),   # Banda central de latón 2
        (0.89, 0.82),
        (0.86, 0.86),
        (0.86, 1.88),
        (0.90, 1.92),   # Collarín hacia la cabina
        (0.90, 2.02),
    ]
    def _boiler_mat(idx: int, _th: float) -> str:
        if idx <= 2:
            return "hierro_caldera"
        if idx in (3, 4, 7, 8, 11, 12, 15, 16):
            return "laton_caldera"
        return "metal_amarillo_locomotora"

    _add_horiz_lathe_y(
        sb,
        boiler_profile,
        segments=18,
        center=Vector((0.0, 0.0, boiler_z)),
        mat_fn=_boiler_mat,
        smooth=True,
    )
    # Medallón circular de bronce en la puerta frontal de la caja de humos
    _add_horiz_lathe_y(
        sb,
        [(0.28, -3.42), (0.28, -3.47), (0.14, -3.50)],
        segments=12,
        center=Vector((0.0, 0.0, boiler_z)),
        default_mat="oro_campana",
        smooth=True,
    )

    # Gran chimenea acampanada clásica del XIX (diamond/balloon stack) sobre caja de humos
    stack_prof = [
        (0.32, 2.74),
        (0.24, 2.90),
        (0.22, 3.45),
        (0.46, 3.82),
        (0.48, 3.96),
        (0.36, 4.18),
        (0.30, 4.20),
        (0.24, 3.96),
    ]
    sb.add_lathe(
        stack_prof,
        segments=14,
        center=Vector((0.0, -2.72, 0.0)),
        mat_fn=lambda i, _th: "oro_campana" if i in (0, 3, 5) else "hierro_caldera",
        smooth=True,
    )

    # Cúpula de vapor y arenero en bronce y amarillo sobre la caldera
    sb.add_lathe(
        [
            (0.42, 2.76), (0.40, 2.86), (0.36, 3.28),
            (0.32, 3.48), (0.20, 3.60), (0.04, 3.65),
        ],
        segments=14,
        center=Vector((0.0, -0.05, 0.0)),
        mat_fn=lambda i, _th: "bronce_locomotora" if i in (0, 3, 4) else "metal_amarillo_locomotora",
        smooth=True,
    )
    # Silbato de vapor dorado junto a la cúpula
    sb.add_lathe(
        [(0.06, 2.82), (0.05, 3.28), (0.08, 3.36), (0.04, 3.46)],
        segments=8,
        center=Vector((0.28, 0.85, 0.0)),
        default_mat="oro_campana",
        smooth=True,
    )

    # Campana de bronce en horquilla sobre el lomo de la caldera (Y = -1.35)
    for sx in (-1.0, 1.0):
        sb.add_tube(
            [Vector((sx * 0.24, -1.35, 2.80)), Vector((sx * 0.20, -1.35, 3.34))],
            [0.032, 0.026],
            radial_segments=6,
            default_mat="hierro_herraje",
        )
    sb.add_tube(
        [Vector((-0.24, -1.35, 3.34)), Vector((0.24, -1.35, 3.34))],
        [0.026, 0.026],
        radial_segments=6,
        default_mat="bronce_locomotora",
    )
    sb.add_lathe(
        [
            (0.20, 2.94), (0.17, 3.00), (0.12, 3.16),
            (0.09, 3.28), (0.04, 3.34),
        ],
        segments=12,
        center=Vector((0.0, -1.35, 0.0)),
        default_mat="oro_campana",
        smooth=True,
    )

    # Gran faro frontal rectangular/redondo de bronce y vidrio cálido emisivo (kind=6/8)
    sb.add_box((0.0, -3.28, 2.74), (0.58, 0.42, 0.10), "bronce_locomotora")
    sb.add_box((0.0, -3.22, 3.06), (0.52, 0.44, 0.56), "bronce_locomotora", bevel=0.03)
    # Visera y aro circular del faro + lente luminoso emisivo (kind=8)
    _add_horiz_lathe_y(
        sb,
        [(0.23, -3.44), (0.26, -3.54), (0.22, -3.56)],
        segments=14,
        center=Vector((0.0, 0.0, 3.06)),
        default_mat="oro_campana",
        smooth=True,
        cap_start=False,
        cap_end=False,
    )
    sb.add_ellipsoid(
        Vector((0.0, -3.45, 3.06)),
        (0.20, 0.08, 0.20),
        subdiv=1,
        default_mat="vidrio_farol_locomotora_emissive",
    )
    # Chimenea pequeña del faro
    sb.add_lathe(
        [(0.09, 3.34), (0.11, 3.50), (0.15, 3.54), (0.03, 3.60)],
        segments=8,
        center=Vector((0.0, -3.22, 0.0)),
        default_mat="oro_campana",
        smooth=True,
    )

    # Cabina tropical de la locomotora (amarillo brillante, ventanas arqueadas con marco de cedro y techo abovedado)
    cab_y0, cab_y1 = 1.92, 3.92
    cab_ym = 0.5 * (cab_y0 + cab_y1)
    cab_w = 2.48
    # Piso de cabina + faldón inferior
    sb.add_box((0.0, cab_ym, 1.16), (cab_w, 2.08, 0.22), "madera_cabina_cedro", bevel=0.02)
    # Panel frontal de cabina alrededor de la caldera
    sb.add_box((0.0, cab_y0 + 0.08, 2.48), (cab_w - 0.06, 0.14, 2.38), "metal_amarillo_locomotora")
    # Costados inferiores de cabina (cintura amarilla con franja de bronce)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (cab_w * 0.5 - 0.07), cab_ym, 1.72), (0.14, 2.00, 0.96), "metal_amarillo_locomotora")
        sb.add_box((sx * (cab_w * 0.5 + 0.01), cab_ym, 2.18), (0.04, 2.04, 0.08), "laton_caldera")
        # 3 pilares de ventana de cedro por costado
        for py in (cab_y0 + 0.10, cab_ym, cab_y1 - 0.10):
            sb.add_box((sx * (cab_w * 0.5 - 0.07), py, 2.86), (0.14, 0.14, 1.38), "madera_cabina_cedro")
        # Dintel superior de ventana
        sb.add_box((sx * (cab_w * 0.5 - 0.07), cab_ym, 3.52), (0.16, 2.02, 0.18), "metal_amarillo_sombra")
        # Peldaños de acceso traseros
        for step_i in range(2):
            sb.add_box((sx * (cab_w * 0.5 + 0.04), cab_y1 - 0.22, 0.72 - step_i * 0.28), (0.28, 0.42, 0.05), "hierro_herraje")
        # Pasamanos vertical de bronce junto a la puerta
        sb.add_tube(
            [Vector((sx * (cab_w * 0.5 + 0.05), cab_y1 - 0.04, 1.25)), Vector((sx * (cab_w * 0.5 + 0.05), cab_y1 - 0.04, 2.85))],
            [0.022, 0.022],
            radial_segments=6,
            default_mat="laton_caldera",
        )

    # Interior visible: fogón con brasa cálida emisiva (kind=8) y palancas de bronce
    sb.add_box((0.0, cab_y0 + 0.28, 1.62), (0.84, 0.34, 0.74), "hierro_caldera")
    sb.add_ellipsoid(Vector((0.0, cab_y0 + 0.45, 1.62)), (0.24, 0.06, 0.22), subdiv=1, default_mat="vidrio_farol_brasa_emissive")
    sb.add_tube(
        [Vector((0.46, cab_y0 + 0.55, 1.25)), Vector((0.46, cab_y0 + 0.78, 2.20))],
        [0.022, 0.022],
        radial_segments=5,
        default_mat="oro_campana",
    )

    # Techo abovedado de cabina con alero amplio caribeño y linternón superior
    roof_segs = 8
    r_w = cab_w + 0.44
    r_y0, r_y1 = cab_y0 - 0.26, cab_y1 + 0.44
    for i in range(roof_segs):
        u0 = i / roof_segs - 0.5
        u1 = (i + 1) / roof_segs - 0.5
        um = 0.5 * (u0 + u1)
        ang = -um * 0.78
        rx = um * r_w
        rz = 3.62 + 0.30 * math.cos(um * math.pi)
        sb.add_box(
            (rx, 0.5 * (r_y0 + r_y1), rz),
            (r_w / roof_segs + 0.05, r_y1 - r_y0, 0.09),
            "metal_rojo_tope" if i in (0, roof_segs - 1) else "metal_amarillo_sombra",
            rot=(0.0, ang, 0.0),
        )
    # Remate central del techo (ventilador / lucernario)
    sb.add_box((0.0, cab_ym, 3.98), (0.96, 1.24, 0.18), "madera_cabina_cedro")
    sb.add_box((0.0, cab_ym, 4.10), (1.12, 1.40, 0.07), "bronce_locomotora")

    return sb, True


# ---------------------------------------------------------------------------
# 2. estacion_anden_madera (~7.4 x 3.6 x 4.4 m, frente abierto en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_estacion_anden_madera() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("estacion_anden_madera")

    plat_w, plat_d, plat_h = 7.20, 3.40, 0.42
    # Zócalo de piedra y ladrillo del andén
    sb.add_box((0.0, 0.0, plat_h * 0.5 - 0.03), (plat_w, plat_d, plat_h - 0.06), "piedra_anden_base", bevel=0.02)
    sb.add_box((0.0, -plat_d * 0.5 + 0.06, plat_h - 0.06), (plat_w + 0.06, 0.16, 0.12), "ladrillo_anden")
    # Entablado de roble sobre el andén (tablas moduladas)
    sb.add_box((0.0, 0.0, plat_h + 0.03), (plat_w + 0.08, plat_d + 0.08, 0.08), "madera_anden_roble", bevel=0.015)

    # 8 columnas de madera torneada (4 al frente y 4 atrás) con zócalo de piedra y ménsulas caladas
    col_xs = (-3.25, -1.08, 1.08, 3.25)
    col_ys = (-1.36, 1.36)
    eave_z = 3.10
    for cx in col_xs:
        for cy in col_ys:
            sb.add_box((cx, cy, plat_h + 0.18), (0.24, 0.24, 0.24), "piedra_anden_base")
            sb.add_lathe(
                [
                    (0.105, plat_h + 0.30), (0.090, plat_h + 0.44),
                    (0.082, eave_z - 0.30), (0.105, eave_z - 0.16),
                    (0.095, eave_z),
                ],
                segments=8,
                center=Vector((cx, cy, 0.0)),
                mat_fn=lambda i, _th: "bronce_reloj_estacion" if i == 3 else "madera_cedro_oscura",
                smooth=True,
            )
            # Ménsulas diagonales en X hacia la viga de alero
            for sx in (-1.0, 1.0):
                if (cx < -3.0 and sx < 0) or (cx > 3.0 and sx > 0):
                    continue
                sb.add_tube(
                    [Vector((cx, cy, eave_z - 0.62)), Vector((cx + sx * 0.46, cy, eave_z - 0.08))],
                    [0.034, 0.034],
                    radial_segments=5,
                    default_mat="madera_cedro_oscura",
                )

    # Vigas de amarre longitudinales y 4 cerchas triangulares del pabellón
    for cy in col_ys:
        sb.add_box((0.0, cy, eave_z - 0.04), (plat_w + 0.24, 0.16, 0.16), "madera_cedro_oscura")
    ridge_z = 4.22
    for cx in col_xs:
        # Tirante transversal
        sb.add_box((cx, 0.0, eave_z - 0.02), (0.14, 2.92, 0.14), "madera_cedro_oscura")
        # Pendolón central y pares de la cercha
        sb.add_box((cx, 0.0, 0.5 * (eave_z + ridge_z)), (0.12, 0.12, ridge_z - eave_z), "madera_cedro_oscura")
        for sy in (-1.0, 1.0):
            sb.add_tube(
                [Vector((cx, sy * 1.68, eave_z - 0.12)), Vector((cx, 0.0, ridge_z))],
                [0.055, 0.055],
                radial_segments=5,
                default_mat="madera_cedro_oscura",
            )
    # Viga cumbrera longitudinal
    sb.add_box((0.0, 0.0, ridge_z), (plat_w + 0.68, 0.14, 0.16), "madera_cedro_oscura")

    # Techo a dos aguas de zinc corrugado (con nervaduras visibles!) + aleros amplios
    roof_w = plat_w + 0.72
    slope_len = 2.16
    slope_ang = math.atan2(ridge_z - (eave_z - 0.16), 1.88)
    for sy in (-1.0, 1.0):
        yc = sy * 0.96
        zc = 0.5 * (ridge_z + (eave_z - 0.16)) + 0.05
        sb.add_box(
            (0.0, yc, zc),
            (roof_w, slope_len, 0.07),
            "metal_zinc_corrugado",
            rot=(-sy * slope_ang, 0.0, 0.0),
        )
        # Costillas corrugadas cada 0.58 m
        n_ribs = 13
        for r_i in range(n_ribs):
            rx = -roof_w * 0.47 + (roof_w * 0.94) * (r_i / (n_ribs - 1))
            sb.add_box(
                (rx, yc, zc + 0.045),
                (0.055, slope_len + 0.02, 0.04),
                "hierro_herraje" if r_i % 3 == 0 else "metal_zinc_corrugado",
                rot=(-sy * slope_ang, 0.0, 0.0),
            )
        # Cenefa calada caribeña bajo el alero frontal y trasero
        sb.add_box((0.0, sy * 1.86, eave_z - 0.24), (roof_w, 0.045, 0.20), "estuco_cenefa_crema")
        # Picos festoneados de la cenefa
        for d_i in range(15):
            dx = -roof_w * 0.46 + (roof_w * 0.92) * (d_i / 14.0)
            sb.add_box((dx, sy * 1.87, eave_z - 0.37), (0.14, 0.04, 0.10), "estuco_cenefa_crema", rot=(0.0, math.pi * 0.25, 0.0))

    # Cumbrera metálica y dos pináculos dorados en los extremos del techo
    sb.add_box((0.0, 0.0, ridge_z + 0.12), (roof_w + 0.06, 0.22, 0.10), "bronce_reloj_estacion")
    for sx in (-1.0, 1.0):
        sb.add_lathe(
            [(0.06, ridge_z + 0.14), (0.04, ridge_z + 0.38), (0.07, ridge_z + 0.46), (0.015, ridge_z + 0.62)],
            segments=8,
            center=Vector((sx * (roof_w * 0.5 - 0.08), 0.0, 0.0)),
            default_mat="oro_remate",
            smooth=True,
        )

    # Baranda trasera de madera calada (fondo +Y) dejando frente y extremos abiertos
    sb.add_box((0.0, 1.36, plat_h + 0.92), (plat_w - 0.50, 0.10, 0.08), "madera_banca_espera")
    sb.add_box((0.0, 1.36, plat_h + 0.22), (plat_w - 0.50, 0.08, 0.07), "madera_cedro_oscura")
    for b_i in range(17):
        bx = -3.05 + 6.10 * (b_i / 16.0)
        if any(abs(bx - cx) < 0.22 for cx in col_xs):
            continue
        sb.add_box((bx, 1.36, plat_h + 0.57), (0.055, 0.055, 0.68), "madera_banca_espera")

    # Banca larga de espera de madera y hierro forjado sobre el andén
    bench_y = 0.62
    bench_z = plat_h + 0.04
    for bx in (-1.65, 0.0, 1.65):
        # Patas curvadas de hierro
        sb.add_box((bx, bench_y - 0.22, bench_z + 0.22), (0.07, 0.08, 0.44), "hierro_herraje")
        sb.add_box((bx, bench_y + 0.22, bench_z + 0.48), (0.07, 0.08, 0.96), "hierro_herraje")
        sb.add_box((bx, bench_y, bench_z + 0.42), (0.07, 0.56, 0.06), "hierro_herraje")
        # Apoyabrazos
        sb.add_box((bx, bench_y - 0.02, bench_z + 0.64), (0.08, 0.52, 0.05), "madera_banca_espera")
    # 3 listones de asiento y 3 de respaldo
    for s_i in range(3):
        sb.add_box((0.0, bench_y - 0.18 + s_i * 0.17, bench_z + 0.47), (3.64, 0.13, 0.045), "madera_banca_espera")
        sb.add_box((0.0, bench_y + 0.24, bench_z + 0.62 + s_i * 0.16), (3.64, 0.045, 0.12), "madera_banca_espera")

    # Reloj monumental de estación en bronce (kind=6) centrado bajo el alero frontal (-Y)
    clock_c = Vector((0.0, -1.62, 2.52))
    # Soporte superior de hierro/bronce anclado a la viga frontal
    sb.add_box((0.0, -1.50, 2.94), (0.48, 0.36, 0.12), "bronce_reloj_estacion")
    sb.add_tube([Vector((0.0, -1.62, 2.94)), Vector((0.0, -1.62, 2.86))], [0.055, 0.055], radial_segments=8, default_mat="oro_remate")
    # Caja circular moldeada de bronce con bisel dorado
    sb.add_torus(
        center=clock_c,
        major_r=0.38,
        minor_rx=0.065,
        minor_ry=0.11,
        axis="Y",
        major_segs=18,
        minor_segs=6,
        mat_name="bronce_reloj_estacion",
        smooth=True,
    )
    sb.add_torus(
        center=clock_c + Vector((0.0, -0.08, 0.0)),
        major_r=0.36,
        minor_rx=0.032,
        minor_ry=0.032,
        axis="Y",
        major_segs=18,
        minor_segs=5,
        mat_name="oro_remate",
        smooth=True,
    )
    # Esfera crema del reloj (doble cara) + 12 índices horarios y manecillas de bronce/hierro
    _add_horiz_lathe_y(
        sb,
        [(0.34, clock_c.y - 0.075), (0.34, clock_c.y + 0.075)],
        segments=16,
        center=Vector((clock_c.x, 0.0, clock_c.z)),
        default_mat="estuco_esfera_reloj",
        smooth=False,
    )
    for k in range(12):
        ang = (2.0 * math.pi * k) / 12.0
        mx = clock_c.x + math.cos(ang) * 0.27
        mz = clock_c.z + math.sin(ang) * 0.27
        sb.add_box((mx, clock_c.y - 0.082, mz), (0.025, 0.014, 0.055 if k % 3 == 0 else 0.035), "hierro_caldera", rot=(0.0, -ang + math.pi * 0.5, 0.0))
    # Manecillas (las 3:00 — hora mítica del tren amarillo) y perno de oro
    sb.add_box((clock_c.x + 0.09, clock_c.y - 0.090, clock_c.z), (0.20, 0.014, 0.028), "hierro_caldera")
    sb.add_box((clock_c.x, clock_c.y - 0.094, clock_c.z + 0.12), (0.024, 0.014, 0.26), "hierro_caldera")
    sb.add_ellipsoid(clock_c + Vector((0.0, -0.096, 0.0)), (0.036, 0.024, 0.036), subdiv=0, default_mat="oro_remate")

    # Dos faroles colgantes de andén (vidrio cálido emisivo kind=8)
    for sx in (-2.18, 2.18):
        _add_hanging_lantern(sb, Vector((sx, -1.36, eave_z - 0.12)), rod_len=0.22, scale=0.82, glass_mat="vidrio_farol_ambar")

    return sb, True


# ---------------------------------------------------------------------------
# 3. carpa_cinematografo (~6.6 x 4.8 x 4.7 m, marquesina y cortinas en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_carpa_cinematografo() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("carpa_cinematografo")

    pole_x, pole_y = 3.04, 2.10
    eave_x, eave_y = 3.30, 2.34
    eave_z = 2.52
    ridge_x, ridge_y, ridge_z = 1.62, 0.14, 4.02

    # Dos mástiles maestros interiores con remates dorados
    for sx in (-1.0, 1.0):
        kx = sx * ridge_x
        sb.add_lathe(
            [
                (0.13, 0.0), (0.12, 0.16), (0.085, 0.24),
                (0.072, 3.98), (0.088, 4.06), (0.036, 4.26), (0.010, 4.62),
            ],
            segments=10,
            center=Vector((kx, ridge_y, 0.0)),
            mat_fn=lambda i, _th: "oro_remate" if i >= 4 else ("bronce_farol" if i == 0 else "madera_cedro_carpa"),
            smooth=True,
        )
        sb.add_ellipsoid(Vector((kx, ridge_y, 4.38)), (0.072, 0.072, 0.072), subdiv=1, default_mat="oro_remate")
    # Cumbrera superior
    sb.add_tube(
        [Vector((-ridge_x - 0.12, ridge_y, ridge_z - 0.04)), Vector((ridge_x + 0.12, ridge_y, ridge_z - 0.04))],
        [0.055, 0.055],
        radial_segments=8,
        default_mat="madera_cedro_carpa",
    )

    # 6 postes perimetrales con base metálica y perilla dorada
    for px, py in (
        (-pole_x, -pole_y), (pole_x, -pole_y),
        (-pole_x, 0.0), (pole_x, 0.0),
        (-pole_x, pole_y), (pole_x, pole_y),
    ):
        sb.add_lathe(
            [(0.09, 0.0), (0.08, 0.16), (0.058, 2.48), (0.074, 2.56), (0.018, 2.80)],
            segments=8,
            center=Vector((px, py, 0.0)),
            mat_fn=lambda i, _th: "hierro_herraje" if i == 0 else ("oro_remate" if i >= 3 else "madera_cedro_carpa"),
            smooth=True,
        )

    # Techo rayado carmín y crema con caída catenaria (24 paños + forro interior)
    stripe_mats = ("estuco_lona_carmin", "estuco_lona_crema")
    perim_pts: List[Tuple[float, float]] = []
    n_front, n_side = 7, 5
    for i in range(n_front):
        perim_pts.append((-eave_x + 2.0 * eave_x * (i / n_front), -eave_y))
    for i in range(n_side):
        perim_pts.append((eave_x, -eave_y + 2.0 * eave_y * (i / n_side)))
    for i in range(n_front):
        perim_pts.append((eave_x - 2.0 * eave_x * (i / n_front), eave_y))
    for i in range(n_side):
        perim_pts.append((-eave_x, eave_y - 2.0 * eave_y * (i / n_side)))

    n_p = len(perim_pts)
    roof_steps = 5
    roof_grid: List[List[Vector]] = []
    val_pts: List[Vector] = []
    for idx, (ex, ey) in enumerate(perim_pts):
        rx = clamp(ex * 0.52, -ridge_x, ridge_x)
        top_p = Vector((rx, ridge_y, ridge_z))
        eave_p = Vector((ex, ey, eave_z))
        if ey < -eave_y + 0.05 and abs(ex) < 2.2:
            eave_p.z += 0.12 * math.cos((ex / 2.2) * math.pi * 0.5)
        col = []
        for s_i in range(roof_steps):
            u = s_i / (roof_steps - 1)
            p = top_p.lerp(eave_p, u)
            p.z -= 0.22 * math.sin(u * math.pi)
            col.append(p)
        roof_grid.append(col)
        val_pts.append(Vector((eave_p.x, eave_p.y, eave_p.z - (0.22 if idx % 2 == 0 else 0.34))))

    roof_out = [[sb.new_vert(p) for p in col] for col in roof_grid]
    roof_in = [[sb.new_vert(p + Vector((0.0, 0.0, -0.028))) for p in col] for col in roof_grid]
    val_out = [sb.new_vert(p) for p in val_pts]
    val_in = [sb.new_vert(p + Vector((-p.x * 0.008, -p.y * 0.008, 0.0))) for p in val_pts]

    for idx in range(n_p):
        inext = (idx + 1) % n_p
        mat_s = stripe_mats[idx % 2]
        ex0, ey0 = perim_pts[idx]
        ex1, ey1 = perim_pts[inext]
        out_h = Vector(((ex0 + ex1) * 0.5, (ey0 + ey1) * 0.5, 2.2)).normalized()
        for s_i in range(roof_steps - 1):
            sb.add_face((roof_out[idx][s_i], roof_out[inext][s_i], roof_out[inext][s_i + 1], roof_out[idx][s_i + 1]), mat_name=mat_s, smooth=True, is_solid=False, up_hint=out_h)
            sb.add_face((roof_in[idx][s_i + 1], roof_in[inext][s_i + 1], roof_in[inext][s_i], roof_in[idx][s_i]), mat_name="estuco_terciopelo_carmin" if idx % 2 == 0 else "estuco_lona_crema", smooth=True, is_solid=False, up_hint=out_h * -1.0)
        out_v = Vector(((ex0 + ex1) * 0.5, (ey0 + ey1) * 0.5, 0.15)).normalized()
        sb.add_face((roof_out[idx][-1], roof_out[inext][-1], val_out[inext], val_out[idx]), mat_name=mat_s, smooth=False, is_solid=False, up_hint=out_v)
        sb.add_face((val_in[idx], val_in[inext], roof_in[inext][-1], roof_in[idx][-1]), mat_name=mat_s, smooth=False, is_solid=False, up_hint=out_v * -1.0)

    # Paredes trasera y laterales rayadas carmín y crema (doble cara)
    wall_zs = (0.04, 0.90, 1.72, eave_z - 0.04)
    n_back = 6
    b_pts = [
        [Vector((-pole_x + 2.0 * pole_x * (i / n_back), pole_y + 0.05 * math.sin((i / n_back) * math.pi * 3.0) * math.sin((zi / 3.0) * math.pi), wz)) for zi, wz in enumerate(wall_zs)]
        for i in range(n_back + 1)
    ]
    b_out = [[sb.new_vert(p) for p in col] for col in b_pts]
    b_in = [[sb.new_vert(p + Vector((0.0, -0.025, 0.0))) for p in col] for col in b_pts]
    for i in range(n_back):
        mw = stripe_mats[i % 2]
        for zi in range(len(wall_zs) - 1):
            sb.add_face((b_out[i][zi], b_out[i + 1][zi], b_out[i + 1][zi + 1], b_out[i][zi + 1]), mat_name=mw, smooth=True, is_solid=False, up_hint=Vector((0.0, 1.0, 0.0)))
            sb.add_face((b_in[i][zi + 1], b_in[i + 1][zi + 1], b_in[i + 1][zi], b_in[i][zi]), mat_name="estuco_terciopelo_carmin", smooth=True, is_solid=False, up_hint=Vector((0.0, -1.0, 0.0)))

    n_side_w = 4
    for sx in (-1.0, 1.0):
        s_pts = [
            [Vector((sx * pole_x + sx * 0.045 * math.sin((i / n_side_w) * math.pi * 2.0) * math.sin((zi / 3.0) * math.pi), -pole_y + 2.0 * pole_y * (i / n_side_w), wz)) for zi, wz in enumerate(wall_zs)]
            for i in range(n_side_w + 1)
        ]
        s_out = [[sb.new_vert(p) for p in col] for col in s_pts]
        s_in = [[sb.new_vert(p + Vector((-sx * 0.025, 0.0, 0.0))) for p in col] for col in s_pts]
        for i in range(n_side_w):
            mw = stripe_mats[(i + (1 if sx > 0 else 0)) % 2]
            for zi in range(len(wall_zs) - 1):
                sb.add_face((s_out[i][zi], s_out[i + 1][zi], s_out[i + 1][zi + 1], s_out[i][zi + 1]), mat_name=mw, smooth=True, is_solid=False, up_hint=Vector((sx, 0.0, 0.0)))
                sb.add_face((s_in[i][zi + 1], s_in[i + 1][zi + 1], s_in[i + 1][zi], s_in[i][zi]), mat_name="estuco_terciopelo_carmin", smooth=True, is_solid=False, up_hint=Vector((-sx, 0.0, 0.0)))

    # Gran marquesina frontal de cinematógrafo (frontón de madera y bronce + hilera de bombillas cálidas kind=8)
    marq_y = -eave_y - 0.06
    marq_w = 4.40
    marq_z = eave_z + 0.34
    # Tablero principal + marco perimetral de bronce
    sb.add_box((0.0, marq_y, marq_z), (marq_w, 0.16, 0.72), "madera_cedro_oscura", bevel=0.02)
    sb.add_box((0.0, marq_y - 0.08, marq_z), (marq_w - 0.28, 0.04, 0.50), "estuco_lona_crema")
    # Cornisa superior e inferior en bronce
    sb.add_box((0.0, marq_y - 0.03, marq_z + 0.38), (marq_w + 0.18, 0.24, 0.08), "bronce_farol")
    sb.add_box((0.0, marq_y - 0.03, marq_z - 0.38), (marq_w + 0.12, 0.22, 0.08), "bronce_farol")
    # Medallón solar / rosetón cinematográfico en la cresta de la marquesina
    sb.add_torus(center=Vector((0.0, marq_y - 0.02, marq_z + 0.64)), major_r=0.34, minor_rx=0.045, axis="Y", major_segs=16, minor_segs=6, mat_name="oro_remate")
    sb.add_ellipsoid(Vector((0.0, marq_y - 0.04, marq_z + 0.64)), (0.24, 0.06, 0.24), subdiv=1, default_mat="estuco_terciopelo_carmin")
    sb.add_ellipsoid(Vector((0.0, marq_y - 0.09, marq_z + 0.64)), (0.10, 0.05, 0.10), subdiv=0, default_mat="vidrio_farol_marquesina_emissive")

    # 22 bombillas cálidas emisivas (kind=8) enmarcando la marquesina del cinematógrafo
    bulb_y = marq_y - 0.115
    for b_i in range(9):
        bx = -1.92 + 3.84 * (b_i / 8.0)
        for bz in (marq_z + 0.29, marq_z - 0.29):
            sb.add_ellipsoid(Vector((bx, bulb_y, bz)), (0.042, 0.048, 0.042), subdiv=0, default_mat="vidrio_farol_marquesina_emissive")
    for sx in (-1.0, 1.0):
        for bz in (marq_z - 0.10, marq_z + 0.10):
            sb.add_ellipsoid(Vector((sx * 2.04, bulb_y, bz)), (0.042, 0.048, 0.042), subdiv=0, default_mat="vidrio_farol_marquesina_emissive")

    # Dos cortinas teatrales de terciopelo carmín drapeadas y recogidas con cordones de oro (acceso abierto)
    for sx in (-1.0, 1.0):
        c_rows = []
        for zi in range(5):
            u = zi / 4.0
            wz = 0.04 + u * (eave_z - 0.10)
            pinch = 1.0 - 0.56 * math.exp(-((u - 0.46) / 0.24) ** 2)
            x_out = sx * (pole_x - 0.04)
            x_in = sx * (pole_x - 1.18 * pinch)
            y_bow = -pole_y - 0.10 * math.sin(u * math.pi)
            c_rows.append((
                Vector((x_out, -pole_y, wz)),
                Vector(((x_out + x_in) * 0.5, y_bow, wz)),
                Vector((x_in, -pole_y - 0.04, wz)),
            ))
        for zi in range(4):
            r0, r1 = c_rows[zi], c_rows[zi + 1]
            _add_double_quad(sb, r0[0], r0[1], r1[1], r1[0], "estuco_terciopelo_carmin", "estuco_terciopelo_carmin", Vector((0.0, -1.0, 0.0)), thickness=0.022)
            _add_double_quad(sb, r0[1], r0[2], r1[2], r1[1], "estuco_lona_carmin", "estuco_terciopelo_carmin", Vector((0.0, -1.0, 0.0)), thickness=0.022)
        # Cordón dorado con borla recogiendo cada cortina
        sb.add_torus(center=Vector((sx * (pole_x - 0.28), -pole_y - 0.04, 1.14)), major_r=0.24, minor_rx=0.026, axis="Z", major_segs=12, minor_segs=5, mat_name="oro_remate")
        sb.add_ellipsoid(Vector((sx * (pole_x - 0.50), -pole_y - 0.08, 1.02)), (0.045, 0.045, 0.085), subdiv=0, default_mat="oro_remate")

    # Dos faroles colgantes flanqueando la entrada del cinematógrafo
    for sx in (-2.38, 2.38):
        _add_hanging_lantern(sb, Vector((sx, -pole_y - 0.12, eave_z - 0.08)), rod_len=0.18, scale=0.80, glass_mat="vidrio_farol_ambar")

    # Taquilla interior / pantalla de tela luminosa al fondo (sugiere el cine en el interior)
    sb.add_box((0.0, pole_y - 0.28, 1.56), (3.40, 0.08, 1.92), "madera_cedro_oscura")
    sb.add_box((0.0, pole_y - 0.33, 1.58), (3.08, 0.04, 1.62), "estuco_lona_crema")

    return sb, True


# ---------------------------------------------------------------------------
# 4. proyector_manivela_cine (~1.2 x 1.5 x 2.15 m, lente hacia -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_proyector_manivela_cine() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("proyector_manivela_cine")

    # Trípode robusto de caoba con herrajes y puntas de bronce (altura plato = 1.24 m)
    head_z = 1.24
    leg_r_bot = 0.56
    leg_r_top = 0.16
    for k in range(3):
        ang = (2.0 * math.pi * k) / 3.0 + math.pi / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        p_bot = Vector((ca * leg_r_bot, sa * leg_r_bot, 0.08))
        p_top = Vector((ca * leg_r_top, sa * leg_r_top, head_z - 0.02))
        # Doble larguero paralelo clásico de trípode de cine
        perp = Vector((-sa, ca, 0.0))
        for side in (-1.0, 1.0):
            sb.add_tube(
                [p_bot + perp * (side * 0.020), p_top + perp * (side * 0.044)],
                [0.020, 0.024],
                radial_segments=5,
                default_mat="madera_tripode_caoba",
            )
        # Regatón cónico de bronce en el pie
        sb.add_lathe(
            [(0.012, 0.0), (0.036, 0.08), (0.040, 0.16)],
            segments=8,
            center=Vector((ca * leg_r_bot, sa * leg_r_bot, 0.0)),
            default_mat="bronce_proyector",
            smooth=True,
        )
        # Tirante radial al aro separador central
        p_mid = p_bot.lerp(p_top, 0.48)
        sb.add_tube([Vector((0.0, 0.0, 0.64)), p_mid], [0.016, 0.016], radial_segments=5, default_mat="bronce_proyector")

    # Anillo y corona central del trípode
    sb.add_lathe(
        [(0.08, 0.59), (0.10, 0.64), (0.08, 0.69)],
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="laton_engranaje",
        smooth=True,
    )
    sb.add_lathe(
        [(0.22, head_z - 0.06), (0.24, head_z), (0.20, head_z + 0.05)],
        segments=14,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="bronce_proyector",
        smooth=True,
    )

    # Plataforma deslizante de caoba y bronce sobre el trípode
    sb.add_box((0.0, 0.02, head_z + 0.08), (0.40, 0.86, 0.07), "madera_tripode_caoba", bevel=0.015)
    sb.add_box((0.0, 0.02, head_z + 0.12), (0.36, 0.80, 0.03), "bronce_proyector")

    # Linterna / cámara de lámpara trasera de bronce con chimenea de ventilación
    lamp_y = 0.24
    lamp_z = head_z + 0.34
    sb.add_box((0.0, lamp_y, lamp_z), (0.30, 0.36, 0.38), "bronce_proyector", bevel=0.02)
    # Rejillas de ventilación laterales
    for sx in (-1.0, 1.0):
        for r_i in range(3):
            sb.add_box((sx * 0.155, lamp_y, lamp_z - 0.08 + r_i * 0.08), (0.016, 0.22, 0.024), "hierro_herraje")
    # Chimenea coronada de la linterna de arco
    sb.add_lathe(
        [
            (0.11, lamp_z + 0.18), (0.095, lamp_z + 0.34),
            (0.145, lamp_z + 0.39), (0.120, lamp_z + 0.44),
            (0.055, lamp_z + 0.48), (0.018, lamp_z + 0.52),
        ],
        segments=12,
        center=Vector((0.0, lamp_y, 0.0)),
        mat_fn=lambda i, _th: "oro_remate" if i >= 2 else "hierro_caldera",
        smooth=True,
    )
    # Brillo cálido interior de la lámpara visible por la mirilla trasera
    sb.add_ellipsoid(Vector((0.0, lamp_y + 0.185, lamp_z)), (0.065, 0.022, 0.065), subdiv=0, default_mat="vidrio_farol_lente_cine_emissive")

    # Cuerpo mecánico delantero (mecanismo de cruz de Malta, compuerta y engranajes de latón)
    mech_y = -0.14
    mech_z = head_z + 0.34
    sb.add_box((0.0, mech_y, mech_z), (0.24, 0.34, 0.34), "hierro_caldera", bevel=0.015)
    # Engranajes de latón en el flanco derecho (+X)
    for gy, gz, gr in ((mech_y + 0.04, mech_z + 0.06, 0.095), (mech_y - 0.08, mech_z - 0.05, 0.070)):
        sb.add_torus(center=Vector((0.14, gy, gz)), major_r=gr, minor_rx=0.018, axis="X", major_segs=14, minor_segs=5, mat_name="laton_engranaje")
        sb.add_tube([Vector((0.11, gy, gz)), Vector((0.16, gy, gz))], [gr * 0.4, gr * 0.4], radial_segments=8, default_mat="bronce_proyector")

    # Manivela lateral de bronce con empuñadura torneada de caoba (+X)
    crank_y, crank_z = mech_y + 0.04, mech_z - 0.02
    sb.add_tube([Vector((0.12, crank_y, crank_z)), Vector((0.26, crank_y, crank_z))], [0.022, 0.022], radial_segments=6, default_mat="bronce_proyector")
    sb.add_tube([Vector((0.26, crank_y, crank_z)), Vector((0.26, crank_y - 0.16, crank_z - 0.14))], [0.020, 0.018], radial_segments=6, default_mat="laton_engranaje")
    sb.add_tube([Vector((0.26, crank_y - 0.16, crank_z - 0.14)), Vector((0.40, crank_y - 0.16, crank_z - 0.14))], [0.026, 0.032], radial_segments=8, default_mat="madera_tripode_caoba")

    # Brazos y carretes gemelos de película (superior e inferior) con radios de latón y rollo de celuloide
    reel_specs = [
        (Vector((0.0, -0.06, head_z + 0.78)), 0.25),   # Carrete superior
        (Vector((0.0, -0.32, head_z - 0.14)), 0.22),   # Carrete inferior recogedor
    ]
    for r_c, r_rad in reel_specs:
        # Brazo soporte de bronce desde el mecanismo
        sb.add_tube([Vector((-0.09, mech_y, mech_z)), Vector((-0.09, r_c.y, r_c.z))], [0.024, 0.022], radial_segments=6, default_mat="bronce_proyector")
        # Eje y rollo oscuro de celuloide
        sb.add_tube([Vector((-0.08, r_c.y, r_c.z)), Vector((0.08, r_c.y, r_c.z))], [r_rad * 0.68, r_rad * 0.68], radial_segments=14, default_mat="hierro_pelicula")
        # Dos bridas metálicas con 6 radios en cada carrete
        for sx in (-0.07, 0.07):
            sb.add_torus(center=Vector((sx, r_c.y, r_c.z)), major_r=r_rad, minor_rx=0.016, axis="X", major_segs=16, minor_segs=5, mat_name="laton_engranaje")
            for sp in range(6):
                ang = (2.0 * math.pi * sp) / 6.0
                sb.add_tube(
                    [Vector((sx, r_c.y, r_c.z)), Vector((sx, r_c.y + math.cos(ang) * r_rad, r_c.z + math.sin(ang) * r_rad))],
                    [0.012, 0.010],
                    radial_segments=4,
                    default_mat="bronce_proyector",
                )
    # Cinta de película recorriendo desde el carrete superior hacia la compuerta y el carrete inferior
    film_pts = [
        Vector((0.0, -0.22, head_z + 0.68)),
        Vector((0.0, -0.24, mech_z + 0.10)),
        Vector((0.0, -0.24, mech_z - 0.10)),
        Vector((0.0, -0.36, head_z - 0.02)),
    ]
    sb.add_tube(film_pts, [0.028] * 4, radial_segments=4, scale_xy=(1.4, 0.18), default_mat="hierro_pelicula")

    # Cañón óptico telescópico de latón apuntando hacia -Y (+Z glTF)
    lens_z = mech_z + 0.02
    _add_horiz_lathe_y(
        sb,
        [
            (0.115, -0.31), (0.115, -0.44),
            (0.095, -0.45), (0.095, -0.62),
            (0.112, -0.64), (0.112, -0.70),
            (0.088, -0.71),
        ],
        segments=14,
        center=Vector((0.0, 0.0, lens_z)),
        mat_fn=lambda i, _th: "oro_remate" if i in (0, 4) else "bronce_proyector",
        smooth=True,
    )
    # Lente condensadora luminosa + cono corto de luz proyectada emisiva (kind=8)
    sb.add_ellipsoid(Vector((0.0, -0.71, lens_z)), (0.082, 0.036, 0.082), subdiv=1, default_mat="vidrio_farol_lente_cine_emissive")
    _add_horiz_lathe_y(
        sb,
        [(0.078, -0.72), (0.21, -1.10)],
        segments=12,
        center=Vector((0.0, 0.0, lens_z)),
        default_mat="vidrio_farol_lente_cine_emissive",
        smooth=True,
        cap_start=False,
        cap_end=True,
    )

    return sb, True


# ---------------------------------------------------------------------------
# 5. torre_agua_ferrocarril (~3.8 x 3.8 x 7.2 m, surtidor hacia -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_torre_agua_ferrocarril() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("torre_agua_ferrocarril")

    # 4 pilares de mampostería de piedra + caballete elevado de vigas de roble con cruces de San Andrés
    deck_z = 3.20
    leg_bot = 1.46
    leg_top = 1.12
    corners = [(-1.0, -1.0), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)]

    for sx, sy in corners:
        # Pedestal tronco-piramidal de piedra
        sb.add_box((sx * leg_bot, sy * leg_bot, 0.24), (0.58, 0.58, 0.48), "piedra_base_torre", bevel=0.03)
        # Pie derecho inclinado de roble pesado
        sb.add_tube(
            [Vector((sx * leg_bot, sy * leg_bot, 0.44)), Vector((sx * leg_top, sy * leg_top, deck_z))],
            [0.135, 0.125],
            radial_segments=6,
            default_mat="madera_trestle_roble",
        )

    # 2 niveles de traviesas horizontales y arriostramientos en X por las 4 caras
    mid_z = 1.82
    for i in range(4):
        sx0, sy0 = corners[i]
        sx1, sy1 = corners[(i + 1) % 4]
        p_b0 = Vector((sx0 * 1.42, sy0 * 1.42, 0.54))
        p_b1 = Vector((sx1 * 1.42, sy1 * 1.42, 0.54))
        p_m0 = Vector((sx0 * 1.29, sy0 * 1.29, mid_z))
        p_m1 = Vector((sx1 * 1.29, sy1 * 1.29, mid_z))
        p_t0 = Vector((sx0 * leg_top, sy0 * leg_top, deck_z - 0.12))
        p_t1 = Vector((sx1 * leg_top, sy1 * leg_top, deck_z - 0.12))
        # Viga intermedia y viga de coronación
        sb.add_tube([p_m0, p_m1], [0.075, 0.075], radial_segments=4, default_mat="madera_cedro_oscura")
        sb.add_tube([p_t0, p_t1], [0.095, 0.095], radial_segments=4, default_mat="madera_cedro_oscura")
        # Diagonales en cruz inferior y superior
        sb.add_tube([p_b0, p_m1], [0.050, 0.050], radial_segments=4, default_mat="madera_trestle_roble")
        sb.add_tube([p_b1, p_m0], [0.050, 0.050], radial_segments=4, default_mat="madera_trestle_roble")
        sb.add_tube([p_m0, p_t1], [0.050, 0.050], radial_segments=4, default_mat="madera_trestle_roble")
        sb.add_tube([p_m1, p_t0], [0.050, 0.050], radial_segments=4, default_mat="madera_trestle_roble")

    # Columna central aislada (tubería de alimentación vertical de hierro)
    sb.add_lathe(
        [(0.24, 0.0), (0.20, 0.35), (0.16, deck_z + 0.15)],
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "piedra_base_torre" if i == 0 else "hierro_caldera",
        smooth=True,
    )

    # Plataforma octogonal de vigas de madera bajo la cuba
    sb.add_lathe(
        [(1.74, deck_z - 0.02), (1.78, deck_z + 0.16), (1.72, deck_z + 0.22)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="madera_cedro_oscura",
        smooth=False,
    )

    # Gran tanque cilíndrico de duelas de madera (Z = 3.40 .. 5.85 m, radio 1.44 m)
    tank_z0, tank_z1 = deck_z + 0.20, deck_z + 2.66
    tank_r = 1.44
    sb.add_lathe(
        [(tank_r * 1.01, tank_z0), (tank_r, 0.5 * (tank_z0 + tank_z1)), (tank_r * 0.99, tank_z1)],
        segments=18,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="madera_duela_tanque",
        smooth=False,
    )
    # 5 zunchos / aros tensores de hierro forjado con tensores laterales
    for h_i in range(5):
        hz = tank_z0 + 0.24 + h_i * 0.52
        sb.add_torus(
            center=Vector((0.0, 0.0, hz)),
            major_r=tank_r + 0.022,
            minor_rx=0.024,
            minor_ry=0.036,
            axis="Z",
            major_segs=18,
            minor_segs=5,
            mat_name="hierro_fleje_torre",
            smooth=False,
        )
        # Tensor de hierro en costado +X
        sb.add_box((tank_r + 0.06, 0.0, hz), (0.08, 0.14, 0.07), "bronce_surtidor")

    # Techo cónico sobresaliente de tejas/cedro con alero y pináculo de bronce
    roof_z0 = tank_z1 - 0.06
    roof_z1 = tank_z1 + 1.32
    sb.add_lathe(
        [
            (1.86, roof_z0),
            (1.90, roof_z0 + 0.08),
            (1.22, roof_z0 + 0.62),
            (0.46, roof_z1 - 0.18),
            (0.14, roof_z1),
            (0.06, roof_z1 + 0.18),
            (0.09, roof_z1 + 0.28),
            (0.015, roof_z1 + 0.48),
        ],
        segments=16,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_remate" if i >= 4 else ("madera_cedro_oscura" if i == 0 else "teja_techo_torre"),
        smooth=False,
    )

    # Escalera de madera lateral en el flanco +X (subiendo hasta la plataforma y el tanque)
    lad_x = 1.56
    for sy in (-0.20, 0.20):
        sb.add_tube(
            [Vector((lad_x + 0.18, sy, 0.02)), Vector((lad_x - 0.08, sy, tank_z1 - 0.20))],
            [0.032, 0.030],
            radial_segments=5,
            default_mat="madera_cedro_oscura",
        )
    for r_i in range(14):
        u = (r_i + 0.5) / 14.0
        rx = (lad_x + 0.18) * (1.0 - u) + (lad_x - 0.08) * u
        rz = 0.28 + u * (tank_z1 - 0.58)
        sb.add_tube([Vector((rx, -0.20, rz)), Vector((rx, 0.20, rz))], [0.018, 0.018], radial_segments=4, default_mat="madera_trestle_roble")

    # Gran surtidor articulado de bronce y latón orientado hacia la vía (-Y / +Z glTF) (kind=6)
    spout_z = tank_z0 + 0.56
    # Brida de válvula en el tanque
    _add_horiz_lathe_y(
        sb,
        [(0.24, -tank_r + 0.04), (0.24, -tank_r - 0.10), (0.17, -tank_r - 0.12), (0.17, -tank_r - 0.34)],
        segments=12,
        center=Vector((0.0, 0.0, spout_z)),
        default_mat="bronce_surtidor",
        smooth=True,
    )
    # Tubo vertedor cónico inclinado hacia abajo/frente con boquilla de latón
    spout_pts = [
        Vector((0.0, -tank_r - 0.28, spout_z)),
        Vector((0.0, -tank_r - 0.88, spout_z - 0.18)),
        Vector((0.0, -tank_r - 1.32, spout_z - 0.46)),
        Vector((0.0, -tank_r - 1.44, spout_z - 0.72)),
    ]
    sb.add_tube(spout_pts, [0.165, 0.145, 0.125, 0.140], radial_segments=10, default_mat="bronce_surtidor")
    # Aro dorado en la boca del surtidor
    sb.add_torus(center=spout_pts[-1], major_r=0.142, minor_rx=0.022, axis="Z", major_segs=12, minor_segs=5, mat_name="oro_remate")
    # Poleas superiores, cadena tensora y contrapeso de hierro
    for sx in (-0.34, 0.34):
        pulley_p = Vector((sx, -tank_r - 0.14, tank_z1 - 0.32))
        sb.add_torus(center=pulley_p, major_r=0.09, minor_rx=0.02, axis="X", major_segs=10, minor_segs=4, mat_name="bronce_surtidor")
        sb.add_tube([pulley_p, Vector((sx * 0.4, -tank_r - 1.18, spout_z - 0.36))], [0.013, 0.013], radial_segments=4, default_mat="hierro_herraje")
        # Contrapeso colgando junto al tanque
        sb.add_tube([pulley_p, Vector((sx, -tank_r - 0.06, deck_z + 0.90))], [0.012, 0.012], radial_segments=4, default_mat="hierro_herraje")
        sb.add_lathe(
            [(0.09, deck_z + 0.56), (0.09, deck_z + 0.92)],
            segments=8,
            center=Vector((sx, -tank_r - 0.06, 0.0)),
            default_mat="hierro_caldera",
            smooth=True,
        )

    # Farol ferroviario de aviso bajo la plataforma (vidrio cálido emisivo kind=8)
    _add_hanging_lantern(sb, Vector((0.0, -1.26, deck_z - 0.12)), rod_len=0.16, scale=0.76, glass_mat="vidrio_farol_ambar")

    return sb, True


# ---------------------------------------------------------------------------
# 6. semaforo_via_ferrea (~2.1 x 1.2 x 6.1 m, señales hacia -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_semaforo_via_ferrea() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("semaforo_via_ferrea")

    # Plinto octogonal de piedra con collar de hierro fundido
    sb.add_lathe(
        [
            (0.56, 0.0), (0.54, 0.24), (0.44, 0.32),
            (0.42, 0.62), (0.30, 0.72), (0.28, 0.84),
        ],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "hierro_semaforo" if i >= 3 else "piedra_pedestal_via",
        smooth=False,
    )

    # Alto mástil metálico troncocónico con anillos atornillados y pináculo de bronce (Z = 0.82 .. 6.08 m)
    mast_prof = [
        (0.145, 0.82), (0.130, 1.95), (0.155, 2.00), (0.128, 2.06),
        (0.112, 3.45), (0.138, 3.50), (0.110, 3.56),
        (0.094, 5.42), (0.125, 5.50), (0.075, 5.64),
        (0.092, 5.76), (0.020, 6.08),
    ]
    sb.add_lathe(
        mast_prof,
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_remate" if i >= 8 else ("bronce_mecanismo" if i in (1, 2, 4, 5) else "hierro_semaforo"),
        smooth=True,
    )

    # Caja mecánica inferior con palanca contrapeso y varilla vertical de mando
    sb.add_box((0.0, -0.20, 1.18), (0.34, 0.22, 0.44), "hierro_herraje", bevel=0.015)
    sb.add_tube([Vector((0.18, -0.20, 1.24)), Vector((0.54, -0.20, 1.48))], [0.022, 0.020], radial_segments=5, default_mat="bronce_mecanismo")
    sb.add_ellipsoid(Vector((0.56, -0.20, 1.50)), (0.085, 0.065, 0.085), subdiv=0, default_mat="hierro_caldera")
    # Varilla vertical de tracción subiendo al cuadrante del brazo
    sb.add_tube([Vector((0.14, -0.14, 1.38)), Vector((0.14, -0.14, 4.92))], [0.016, 0.016], radial_segments=5, default_mat="bronce_mecanismo")

    # Escalera metálica de mantenimiento adosada en el flanco -X con barandilla en lo alto
    lad_x = -0.30
    for sy in (-0.15, 0.15):
        sb.add_tube([Vector((lad_x, sy, 0.24)), Vector((lad_x, sy, 5.20))], [0.022, 0.020], radial_segments=5, default_mat="hierro_herraje")
    for r_i in range(15):
        rz = 0.56 + r_i * 0.30
        sb.add_tube([Vector((lad_x, -0.15, rz)), Vector((lad_x, 0.15, rz))], [0.013, 0.013], radial_segments=4, default_mat="hierro_herraje")
        if r_i % 4 == 2:
            sb.add_tube([Vector((0.0, 0.0, rz)), Vector((lad_x, 0.0, rz))], [0.018, 0.018], radial_segments=4, default_mat="hierro_semaforo")

    # Plataforma superior de servicio alrededor del mástil (Z = 4.24 m)
    plat_z = 4.24
    sb.add_box((-0.18, 0.0, plat_z), (0.96, 0.72, 0.06), "hierro_herraje")
    # Barandilla de la plataforma
    for px, py in ((-0.62, -0.32), (-0.62, 0.32), (0.26, -0.32), (0.26, 0.32)):
        sb.add_tube([Vector((px, py, plat_z)), Vector((px, py, plat_z + 0.78))], [0.018, 0.018], radial_segments=4, default_mat="hierro_semaforo")
    sb.add_tube(
        [
            Vector((-0.62, -0.32, plat_z + 0.78)),
            Vector((0.26, -0.32, plat_z + 0.78)),
            Vector((0.26, 0.32, plat_z + 0.78)),
            Vector((-0.62, 0.32, plat_z + 0.78)),
            Vector((-0.62, -0.32, plat_z + 0.78)),
        ],
        [0.018] * 5,
        radial_segments=4,
        default_mat="bronce_mecanismo",
    )

    # Brazo semafórico pivotado (pintado carmín y franja crema) con cuadrante de lentes y pivote de bronce
    piv_z = 5.04
    piv_y = -0.14
    arm_tilt = math.radians(18.0)  # Ligeramente elevado en ángulo ferroviario expresivo
    # Pivote central de bronce
    _add_horiz_lathe_y(
        sb,
        [(0.13, piv_y + 0.04), (0.13, piv_y - 0.08), (0.08, piv_y - 0.12)],
        segments=12,
        center=Vector((0.0, 0.0, piv_z)),
        default_mat="bronce_mecanismo",
        smooth=True,
    )
    # Aspa principal hacia +X con franja blanca/crema y escote en cola de golondrina
    ca, sa = math.cos(arm_tilt), math.sin(arm_tilt)
    def _arm_pt(dx: float, dz: float) -> Vector:
        return Vector((dx * ca - dz * sa, piv_y - 0.04, piv_z + dx * sa + dz * ca))

    sb.add_box(_arm_pt(0.76, 0.0), (1.36, 0.055, 0.25), "estuco_brazo_rojo", rot=(0.0, -arm_tilt, 0.0), bevel=0.01)
    sb.add_box(_arm_pt(1.06, 0.0), (0.20, 0.062, 0.26), "estuco_brazo_crema", rot=(0.0, -arm_tilt, 0.0))
    # Contrapeso en abanico del brazo hacia -X
    sb.add_box(_arm_pt(-0.30, -0.02), (0.44, 0.06, 0.28), "hierro_herraje", rot=(0.0, -arm_tilt, 0.0))
    sb.add_box(_arm_pt(-0.48, -0.02), (0.14, 0.09, 0.18), "bronce_mecanismo", rot=(0.0, -arm_tilt, 0.0))

    # Doble linterna señalizadora con viseras metálicas y lentes emisivas verde y roja (kind=8)
    lamp_specs = [
        (Vector((0.28, -0.22, 5.26)), "vidrio_farol_verde_emissive"),
        (Vector((0.28, -0.22, 4.74)), "vidrio_farol_rojo_emissive"),
    ]
    for lc, lmat in lamp_specs:
        # Soporte al mástil
        sb.add_tube([Vector((0.0, 0.0, lc.z)), Vector((lc.x, lc.y + 0.12, lc.z))], [0.026, 0.024], radial_segments=5, default_mat="hierro_semaforo")
        # Carcasa de lámpara
        sb.add_box((lc.x, lc.y + 0.06, lc.z), (0.28, 0.28, 0.32), "hierro_caldera", bevel=0.02)
        # Sombrerete superior de la linterna
        sb.add_lathe(
            [(0.11, lc.z + 0.16), (0.13, lc.z + 0.21), (0.04, lc.z + 0.25)],
            segments=8,
            center=Vector((lc.x, lc.y + 0.06, 0.0)),
            default_mat="bronce_mecanismo",
            smooth=True,
        )
        # Visera cilíndrica frontal y lente luminosa emisiva (kind=8)
        _add_horiz_lathe_y(
            sb,
            [(0.125, lc.y - 0.07), (0.135, lc.y - 0.20), (0.118, lc.y - 0.21)],
            segments=12,
            center=Vector((lc.x, 0.0, lc.z)),
            default_mat="hierro_semaforo",
            smooth=True,
            cap_start=False,
            cap_end=False,
        )
        sb.add_ellipsoid(Vector((lc.x, lc.y - 0.09, lc.z)), (0.105, 0.045, 0.105), subdiv=1, default_mat=lmat)

    return sb, True


# ---------------------------------------------------------------------------
# 7. quiosco_flores_amarillas (~4.6 x 4.6 x 4.4 m, frente abierto en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_quiosco_flores_amarillas() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("quiosco_flores_amarillas")

    # Plinto octogonal de piedra y entablado de madera (radio 2.05 m, altura 0.34 m)
    sb.add_lathe(
        [(2.18, 0.0), (2.14, 0.16), (2.06, 0.22), (2.06, 0.30), (2.10, 0.36)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "madera_anden_roble" if i >= 3 else "piedra_pedestal_quiosco",
        smooth=False,
    )
    # Peldaño de acceso frontal (-Y)
    sb.add_box((0.0, -2.18, 0.10), (1.36, 0.42, 0.20), "piedra_pedestal_quiosco", bevel=0.02)

    # 8 columnas torneadas octogonales (frente abierto en el segmento -Y: ángulos entre -112.5° y -67.5°)
    col_r = 1.84
    eave_z = 2.68
    col_pts: List[Vector] = []
    for k in range(8):
        ang = -math.pi * 0.5 + (k + 0.5) * (2.0 * math.pi / 8.0)
        cx = math.cos(ang) * col_r
        cy = math.sin(ang) * col_r
        col_pts.append(Vector((cx, cy, 0.0)))
        sb.add_lathe(
            [
                (0.115, 0.34), (0.105, 0.50), (0.072, 0.58),
                (0.068, 2.38), (0.095, 2.52), (0.082, eave_z),
            ],
            segments=8,
            center=Vector((cx, cy, 0.0)),
            mat_fn=lambda i, _th: "bronce_farol" if i == 4 else "madera_quiosco_clara",
            smooth=True,
        )

    # Barandillas bajas en 7 de los 8 lados (lado 7->0 en -Y queda abierto como entrada)
    for k in range(8):
        kn = (k + 1) % 8
        p0, p1 = col_pts[k], col_pts[kn]
        mid = (p0 + p1) * 0.5
        # Viga superior de alero en los 8 lados
        sb.add_tube(
            [Vector((p0.x, p0.y, eave_z - 0.04)), Vector((p1.x, p1.y, eave_z - 0.04))],
            [0.062, 0.062],
            radial_segments=5,
            default_mat="madera_cedro_oscura",
        )
        # Ménsulas diagonales en las esquinas
        sb.add_tube([Vector((p0.x, p0.y, eave_z - 0.48)), Vector((p0.x * 0.72 + p1.x * 0.28, p0.y * 0.72 + p1.y * 0.28, eave_z - 0.06))], [0.026, 0.026], radial_segments=4, default_mat="madera_quiosco_clara")
        sb.add_tube([Vector((p1.x, p1.y, eave_z - 0.48)), Vector((p1.x * 0.72 + p0.x * 0.28, p1.y * 0.72 + p0.y * 0.28, eave_z - 0.06))], [0.026, 0.026], radial_segments=4, default_mat="madera_quiosco_clara")

        # Omitir barandilla en el tramo frontal (-Y, donde mid.y < -1.5)
        if mid.y < -1.55:
            continue
        sb.add_tube([Vector((p0.x, p0.y, 1.06)), Vector((p1.x, p1.y, 1.06))], [0.042, 0.042], radial_segments=5, default_mat="madera_cedro_oscura")
        sb.add_tube([Vector((p0.x, p0.y, 0.48)), Vector((p1.x, p1.y, 0.48))], [0.032, 0.032], radial_segments=4, default_mat="madera_cedro_oscura")
        # 3 balaustres por tramo
        for b_i in (1, 2, 3):
            bp = p0.lerp(p1, b_i / 4.0)
            sb.add_tube([Vector((bp.x, bp.y, 0.48)), Vector((bp.x, bp.y, 1.06))], [0.022, 0.022], radial_segments=4, default_mat="madera_quiosco_clara")

    # Techo octogonal caribeño en dos niveles con linternón ventilado y remate de oro
    sb.add_lathe(
        [
            (2.38, eave_z - 0.08),
            (2.42, eave_z + 0.02),
            (1.68, eave_z + 0.56),
            (0.92, eave_z + 0.96),
            (0.84, eave_z + 1.00),
            (0.82, eave_z + 1.24),  # Tambor del linternón
            (1.06, eave_z + 1.26),  # Alero superior
            (0.54, eave_z + 1.56),
            (0.12, eave_z + 1.72),
            (0.05, eave_z + 1.88),
            (0.09, eave_z + 1.98),
            (0.015, eave_z + 2.18),
        ],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: (
            "oro_remate" if i >= 8
            else ("madera_cedro_oscura" if i in (0, 4, 5) else "teja_techo_quiosco")
        ),
        smooth=False,
    )

    # Mesa octagonal central de madera con gran ramo de flores amarillas
    sb.add_lathe(
        [(0.38, 0.36), (0.16, 0.48), (0.12, 0.98), (0.64, 1.04), (0.64, 1.12)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="madera_cedro_oscura",
        smooth=False,
    )
    # Jarrón de bronce en la mesa central
    sb.add_lathe(
        [(0.14, 1.12), (0.22, 1.28), (0.13, 1.48), (0.18, 1.56)],
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="bronce_farol",
        smooth=True,
    )

    # Guirnaldas y cascadas exuberantes de flores amarillas de Macondo y hojas tropicales (kind=7)
    def _add_blossom_cluster(center: Vector, rad: float, seed: int) -> None:
        # Follaje verde base
        sb.add_ellipsoid(
            center + Vector((0.0, 0.0, -rad * 0.14)),
            (rad * 1.15, rad * 1.05, rad * 0.72),
            rot_euler=(0.2 * math.sin(seed), 0.15 * math.cos(seed), seed * 0.7),
            subdiv=0,
            default_mat="hoja_verde_tropico",
            smooth=False,
        )
        # 3 racimos de flores amarillas luminosas encima
        for m in range(3):
            ang = seed * 1.7 + m * 2.1
            off = Vector((math.cos(ang) * rad * 0.52, math.sin(ang) * rad * 0.52, rad * (0.22 + 0.12 * (m % 2))))
            sb.add_ellipsoid(
                center + off,
                (rad * 0.56, rad * 0.52, rad * 0.48),
                rot_euler=(m * 0.4, seed * 0.3, ang),
                subdiv=0,
                default_mat="flor_amarilla_macondo" if (m + seed) % 2 == 0 else "flor_dorada_clara",
                smooth=False,
            )

    # Ramo exuberante sobre la mesa central
    _add_blossom_cluster(Vector((0.0, 0.0, 1.74)), rad=0.34, seed=1)
    _add_blossom_cluster(Vector((0.18, -0.14, 1.62)), rad=0.22, seed=2)
    _add_blossom_cluster(Vector((-0.18, 0.12, 1.64)), rad=0.22, seed=3)

    # Guirnaldas colgantes de flores amarillas abrazando los 8 tramos del alero y enredaderas en 4 columnas
    for k in range(8):
        kn = (k + 1) % 8
        p0, p1 = col_pts[k], col_pts[kn]
        # 2 racimos por tramo de alero (en catenaria floral)
        for u_i, u in enumerate((0.28, 0.72)):
            fp = p0.lerp(p1, u)
            out_dir = Vector((fp.x, fp.y, 0.0)).normalized()
            f_pos = Vector((fp.x, fp.y, eave_z - 0.14)) + out_dir * 0.16
            _add_blossom_cluster(f_pos, rad=0.25 if (k + u_i) % 2 == 0 else 0.21, seed=10 + k * 3 + u_i)
        # Racimo extra cayendo sobre las columnas alternas
        if k % 2 == 0:
            cp = col_pts[k]
            out_d = Vector((cp.x, cp.y, 0.0)).normalized()
            _add_blossom_cluster(Vector((cp.x, cp.y, 2.08)) + out_d * 0.14, rad=0.22, seed=40 + k)
            _add_blossom_cluster(Vector((cp.x, cp.y, 1.38)) + out_d * 0.14, rad=0.20, seed=50 + k)

    # 5 faroles colgantes de bronce y vidrio ámbar emisivo (kind=6/8): 1 central + 4 en aleros
    _add_hanging_lantern(sb, Vector((0.0, 0.0, eave_z + 0.92)), rod_len=0.42, scale=0.95, glass_mat="vidrio_farol_ambar")
    for k in (0, 2, 4, 6):
        cp = col_pts[k]
        lp = Vector((cp.x * 1.06, cp.y * 1.06, eave_z - 0.08))
        _add_hanging_lantern(sb, lp, rod_len=0.14, scale=0.72, glass_mat="vidrio_farol_ambar")

    return sb, True


# ---------------------------------------------------------------------------
# Registro de los 7 modelos y corredor headless
# ---------------------------------------------------------------------------

ASSET_REGISTRY: List[Dict[str, object]] = [
    {
        "asset_id": "locomotora_tren_amarillo",
        "category": "cap5_tren",
        "builder": build_locomotora_tren_amarillo,
        "gallery_pos": [-10.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "estacion_anden_madera",
        "category": "cap5_tren",
        "builder": build_estacion_anden_madera,
        "gallery_pos": [-1.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "carpa_cinematografo",
        "category": "cap5_tren",
        "builder": build_carpa_cinematografo,
        "gallery_pos": [9.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "proyector_manivela_cine",
        "category": "cap5_tren",
        "builder": build_proyector_manivela_cine,
        "gallery_pos": [-9.0, -5.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "torre_agua_ferrocarril",
        "category": "cap5_tren",
        "builder": build_torre_agua_ferrocarril,
        "gallery_pos": [-2.5, -5.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "semaforo_via_ferrea",
        "category": "cap5_tren",
        "builder": build_semaforo_via_ferrea,
        "gallery_pos": [3.5, -5.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "quiosco_flores_amarillas",
        "category": "cap5_tren",
        "builder": build_quiosco_flores_amarillas,
        "gallery_pos": [10.0, -5.0, 0.0],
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
    p = argparse.ArgumentParser(prog="cap5_tren.py")
    p.add_argument("--out-dir", required=True, help="Directorio destino para glb/ y cap5_tren_manifest.json")
    p.add_argument("--only", nargs="*", default=None, help="Lista opcional de IDs (CSV o separados por espacio)")
    p.add_argument("--skip-blend", action="store_true", help="Omitir escritura de cap5_tren.blend")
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

        blend_path = out_dir / "cap5_tren.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        blend_rel = "cap5_tren.blend"

    blender_ver = ".".join(str(x) for x in getattr(bpy.app, "version", (0, 0, 0)))
    manifest: Dict[str, object] = {
        "schema_version": 1,
        "library": "cap5_tren",
        "chapter": "cap-05-tren-amarillo",
        "project": "oficio-del-agua",
        "blender_version": blender_ver,
        "units": "meters",
        "blend_file": blend_rel,
        "asset_count": len(manifest_assets),
        "total_triangles": sum(int(a["triangles"]) for a in manifest_assets),
        "total_glb_bytes": sum(int(a["glb_bytes"]) for a in manifest_assets),
        "assets": manifest_assets,
    }
    (out_dir / "cap5_tren_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(
        f"[cap5_tren] Built {manifest['asset_count']} assets | "
        f"{manifest['total_triangles']} tris | "
        f"{int(manifest['total_glb_bytes']) / 1024:.1f} KiB GLB | Blender {blender_ver}"
    )
    for a in manifest_assets:
        sz = a["bbox_m"]["size"]  # type: ignore[index]
        print(
            f"  - {str(a['asset_id']):26s} [{str(a['category']):10s}] "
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
