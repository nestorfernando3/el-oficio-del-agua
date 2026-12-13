"""Constructores de viviendas caribeñas y el campanario para `oficio-del-agua`.

Convención espacial (Blender Z-up -> glTF Y-up):
  - Ancho de fachada en X (cuerpo principal 6.30 m: X ∈ [-3.15, +3.15]).
  - Frente con corredor/porche hacia -Y (se exporta a +Z en glTF).
  - Fachada trasera hacia +Y (se exporta a -Z en glTF).
  - Puertas centradas en X=0 en ambos lados para compatibilidad exacta con `encantos.js`
    (`entrances` en z ± 2.79) y `block(x, z, 6.35, 4.65)`.
  - Altura total de casas ≤ 4.92 m (dentro de `clear(4.95)` en `game.js`).
"""

from __future__ import annotations

import math
from typing import Dict, Sequence, Tuple

from mesh_utils import AssetBuilder


def _add_caribbean_window(
    b: AssetBuilder,
    x_center: float,
    y_wall: float,
    outward_sign: float,
    paint_mat: str,
    wood_mat: str = "madera_cedro",
    open_angle_deg: float = 16.0,
    with_hood: bool = False,
    with_planter: bool = False,
    sill_z: float = 1.04,
) -> None:
    """Ventana caribeña con reja de bolillos, repisa, dintel y postigos con lamas."""
    win_w = 1.24
    win_h = 1.42
    mid_z = sill_z + win_h * 0.5
    s = outward_sign  # -1 en fachada frontal (-Y), +1 en fachada trasera (+Y)

    # Fondo oscuro del vano (hueco con marco rehundido)
    b.add_box((x_center, y_wall + s * 0.03, mid_z), (win_w, 0.08, win_h), "sombra_interior")

    # Marco perimetral y repisa / dintel moldurados
    b.add_box(
        (x_center, y_wall + s * 0.09, sill_z - 0.05),
        (win_w + 0.28, 0.24, 0.11),
        paint_mat,
    )
    b.add_box(
        (x_center, y_wall + s * 0.08, sill_z + win_h + 0.06),
        (win_w + 0.26, 0.20, 0.12),
        paint_mat,
    )
    # Ménsulas bajo la repisa y jambas de madera
    for side in (-1, 1):
        b.add_box(
            (x_center + side * (win_w * 0.44), y_wall + s * 0.08, sill_z - 0.16),
            (0.09, 0.16, 0.13),
            paint_mat,
        )
        b.add_box(
            (x_center + side * (win_w * 0.5 + 0.045), y_wall + s * 0.06, mid_z),
            (0.09, 0.13, win_h),
            wood_mat,
        )

    # Reja de bolillos (balaustres verticales de madera)
    for k in range(-2, 3):
        bx = x_center + k * 0.21
        b.add_box(
            (bx, y_wall + s * 0.075, mid_z),
            (0.048, 0.055, win_h - 0.04),
            paint_mat,
        )
    # Travesaño intermedio de la reja
    b.add_box((x_center, y_wall + s * 0.075, mid_z), (win_w, 0.045, 0.055), paint_mat)

    # Contraventanas / postigos con lamas (dos hojas abiertas lateralmente)
    leaf_w = 0.40
    leaf_h = win_h + 0.02
    ang = math.radians(open_angle_deg)
    for side in (-1, 1):
        hinge_x = x_center + side * (win_w * 0.5 + 0.09)
        hinge_y = y_wall + s * 0.09
        rot_z = -side * s * ang
        cx = hinge_x + side * (leaf_w * 0.5) * math.cos(ang)
        cy = hinge_y + s * (leaf_w * 0.5) * math.sin(ang)

        b.add_box((cx, cy, mid_z), (leaf_w, 0.055, leaf_h), paint_mat, rot=(0.0, 0.0, rot_z))
        # 4 lamas inclinadas en relieve para lectura clara de celosía caribeña
        for q in range(4):
            lz = sill_z + 0.24 + q * 0.31
            lx = cx - side * 0.01
            ly = cy + s * 0.032
            b.add_box(
                (lx, ly, lz),
                (leaf_w - 0.08, 0.044, 0.088),
                wood_mat if with_hood else paint_mat,
                rot=(s * 0.38, 0.0, rot_z),
            )

    # Guardapolvo / tejaroz sobre ventana (variante Horas)
    if with_hood:
        b.add_box(
            (x_center, y_wall + s * 0.22, sill_z + win_h + 0.16),
            (win_w + 0.42, 0.34, 0.06),
            "teja_media",
            rot=(-s * 0.30, 0.0, 0.0),
        )

    # Jardinera de madera en alféizar (variante Primavera)
    if with_planter:
        pz = sill_z - 0.24
        py = y_wall + s * 0.24
        b.add_box((x_center, py, pz), (win_w + 0.08, 0.26, 0.20), "barro_cocido", bevel=0.018, bevel_axis="z")
        b.add_box((x_center, py, pz + 0.105), (win_w + 0.14, 0.30, 0.045), "teja_clara", bevel=0.01, bevel_axis="z")
        b.add_box((x_center, py, pz + 0.115), (win_w - 0.02, 0.19, 0.035), "tierra_maceta")


def _add_front_door(
    b: AssetBuilder,
    y_wall: float,
    paint_mat: str,
    wood_mat: str = "madera_cedro",
    transom_style: str = "bar",
) -> None:
    """Puerta principal caribeña de dos hojas centrada en X=0, fachada -Y."""
    door_w = 1.24
    door_h = 2.48

    # Receso de fondo
    b.add_box((0.0, y_wall - 0.02, door_h * 0.5 + 0.08), (door_w, 0.08, door_h), "sombra_interior")

    # Marco robusto (jambas + dintel)
    for side in (-1, 1):
        b.add_box(
            (side * (door_w * 0.5 + 0.06), y_wall - 0.07, door_h * 0.5 + 0.08),
            (0.12, 0.16, door_h + 0.10),
            paint_mat,
            bevel=0.015,
            bevel_axis="z",
        )
    b.add_box(
        (0.0, y_wall - 0.09, door_h + 0.16),
        (door_w + 0.34, 0.22, 0.14),
        paint_mat,
        bevel=0.018,
        bevel_axis="x",
    )

    # Dos hojas tableradas con cuarterones en relieve
    leaf_w = door_w * 0.47
    for side in (-1, 1):
        lx = side * (leaf_w * 0.5 + 0.015)
        b.add_box((lx, y_wall - 0.06, door_h * 0.5 + 0.08), (leaf_w, 0.07, door_h - 0.06), paint_mat)
        # Cuarterón inferior y superior
        b.add_box((lx, y_wall - 0.10, 0.68), (leaf_w - 0.14, 0.04, 0.78), wood_mat)
        b.add_box((lx, y_wall - 0.10, 1.72), (leaf_w - 0.14, 0.04, 0.92), wood_mat)

    # Herrajes de latón / oro vivo (aldaba y pomo)
    b.add_sphere_ellipsoid((0.12, y_wall - 0.145, 1.24), (0.042, 0.042, 0.042), "oro_vivo", u_seg=6, v_seg=4)
    b.add_sphere_ellipsoid((-0.12, y_wall - 0.145, 1.24), (0.042, 0.042, 0.042), "oro_vivo", u_seg=6, v_seg=4)
    # Placa central
    b.add_box((0.0, y_wall - 0.105, door_h * 0.5 + 0.08), (0.04, 0.03, door_h - 0.08), wood_mat)

    # Montante superior decorativo según familia
    tz = door_h + 0.36
    if transom_style == "fan":
        # Montante semicircular calado (Familia Las Horas)
        b.add_arch_voussoirs(
            center=(0.0, y_wall - 0.08, door_h + 0.22),
            inner_r=0.44,
            outer_r=0.58,
            depth=0.12,
            start_deg=0.0,
            end_deg=180.0,
            count=7,
            mat_keys=("barro_cocido", "ladrillo_claro"),
            plane="XZ",
            gap_deg=1.4,
            keystone_extra_r=0.04,
            keystone_extra_d=0.02,
        )
        # Rayos calados de madera/bronce
        for deg in (25, 55, 90, 125, 155):
            rad = math.radians(deg)
            rx = 0.24 * math.cos(rad)
            rz = door_h + 0.22 + 0.24 * math.sin(rad)
            b.add_box(
                (rx, y_wall - 0.07, rz),
                (0.032, 0.05, 0.44),
                "bronce_dorado",
                rot=(0.0, rad - math.pi * 0.5, 0.0),
            )
    elif transom_style == "diamond":
        # Montante rectangular con celosía geométrica (Familia La Primavera)
        b.add_box((0.0, y_wall - 0.05, tz), (door_w + 0.10, 0.10, 0.32), "sombra_interior")
        b.add_box((0.0, y_wall - 0.08, tz + 0.17), (door_w + 0.24, 0.16, 0.07), paint_mat)
        for k in (-0.42, 0.0, 0.42):
            b.add_box((k, y_wall - 0.08, tz), (0.19, 0.055, 0.19), paint_mat, rot=(0.0, math.pi * 0.25, 0.0))
    else:
        # Montante de barrotes verticales clásico (Familia El Río)
        b.add_box((0.0, y_wall - 0.05, tz), (door_w + 0.04, 0.09, 0.28), "sombra_interior")
        b.add_box((0.0, y_wall - 0.08, tz + 0.15), (door_w + 0.20, 0.15, 0.07), paint_mat)
        for k in range(-3, 4):
            b.add_box((k * 0.17, y_wall - 0.08, tz), (0.035, 0.05, 0.26), paint_mat)


def _add_back_door(b: AssetBuilder, y_wall: float, wood_mat: str = "madera_cedro") -> None:
    """Puerta trasera de tablones y travesaños centrada en X=0, fachada +Y."""
    door_w = 1.12
    door_h = 2.38
    b.add_box((0.0, y_wall + 0.03, door_h * 0.5 + 0.04), (door_w, 0.08, door_h), "sombra_interior")
    for side in (-1, 1):
        b.add_box((side * (door_w * 0.5 + 0.06), y_wall + 0.07, door_h * 0.5 + 0.04), (0.12, 0.15, door_h + 0.08), wood_mat, bevel=0.015, bevel_axis="z")
    b.add_box((0.0, y_wall + 0.09, door_h + 0.11), (door_w + 0.30, 0.22, 0.14), wood_mat, bevel=0.018, bevel_axis="x")
    # 5 tablas verticales con ligeras juntas
    for j in range(-2, 3):
        b.add_box((j * 0.20, y_wall + 0.06, door_h * 0.5 + 0.04), (0.184, 0.065, door_h - 0.04), "madera_clara" if j % 2 == 0 else wood_mat)
    # 3 travesaños y herrajes de hierro
    for tz in (0.42, 1.24, 2.08):
        b.add_box((0.0, y_wall + 0.10, tz), (door_w - 0.08, 0.045, 0.095), wood_mat)
    for tz in (0.55, 1.95):
        b.add_box((-0.36, y_wall + 0.125, tz), (0.34, 0.025, 0.045), "hierro_forjado")
    b.add_sphere_ellipsoid((0.36, y_wall + 0.135, 1.18), (0.038, 0.038, 0.038), "bronce_dorado", u_seg=8, v_seg=5)
    # Peldaño de piedra trasera
    b.add_box((0.0, y_wall + 0.28, 0.07), (1.50, 0.52, 0.14), "piedra_canto", bevel=0.018, bevel_axis="z")


def _add_porch_corbel(b: AssetBuilder, x: float, y: float, z_top: float, dir_x: float, mat_key: str) -> None:
    """Zapata / ménsula tallada caribeña en los horcones del corredor."""
    prof = [
        (0.0, 0.0),
        (dir_x * 0.30, 0.0),
        (dir_x * 0.28, -0.09),
        (dir_x * 0.14, -0.17),
        (dir_x * 0.09, -0.32),
        (0.0, -0.36),
    ]
    b.add_prism(prof, 0.10, mat_key, plane="XZ", center=(x, y, z_top))


def _add_gable_house_core(
    b: AssetBuilder,
    wall_mat: str,
    zocalo_mat: str,
    paint_mat: str,
    wood_mat: str = "madera_cedro",
    tile_mats: Sequence[str] = ("teja_clara", "teja_media", "teja_oscura"),
    transom_style: str = "bar",
    with_balustrade: bool = False,
    with_scalloped_eaves: bool = False,
    with_window_hoods: bool = False,
    with_window_planters: bool = False,
    with_ridge_finials: bool = False,
    seed: int = 11,
) -> None:
    """Construye la estructura base de una casa caribeña de 6.30×4.60 m con variantes ricas."""
    w_body = 6.30
    d_body = 4.60
    h_wall = 3.12
    h_zocalo = 0.68
    ridge_z = 4.56 if with_ridge_finials else 4.70
    pitch = 0.47 if with_ridge_finials else 0.485  # ~27.5 deg, fiel a game.js (.49 rad)

    # 1. Cuerpo principal de estuco + zócalo perimetral + moldura intermedia
    b.add_box((0.0, 0.0, h_wall * 0.5), (w_body, d_body, h_wall), wall_mat)
    b.add_box((0.0, 0.0, h_zocalo * 0.5), (w_body + 0.07, d_body + 0.07, h_zocalo), zocalo_mat, bevel=0.012, bevel_axis="z")
    b.add_box((0.0, 0.0, h_zocalo + 0.03), (w_body + 0.11, d_body + 0.11, 0.065), wall_mat, bevel=0.01, bevel_axis="z")

    # Pilastras esquineras de madera / carpintería
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.add_box(
                (sx * (w_body * 0.5 + 0.01), sy * (d_body * 0.5 + 0.01), h_wall * 0.5),
                (0.15, 0.15, h_wall + 0.02),
                wood_mat,
                bevel=0.015,
                bevel_axis="z",
            )

    # 2. Hastiales triangulares (mojinetes) en X = ±3.15 m + celosía de ventilación
    gable_h = ridge_z - h_wall
    gable_prof = [
        (-d_body * 0.5, 0.0),
        (d_body * 0.5, 0.0),
        (0.0, gable_h),
    ]
    for sx in (-1, 1):
        gx = sx * (w_body * 0.5 - 0.09)
        b.add_prism(gable_prof, 0.22, wall_mat, plane="YZ", center=(gx, 0.0, h_wall))
        # Marco y celosía de ventilación del mojinete
        b.add_box((sx * (w_body * 0.5 + 0.03), 0.0, h_wall + 0.62), (0.08, 0.84, 0.52), "sombra_interior")
        b.add_box((sx * (w_body * 0.5 + 0.05), 0.0, h_wall + 0.90), (0.11, 0.96, 0.07), paint_mat)
        b.add_box((sx * (w_body * 0.5 + 0.05), 0.0, h_wall + 0.34), (0.11, 0.96, 0.07), paint_mat)
        for q in range(4):
            b.add_box(
                (sx * (w_body * 0.5 + 0.065), 0.0, h_wall + 0.44 + q * 0.115),
                (0.05, 0.78, 0.055),
                wood_mat,
                rot=(0.0, sx * 0.35, 0.0),
            )
        # Borde de hastial (bargeboards / pares de cierre)
        for side_y in (-1, 1):
            slope_len_g = 3.92
            d_vec_y = side_y * math.cos(pitch)
            d_vec_z = -math.sin(pitch)
            mid_y = d_vec_y * (slope_len_g * 0.5)
            mid_z = ridge_z + d_vec_z * (slope_len_g * 0.5) - 0.08
            b.add_box(
                (sx * 3.64, mid_y, mid_z),
                (0.09, slope_len_g, 0.16),
                wood_mat,
                rot=(-side_y * pitch, 0.0, 0.0),
            )

    # 3. Corredor frontal (-Y Blender -> +Z glTF) con plataforma, escalón y 4 horcones
    porch_y_center = -2.90
    porch_d = 1.38
    b.add_box((0.0, porch_y_center, 0.075), (6.58, porch_d, 0.15), "ladrillo_claro", bevel=0.015, bevel_axis="z")
    b.add_box((0.0, -3.57, 0.08), (6.64, 0.11, 0.16), "piedra_canto", bevel=0.012, bevel_axis="x")
    # Escalón de acceso frontal centrado
    b.add_box((0.0, -3.69, 0.042), (2.15, 0.28, 0.084), "piedra_canto", bevel=0.012, bevel_axis="x")

    post_y = -3.38
    post_h = 2.68
    for px in (-3.10, -1.06, 1.06, 3.10):
        # Basa de piedra
        b.add_box((px, post_y, 0.24), (0.21, 0.21, 0.18), "piedra_canto", bevel=0.02, bevel_axis="z")
        # Horcón biselado
        b.add_box((px, post_y, 0.15 + post_h * 0.5), (0.14, 0.14, post_h), paint_mat, bevel=0.02, bevel_axis="z")
        # Capitel moldurado
        b.add_box((px, post_y, 0.15 + post_h + 0.04), (0.21, 0.21, 0.08), wood_mat, bevel=0.015, bevel_axis="z")
        # Ménsulas / zapatas talladas
        if px < 0:
            _add_porch_corbel(b, px + 0.06, post_y, 0.15 + post_h - 0.02, 1.0, paint_mat)
        if px > 0:
            _add_porch_corbel(b, px - 0.06, post_y, 0.15 + post_h - 0.02, -1.0, paint_mat)
        if abs(px) < 1.5:
            _add_porch_corbel(b, px + (0.06 if px > 0 else -0.06), post_y, 0.15 + post_h - 0.02, 1.0 if px > 0 else -1.0, paint_mat)

    # Solera frontal apoyando los cabios del alero
    b.add_box((0.0, post_y, 0.15 + post_h + 0.12), (6.60, 0.16, 0.14), wood_mat, bevel=0.015, bevel_axis="x")

    # Baranda colonial del corredor (variante Horas) — deja libre el paso central X ∈ [-1.06, +1.06]
    if with_balustrade:
        for side in (-1, 1):
            x0, x1 = (1.14 * side, 3.02 * side)
            xm = 0.5 * (x0 + x1)
            span = abs(x1 - x0)
            b.add_box((xm, post_y, 0.94), (span, 0.095, 0.075), paint_mat, bevel=0.012, bevel_axis="x")
            b.add_box((xm, post_y, 0.28), (span, 0.075, 0.06), paint_mat)
            for k in range(6):
                bx = min(x0, x1) + (k + 0.5) * (span / 6.0)
                b.add_box((bx, post_y, 0.61), (0.048, 0.048, 0.62), wood_mat)

    # 4. Puertas y ventanas en ambas fachadas
    _add_front_door(b, -d_body * 0.5, paint_mat, wood_mat=wood_mat, transom_style=transom_style)
    _add_back_door(b, d_body * 0.5, wood_mat=wood_mat)

    for sx in (-1, 1):
        _add_caribbean_window(
            b,
            x_center=sx * 1.98,
            y_wall=-d_body * 0.5,
            outward_sign=-1.0,
            paint_mat=paint_mat,
            wood_mat=wood_mat,
            open_angle_deg=18.0 if not with_window_hoods else 12.0,
            with_hood=with_window_hoods,
            with_planter=with_window_planters,
        )
        _add_caribbean_window(
            b,
            x_center=sx * 1.98,
            y_wall=d_body * 0.5,
            outward_sign=1.0,
            paint_mat=paint_mat,
            wood_mat=wood_mat,
            open_angle_deg=14.0,
            with_hood=False,
            with_planter=False,
        )

    # 5. Vigas / pares expuestos bajo el alero
    slope_len = 4.02
    for j in range(-3, 4):
        rx = j * 1.12
        for side_y in (-1, 1):
            d_y = side_y * math.cos(pitch)
            d_z = -math.sin(pitch)
            mid_y = d_y * (slope_len * 0.5)
            mid_z = ridge_z + d_z * (slope_len * 0.5) - 0.13
            b.add_box(
                (rx, mid_y, mid_z),
                (0.11, slope_len, 0.13),
                wood_mat,
                rot=(-side_y * pitch, 0.0, 0.0),
            )

    # 6. Cubierta a dos aguas con hiladas reales de teja criolla
    roof_w = 7.42
    for side_y in (-1.0, 1.0):
        b.add_barrel_tile_slope(
            ridge_center=(0.0, 0.0, ridge_z),
            width_x=roof_w,
            slope_len=slope_len,
            pitch_rad=pitch,
            side_sign=side_y,
            cols=13,
            courses=2,
            mat_keys=tile_mats,
            under_mat_key=wood_mat,
            tile_h=0.072,
            seed=seed + (100 if side_y > 0 else 0),
        )

    # Caballete de tejas medias cañas sobre la cumbrera
    num_ridge = 9
    seg_w = roof_w / num_ridge
    for i in range(num_ridge):
        rx = -roof_w * 0.5 + (i + 0.5) * seg_w
        b.add_cylinder(
            center=(rx, 0.0, ridge_z + 0.055),
            r_bot=0.115,
            r_top=0.105,
            height=seg_w * 1.04,
            segments=6,
            mat_key=tile_mats[i % len(tile_mats)],
            rot=(0.0, math.pi * 0.5, 0.0),
            smooth=True,
        )

    # Pináculos cerámicos en extremos de cumbrera (variante Horas) — altura total ≤ 4.92 m
    if with_ridge_finials:
        for sx in (-1, 1):
            b.add_lathe(
                profile_rz=[
                    (0.10, 0.0),
                    (0.075, 0.07),
                    (0.105, 0.14),
                    (0.045, 0.21),
                    (0.0, 0.27),
                ],
                segments=8,
                mat_key="barro_cocido",
                center=(sx * (roof_w * 0.5 - 0.14), 0.0, ridge_z + 0.07),
            )

    # Cenefa festoneada caribeña bajo ambos aleros (variante Primavera)
    if with_scalloped_eaves:
        eave_y = math.cos(pitch) * slope_len
        eave_z = ridge_z - math.sin(pitch) * slope_len - 0.12
        for side_y in (-1.0, 1.0):
            b.add_box((0.0, side_y * eave_y, eave_z + 0.05), (roof_w - 0.04, 0.04, 0.11), "estuco_marfil")
            scallops = 12
            sw = (roof_w - 0.20) / scallops
            for si in range(scallops):
                sx = -(roof_w - 0.20) * 0.5 + (si + 0.5) * sw
                prof = [
                    (-sw * 0.48, 0.0),
                    (sw * 0.48, 0.0),
                    (0.0, -0.15),
                ]
                b.add_prism(prof, 0.035, "estuco_marfil", plane="XZ", center=(sx, side_y * eave_y, eave_z))


def build_casa_caribena_rio(bpy_mod, collection):
    """Familia Turquesa · El Río: marfil de cal, zócalo y carpintería en azul verdoso."""
    b = AssetBuilder(bpy_mod, "casa_caribena_rio")
    _add_gable_house_core(
        b,
        wall_mat="estuco_marfil",
        zocalo_mat="azul_verdoso",
        paint_mat="azul_verdoso",
        wood_mat="madera_cedro",
        tile_mats=("teja_clara", "teja_media", "teja_oscura"),
        transom_style="bar",
        seed=101,
    )
    return b.finalize(collection, ground_z=True)


def build_casa_caribena_horas(bpy_mod, collection):
    """Familia Ámbar · Las Horas: arena dorada, barro cocido, baranda y montante en abanico."""
    b = AssetBuilder(bpy_mod, "casa_caribena_horas")
    _add_gable_house_core(
        b,
        wall_mat="estuco_arena",
        zocalo_mat="barro_cocido",
        paint_mat="azul_petroleo",
        wood_mat="madera_oscura",
        tile_mats=("teja_media", "teja_clara", "teja_oscura"),
        transom_style="fan",
        with_balustrade=True,
        with_window_hoods=True,
        with_ridge_finials=True,
        seed=202,
    )
    return b.finalize(collection, ground_z=True)


def build_casa_caribena_primavera(bpy_mod, collection):
    """Familia Rosa · La Primavera: crema durazno, zócalo rosa caribe, verde palma y cenefa festoneada."""
    b = AssetBuilder(bpy_mod, "casa_caribena_primavera")
    _add_gable_house_core(
        b,
        wall_mat="estuco_durazno",
        zocalo_mat="zocalo_rosa_caribe",
        paint_mat="verde_palma_carpinteria",
        wood_mat="madera_cedro",
        tile_mats=("teja_clara", "teja_media", "teja_clara"),
        transom_style="diamond",
        with_scalloped_eaves=True,
        with_window_planters=True,
        seed=303,
    )
    return b.finalize(collection, ground_z=True)


def build_casa_bahareque_solar(bpy_mod, collection):
    """Vivienda vernácula de tierra, caña y cubierta escalonada de palma (afueras / ribera)."""
    b = AssetBuilder(bpy_mod, "casa_bahareque_solar")
    w_body = 6.26
    d_body = 4.56
    h_wall = 2.94
    ridge_z = 4.44
    pitch = 0.485

    # 1. Zócalo bajo de piedra de río + muro de bahareque ocre
    b.add_box((0.0, 0.0, 0.24), (w_body + 0.10, d_body + 0.10, 0.48), "piedra_canto", bevel=0.025, bevel_axis="z")
    b.add_box((0.0, 0.0, 0.48 + (h_wall - 0.48) * 0.5), (w_body, d_body, h_wall - 0.48), "estuco_bahareque")

    # Horcones cilíndricos rústicos en esquinas y centro de costados + cintas horizontales de madera
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.add_cylinder((sx * 3.12, sy * 2.27, h_wall * 0.5), 0.115, 0.10, h_wall + 0.08, 8, "madera_oscura")
        b.add_cylinder((sx * 3.12, 0.0, h_wall * 0.5), 0.105, 0.095, h_wall + 0.06, 8, "madera_oscura")
    for hz in (1.42, h_wall - 0.06):
        b.add_box((0.0, 0.0, hz), (w_body + 0.14, d_body + 0.14, 0.085), "madera_cedro")

    # Hastiales de caña / madera listonada
    gable_h = ridge_z - h_wall
    gable_prof = [(-d_body * 0.5, 0.0), (d_body * 0.5, 0.0), (0.0, gable_h)]
    for sx in (-1, 1):
        b.add_prism(gable_prof, 0.20, "madera_clara", plane="YZ", center=(sx * (w_body * 0.5 - 0.08), 0.0, h_wall))
        # Varas horizontales de caña en relieve en el mojinete
        for k in range(5):
            zk = h_wall + 0.20 + k * 0.26
            span_y = max(0.4, d_body * (1.0 - (zk - h_wall) / gable_h) - 0.15)
            b.add_cylinder((sx * (w_body * 0.5 + 0.03), 0.0, zk), 0.032, 0.032, span_y, 6, "madera_cedro", rot=(math.pi * 0.5, 0.0, 0.0))

    # 2. Corredor rústico frontal (-Y)
    b.add_box((0.0, -2.88, 0.065), (6.48, 1.34, 0.13), "piedra_rio_oscura", bevel=0.02, bevel_axis="z")
    b.add_box((0.0, -3.64, 0.038), (2.05, 0.26, 0.076), "madera_clara", bevel=0.012, bevel_axis="x")
    for px in (-3.05, -1.08, 1.08, 3.05):
        b.add_cylinder((px, -3.32, 1.38), 0.095, 0.082, 2.58, 8, "madera_oscura")
        # Horqueta / zapata rústica
        b.add_box((px, -3.32, 2.64), (0.34, 0.12, 0.10), "madera_cedro", bevel=0.012, bevel_axis="x")
    b.add_cylinder((0.0, -3.32, 2.72), 0.085, 0.085, 6.60, 8, "madera_cedro", rot=(0.0, math.pi * 0.5, 0.0))

    # 3. Puertas rústicas de tablones en frente (-Y) y fondo (+Y)
    _add_front_door(b, -d_body * 0.5, paint_mat="madera_cedro", wood_mat="madera_clara", transom_style="bar")
    _add_back_door(b, d_body * 0.5, wood_mat="madera_oscura")

    # 4. Ventanas de palanca (postigos abatibles hacia arriba sostenidos con vara)
    for sx in (-1, 1):
        for sy in (-1.0, 1.0):
            wx = sx * 1.96
            wy = sy * d_body * 0.5
            sill_z = 1.06
            win_w, win_h = 1.12, 1.24
            mid_z = sill_z + win_h * 0.5
            b.add_box((wx, wy + sy * 0.03, mid_z), (win_w, 0.08, win_h), "sombra_interior")
            b.add_box((wx, wy + sy * 0.08, sill_z - 0.04), (win_w + 0.20, 0.20, 0.09), "madera_oscura")
            b.add_box((wx, wy + sy * 0.08, sill_z + win_h + 0.04), (win_w + 0.20, 0.18, 0.09), "madera_oscura")
            for k in (-1, 0, 1):
                b.add_box((wx + k * 0.28, wy + sy * 0.07, mid_z), (0.045, 0.045, win_h), "madera_cedro")
            # Hoja de tabla levantada en ángulo y sostenida con palo (en fachada frontal)
            if sy < 0:
                flap_ang = 0.85
                flap_y = wy - 0.52 * math.sin(flap_ang) - 0.08
                flap_z = sill_z + win_h - 0.52 * math.cos(flap_ang)
                b.add_box((wx, flap_y, flap_z), (win_w + 0.04, 0.055, 1.08), "madera_clara", rot=(-flap_ang, 0.0, 0.0))
                # Vara de apoyo (palanca)
                b.add_cylinder((wx + 0.36, wy - 0.34, sill_z + 0.36), 0.018, 0.018, 0.84, 6, "madera_oscura", rot=(-0.48, 0.0, 0.0))

    # 5. Cubierta de palma amarga en 4 capas escalonadas gruesas con aleros suaves
    roof_w = 7.34
    slope_len = 3.92
    cp, sp = math.cos(pitch), math.sin(pitch)
    for side_y in (-1.0, 1.0):
        # Armazón de varas de madera bajo la palma
        for j in range(-3, 4):
            rx = j * 1.10
            mid_y = side_y * cp * (slope_len * 0.5)
            mid_z = ridge_z - sp * (slope_len * 0.5) - 0.11
            b.add_cylinder((rx, mid_y, mid_z), 0.052, 0.048, slope_len, 6, "madera_oscura", rot=(math.pi * 0.5 - side_y * pitch, 0.0, 0.0))

        # 4 mantos superpuestos de palma tejida
        layers = 4
        step_len = slope_len / layers
        for li in range(layers):
            s0 = li * step_len
            s_mid = s0 + step_len * 0.54
            w_loc = roof_w - 0.06 * (layers - 1 - li)
            thick = 0.15 + 0.02 * li
            cy = side_y * cp * s_mid + side_y * sp * (thick * 0.35)
            cz = ridge_z - sp * s_mid + cp * (thick * 0.35)
            mkey = "paja_palma" if li % 2 == 0 else "paja_palma_sombra"
            b.add_box(
                (0.0, cy, cz),
                (w_loc, step_len * 1.18, thick),
                mkey,
                rot=(-side_y * (pitch - 0.045), 0.0, 0.0),
                bevel=0.025,
                bevel_axis="x",
            )

    # Caballete grueso de palma y tijeras de madera cruzadas sobre la cumbrera (altura total ≤ 4.90 m)
    b.add_cylinder((0.0, 0.0, ridge_z + 0.08), 0.16, 0.16, roof_w + 0.06, 8, "paja_palma_sombra", rot=(0.0, math.pi * 0.5, 0.0))
    for rx in (-3.2, -1.6, 0.0, 1.6, 3.2):
        for side_y in (-1.0, 1.0):
            b.add_cylinder(
                (rx, side_y * 0.13, ridge_z + 0.12),
                0.034,
                0.030,
                0.62,
                6,
                "madera_oscura",
                rot=(side_y * 0.58, 0.0, 0.0),
            )

    return b.finalize(collection, ground_z=True)


def build_campanario_macondo(bpy_mod, collection):
    """El Campanario del norte (0, -52): torre de cal, cornisas ocres, arcos y campana de bronce."""
    b = AssetBuilder(bpy_mod, "campanario_macondo")
    w = 4.42
    h_shaft = 7.15
    h_belfry_top = 10.80

    # 1. Basamento escalonado en piedra y barro
    b.add_box((0.0, 0.0, 0.28), (4.86, 4.86, 0.56), "piedra_canto", bevel=0.03, bevel_axis="z")
    b.add_box((0.0, 0.0, 0.68), (4.62, 4.62, 0.24), "barro_cocido", bevel=0.02, bevel_axis="z")

    # 2. Fuste principal en estuco marfil + pilastras esquineras + cornisas horizontales
    b.add_box((0.0, 0.0, 0.80 + (h_shaft - 0.80) * 0.5), (w, w, h_shaft - 0.80), "estuco_marfil")
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.add_box((sx * 2.02, sy * 2.02, h_shaft * 0.5 + 0.20), (0.64, 0.64, h_shaft - 0.40), "estuco_crema_calida", bevel=0.02, bevel_axis="z")

    for cz, cw, ch in ((3.65, 4.78, 0.24), (5.72, 4.84, 0.26), (7.18, 5.02, 0.30)):
        b.add_box((0.0, 0.0, cz), (cw, cw, ch), "estuco_arena", bevel=0.025, bevel_axis="z")

    # 3. Portada frontal (-Y -> glTF +Z) con arco de dovelas y puerta de tablones
    door_w, door_h = 1.62, 2.75
    b.add_box((0.0, -w * 0.5 - 0.02, 0.56 + door_h * 0.5), (door_w, 0.10, door_h), "sombra_interior")
    for k in range(-4, 5):
        b.add_box((k * 0.175, -w * 0.5 - 0.055, 0.56 + door_h * 0.5), (0.16, 0.07, door_h - 0.06), "madera_cedro" if k % 2 == 0 else "madera_oscura")
    for tz in (1.05, 1.95, 2.85):
        b.add_box((0.0, -w * 0.5 - 0.09, tz), (door_w - 0.06, 0.045, 0.11), "madera_oscura")
    for sx in (-1, 1):
        b.add_box((sx * (door_w * 0.5 + 0.10), -w * 0.5 - 0.08, 0.56 + door_h * 0.5), (0.20, 0.18, door_h), "ladrillo_claro", bevel=0.018, bevel_axis="z")
        b.add_sphere_ellipsoid((sx * 0.16, -w * 0.5 - 0.13, 1.78), (0.048, 0.048, 0.048), "bronce_dorado", u_seg=8, v_seg=5)
    b.add_arch_voussoirs(
        center=(0.0, -w * 0.5 - 0.08, 0.56 + door_h),
        inner_r=door_w * 0.5,
        outer_r=door_w * 0.5 + 0.24,
        depth=0.20,
        start_deg=0.0,
        end_deg=180.0,
        count=9,
        mat_keys=("ladrillo_cocido", "ladrillo_claro"),
        plane="XZ",
        gap_deg=1.0,
    )
    # Escalones de ingreso
    b.add_box((0.0, -w * 0.5 - 0.34, 0.14), (2.40, 0.52, 0.28), "piedra_canto", bevel=0.02, bevel_axis="z")
    b.add_box((0.0, -w * 0.5 - 0.20, 0.38), (2.06, 0.34, 0.22), "piedra_canto", bevel=0.02, bevel_axis="z")

    # Aspilleras / ventanucos en el segundo cuerpo (4 caras)
    for ang_idx in range(4):
        rot_z = ang_idx * math.pi * 0.5
        dx = math.sin(rot_z) * (w * 0.5 + 0.03)
        dy = -math.cos(rot_z) * (w * 0.5 + 0.03)
        b.add_box((dx, dy, 4.72), (0.58, 0.10, 1.15), "sombra_interior", rot=(0.0, 0.0, rot_z))
        b.add_box((dx, dy, 4.10), (0.76, 0.18, 0.10), "estuco_arena", rot=(0.0, 0.0, rot_z))
        b.add_box((dx, dy, 5.34), (0.76, 0.18, 0.10), "estuco_arena", rot=(0.0, 0.0, rot_z))

    # 4. Campanario abierto (Z = 7.33 .. 10.80) con 4 machones y 4 arcos de dovelas
    belfry_h = h_belfry_top - 7.33
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.add_box((sx * 1.82, sy * 1.82, 7.33 + belfry_h * 0.5), (0.70, 0.70, belfry_h), "estuco_marfil", bevel=0.02, bevel_axis="z")
    # Antepechos bajos y arcos de medio punto en los 4 costados
    for side in (-1, 1):
        # Costados Norte/Sur (X-Z)
        b.add_box((0.0, side * 1.88, 7.66), (3.00, 0.36, 0.66), "estuco_crema_calida")
        b.add_box((0.0, side * 1.88, 8.02), (3.06, 0.44, 0.09), "barro_cocido")
        b.add_arch_voussoirs(
            center=(0.0, side * 1.82, 9.52),
            inner_r=1.08,
            outer_r=1.38,
            depth=0.66,
            start_deg=0.0,
            end_deg=180.0,
            count=9,
            mat_keys=("estuco_arena", "ladrillo_claro"),
            plane="XZ",
            gap_deg=1.0,
        )
        # Costados Este/Oeste (Y-Z)
        b.add_box((side * 1.88, 0.0, 7.66), (0.36, 3.00, 0.66), "estuco_crema_calida")
        b.add_box((side * 1.88, 0.0, 8.02), (0.44, 3.06, 0.09), "barro_cocido")
        b.add_arch_voussoirs(
            center=(side * 1.82, 0.0, 9.52),
            inner_r=1.08,
            outer_r=1.38,
            depth=0.66,
            start_deg=0.0,
            end_deg=180.0,
            count=9,
            mat_keys=("estuco_arena", "ladrillo_claro"),
            plane="YZ",
            gap_deg=1.0,
        )

    # Cornisa superior del campanario
    b.add_box((0.0, 0.0, h_belfry_top + 0.14), (5.08, 5.08, 0.28), "estuco_arena", bevel=0.025, bevel_axis="z")

    # 5. Yugo de madera y gran campana de bronce torneada (fiel a game.js línea 259)
    b.add_box((0.0, 0.0, 10.22), (3.80, 0.24, 0.24), "madera_oscura", bevel=0.02, bevel_axis="x")
    b.add_box((0.0, 0.0, 9.96), (0.74, 0.34, 0.34), "madera_cedro", bevel=0.02, bevel_axis="x")
    bell_profile = [
        (0.0, 9.86),
        (0.30, 9.82),
        (0.42, 9.56),
        (0.49, 9.05),
        (0.62, 8.64),
        (0.86, 8.26),
        (0.98, 8.10),
        (0.89, 8.08),
        (0.76, 8.24),
        (0.48, 8.80),
        (0.30, 9.50),
        (0.0, 9.62),
    ]
    b.add_lathe(bell_profile, segments=20, mat_key="bronce_dorado", smooth=True, cap_bot=False, cap_top=False)
    # Badajo
    b.add_cylinder((0.0, 0.0, 8.82), 0.045, 0.055, 1.56, 8, "hierro_forjado")
    b.add_sphere_ellipsoid((0.0, 0.0, 8.02), (0.14, 0.14, 0.18), "bronce_dorado", u_seg=10, v_seg=6)

    # 6. Cubierta piramidal / a cuatro aguas en teja cocida y cruz de hierro forjado
    roof_base_z = h_belfry_top + 0.28
    # Escalones abovedados de cubierta a 4 aguas (perfil de teja con hiladas)
    tiers = 5
    for ti in range(tiers):
        t0 = ti / tiers
        w_t = 5.56 * (1.0 - t0 * 0.86)
        zt = roof_base_z + ti * 0.27
        b.add_box(
            (0.0, 0.0, zt + 0.13),
            (w_t, w_t, 0.28),
            ("teja_clara", "teja_media", "teja_oscura")[ti % 3],
            bevel=0.04,
            bevel_axis="z",
        )
    peak_z = roof_base_z + tiers * 0.27
    b.add_lathe(
        [(0.34, 0.0), (0.22, 0.18), (0.14, 0.34), (0.0, 0.44)],
        segments=8,
        mat_key="barro_cocido",
        center=(0.0, 0.0, peak_z),
    )
    # Cruz de hierro forjado
    cross_base = peak_z + 0.38
    b.add_box((0.0, 0.0, cross_base + 0.44), (0.07, 0.07, 0.88), "hierro_forjado")
    b.add_box((0.0, 0.0, cross_base + 0.62), (0.56, 0.07, 0.07), "hierro_forjado")

    return b.finalize(collection, ground_z=True)


HOUSE_BUILDERS: Dict[str, object] = {
    "casa_caribena_rio": build_casa_caribena_rio,
    "casa_caribena_horas": build_casa_caribena_horas,
    "casa_caribena_primavera": build_casa_caribena_primavera,
    "casa_bahareque_solar": build_casa_bahareque_solar,
    "campanario_macondo": build_campanario_macondo,
}
