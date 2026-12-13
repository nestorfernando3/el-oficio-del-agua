#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
"""Headless Blender builder for the 7 sculptural Cap. 4 assets (`cap-04-tiempo-detenido`).

Obra y geometría procedural 100% originales para *Oficio del Agua* (Época IV:
*El tiempo detenido y los talleres*). Compatible con Blender 3.6 LTS y 4.2 LTS
en modo headless (`--background --factory-startup`).

Uso:
    blender --background --factory-startup --python cap4_talleres.py -- \
        --out-dir <DIR> [--only id1,id2 ...] [--skip-blend]

Produce en <DIR>:
    - <DIR>/glb/<asset_id>.glb (7 GLB en origen con transformación identidad y AO en COLOR_0)
    - <DIR>/cap4_talleres_manifest.json
    - <DIR>/cap4_talleres.blend (salvo si se pasa --skip-blend)
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Callable, Dict, List, Optional, Sequence, Tuple


def _bootstrap_blender_lib() -> None:
    """Locate `blender_lib` and `blender_lib/encantos_y_mundo` from either staging or repo."""
    here = Path(__file__).resolve().parent
    candidates = [here, here.parent]
    for anc in (here, *here.parents):
        bl = anc / "blender_lib"
        if (bl / "encantos_y_mundo" / "sculpt_core.py").is_file():
            candidates.extend([bl / "encantos_y_mundo", bl])
            break
    for p in candidates:
        sp = str(p)
        if sp not in sys.path:
            sys.path.insert(0, sp)


_bootstrap_blender_lib()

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
# y bake_vertex_ao.py _RE_METALLIC / _RE_EMISSIVE)
# ---------------------------------------------------------------------------
# Categorías empaquetar.cjs:
#   1 -> teja
#   2 -> estuco|piedra|ladrillo|barro|coral
#   3 -> madera|cedro|banca|canoa|mecedora|carpinteria
#   6 -> metal|bronce|oro|dorado|laton|brass|hierro
#   8 -> vidrio_farol|ambar_luz|farol_luz|emissive

MATERIAL_SPECS: Dict[str, Dict[str, object]] = {
    # Teja colonial de barro cocido (categoría 1)
    "teja_barro_colonial": {"hex": "#A84A2E", "roughness": 0.80, "metallic": 0.0, "specular": 0.26},
    "teja_barro_sombra": {"hex": "#853822", "roughness": 0.84, "metallic": 0.0, "specular": 0.24},

    # Estuco colonial, piedra tallada, barro, papel, lacre y agua quieta (categoría 2)
    "estuco_cal_ocre": {"hex": "#DEC293", "roughness": 0.86, "metallic": 0.0, "specular": 0.22},
    "estuco_cal_crema": {"hex": "#EFE2C7", "roughness": 0.84, "metallic": 0.0, "specular": 0.24},
    "estuco_zocalo_terracota": {"hex": "#B76843", "roughness": 0.84, "metallic": 0.0, "specular": 0.24},
    "piedra_tallada_clara": {"hex": "#D1C4AE", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "piedra_tallada_sombra": {"hex": "#928777", "roughness": 0.88, "metallic": 0.0, "specular": 0.22},
    "piedra_basalto_oscura": {"hex": "#58544E", "roughness": 0.86, "metallic": 0.0, "specular": 0.24},
    "barro_brasa_crisol": {"hex": "#6E4132", "roughness": 0.84, "metallic": 0.0, "specular": 0.26},
    "estuco_papel_carta": {"hex": "#F1E4C5", "roughness": 0.82, "metallic": 0.0, "specular": 0.22},
    "estuco_papel_tinta": {"hex": "#D8C49C", "roughness": 0.82, "metallic": 0.0, "specular": 0.22},
    "estuco_lacre_carmin": {"hex": "#A62825", "roughness": 0.44, "metallic": 0.0, "specular": 0.46},
    "estuco_terciopelo_vino": {"hex": "#6E1D23", "roughness": 0.88, "metallic": 0.0, "specular": 0.18},
    "estuco_cordel_yute": {"hex": "#B79464", "roughness": 0.86, "metallic": 0.0, "specular": 0.20},
    "piedra_agua_quieta": {
        "hex": "#4E7F80", "roughness": 0.22, "metallic": 0.0, "specular": 0.65, "coat": 0.65,
    },

    # Maderas coloniales de cedro y roble (categoría 3)
    "madera_cedro_taller": {"hex": "#7C4626", "roughness": 0.66, "metallic": 0.0, "specular": 0.34},
    "madera_cedro_oscura": {"hex": "#522C17", "roughness": 0.62, "metallic": 0.0, "specular": 0.36},
    "madera_roble_banco": {"hex": "#8F5A33", "roughness": 0.70, "metallic": 0.0, "specular": 0.32},
    "madera_clara_moldura": {"hex": "#A87443", "roughness": 0.64, "metallic": 0.0, "specular": 0.34},

    # Metales: oro filigrana, bronce, latón, cobre, hierro forjado y acero (categoría 6)
    "oro_filigrana": {"hex": "#F8C63D", "roughness": 0.20, "metallic": 0.94, "specular": 0.74},
    "oro_envejecido": {"hex": "#DAA332", "roughness": 0.28, "metallic": 0.90, "specular": 0.68},
    "bronce_reloj": {"hex": "#C48B2F", "roughness": 0.32, "metallic": 0.86, "specular": 0.62},
    "laton_taller": {"hex": "#E0AE42", "roughness": 0.26, "metallic": 0.88, "specular": 0.66},
    "metal_cobre_hilo": {"hex": "#CC6C39", "roughness": 0.30, "metallic": 0.88, "specular": 0.64},
    "hierro_forjado": {"hex": "#333740", "roughness": 0.46, "metallic": 0.82, "specular": 0.52},
    "hierro_yunque_acero": {"hex": "#5C6573", "roughness": 0.36, "metallic": 0.88, "specular": 0.62},

    # Vidrios emisivos y brasas encendidas (categoría 8)
    "vidrio_farol_ambar": {
        "hex": "#FFD670", "roughness": 0.16, "metallic": 0.0, "specular": 0.78,
        "emission_hex": "#FFB638", "emission_strength": 1.95,
    },
    "vidrio_farol_brasa_emissive": {
        "hex": "#FF8432", "roughness": 0.34, "metallic": 0.0, "specular": 0.50,
        "emission_hex": "#FF5414", "emission_strength": 2.25,
    },
    "vidrio_farol_vitrina_emissive": {
        "hex": "#FFEAA8", "roughness": 0.12, "metallic": 0.0, "specular": 0.86, "coat": 0.9,
        "emission_hex": "#FFCA5C", "emission_strength": 1.15,
    },
}


# ---------------------------------------------------------------------------
# Utilidades geométricas compartidas
# ---------------------------------------------------------------------------

def _add_hex_lantern(
    sb: SculptBuilder,
    base_center: Vector,
    scale: float = 1.0,
    glass_mat: str = "vidrio_farol_ambar",
    frame_mat: str = "laton_taller",
    cap_mat: str = "bronce_reloj",
    hanging: bool = False,
) -> None:
    """Agrega un farol colonial hexagonal con jaula metálica y vidrio cálido emisivo."""
    x0, y0, z0 = base_center.x, base_center.y, base_center.z
    s = scale

    # Base moldeada
    base_prof = [
        (0.115 * s, z0),
        (0.130 * s, z0 + 0.03 * s),
        (0.105 * s, z0 + 0.07 * s),
        (0.095 * s, z0 + 0.09 * s),
    ]
    sb.add_lathe(
        base_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        default_mat=cap_mat,
        smooth=False,
    )

    z_g_bot = z0 + 0.09 * s
    z_g_top = z0 + 0.36 * s
    # Vidrio hexagonal emisivo
    sb.add_lathe(
        [(0.088 * s, z_g_bot), (0.112 * s, z_g_top)],
        segments=6,
        center=Vector((x0, y0, 0.0)),
        default_mat=glass_mat,
        smooth=False,
    )

    # 6 nervaduras metálicas + anillos inferior y superior
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [
                Vector((x0 + ca * 0.098 * s, y0 + sa * 0.098 * s, z_g_bot - 0.01 * s)),
                Vector((x0 + ca * 0.124 * s, y0 + sa * 0.124 * s, z_g_top + 0.01 * s)),
            ],
            [0.010 * s, 0.011 * s],
            radial_segments=4,
            default_mat=frame_mat,
        )

    # Cúpula / chimenea colonial con perilla dorada
    cap_prof = [
        (0.138 * s, z_g_top),
        (0.150 * s, z_g_top + 0.025 * s),
        (0.112 * s, z_g_top + 0.075 * s),
        (0.056 * s, z_g_top + 0.135 * s),
        (0.044 * s, z_g_top + 0.175 * s),
        (0.024 * s, z_g_top + 0.215 * s),
        (0.008 * s, z_g_top + 0.255 * s),
    ]
    sb.add_lathe(
        cap_prof,
        segments=6,
        center=Vector((x0, y0, 0.0)),
        mat_fn=lambda i, _th: "oro_envejecido" if i >= 4 else cap_mat,
        smooth=False,
    )

    if hanging:
        # Argolla superior de suspensión
        sb.add_torus(
            center=Vector((x0, y0, z_g_top + 0.265 * s)),
            major_r=0.032 * s,
            minor_rx=0.008 * s,
            axis="Y",
            major_segs=10,
            minor_segs=4,
            mat_name=frame_mat,
        )
    else:
        # Asa curva abatible lateral para farol de correo / mesa
        bail_pts = []
        for i in range(9):
            ang = math.pi * (i / 8.0)
            bail_pts.append(
                Vector((
                    x0 + math.cos(ang) * 0.145 * s,
                    y0,
                    z_g_top + 0.03 * s + math.sin(ang) * 0.24 * s,
                ))
            )
        sb.add_tube(bail_pts, [0.009 * s] * len(bail_pts), radial_segments=4, default_mat=frame_mat)


def _add_gear_wheel(
    sb: SculptBuilder,
    center: Vector,
    radius: float,
    thickness: float,
    teeth: int,
    axis: str = "X",
    mat_rim: str = "bronce_reloj",
    mat_hub: str = "oro_envejecido",
    spokes: int = 4,
) -> None:
    """Esculpe un engranaje metálico con aro, dientes, rayos y cubo central."""
    # Aro principal
    sb.add_torus(
        center=center,
        major_r=radius * 0.86,
        minor_rx=radius * 0.11,
        minor_ry=thickness * 0.52,
        axis=axis,
        major_segs=max(12, teeth),
        minor_segs=5,
        mat_name=mat_rim,
        smooth=False,
    )
    # Cubo central
    rot_hub = (0.0, math.pi * 0.5, 0.0) if axis == "X" else ((math.pi * 0.5, 0.0, 0.0) if axis == "Y" else (0.0, 0.0, 0.0))
    sb.add_box(
        center,
        (radius * 0.34, radius * 0.34, thickness * 1.35),
        mat_hub,
        rot=rot_hub,
        bevel=radius * 0.04,
    )

    # Dientes perimetrales
    tooth_h = radius * 0.16
    tooth_w = (2.0 * math.pi * radius) / (teeth * 2.15)
    for k in range(teeth):
        ang = (2.0 * math.pi * k) / teeth
        ca, sa = math.cos(ang), math.sin(ang)
        r_mid = radius * 0.96 + tooth_h * 0.35
        if axis == "X":
            pos = center + Vector((0.0, ca * r_mid, sa * r_mid))
            sb.add_box(pos, (thickness * 0.88, tooth_h, tooth_w), mat_rim, rot=(ang, 0.0, 0.0))
        elif axis == "Y":
            pos = center + Vector((ca * r_mid, 0.0, sa * r_mid))
            sb.add_box(pos, (tooth_h, thickness * 0.88, tooth_w), mat_rim, rot=(0.0, -ang, 0.0))
        else:
            pos = center + Vector((ca * r_mid, sa * r_mid, 0.0))
            sb.add_box(pos, (tooth_h, tooth_w, thickness * 0.88), mat_rim, rot=(0.0, 0.0, ang))

    # Rayos
    for k in range(spokes):
        ang = (math.pi * k) / spokes
        ca, sa = math.cos(ang), math.sin(ang)
        if axis == "X":
            p0 = center + Vector((0.0, -ca * radius * 0.82, -sa * radius * 0.82))
            p1 = center + Vector((0.0, ca * radius * 0.82, sa * radius * 0.82))
        elif axis == "Y":
            p0 = center + Vector((-ca * radius * 0.82, 0.0, -sa * radius * 0.82))
            p1 = center + Vector((ca * radius * 0.82, 0.0, sa * radius * 0.82))
        else:
            p0 = center + Vector((-ca * radius * 0.82, -sa * radius * 0.82, 0.0))
            p1 = center + Vector((ca * radius * 0.82, sa * radius * 0.82, 0.0))
        sb.add_tube([p0, p1], [thickness * 0.34, thickness * 0.34], radial_segments=4, default_mat=mat_hub)


def _add_golden_fish(
    sb: SculptBuilder,
    center: Vector,
    length: float = 0.24,
    yaw: float = 0.0,
    pitch: float = 0.0,
    roll: float = 0.0,
    mat_body: str = "oro_filigrana",
    mat_accent: str = "oro_envejecido",
    stand_height: float = 0.0,
) -> None:
    """Esculpe un pescadito de oro en filigrana con aletas, cola bifurcada y relieve."""
    rot_m = Euler((pitch, roll, yaw), "XYZ").to_matrix()

    def xf(v: Vector) -> Vector:
        return center + (rot_m @ v)

    # Cuerpo fusiformemente arqueado a lo largo de +X local (cabeza en +X, cola en -X)
    body_pts: List[Vector] = []
    body_rads: List[float] = []
    n_seg = 9
    for i in range(n_seg):
        t = i / (n_seg - 1)  # 0 = arranque de cola, 1 = hocico
        lx = (-0.42 + 0.90 * t) * length
        # Ligero arco vital
        ly = 0.035 * length * math.sin(t * math.pi * 1.4)
        lz = 0.025 * length * math.sin(t * math.pi)
        # Perfil hidrodinámico clásico de pez caribeño
        if t < 0.20:
            r = 0.035 + 0.26 * (t / 0.20)
        elif t < 0.72:
            r = 0.087 + 0.055 * math.sin(((t - 0.20) / 0.52) * math.pi)
        else:
            r = 0.087 * math.cos(((t - 0.72) / 0.28) * math.pi * 0.48)
        body_pts.append(xf(Vector((lx, ly, lz))))
        body_rads.append(max(0.008 * length, r * length * 1.25))

    sb.add_tube(
        body_pts,
        body_rads,
        radial_segments=8,
        scale_xy=(0.56, 1.18),
        default_mat=mat_body,
        smooth=True,
    )

    # Filigrana de agalla / cinturón dorado (toro elíptico alrededor del cuello)
    sb.add_torus(
        center=xf(Vector((0.20 * length, 0.015 * length, 0.012 * length))),
        major_r=0.115 * length,
        minor_rx=0.014 * length,
        axis="X",
        major_segs=10,
        minor_segs=4,
        mat_name=mat_accent,
        rot_euler=(pitch, roll, yaw),
    )

    # Ojos perlados de oro envejecido
    for sy in (-1.0, 1.0):
        eye_p = xf(Vector((0.33 * length, sy * 0.055 * length, 0.042 * length)))
        sb.add_ellipsoid(eye_p, (0.018 * length, 0.014 * length, 0.018 * length), subdiv=0, default_mat=mat_accent)

    # Cola bifurcada en media luna (2 lóbulos esculpidos)
    tail_root = xf(Vector((-0.40 * length, 0.0, 0.0)))
    for sz in (-1.0, 1.0):
        fwd = rot_m @ Vector((-0.88, -0.06, sz * 0.48))
        up = rot_m @ Vector((0.0, 1.0, 0.0))
        sb.add_curved_blade(
            origin=tail_root,
            forward=fwd,
            up=up,
            length=0.28 * length,
            max_width=0.11 * length,
            arch_up=0.015 * length,
            tip_drop=0.01 * length,
            mat_name=mat_accent,
            steps=4,
            width_profile=lambda u: max(0.18, math.sin((0.15 + 0.85 * u) * math.pi)),
            cup_depth=0.08,
        )

    # Aleta dorsal esculpida en cresta
    sb.add_curved_blade(
        origin=xf(Vector((0.08 * length, 0.02 * length, 0.13 * length))),
        forward=rot_m @ Vector((-0.92, 0.0, 0.36)),
        up=rot_m @ Vector((0.0, 1.0, 0.0)),
        length=0.26 * length,
        max_width=0.09 * length,
        arch_up=0.01 * length,
        tip_drop=0.01 * length,
        mat_name=mat_accent,
        steps=4,
        cup_depth=0.04,
    )

    # Aletas pectorales laterales
    for sy in (-1.0, 1.0):
        sb.add_curved_blade(
            origin=xf(Vector((0.12 * length, sy * 0.065 * length, -0.04 * length))),
            forward=rot_m @ Vector((-0.78, sy * 0.56, -0.24)),
            up=rot_m @ Vector((0.0, 0.0, 1.0)),
            length=0.16 * length,
            max_width=0.065 * length,
            arch_up=0.008 * length,
            tip_drop=0.006 * length,
            mat_name=mat_body,
            steps=3,
            cup_depth=0.05,
        )

    # Alfiler / pedestal de latón si se exhibe en vitrina
    if stand_height > 0.005:
        p_top = center + Vector((0.0, 0.0, -0.09 * length))
        p_bot = Vector((center.x, center.y, center.z - stand_height))
        sb.add_tube([p_bot, p_top], [0.007, 0.005], radial_segments=5, default_mat="laton_taller")
        sb.add_lathe(
            [(0.028, p_bot.z), (0.024, p_bot.z + 0.010), (0.010, p_bot.z + 0.018)],
            segments=8,
            center=Vector((p_bot.x, p_bot.y, 0.0)),
            default_mat="bronce_reloj",
        )


def _add_letter_bundle(
    sb: SculptBuilder,
    base_center: Vector,
    width: float,
    depth: float,
    count: int,
    yaw: float = 0.0,
    tilt_x: float = 0.0,
    tilt_y: float = 0.0,
    seed: int = 0,
) -> None:
    """Agrega un fajo de cartas de correo atado con cordel de yute y sello de lacre carmín."""
    sheet_h = 0.020
    total_h = count * sheet_h
    rot_m = Euler((tilt_x, tilt_y, yaw), "XYZ").to_matrix()

    def xf(v: Vector) -> Vector:
        return base_center + (rot_m @ v)

    for i in range(count):
        off_x = 0.008 * math.sin(seed * 2.1 + i * 1.7)
        off_y = 0.007 * math.cos(seed * 1.3 + i * 2.3)
        dyaw = 0.05 * math.sin(seed * 3.1 + i * 1.9)
        loc_c = xf(Vector((off_x, off_y, (i + 0.5) * sheet_h)))
        mat = "estuco_papel_carta" if (i % 2 == 0) else "estuco_papel_tinta"
        sb.add_box(
            loc_c,
            (width, depth, sheet_h * 0.92),
            mat,
            rot=(tilt_x, tilt_y, yaw + dyaw),
            bevel=0.002,
        )

    # Atadura en cruz de cordel de yute
    mid_z = total_h * 0.5
    sb.add_box(
        xf(Vector((0.0, 0.0, mid_z))),
        (width + 0.012, 0.014, total_h + 0.010),
        "estuco_cordel_yute",
        rot=(tilt_x, tilt_y, yaw),
    )
    sb.add_box(
        xf(Vector((0.0, 0.0, mid_z))),
        (0.014, depth + 0.012, total_h + 0.010),
        "estuco_cordel_yute",
        rot=(tilt_x, tilt_y, yaw),
    )

    # Sello circular de lacre carmín sobre el nudo superior
    seal_c = xf(Vector((0.0, 0.0, total_h + 0.007)))
    sb.add_ellipsoid(
        seal_c,
        (0.026, 0.026, 0.008),
        rot_euler=(tilt_x, tilt_y, yaw),
        subdiv=1,
        default_mat="estuco_lacre_carmin",
        smooth=True,
    )


# ---------------------------------------------------------------------------
# 1. reloj_plaza_detenido (~2.05 x 2.05 x 5.25 m, esfera hacia -Y y +Y)
# ---------------------------------------------------------------------------

def build_reloj_plaza_detenido() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("reloj_plaza_detenido")

    # Plinto colonial escalonado de piedra (Z = 0.0 .. 0.62 m)
    sb.add_box((0.0, 0.0, 0.12), (2.04, 2.04, 0.24), "piedra_basalto_oscura", bevel=0.028)
    sb.add_box((0.0, 0.0, 0.34), (1.76, 1.76, 0.22), "piedra_tallada_sombra", bevel=0.024)
    sb.add_box((0.0, 0.0, 0.52), (1.56, 1.56, 0.16), "piedra_tallada_clara", bevel=0.020)

    # 4 bolardos esquineros de bronce/piedra en el plinto
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_lathe(
                [(0.11, 0.24), (0.095, 0.42), (0.068, 0.56), (0.088, 0.63), (0.045, 0.72), (0.015, 0.77)],
                segments=8,
                center=Vector((sx * 0.84, sy * 0.84, 0.0)),
                mat_fn=lambda i, _th: "bronce_reloj" if i >= 3 else "piedra_tallada_clara",
            )

    # Cuerpo inferior abierto con nicho arqueado para el péndulo detenido (Z = 0.60 .. 2.48 m)
    # 4 pilares esquineros robustos de estuco y piedra dejando paso visual en -Y/+Y y ±X
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            px, py = sx * 0.56, sy * 0.56
            sb.add_box((px, py, 1.02), (0.34, 0.34, 0.84), "estuco_zocalo_terracota", bevel=0.016)
            sb.add_box((px, py, 1.94), (0.32, 0.32, 1.04), "estuco_cal_ocre", bevel=0.016)
            # Pilastras exteriores de piedra
            sb.add_box((px + sx * 0.09, py + sy * 0.09, 1.54), (0.18, 0.18, 1.86), "piedra_tallada_clara", bevel=0.012)

    # Paneles traseros parciales en ±X para dar cuerpo arquitectónico dejando ventanas de engranajes
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 0.58, 0.0, 0.92), (0.16, 0.82, 0.64), "estuco_zocalo_terracota", bevel=0.010)
        # Reja de hierro forjado en ventanas laterales
        for gy in (-0.24, 0.0, 0.24):
            sb.add_tube(
                [Vector((sx * 0.58, gy, 1.24)), Vector((sx * 0.58, gy, 2.34))],
                [0.014, 0.014],
                radial_segments=5,
                default_mat="hierro_forjado",
            )

    # Péndulo detenido en inclinación fija (~15°) dentro del nicho central
    pivot = Vector((0.0, 0.0, 2.38))
    pend_ang = math.radians(15.0)
    pend_len = 1.42
    bob_pos = pivot + Vector((math.sin(pend_ang) * pend_len, 0.0, -math.cos(pend_ang) * pend_len))
    # Doble varilla lira de hierro y latón
    for off_x in (-0.028, 0.028):
        p0 = pivot + Vector((off_x * math.cos(pend_ang), 0.0, off_x * math.sin(pend_ang)))
        p1 = bob_pos + Vector((off_x * math.cos(pend_ang), 0.0, off_x * math.sin(pend_ang)))
        sb.add_tube([p0, p1], [0.013, 0.013], radial_segments=5, default_mat="hierro_forjado")
    # Lenteja dorada del péndulo
    sb.add_ellipsoid(
        bob_pos,
        (0.18, 0.065, 0.18),
        rot_euler=(0.0, pend_ang, 0.0),
        subdiv=1,
        default_mat="bronce_reloj",
    )
    sb.add_torus(
        center=bob_pos,
        major_r=0.19,
        minor_rx=0.022,
        axis="Y",
        major_segs=18,
        minor_segs=5,
        mat_name="oro_filigrana",
        rot_euler=(0.0, pend_ang, 0.0),
    )

    # Cornisa intermedia moldeada (Z = 2.46 .. 2.74 m)
    sb.add_box((0.0, 0.0, 2.52), (1.58, 1.58, 0.12), "piedra_tallada_clara", bevel=0.016)
    sb.add_box((0.0, 0.0, 2.66), (1.72, 1.72, 0.14), "piedra_tallada_sombra", bevel=0.020)
    sb.add_box((0.0, 0.0, 2.76), (1.46, 1.46, 0.08), "estuco_cal_crema", bevel=0.012)

    # Cámara del reloj (Z = 2.78 .. 3.96 m) con 4 columnillas esquineras y engranajes visibles
    sb.add_box((0.0, 0.0, 3.36), (1.16, 1.16, 1.14), "estuco_cal_ocre", bevel=0.020)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_lathe(
                [(0.09, 2.78), (0.075, 2.86), (0.065, 3.84), (0.095, 3.94)],
                segments=8,
                center=Vector((sx * 0.62, sy * 0.62, 0.0)),
                default_mat="piedra_tallada_clara",
            )

    # 3 engranajes de bronce acoplados visibles en los costados (±X) y bajo el tambor
    _add_gear_wheel(sb, Vector((0.63, 0.0, 3.36)), radius=0.30, thickness=0.045, teeth=14, axis="X", mat_rim="bronce_reloj", mat_hub="oro_envejecido", spokes=4)
    _add_gear_wheel(sb, Vector((0.65, 0.24, 3.04)), radius=0.17, thickness=0.040, teeth=10, axis="X", mat_rim="laton_taller", mat_hub="bronce_reloj", spokes=3)
    _add_gear_wheel(sb, Vector((-0.63, 0.0, 3.36)), radius=0.30, thickness=0.045, teeth=14, axis="X", mat_rim="bronce_reloj", mat_hub="oro_envejecido", spokes=4)
    _add_gear_wheel(sb, Vector((-0.65, -0.24, 3.04)), radius=0.17, thickness=0.040, teeth=10, axis="X", mat_rim="laton_taller", mat_hub="bronce_reloj", spokes=3)
    # Engranaje interior sobre el pivote del péndulo
    _add_gear_wheel(sb, Vector((0.0, 0.0, 2.22)), radius=0.22, thickness=0.042, teeth=12, axis="Y", mat_rim="laton_taller", mat_hub="oro_filigrana", spokes=4)

    # Dos esferas monumentales del reloj (frente -Y y dorso +Y) con manecillas detenidas
    dial_z = 3.38
    dial_r = 0.48
    for sy in (-1.0, 1.0):
        dy = sy * 0.61
        # Bisel exterior de bronce y aro dorado interior
        sb.add_torus(
            center=Vector((0.0, dy, dial_z)),
            major_r=dial_r,
            minor_rx=0.048,
            minor_ry=0.055,
            axis="Y",
            major_segs=24,
            minor_segs=6,
            mat_name="bronce_reloj",
        )
        sb.add_torus(
            center=Vector((0.0, dy + sy * 0.025, dial_z)),
            major_r=dial_r * 0.88,
            minor_rx=0.016,
            axis="Y",
            major_segs=20,
            minor_segs=5,
            mat_name="oro_envejecido",
        )
        # Disco de esfera en esmalte crema
        sb.add_ellipsoid(
            Vector((0.0, dy - sy * 0.01, dial_z)),
            (dial_r * 0.96, 0.032, dial_r * 0.96),
            subdiv=1,
            default_mat="estuco_cal_crema",
        )
        # 12 marcas horarias en relieve dorado
        for h in range(12):
            ang = (2.0 * math.pi * h) / 12.0
            ca, sa = math.cos(ang), math.sin(ang)
            r_mark = dial_r * 0.76
            is_cardinal = (h % 3 == 0)
            mh = 0.085 if is_cardinal else 0.052
            mw = 0.028 if is_cardinal else 0.018
            sb.add_box(
                (ca * r_mark, dy + sy * 0.028, dial_z + sa * r_mark),
                (mh, 0.022, mw),
                "oro_filigrana" if is_cardinal else "bronce_reloj",
                rot=(0.0, -ang, 0.0),
            )

        # Manecillas detenidas a las 3:00 (horario hacia +X / minutos hacia +Z)
        # Horario (detenido en las 3)
        sb.add_tube(
            [
                Vector((-0.06 * sy, dy + sy * 0.048, dial_z)),
                Vector((0.25 * (-sy), dy + sy * 0.048, dial_z)),
            ],
            [0.016, 0.007],
            radial_segments=5,
            default_mat="oro_filigrana",
        )
        # Minutero (detenido en las 12, ligeramente inclinado 4°)
        sb.add_tube(
            [
                Vector((0.0, dy + sy * 0.062, dial_z - 0.07)),
                Vector((0.025 * (-sy), dy + sy * 0.062, dial_z + 0.35)),
            ],
            [0.014, 0.005],
            radial_segments=5,
            default_mat="oro_filigrana",
        )
        # Rosetón central
        sb.add_ellipsoid(
            Vector((0.0, dy + sy * 0.066, dial_z)),
            (0.046, 0.026, 0.046),
            subdiv=1,
            default_mat="bronce_reloj",
        )

    # Cornisa superior y cúpula colonial de teja/bronce (Z = 3.94 .. 4.62 m)
    sb.add_box((0.0, 0.0, 3.98), (1.52, 1.52, 0.12), "piedra_tallada_clara", bevel=0.018)
    sb.add_box((0.0, 0.0, 4.09), (1.64, 1.64, 0.10), "madera_cedro_oscura", bevel=0.016)
    sb.add_lathe(
        [
            (0.84, 4.12),
            (0.76, 4.24),
            (0.56, 4.44),
            (0.32, 4.56),
            (0.18, 4.62),
        ],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "bronce_reloj" if i >= 3 else "teja_barro_colonial",
        smooth=False,
    )
    # 8 nervios de bronce sobre la cúpula
    for k in range(8):
        ang = (2.0 * math.pi * k) / 8.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_tube(
            [
                Vector((ca * 0.84, sa * 0.84, 4.13)),
                Vector((ca * 0.57, sa * 0.57, 4.45)),
                Vector((ca * 0.20, sa * 0.20, 4.63)),
            ],
            [0.022, 0.020, 0.016],
            radial_segments=4,
            default_mat="bronce_reloj",
        )

    # Remate de farol hexagonal luminoso (kind=8) coronando la torre (Z = 4.62 .. 5.28 m)
    _add_hex_lantern(
        sb,
        base_center=Vector((0.0, 0.0, 4.60)),
        scale=1.18,
        glass_mat="vidrio_farol_ambar",
        frame_mat="laton_taller",
        cap_mat="bronce_reloj",
        hanging=True,
    )

    return sb, True


# ---------------------------------------------------------------------------
# 2. taller_plateria_yunque (~2.32 x 1.24 x 1.48 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_taller_plateria_yunque() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("taller_plateria_yunque")

    bench_w, bench_d = 1.92, 0.94
    z_top = 0.86

    # 4 patas robustas de cedro oscuro con travesaños y repisa inferior (X = -0.96 .. +0.96)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            lx, ly = sx * 0.84, sy * 0.37
            sb.add_box((lx, ly, 0.42), (0.11, 0.11, 0.84), "madera_cedro_oscura", bevel=0.012)
            # Zapato de hierro en el piso
            sb.add_box((lx, ly, 0.05), (0.13, 0.13, 0.10), "hierro_forjado", bevel=0.006)
        # Travesaño lateral
        sb.add_box((sx * 0.84, 0.0, 0.22), (0.08, 0.68, 0.09), "madera_cedro_taller", bevel=0.008)

    # Travesaños longitudinales + repisa inferior de tablones
    for sy in (-1.0, 1.0):
        sb.add_box((0.0, sy * 0.37, 0.22), (1.64, 0.08, 0.09), "madera_cedro_taller", bevel=0.008)
    for py in (-0.22, 0.0, 0.22):
        sb.add_box((0.0, py, 0.275), (1.58, 0.20, 0.036), "madera_roble_banco", bevel=0.005)

    # Faldón superior con 2 cajones de platero y tiradores de latón
    sb.add_box((0.0, 0.0, 0.72), (1.76, 0.78, 0.19), "madera_cedro_taller", bevel=0.010)
    for dx in (-0.42, 0.42):
        sb.add_box((dx, -0.405, 0.72), (0.68, 0.035, 0.14), "madera_clara_moldura", bevel=0.006)
        # Tirador de concha en latón
        sb.add_torus(
            center=Vector((dx, -0.432, 0.72)),
            major_r=0.036,
            minor_rx=0.010,
            axis="Y",
            major_segs=10,
            minor_segs=4,
            mat_name="laton_taller",
        )

    # Tablero grueso de banco de carpintería/platería + respaldo portaherramientas
    sb.add_box((0.0, 0.0, z_top), (bench_w, bench_d, 0.085), "madera_roble_banco", bevel=0.014)
    # Borde trasero elevado y riel portaherramientas
    sb.add_box((0.0, 0.43, z_top + 0.16), (bench_w - 0.08, 0.055, 0.26), "madera_cedro_oscura", bevel=0.010)
    sb.add_box((0.0, 0.39, z_top + 0.22), (bench_w - 0.20, 0.035, 0.045), "hierro_forjado", bevel=0.005)

    # Escotadura / astillero de joyero saliendo al frente centro (-Y)
    sb.add_box((0.04, -0.52, z_top - 0.01), (0.14, 0.18, 0.035), "madera_clara_moldura", bevel=0.005)

    # --- BRAZIER / BRASERO DE CARBÓN ENCENDIDO (extremo izquierdo, X = -0.62) ---
    braz_c = Vector((-0.62, 0.02, z_top + 0.04))
    # Cuenco de hierro forjado y barro refractario sobre trípode
    sb.add_lathe(
        [
            (0.14, braz_c.z),
            (0.18, braz_c.z + 0.04),
            (0.27, braz_c.z + 0.14),
            (0.30, braz_c.z + 0.22),
            (0.25, braz_c.z + 0.23),
            (0.21, braz_c.z + 0.15),
        ],
        segments=12,
        center=Vector((braz_c.x, braz_c.y, 0.0)),
        mat_fn=lambda i, _th: "barro_brasa_crisol" if i >= 4 else "hierro_forjado",
        smooth=False,
    )
    # Aro superior con remaches de cobre
    sb.add_torus(
        center=Vector((braz_c.x, braz_c.y, braz_c.z + 0.225)),
        major_r=0.285,
        minor_rx=0.020,
        axis="Z",
        major_segs=14,
        minor_segs=5,
        mat_name="metal_cobre_hilo",
    )
    # Lecho de brasas ardientes emisivas (kind=8)
    ember_specs = [
        (0.0, 0.0, 0.20, 0.14, 0.14, 0.07),
        (-0.09, -0.06, 0.22, 0.08, 0.07, 0.06),
        (0.09, -0.05, 0.23, 0.09, 0.07, 0.06),
        (-0.04, 0.09, 0.22, 0.08, 0.08, 0.05),
        (0.08, 0.07, 0.21, 0.07, 0.06, 0.05),
        (0.0, -0.11, 0.21, 0.07, 0.06, 0.045),
    ]
    for ex, ey, ez, rx, ry, rz in ember_specs:
        sb.add_ellipsoid(
            Vector((braz_c.x + ex, braz_c.y + ey, braz_c.z + ez)),
            (rx, ry, rz),
            rot_euler=(ex * 3.0, ey * 4.0, (ex + ey) * 5.0),
            subdiv=0,
            default_mat="vidrio_farol_brasa_emissive",
            smooth=False,
        )
    # Crisol con oro fundido posado en las brasas + tenazas de hierro
    sb.add_lathe(
        [(0.045, braz_c.z + 0.21), (0.068, braz_c.z + 0.30), (0.058, braz_c.z + 0.31)],
        segments=10,
        center=Vector((braz_c.x + 0.03, braz_c.y - 0.02, 0.0)),
        mat_fn=lambda i, _th: "oro_filigrana" if i >= 1 else "barro_brasa_crisol",
    )
    sb.add_tube(
        [
            Vector((braz_c.x + 0.07, braz_c.y - 0.02, braz_c.z + 0.28)),
            Vector((braz_c.x + 0.36, braz_c.y - 0.20, z_top + 0.08)),
        ],
        [0.012, 0.011],
        radial_segments=5,
        default_mat="hierro_forjado",
    )

    # --- YUNQUE DE HIERRO FORJADO SOBRE TOCÓN ZUNCHADO (extremo derecho, X = +0.98) ---
    # Tocón cilíndrico con zunchos de hierro unido al costado derecho del banco
    stump_c = Vector((1.06, -0.02, 0.0))
    sb.add_lathe(
        [(0.23, 0.0), (0.22, 0.24), (0.21, 0.56), (0.215, 0.72)],
        segments=12,
        center=stump_c,
        default_mat="madera_cedro_oscura",
    )
    for hz in (0.14, 0.62):
        sb.add_torus(
            center=Vector((stump_c.x, stump_c.y, hz)),
            major_r=0.222,
            minor_rx=0.014,
            minor_ry=0.024,
            axis="Z",
            major_segs=14,
            minor_segs=4,
            mat_name="hierro_forjado",
        )
    # Cuerpo esculpido del yunque (base, cintura, mesa plana y cuerno cónico)
    az = 0.72
    sb.add_box((stump_c.x, stump_c.y, az + 0.04), (0.34, 0.22, 0.08), "hierro_forjado", bevel=0.012)
    sb.add_box((stump_c.x, stump_c.y, az + 0.13), (0.22, 0.14, 0.12), "hierro_forjado", bevel=0.014)
    sb.add_box((stump_c.x - 0.03, stump_c.y, az + 0.23), (0.40, 0.17, 0.11), "hierro_yunque_acero", bevel=0.012)
    # Cuerno cónico apuntando hacia +X
    sb.add_tube(
        [
            Vector((stump_c.x + 0.14, stump_c.y, az + 0.24)),
            Vector((stump_c.x + 0.28, stump_c.y, az + 0.25)),
            Vector((stump_c.x + 0.42, stump_c.y, az + 0.245)),
        ],
        [0.068, 0.044, 0.014],
        radial_segments=8,
        default_mat="hierro_yunque_acero",
    )
    # Talón posterior en -X
    sb.add_box((stump_c.x - 0.25, stump_c.y, az + 0.25), (0.12, 0.14, 0.07), "hierro_yunque_acero", bevel=0.008)

    # --- MARTILLOS DE LATÓN, BOBINAS DE HILO METÁLICO Y PEZ EN PROCESO ---
    # 2 martillos de platero sobre el tablero
    for mx, my, myaw in ((0.44, -0.18, 0.42), (0.28, 0.16, -0.85)):
        hm_rot = Euler((0.0, 0.0, myaw), "XYZ").to_matrix()
        h0 = Vector((mx, my, z_top + 0.065))
        h1 = h0 + (hm_rot @ Vector((0.30, 0.0, 0.0)))
        sb.add_tube([h0, h1], [0.014, 0.018], radial_segments=6, default_mat="madera_clara_moldura")
        # Cabeza de latón / bronce
        hd_a = h0 + (hm_rot @ Vector((0.03, -0.055, 0.0)))
        hd_b = h0 + (hm_rot @ Vector((0.03, 0.055, 0.0)))
        sb.add_tube([hd_a, hd_b], [0.022, 0.018], radial_segments=6, default_mat="laton_taller")

    # 3 bobinas y rollos de hilo de oro y cobre (kind=6)
    for cx, cy, mat_c in ((0.02, 0.14, "oro_filigrana"), (0.16, 0.24, "metal_cobre_hilo"), (-0.18, 0.20, "oro_envejecido")):
        for ring_i in range(3):
            sb.add_torus(
                center=Vector((cx, cy, z_top + 0.055 + ring_i * 0.018)),
                major_r=0.072 - ring_i * 0.006,
                minor_rx=0.010,
                axis="Z",
                major_segs=14,
                minor_segs=4,
                mat_name=mat_c,
            )

    # Pez de oro en filigrana siendo trabajado en el centro del banco
    _add_golden_fish(
        sb,
        center=Vector((0.04, -0.22, z_top + 0.078)),
        length=0.26,
        yaw=0.22,
        pitch=math.radians(82.0),
        mat_body="oro_filigrana",
        mat_accent="oro_envejecido",
    )

    # Lámpara / farol de brazo curvo de latón iluminando la mesa de platería (kind=6 + kind=8)
    lamp_base = Vector((-0.14, 0.36, z_top + 0.04))
    sb.add_lathe(
        [(0.075, lamp_base.z), (0.055, lamp_base.z + 0.05), (0.024, lamp_base.z + 0.09)],
        segments=8,
        center=Vector((lamp_base.x, lamp_base.y, 0.0)),
        default_mat="bronce_reloj",
    )
    arm_pts = [
        lamp_base + Vector((0.0, 0.0, 0.08)),
        lamp_base + Vector((0.0, -0.02, 0.44)),
        lamp_base + Vector((0.06, -0.18, 0.56)),
        lamp_base + Vector((0.12, -0.32, 0.52)),
    ]
    sb.add_tube(arm_pts, [0.016, 0.014, 0.013, 0.011], radial_segments=6, default_mat="laton_taller")
    _add_hex_lantern(
        sb,
        base_center=arm_pts[-1] + Vector((0.0, 0.0, -0.34)),
        scale=0.58,
        glass_mat="vidrio_farol_ambar",
        frame_mat="laton_taller",
        cap_mat="bronce_reloj",
        hanging=True,
    )

    # Repisa inferior: lingotes de bronce/oro y caja de herramientas
    sb.add_box((-0.44, 0.0, 0.36), (0.38, 0.28, 0.14), "madera_cedro_oscura", bevel=0.008)
    for ix in (0.28, 0.44, 0.36):
        iz = 0.33 if ix != 0.36 else 0.39
        sb.add_box((ix, 0.02, iz), (0.13, 0.065, 0.045), "oro_envejecido", bevel=0.006)

    return sb, True


# ---------------------------------------------------------------------------
# 3. peces_oro_vitrina (~1.62 x 0.80 x 1.98 m, frente acristalado en -Y)
# ---------------------------------------------------------------------------

def build_peces_oro_vitrina() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("peces_oro_vitrina")

    cab_w, cab_d = 1.48, 0.68
    z_low_top = 0.76
    z_vit_top = 1.78

    # 4 patas torneadas de cedro oscuro (Z = 0.0 .. 0.22 m)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_lathe(
                [(0.032, 0.0), (0.056, 0.07), (0.036, 0.13), (0.062, 0.19), (0.058, 0.24)],
                segments=10,
                center=Vector((sx * 0.64, sy * 0.25, 0.0)),
                default_mat="madera_cedro_oscura",
            )

    # Cuerpo inferior de aparador de cedro tallado (Z = 0.22 .. 0.76 m)
    sb.add_box((0.0, 0.0, 0.245), (cab_w + 0.06, cab_d + 0.06, 0.055), "madera_cedro_oscura", bevel=0.012)
    sb.add_box((0.0, 0.0, 0.50), (cab_w, cab_d, 0.46), "madera_cedro_taller", bevel=0.012)
    sb.add_box((0.0, 0.0, z_low_top), (cab_w + 0.08, cab_d + 0.08, 0.065), "madera_cedro_oscura", bevel=0.014)

    # Puertas apaneladas y bocallaves de latón al frente (-Y)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 0.34, -cab_d * 0.5 - 0.012, 0.50), (0.58, 0.028, 0.34), "madera_clara_moldura", bevel=0.008)
        sb.add_box((sx * 0.10, -cab_d * 0.5 - 0.028, 0.52), (0.045, 0.018, 0.085), "laton_taller", bevel=0.004)
        sb.add_torus(
            center=Vector((sx * 0.10, -cab_d * 0.5 - 0.040, 0.49)),
            major_r=0.026,
            minor_rx=0.007,
            axis="Y",
            major_segs=10,
            minor_segs=4,
            mat_name="oro_envejecido",
        )

    # Estructura superior de vitrina abierta en frente y costados (Z = 0.79 .. 1.78 m)
    # Respaldo de cedro con paño interior de terciopelo vino y franja cálida iluminada
    sb.add_box((0.0, cab_d * 0.5 - 0.035, 1.28), (cab_w - 0.06, 0.06, 0.98), "madera_cedro_oscura", bevel=0.008)
    sb.add_box((0.0, cab_d * 0.5 - 0.072, 1.28), (cab_w - 0.18, 0.024, 0.88), "estuco_terciopelo_vino")
    # Franja interior superior de luz cálida en el techo de la vitrina (kind=8)
    sb.add_box((0.0, 0.04, z_vit_top - 0.045), (cab_w - 0.24, 0.14, 0.032), "vidrio_farol_vitrina_emissive", bevel=0.004)

    # 4 pilares esquineros torneados + parteluces finos de latón (deja visibilidad total a los peces)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_box((sx * (cab_w * 0.5 - 0.05), sy * (cab_d * 0.5 - 0.05), 1.28), (0.085, 0.085, 0.99), "madera_cedro_oscura", bevel=0.010)
            # Cantoneras decorativas de latón
            for bz in (0.85, 1.71):
                sb.add_box((sx * (cab_w * 0.5 - 0.045), sy * (cab_d * 0.5 - 0.045), bz), (0.10, 0.10, 0.045), "laton_taller", bevel=0.005)
    # Finas molduras acristaladas de latón en el marco frontal (sin tapar el centro)
    sb.add_box((0.0, -cab_d * 0.5 + 0.03, 0.82), (cab_w - 0.12, 0.028, 0.032), "laton_taller")
    sb.add_box((0.0, -cab_d * 0.5 + 0.03, 1.74), (cab_w - 0.12, 0.028, 0.032), "laton_taller")
    # Sutiles reflejos angulares de vidrio en los bordes exteriores
    for sx in (-1.0, 1.0):
        sb.add_box((sx * (cab_w * 0.5 - 0.12), -cab_d * 0.5 + 0.03, 1.28), (0.04, 0.010, 0.88), "vidrio_farol_vitrina_emissive")

    # Cornisa moldeada y frontón colonial tallado con remate dorado (Z = 1.78 .. 2.02 m)
    sb.add_box((0.0, 0.0, z_vit_top + 0.03), (cab_w + 0.10, cab_d + 0.10, 0.065), "madera_cedro_oscura", bevel=0.014)
    sb.add_box((0.0, 0.0, z_vit_top + 0.085), (cab_w + 0.16, cab_d + 0.14, 0.055), "madera_cedro_taller", bevel=0.014)
    # Frontón arqueado superior
    crest_pts = [
        Vector((-0.52, -0.02, z_vit_top + 0.11)),
        Vector((-0.24, -0.02, z_vit_top + 0.21)),
        Vector((0.0, -0.02, z_vit_top + 0.24)),
        Vector((0.24, -0.02, z_vit_top + 0.21)),
        Vector((0.52, -0.02, z_vit_top + 0.11)),
    ]
    sb.add_tube(crest_pts, [0.036, 0.044, 0.050, 0.044, 0.036], radial_segments=6, default_mat="madera_cedro_oscura")
    sb.add_ellipsoid(Vector((0.0, -0.02, z_vit_top + 0.25)), (0.062, 0.048, 0.062), subdiv=1, default_mat="oro_filigrana")

    # 3 repisas forradas en terciopelo vino + 9 peces de oro en filigrana (3 filas x 3)
    shelf_zs = (0.86, 1.18, 1.50)
    fish_xs = (-0.42, 0.0, 0.42)
    for row_i, sz in enumerate(shelf_zs):
        if row_i > 0:
            sb.add_box((0.0, 0.02, sz - 0.025), (cab_w - 0.16, cab_d - 0.14, 0.032), "madera_clara_moldura", bevel=0.005)
        # Cojín de terciopelo vino sobre cada repisa
        sb.add_box((0.0, 0.02, sz), (cab_w - 0.22, cab_d - 0.22, 0.024), "estuco_terciopelo_vino", bevel=0.006)

        for col_i, fx in enumerate(fish_xs):
            # Alternar dirección de nado y ligero ángulo para ritmo escultórico vivo
            dir_yaw = 0.14 * (col_i - 1) + (math.pi if (row_i % 2 == 1) else 0.0)
            fish_len = 0.26 if (row_i == 1 and col_i == 1) else 0.23
            _add_golden_fish(
                sb,
                center=Vector((fx, -0.01 + 0.02 * ((col_i + row_i) % 2), sz + 0.115)),
                length=fish_len,
                yaw=dir_yaw,
                pitch=0.06 * math.sin(row_i * 1.7 + col_i),
                mat_body="oro_filigrana",
                mat_accent="oro_envejecido",
                stand_height=0.105,
            )

    return sb, True


# ---------------------------------------------------------------------------
# 4. corredor_arcos_solar (~5.35 x 2.15 x 3.88 m, doble arcada colonial)
# ---------------------------------------------------------------------------

def build_corredor_arcos_solar() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("corredor_arcos_solar")

    # Zócalo / andén de piedra colonial del corredor (X = -2.65 .. +2.65, Y = -0.92 .. +0.92)
    sb.add_box((0.0, 0.0, 0.07), (5.32, 1.88, 0.14), "piedra_tallada_sombra", bevel=0.018)
    sb.add_box((0.0, 0.0, 0.16), (5.20, 1.74, 0.06), "piedra_tallada_clara", bevel=0.012)

    # 3 pilares coloniales robustos (X = -2.36, 0.0, +2.36) alineados en la fachada frontal (Y = -0.58)
    pier_xs = (-2.36, 0.0, 2.36)
    arch_y = -0.56
    spring_z = 2.04
    for px in pier_xs:
        # Base de piedra
        sb.add_box((px, arch_y, 0.30), (0.48, 0.48, 0.24), "piedra_tallada_clara", bevel=0.016)
        # Dado inferior terracota
        sb.add_box((px, arch_y, 0.72), (0.40, 0.40, 0.62), "estuco_zocalo_terracota", bevel=0.012)
        # Fuste de estuco ocre
        sb.add_box((px, arch_y, 1.50), (0.38, 0.38, 0.96), "estuco_cal_ocre", bevel=0.012)
        # Capitel escalonado en estuco crema
        sb.add_box((px, arch_y, 2.02), (0.46, 0.46, 0.10), "estuco_cal_crema", bevel=0.012)
        sb.add_box((px, arch_y, 2.10), (0.52, 0.52, 0.08), "piedra_tallada_clara", bevel=0.010)

    # Columnas / pies derechos traseros de madera de cedro soportando la caída del tejado (Y = +0.72)
    for px in pier_xs:
        sb.add_box((px, 0.72, 0.28), (0.28, 0.28, 0.20), "piedra_tallada_clara", bevel=0.010)
        sb.add_box((px, 0.72, 1.84), (0.18, 0.18, 2.94), "madera_cedro_oscura", bevel=0.012)
        # Zapta tallada superior
        sb.add_box((px, 0.72, 3.24), (0.58, 0.22, 0.14), "madera_cedro_taller", bevel=0.012)

    # Doble arcada de medio punto (centros en X = -1.18 y +1.18, luz libre ~1.96 m cada arco)
    arch_r = 0.96
    n_arch_segs = 10
    for cx in (-1.18, 1.18):
        # Dovelas del arco + moldura sobresaliente
        for i in range(n_arch_segs):
            a0 = math.pi * (i / n_arch_segs)
            a1 = math.pi * ((i + 1) / n_arch_segs)
            am = 0.5 * (a0 + a1)
            seg_len = (arch_r + 0.10) * (a1 - a0) + 0.04
            ax = cx - math.cos(am) * (arch_r + 0.10)
            az = spring_z + 0.04 + math.sin(am) * (arch_r + 0.10)
            # Dovela principal de estuco
            sb.add_box(
                (ax, arch_y, az),
                (seg_len, 0.36, 0.22),
                "estuco_cal_crema" if (i in (4, 5)) else "estuco_cal_ocre",
                rot=(0.0, am - math.pi * 0.5, 0.0),
                bevel=0.008,
            )
            # Moldura frontal fina en crema
            sb.add_box(
                (ax, arch_y - 0.19, az),
                (seg_len, 0.05, 0.11),
                "estuco_cal_crema",
                rot=(0.0, am - math.pi * 0.5, 0.0),
                bevel=0.004,
            )
        # Clave de piedra tallada en la cúspide del arco
        sb.add_box((cx, arch_y - 0.02, spring_z + arch_r + 0.16), (0.18, 0.44, 0.26), "piedra_tallada_clara", bevel=0.010)

        # Enjutas (spandrels) triangulares llenando las esquinas sobre el arco hasta el entablamento
        for sx in (-1.0, 1.0):
            sb.add_box((cx + sx * 0.88, arch_y, 2.74), (0.58, 0.34, 0.56), "estuco_cal_ocre", bevel=0.008)
            sb.add_box((cx + sx * 0.64, arch_y, 2.98), (0.52, 0.34, 0.28), "estuco_cal_ocre", bevel=0.006)

    # Entablamento / friso corrido de estuco y cornisa de cedro (Z = 3.04 .. 3.32 m)
    sb.add_box((0.0, arch_y, 3.12), (5.20, 0.38, 0.22), "estuco_cal_crema", bevel=0.012)
    sb.add_box((0.0, arch_y - 0.04, 3.27), (5.34, 0.48, 0.10), "piedra_tallada_clara", bevel=0.012)

    # Vigas maestras y pares de madera de cedro del alero inclinado (Y = -1.04 .. +0.96)
    sb.add_box((0.0, 0.72, 3.36), (5.24, 0.18, 0.18), "madera_cedro_oscura", bevel=0.012)
    sb.add_box((0.0, arch_y, 3.34), (5.24, 0.18, 0.14), "madera_cedro_oscura", bevel=0.010)

    n_rafters = 9
    for i in range(n_rafters):
        rx = -2.42 + (4.84 * i) / (n_rafters - 1)
        p_front = Vector((rx, -1.04, 3.24))
        p_back = Vector((rx, 0.96, 3.74))
        sb.add_tube([p_front, p_back], [0.052, 0.056], radial_segments=6, default_mat="madera_cedro_taller")

    # Entablado interior del techo bajo las tejas
    roof_pitch = math.atan2(3.74 - 3.24, 0.96 - (-1.04))  # ~14° subiendo hacia +Y
    sb.add_box((0.0, -0.04, 3.54), (5.30, 2.08, 0.06), "madera_cedro_oscura", rot=(roof_pitch, 0.0, 0.0), bevel=0.008)

    # Cubierta colonial de teja de barro acanalada (kind=1, 15 hileras)
    n_tile_cols = 15
    for i in range(n_tile_cols):
        tx = -2.52 + (5.04 * i) / (n_tile_cols - 1)
        t_mat = "teja_barro_colonial" if (i % 2 == 0) else "teja_barro_sombra"
        # Hilera inclinada de teja curva (tubo semicircular)
        sb.add_tube(
            [Vector((tx, -1.08, 3.34)), Vector((tx, 1.00, 3.85))],
            [0.105, 0.105],
            radial_segments=6,
            scale_xy=(1.0, 0.62),
            default_mat=t_mat,
            smooth=False,
        )
    # Caballete superior de tejas corridas en +Y
    sb.add_tube(
        [Vector((-2.64, 0.98, 3.92)), Vector((2.64, 0.98, 3.92))],
        [0.11, 0.11],
        radial_segments=6,
        default_mat="teja_barro_colonial",
    )

    # Farol colonial de hierro y vidrio ámbar (kind=8) colgando en el centro del corredor
    sb.add_tube(
        [Vector((0.0, 0.06, 3.48)), Vector((0.0, 0.06, 2.98))],
        [0.012, 0.011],
        radial_segments=5,
        default_mat="hierro_forjado",
    )
    _add_hex_lantern(
        sb,
        base_center=Vector((0.0, 0.06, 2.48)),
        scale=0.82,
        glass_mat="vidrio_farol_ambar",
        frame_mat="hierro_forjado",
        cap_mat="bronce_reloj",
        hanging=True,
    )

    return sb, True


# ---------------------------------------------------------------------------
# 5. banca_cartas_correo (~1.94 x 0.84 x 1.38 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_banca_cartas_correo() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("banca_cartas_correo")

    seat_w, seat_d = 1.82, 0.56
    seat_z = 0.46

    # 4 patas coloniales torneadas con travesaños de amarre
    for sx in (-1.0, 1.0):
        px = sx * 0.84
        # Pata delantera torneada (Z = 0.0 .. 0.72 para soportar apoyabrazos)
        sb.add_lathe(
            [
                (0.028, 0.0), (0.044, 0.08), (0.032, 0.20), (0.046, 0.34),
                (0.042, 0.46), (0.032, 0.58), (0.044, 0.70),
            ],
            segments=10,
            center=Vector((px, -0.22, 0.0)),
            default_mat="madera_cedro_oscura",
        )
        # Montante trasero inclinado suavemente hacia +Y (Z = 0.0 .. 1.06)
        sb.add_tube(
            [
                Vector((px, 0.24, 0.0)),
                Vector((px, 0.24, 0.46)),
                Vector((px, 0.30, 0.76)),
                Vector((px, 0.35, 1.06)),
            ],
            [0.040, 0.042, 0.038, 0.035],
            radial_segments=8,
            default_mat="madera_cedro_oscura",
        )
        # Perilla de latón coronando cada montante trasero
        sb.add_ellipsoid(Vector((px, 0.35, 1.09)), (0.040, 0.040, 0.046), subdiv=1, default_mat="laton_taller")
        # Travesaño lateral inferior + apoyabrazos curvo
        sb.add_box((px, 0.01, 0.16), (0.055, 0.44, 0.055), "madera_cedro_taller", bevel=0.006)
        arm_pts = [
            Vector((px, -0.27, 0.71)),
            Vector((px, -0.10, 0.73)),
            Vector((px, 0.12, 0.72)),
            Vector((px, 0.30, 0.71)),
        ]
        sb.add_tube(arm_pts, [0.038, 0.040, 0.038, 0.034], radial_segments=6, scale_xy=(1.2, 0.65), default_mat="madera_cedro_taller")

    # Travesaño longitudinal inferior y bastidor del asiento
    sb.add_box((0.0, 0.02, 0.16), (1.64, 0.06, 0.065), "madera_cedro_oscura", bevel=0.006)
    sb.add_box((0.0, -0.23, seat_z - 0.04), (seat_w - 0.04, 0.06, 0.08), "madera_cedro_oscura", bevel=0.008)
    sb.add_box((0.0, 0.23, seat_z - 0.04), (seat_w - 0.04, 0.06, 0.08), "madera_cedro_oscura", bevel=0.008)

    # 5 tablones biselados del asiento de roble/cedro
    for k in range(5):
        sy = -0.20 + k * 0.10
        sb.add_box((0.0, sy, seat_z), (seat_w, 0.088, 0.036), "madera_roble_banco", bevel=0.006)

    # Respaldo colonial: travesaño inferior, balaustrada de 11 husillos y copete arqueado
    sb.add_box((0.0, 0.28, 0.64), (1.64, 0.045, 0.055), "madera_cedro_taller", bevel=0.006)
    crest_pts = []
    for i in range(9):
        u = i / 8.0
        bx = -0.84 + 1.68 * u
        bz = 1.00 + 0.11 * math.sin(u * math.pi)
        crest_pts.append(Vector((bx, 0.34, bz)))
    sb.add_tube(crest_pts, [0.042] * 9, radial_segments=6, scale_xy=(0.75, 1.35), default_mat="madera_cedro_oscura")

    # 11 husillos verticales del respaldo + tachuelas de latón
    for i in range(11):
        u = (i + 1) / 12.0
        bx = -0.80 + 1.60 * u
        z_hi = 0.99 + 0.10 * math.sin(u * math.pi)
        sb.add_tube(
            [Vector((bx, 0.285, 0.65)), Vector((bx, 0.335, z_hi))],
            [0.016, 0.015],
            radial_segments=6,
            default_mat="madera_clara_moldura" if (i % 2 == 0) else "madera_cedro_taller",
        )
    # Medallón central de bronce en el copete del respaldo
    sb.add_ellipsoid(Vector((0.0, 0.32, 1.10)), (0.095, 0.028, 0.068), subdiv=1, default_mat="bronce_reloj")

    # --- FAJOS DE CARTAS ATADAS CON CORDEL Y SELLOS DE LACRE (lado izquierdo y centro) ---
    # Fajo grande 1 (izquierda)
    _add_letter_bundle(sb, Vector((-0.52, -0.02, seat_z + 0.018)), width=0.28, depth=0.20, count=7, yaw=0.14, seed=1)
    # Fajo mediano 2 apilado ligeramente girado encima del fajo 1
    _add_letter_bundle(sb, Vector((-0.50, -0.01, seat_z + 0.160)), width=0.24, depth=0.18, count=4, yaw=-0.28, seed=2)
    # Fajo 3 en el centro-izquierda
    _add_letter_bundle(sb, Vector((-0.14, 0.03, seat_z + 0.018)), width=0.26, depth=0.19, count=6, yaw=-0.18, seed=3)
    # Fajo 4 apoyado en ángulo contra el respaldo
    _add_letter_bundle(
        sb,
        Vector((-0.26, 0.16, seat_z + 0.095)),
        width=0.25,
        depth=0.17,
        count=4,
        yaw=0.10,
        tilt_x=math.radians(-62.0),
        seed=4,
    )
    # Cartas sueltas desperdigadas con lacre rojo en el centro-derecha
    for lx, ly, lyaw in ((0.18, -0.10, 0.35), (0.28, 0.02, -0.45)):
        sb.add_box((lx, ly, seat_z + 0.028), (0.21, 0.14, 0.014), "estuco_papel_carta", rot=(0.0, 0.0, lyaw), bevel=0.002)
        sb.add_ellipsoid(Vector((lx, ly, seat_z + 0.038)), (0.022, 0.022, 0.006), subdiv=0, default_mat="estuco_lacre_carmin")

    # Tubo de despachos / valija cilíndrica de correo con tapas de bronce
    sb.add_tube(
        [Vector((0.20, 0.14, seat_z + 0.068)), Vector((0.52, 0.19, seat_z + 0.068))],
        [0.048, 0.048],
        radial_segments=10,
        mat_fn=lambda i, _th: "estuco_cordel_yute",
    )
    for tx, ty in ((0.20, 0.14), (0.52, 0.19)):
        sb.add_ellipsoid(Vector((tx, ty, seat_z + 0.068)), (0.026, 0.052, 0.052), rot_euler=(0.0, 0.0, 0.15), subdiv=1, default_mat="bronce_reloj")

    # --- FAROL POSTAL DE LATÓN CON VIDRIO ÁMBAR ENCENDIDO (extremo derecho, kind=6 + kind=8) ---
    _add_hex_lantern(
        sb,
        base_center=Vector((0.60, -0.02, seat_z + 0.018)),
        scale=1.08,
        glass_mat="vidrio_farol_ambar",
        frame_mat="laton_taller",
        cap_mat="bronce_reloj",
        hanging=False,
    )

    return sb, True


# ---------------------------------------------------------------------------
# 6. prensa_imprenta_volantes (~1.72 x 1.32 x 1.88 m, frente en -Y / +Z glTF)
# ---------------------------------------------------------------------------

def build_prensa_imprenta_volantes() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("prensa_imprenta_volantes")

    z_bed = 0.82

    # Caballete robusto de madera de cedro con zapatas y refuerzos de hierro (Z = 0.0 .. 0.82 m)
    for sx in (-1.0, 1.0):
        px = sx * 0.54
        # Patín inferior de madera
        sb.add_box((px, 0.0, 0.06), (0.14, 1.06, 0.12), "madera_cedro_oscura", bevel=0.014)
        for sy in (-1.0, 1.0):
            sb.add_box((px, sy * 0.40, 0.44), (0.11, 0.11, 0.72), "madera_cedro_taller", bevel=0.010)
            sb.add_box((px, sy * 0.40, 0.14), (0.13, 0.13, 0.08), "hierro_forjado", bevel=0.005)
        # Travesaño lateral
        sb.add_box((px, 0.0, 0.26), (0.09, 0.76, 0.09), "madera_cedro_oscura", bevel=0.008)

    # Repisa inferior portapapel y bastidor superior de la mesa
    sb.add_box((0.0, 0.0, 0.28), (1.06, 0.80, 0.05), "madera_roble_banco", bevel=0.008)
    sb.add_box((0.0, 0.0, z_bed - 0.03), (1.24, 0.94, 0.08), "madera_cedro_oscura", bevel=0.012)

    # Dos pilas altas de volantes impresos en la repisa inferior (kind=2) con pisapapeles de latón
    for px, py, rot_z in ((-0.26, -0.06, 0.06), (0.24, 0.04, -0.09)):
        for layer in range(5):
            sb.add_box(
                (px + 0.006 * math.sin(layer * 2.1), py + 0.005 * math.cos(layer * 1.7), 0.34 + layer * 0.042),
                (0.36, 0.46, 0.038),
                "estuco_papel_carta" if (layer % 2 == 0) else "estuco_papel_tinta",
                rot=(0.0, 0.0, rot_z + 0.02 * math.sin(layer)),
                bevel=0.003,
            )
        # Barra pisapapeles de latón encima
        sb.add_box((px, py, 0.56), (0.28, 0.05, 0.035), "laton_taller", rot=(0.0, 0.0, rot_z + 0.15), bevel=0.005)

    # Rieles de hierro y carro deslizable de la cama de tipos (saliendo hacia -Y)
    for sx in (-1.0, 1.0):
        sb.add_box((sx * 0.32, -0.14, z_bed + 0.03), (0.055, 1.14, 0.045), "hierro_yunque_acero", bevel=0.006)
    # Cama / cofre metálico con tipos móviles y hoja de papel recién impresa
    sb.add_box((0.0, -0.18, z_bed + 0.08), (0.72, 0.62, 0.065), "hierro_forjado", bevel=0.008)
    sb.add_box((0.0, -0.18, z_bed + 0.12), (0.58, 0.48, 0.028), "hierro_yunque_acero", bevel=0.004)
    # Hoja de volante sobre la cama + bastidor tímpano inclinado abierto hacia -Y
    sb.add_box((0.0, -0.18, z_bed + 0.142), (0.50, 0.40, 0.010), "estuco_papel_carta")
    tymp_pivot = Vector((0.0, -0.49, z_bed + 0.11))
    tymp_tilt = math.radians(52.0)
    sb.add_box(
        (0.0, tymp_pivot.y - 0.16, tymp_pivot.z + 0.20),
        (0.60, 0.46, 0.026),
        "madera_clara_moldura",
        rot=(tymp_tilt, 0.0, 0.0),
        bevel=0.005,
    )
    sb.add_box(
        (0.0, tymp_pivot.y - 0.16, tymp_pivot.z + 0.212),
        (0.50, 0.38, 0.012),
        "estuco_papel_tinta",
        rot=(tymp_tilt, 0.0, 0.0),
    )

    # Gran arco de hierro fundido (pórtico de prensa Albion/Columbian, Z = 0.82 .. 1.82 m)
    arch_pts = [
        Vector((-0.52, 0.04, z_bed)),
        Vector((-0.54, 0.04, 1.24)),
        Vector((-0.44, 0.04, 1.56)),
        Vector((-0.20, 0.04, 1.72)),
        Vector((0.0, 0.04, 1.76)),
        Vector((0.20, 0.04, 1.72)),
        Vector((0.44, 0.04, 1.56)),
        Vector((0.54, 0.04, 1.24)),
        Vector((0.52, 0.04, z_bed)),
    ]
    sb.add_tube(
        arch_pts,
        [0.062, 0.058, 0.055, 0.064, 0.072, 0.064, 0.055, 0.058, 0.062],
        radial_segments=8,
        scale_xy=(0.85, 1.25),
        default_mat="hierro_forjado",
    )
    # Remate ornamental dorado en la corona del arco
    sb.add_lathe(
        [(0.072, 1.78), (0.045, 1.84), (0.062, 1.89), (0.020, 1.96)],
        segments=8,
        center=Vector((0.0, 0.04, 0.0)),
        default_mat="oro_envejecido",
    )

    # Husillo central roscado de bronce/acero + platina de presión colgante
    sb.add_lathe(
        [
            (0.052, 1.26), (0.062, 1.32), (0.048, 1.38), (0.062, 1.44),
            (0.048, 1.50), (0.062, 1.56), (0.048, 1.62), (0.056, 1.72),
        ],
        segments=10,
        center=Vector((0.0, 0.04, 0.0)),
        default_mat="bronce_reloj",
        smooth=False,
    )
    # Platina rectangular reforzada con nervios diagonales
    sb.add_box((0.0, 0.04, 1.22), (0.64, 0.50, 0.055), "hierro_forjado", bevel=0.008)
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            sb.add_tube(
                [Vector((0.0, 0.04, 1.34)), Vector((sx * 0.27, 0.04 + sy * 0.20, 1.24))],
                [0.018, 0.015],
                radial_segments=5,
                default_mat="hierro_yunque_acero",
            )

    # Palanca de mano en S saliendo hacia el frente-izquierda con empuñadura torneada de madera
    lever_pts = [
        Vector((0.0, 0.04, 1.44)),
        Vector((-0.26, -0.14, 1.42)),
        Vector((-0.46, -0.36, 1.34)),
        Vector((-0.62, -0.54, 1.28)),
    ]
    sb.add_tube(lever_pts, [0.028, 0.022, 0.020, 0.018], radial_segments=6, default_mat="hierro_forjado")
    sb.add_tube(
        [lever_pts[-1], Vector((-0.74, -0.66, 1.24))],
        [0.026, 0.030],
        radial_segments=8,
        default_mat="madera_clara_moldura",
    )
    sb.add_ellipsoid(Vector((-0.75, -0.67, 1.235)), (0.032, 0.032, 0.032), subdiv=1, default_mat="laton_taller")

    # --- GRAN VOLANTE DE INERCIA DE BRONCE CON 6 RAYOS (costado derecho, X = +0.68, kind=6) ---
    fw_c = Vector((0.68, 0.04, 1.18))
    # Eje horizontal conectando al bastidor
    sb.add_tube(
        [Vector((0.46, 0.04, 1.18)), Vector((0.76, 0.04, 1.18))],
        [0.034, 0.032],
        radial_segments=8,
        default_mat="hierro_yunque_acero",
    )
    # Llanta principal del volante en bronce y anillo dorado interior
    sb.add_torus(
        center=fw_c,
        major_r=0.40,
        minor_rx=0.036,
        minor_ry=0.044,
        axis="X",
        major_segs=24,
        minor_segs=6,
        mat_name="bronce_reloj",
    )
    sb.add_torus(
        center=fw_c,
        major_r=0.345,
        minor_rx=0.012,
        axis="X",
        major_segs=20,
        minor_segs=4,
        mat_name="oro_filigrana",
    )
    # 6 rayos curvos del volante + manivela de madera
    for k in range(6):
        ang = (2.0 * math.pi * k) / 6.0
        ca, sa = math.cos(ang), math.sin(ang)
        mid_ang = ang + 0.18
        sb.add_tube(
            [
                fw_c + Vector((0.0, ca * 0.06, sa * 0.06)),
                fw_c + Vector((0.0, math.cos(mid_ang) * 0.21, math.sin(mid_ang) * 0.21)),
                fw_c + Vector((0.0, ca * 0.38, sa * 0.38)),
            ],
            [0.022, 0.018, 0.017],
            radial_segments=5,
            default_mat="bronce_reloj",
        )
    # Manivela sobresaliendo del volante
    sb.add_tube(
        [fw_c + Vector((0.02, 0.0, 0.34)), fw_c + Vector((0.18, 0.0, 0.34))],
        [0.016, 0.020],
        radial_segments=6,
        default_mat="madera_clara_moldura",
    )

    # Tintero de bronce y tampón entintador en la esquina trasera izquierda de la mesa
    sb.add_lathe(
        [(0.065, z_bed + 0.01), (0.072, z_bed + 0.08), (0.056, z_bed + 0.11)],
        segments=10,
        center=Vector((-0.46, 0.32, 0.0)),
        default_mat="bronce_reloj",
    )
    sb.add_ellipsoid(Vector((-0.30, 0.34, z_bed + 0.05)), (0.055, 0.055, 0.042), subdiv=1, default_mat="hierro_forjado")
    sb.add_tube(
        [Vector((-0.30, 0.34, z_bed + 0.08)), Vector((-0.30, 0.34, z_bed + 0.20))],
        [0.016, 0.013],
        radial_segments=6,
        default_mat="madera_clara_moldura",
    )

    return sb, True


# ---------------------------------------------------------------------------
# 7. fuente_patio_quieto (~2.58 x 2.58 x 2.16 m, fuente octogonal con loto)
# ---------------------------------------------------------------------------

def build_fuente_patio_quieto() -> Tuple[SculptBuilder, bool]:
    sb = SculptBuilder("fuente_patio_quieto")

    # Grada octogonal inferior de piedra basalto oscura (Z = 0.0 .. 0.14 m)
    sb.add_lathe(
        [(1.30, 0.0), (1.30, 0.12), (1.24, 0.14)],
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="piedra_basalto_oscura",
        smooth=False,
    )

    # Vaso octogonal hueco de piedra tallada (pared exterior, borde moldeado, pared interior y fondo)
    basin_prof = [
        (1.14, 0.14),
        (1.16, 0.20),
        (1.08, 0.24),
        (1.08, 0.62),
        (1.18, 0.68),
        (1.18, 0.76),
        (0.96, 0.76),
        (0.94, 0.66),
        (0.92, 0.26),
        (0.32, 0.24),
    ]
    sb.add_lathe(
        basin_prof,
        segments=8,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "piedra_tallada_sombra" if i in (0, 3, 4, 5) else "piedra_tallada_clara",
        smooth=False,
        cap_top=False,
    )

    # 8 paneles tallados en bajorrelieve con rosetones de bronce en las caras exteriores del octágono
    for k in range(8):
        ang = (2.0 * math.pi * (k + 0.5)) / 8.0
        ca, sa = math.cos(ang), math.sin(ang)
        r_face = 1.01
        sb.add_box(
            (ca * r_face, sa * r_face, 0.43),
            (0.05, 0.56, 0.26),
            "piedra_tallada_sombra",
            rot=(0.0, 0.0, ang),
            bevel=0.008,
        )
        sb.add_ellipsoid(
            Vector((ca * (r_face + 0.03), sa * (r_face + 0.03), 0.43)),
            (0.025, 0.055, 0.055),
            rot_euler=(0.0, 0.0, ang),
            subdiv=0,
            default_mat="bronce_reloj",
        )

    # Espejo de agua quieta (Z = 0.60 m) con suaves ondas concéntricas inmóviles
    sb.add_lathe(
        [(0.22, 0.59), (0.48, 0.602), (0.68, 0.596), (0.93, 0.60)],
        segments=16,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="piedra_agua_quieta",
        smooth=True,
        cap_bottom=False,
    )

    # Pedestal central estriado octogonal + copa media lobulada (Z = 0.24 .. 1.66 m)
    ped_prof = [
        (0.36, 0.24),
        (0.32, 0.34),
        (0.24, 0.44),
        (0.20, 0.88),
        (0.26, 0.98),
        (0.18, 1.06),
        (0.28, 1.18),
        (0.54, 1.28),
        (0.60, 1.36),
        (0.52, 1.38),
        (0.36, 1.30),
        (0.16, 1.28),
        (0.15, 1.64),
        (0.21, 1.72),
    ]
    sb.add_lathe(
        ped_prof,
        segments=12,
        center=Vector((0.0, 0.0, 0.0)),
        mat_fn=lambda i, _th: "piedra_tallada_sombra" if i in (0, 4, 7, 8) else "piedra_tallada_clara",
        flute_fn=lambda idx, th: (1.0 + 0.05 * math.cos(8.0 * th)) if idx in (3, 7, 8, 12) else 1.0,
        smooth=True,
    )
    # Disco de agua quieta en la copa intermedia
    sb.add_lathe(
        [(0.16, 1.335), (0.49, 1.34)],
        segments=12,
        center=Vector((0.0, 0.0, 0.0)),
        default_mat="piedra_agua_quieta",
        smooth=True,
        cap_bottom=False,
    )

    # 4 caños ornamentales de bronce curvados (nivel inferior, Z = 0.98 m, kind=6)
    for k in range(4):
        ang = (2.0 * math.pi * k) / 4.0
        ca, sa = math.cos(ang), math.sin(ang)
        # Rosetón mural de bronce
        sb.add_ellipsoid(
            Vector((ca * 0.24, sa * 0.24, 0.98)),
            (0.055, 0.055, 0.055),
            subdiv=1,
            default_mat="bronce_reloj",
        )
        # Caño curvo en cuello de cisne
        spout_pts = [
            Vector((ca * 0.24, sa * 0.24, 0.98)),
            Vector((ca * 0.36, sa * 0.36, 1.02)),
            Vector((ca * 0.48, sa * 0.48, 0.98)),
            Vector((ca * 0.56, sa * 0.56, 0.90)),
        ]
        sb.add_tube(spout_pts, [0.026, 0.022, 0.019, 0.015], radial_segments=7, default_mat="bronce_reloj")
        # Boquilla dorada en la punta
        sb.add_torus(
            center=spout_pts[-1],
            major_r=0.020,
            minor_rx=0.007,
            axis="Z",
            major_segs=8,
            minor_segs=4,
            mat_name="oro_envejecido",
        )

    # 4 caños pequeños de bronce en el cuello superior (Z = 1.54 m, desplazados 45°)
    for k in range(4):
        ang = (2.0 * math.pi * (k + 0.5)) / 4.0
        ca, sa = math.cos(ang), math.sin(ang)
        spout_hi = [
            Vector((ca * 0.15, sa * 0.15, 1.54)),
            Vector((ca * 0.26, sa * 0.26, 1.56)),
            Vector((ca * 0.33, sa * 0.33, 1.50)),
        ]
        sb.add_tube(spout_hi, [0.018, 0.015, 0.012], radial_segments=6, default_mat="laton_taller")

    # Remate escultórico central de flor de loto (2 coronas de 8 pétalos + capullo dorado)
    lotus_z = 1.72
    # Corona exterior de 8 pétalos de piedra tallada abiertos
    for k in range(8):
        ang = (2.0 * math.pi * k) / 8.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_curved_blade(
            origin=Vector((ca * 0.08, sa * 0.08, lotus_z)),
            forward=Vector((ca * 0.80, sa * 0.80, 0.60)),
            up=Vector((-ca * 0.45, -sa * 0.45, 0.88)),
            length=0.28,
            max_width=0.14,
            arch_up=0.04,
            tip_drop=0.03,
            mat_name="piedra_tallada_clara",
            steps=4,
            cup_depth=0.22,
        )
    # Corona interior de 8 pétalos de bronce ligeramente erguidos
    for k in range(8):
        ang = (2.0 * math.pi * (k + 0.5)) / 8.0
        ca, sa = math.cos(ang), math.sin(ang)
        sb.add_curved_blade(
            origin=Vector((ca * 0.05, sa * 0.05, lotus_z + 0.05)),
            forward=Vector((ca * 0.50, sa * 0.50, 0.86)),
            up=Vector((-ca * 0.72, -sa * 0.72, 0.68)),
            length=0.24,
            max_width=0.11,
            arch_up=0.03,
            tip_drop=0.01,
            mat_name="bronce_reloj",
            steps=4,
            cup_depth=0.20,
        )
    # Capullo central dorado coronando el loto (alcanza Z = 2.15 m)
    sb.add_lathe(
        [
            (0.085, lotus_z + 0.04),
            (0.110, lotus_z + 0.14),
            (0.095, lotus_z + 0.26),
            (0.052, lotus_z + 0.36),
            (0.012, lotus_z + 0.44),
        ],
        segments=10,
        center=Vector((0.0, 0.0, 0.0)),
        flute_fn=lambda idx, th: 1.0 + 0.08 * math.cos(6.0 * th) if idx in (1, 2) else 1.0,
        default_mat="oro_filigrana",
        smooth=True,
    )

    return sb, True


# ---------------------------------------------------------------------------
# Registro de los 7 modelos y corredor headless
# ---------------------------------------------------------------------------

ASSET_REGISTRY: List[Dict[str, object]] = [
    {
        "asset_id": "reloj_plaza_detenido",
        "category": "cap4_talleres",
        "builder": build_reloj_plaza_detenido,
        "gallery_pos": [-9.0, 5.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "taller_plateria_yunque",
        "category": "cap4_talleres",
        "builder": build_taller_plateria_yunque,
        "gallery_pos": [-3.0, 5.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "peces_oro_vitrina",
        "category": "cap4_talleres",
        "builder": build_peces_oro_vitrina,
        "gallery_pos": [3.0, 5.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "corredor_arcos_solar",
        "category": "cap4_talleres",
        "builder": build_corredor_arcos_solar,
        "gallery_pos": [9.5, 5.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "banca_cartas_correo",
        "category": "cap4_talleres",
        "builder": build_banca_cartas_correo,
        "gallery_pos": [-6.0, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "prensa_imprenta_volantes",
        "category": "cap4_talleres",
        "builder": build_prensa_imprenta_volantes,
        "gallery_pos": [0.0, -4.0, 0.0],
        "facing_axis": "+Z",
    },
    {
        "asset_id": "fuente_patio_quieto",
        "category": "cap4_talleres",
        "builder": build_fuente_patio_quieto,
        "gallery_pos": [6.0, -4.0, 0.0],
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
    user_args = raw[raw.index("--") + 1 :] if "--" in raw else []
    default_out = str(Path(__file__).resolve().parent.parent)
    p = argparse.ArgumentParser(prog="cap4_talleres.py")
    p.add_argument(
        "--out-dir",
        default=default_out,
        help="Directorio destino para glb/ y cap4_talleres_manifest.json",
    )
    p.add_argument("--only", nargs="*", default=None, help="Lista opcional de IDs (CSV o separados por espacio)")
    p.add_argument("--skip-blend", action="store_true", help="Omitir escritura de cap4_talleres.blend")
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

        blend_path = out_dir / "cap4_talleres.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
        blend_rel = "cap4_talleres.blend"

    blender_ver = ".".join(str(x) for x in getattr(bpy.app, "version", (0, 0, 0)))
    manifest: Dict[str, object] = {
        "schema_version": 1,
        "library": "cap4_talleres",
        "chapter": "cap-04-tiempo-detenido",
        "project": "oficio-del-agua",
        "blender_version": blender_ver,
        "units": "meters",
        "blend_file": blend_rel,
        "asset_count": len(manifest_assets),
        "total_triangles": sum(int(a["triangles"]) for a in manifest_assets),
        "total_glb_bytes": sum(int(a["glb_bytes"]) for a in manifest_assets),
        "assets": manifest_assets,
    }
    (out_dir / "cap4_talleres_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(
        f"[cap4_talleres] Built {manifest['asset_count']} assets | "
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
