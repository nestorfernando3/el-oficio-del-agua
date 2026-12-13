"""Constructores de utilería caribeña y piezas de parajes para `oficio-del-agua`.

Todos los activos se construyen en metros (1 u = 1 m), con base apoyada en Z = 0
(glTF Y = 0) y frente principal hacia -Y en Blender (+Z en glTF).
"""

from __future__ import annotations

import math
import random
from typing import Dict, List, Tuple

from mesh_utils import AssetBuilder


def build_tinaja_barro(bpy_mod, collection):
    """Tinaja tradicional de barro cocido sobre aro trípode de madera, con asas y collarín."""
    b = AssetBuilder(bpy_mod, "tinaja_barro")

    # Trípode / soporte circular de madera para tinaja de fondo redondeado
    ring_z = 0.23
    for k in range(3):
        ang = math.radians(30.0 + k * 120.0)
        lx, ly = 0.24 * math.cos(ang), 0.24 * math.sin(ang)
        b.add_cylinder((lx, ly, 0.13), 0.032, 0.028, 0.26, 7, "madera_oscura", rot=(-math.sin(ang) * 0.16, math.cos(ang) * 0.16, 0.0))
        # Travesaño al centro
        b.add_box((lx * 0.52, ly * 0.52, 0.11), (0.24, 0.035, 0.035), "madera_cedro", rot=(0.0, 0.0, ang))
    b.add_lathe(
        profile_rz=[
            (0.20, ring_z - 0.025),
            (0.26, ring_z - 0.025),
            (0.26, ring_z + 0.025),
            (0.20, ring_z + 0.025),
            (0.20, ring_z - 0.025),
        ],
        segments=14,
        mat_key="madera_cedro",
        smooth=False,
        cap_bot=False,
        cap_top=False,
    )

    # Cuerpo torneado de la tinaja (pared sólida con boca hueca)
    jar_prof = [
        (0.0, 0.08),
        (0.14, 0.10),
        (0.27, 0.22),
        (0.35, 0.40),
        (0.34, 0.56),
        (0.23, 0.70),
        (0.17, 0.77),
        (0.21, 0.84),
        (0.225, 0.875),
        (0.185, 0.88),
        (0.145, 0.83),
        (0.135, 0.74),
        (0.0, 0.70),
    ]
    b.add_lathe(jar_prof, segments=18, mat_key="barro_cocido", smooth=True, cap_bot=False, cap_top=False)

    # Collarín decorativo claro en el hombro
    b.add_lathe(
        profile_rz=[
            (0.265, 0.635),
            (0.295, 0.655),
            (0.275, 0.680),
            (0.245, 0.665),
            (0.265, 0.635),
        ],
        segments=18,
        mat_key="teja_clara",
        smooth=True,
        cap_bot=False,
        cap_top=False,
    )
    # Interior oscuro en la boca
    b.add_cylinder((0.0, 0.0, 0.72), 0.13, 0.13, 0.04, 14, "sombra_interior")

    # Dos asas laterales curvas de barro
    for sx in (-1.0, 1.0):
        pts = [
            (sx * 0.20, 0.0, 0.76),
            (sx * 0.34, 0.0, 0.74),
            (sx * 0.38, 0.0, 0.64),
            (sx * 0.35, 0.0, 0.53),
            (sx * 0.29, 0.0, 0.48),
        ]
        b.add_tube_path(pts, 0.022, 6, "ladrillo_claro")

    return b.finalize(collection, ground_z=True)


def build_maceta_terracota_begonia(bpy_mod, collection):
    """Maceta de barro cocido con plato recoge-gotas (Las begonias y porches)."""
    b = AssetBuilder(bpy_mod, "maceta_terracota_begonia")

    # Plato inferior recoge-gotas ("Inés les pone un plato bajo las hojas")
    saucer_prof = [
        (0.0, 0.0),
        (0.26, 0.0),
        (0.34, 0.045),
        (0.335, 0.072),
        (0.305, 0.072),
        (0.24, 0.032),
        (0.0, 0.032),
    ]
    b.add_lathe(saucer_prof, segments=18, mat_key="ladrillo_claro", smooth=True, cap_bot=False, cap_top=False)
    # Brillo sutil de agua acumulada en el borde del plato
    b.add_cylinder((0.0, 0.0, 0.040), 0.27, 0.27, 0.015, 16, "agua_pozo")

    # Cuerpo acampanado de la maceta con labio enrollado
    pot_prof = [
        (0.0, 0.035),
        (0.19, 0.035),
        (0.22, 0.12),
        (0.27, 0.34),
        (0.285, 0.41),
        (0.32, 0.435),
        (0.325, 0.485),
        (0.29, 0.50),
        (0.255, 0.47),
        (0.235, 0.38),
        (0.0, 0.38),
    ]
    b.add_lathe(pot_prof, segments=18, mat_key="barro_cocido", smooth=True, cap_bot=False, cap_top=False)

    # Doble moldura decorativa incisa en el tercio superior
    for mz, mr in ((0.33, 0.278), (0.37, 0.286)):
        b.add_lathe(
            profile_rz=[
                (mr - 0.01, mz - 0.012),
                (mr + 0.012, mz),
                (mr - 0.01, mz + 0.012),
                (mr - 0.01, mz - 0.012),
            ],
            segments=18,
            mat_key="teja_clara",
            smooth=True,
            cap_bot=False,
            cap_top=False,
        )

    # Montículo suave de tierra fértil
    b.add_lathe(
        profile_rz=[(0.25, 0.41), (0.21, 0.455), (0.11, 0.485), (0.0, 0.495)],
        segments=14,
        mat_key="tierra_maceta",
        smooth=True,
        cap_bot=True,
        cap_top=False,
    )

    return b.finalize(collection, ground_z=True)


def build_banca_plaza_caribena(bpy_mod, collection):
    """Banca caribeña de plaza en listones de cedro y costados moldurados."""
    b = AssetBuilder(bpy_mod, "banca_plaza_caribena")
    bench_w = 1.80

    # Costados esculpidos en perfil YZ (patas curvas, asiento, respaldo inclinado)
    side_prof = [
        (-0.29, 0.0),
        (-0.21, 0.0),
        (-0.18, 0.38),
        (0.14, 0.38),
        (0.22, 0.0),
        (0.30, 0.0),
        (0.24, 0.44),
        (0.31, 0.84),
        (0.24, 0.86),
        (0.16, 0.46),
        (-0.24, 0.46),
        (-0.27, 0.62),
        (-0.20, 0.64),
        (-0.18, 0.46),
        (-0.25, 0.42),
    ]
    for sx in (-1.0, 1.0):
        px = sx * 0.78
        b.add_prism(side_prof, 0.068, "hierro_forjado", plane="YZ", center=(px, 0.0, 0.0))
        # Apoyabrazos curvo de cedro
        arm_pts = [
            (px, -0.26, 0.62),
            (px, -0.10, 0.64),
            (px, 0.08, 0.63),
            (px, 0.22, 0.60),
        ]
        b.add_tube_path(arm_pts, 0.030, 7, "madera_cedro")

    # Traviesa inferior metálica de rigidez
    b.add_box((0.0, 0.0, 0.22), (1.54, 0.045, 0.045), "hierro_forjado")
    # Soporte central bajo el asiento
    b.add_box((0.0, -0.02, 0.41), (0.055, 0.44, 0.065), "hierro_forjado")

    # 5 listones contorneados del asiento
    seat_layout = [
        (-0.22, 0.445, -0.12),
        (-0.12, 0.455, -0.04),
        (-0.02, 0.452, 0.03),
        (0.08, 0.446, 0.07),
        (0.18, 0.444, 0.12),
    ]
    for i, (sy, sz, rx) in enumerate(seat_layout):
        mkey = "madera_miel" if i % 2 == 0 else "madera_clara"
        b.add_box((0.0, sy, sz), (bench_w, 0.082, 0.034), mkey, rot=(rx, 0.0, 0.0), bevel=0.008, bevel_axis="x")
        for sx in (-0.78, 0.78):
            b.add_sphere_ellipsoid((sx, sy, sz + 0.018), (0.012, 0.012, 0.007), "bronce_dorado", u_seg=6, v_seg=4)

    # 3 listones del respaldo ligeramente reclinado (+Y es atrás, asiento mira a -Y / glTF +Z)
    back_layout = [
        (0.22, 0.58, 0.20),
        (0.255, 0.70, 0.20),
        (0.285, 0.82, 0.20),
    ]
    for i, (by, bz, rx) in enumerate(back_layout):
        mkey = "madera_cedro" if i == 2 else "madera_clara"
        b.add_box((0.0, by, bz), (bench_w, 0.034, 0.095), mkey, rot=(rx, 0.0, 0.0), bevel=0.008, bevel_axis="x")

    # Medallón tallado en el centro del respaldo
    b.add_box((0.0, 0.255, 0.70), (0.24, 0.048, 0.24), "madera_cedro", rot=(0.20, math.pi * 0.25, 0.0), bevel=0.01, bevel_axis="z")
    b.add_sphere_ellipsoid((0.0, 0.23, 0.70), (0.045, 0.018, 0.045), "bronce_dorado", u_seg=8, v_seg=5)

    return b.finalize(collection, ground_z=True)


def build_taburete_costeno(bpy_mod, collection):
    """Taburete costeño colombiano de madera torneada y cuero curtido con tachuelas de bronce."""
    b = AssetBuilder(bpy_mod, "taburete_costeno")

    # 4 patas ligeramente abiertas (traseras continúan formando los paralelos del respaldo)
    # Delanteras (-Y)
    for sx in (-1.0, 1.0):
        b.add_tube_path(
            [(sx * 0.23, -0.22, 0.0), (sx * 0.20, -0.19, 0.44)],
            radius=0.022,
            segments=8,
            mat_key="madera_cedro",
        )
        # Traseras (+Y) suben hasta el respaldo a Z=0.87 m con leve inclinación atrás
        b.add_tube_path(
            [(sx * 0.23, 0.22, 0.0), (sx * 0.20, 0.18, 0.44), (sx * 0.21, 0.27, 0.86)],
            radius=0.023,
            segments=8,
            mat_key="madera_cedro",
        )
        # Remate torneado en la punta superior del respaldo
        b.add_sphere_ellipsoid((sx * 0.21, 0.274, 0.875), (0.027, 0.027, 0.032), "madera_oscura", u_seg=8, v_seg=5)

    # Travesaños perimetrales inferiores y de bastidor del asiento
    for sz, shrink in ((0.16, 1.05), (0.43, 0.96)):
        b.add_box((0.0, -0.20 * shrink, sz), (0.42 * shrink, 0.036, 0.040), "madera_cedro", bevel=0.006, bevel_axis="x")
        b.add_box((0.0, 0.19 * shrink, sz), (0.42 * shrink, 0.036, 0.040), "madera_cedro", bevel=0.006, bevel_axis="x")
        for sx in (-1.0, 1.0):
            b.add_box((sx * 0.205 * shrink, 0.0, sz), (0.036, 0.40 * shrink, 0.040), "madera_cedro", bevel=0.006, bevel_axis="y")

    # Cruceta inferior de refuerzo
    b.add_box((0.0, 0.0, 0.16), (0.44, 0.030, 0.030), "madera_oscura", rot=(0.0, 0.0, 0.72))
    b.add_box((0.0, 0.0, 0.16), (0.44, 0.030, 0.030), "madera_oscura", rot=(0.0, 0.0, -0.72))

    # Asiento de cuero curtido tensado con suave concavidad (lámina sólida)
    seat_grid: List[List[Tuple[float, float, float]]] = []
    for r in range(5):
        v = r / 4.0
        y = -0.195 + v * 0.385
        row: List[Tuple[float, float, float]] = []
        for c in range(5):
            u = c / 4.0
            x = -0.20 + u * 0.40
            sag = -0.028 * math.sin(math.pi * u) * math.sin(math.pi * v)
            row.append((x, y, 0.456 + sag))
        seat_grid.append(row)
    b.add_thick_sheet(seat_grid, 0.022, "cuero_curtido", smooth=True)

    # Respaldo curvo de cuero tensado entre los montantes traseros
    back_grid: List[List[Tuple[float, float, float]]] = []
    for r in range(4):
        v = r / 3.0
        z = 0.56 + v * 0.26
        y_base = 0.205 + v * 0.058
        row = []
        for c in range(5):
            u = c / 4.0
            x = -0.205 + u * 0.41
            curve_y = 0.038 * math.sin(math.pi * u)
            row.append((x, y_base + curve_y, z))
        back_grid.append(row)
    b.add_thick_sheet(back_grid, 0.020, "cuero_curtido", smooth=True)

    # Tachuelas de bronce a lo largo de los costados de cuero
    for sx in (-0.205, 0.205):
        for ty in (-0.14, -0.05, 0.05, 0.14):
            b.add_sphere_ellipsoid((sx, ty, 0.464), (0.011, 0.011, 0.008), "bronce_dorado", u_seg=6, v_seg=4)
        for tz in (0.60, 0.69, 0.78):
            b.add_sphere_ellipsoid((sx, 0.235, tz), (0.011, 0.011, 0.011), "bronce_dorado", u_seg=6, v_seg=4)

    return b.finalize(collection, ground_z=True)


def build_farol_caribeno(bpy_mod, collection):
    """Poste de alumbrado caribeño con pedestal de cal, brazo en voluta y farol hexagonal ámbar."""
    b = AssetBuilder(bpy_mod, "farol_caribeno")

    # Pedestal octagonal de piedra y estuco (Z = 0..0.72 m)
    b.add_cylinder((0.0, 0.0, 0.10), 0.26, 0.23, 0.20, 8, "piedra_canto", smooth=False)
    b.add_cylinder((0.0, 0.0, 0.42), 0.20, 0.17, 0.44, 8, "estuco_marfil", smooth=False)
    b.add_cylinder((0.0, 0.0, 0.68), 0.21, 0.16, 0.09, 8, "barro_cocido", smooth=False)

    # Fuste ahusado de madera oscura / hierro con collarines metálicos
    b.add_cylinder((0.0, 0.0, 1.80), 0.092, 0.064, 2.18, 10, "madera_oscura")
    for cz, cr in ((0.76, 0.105), (1.72, 0.088), (2.78, 0.080)):
        b.add_cylinder((0.0, 0.0, cz), cr, cr, 0.06, 10, "hierro_forjado")
    # Remate superior del poste
    b.add_lathe(
        [(0.072, 2.88), (0.045, 2.96), (0.060, 3.01), (0.0, 3.12)],
        segments=8,
        mat_key="hierro_forjado",
    )

    # Brazo curvo de hierro forjado en voluta hacia el frente (-Y -> glTF +Z)
    arm_pts = [
        (0.0, -0.06, 2.74),
        (0.0, -0.24, 2.86),
        (0.0, -0.46, 2.89),
        (0.0, -0.58, 2.76),
    ]
    b.add_tube_path(arm_pts, 0.020, 7, "hierro_forjado")
    # Voluta inferior de soporte
    scroll_pts = [
        (0.0, -0.06, 2.34),
        (0.0, -0.22, 2.46),
        (0.0, -0.34, 2.66),
        (0.0, -0.45, 2.84),
    ]
    b.add_tube_path(scroll_pts, 0.015, 6, "hierro_forjado")

    # Farol colonial hexagonal suspendido en y = -0.58 m
    ly = -0.58
    # Cadena / gancho superior
    b.add_cylinder((0.0, ly, 2.72), 0.014, 0.014, 0.10, 6, "hierro_forjado")
    # Sombrerete hexagonal tipo pagoda
    b.add_lathe(
        [(0.20, 2.58), (0.14, 2.64), (0.05, 2.69), (0.0, 2.71)],
        segments=6,
        mat_key="hierro_forjado",
        center=(0.0, ly, 0.0),
        smooth=False,
    )
    # Núcleo de vidrio ámbar luminoso (emissive limpio compatible con glTF)
    b.add_cylinder((0.0, ly, 2.41), 0.105, 0.148, 0.34, 6, "vidrio_farol_ambar", smooth=False)
    # 6 montantes de hierro forjado en las aristas del farol
    for k in range(6):
        ang = math.radians(k * 60.0)
        p0 = (0.118 * math.cos(ang), ly + 0.118 * math.sin(ang), 2.24)
        p1 = (0.165 * math.cos(ang), ly + 0.165 * math.sin(ang), 2.58)
        b.add_tube_path([p0, p1], 0.011, 5, "hierro_forjado")
    # Base inferior y remate colgante del farol
    b.add_lathe(
        [(0.0, 2.13), (0.04, 2.18), (0.125, 2.24), (0.0, 2.24)],
        segments=6,
        mat_key="hierro_forjado",
        center=(0.0, ly, 0.0),
        smooth=False,
    )

    return b.finalize(collection, ground_z=True)


def build_lavadero_batea(bpy_mod, collection):
    """Batea lavadero de cedro ahuecado sobre caballete, con tabla acanalada, agua, jabón y totuma."""
    b = AssetBuilder(bpy_mod, "lavadero_batea")

    # 1. Caballete en X de madera de cedro (Z = 0..0.64 m)
    for sx in (-0.46, 0.46):
        for s_leg in (-1.0, 1.0):
            b.add_box(
                (sx, 0.0, 0.34),
                (0.075, 0.085, 0.78),
                "madera_cedro",
                rot=(s_leg * 0.44, 0.0, 0.0),
                bevel=0.01,
                bevel_axis="z",
            )
    # Larguero inferior y dos vigas superiores de apoyo
    b.add_box((0.0, 0.0, 0.28), (1.06, 0.07, 0.08), "madera_oscura", bevel=0.01, bevel_axis="x")
    for sy in (-0.22, 0.22):
        b.add_box((0.0, sy, 0.62), (1.14, 0.07, 0.07), "madera_cedro", bevel=0.01, bevel_axis="x")

    # 2. Artesa / batea de madera gruesa con bordes biselados (Z = 0.64..0.88 m)
    # Fondo sólido
    b.add_box((0.0, 0.0, 0.675), (1.24, 0.62, 0.07), "madera_miel", bevel=0.012, bevel_axis="z")
    # 4 paredes ligeramente inclinadas hacia afuera
    for sy in (-1.0, 1.0):
        b.add_box((0.0, sy * 0.31, 0.78), (1.32, 0.065, 0.22), "madera_miel", rot=(-sy * 0.16, 0.0, 0.0), bevel=0.01, bevel_axis="x")
    for sx in (-1.0, 1.0):
        b.add_box((sx * 0.63, 0.0, 0.78), (0.07, 0.66, 0.22), "madera_clara", rot=(0.0, sx * 0.18, 0.0), bevel=0.01, bevel_axis="y")

    # 3. Poza de agua jabonosa a la izquierda (-X) y restregadero acanalado inclinado a la derecha (+X)
    b.add_box((-0.24, 0.0, 0.765), (0.64, 0.54, 0.045), "agua_pozo")
    # Tabla inclinada de restregar (x ∈ [0.08, 0.54])
    b.add_box((0.32, 0.0, 0.78), (0.48, 0.52, 0.045), "madera_clara", rot=(0.0, -0.30, 0.0))
    for k in range(6):
        rx = 0.14 + k * 0.072
        rz = 0.745 + k * 0.022
        b.add_box((rx, 0.0, rz), (0.028, 0.48, 0.024), "madera_oscura", rot=(0.0, -0.30, 0.0))

    # 4. Repisa lateral para barra de jabón + totuma redonda de madera
    b.add_box((0.56, -0.22, 0.875), (0.20, 0.16, 0.032), "madera_cedro")
    b.add_box((0.56, -0.22, 0.915), (0.12, 0.08, 0.05), "jabon_crema", bevel=0.012, bevel_axis="full")
    # Totuma / taza lavadera apoyada en el borde izquierdo
    b.add_lathe(
        profile_rz=[(0.0, 0.0), (0.09, 0.015), (0.12, 0.065), (0.11, 0.105), (0.095, 0.105), (0.09, 0.045), (0.0, 0.03)],
        segments=12,
        mat_key="cesto_mimbre",
        center=(-0.48, 0.26, 0.87),
        smooth=True,
        cap_bot=False,
        cap_top=False,
    )

    return b.finalize(collection, ground_z=True)


def build_tendedero_caribeno(bpy_mod, collection):
    """Tendedero de horquetas de madera, cuerda en catenaria y tres sábanas ondeando al viento."""
    b = AssetBuilder(bpy_mod, "tendedero_caribeno")

    # 1. Dos postes con horquetas naturales en X = ±1.92 m + collar de piedras
    for sx in (-1.0, 1.0):
        px = sx * 1.92
        b.add_cylinder((px, 0.0, 0.09), 0.16, 0.12, 0.18, 8, "piedra_canto", smooth=False)
        b.add_cylinder((px, 0.0, 1.12), 0.062, 0.050, 2.16, 8, "madera_oscura", rot=(0.0, sx * 0.03, 0.0))
        # Horqueta en Y en la punta superior
        for fork_s in (-1.0, 1.0):
            b.add_cylinder(
                (px + fork_s * 0.06, 0.0, 2.28),
                0.036,
                0.026,
                0.30,
                7,
                "madera_cedro",
                rot=(0.0, fork_s * 0.42, 0.0),
            )

    # 2. Cuerda en catenaria tensa entre las horquetas
    rope_pts: List[Tuple[float, float, float]] = []
    for i in range(17):
        t = i / 16.0
        rx = -1.92 + t * 3.84
        sag = 0.15 * 4.0 * t * (1.0 - t)
        rope_pts.append((rx, 0.0, 2.24 - sag))
    b.add_tube_path(rope_pts, 0.014, 6, "cuerda_fique")

    # 3. Tres lienzos/sábanas drapeadas ondeando al viento de mar (con espesor sólido)
    cloth_specs = [
        (-1.18, 0.94, 1.24, "tela_marfil", 0.0),
        (0.0, 1.04, 1.38, "tela_ambar", 1.1),
        (1.18, 0.92, 1.18, "tela_turquesa", 2.3),
    ]
    for cx, cw, ch, mkey, phase in cloth_specs:
        # Cota de la cuerda en cx
        t_c = (cx + 1.92) / 3.84
        z_top = 2.24 - 0.15 * 4.0 * t_c * (1.0 - t_c)
        grid: List[List[Tuple[float, float, float]]] = []
        rows, cols = 6, 6
        for r in range(rows):
            v = r / (rows - 1)  # 0 arriba en la cuerda -> 1 borde inferior suelto
            row: List[Tuple[float, float, float]] = []
            for c in range(cols):
                u = c / (cols - 1)
                x = cx + (u - 0.5) * cw * (1.0 - 0.04 * v)
                # Doblez envolvente y oleaje suave hacia -Y (brisa)
                billow = -0.22 * (v ** 1.35) - 0.07 * v * math.sin(math.pi * u * 2.0 + phase)
                z = z_top - v * ch + 0.03 * v * math.cos(math.pi * u + phase)
                row.append((x, billow, z))
            grid.append(row)
        b.add_thick_sheet(grid, 0.024, mkey, smooth=True)

        # Dos pinzas de madera sobre la cuerda por lienzo
        for pin_s in (-0.36, 0.36):
            b.add_box((cx + pin_s * cw, 0.0, z_top + 0.035), (0.032, 0.048, 0.085), "madera_miel")

    return b.finalize(collection, ground_z=True)


def build_mesa_oficio_caribena(bpy_mod, collection):
    """Mesa de oficio en cedro con tablones machihembrados, estante y útiles de platería."""
    b = AssetBuilder(bpy_mod, "mesa_oficio_caribena")
    tw, td, th = 2.56, 1.14, 0.88

    # 4 patas biseladas robustas + faldones y travesaño inferior
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            b.add_box((sx * 1.08, sy * 0.44, (th - 0.06) * 0.5), (0.11, 0.11, th - 0.06), "madera_oscura", bevel=0.015, bevel_axis="z")
        b.add_box((sx * 1.08, 0.0, th - 0.14), (0.07, 0.82, 0.13), "madera_cedro")
        b.add_box((sx * 1.08, 0.0, 0.24), (0.075, 0.82, 0.075), "madera_cedro")
    for sy in (-1.0, 1.0):
        b.add_box((0.0, sy * 0.44, th - 0.14), (2.10, 0.07, 0.13), "madera_cedro")
    # Estante inferior de tablones
    for k in (-1, 0, 1):
        b.add_box((0.0, k * 0.24, 0.26), (2.18, 0.21, 0.038), "madera_clara", bevel=0.006, bevel_axis="x")

    # Cubierta superior de 5 tablones de cedro con juntas marcadas
    for k in range(5):
        py = -0.44 + k * 0.22
        mkey = "madera_miel" if k % 2 == 0 else "madera_clara"
        b.add_box((0.0, py, th - 0.03), (tw, 0.205, 0.075), mkey, bevel=0.012, bevel_axis="x")

    # Útiles discretos de platería sobre la mesa (bandeja de plata, tas/yunque y pez de oro)
    # Bandeja repujada
    b.add_lathe(
        [(0.0, th + 0.01), (0.21, th + 0.01), (0.25, th + 0.045), (0.23, th + 0.048), (0.19, th + 0.022), (0.0, th + 0.022)],
        segments=14,
        mat_key="plata_taller",
        center=(-0.62, -0.06, 0.0),
        cap_bot=False,
        cap_top=False,
    )
    # Pequeño yunque de platero sobre taco de madera
    b.add_box((0.68, 0.10, th + 0.065), (0.24, 0.18, 0.12), "madera_oscura", bevel=0.012, bevel_axis="z")
    b.add_box((0.68, 0.10, th + 0.155), (0.20, 0.09, 0.07), "hierro_forjado", bevel=0.01, bevel_axis="x")
    # Pececito de oro reposando en el centro (guiño a Saúl en La platería)
    b.add_sphere_ellipsoid((0.04, -0.08, th + 0.048), (0.15, 0.055, 0.052), "oro_vivo", u_seg=10, v_seg=6)
    b.add_prism([(0.0, -0.055), (0.11, -0.08), (0.11, 0.08), (0.0, 0.055)], 0.022, "oro_vivo", plane="XZ", center=(0.16, -0.08, th + 0.048))

    return b.finalize(collection, ground_z=True)


def build_caja_cedro_oficio(bpy_mod, collection):
    """Caja artesanal de cedro con listones, herrajes de bronce y tapa ligeramente entornada."""
    b = AssetBuilder(bpy_mod, "caja_cedro_oficio")
    w, d, h = 0.88, 0.60, 0.48

    # Base, interior sombreado y paredes listonadas
    b.add_box((0.0, 0.0, 0.04), (w, d, 0.08), "madera_oscura", bevel=0.01, bevel_axis="z")
    b.add_box((0.0, 0.0, 0.25), (w - 0.09, d - 0.09, 0.36), "sombra_interior")

    # 3 hiladas de tablas en las 4 caras
    for row in range(3):
        rz = 0.14 + row * 0.135
        mkey = "madera_clara" if row == 1 else "madera_miel"
        for sy in (-1.0, 1.0):
            b.add_box((0.0, sy * (d * 0.5 - 0.02), rz), (w - 0.04, 0.042, 0.122), mkey, bevel=0.006, bevel_axis="x")
        for sx in (-1.0, 1.0):
            b.add_box((sx * (w * 0.5 - 0.02), 0.0, rz), (0.042, d - 0.04, 0.122), mkey, bevel=0.006, bevel_axis="y")

    # Esquineros verticales y herrajes de bronce
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            b.add_box((sx * (w * 0.5 - 0.015), sy * (d * 0.5 - 0.015), h * 0.5), (0.075, 0.075, h), "madera_cedro", bevel=0.008, bevel_axis="z")
            for hz in (0.09, h - 0.06):
                b.add_box((sx * (w * 0.5 + 0.002), sy * (d * 0.5 + 0.002), hz), (0.09, 0.09, 0.045), "bronce_dorado")
        # Asas laterales de madera
        b.add_box((sx * (w * 0.5 + 0.022), 0.0, 0.32), (0.036, 0.22, 0.048), "madera_oscura", bevel=0.008, bevel_axis="y")

    # Tapa de tablas biseladas ligeramente entornada hacia atrás (+Y bisagra)
    lid_ang = 0.16
    lid_y = 0.02
    lid_z = h + 0.055
    b.add_box((0.0, lid_y, lid_z), (w + 0.04, d + 0.04, 0.052), "madera_cedro", rot=(lid_ang, 0.0, 0.0), bevel=0.01, bevel_axis="x")
    for sx in (-0.30, 0.30):
        b.add_box((sx, lid_y, lid_z + 0.035), (0.07, d + 0.02, 0.030), "madera_oscura", rot=(lid_ang, 0.0, 0.0))
    # Cerradura de bronce al frente (-Y)
    b.add_box((0.0, -d * 0.5 - 0.015, h - 0.03), (0.11, 0.03, 0.11), "bronce_dorado")

    return b.finalize(collection, ground_z=True)


def build_cesto_palma_frutas(bpy_mod, collection):
    """Canasto tejido de palma con cordones, asas y montículo de frutas tropicales."""
    b = AssetBuilder(bpy_mod, "cesto_palma_frutas")
    rng = random.Random(517)

    # Cuerpo acampanado del canasto (con fondo sólido y pared)
    basket_prof = [
        (0.0, 0.0),
        (0.18, 0.0),
        (0.23, 0.10),
        (0.275, 0.24),
        (0.295, 0.36),
        (0.270, 0.37),
        (0.245, 0.26),
        (0.0, 0.24),
    ]
    b.add_lathe(basket_prof, segments=16, mat_key="cesto_mimbre", smooth=True, cap_bot=False, cap_top=False)

    # Cordones horizontales de tejido + borde trenzado grueso
    for hz, hr, mkey in (
        (0.09, 0.228, "paja_palma_sombra"),
        (0.18, 0.260, "madera_miel"),
        (0.27, 0.285, "paja_palma_sombra"),
        (0.365, 0.302, "madera_miel"),
    ):
        b.add_lathe(
            profile_rz=[
                (hr - 0.016, hz - 0.018),
                (hr + 0.016, hz),
                (hr - 0.016, hz + 0.018),
                (hr - 0.016, hz - 0.018),
            ],
            segments=16,
            mat_key=mkey,
            smooth=True,
            cap_bot=False,
            cap_top=False,
        )

    # Dos asas trenzadas en los costados ±X
    for sx in (-1.0, 1.0):
        pts = [
            (sx * 0.29, -0.09, 0.36),
            (sx * 0.32, -0.05, 0.45),
            (sx * 0.32, 0.05, 0.45),
            (sx * 0.29, 0.09, 0.36),
        ]
        b.add_tube_path(pts, 0.018, 6, "madera_cedro")

    # Montículo generoso de frutas tropicales (naranjas, mangos y limones)
    fruit_mats = ("fruta_naranja", "fruta_mango", "fruta_limon")
    # Capa inferior (7 frutas en anillo)
    for k in range(7):
        ang = k * (2.0 * math.pi / 7.0)
        fx, fy = 0.16 * math.cos(ang), 0.16 * math.sin(ang)
        mkey = fruit_mats[k % 3]
        r_base = 0.068 + rng.uniform(-0.008, 0.010)
        b.add_sphere_ellipsoid((fx, fy, 0.35), (r_base, r_base * 1.12, r_base * 0.96), mkey, u_seg=8, v_seg=5, rot=(0.0, 0.0, ang))
    # Capa superior (4 frutas coronando)
    for k in range(4):
        ang = 0.4 + k * (math.pi * 0.5)
        fx, fy = 0.075 * math.cos(ang), 0.075 * math.sin(ang)
        mkey = fruit_mats[(k + 1) % 3]
        b.add_sphere_ellipsoid((fx, fy, 0.42), (0.068, 0.074, 0.066), mkey, u_seg=8, v_seg=5)
    b.add_sphere_ellipsoid((0.0, 0.0, 0.465), (0.062, 0.068, 0.060), "fruta_naranja", u_seg=8, v_seg=5)

    return b.finalize(collection, ground_z=True)


def build_cerca_madera_caribena(bpy_mod, collection):
    """Tramo modular de 3.0 m de cerca caribeña de estacas labradas sobre cantos de apoyo."""
    b = AssetBuilder(bpy_mod, "cerca_madera_caribena")
    rng = random.Random(319)

    # 3 postes estructurales (extremos ±1.48 m y centro 0.0) con collar de piedra
    for px in (-1.48, 0.0, 1.48):
        b.add_cylinder((px, 0.0, 0.075), 0.125, 0.105, 0.15, 7, "piedra_canto", smooth=False)
        b.add_box((px, 0.0, 0.52), (0.12, 0.12, 1.04), "madera_oscura", bevel=0.018, bevel_axis="z")
        # Punta piramidal del poste
        b.add_lathe([(0.068, 1.02), (0.0, 1.08)], segments=4, mat_key="madera_oscura", center=(px, 0.0, 0.0), rot=(0.0, 0.0, math.pi * 0.25), smooth=False)

    # Dos largueros horizontales biselados
    for rz in (0.28, 0.78):
        b.add_box((0.0, 0.025, rz), (3.00, 0.065, 0.085), "madera_cedro", bevel=0.01, bevel_axis="x")

    # 12 estacas verticales labradas con variación orgánica de altura e inclinación
    wood_tones = ("madera_clara", "madera_miel", "madera_cedro")
    xs = [-1.26 + i * 0.229 for i in range(12)]
    for i, sx in enumerate(xs):
        if abs(sx) < 0.09:
            continue
        ph = 0.88 + rng.uniform(0.0, 0.09)
        tilt_x = rng.uniform(-0.022, 0.022)
        tilt_y = rng.uniform(-0.028, 0.028)
        mkey = wood_tones[(i + rng.randint(0, 1)) % 3]
        # Perfil frontal XZ con punta biselada
        pw = 0.115
        picket_prof = [
            (-pw * 0.5, 0.04),
            (pw * 0.5, 0.04),
            (pw * 0.5, ph - 0.09),
            (0.0, ph),
            (-pw * 0.5, ph - 0.09),
        ]
        b.add_prism(picket_prof, 0.042, mkey, plane="XZ", center=(sx, -0.028, 0.0), rot=(tilt_x, tilt_y, 0.0))

    return b.finalize(collection, ground_z=True)


def build_puesto_mercado_caribeno(bpy_mod, collection):
    """Puesto de mercado caribeño (El mercado, Mercado.png): toldo bicolor, mostrador y frutas."""
    b = AssetBuilder(bpy_mod, "puesto_mercado_caribeno")
    rng = random.Random(612)

    # 1. Estructura de 4 horcones, travesaños y tornapuntas (huella 1.92 × 4.30 m)
    for sx in (-0.94, 0.94):
        for sy in (-2.04, 2.04):
            h_post = 2.94 if sx > 0 else 2.62  # caída del toldo hacia -X
            b.add_box((sx, sy, h_post * 0.5), (0.11, 0.11, h_post), "madera_cedro", bevel=0.015, bevel_axis="z")
            # Tornapunta hacia el interior en Y
            b.add_box((sx, sy - math.copysign(0.28, sy), h_post - 0.36), (0.065, 0.58, 0.065), "madera_oscura", rot=(math.copysign(0.75, sy), 0.0, 0.0))
        # Solera longitudinal en Y
        z_beam = 2.92 if sx > 0 else 2.60
        b.add_box((sx, 0.0, z_beam), (0.095, 4.42, 0.095), "madera_cedro", bevel=0.012, bevel_axis="y")

    # Travesaños inclinados del techo
    slope_ang = math.atan2(0.32, 1.88)
    for sy in (-2.04, 0.0, 2.04):
        b.add_box((0.0, sy, 2.78), (3.60, 0.08, 0.08), "madera_oscura", rot=(0.0, -slope_ang, 0.0))

    # 2. Mostrador robusto de madera con repisa inferior y tres cajones de fruta
    b.add_box((0.0, 0.0, 0.84), (1.84, 4.34, 0.10), "madera_clara", bevel=0.014, bevel_axis="y")
    b.add_box((0.0, 0.0, 0.28), (1.68, 4.10, 0.055), "madera_cedro")
    # Faldón delantero/lateral del mostrador
    for sx in (-0.90, 0.90):
        b.add_box((sx, 0.0, 0.93), (0.055, 4.34, 0.095), "madera_cedro")
    for sy in (-2.15, -0.72, 0.72, 2.15):
        b.add_box((0.0, sy, 0.93), (1.84, 0.055, 0.095), "madera_cedro")

    # Montículos de frutas tropicales en las 3 secciones del mostrador
    fruit_mats = ("fruta_naranja", "fruta_mango", "fruta_limon")
    for sec_y in (-1.42, 0.0, 1.42):
        for k in range(10):
            fx = rng.uniform(-0.68, 0.68)
            fy = sec_y + rng.uniform(-0.54, 0.54)
            fz = 0.96 + 0.08 * max(0.0, 1.0 - abs(fx) / 0.85)
            r = rng.uniform(0.095, 0.128)
            b.add_sphere_ellipsoid((fx, fy, fz), (r, r * 1.06, r * 0.96), fruit_mats[(k + int(abs(sec_y))) % 3], u_seg=6, v_seg=4)

    # 3. Toldo bicolor en franjas (rojo caribe + marfil, tal como Mercado.png) con faldón festoneado
    num_stripes = 11
    awning_len = 4.62
    awning_w = 3.76
    stripe_y = awning_len / num_stripes
    for i in range(num_stripes):
        cy = -awning_len * 0.5 + (i + 0.5) * stripe_y
        mkey = "tela_roja_mercado" if i % 2 == 0 else "tela_marfil"
        # Franja principal del toldo inclinada
        b.add_box(
            (0.0, cy, 2.86),
            (awning_w, stripe_y - 0.008, 0.055),
            mkey,
            rot=(0.0, -slope_ang, 0.0),
        )
        # Faldón colgante en ambos bordes del toldo (X = ±awning_w/2)
        for sx in (-1.0, 1.0):
            ex = sx * (awning_w * 0.5) * math.cos(slope_ang)
            ez = 2.86 + sx * (awning_w * 0.5) * math.sin(slope_ang) - 0.12
            valance_prof = [
                (-stripe_y * 0.48, 0.12),
                (stripe_y * 0.48, 0.12),
                (stripe_y * 0.44, -0.04),
                (0.0, -0.12),
                (-stripe_y * 0.44, -0.04),
            ]
            b.add_prism(valance_prof, 0.035, mkey, plane="YZ", center=(ex, cy, ez))

    return b.finalize(collection, ground_z=True)


def build_horno_alfarero(bpy_mod, collection):
    """Horno abovedado de alfarero (Los alfareros, x∈[-48,-43,-38], z=-4)."""
    b = AssetBuilder(bpy_mod, "horno_alfarero")

    # 1. Basamento circular en piedra + tambor y bóveda de barro cocido + chimenea
    kiln_prof = [
        (0.0, 0.0),
        (1.48, 0.0),
        (1.48, 0.34),
        (1.42, 0.38),
        (1.40, 1.38),
        (1.30, 1.78),
        (1.06, 2.18),
        (0.70, 2.48),
        (0.42, 2.62),
        (0.38, 3.16),
        (0.44, 3.24),
        (0.43, 3.32),
        (0.30, 3.32),
        (0.28, 2.90),
        (0.0, 2.84),
    ]
    b.add_lathe(kiln_prof, segments=20, mat_key="barro_cocido", smooth=True, cap_bot=False, cap_top=False)
    # Zócalo de piedra alrededor de la base
    b.add_cylinder((0.0, 0.0, 0.17), 1.50, 1.49, 0.34, 20, "piedra_rio_oscura", smooth=False)
    # Interior oscuro en la boca de la chimenea
    b.add_cylinder((0.0, 0.0, 3.04), 0.27, 0.27, 0.06, 14, "sombra_interior")

    # 3 zunchos / aros de refuerzo en ladrillo claro y hierro forjado
    for hz, hr, mkey in ((0.64, 1.43, "ladrillo_claro"), (1.02, 1.425, "hierro_forjado"), (1.38, 1.42, "ladrillo_claro")):
        b.add_lathe(
            profile_rz=[(hr - 0.02, hz - 0.032), (hr + 0.028, hz - 0.022), (hr + 0.028, hz + 0.022), (hr - 0.02, hz + 0.032), (hr - 0.02, hz - 0.032)],
            segments=20,
            mat_key=mkey,
            smooth=False,
            cap_bot=False,
            cap_top=False,
        )

    # 2. Boca frontal abovedada del horno (-Y -> glTF +Z) con dovelas y hogar de piedra
    mouth_y = -1.42
    # Solera saliente del hogar
    b.add_box((0.0, mouth_y - 0.12, 0.16), (1.18, 0.62, 0.32), "piedra_canto", bevel=0.02, bevel_axis="z")
    # Jambas laterales
    for sx in (-0.42, 0.42):
        b.add_box((sx, mouth_y - 0.06, 0.56), (0.20, 0.48, 0.52), "ladrillo_cocido", bevel=0.015, bevel_axis="z")
    # Cámara oscura interior
    b.add_box((0.0, mouth_y + 0.02, 0.68), (0.68, 0.36, 0.72), "sombra_interior")
    # Arco de dovelas sobre la boca
    b.add_arch_voussoirs(
        center=(0.0, mouth_y - 0.06, 0.80),
        inner_r=0.33,
        outer_r=0.53,
        depth=0.46,
        start_deg=0.0,
        end_deg=180.0,
        count=9,
        mat_keys=("ladrillo_cocido", "ladrillo_claro"),
        plane="XZ",
        gap_deg=1.0,
    )

    return b.finalize(collection, ground_z=True)


def build_canoa_ribera(bpy_mod, collection):
    """Canoa tradicional de ribera (El embarcadero) con casco curvo, cuadernas, bancadas y remo."""
    b = AssetBuilder(bpy_mod, "canoa_ribera")
    length = 4.40

    # 1. Casco doble-proa lofted con espesor real en ambos costados (babor y estribor)
    num_y = 15
    num_v = 5  # desde la quilla (0) hasta la borda (4)
    for side in (-1.0, 1.0):
        grid: List[List[Tuple[float, float, float]]] = []
        for iv in range(num_v):
            v = iv / (num_v - 1)  # 0=quilla, 1=borda
            row: List[Tuple[float, float, float]] = []
            for iy in range(num_y):
                u = iy / (num_y - 1)  # 0=proa (-Y), 1=popa (+Y)
                y = (u - 0.5) * length
                # Manga ahusada suavemente hacia ambas puntas
                beam = 0.58 * (math.sin(math.pi * u) ** 0.62)
                # Arrufo (sheer): extremos ligeramente levantados
                rocker = 0.19 * ((2.0 * u - 1.0) ** 4)
                sheer = 0.44 + 0.16 * ((2.0 * u - 1.0) ** 2)
                # Perfil transversal abombado desde fondo plano-curvo hasta la borda
                x = side * beam * (math.sin(v * math.pi * 0.5) ** 0.72)
                z = rocker + (sheer - rocker) * (v ** 1.35)
                row.append((x, y, z))
            grid.append(row)
        b.add_thick_sheet(grid, 0.048, "madera_cedro", smooth=True)

        # Borda reforzada (regala) de proa a popa
        gunwale_pts = [grid[-1][iy] for iy in range(num_y)]
        b.add_tube_path(gunwale_pts, 0.028, 6, "madera_oscura")

    # Quilla inferior continua
    keel_pts = [
        (0.0, (iy / (num_y - 1) - 0.5) * length, 0.19 * ((2.0 * (iy / (num_y - 1)) - 1.0) ** 4))
        for iy in range(num_y)
    ]
    b.add_tube_path(keel_pts, 0.036, 6, "madera_oscura")

    # 2. Cuadernas interiores y 3 bancadas de remo
    for ty in (-1.20, 0.0, 1.20):
        u = (ty / length) + 0.5
        beam = 0.58 * (math.sin(math.pi * u) ** 0.62)
        b.add_box((0.0, ty, 0.34), (beam * 1.88, 0.24, 0.045), "madera_clara", bevel=0.008, bevel_axis="x")
        # Cuaderna en el fondo
        b.add_box((0.0, ty, 0.085), (beam * 1.22, 0.06, 0.05), "madera_oscura")

    # Castilletes triangulares de proa y popa
    for sy in (-1.0, 1.0):
        b.add_prism([(0.0, sy * 2.14), (-0.20, sy * 1.66), (0.20, sy * 1.66)], 0.045, "madera_miel", plane="XY", center=(0.0, 0.0, 0.50))

    # 3. Remo de madera apoyado en diagonal sobre las bancadas
    paddle_rot = (0.06, 0.0, 0.14)
    b.add_cylinder((0.12, 0.08, 0.42), 0.020, 0.020, 1.95, 7, "madera_miel", rot=(math.pi * 0.5 + 0.04, 0.0, 0.12))
    # Pala del remo
    blade_prof = [
        (0.0, 0.0),
        (0.085, 0.14),
        (0.095, 0.48),
        (0.055, 0.58),
        (-0.055, 0.58),
        (-0.095, 0.48),
        (-0.085, 0.14),
    ]
    b.add_prism(blade_prof, 0.022, "madera_clara", plane="XY", center=(0.01, -1.06, 0.40), rot=(0.04, 0.0, 0.12))
    # Empuñadura en T del remo
    b.add_cylinder((0.23, 1.04, 0.46), 0.018, 0.018, 0.15, 6, "madera_oscura", rot=(0.0, math.pi * 0.5, 0.12))

    return b.finalize(collection, ground_z=True)


PROP_BUILDERS: Dict[str, object] = {
    "tinaja_barro": build_tinaja_barro,
    "maceta_terracota_begonia": build_maceta_terracota_begonia,
    "banca_plaza_caribena": build_banca_plaza_caribena,
    "taburete_costeno": build_taburete_costeno,
    "farol_caribeno": build_farol_caribeno,
    "lavadero_batea": build_lavadero_batea,
    "tendedero_caribeno": build_tendedero_caribeno,
    "mesa_oficio_caribena": build_mesa_oficio_caribena,
    "caja_cedro_oficio": build_caja_cedro_oficio,
    "cesto_palma_frutas": build_cesto_palma_frutas,
    "cerca_madera_caribena": build_cerca_madera_caribena,
    "puesto_mercado_caribeno": build_puesto_mercado_caribeno,
    "horno_alfarero": build_horno_alfarero,
    "canoa_ribera": build_canoa_ribera,
}
