"""Constructor del pozo central de la plaza (`El pozo`) para `oficio-del-agua`.

Fiel a `Direccion.md` ("Bajo la copa, alguien ha puesto un balde junto al brocal. Hace tres días
que el pozo devuelve voces en lugar de agua") y a `game.js` líneas 206–214 (`block(0, 0, 2, 2)`,
despeje de cámara `clear(3.48)`).
"""

from __future__ import annotations

import math
import random
from typing import Dict

from mesh_utils import AssetBuilder


def build_pozo_plaza_macondo(bpy_mod, collection):
    """Pozo circular de mampostería escalonada, horcones, torno con manivela, balde y techo de teja."""
    b = AssetBuilder(bpy_mod, "pozo_plaza_macondo")
    rng = random.Random(709)

    # 1. Pedestal circular de cantos de río apoyado en Z=0 (radio 1.10 m)
    b.add_cylinder((0.0, 0.0, 0.055), 1.12, 1.08, 0.11, 18, "piedra_canto", smooth=False)

    # 2. Brocal circular de mampostería: cilindro interior + 4 hiladas trabadas de ladrillo/piedra
    brocal_base_z = 0.11
    brocal_h = 0.84
    # Muro interior sólido del brocal (evita huecos entre juntas)
    b.add_lathe(
        profile_rz=[
            (0.68, brocal_base_z),
            (0.84, brocal_base_z),
            (0.84, brocal_base_z + brocal_h),
            (0.68, brocal_base_z + brocal_h),
            (0.68, brocal_base_z + 0.34),
            (0.0, brocal_base_z + 0.34),
        ],
        segments=18,
        mat_key="piedra_rio_oscura",
        smooth=False,
        cap_bot=True,
        cap_top=False,
    )
    # Espejo oscuro de agua/profundidad en el fondo interior del pozo
    b.add_cylinder((0.0, 0.0, brocal_base_z + 0.38), 0.67, 0.67, 0.04, 18, "agua_pozo", smooth=True)

    # 4 hiladas trabadas de bloques de mampostería en el exterior
    courses = 4
    bricks_per_course = 14
    course_h = brocal_h / courses
    brick_mats = ("ladrillo_claro", "ladrillo_cocido", "piedra_canto", "ladrillo_claro")
    for ci in range(courses):
        cz = brocal_base_z + (ci + 0.5) * course_h
        phase = (ci % 2) * (math.pi / bricks_per_course)
        for bi in range(bricks_per_course):
            ang = phase + (2.0 * math.pi * bi / bricks_per_course)
            rad = 0.855 + rng.uniform(-0.012, 0.014)
            bx = rad * math.cos(ang)
            by = rad * math.sin(ang)
            mkey = brick_mats[(bi + ci * 2 + rng.randint(0, 1)) % len(brick_mats)]
            b.add_box(
                (bx, by, cz),
                (0.19, 0.36, course_h - 0.018),
                mkey,
                rot=(0.0, 0.0, ang),
            )

    # Remate moldurado (coping ring) sobre el brocal en barro cocido
    coping_z = brocal_base_z + brocal_h
    b.add_lathe(
        profile_rz=[
            (0.65, coping_z),
            (0.99, coping_z),
            (1.01, coping_z + 0.045),
            (0.97, coping_z + 0.10),
            (0.67, coping_z + 0.10),
            (0.65, coping_z + 0.05),
            (0.65, coping_z),
        ],
        segments=18,
        mat_key="barro_cocido",
        smooth=False,
        cap_bot=False,
        cap_top=False,
    )

    # 3. Horcones laterales de cedro con basas de piedra y tornapuntas
    post_x = 0.96
    post_top_z = 2.66
    for sx in (-1.0, 1.0):
        px = sx * post_x
        # Basa de piedra adosada al pedestal
        b.add_box((px, 0.0, 0.26), (0.28, 0.28, 0.30), "piedra_canto", bevel=0.025, bevel_axis="z")
        # Horcón biselado
        b.add_box((px, 0.0, 0.40 + (post_top_z - 0.40) * 0.5), (0.16, 0.16, post_top_z - 0.40), "madera_cedro", bevel=0.022, bevel_axis="z")
        # Abrazadera metálica / capitel
        b.add_box((px, 0.0, 2.04), (0.20, 0.20, 0.12), "hierro_forjado")
        b.add_box((px, 0.0, post_top_z + 0.04), (0.22, 0.24, 0.09), "madera_oscura", bevel=0.015, bevel_axis="z")
        # Tornapuntas hacia la viga tirante (hacia el centro en X)
        b.add_box(
            (px - sx * 0.22, 0.0, 2.40),
            (0.09, 0.09, 0.56),
            "madera_cedro",
            rot=(0.0, sx * 0.72, 0.0),
        )
        # Tornapuntas hacia los aleros (en ±Y)
        for sy in (-1.0, 1.0):
            b.add_box(
                (px, sy * 0.22, 2.46),
                (0.09, 0.09, 0.52),
                "madera_cedro",
                rot=(sy * 0.72, 0.0, 0.0),
            )

    # Viga tirante y soleras del techito
    b.add_box((0.0, 0.0, post_top_z + 0.09), (2.42, 0.14, 0.14), "madera_oscura", bevel=0.016, bevel_axis="x")
    for sy in (-1.0, 1.0):
        b.add_box((0.0, sy * 0.68, post_top_z - 0.08), (2.68, 0.11, 0.11), "madera_cedro", bevel=0.012, bevel_axis="x")

    # 4. Torno de madera, manivela de hierro forjado, cuerda enrollada y balde de duelas
    roller_z = 2.04
    b.add_cylinder((0.0, 0.0, roller_z), 0.088, 0.088, 1.78, 12, "madera_clara", rot=(0.0, math.pi * 0.5, 0.0))
    # Eje metálico sobresaliendo en ambos lados
    b.add_cylinder((0.0, 0.0, roller_z), 0.026, 0.026, 2.26, 8, "hierro_forjado", rot=(0.0, math.pi * 0.5, 0.0))
    # Manivela de hierro forjado en +X con empuñadura de madera
    crank_pts = [
        (1.06, 0.0, roller_z),
        (1.18, 0.0, roller_z),
        (1.18, -0.22, roller_z - 0.16),
        (1.36, -0.22, roller_z - 0.16),
    ]
    b.add_tube_path(crank_pts, 0.022, 7, "hierro_forjado")
    b.add_cylinder((1.30, -0.22, roller_z - 0.16), 0.036, 0.036, 0.15, 8, "madera_cedro", rot=(0.0, math.pi * 0.5, 0.0))

    # Vueltas de cuerda de fique enrolladas sobre el torno
    for k in range(-2, 3):
        b.add_cylinder((k * 0.048, 0.0, roller_z), 0.106, 0.106, 0.040, 12, "cuerda_fique", rot=(0.0, math.pi * 0.5, 0.0))
    # Cuerda vertical descendiendo hacia el balde suspendido
    b.add_cylinder((0.0, -0.04, 1.76), 0.019, 0.019, 0.56, 8, "cuerda_fique")

    # Balde de duelas de madera suspendido con dos aros de hierro y asa curva
    bucket_bot_z = 1.06
    bucket_h = 0.34
    b.add_lathe(
        profile_rz=[
            (0.0, bucket_bot_z),
            (0.145, bucket_bot_z),
            (0.185, bucket_bot_z + bucket_h),
            (0.162, bucket_bot_z + bucket_h),
            (0.128, bucket_bot_z + 0.04),
            (0.0, bucket_bot_z + 0.04),
        ],
        segments=14,
        mat_key="madera_miel",
        center=(0.0, -0.04, 0.0),
        smooth=False,
        cap_bot=False,
        cap_top=False,
    )
    # Aros metálicos sólidos cerrados (manifold) del balde
    for hz, hr in ((bucket_bot_z + 0.08, 0.160), (bucket_bot_z + 0.26, 0.180)):
        b.add_lathe(
            profile_rz=[
                (hr - 0.008, hz - 0.014),
                (hr + 0.007, hz - 0.014),
                (hr + 0.007, hz + 0.014),
                (hr - 0.008, hz + 0.014),
                (hr - 0.008, hz - 0.014),
            ],
            segments=14,
            mat_key="hierro_forjado",
            center=(0.0, -0.04, 0.0),
            smooth=True,
            cap_bot=False,
            cap_top=False,
        )
    # Asa metálica arqueada sobre el balde
    bail_pts = [
        (0.175 * math.cos(math.radians(a)), -0.04, bucket_bot_z + bucket_h - 0.02 + 0.17 * math.sin(math.radians(a)))
        for a in range(0, 181, 30)
    ]
    b.add_tube_path(bail_pts, 0.012, 6, "hierro_forjado")

    # 5. Techito caribeño a dos aguas con hiladas de teja criolla y caballete (altura total ~3.32 m)
    ridge_z = 3.22
    pitch = 0.54
    roof_w = 2.78
    slope_len = 1.26

    # Hastiales triangulares de madera bajo el techito
    gable_prof = [(-1.02, 0.0), (1.02, 0.0), (0.0, ridge_z - post_top_z - 0.02)]
    for sx in (-1.0, 1.0):
        b.add_prism(gable_prof, 0.08, "madera_cedro", plane="YZ", center=(sx * 0.96, 0.0, post_top_z + 0.05))

    # Pares de madera visibles
    for rx in (-1.22, -0.42, 0.42, 1.22):
        for side_y in (-1.0, 1.0):
            mid_y = side_y * math.cos(pitch) * (slope_len * 0.5)
            mid_z = ridge_z - math.sin(pitch) * (slope_len * 0.5) - 0.075
            b.add_box((rx, mid_y, mid_z), (0.075, slope_len, 0.09), "madera_oscura", rot=(-side_y * pitch, 0.0, 0.0))

    # Dos faldones con tejas criollas abovedadas
    for side_y in (-1.0, 1.0):
        b.add_barrel_tile_slope(
            ridge_center=(0.0, 0.0, ridge_z),
            width_x=roof_w,
            slope_len=slope_len,
            pitch_rad=pitch,
            side_sign=side_y,
            cols=9,
            courses=2,
            mat_keys=("teja_clara", "teja_media", "teja_oscura"),
            under_mat_key="madera_cedro",
            tile_h=0.058,
            seed=900 + (50 if side_y > 0 else 0),
        )

    # Caballete de tejas medias cañas
    for i in range(8):
        rx = -roof_w * 0.5 + (i + 0.5) * (roof_w / 8.0)
        b.add_cylinder(
            (rx, 0.0, ridge_z + 0.05),
            0.095,
            0.088,
            (roof_w / 8.0) * 1.04,
            7,
            ("teja_media", "teja_clara")[i % 2],
            rot=(0.0, math.pi * 0.5, 0.0),
        )

    return b.finalize(collection, ground_z=True)


WELL_BUILDERS: Dict[str, object] = {
    "pozo_plaza_macondo": build_pozo_plaza_macondo,
}
