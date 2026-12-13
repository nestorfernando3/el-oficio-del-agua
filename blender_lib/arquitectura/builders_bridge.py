"""Constructores de puentes caribeños para `oficio-del-agua`.

Convención espacial (Blender Z-up -> glTF Y-up):
  - Luz principal del puente a lo largo de Y en Blender (se exporta a Z en glTF: 9.60 m).
  - Ancho de calzada en X (paso libre interior ≥ 2.66 m, compatible con `abs(x-b)<1.08`).
  - Base de pilares/estribos apoyada exactamente en Z = 0.0.
  - Cota superior de tablones de calzada en Z = 0.555 m -> al colocar el puente en el juego
    con `placement_y_offset_m = -0.42`, la calzada coincide con `p.y = 0.135` (`game.js`),
    el nivel de ribera coincide con `y = 0.0` y el agua del río (`y = -0.14`) baña los tajamares.
"""

from __future__ import annotations

import math
import random
from typing import Dict

from mesh_utils import AssetBuilder


def _add_cutwater_pier(b: AssetBuilder, y_center: float, deck_under_z: float = 0.44) -> None:
    """Pilar de río en mampostería con tajamares triangulares aguas arriba y abajo."""
    # Perfil horizontal en XY con puntas de tajamar en ±X
    pier_prof = [
        (-1.82, 0.0),
        (-1.38, -0.34),
        (1.38, -0.34),
        (1.82, 0.0),
        (1.38, 0.34),
        (-1.38, 0.34),
    ]
    # Basa ancha de piedra de río
    base_prof = [(x * 1.06, y * 1.15) for x, y in pier_prof]
    b.add_prism(base_prof, 0.16, "piedra_rio_oscura", plane="XY", center=(0.0, y_center, 0.08))
    # Cuerpo de ladrillo y canto
    body_h = max(0.10, deck_under_z - 0.16)
    b.add_prism(pier_prof, body_h, "piedra_canto", plane="XY", center=(0.0, y_center, 0.16 + body_h * 0.5))
    # Imposta / sombrerete de ladrillo cocido
    cap_prof = [(x * 1.03, y * 1.08) for x, y in pier_prof]
    b.add_prism(cap_prof, 0.075, "ladrillo_cocido", plane="XY", center=(0.0, y_center, deck_under_z + 0.02))


def build_puente_tablones_macondo(bpy_mod, collection):
    """Puente principal de tablones sobre pilares con tajamares, arcos rebajados y barandas."""
    b = AssetBuilder(bpy_mod, "puente_tablones_macondo")
    rng = random.Random(831)
    span_len = 9.60
    deck_top_z = 0.555
    plank_thick = 0.10
    plank_mid_z = deck_top_z - plank_thick * 0.5

    # 1. Estribos de mampostería en ambos extremos (±4.52 m) y pilares de río (±1.65 m)
    for sy in (-1.0, 1.0):
        ay = sy * 4.50
        b.add_box((0.0, ay, 0.22), (3.44, 0.60, 0.44), "piedra_canto", bevel=0.025, bevel_axis="z")
        b.add_box((0.0, ay, 0.46), (3.52, 0.64, 0.08), "ladrillo_cocido", bevel=0.015, bevel_axis="z")
        # Bolardos / machones de esquina en piedra y remate de barro
        for sx in (-1.0, 1.0):
            bx = sx * 1.54
            by = sy * 4.62
            b.add_box((bx, by, 0.72), (0.36, 0.36, 1.44), "piedra_canto", bevel=0.025, bevel_axis="z")
            b.add_box((bx, by, 1.48), (0.44, 0.44, 0.10), "barro_cocido", bevel=0.02, bevel_axis="z")
            b.add_box((bx, by, 1.56), (0.28, 0.28, 0.08), "piedra_canto", bevel=0.015, bevel_axis="z")

    for py in (-1.65, 1.65):
        _add_cutwater_pier(b, py, deck_under_z=0.40)

    # 2. Tres arcos rebajados de ladrillo/dovelas bajo los costados de la calzada (todos con Z ≥ 0.0)
    arch_specs = [
        (0.0, 2.48, 2.68, -2.18, 63.0, 117.0, 7),
        (-3.08, 1.76, 1.96, -1.48, 59.0, 121.0, 7),
        (3.08, 1.76, 1.96, -1.48, 59.0, 121.0, 7),
    ]
    for cy, r_in, r_out, z_off, a0, a1, n_v in arch_specs:
        for sx in (-1.0, 1.0):
            b.add_arch_voussoirs(
                center=(sx * 1.32, cy, z_off),
                inner_r=r_in,
                outer_r=r_out,
                depth=0.26,
                start_deg=a0,
                end_deg=a1,
                count=n_v,
                mat_keys=("ladrillo_cocido", "ladrillo_claro"),
                plane="YZ",
                gap_deg=0.7,
                keystone_extra_r=0.025,
                keystone_extra_d=0.03,
            )

    # 3. Vigas maestras longitudinales de madera dura bajo los tablones
    for vx in (-1.18, 0.0, 1.18):
        b.add_box((vx, 0.0, 0.41), (0.18, span_len - 0.18, 0.16), "madera_oscura", bevel=0.015, bevel_axis="y")

    # 4. 24 tablones de madera labrada con variación orgánica de tono, ancho y juntas
    num_planks = 24
    pitch_y = (span_len - 0.16) / num_planks
    wood_tones = ("madera_clara", "madera_miel", "madera_cedro")
    for i in range(num_planks):
        py = -((span_len - 0.16) * 0.5) + (i + 0.5) * pitch_y
        pw = 3.08 + rng.uniform(-0.07, 0.07)
        yaw = rng.uniform(-0.014, 0.014)
        dz = rng.uniform(-0.004, 0.004)
        mkey = wood_tones[(i + rng.randint(0, 1)) % len(wood_tones)]
        b.add_box(
            (0.0, py, plank_mid_z + dz),
            (pw, pitch_y - 0.024, plank_thick),
            mkey,
            rot=(0.0, 0.0, yaw),
            bevel=0.014,
            bevel_axis="x",
        )

    # Guardacantones / bordillos laterales de madera sobre los tablones
    for sx in (-1.0, 1.0):
        b.add_box((sx * 1.37, 0.0, deck_top_z + 0.055), (0.12, span_len - 0.52, 0.11), "madera_cedro", bevel=0.015, bevel_axis="y")

    # 5. Barandas de madera con postes, abrazaderas color arena (Puente.png) y cruces de arriostre
    post_ys = (-3.60, -1.80, 0.0, 1.80, 3.60)
    for sx in (-1.0, 1.0):
        rx = sx * 1.46
        # Postes intermedios + abrazadera de madera clara (guiño directo a Puente.png)
        for py in post_ys:
            b.add_box((rx, py, 0.96), (0.16, 0.16, 1.18), "madera_cedro", bevel=0.022, bevel_axis="z")
            b.add_box((rx, py, 1.34), (0.19, 0.19, 0.16), "abrazadera_arena", bevel=0.016, bevel_axis="z")
            b.add_box((rx, py, 1.56), (0.19, 0.19, 0.06), "madera_oscura", bevel=0.018, bevel_axis="z")

        # Pasamanos superior e intermedio corridos de bolardo a bolardo
        b.add_box((rx, 0.0, 1.38), (0.12, 8.95, 0.11), "madera_cedro", bevel=0.018, bevel_axis="y")
        b.add_box((rx, 0.0, 0.96), (0.095, 8.95, 0.09), "madera_cedro", bevel=0.014, bevel_axis="y")

        # Riostras diagonales bajas entre postes para rigidez y silueta artesanal
        span_ys = (-4.55, -3.60, -1.80, 0.0, 1.80, 3.60, 4.55)
        for idx in range(len(span_ys) - 1):
            y0, y1 = span_ys[idx], span_ys[idx + 1]
            ym = 0.5 * (y0 + y1)
            seg_len = abs(y1 - y0)
            if seg_len < 1.2:
                continue
            # Dos tornapuntas en V invertida
            for d_sign in (-1.0, 1.0):
                b.add_box(
                    (rx, ym + d_sign * 0.42, 0.78),
                    (0.065, 0.76, 0.07),
                    "madera_oscura",
                    rot=(d_sign * 0.44, 0.0, 0.0),
                )

    return b.finalize(collection, ground_z=True)


def build_puente_arco_mamposteria(bpy_mod, collection):
    """Puente colonial de arco central en mampostería, aliviaderos, pretiles y calzada de madera."""
    b = AssetBuilder(bpy_mod, "puente_arco_mamposteria")
    rng = random.Random(422)
    span_len = 9.60
    deck_top_z = 0.555
    plank_thick = 0.09
    plank_mid_z = deck_top_z - plank_thick * 0.5

    # 1. Estribos macizos y tímpanos laterales con arco rebajado central (estrictamente Z ≥ 0.0)
    arch_cy = 0.0
    arch_cz = -5.87
    arch_r = 6.26
    arch_y_lim = 2.15  # media luz del arco central (luz total 4.30 m)

    # Perfil lateral YZ del puente: desde y=-4.80 hasta y=+4.80, borde superior z=0.56,
    # siguiendo la curva del arco en el centro y bajando a z=0.0 en los estribos.
    spandrel_prof = [(-4.80, 0.0), (-arch_y_lim, 0.0)]
    arc_steps = 12
    for i in range(arc_steps + 1):
        t = i / arc_steps
        y_p = -arch_y_lim + t * (2.0 * arch_y_lim)
        dz = math.sqrt(max(0.01, arch_r * arch_r - y_p * y_p))
        z_p = max(0.0, arch_cz + dz)
        spandrel_prof.append((y_p, z_p))
    spandrel_prof.extend([(arch_y_lim, 0.0), (4.80, 0.0), (4.80, 0.56), (-4.80, 0.56)])

    for sx in (-1.0, 1.0):
        # Muro tímpano lateral en estuco marfil
        b.add_prism(spandrel_prof, 0.36, "estuco_marfil", plane="YZ", center=(sx * 1.48, 0.0, 0.0))
        # Zócalo de piedra en la base de los estribos
        for sy in (-1.0, 1.0):
            b.add_box((sx * 1.48, sy * 3.55, 0.14), (0.44, 2.58, 0.28), "piedra_rio_oscura", bevel=0.02, bevel_axis="z")

        # Arco de dovelas salientes en ladrillo cocido y clave central de piedra (Z ≥ 0.02 m)
        b.add_arch_voussoirs(
            center=(sx * 1.54, arch_cy, arch_cz),
            inner_r=arch_r - 0.02,
            outer_r=arch_r + 0.18,
            depth=0.34,
            start_deg=70.5,
            end_deg=109.5,
            count=11,
            mat_keys=("ladrillo_cocido", "ladrillo_claro"),
            plane="YZ",
            gap_deg=0.45,
            keystone_extra_r=0.045,
            keystone_extra_d=0.04,
        )

        # Dos arcos ciegos/aliviaderos decorativos en los estribos (y = ±3.45)
        for sy in (-1.0, 1.0):
            b.add_arch_voussoirs(
                center=(sx * 1.66, sy * 3.45, 0.24),
                inner_r=0.22,
                outer_r=0.35,
                depth=0.08,
                start_deg=0.0,
                end_deg=180.0,
                count=7,
                mat_keys=("barro_cocido", "ladrillo_claro"),
                plane="YZ",
                gap_deg=1.0,
            )
            b.add_cylinder(
                (sx * 1.64, sy * 3.45, 0.24),
                0.22,
                0.22,
                0.08,
                10,
                "sombra_interior",
                rot=(0.0, math.pi * 0.5, 0.0),
            )

    # Bóveda interior bajo la calzada (conecta ambos estribos de lado a lado)
    for sy in (-1.0, 1.0):
        b.add_box((0.0, sy * 3.48, 0.24), (2.68, 2.64, 0.48), "piedra_canto")
    b.add_box((0.0, 0.0, 0.43), (2.72, 4.46, 0.14), "piedra_rio_oscura")

    # 2. Calzada de tablones de cedro enmarcada por bordillos de piedra
    for sx in (-1.0, 1.0):
        b.add_box((sx * 1.24, 0.0, deck_top_z + 0.04), (0.16, span_len, 0.10), "piedra_canto", bevel=0.015, bevel_axis="y")

    num_planks = 24
    pitch_y = (span_len - 0.12) / num_planks
    wood_tones = ("madera_cedro", "madera_clara", "madera_miel")
    for i in range(num_planks):
        py = -((span_len - 0.12) * 0.5) + (i + 0.5) * pitch_y
        mkey = wood_tones[(i + rng.randint(0, 1)) % len(wood_tones)]
        b.add_box(
            (0.0, py, plank_mid_z),
            (2.36, pitch_y - 0.022, plank_thick),
            mkey,
            bevel=0.012,
            bevel_axis="x",
        )

    # 3. Pretiles coloniales de estuco con albardilla de barro cocido y 5 pilastras por costado
    pilaster_ys = (-4.60, -2.30, 0.0, 2.30, 4.60)
    for sx in (-1.0, 1.0):
        px = sx * 1.50
        # Murete corrido del pretil
        b.add_box((px, 0.0, 0.88), (0.28, span_len - 0.24, 0.66), "estuco_marfil")
        # Franja de barro cocido y albardilla inclinada en la coronación
        b.add_box((px, 0.0, 0.64), (0.31, span_len - 0.20, 0.14), "barro_cocido")
        b.add_box((px, 0.0, 1.24), (0.36, span_len - 0.20, 0.085), "teja_media", bevel=0.018, bevel_axis="y")

        # Pilastras rítmicas con sombrerete de piedra y remate cerámico en cabeceras
        for py in pilaster_ys:
            is_end = abs(py) > 4.0
            ph = 0.88 if is_end else 0.78
            pw = 0.42 if is_end else 0.36
            b.add_box((px, py, 0.54 + ph * 0.5), (pw, pw, ph), "estuco_crema_calida", bevel=0.02, bevel_axis="z")
            b.add_box((px, py, 0.54 + ph + 0.045), (pw + 0.08, pw + 0.08, 0.09), "barro_cocido", bevel=0.018, bevel_axis="z")
            if is_end:
                b.add_sphere_ellipsoid((px, py, 0.54 + ph + 0.17), (0.11, 0.11, 0.12), "piedra_canto", u_seg=10, v_seg=6)

    return b.finalize(collection, ground_z=True)


BRIDGE_BUILDERS: Dict[str, object] = {
    "puente_tablones_macondo": build_puente_tablones_macondo,
    "puente_arco_mamposteria": build_puente_arco_mamposteria,
}
