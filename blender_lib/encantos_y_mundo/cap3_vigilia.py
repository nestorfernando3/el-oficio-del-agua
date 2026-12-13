#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Headless Blender builder for the 7 sculptural Cap. 3 assets (`cap-03-vigilia-de-los-nombres`).

Obra y geometría procedural 100% originales para *Oficio del Agua* (Época III:
*La vigilia de los nombres*). Compatible con Blender 3.6 LTS y 4.2 LTS
en modo headless (`--background --factory-startup`).

Uso:
    blender --background --factory-startup --python cap3_vigilia.py -- \
        --out-dir <DIR> [--only id1,id2 ...] [--skip-blend]

Produce en <DIR>:
    - <DIR>/glb/<asset_id>.glb (7 GLB en origen con transformación identidad y AO en COLOR_0)
    - <DIR>/cap3_vigilia_manifest.json
    - <DIR>/cap3_vigilia.blend (salvo si se pasa --skip-blend)
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Callable, Dict, List, Optional, Sequence, Tuple

# Resolver imports de sculpt_core y bake_vertex_ao tanto desde staging como desde blender_lib/
SCRIPT_DIR = Path(__file__).resolve().parent
PARENT_DIR = SCRIPT_DIR.parent
_SEARCH_PATHS: List[Path] = [SCRIPT_DIR, PARENT_DIR]
for _anc in SCRIPT_DIR.parents:
    _bl = _anc / "blender_lib"
    if _bl.is_dir():
        _SEARCH_PATHS.append(_bl / "encantos_y_mundo")
        _SEARCH_PATHS.append(_bl)
        break
for _p in _SEARCH_PATHS:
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
#   2 -> estuco|piedra|ladrillo|barro|coral
#   3 -> madera|cedro|banca|canoa|mecedora|carpinteria
#   6 -> metal|bronce|oro|dorado|laton|brass|hierro
#   8 -> vidrio_farol|ambar_luz|farol_luz|emissive

MATERIAL_SPECS: Dict[str, Dict[str, object]] = {
    # Maderas nocturnas de cedro y carpintería tallada (categoría 3)
    "madera_cedro_vigilia": {"hex": "#6E3D22", "roughness": 0.66, "metallic": 0.0, "specular": 0.34},
    "madera_cedro_oscura": {"hex": "#4B2916", "roughness": 0.62, "metallic": 0.0, "specular": 0.36},
    "madera_clara_marco": {"hex": "#A87442", "roughness": 0.64, "metallic": 0.0, "specular": 0.34},
    "madera_tablilla_letrero": {"hex": "#8B5730", "roughness": 0.68, "metallic": 0.0, "specular": 0.32},
    "madera_lanzadera_pulida": {"hex": "#B88148", "roughness": 0.56, "metallic": 0.0, "specular": 0.38},

    # Piedra, pizarra, pergaminos, lonas nocturnas y cerámica (categoría 2)
    "piedra_pedestal_clara": {"hex": "#CBBFA9", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "piedra_pedestal_azulada": {"hex": "#5C6F89", "roughness": 0.84, "metallic": 0.0, "specular": 0.26},
    "piedra_talla_sombra": {"hex": "#7D7670", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "piedra_pizarra_nocturna": {"hex": "#283242", "roughness": 0.78, "metallic": 0.0, "specular": 0.28},
    "estuco_pergamino_etiqueta": {"hex": "#F1DFB6", "roughness": 0.80, "metallic": 0.0, "specular": 0.22},
    "estuco_pergamino_tinta": {"hex": "#DFC796", "roughness": 0.82, "metallic": 0.0, "specular": 0.22},
    "estuco_cuero_folio": {"hex": "#6D2E25", "roughness": 0.72, "metallic": 0.0, "specular": 0.30},
    "estuco_ceramica_cobalto": {"hex": "#264B8A", "roughness": 0.44, "metallic": 0.0, "specular": 0.52},
    "estuco_lona_indigo": {
        "hex": "#233968", "roughness": 0.84, "metallic": 0.0, "specular": 0.22, "double_sided": True,
    },
    "estuco_lona_esmeralda": {
        "hex": "#235A59", "roughness": 0.84, "metallic": 0.0, "specular": 0.22, "double_sided": True,
    },
    "estuco_lona_crema": {
        "hex": "#EDE0C4", "roughness": 0.82, "metallic": 0.0, "specular": 0.24, "double_sided": True,
    },
    "estuco_lona_carmin": {
        "hex": "#9E3436", "roughness": 0.82, "metallic": 0.0, "specular": 0.24, "double_sided": True,
    },
    "estuco_cera_vela": {"hex": "#F5ECD4", "roughness": 0.62, "metallic": 0.0, "specular": 0.34},
    "barro_mortero": {"hex": "#B45839", "roughness": 0.78, "metallic": 0.0, "specular": 0.30},

    # Metales: latón, bronce, oro, cobre y hierro forjado (categoría 6)
    "oro_vigilia": {"hex": "#F2BC42", "roughness": 0.26, "metallic": 0.92, "specular": 0.70},
    "bronce_vigilia": {"hex": "#C88E32", "roughness": 0.32, "metallic": 0.86, "specular": 0.60},
    "laton_herraje": {"hex": "#DEB04E", "roughness": 0.28, "metallic": 0.88, "specular": 0.64},
    "metal_cobre_alambique": {"hex": "#CA6A39", "roughness": 0.30, "metallic": 0.88, "specular": 0.66},
    "hierro_pavonado": {"hex": "#364052", "roughness": 0.44, "metallic": 0.82, "specular": 0.54},
    "hierro_herraje": {"hex": "#2C2E36", "roughness": 0.50, "metallic": 0.78, "specular": 0.48},

    # Vidrios emisivos, globos lunares, frascos luminosos y arena de vigilia (categoría 8)
    "vidrio_farol_ambar": {
        "hex": "#FFD672", "roughness": 0.16, "metallic": 0.0, "specular": 0.78,
        "emission_hex": "#FFB63A", "emission_strength": 1.95,
    },
    "vidrio_farol_luna_emissive": {
        "hex": "#DDF2FF", "roughness": 0.12, "metallic": 0.0, "specular": 0.88, "coat": 0.9,
        "emission_hex": "#9FD4FF", "emission_strength": 1.80,
    },
    "vidrio_farol_cobalto_emissive": {
        "hex": "#5E98FF", "roughness": 0.14, "metallic": 0.0, "specular": 0.84, "coat": 0.8,
        "emission_hex": "#3672EE", "emission_strength": 1.35,
    },
    "vidrio_farol_rocio_emissive": {
        "hex": "#74F2DA", "roughness": 0.14, "metallic": 0.0, "specular": 0.84, "coat": 0.8,
        "emission_hex": "#42DFC2", "emission_strength": 1.65,
    },
    "vidrio_farol_arena_emissive": {
        "hex": "#FFE38E", "roughness": 0.16, "metallic": 0.0, "specular": 0.80,
        "emission_hex": "#FFC248", "emission_strength": 2.15,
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
    metal_mat: str = "hierro_herraje",
    accent_mat: str = "oro_vigilia",
) -> None:
    """Agrega un farol hexagonal nocturno colgando desde `hang_top` hacia -Z."""
    x0, y0, z_top = hang_top.x, hang_top.y, hang_top.z
    z_cap_top = z_top - rod_len

    # Varilla / cadena superior
    if rod_len > 0.01:
        sb.add_tube(
            [Vector((x0, y0, z_top)), Vector((x0, y0, z_cap_top + 0.02 * scale))],
            [0.011 * scale, 0.010 * scale],
            radial_segments=5,
            default_mat=metal_mat,
        )

    # Capucha hexagonal escalonada + remate de latón
    cap_prof = [
        (0.015 * scale, z_cap_top + 0.045 * scale),
        (0.052 * scale, z_cap_top - 0.015 * scale),
        (0.165 * scale, z_cap_top - 0.105 * scale),
        (0.220 * scale, z_cap_top - 0.165 * scale),
        (0.170 * scale, z_cap_top - 0.185 * scale),
    ]
    sb.add_lathe(
        cap_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: accent_mat if i == 0 else metal_mat,
        smooth=False,
    )

    # Cuerpo emisivo hexagonal
    z_g_top = z_cap_top - 0.185 * scale
    z_g_bot = z_cap_top - 0.495 * scale
    sb.add_lathe(
        [(0.102 * scale, z_g_bot), (0.152 * scale, z_g_top)],
        segments=6,
        center=Vector((x0, y0, 0.0)),
        default_mat=glass_mat,
        smooth=False,
    )

    # 6 nervaduras metálicas en las aristas del vidrio
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [
                Vector((x0 + ca * 0.114 * scale, y0 + sa * 0.114 * scale, z_g_bot - 0.01 * scale)),
                Vector((x0 + ca * 0.168 * scale, y0 + sa * 0.168 * scale, z_g_top + 0.01 * scale)),
            ],
            [0.010 * scale, 0.011 * scale],
            radial_segments=4,
            default_mat=metal_mat,
        )

    # Copa inferior y perilla dorada
    bot_prof = [
        (0.014 * scale, z_g_bot - 0.105 * scale),
        (0.044 * scale, z_g_bot - 0.055 * scale),
        (0.130 * scale, z_g_bot - 0.010 * scale),
        (0.108 * scale, z_g_bot + 0.010 * scale),
    ]
    sb.add_lathe(
        bot_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: accent_mat if i == 0 else metal_mat,
        smooth=False,
    )


def _add_scroll_bracket(
    sb: SculptBuilder,
    p0: Vector,
    p1: Vector,
    p2: Vector,
    p3: Vector,
    radius: float = 0.018,
    steps: int = 8,
    mat_name: str = "hierro_herraje",
) -> None:
    """Agrega una ménsula o voluta de hierro forjado siguiendo una Bézier cúbica."""
    pts = [cubic_bezier(p0, p1, p2, p3, i / max(1, steps - 1)) for i in range(steps)]
    rads = [radius * (1.0 - 0.25 * (i / max(1, steps - 1))) for i in range(steps)]
    sb.add_tube(pts, rads, radial_segments=5, default_mat=mat_name)


def _add_hanging_slat(
    sb: SculptBuilder,
    center: Vector,
    width: float,
    height: float,
    depth: float,
    tilt_y: float = 0.0,
    wood_mat: str = "madera_tablilla_letrero",
    card_mat: str = "estuco_pergamino_etiqueta",
    hang_z: Optional[float] = None,
) -> None:
    """Agrega una tablilla de letrero enmarcada con placa de pergamino en ambas caras y remaches."""
    rot = (0.0, tilt_y, 0.0)
    # Bastidor de cedro biselado
    sb.add_box(center, (width, depth, height), wood_mat, rot=rot, bevel=0.008)
    # Placa de pergamino frontal (-Y) y posterior (+Y) para legibilidad desde ambos lados
    for sy in (-1.0, 1.0):
        sb.add_box(
            (center.x, center.y + sy * (depth * 0.5 + 0.006), center.z),
            (width * 0.84, 0.012, height * 0.74),
            card_mat,
            rot=rot,
        )
        # Trazo caligráfico tallado (2 renglones sutiles de tinta/madera oscura)
        sb.add_box(
            (center.x, center.y + sy * (depth * 0.5 + 0.013), center.z + height * 0.11),
            (width * 0.62, 0.006, height * 0.09),
            "madera_cedro_oscura",
            rot=rot,
        )
        sb.add_box(
            (center.x, center.y + sy * (depth * 0.5 + 0.013), center.z - height * 0.12),
            (width * 0.44, 0.006, height * 0.07),
            "madera_cedro_oscura",
            rot=rot,
        )
    # 2 eslabones/varillas de suspensión hasta `hang_z` + ojales de latón
    if hang_z is not None and hang_z > center.z + height * 0.5:
        for sx in (-1.0, 1.0):
            hx = center.x + sx * (width * 0.36)
            z_top_slat = center.z + height * 0.5 + math.sin(tilt_y) * (-sx * width * 0.36)
            sb.add_tube(
                [Vector((hx, center.y, z_top_slat)), Vector((hx, center.y, hang_z))],
                [0.008, 0.008],
                radial_segments=4,
                default_mat="hierro_herraje",
            )
            sb.add_ellipsoid(
                Vector((hx, center.y, z_top_slat + 0.012)),
                (0.018, 0.018, 0.018),
                subdiv=0,
                default_mat="bronce_vigilia",
            )


def _add_apothecary_bottle(
    sb: SculptBuilder,
    base_pos: Vector,
    radius: float,
    height: float,
    glass_mat: str,
    neck_ratio: float = 0.36,
    segments: int = 8,
) -> None:
    """Agrega un frasco de botica torneado con cuello, anillo de bronce y tapón de corcho."""
    z0 = base_pos.z
    prof = [
        (radius * 0.86, z0),
        (radius, z0 + height * 0.14),
        (radius * 0.98, z0 + height * 0.56),
        (radius * neck_ratio, z0 + height * 0.72),
        (radius * neck_ratio, z0 + height * 0.88),
        (radius * (neck_ratio * 1.32), z0 + height * 0.92),
        (radius * (neck_ratio * 0.82), z0 + height * 0.94),
        (radius * (neck_ratio * 0.78), z0 + height * 1.05),
    ]
    sb.add_lathe(
        prof,
        segments=segments,
        center=Vector((base_pos.x, base_pos.y, 0.0)),
        mat_fn=lambda i, _th: (
            "madera_clara_marco" if i >= 6 else ("bronce_vigilia" if i == 4 else glass_mat)
        ),
        smooth=True,
    )


def _add_chime_bell(
    sb: SculptBuilder,
    hang_top: Vector,
    scale: float = 1.0,
    bell_mat: str = "bronce_vigilia",
) -> None:
    """Agrega una campana de bronce torneada con badajo dorado colgando desde `hang_top`."""
    x0, y0, z_top = hang_top.x, hang_top.y, hang_top.z
    sb.add_tube(
        [Vector((x0, y0, z_top)), Vector((x0, y0, z_top - 0.08 * scale))],
        [0.010 * scale, 0.010 * scale],
        radial_segments=4,
        default_mat="hierro_herraje",
    )
    zb = z_top - 0.08 * scale
    prof = [
        (0.115 * scale, zb - 0.22 * scale),
        (0.095 * scale, zb - 0.17 * scale),
        (0.068 * scale, zb - 0.09 * scale),
        (0.056 * scale, zb - 0.03 * scale),
        (0.022 * scale, zb),
    ]
    sb.add_lathe(
        prof,
        segments=10,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: "oro_vigilia" if i == 0 else bell_mat,
        smooth=True,
        cap_bottom=False,
    )
    sb.add_ellipsoid(
        Vector((x0, y0, zb - 0.225 * scale)),
        (0.024 * scale, 0.024 * scale, 0.028 * scale),
        subdiv=0,
        default_mat="oro_vigilia",
    )


# ---------------------------------------------------------------------------
# 1. letrero_vigilia_arco (~6.8 x 1.2 x 4.4 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_letrero_vigilia_arco() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("letrero_vigilia_arco")

    post_x = 2.65  # Paso libre interior ~4.7 m
    # Dos pilares tallados de cedro sobre plintos octagonales de piedra
    for sx in (-1.0, 1.0):
        px = sx * post_x
        # Plinto escalonado de piedra con collar de hierro
        sb.add_lathe(
            [
                (0.42, 0.0), (0.42, 0.18), (0.35, 0.24),
                (0.32, 0.62), (0.36, 0.70), (0.26, 0.76),
            ],
            segments=8,
            center=Vector((px, 0.0, 0.0)),
            mat_fn=lambda i, _th: "piedra_talla_sombra" if i in (0, 3) else "piedra_pedestal_clara",
            smooth=False,
        )
        sb.add_lathe(
            [(0.23, 0.75), (0.23, 0.85)],
            segments=8,
            center=Vector((px, 0.0, 0.0)),
            default_mat="hierro_herraje",
            smooth=False,
        )
        # Fuste tallado de cedro con anillos de bronce y capitel moldeado
        sb.add_lathe(
            [
                (0.185, 0.84), (0.168, 1.50), (0.188, 1.56), (0.162, 1.62),
                (0.155, 2.78), (0.185, 2.86), (0.152, 2.94),
                (0.150, 3.55), (0.220, 3.66), (0.245, 3.78),
                (0.120, 3.92), (0.055, 4.08), (0.018, 4.22),
            ],
            segments=10,
            center=Vector((px, 0.0, 0.0)),
            mat_fn=lambda i, _th: (
                "oro_vigilia" if i >= 10 else ("bronce_vigilia" if i in (1, 2, 4, 5) else "madera_cedro_vigilia")
            ),
            smooth=True,
        )
        # Ménsula interior tallada sosteniendo el arco
        _add_scroll_bracket(
            sb,
            Vector((px - sx * 0.15, 0.0, 2.86)),
            Vector((px - sx * 0.42, 0.0, 3.00)),
            Vector((px - sx * 0.62, 0.0, 3.32)),
            Vector((px - sx * 0.82, 0.0, 3.66)),
            radius=0.024,
            steps=7,
            mat_name="hierro_herraje",
        )
        # Brazo exterior de hierro forjado sosteniendo un farol lateral colgante
        arm_tip = Vector((px + sx * 0.64, 0.0, 3.36))
        _add_scroll_bracket(
            sb,
            Vector((px + sx * 0.14, 0.0, 3.22)),
            Vector((px + sx * 0.36, 0.0, 3.48)),
            Vector((px + sx * 0.52, 0.0, 3.44)),
            arm_tip,
            radius=0.020,
            steps=7,
            mat_name="hierro_herraje",
        )
        _add_scroll_bracket(
            sb,
            Vector((px + sx * 0.14, 0.0, 2.74)),
            Vector((px + sx * 0.34, 0.0, 2.86)),
            Vector((px + sx * 0.44, 0.0, 3.16)),
            Vector((px + sx * 0.48, 0.0, 3.38)),
            radius=0.015,
            steps=6,
            mat_name="bronce_vigilia",
        )
        _add_hanging_lantern(
            sb,
            arm_tip,
            rod_len=0.14,
            scale=0.84,
            glass_mat="vidrio_farol_luna_emissive",
        )

    # Gran viga arqueada de cedro tallado (doble arco: superior estructural + inferior festoneado)
    n_arch = 13
    arch_top_pts: List[Vector] = []
    arch_bot_pts: List[Vector] = []
    for i in range(n_arch):
        u = i / (n_arch - 1)
        ax = -post_x + (2.0 * post_x) * u
        rise = 0.56 * math.sin(u * math.pi)
        arch_top_pts.append(Vector((ax, 0.0, 3.68 + rise)))
        arch_bot_pts.append(Vector((ax, 0.0, 3.44 + rise * 0.82)))
    sb.add_tube(arch_top_pts, [0.092] * n_arch, radial_segments=6, default_mat="madera_cedro_oscura", scale_xy=(0.85, 1.35))
    sb.add_tube(arch_bot_pts, [0.062] * n_arch, radial_segments=6, default_mat="madera_cedro_vigilia", scale_xy=(0.80, 1.20))

    # Balaustres cortos de bronce uniendo ambos arcos
    for i in range(1, n_arch - 1, 2):
        sb.add_tube(
            [arch_bot_pts[i], arch_top_pts[i]],
            [0.018, 0.018],
            radial_segments=5,
            default_mat="bronce_vigilia",
        )

    # Cartela central superior de madera tallada + medallón lunar dorado con núcleo emisivo
    sb.add_box((0.0, 0.0, 4.02), (1.76, 0.14, 0.42), "madera_cedro_oscura", bevel=0.020)
    for sy in (-1.0, 1.0):
        sb.add_box((0.0, sy * 0.075, 4.02), (1.52, 0.018, 0.28), "estuco_pergamino_etiqueta")
        sb.add_box((0.0, sy * 0.086, 4.06), (1.10, 0.008, 0.055), "madera_cedro_oscura")
        sb.add_box((0.0, sy * 0.086, 3.97), (0.76, 0.008, 0.042), "madera_cedro_oscura")
    # Medallón solar-lunar coronando el arco (Z = 4.44 m)
    sb.add_torus(
        center=Vector((0.0, 0.0, 4.42)),
        major_r=0.22,
        minor_rx=0.026,
        axis="Y",
        major_segs=16,
        minor_segs=6,
        mat_name="oro_vigilia",
    )
    sb.add_ellipsoid(Vector((0.0, 0.0, 4.42)), (0.11, 0.065, 0.11), subdiv=1, default_mat="vidrio_farol_ambar")
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        sb.add_tube(
            [
                Vector((math.cos(ang) * 0.22, 0.0, 4.42 + math.sin(ang) * 0.22)),
                Vector((math.cos(ang) * 0.31, 0.0, 4.42 + math.sin(ang) * 0.31)),
            ],
            [0.016, 0.005],
            radial_segments=4,
            default_mat="oro_vigilia",
        )

    # Barra metálica horizontal para colgar las tablillas de nombres y el farol central
    sb.add_tube(
        [Vector((-post_x + 0.12, 0.0, 3.44)), Vector((post_x - 0.12, 0.0, 3.44))],
        [0.020, 0.020],
        radial_segments=6,
        default_mat="hierro_herraje",
    )

    # Guirnalda catenaria de latón con 6 campanillas y pequeños rótulos bajo el arco superior
    n_gar = 11
    gar_pts = [
        Vector((-post_x + 0.24 + (2.0 * post_x - 0.48) * (i / (n_gar - 1)), 0.0, 3.48 - 0.18 * math.sin((i / (n_gar - 1)) * math.pi)))
        for i in range(n_gar)
    ]
    sb.add_tube(gar_pts, [0.012] * n_gar, radial_segments=5, default_mat="bronce_vigilia")
    for gi in (2, 4, 6, 8):
        _add_chime_bell(sb, gar_pts[gi], scale=0.42, bell_mat="oro_vigilia")

    # 4 tablillas de madera y pergamino colgando a ambos lados del farol central (Z >= 2.86 m)
    slat_specs = [
        (-1.82, 3.12, 0.86, 0.26, 0.045, 0.04, "estuco_pergamino_etiqueta"),
        (-1.02, 3.04, 0.72, 0.24, 0.042, -0.05, "estuco_pergamino_tinta"),
        (1.02, 3.06, 0.74, 0.24, 0.042, 0.05, "estuco_pergamino_tinta"),
        (1.82, 3.14, 0.86, 0.26, 0.045, -0.04, "estuco_pergamino_etiqueta"),
    ]
    for sx_pos, sz_pos, sw, sh, sd, tilt, cmat in slat_specs:
        _add_hanging_slat(
            sb,
            Vector((sx_pos, 0.0, sz_pos)),
            width=sw,
            height=sh,
            depth=sd,
            tilt_y=tilt,
            card_mat=cmat,
            hang_z=3.44,
        )
        # Tablilla secundaria más pequeña pendiendo debajo de las exteriores (Z >= 2.66 m)
        if abs(sx_pos) > 1.5:
            _add_hanging_slat(
                sb,
                Vector((sx_pos, 0.0, 2.78)),
                width=0.58,
                height=0.18,
                depth=0.036,
                tilt_y=-tilt * 1.3,
                card_mat="estuco_pergamino_tinta",
                hang_z=2.99,
            )

    # Farol cálido central suspendido bajo la clave del arco (base a Z ~ 2.95 m -> paso holgado)
    _add_hanging_lantern(
        sb,
        Vector((0.0, 0.0, 3.74)),
        rod_len=0.16,
        scale=1.02,
        glass_mat="vidrio_farol_ambar",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 2. botica_nocturna_puesto (~3.8 x 2.2 x 3.2 m, frente abierto hacia -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_botica_nocturna_puesto() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("botica_nocturna_puesto")

    w_half = 1.62  # ancho de puestos = 3.24 m, aleros ~3.76 m
    d_half = 0.86  # fondo postes = 1.72 m, aleros ~2.20 m
    eave_front_z = 2.46
    eave_back_z = 2.86

    # Tarima baja de madera con borde biselado
    sb.add_box((0.0, 0.0, 0.055), (w_half * 2.0 + 0.16, d_half * 2.0 + 0.18, 0.11), "madera_cedro_oscura", bevel=0.018)

    # 4 postes esquineros torneados de cedro con zapatas de hierro y remates de latón
    corners = [
        (-w_half, -d_half, eave_front_z),
        (w_half, -d_half, eave_front_z),
        (-w_half, d_half, eave_back_z),
        (w_half, d_half, eave_back_z),
    ]
    for cx, cy, ez in corners:
        sb.add_lathe(
            [
                (0.082, 0.10), (0.080, 0.24), (0.058, 0.28),
                (0.054, ez - 0.12), (0.070, ez - 0.04),
                (0.052, ez + 0.04), (0.030, ez + 0.18), (0.012, ez + 0.26),
            ],
            segments=8,
            center=Vector((cx, cy, 0.0)),
            mat_fn=lambda i, _th: "hierro_herraje" if i == 0 else ("oro_vigilia" if i >= 5 else "madera_cedro_vigilia"),
            smooth=True,
        )

    # Mostrador frontal de la botica (Z = 0.11 .. 1.04 m, desplazado hacia -Y)
    ctr_y = -0.34
    ctr_w = 2.96
    ctr_d = 0.78
    sb.add_box((0.0, ctr_y, 0.56), (ctr_w, ctr_d, 0.86), "madera_cedro_vigilia", bevel=0.014)
    # Tablero superior sobresaliente biselado
    sb.add_box((0.0, ctr_y - 0.04, 1.02), (ctr_w + 0.18, ctr_d + 0.18, 0.075), "madera_cedro_oscura", bevel=0.014)
    # 3 cuarterones frontales decorativos con moldura y tiradores de bronce
    for bx in (-0.94, 0.0, 0.94):
        sb.add_box((bx, ctr_y - ctr_d * 0.5 - 0.015, 0.56), (0.76, 0.032, 0.62), "madera_cedro_oscura", bevel=0.008)
        sb.add_box((bx, ctr_y - ctr_d * 0.5 - 0.028, 0.56), (0.62, 0.018, 0.48), "madera_tablilla_letrero")
        # Placa superior de gaveta + tirador de bronce
        sb.add_ellipsoid(
            Vector((bx, ctr_y - ctr_d * 0.5 - 0.046, 0.72)),
            (0.034, 0.022, 0.022),
            subdiv=0,
            default_mat="bronce_vigilia",
        )
    # Cantoneras de latón en el mostrador
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (ctr_w * 0.5 + 0.01), ctr_y - ctr_d * 0.5 - 0.01, 0.56), (0.06, 0.06, 0.84), "bronce_vigilia", bevel=0.006)

    # Mueble de anaqueles traseros (en Y = +0.58 m) con 3 estantes repletos de frascos
    rack_y = 0.58
    rack_w = 2.92
    # Respaldo de tablones y laterales
    sb.add_box((0.0, rack_y + 0.20, 1.24), (rack_w, 0.06, 2.26), "madera_cedro_oscura", bevel=0.010)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (rack_w * 0.5 - 0.04), rack_y, 1.24), (0.08, 0.44, 2.26), "madera_cedro_vigilia", bevel=0.008)
    for div_x in (-0.48, 0.48):
        sb.add_box((div_x, rack_y + 0.02, 1.54), (0.055, 0.36, 1.52), "madera_cedro_vigilia")
    # Repisas horizontales
    shelf_zs = (0.76, 1.24, 1.72, 2.22)
    for sz in shelf_zs:
        sb.add_box((0.0, rack_y - 0.02, sz), (rack_w + 0.06, 0.44, 0.055), "madera_clara_marco", bevel=0.008)

    # Frascos cobalto, rocío, ámbar y morteros en los estantes traseros
    shelf_items = [
        # Estante medio (z = 1.268)
        (-1.18, 1.268, 0.068, 0.30, "vidrio_farol_cobalto_emissive"),
        (-0.92, 1.268, 0.056, 0.25, "estuco_ceramica_cobalto"),
        (-0.70, 1.268, 0.064, 0.28, "vidrio_farol_rocio_emissive"),
        (-0.22, 1.268, 0.072, 0.31, "vidrio_farol_cobalto_emissive"),
        (0.04, 1.268, 0.058, 0.24, "vidrio_farol_ambar"),
        (0.28, 1.268, 0.065, 0.28, "estuco_ceramica_cobalto"),
        (0.74, 1.268, 0.066, 0.29, "vidrio_farol_cobalto_emissive"),
        (1.00, 1.268, 0.060, 0.26, "vidrio_farol_rocio_emissive"),
        (1.22, 1.268, 0.055, 0.24, "vidrio_farol_cobalto_emissive"),
        # Estante superior (z = 1.748)
        (-1.12, 1.748, 0.062, 0.27, "estuco_ceramica_cobalto"),
        (-0.82, 1.748, 0.070, 0.30, "vidrio_farol_cobalto_emissive"),
        (-0.18, 1.748, 0.064, 0.28, "vidrio_farol_rocio_emissive"),
        (0.18, 1.748, 0.068, 0.30, "vidrio_farol_cobalto_emissive"),
        (0.84, 1.748, 0.062, 0.27, "vidrio_farol_ambar"),
        (1.14, 1.748, 0.066, 0.29, "estuco_ceramica_cobalto"),
    ]
    for fx, fz, fr, fh, fmat in shelf_items:
        _add_apothecary_bottle(sb, Vector((fx, rack_y - 0.04, fz)), fr, fh, fmat, segments=7)

    # Mortero de barro y mazo sobre el mostrador izquierdo
    sb.add_lathe(
        [(0.095, 1.06), (0.145, 1.14), (0.155, 1.24), (0.125, 1.24), (0.105, 1.14)],
        segments=10,
        center=Vector((-1.06, ctr_y - 0.06, 0.0)),
        default_mat="barro_mortero",
        smooth=True,
        cap_top=False,
    )
    sb.add_tube(
        [Vector((-1.05, ctr_y - 0.06, 1.12)), Vector((-0.94, ctr_y - 0.14, 1.34))],
        [0.026, 0.018],
        radial_segments=6,
        default_mat="madera_clara_marco",
    )
    # 3 frascos cobalto destacados junto al mortero
    _add_apothecary_bottle(sb, Vector((-0.68, ctr_y - 0.12, 1.058)), 0.065, 0.28, "vidrio_farol_cobalto_emissive", segments=8)
    _add_apothecary_bottle(sb, Vector((-0.52, ctr_y + 0.02, 1.058)), 0.056, 0.24, "vidrio_farol_rocio_emissive", segments=8)
    _add_apothecary_bottle(sb, Vector((-0.78, ctr_y + 0.10, 1.058)), 0.058, 0.26, "estuco_ceramica_cobalto", segments=8)

    # ALAMBIQUE ESCULTÓRICO DE BRONCE Y COBRE (hero del mostrador, X = 0.05..0.78, Z = 1.06..1.92 m)
    ax0, ay0 = 0.08, ctr_y - 0.02
    # Trípode de hierro con brasero ámbar
    for k in range(3):
        ang = (2.0 * math.pi * k) / 3.0 + 0.4
        sb.add_tube(
            [
                Vector((ax0 + math.cos(ang) * 0.22, ay0 + math.sin(ang) * 0.22, 1.055)),
                Vector((ax0 + math.cos(ang) * 0.16, ay0 + math.sin(ang) * 0.16, 1.24)),
            ],
            [0.018, 0.016],
            radial_segments=5,
            default_mat="hierro_herraje",
        )
    sb.add_torus(Vector((ax0, ay0, 1.23)), 0.17, 0.018, axis="Z", major_segs=14, minor_segs=5, mat_name="hierro_herraje")
    # Llama de horno bajo la caldera
    sb.add_ellipsoid(Vector((ax0, ay0, 1.15)), (0.09, 0.09, 0.065), subdiv=1, default_mat="vidrio_farol_ambar")
    # Caldera bulbosa de cobre y capitel de bronce con cuello de cisne
    sb.add_lathe(
        [
            (0.08, 1.21), (0.20, 1.27), (0.24, 1.40), (0.21, 1.54),
            (0.11, 1.62), (0.14, 1.67), (0.12, 1.77), (0.055, 1.84),
        ],
        segments=12,
        center=Vector((ax0, ay0, 0.0)),
        mat_fn=lambda i, _th: "bronce_vigilia" if i in (3, 4, 6) else "metal_cobre_alambique",
        smooth=True,
    )
    # Cuello de cisne curvando hacia el serpentín condensador en X = 0.62
    swan_pts = [
        cubic_bezier(
            Vector((ax0, ay0, 1.84)),
            Vector((ax0 + 0.12, ay0, 2.02)),
            Vector((ax0 + 0.44, ay0, 1.94)),
            Vector((ax0 + 0.56, ay0, 1.62)),
            i / 9.0,
        )
        for i in range(10)
    ]
    sb.add_tube(swan_pts, [0.034 - 0.014 * (i / 9.0) for i in range(10)], radial_segments=6, default_mat="oro_vigilia")
    # Serpentín helicoidal en columna condensadora + redoma receptora luminosa
    coil_x = ax0 + 0.56
    coil_pts: List[Vector] = []
    for i in range(15):
        u = i / 14.0
        ang = u * 4.5 * math.pi
        coil_pts.append(Vector((coil_x + math.cos(ang) * 0.095, ay0 + math.sin(ang) * 0.095, 1.62 - u * 0.30)))
    sb.add_tube(coil_pts, [0.015] * len(coil_pts), radial_segments=5, default_mat="metal_cobre_alambique")
    # Soporte de madera del condensador y redoma receptora emisiva (rocío lunar)
    sb.add_box((coil_x, ay0, 1.11), (0.26, 0.26, 0.10), "madera_cedro_oscura", bevel=0.010)
    _add_apothecary_bottle(sb, Vector((coil_x, ay0, 1.16)), 0.095, 0.24, "vidrio_farol_rocio_emissive", segments=10)

    # Lámpara de aceite de bronce y vidrio ámbar en el extremo derecho del mostrador
    lx, ly = 1.16, ctr_y - 0.10
    sb.add_lathe(
        [(0.11, 1.055), (0.09, 1.10), (0.04, 1.16), (0.085, 1.24), (0.06, 1.30)],
        segments=10,
        center=Vector((lx, ly, 0.0)),
        mat_fn=lambda i, _th: "oro_vigilia" if i in (0, 2) else "bronce_vigilia",
        smooth=True,
    )
    sb.add_lathe(
        [(0.055, 1.30), (0.082, 1.40), (0.068, 1.54), (0.042, 1.60)],
        segments=8,
        center=Vector((lx, ly, 0.0)),
        default_mat="vidrio_farol_ambar",
        smooth=True,
    )

    # Balanza de boticario en bronce (X = -0.34) sobre el mostrador
    bx_s, by_s = -0.34, ctr_y - 0.14
    sb.add_lathe(
        [(0.075, 1.058), (0.060, 1.08), (0.022, 1.12), (0.018, 1.44), (0.032, 1.48)],
        segments=8,
        center=Vector((bx_s, by_s, 0.0)),
        default_mat="bronce_vigilia",
        smooth=True,
    )
    sb.add_tube(
        [Vector((bx_s - 0.17, by_s, 1.42)), Vector((bx_s + 0.17, by_s, 1.45))],
        [0.011, 0.011],
        radial_segments=5,
        default_mat="oro_vigilia",
    )
    for sx_p, zp in ((-0.16, 1.25), (0.16, 1.28)):
        sb.add_tube(
            [Vector((bx_s + sx_p, by_s, 1.43)), Vector((bx_s + sx_p, by_s, zp))],
            [0.004, 0.004],
            radial_segments=4,
            default_mat="hierro_herraje",
        )
        sb.add_lathe(
            [(0.012, zp - 0.02), (0.068, zp), (0.072, zp + 0.014)],
            segments=8,
            center=Vector((bx_s + sx_p, by_s, 0.0)),
            default_mat="oro_vigilia",
            smooth=True,
        )

    # Cajonera de hierbas (6 gavetitas con perillas de bronce) en el estante inferior izquierdo
    for dr_c in range(3):
        for dr_r in range(2):
            dx_d = -1.16 + dr_c * 0.24
            dz_d = 0.86 + dr_r * 0.18
            sb.add_box((dx_d, rack_y - 0.04, dz_d), (0.21, 0.34, 0.15), "madera_tablilla_letrero", bevel=0.006)
            sb.add_ellipsoid(Vector((dx_d, rack_y - 0.22, dz_d)), (0.016, 0.014, 0.016), subdiv=0, default_mat="oro_vigilia")

    # Letrero frontal tallado de la botica suspendido bajo el alero delantero
    _add_hanging_slat(
        sb,
        Vector((0.0, -d_half - 0.04, eave_front_z - 0.24)),
        width=1.22,
        height=0.24,
        depth=0.044,
        tilt_y=0.0,
        wood_mat="madera_cedro_oscura",
        card_mat="estuco_pergamino_etiqueta",
        hang_z=eave_front_z - 0.04,
    )

    # Toldo inclinado a rayas índigo, esmeralda y crema con caída catenaria y faldón festoneado
    n_stripes = 9
    roof_u = 4
    aw_w = w_half + 0.24
    aw_y_front = -d_half - 0.28
    aw_y_back = d_half + 0.22
    stripe_mats = ("estuco_lona_indigo", "estuco_lona_crema", "estuco_lona_esmeralda")

    grid_out: List[List] = []
    grid_in: List[List] = []
    val_out: List = []
    val_in: List = []
    for ix in range(n_stripes + 1):
        tx = ix / n_stripes
        px = -aw_w + 2.0 * aw_w * tx
        col_o, col_i = [], []
        for iu in range(roof_u):
            u = iu / (roof_u - 1)
            py = aw_y_back + (aw_y_front - aw_y_back) * u
            pz = eave_back_z + (eave_front_z - eave_back_z) * u - 0.10 * math.sin(u * math.pi)
            p = Vector((px, py, pz))
            col_o.append(sb.new_vert(p))
            col_i.append(sb.new_vert(p + Vector((0.0, 0.0, -0.026))))
        grid_out.append(col_o)
        grid_in.append(col_i)
        drop = 0.22 if ix % 2 == 0 else 0.32
        vp = Vector((px, aw_y_front, eave_front_z - drop))
        val_out.append(sb.new_vert(vp))
        val_in.append(sb.new_vert(vp + Vector((0.0, 0.018, 0.0))))

    for ix in range(n_stripes):
        smat = stripe_mats[ix % len(stripe_mats)]
        for iu in range(roof_u - 1):
            sb.add_face(
                (grid_out[ix][iu], grid_out[ix + 1][iu], grid_out[ix + 1][iu + 1], grid_out[ix][iu + 1]),
                mat_name=smat,
                smooth=True,
                is_solid=False,
                up_hint=Vector((0.0, -0.2, 1.0)),
            )
            sb.add_face(
                (grid_in[ix][iu + 1], grid_in[ix + 1][iu + 1], grid_in[ix + 1][iu], grid_in[ix][iu]),
                mat_name="estuco_lona_crema",
                smooth=True,
                is_solid=False,
                up_hint=Vector((0.0, 0.2, -1.0)),
            )
        # Faldón delantero festoneado
        sb.add_face(
            (grid_out[ix][-1], grid_out[ix + 1][-1], val_out[ix + 1], val_out[ix]),
            mat_name=smat,
            smooth=False,
            is_solid=False,
            up_hint=Vector((0.0, -1.0, 0.0)),
        )
        sb.add_face(
            (val_in[ix], val_in[ix + 1], grid_in[ix + 1][-1], grid_in[ix][-1]),
            mat_name=smat,
            smooth=False,
            is_solid=False,
            up_hint=Vector((0.0, 1.0, 0.0)),
        )

    # Vigas del toldo y farol colgante cálido bajo la esquina frontal izquierda
    sb.add_box((0.0, -d_half, eave_front_z - 0.04), (w_half * 2.0 + 0.12, 0.09, 0.09), "madera_cedro_oscura", bevel=0.010)
    sb.add_box((0.0, d_half, eave_back_z - 0.04), (w_half * 2.0 + 0.12, 0.09, 0.09), "madera_cedro_oscura", bevel=0.010)
    _add_hanging_lantern(
        sb,
        Vector((-w_half - 0.10, -d_half - 0.14, eave_front_z - 0.02)),
        rod_len=0.14,
        scale=0.80,
        glass_mat="vidrio_farol_ambar",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 3. pizarra_nombres_plaza (~2.8 x 1.3 x 3.1 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_pizarra_nombres_plaza() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("pizarra_nombres_plaza")

    # Plinto escalonado de piedra tallada (Z = 0.0 .. 0.34 m)
    sb.add_box((0.0, 0.0, 0.09), (2.76, 1.24, 0.18), "piedra_talla_sombra", bevel=0.024)
    sb.add_box((0.0, 0.0, 0.25), (2.46, 0.96, 0.14), "piedra_pedestal_clara", bevel=0.020)

    # Caballete monumental de cedro con dos montantes principales, pies y puntales en A
    post_x = 1.06
    for sx in (-1.0, 1.0):
        px = sx * post_x
        # Montante vertical biselado
        sb.add_box((px, -0.04, 1.48), (0.14, 0.16, 2.34), "madera_cedro_oscura", bevel=0.016)
        # Zapata de bronce en la base del montante
        sb.add_box((px, -0.04, 0.36), (0.19, 0.21, 0.10), "bronce_vigilia", bevel=0.008)
        # Puntal trasero oblicuo para estabilidad monumental
        sb.add_tube(
            [Vector((px, 0.36, 0.32)), Vector((px, 0.02, 2.26))],
            [0.058, 0.050],
            radial_segments=6,
            default_mat="madera_cedro_vigilia",
        )
        # Puntal frontal corto y voluta de hierro
        _add_scroll_bracket(
            sb,
            Vector((px, -0.34, 0.34)),
            Vector((px, -0.32, 0.62)),
            Vector((px, -0.18, 0.78)),
            Vector((px, -0.10, 0.88)),
            radius=0.018,
            steps=6,
            mat_name="hierro_herraje",
        )
        # Remate torneado sobre cada poste
        sb.add_lathe(
            [(0.095, 2.64), (0.068, 2.74), (0.036, 2.86), (0.014, 2.94)],
            segments=8,
            center=Vector((px, -0.04, 0.0)),
            default_mat="oro_vigilia",
            smooth=True,
        )

    # Travesaño inferior y repisa frontal de tizas y tablillas
    sb.add_box((0.0, -0.04, 0.64), (post_x * 2.0, 0.12, 0.12), "madera_cedro_vigilia", bevel=0.012)
    sb.add_box((0.0, -0.22, 0.90), (2.22, 0.24, 0.075), "madera_clara_marco", bevel=0.012)
    # Tizas y pinceles sobre la repisa
    for cx_ch in (-0.64, -0.46, 0.52):
        sb.add_tube(
            [Vector((cx_ch - 0.06, -0.24, 0.955)), Vector((cx_ch + 0.06, -0.22, 0.955))],
            [0.014, 0.013],
            radial_segments=5,
            default_mat="estuco_cera_vela",
        )

    # Gran marco tallado de la pizarra (Z = 0.94 .. 2.48 m, ancho 2.16 m)
    board_z = 1.71
    board_w = 2.04
    board_h = 1.46
    # Panel de pizarra oscura (visible por delante y por detrás)
    sb.add_box((0.0, -0.04, board_z), (board_w - 0.14, 0.08, board_h - 0.14), "piedra_pizarra_nocturna")
    # Moldura perimetral del marco de cedro
    sb.add_box((0.0, -0.04, board_z + board_h * 0.5), (board_w + 0.10, 0.15, 0.12), "madera_cedro_vigilia", bevel=0.014)
    sb.add_box((0.0, -0.04, board_z - board_h * 0.5), (board_w + 0.10, 0.15, 0.12), "madera_cedro_vigilia", bevel=0.014)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (board_w * 0.5), -0.04, board_z), (0.12, 0.15, board_h), "madera_cedro_vigilia", bevel=0.014)

    # 4 ESCUADRAS ESQUINERAS DE BRONCE (materialKind = 6) con remaches dorados
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            bx = sx * (board_w * 0.5 + 0.01)
            bz = board_z + sz * (board_h * 0.5 + 0.01)
            # Brazo horizontal y vertical de la escuadra
            sb.add_box((bx - sx * 0.16, -0.04, bz), (0.34, 0.175, 0.095), "bronce_vigilia", bevel=0.008)
            sb.add_box((bx, -0.04, bz - sz * 0.16), (0.095, 0.175, 0.34), "bronce_vigilia", bevel=0.008)
            # Remaches dorados en el frente y dorso
            for sy in (-1.0, 1.0):
                sb.add_ellipsoid(
                    Vector((bx - sx * 0.04, -0.04 + sy * 0.095, bz - sz * 0.04)),
                    (0.024, 0.014, 0.024),
                    subdiv=0,
                    default_mat="oro_vigilia",
                )
                sb.add_ellipsoid(
                    Vector((bx - sx * 0.24, -0.04 + sy * 0.092, bz)),
                    (0.018, 0.012, 0.018),
                    subdiv=0,
                    default_mat="oro_vigilia",
                )

    # Placa superior de bronce en el frontón del marco
    sb.add_box((0.0, -0.09, board_z + board_h * 0.5 + 0.02), (0.64, 0.06, 0.14), "bronce_vigilia", bevel=0.010)
    sb.add_box((0.0, -0.115, board_z + board_h * 0.5 + 0.02), (0.46, 0.02, 0.075), "oro_vigilia")

    # Etiquetas de pergamino clavadas en la pizarra (3 filas x 4 tarjetas) con chinchetas doradas
    card_rows = (2.10, 1.72, 1.34)
    card_cols = (-0.66, -0.22, 0.22, 0.66)
    for ri, cz in enumerate(card_rows):
        for ci, cx in enumerate(card_cols):
            tilt = 0.05 * math.sin(ri * 2.1 + ci * 1.7)
            cmat = "estuco_pergamino_etiqueta" if (ri + ci) % 2 == 0 else "estuco_pergamino_tinta"
            sb.add_box((cx, -0.092, cz), (0.32, 0.014, 0.20), cmat, rot=(0.0, tilt, 0.0))
            # Línea de escritura simbólica
            sb.add_box((cx, -0.102, cz + 0.02), (0.22, 0.006, 0.024), "piedra_pizarra_nocturna", rot=(0.0, tilt, 0.0))
            sb.add_box((cx - 0.02, -0.102, cz - 0.03), (0.16, 0.006, 0.018), "piedra_pizarra_nocturna", rot=(0.0, tilt, 0.0))
            # Chincheta de oro
            sb.add_ellipsoid(Vector((cx, -0.104, cz + 0.075)), (0.014, 0.010, 0.014), subdiv=0, default_mat="oro_vigilia")

    # CORONA DE FAROLES (arco de hierro forjado + farol central ámbar + 2 farolillos lunares, Z = 2.48 .. 3.12 m)
    crown_pts = [
        cubic_bezier(
            Vector((-0.96, -0.04, 2.52)),
            Vector((-0.56, -0.04, 3.06)),
            Vector((0.56, -0.04, 3.06)),
            Vector((0.96, -0.04, 2.52)),
            i / 10.0,
        )
        for i in range(11)
    ]
    sb.add_tube(crown_pts, [0.026] * 11, radial_segments=6, default_mat="hierro_herraje")
    # Remate central y farol cálido proyectado hacia el frente para alumbrar los nombres
    sb.add_tube(
        [Vector((0.0, -0.04, 2.92)), Vector((0.0, -0.34, 2.98))],
        [0.022, 0.018],
        radial_segments=5,
        default_mat="bronce_vigilia",
    )
    _add_hanging_lantern(sb, Vector((0.0, -0.34, 2.98)), rod_len=0.06, scale=0.72, glass_mat="vidrio_farol_ambar")
    # Dos globos lunares flanqueando la corona y volutas laterales de hierro
    for sx in (-1.0, 1.0):
        sb.add_lathe(
            [(0.06, 2.66), (0.04, 2.74), (0.075, 2.78)],
            segments=8,
            center=Vector((sx * 0.62, -0.08, 0.0)),
            default_mat="bronce_vigilia",
            smooth=True,
        )
        sb.add_ellipsoid(
            Vector((sx * 0.62, -0.08, 2.88)),
            (0.085, 0.085, 0.095),
            subdiv=1,
            default_mat="vidrio_farol_luna_emissive",
        )
        _add_scroll_bracket(
            sb,
            Vector((sx * 0.98, -0.04, 2.58)),
            Vector((sx * 1.18, -0.04, 2.74)),
            Vector((sx * 0.88, -0.04, 2.94)),
            Vector((sx * 0.66, -0.04, 2.76)),
            radius=0.014,
            steps=7,
            mat_name="bronce_vigilia",
        )
    # Caja de etiquetas de reserva fijada al costado derecho del caballete + puntero de madera
    sb.add_box((post_x + 0.16, -0.04, 1.16), (0.18, 0.22, 0.24), "madera_tablilla_letrero", bevel=0.008)
    sb.add_box((post_x + 0.16, -0.04, 1.31), (0.12, 0.16, 0.09), "estuco_pergamino_etiqueta", rot=(0.0, 0.08, 0.0))
    sb.add_tube(
        [Vector((-0.86, -0.24, 0.96)), Vector((0.12, -0.26, 0.96))],
        [0.011, 0.006],
        radial_segments=5,
        default_mat="madera_lanzadera_pulida",
    )
    # Pináculo superior dorado
    sb.add_lathe(
        [(0.048, 2.92), (0.028, 3.04), (0.010, 3.16)],
        segments=8,
        center=Vector((0.0, -0.04, 0.0)),
        default_mat="oro_vigilia",
        smooth=True,
    )

    return sb, True


# ---------------------------------------------------------------------------
# 4. farol_luna_insomnio (~1.1 x 1.1 x 3.9 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_farol_luna_insomnio() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("farol_luna_insomnio")

    # Plinto octagonal de piedra tallada (Z = 0.0 .. 0.34 m)
    sb.add_lathe(
        [(0.34, 0.0), (0.34, 0.16), (0.28, 0.22), (0.25, 0.34)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "piedra_talla_sombra" if i == 0 else "piedra_pedestal_clara",
        smooth=False,
    )

    # Pedestal estriado de hierro pavonado y fuste esbelto con collares de latón (Z = 0.34 .. 3.06 m)
    shaft_prof = [
        (0.22, 0.34), (0.19, 0.42), (0.14, 0.66), (0.16, 0.72),
        (0.105, 0.80), (0.082, 1.38), (0.098, 1.44), (0.072, 1.50),
        (0.062, 2.48), (0.086, 2.55), (0.058, 2.62),
        (0.054, 2.94), (0.115, 3.04), (0.135, 3.10),
    ]
    sb.add_lathe(
        shaft_prof,
        segments=14,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: (
            "bronce_vigilia" if i in (2, 5, 6, 8, 9, 12) else "hierro_pavonado"
        ),
        flute_fn=lambda idx, th: (1.0 + 0.06 * math.cos(8.0 * th)) if idx in (1, 2, 3) else 1.0,
        smooth=True,
    )
    # 4 volutas de hierro forjado en la base del fuste descansando sobre el plinto
    for k in range(4):
        ang = (2.0 * math.pi * k) / 4.0
        ca, sa = math.cos(ang), math.sin(ang)
        _add_scroll_bracket(
            sb,
            Vector((ca * 0.27, sa * 0.27, 0.34)),
            Vector((ca * 0.30, sa * 0.30, 0.56)),
            Vector((ca * 0.20, sa * 0.20, 0.74)),
            Vector((ca * 0.11, sa * 0.11, 0.86)),
            radius=0.017,
            steps=7,
            mat_name="hierro_herraje",
        )
    # Brazo curvo secundario a la izquierda con pequeño farolillo piloto ámbar
    _add_scroll_bracket(
        sb,
        Vector((-0.06, 0.0, 2.66)),
        Vector((-0.26, 0.0, 2.86)),
        Vector((-0.44, 0.0, 2.88)),
        Vector((-0.48, 0.0, 2.78)),
        radius=0.015,
        steps=7,
        mat_name="hierro_herraje",
    )
    _add_hanging_lantern(sb, Vector((-0.48, 0.0, 2.78)), rod_len=0.08, scale=0.58, glass_mat="vidrio_farol_ambar")

    # Barra apoyaescalera de hierro y latón con 2 volutas a Z = 2.56 m
    sb.add_tube(
        [Vector((-0.34, 0.0, 2.55)), Vector((0.34, 0.0, 2.55))],
        [0.018, 0.018],
        radial_segments=6,
        default_mat="hierro_herraje",
    )
    for sx in (-1.0, 1.0):
        sb.add_ellipsoid(Vector((sx * 0.36, 0.0, 2.55)), (0.032, 0.032, 0.032), subdiv=0, default_mat="oro_vigilia")
        _add_scroll_bracket(
            sb,
            Vector((sx * 0.06, 0.0, 2.30)),
            Vector((sx * 0.16, 0.0, 2.34)),
            Vector((sx * 0.24, 0.0, 2.44)),
            Vector((sx * 0.28, 0.0, 2.55)),
            radius=0.014,
            steps=6,
            mat_name="bronce_vigilia",
        )

    # Pequeño letrero de calle en pergamino colgando a media altura (Z = 2.18 m)
    sb.add_tube(
        [Vector((0.06, 0.0, 2.38)), Vector((0.46, 0.0, 2.38))],
        [0.013, 0.011],
        radial_segments=5,
        default_mat="hierro_herraje",
    )
    _add_hanging_slat(
        sb,
        Vector((0.28, 0.0, 2.18)),
        width=0.36,
        height=0.18,
        depth=0.030,
        tilt_y=0.04,
        hang_z=2.38,
    )

    # Cesta calada de 4 volutas de hierro forjado acunando el globo lunar (Z = 3.04 .. 3.68 m)
    z_globe = 3.38
    globe_r = 0.24
    for k in range(4):
        ang = (2.0 * math.pi * k) / 4.0 + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        _add_scroll_bracket(
            sb,
            Vector((ca * 0.10, sa * 0.10, 2.98)),
            Vector((ca * 0.34, sa * 0.34, 3.12)),
            Vector((ca * 0.34, sa * 0.34, 3.56)),
            Vector((ca * 0.11, sa * 0.11, 3.68)),
            radius=0.016,
            steps=8,
            mat_name="hierro_herraje",
        )

    # Aro ecuatorial de bronce y aro meridiano en luna creciente rodeando el globo
    sb.add_torus(
        center=Vector((0.0, 0.0, z_globe)),
        major_r=globe_r + 0.032,
        minor_rx=0.016,
        axis="Z",
        major_segs=18,
        minor_segs=6,
        mat_name="bronce_vigilia",
    )
    sb.add_torus(
        center=Vector((0.0, 0.0, z_globe)),
        major_r=globe_r + 0.055,
        minor_rx=0.018,
        axis="Y",
        major_segs=18,
        minor_segs=6,
        mat_name="oro_vigilia",
    )

    # GLOBO DE VIDRIO LUNAR EMISIVO (materialKind = 8) con filamento cálido
    sb.add_ellipsoid(
        Vector((0.0, 0.0, z_globe)),
        (globe_r, globe_r, globe_r * 1.06),
        subdiv=2,
        default_mat="vidrio_farol_luna_emissive",
        smooth=True,
    )

    # Casquete superior calado + pináculo de media luna dorada (Z = 3.62 .. 3.94 m)
    sb.add_lathe(
        [(0.14, 3.62), (0.16, 3.66), (0.08, 3.74), (0.036, 3.84), (0.012, 3.94)],
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "oro_vigilia" if i >= 2 else "hierro_herraje",
        smooth=True,
    )
    # Semicírculo lunar de latón rematando el farol
    crescent_pts = [
        Vector((math.cos(a) * 0.10, 0.0, 3.84 + math.sin(a) * 0.10))
        for a in [math.radians(-40 + 26 * i) for i in range(8)]
    ]
    sb.add_tube(crescent_pts, [0.014, 0.018, 0.020, 0.022, 0.020, 0.018, 0.014, 0.008], radial_segments=5, default_mat="oro_vigilia")

    return sb, True


# ---------------------------------------------------------------------------
# 5. mesa_tintas_etiquetas (~2.3 x 1.2 x 1.85 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_mesa_tintas_etiquetas() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("mesa_tintas_etiquetas")

    table_w = 2.16
    table_d = 1.04
    top_z = 0.88

    # 4 patas torneadas de cedro con zapatas de latón
    leg_x = table_w * 0.5 - 0.14
    leg_y = table_d * 0.5 - 0.12
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_lathe(
                [
                    (0.048, 0.0), (0.044, 0.10), (0.038, 0.24),
                    (0.056, 0.36), (0.040, 0.52), (0.054, 0.72), (0.056, top_z - 0.04),
                ],
                segments=8,
                center=Vector((sx * leg_x, sy * leg_y, 0.0)),
                mat_fn=lambda i, _th: "bronce_vigilia" if i == 0 else "madera_cedro_oscura",
                smooth=True,
            )

    # Chambrana inferior y faldón con dos cajones frontales y tiradores de bronce
    for sx in (-1.0, 1.0):
        sb.add_box((sx * leg_x, 0.0, 0.22), (0.06, leg_y * 2.0, 0.065), "madera_cedro_vigilia", bevel=0.006)
    sb.add_box((0.0, 0.10, 0.22), (leg_x * 2.0, 0.065, 0.065), "madera_cedro_vigilia", bevel=0.006)
    sb.add_box((0.0, 0.0, top_z - 0.11), (table_w - 0.18, table_d - 0.16, 0.15), "madera_cedro_vigilia", bevel=0.010)
    for sx in (-0.48, 0.48):
        sb.add_box((sx, -table_d * 0.5 + 0.07, top_z - 0.11), (0.76, 0.036, 0.115), "madera_cedro_oscura", bevel=0.006)
        sb.add_torus(
            center=Vector((sx, -table_d * 0.5 + 0.04, top_z - 0.12)),
            major_r=0.032,
            minor_rx=0.008,
            axis="Y",
            major_segs=10,
            minor_segs=5,
            mat_name="oro_vigilia",
        )

    # Tablero principal de cedro biselado con esquineros de hierro
    sb.add_box((0.0, 0.0, top_z), (table_w, table_d, 0.072), "madera_cedro_vigilia", bevel=0.014)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_box(
                (sx * (table_w * 0.5 - 0.02), sy * (table_d * 0.5 - 0.02), top_z),
                (0.08, 0.08, 0.08),
                "hierro_herraje",
                bevel=0.006,
            )

    # BASTIDOR COLGANTE DE ETIQUETAS en el borde trasero (+Y, Z = 0.90 .. 1.84 m)
    rack_y = table_d * 0.5 - 0.12
    rack_x = table_w * 0.5 - 0.16
    rack_top_z = 1.78
    for sx in (-1.0, 1.0):
        sb.add_lathe(
            [
                (0.048, top_z + 0.02), (0.036, 1.24), (0.046, 1.32),
                (0.034, rack_top_z - 0.04), (0.052, rack_top_z + 0.02), (0.018, rack_top_z + 0.10),
            ],
            segments=8,
            center=Vector((sx * rack_x, rack_y, 0.0)),
            mat_fn=lambda i, _th: "oro_vigilia" if i >= 4 else "madera_cedro_oscura",
            smooth=True,
        )
    # Travesaño superior de madera + 2 varillas de bronce con etiquetas colgantes
    sb.add_box((0.0, rack_y, rack_top_z - 0.02), (rack_x * 2.0 + 0.16, 0.065, 0.065), "madera_cedro_vigilia", bevel=0.008)
    for rz in (1.66, 1.36):
        sb.add_tube(
            [Vector((-rack_x, rack_y, rz)), Vector((rack_x, rack_y, rz))],
            [0.011, 0.011],
            radial_segments=5,
            default_mat="bronce_vigilia",
        )
    # 7 tarjetas de pergamino colgando del bastidor en dos hileras
    tag_specs = [
        (-0.68, 1.52, 1.66, 0.06),
        (-0.24, 1.50, 1.66, -0.05),
        (0.22, 1.52, 1.66, 0.04),
        (0.68, 1.51, 1.66, -0.06),
        (-0.46, 1.21, 1.36, -0.04),
        (0.02, 1.22, 1.36, 0.05),
        (0.48, 1.20, 1.36, -0.05),
    ]
    for tx, tz, hang_z, tilt in tag_specs:
        sb.add_tube(
            [Vector((tx, rack_y, tz + 0.08)), Vector((tx, rack_y, hang_z))],
            [0.005, 0.005],
            radial_segments=4,
            default_mat="estuco_lona_crema",
        )
        sb.add_box(
            (tx, rack_y - 0.01, tz),
            (0.24, 0.014, 0.16),
            "estuco_pergamino_etiqueta" if abs(tx) > 0.3 else "estuco_pergamino_tinta",
            rot=(0.0, tilt, 0.0),
        )
        sb.add_ellipsoid(Vector((tx, rack_y - 0.012, tz + 0.065)), (0.012, 0.010, 0.012), subdiv=0, default_mat="oro_vigilia")

    # Libro de actas abierto en el centro de la mesa (Z = top_z + 0.036)
    z_surf = top_z + 0.036
    sb.add_box((-0.04, -0.04, z_surf + 0.014), (0.64, 0.44, 0.028), "estuco_cuero_folio", rot=(0.0, 0.0, 0.05), bevel=0.006)
    for sx in (-1.0, 1.0):
        sb.add_box(
            (-0.04 + sx * 0.145, -0.04, z_surf + 0.036),
            (0.27, 0.38, 0.022),
            "estuco_pergamino_etiqueta",
            rot=(0.0, -sx * 0.06, 0.05),
        )

    # Pilas de tarjetas en blanco atadas con cinta carmín a la izquierda
    for stack_x, stack_y, h_st, yaw in (
        (-0.74, -0.14, 0.13, 0.12),
        (-0.56, 0.12, 0.09, -0.18),
        (-0.82, 0.16, 0.07, 0.25),
    ):
        sb.add_box((stack_x, stack_y, z_surf + h_st * 0.5), (0.24, 0.16, h_st), "estuco_pergamino_etiqueta", rot=(0.0, 0.0, yaw), bevel=0.005)
        sb.add_box((stack_x, stack_y, z_surf + h_st * 0.5), (0.042, 0.172, h_st + 0.008), "estuco_lona_carmin", rot=(0.0, 0.0, yaw))

    # Dos tinteros torneados (cobalto y hierro) con plumas de escribano
    for ix, iy, imat, q_dir in (
        (0.42, -0.16, "estuco_ceramica_cobalto", Vector((0.12, 0.08, 0.26))),
        (0.56, 0.02, "hierro_pavonado", Vector((0.09, -0.06, 0.24))),
    ):
        sb.add_lathe(
            [(0.058, z_surf), (0.064, z_surf + 0.055), (0.036, z_surf + 0.085), (0.044, z_surf + 0.105)],
            segments=8,
            center=Vector((ix, iy, 0.0)),
            mat_fn=lambda i, _th, m=imat: "bronce_vigilia" if i == 2 else m,
            smooth=True,
        )
        # Caña y pluma curvada
        p_base = Vector((ix, iy, z_surf + 0.08))
        p_tip = p_base + q_dir
        sb.add_tube([p_base, p_tip], [0.007, 0.004], radial_segments=4, default_mat="estuco_cera_vela")
        sb.add_curved_blade(
            origin=p_base.lerp(p_tip, 0.35),
            forward=q_dir,
            up=Vector((0.0, -1.0, 0.3)),
            length=0.19,
            max_width=0.048,
            arch_up=0.012,
            tip_drop=0.010,
            mat_name="estuco_pergamino_etiqueta",
            steps=4,
        )

    # CANDELABRO DE BRONCE (materialKind = 6) + VELA Y LLAMA ÁMBAR (materialKind = 8) a la derecha
    cx_c, cy_c = 0.78, -0.14
    sb.add_lathe(
        [
            (0.115, z_surf), (0.125, z_surf + 0.022), (0.042, z_surf + 0.036),
            (0.032, z_surf + 0.14), (0.054, z_surf + 0.17), (0.030, z_surf + 0.20),
            (0.068, z_surf + 0.23), (0.052, z_surf + 0.25),
        ],
        segments=10,
        center=Vector((cx_c, cy_c, 0.0)),
        mat_fn=lambda i, _th: "oro_vigilia" if i in (0, 3, 6) else "bronce_vigilia",
        smooth=True,
    )
    # Asa curva del palmatoria
    _add_scroll_bracket(
        sb,
        Vector((cx_c + 0.09, cy_c, z_surf + 0.02)),
        Vector((cx_c + 0.17, cy_c, z_surf + 0.04)),
        Vector((cx_c + 0.17, cy_c, z_surf + 0.11)),
        Vector((cx_c + 0.07, cy_c, z_surf + 0.09)),
        radius=0.011,
        steps=6,
        mat_name="bronce_vigilia",
    )
    # Cirio de cera y llama emisiva cálida + brazo secundario formando candelabro doble
    sb.add_lathe(
        [(0.034, z_surf + 0.24), (0.032, z_surf + 0.44), (0.024, z_surf + 0.46)],
        segments=8,
        center=Vector((cx_c, cy_c, 0.0)),
        default_mat="estuco_cera_vela",
        smooth=True,
    )
    sb.add_ellipsoid(
        Vector((cx_c, cy_c, z_surf + 0.515)),
        (0.028, 0.028, 0.058),
        subdiv=1,
        default_mat="vidrio_farol_ambar",
    )
    # Segundo brazo curvado del candelabro con segunda vela encendida
    c2_x, c2_y = cx_c - 0.14, cy_c + 0.06
    _add_scroll_bracket(
        sb,
        Vector((cx_c - 0.02, cy_c, z_surf + 0.15)),
        Vector((cx_c - 0.10, cy_c + 0.02, z_surf + 0.12)),
        Vector((c2_x, c2_y, z_surf + 0.16)),
        Vector((c2_x, c2_y, z_surf + 0.23)),
        radius=0.011,
        steps=6,
        mat_name="oro_vigilia",
    )
    sb.add_lathe(
        [(0.050, z_surf + 0.22), (0.036, z_surf + 0.24)],
        segments=8,
        center=Vector((c2_x, c2_y, 0.0)),
        default_mat="bronce_vigilia",
        smooth=True,
    )
    sb.add_lathe(
        [(0.026, z_surf + 0.24), (0.024, z_surf + 0.37), (0.018, z_surf + 0.385)],
        segments=8,
        center=Vector((c2_x, c2_y, 0.0)),
        default_mat="estuco_cera_vela",
        smooth=True,
    )
    sb.add_ellipsoid(
        Vector((c2_x, c2_y, z_surf + 0.435)),
        (0.024, 0.024, 0.048),
        subdiv=1,
        default_mat="vidrio_farol_ambar",
    )
    # Sello de lacre de bronce + libros de registro apilados en la esquina trasera derecha
    sb.add_lathe(
        [(0.026, z_surf), (0.018, z_surf + 0.025), (0.024, z_surf + 0.068), (0.012, z_surf + 0.088)],
        segments=8,
        center=Vector((0.36, 0.16, 0.0)),
        mat_fn=lambda i, _th: "madera_cedro_oscura" if i >= 2 else "oro_vigilia",
        smooth=True,
    )
    sb.add_box((0.68, 0.20, z_surf + 0.028), (0.34, 0.26, 0.056), "estuco_cuero_folio", rot=(0.0, 0.0, -0.14), bevel=0.006)
    sb.add_box((0.66, 0.21, z_surf + 0.076), (0.30, 0.23, 0.044), "estuco_lona_indigo", rot=(0.0, 0.0, 0.08), bevel=0.005)
    # Farolillo de mesa con vidrio lunar en la esquina izquierda trasera
    _add_hanging_lantern(
        sb,
        Vector((-rack_x + 0.06, rack_y - 0.14, rack_top_z - 0.04)),
        rod_len=0.14,
        scale=0.62,
        glass_mat="vidrio_farol_ambar",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 6. telar_memoria_bastidor (~2.4 x 1.2 x 2.7 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_telar_memoria_bastidor() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("telar_memoria_bastidor")

    frame_x = 0.96  # ancho interior ~1.76 m
    # Dos pies de caballete biselados con zapatas de hierro y montantes verticales (Z = 0.0 .. 2.38 m)
    for sx in (-1.0, 1.0):
        px = sx * frame_x
        # Patín de apoyo en Y
        sb.add_box((px, 0.0, 0.075), (0.18, 1.14, 0.15), "madera_cedro_oscura", bevel=0.020)
        # Montante principal
        sb.add_box((px, 0.0, 1.24), (0.14, 0.16, 2.26), "madera_cedro_vigilia", bevel=0.016)
        # Dos contrafuertes inclinados hacia delante y atrás
        for sy in (-1.0, 1.0):
            sb.add_tube(
                [Vector((px, sy * 0.46, 0.13)), Vector((px, sy * 0.08, 0.88))],
                [0.048, 0.042],
                radial_segments=6,
                default_mat="madera_cedro_oscura",
            )
            sb.add_box((px, sy * 0.48, 0.16), (0.19, 0.09, 0.045), "hierro_herraje", bevel=0.006)
        # Herrajes de bronce en las uniones de rodillos y remate superior
        for rz in (0.62, 1.98):
            sb.add_box((px, 0.0, rz), (0.17, 0.20, 0.14), "bronce_vigilia", bevel=0.008)
        sb.add_lathe(
            [(0.088, 2.36), (0.054, 2.46), (0.032, 2.54), (0.014, 2.62)],
            segments=8,
            center=Vector((px, 0.0, 0.0)),
            default_mat="oro_vigilia",
            smooth=True,
        )

    # Travesaños estructurales inferior y superior
    sb.add_box((0.0, 0.0, 0.28), (frame_x * 2.0 + 0.10, 0.12, 0.12), "madera_cedro_oscura", bevel=0.012)
    sb.add_box((0.0, 0.0, 2.28), (frame_x * 2.0 + 0.24, 0.15, 0.13), "madera_cedro_oscura", bevel=0.014)

    # Dos rodillos cilíndricos de urdimbre (en Z = 0.62 y Z = 1.98 m) con ruedas dentadas de bronce y manivela
    for rz in (0.62, 1.98):
        sb.add_tube(
            [Vector((-frame_x - 0.16, 0.0, rz)), Vector((frame_x + 0.16, 0.0, rz))],
            [0.072, 0.072],
            radial_segments=10,
            default_mat="madera_clara_marco",
        )
        # Rueda de trinquete de bronce a la derecha
        sb.add_torus(
            center=Vector((frame_x + 0.12, 0.0, rz)),
            major_r=0.115,
            minor_rx=0.022,
            axis="X",
            major_segs=14,
            minor_segs=5,
            mat_name="bronce_vigilia",
        )
    # Manivela de tensión lateral
    sb.add_tube(
        [
            Vector((frame_x + 0.16, 0.0, 0.62)),
            Vector((frame_x + 0.22, -0.18, 0.68)),
            Vector((frame_x + 0.34, -0.18, 0.68)),
        ],
        [0.020, 0.018, 0.022],
        radial_segments=6,
        default_mat="bronce_vigilia",
    )

    # 13 cuerdas de urdimbre tensadas entre ambos rodillos (alternando plano delantero/trasero para el paso)
    n_warp = 13
    for i in range(n_warp):
        wx = -0.76 + (1.52 * i) / (n_warp - 1)
        wy_mid = -0.032 if (i % 2 == 0) else 0.032
        w_mat = "estuco_lona_crema" if (i % 3 != 1) else "estuco_lona_indigo"
        sb.add_tube(
            [Vector((wx, 0.0, 0.64)), Vector((wx, wy_mid, 1.32)), Vector((wx, 0.0, 1.96))],
            [0.0085, 0.0085, 0.0085],
            radial_segments=4,
            default_mat=w_mat,
        )

    # Paño de tapiz nocturno tejido en el tercio inferior del telar (Z = 0.68 .. 1.20 m) con franjas de color
    band_mats = ("estuco_lona_indigo", "estuco_lona_esmeralda", "estuco_lona_crema", "estuco_lona_carmin", "estuco_lona_indigo")
    for bi, bmat in enumerate(band_mats):
        bz = 0.74 + bi * 0.105
        sb.add_box((0.0, 0.0, bz), (1.56, 0.034, 0.102), bmat, bevel=0.006)
    # Barra lizo / peine de madera atravesando la urdimbre a Z = 1.46 m
    sb.add_box((0.0, -0.02, 1.46), (1.84, 0.055, 0.075), "madera_clara_marco", bevel=0.008)

    # DOS LANZADERAS DE MADERA PULIDA (una reposando en el tejido, otra colgada al costado)
    for sh_c, sh_rot in (
        (Vector((0.28, -0.06, 1.24)), (0.0, 0.14, 0.08)),
        (Vector((-frame_x - 0.10, -0.02, 1.44)), (0.0, math.radians(82.0), 0.0)),
    ):
        sb.add_ellipsoid(sh_c, (0.22, 0.042, 0.034), rot_euler=sh_rot, subdiv=1, default_mat="madera_lanzadera_pulida")
        sb.add_ellipsoid(sh_c, (0.09, 0.046, 0.038), rot_euler=sh_rot, subdiv=0, default_mat="oro_vigilia")

    # ARCO CORONA DE CAMPANILLAS TUBULARES DE BRONCE (materialKind = 6, Z = 2.28 .. 2.74 m)
    chime_arch = [
        cubic_bezier(
            Vector((-0.82, 0.0, 2.34)),
            Vector((-0.46, 0.0, 2.74)),
            Vector((0.46, 0.0, 2.74)),
            Vector((0.82, 0.0, 2.34)),
            i / 10.0,
        )
        for i in range(11)
    ]
    sb.add_tube(chime_arch, [0.022] * 11, radial_segments=6, default_mat="bronce_vigilia")
    # 7 tubos resonantes graduados de latón/oro colgando bajo el arco
    chime_xs = (-0.54, -0.36, -0.18, 0.0, 0.18, 0.36, 0.54)
    for idx, cx in enumerate(chime_xs):
        u = (cx + 0.82) / 1.64
        z_arch = 2.34 + 0.30 * math.sin(u * math.pi)
        pipe_len = 0.24 + 0.12 * (1.0 - abs(cx) / 0.60)
        sb.add_tube(
            [Vector((cx, 0.0, z_arch)), Vector((cx, 0.0, z_arch - 0.06))],
            [0.005, 0.005],
            radial_segments=4,
            default_mat="hierro_herraje",
        )
        sb.add_tube(
            [Vector((cx, 0.0, z_arch - 0.06)), Vector((cx, 0.0, z_arch - 0.06 - pipe_len))],
            [0.022, 0.022],
            radial_segments=7,
            default_mat="oro_vigilia" if idx % 2 == 0 else "bronce_vigilia",
        )
    # Dos pequeños broches de vidrio lunar en los hombros del arco + péndulo percutor central
    for sx in (-1.0, 1.0):
        sb.add_ellipsoid(
            Vector((sx * 0.82, 0.0, 2.38)),
            (0.052, 0.052, 0.052),
            subdiv=1,
            default_mat="vidrio_farol_luna_emissive",
        )
    # Péndulo de arrullo de bronce y lenteja dorada suspendido al frente del arco de campanillas
    sb.add_tube(
        [Vector((0.0, -0.09, 2.64)), Vector((0.10, -0.11, 2.08))],
        [0.009, 0.008],
        radial_segments=5,
        default_mat="bronce_vigilia",
    )
    sb.add_ellipsoid(
        Vector((0.11, -0.11, 2.04)),
        (0.072, 0.026, 0.072),
        subdiv=1,
        default_mat="oro_vigilia",
    )
    # Cesto de madera con 3 madejas de hilo nocturno apoyado junto al pie izquierdo
    bx_y, by_y = -frame_x - 0.24, -0.22
    sb.add_lathe(
        [(0.16, 0.0), (0.21, 0.14), (0.23, 0.30), (0.19, 0.30), (0.17, 0.12)],
        segments=10,
        center=Vector((bx_y, by_y, 0.0)),
        default_mat="madera_tablilla_letrero",
        smooth=True,
        cap_top=False,
    )
    for y_off, y_mat in (
        (Vector((-0.05, -0.04, 0.28)), "estuco_lona_indigo"),
        (Vector((0.06, -0.02, 0.30)), "estuco_lona_crema"),
        (Vector((0.0, 0.06, 0.33)), "estuco_lona_esmeralda"),
    ):
        sb.add_ellipsoid(Vector((bx_y, by_y, 0.0)) + y_off, (0.082, 0.072, 0.078), subdiv=1, default_mat=y_mat)

    return sb, True


# ---------------------------------------------------------------------------
# 7. altar_olvido_reloj (~2.0 x 2.0 x 3.2 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_altar_olvido_reloj() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("altar_olvido_reloj")

    # Pedestal octagonal monumental escalonado de piedra y bandas de bronce (Z = 0.0 .. 1.04 m)
    ped_prof = [
        (0.98, 0.0), (0.98, 0.16), (0.86, 0.22),
        (0.84, 0.38), (0.70, 0.46), (0.62, 0.52),
        (0.56, 0.84), (0.68, 0.94), (0.74, 1.02), (0.66, 1.06),
    ]
    sb.add_lathe(
        ped_prof,
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: (
            "bronce_vigilia" if i in (3, 7) else ("piedra_pedestal_azulada" if i in (1, 5) else "piedra_pedestal_clara")
        ),
        smooth=False,
    )
    # 4 contrafuertes radiales de cedro, volutas de bronce y velones de vigilia en las esquinas del pedestal
    for k in range(4):
        ang = (2.0 * math.pi * k) / 4.0 + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_box(
            (ca * 0.72, sa * 0.72, 0.60),
            (0.22, 0.14, 0.52),
            "madera_cedro_oscura",
            rot=(0.0, 0.0, ang),
            bevel=0.014,
        )
        _add_scroll_bracket(
            sb,
            Vector((ca * 0.84, sa * 0.84, 0.38)),
            Vector((ca * 0.90, sa * 0.90, 0.66)),
            Vector((ca * 0.76, sa * 0.76, 0.92)),
            Vector((ca * 0.64, sa * 0.64, 1.02)),
            radius=0.018,
            steps=6,
            mat_name="bronce_vigilia",
        )
        # Copa de bronce con velón cálido en cada esquina del altar (Z = 0.86..1.04 m)
        vx, vy = ca * 0.74, sa * 0.74
        sb.add_lathe(
            [(0.060, 0.86), (0.044, 0.90), (0.068, 0.94)],
            segments=8,
            center=Vector((vx, vy, 0.0)),
            default_mat="bronce_vigilia",
            smooth=True,
        )
        sb.add_lathe(
            [(0.036, 0.93), (0.034, 1.04)],
            segments=8,
            center=Vector((vx, vy, 0.0)),
            default_mat="estuco_cera_vela",
            smooth=True,
        )
        sb.add_ellipsoid(Vector((vx, vy, 1.085)), (0.026, 0.026, 0.046), subdiv=1, default_mat="vidrio_farol_ambar")

    # CUNA Y TEMPLO DEL RELOJ DE ARENA NOCTURNO (Z = 1.06 .. 2.48 m)
    z_hg_bot = 1.12
    z_hg_mid = 1.78
    z_hg_top = 2.44
    # Tapas circulares moldeadas de cedro y bronce (base y corona del reloj de arena)
    for z_plate, flip in ((z_hg_bot, 1.0), (z_hg_top, -1.0)):
        sb.add_lathe(
            [
                (0.56, z_plate - 0.05 * flip),
                (0.58, z_plate),
                (0.46, z_plate + 0.05 * flip),
                (0.36, z_plate + 0.08 * flip),
            ],
            segments=12,
            center=Vector((0.0, 0.0, 0.0)),
            mat_fn=lambda i, _th: "bronce_vigilia" if i in (0, 2) else "madera_cedro_vigilia",
            smooth=True,
        )

    # 4 columnas torneadas de latón sosteniendo la estructura del reloj de arena
    for k in range(4):
        ang = (2.0 * math.pi * k) / 4.0 + math.pi * 0.25
        cx, cy = math.cos(ang) * 0.44, math.sin(ang) * 0.44
        sb.add_lathe(
            [
                (0.044, z_hg_bot + 0.02), (0.032, z_hg_bot + 0.16),
                (0.028, z_hg_mid - 0.08), (0.048, z_hg_mid),
                (0.028, z_hg_mid + 0.08), (0.032, z_hg_top - 0.16),
                (0.044, z_hg_top - 0.02),
            ],
            segments=8,
            center=Vector((cx, cy, 0.0)),
            mat_fn=lambda i, _th: "oro_vigilia" if i in (2, 3) else "bronce_vigilia",
            smooth=True,
        )

    # DOS AROS ARMILARES DE BRONCE Y ORO ENLAZANDO EL RELOJ (materialKind = 6)
    sb.add_torus(
        center=Vector((0.0, 0.0, z_hg_mid)),
        major_r=0.58,
        minor_rx=0.026,
        axis="Y",
        major_segs=24,
        minor_segs=6,
        mat_name="oro_vigilia",
        rot_euler=(0.0, 0.0, math.radians(24.0)),
    )
    sb.add_torus(
        center=Vector((0.0, 0.0, z_hg_mid)),
        major_r=0.52,
        minor_rx=0.022,
        axis="Z",
        major_segs=24,
        minor_segs=6,
        mat_name="bronce_vigilia",
        rot_euler=(math.radians(22.0), math.radians(-16.0), 0.0),
    )

    # NÚCLEO DE ARENA LUMINOSA Y AMPOLLETAS DE VIDRIO (materialKind = 8)
    # Montículo inferior de arena resplandeciente + hilo central cayendo + cono superior de arena
    sand_prof = [
        (0.28, z_hg_bot + 0.08),
        (0.26, z_hg_bot + 0.24),
        (0.14, z_hg_bot + 0.44),
        (0.024, z_hg_mid - 0.12),
        (0.018, z_hg_mid),
        (0.032, z_hg_mid + 0.10),
        (0.20, z_hg_mid + 0.30),
        (0.27, z_hg_top - 0.18),
        (0.18, z_hg_top - 0.12),
    ]
    sb.add_lathe(
        sand_prof,
        segments=14,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "vidrio_farol_arena_emissive" if i in (2, 3, 4, 5) else "vidrio_farol_ambar",
        smooth=True,
    )
    # 6 nervios curvos de vidrio lunar trazando la silueta de las dos ampollas de cristal
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        rib_pts = [
            Vector((ca * 0.30, sa * 0.30, z_hg_bot + 0.07)),
            Vector((ca * 0.34, sa * 0.34, z_hg_bot + 0.28)),
            Vector((ca * 0.22, sa * 0.22, z_hg_mid - 0.16)),
            Vector((ca * 0.09, sa * 0.09, z_hg_mid)),
            Vector((ca * 0.22, sa * 0.22, z_hg_mid + 0.16)),
            Vector((ca * 0.34, sa * 0.34, z_hg_top - 0.28)),
            Vector((ca * 0.30, sa * 0.30, z_hg_top - 0.07)),
        ]
        sb.add_tube(rib_pts, [0.012] * len(rib_pts), radial_segments=4, default_mat="vidrio_farol_luna_emissive")
    # Collar de bronce ciñendo la cintura del reloj de arena
    sb.add_torus(
        center=Vector((0.0, 0.0, z_hg_mid)),
        major_r=0.105,
        minor_rx=0.018,
        axis="Z",
        major_segs=14,
        minor_segs=5,
        mat_name="oro_vigilia",
    )

    # ARCO DE CAMPANAS DE VIGILIA CORONANDO EL ALTAR (Z = 2.46 .. 3.22 m)
    yoke_pts = [
        cubic_bezier(
            Vector((-0.44, 0.0, z_hg_top + 0.03)),
            Vector((-0.42, 0.0, z_hg_top + 0.62)),
            Vector((0.42, 0.0, z_hg_top + 0.62)),
            Vector((0.44, 0.0, z_hg_top + 0.03)),
            i / 10.0,
        )
        for i in range(11)
    ]
    sb.add_tube(yoke_pts, [0.028] * 11, radial_segments=6, default_mat="bronce_vigilia")
    # 3 campanas graduadas de bronce bajo el yugo
    _add_chime_bell(sb, Vector((0.0, 0.0, z_hg_top + 0.47)), scale=0.92, bell_mat="oro_vigilia")
    _add_chime_bell(sb, Vector((-0.26, 0.0, z_hg_top + 0.38)), scale=0.68, bell_mat="bronce_vigilia")
    _add_chime_bell(sb, Vector((0.26, 0.0, z_hg_top + 0.38)), scale=0.68, bell_mat="bronce_vigilia")

    # Remate lunar dorado sobre la clave del arco (Z = 2.94 .. 3.22 m)
    sb.add_lathe(
        [(0.044, z_hg_top + 0.48), (0.024, z_hg_top + 0.64), (0.010, z_hg_top + 0.76)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="oro_vigilia",
        smooth=True,
    )
    sb.add_ellipsoid(
        Vector((0.0, 0.0, z_hg_top + 0.60)),
        (0.056, 0.056, 0.056),
        subdiv=1,
        default_mat="vidrio_farol_luna_emissive",
    )

    return sb, True


# ---------------------------------------------------------------------------
# Registro de los 7 modelos y corredor headless
# ---------------------------------------------------------------------------

ASSET_REGISTRY: List[Dict[str, object]] = [
    {
        "asset_id": "letrero_vigilia_arco",
        "category": "cap3_vigilia",
        "builder": build_letrero_vigilia_arco,
        "gallery_pos": [-9.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "botica_nocturna_puesto",
        "category": "cap3_vigilia",
        "builder": build_botica_nocturna_puesto,
        "gallery_pos": [-2.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "pizarra_nombres_plaza",
        "category": "cap3_vigilia",
        "builder": build_pizarra_nombres_plaza,
        "gallery_pos": [3.5, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "farol_luna_insomnio",
        "category": "cap3_vigilia",
        "builder": build_farol_luna_insomnio,
        "gallery_pos": [8.0, 6.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "mesa_tintas_etiquetas",
        "category": "cap3_vigilia",
        "builder": build_mesa_tintas_etiquetas,
        "gallery_pos": [-5.0, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "telar_memoria_bastidor",
        "category": "cap3_vigilia",
        "builder": build_telar_memoria_bastidor,
        "gallery_pos": [0.0, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "altar_olvido_reloj",
        "category": "cap3_vigilia",
        "builder": build_altar_olvido_reloj,
        "gallery_pos": [5.5, -4.0, 0.0],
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
    p = argparse.ArgumentParser(prog="cap3_vigilia.py")
    p.add_argument("--out-dir", required=True, help="Directorio destino para glb/ y cap3_vigilia_manifest.json")
    p.add_argument("--only", nargs="*", default=None, help="Lista opcional de IDs (CSV o separados por espacio)")
    p.add_argument("--skip-blend", action="store_true", help="Omitir escritura de cap3_vigilia.blend")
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

        blend_path = out_dir / "cap3_vigilia.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        blend_rel = "cap3_vigilia.blend"

    blender_ver = ".".join(str(x) for x in getattr(bpy.app, "version", (0, 0, 0)))
    manifest: Dict[str, object] = {
        "schema_version": 1,
        "library": "cap3_vigilia",
        "chapter": "cap-03-vigilia-de-los-nombres",
        "project": "oficio-del-agua",
        "blender_version": blender_ver,
        "units": "meters",
        "blend_file": blend_rel,
        "asset_count": len(manifest_assets),
        "total_triangles": sum(int(a["triangles"]) for a in manifest_assets),
        "total_glb_bytes": sum(int(a["glb_bytes"]) for a in manifest_assets),
        "assets": manifest_assets,
    }
    (out_dir / "cap3_vigilia_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(
        f"[cap3_vigilia] Built {manifest['asset_count']} assets | "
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
