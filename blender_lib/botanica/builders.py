"""Artistic procedural builders for oficio-del-agua botanical & river-stone assets.

Families:
  1. Palmas caribeñas (palma_caribena): curved ringed trunks, root flare, paired V-folded fronds, coconuts.
  2. Flamboyán y sombra (flamboyan): buttressed sculpted trunk, open umbrella limbs, layered scalloped
     blossom/foliage tiers, hanging woody pods.
  3. Plataneras (platanera): clustered macolla pseudostems, broad arching ribbed leaves with real
     geometric wind-slits, curving plantain bunch + burgundy bellota.
  4. Cantos rodados y formaciones (canto_rodado, formacion_rocas, piedras_sendero): water-worn
     fluvial limestone boulders with damp waterline base and ivory #FFEBC2 sunlit domes.
"""

from __future__ import annotations

import math
import random
from typing import Dict, List, Sequence, Tuple

from mathutils import Euler, Vector

from botanica_core import (
    MeshBuilder,
    compute_parallel_transport_frames,
    cubic_bezier,
    rotate_vector_axis_angle,
)


# ---------------------------------------------------------------------------
# 1. PALMAS CARIBEÑAS
# ---------------------------------------------------------------------------

def _add_coconut(
    mb: MeshBuilder,
    center: Vector,
    direction: Vector,
    radius: float,
    length: float,
    mat_name: str,
) -> None:
    """Add a sculpted 3-lobed ovoid Caribbean coconut (48 tris)."""
    d = direction.normalized()
    ref = Vector((0.0, 0.0, 1.0)) if abs(d.z) < 0.9 else Vector((1.0, 0.0, 0.0))
    u = d.cross(ref).normalized()
    v = d.cross(u).normalized()

    # 4 latitude rings along the nut length (base stem -> belly -> shoulder -> apex)
    profile = [
        (-0.48, 0.42),
        (-0.18, 0.96),
        (0.18, 1.00),
        (0.42, 0.62),
    ]
    segs = 6
    p_bot = mb.new_vert(center - d * (length * 0.56))
    p_top = mb.new_vert(center + d * (length * 0.56))

    rings: List[List] = []
    for t_z, r_fac in profile:
        ring: List = []
        for j in range(segs):
            ang = (2.0 * math.pi * j) / segs
            # Subtle 3-ridge triangular coconut husk contour
            lobe = 1.0 + 0.065 * math.cos(3.0 * ang)
            rad = radius * r_fac * lobe
            pos = center + d * (t_z * length) + (u * math.cos(ang) + v * math.sin(ang)) * rad
            ring.append(mb.new_vert(pos))
        rings.append(ring)

    for j in range(segs):
        jn = (j + 1) % segs
        mb.add_face((p_bot, rings[0][jn], rings[0][j]), mat_name, smooth=True, is_solid=True)
        mb.add_face((p_top, rings[-1][j], rings[-1][jn]), mat_name, smooth=True, is_solid=True)

    for r_i in range(len(rings) - 1):
        for j in range(segs):
            jn = (j + 1) % segs
            mb.add_face(
                (rings[r_i][j], rings[r_i][jn], rings[r_i + 1][jn], rings[r_i + 1][j]),
                mat_name,
                smooth=True,
                is_solid=True,
            )


def _add_palm_frond(
    mb: MeshBuilder,
    origin: Vector,
    azimuth: float,
    elevation_deg: float,
    length: float,
    arch_drop: float,
    roll_rad: float,
    blade_mat_inner: str,
    blade_mat_outer: str,
    rng: random.Random,
    pinnae_pairs: int = 9,
) -> None:
    """Build one palm frond: curved tapered central rachis + paired V-folded tapering pinnae.

    Directly realizes Direccion.md: 'Las hojas de las palmas se abren en pares sobre un nervio curvo'.
    """
    horiz = Vector((math.cos(azimuth), math.sin(azimuth), 0.0))
    side_base = Vector((-math.sin(azimuth), math.cos(azimuth), 0.0))
    up_world = Vector((0.0, 0.0, 1.0))

    elev = math.radians(elevation_deg)
    launch = (horiz * math.cos(elev) + up_world * math.sin(elev)).normalized()

    # Build curved central rachis spine (7 points -> 6 tube segments)
    n_rachis = 7
    spine: List[Vector] = []
    radii: List[float] = []
    for i in range(n_rachis):
        t = i / (n_rachis - 1)
        # Forward reach + initial upward lift + parabolic gravity droop
        reach = length * (t - 0.08 * t * t)
        rise = length * (math.sin(elev) * t * (1.0 - 0.55 * t) - arch_drop * (t ** 2.15))
        sway = math.sin(t * math.pi) * rng.uniform(-0.04, 0.04) * length
        pt = origin + horiz * (reach * math.cos(elev * 0.45)) + up_world * rise + side_base * sway
        spine.append(pt)
        radii.append(max(0.008, 0.036 * ((1.0 - t) ** 0.85) + 0.006))

    # Tapered 3-sided central rachis rib
    mb.add_curved_tube(
        spine,
        radii,
        radial_segments=3,
        default_mat="palma_fronda_rachis",
        smooth_fn=lambda _i: False,
        cap_bottom=True,
        cap_top=True,
    )

    # Helper to evaluate exact point & tangent along the polyline spine
    def eval_spine(u: float) -> Tuple[Vector, Vector]:
        scaled = u * (n_rachis - 1)
        idx = min(n_rachis - 2, max(0, int(scaled)))
        frac = scaled - idx
        p = spine[idx].lerp(spine[idx + 1], frac)
        tang = (spine[idx + 1] - spine[idx]).normalized()
        return p, tang

    # Paired V-folded tapering pinnae leaflets opening symmetrically along the curved rachis
    for i in range(pinnae_pairs):
        u = 0.14 + 0.82 * (i / max(1, pinnae_pairs - 1))
        p_base, tang = eval_spine(u)
        # Local orthonormal basis around the frond rachis with natural slight roll
        lat = up_world.cross(tang)
        if lat.length < 1e-5:
            lat = side_base.copy()
        else:
            lat = lat.normalized()
        up_loc = tang.cross(lat).normalized()
        if abs(roll_rad) > 1e-4:
            lat = rotate_vector_axis_angle(lat, tang, roll_rad)
            up_loc = rotate_vector_axis_angle(up_loc, tang, roll_rad)

        # Natural lanceolate envelope along frond length (widest around u=0.45)
        env = math.sin(math.pi * (0.10 + 0.86 * u)) ** 0.68
        pinna_len = length * 0.255 * env * rng.uniform(0.92, 1.08)
        pinna_w = max(0.032, length * 0.044 * env)

        mat_name = blade_mat_inner if u < 0.55 else blade_mat_outer

        for side in (-1.0, 1.0):
            # Sweep forward along rachis + flare outward + arch gracefully downward
            sweep_fwd = 0.36 + 0.28 * u
            droop_mid = 0.08 * pinna_len - 0.14 * pinna_len * u
            droop_tip = -0.34 * pinna_len - 0.26 * pinna_len * u + rng.uniform(-0.04, 0.03)
            out_dir = (lat * side + tang * sweep_fwd).normalized()

            # 5-vertex crisp V-folded lanceolate leaflet (pointed rachis base -> V-ridge mid -> drooping tip)
            v_base = mb.new_vert(p_base)
            p_mid = p_base + out_dir * (pinna_len * 0.46) + up_loc * droop_mid
            v_mid_a = mb.new_vert(p_mid - tang * (pinna_w * 0.50) - up_loc * (pinna_w * 0.28))
            v_mid_ridge = mb.new_vert(p_mid + up_loc * (pinna_w * 0.24))
            v_mid_b = mb.new_vert(p_mid + tang * (pinna_w * 0.50) - up_loc * (pinna_w * 0.28))
            p_tip = p_base + out_dir * pinna_len + up_loc * droop_tip
            v_tip = mb.new_vert(p_tip)

            # 4 crisp triangles per leaflet (two folded planes meeting along the raised central crease)
            mb.add_face(
                (v_base, v_mid_a, v_mid_ridge),
                mat_name=mat_name,
                smooth=False,
                is_solid=False,
                up_hint=up_loc,
                uvs=((0.0, 0.5), (0.46, 0.0), (0.46, 0.5)),
            )
            mb.add_face(
                (v_base, v_mid_ridge, v_mid_b),
                mat_name=mat_name,
                smooth=False,
                is_solid=False,
                up_hint=up_loc,
                uvs=((0.0, 0.5), (0.46, 0.5), (0.46, 1.0)),
            )
            mb.add_face(
                (v_mid_a, v_tip, v_mid_ridge),
                mat_name=mat_name,
                smooth=False,
                is_solid=False,
                up_hint=up_loc,
                uvs=((0.46, 0.0), (1.0, 0.5), (0.46, 0.5)),
            )
            mb.add_face(
                (v_mid_ridge, v_tip, v_mid_b),
                mat_name=mat_name,
                smooth=False,
                is_solid=False,
                up_hint=up_loc,
                uvs=((0.46, 0.5), (1.0, 0.5), (0.46, 1.0)),
            )


def build_palma_caribena(asset_spec: Dict) -> Tuple[MeshBuilder, bool]:
    """Build a stylized Caribbean coconut palm with curved ringed trunk, fronds, and coconuts."""
    params = asset_spec["params"]
    rng = random.Random(asset_spec["seed"])
    mb = MeshBuilder(asset_spec["asset_id"])

    h = float(params["trunk_height"])
    r_base = float(params["base_radius"])
    r_mid = float(params["mid_radius"])
    r_top = float(params["top_radius"])
    lean_x = float(params["lean_x"])
    lean_y = float(params["lean_y"])
    s_curve = float(params["s_curve"])
    ring_count = int(params["ring_count"])
    frond_count = int(params["frond_count"])
    frond_length = float(params["frond_length"])
    coconut_count = int(params["coconut_count"])
    ripe_ratio = float(params["ripe_ratio"])

    # Cubic Bezier trunk spine (root rises vertically, sweeps outward, turns gently upward at crown)
    p0 = Vector((0.0, 0.0, 0.0))
    p1 = Vector((-lean_x * s_curve, -lean_y * s_curve * 0.45, h * 0.34))
    p2 = Vector((lean_x * 0.92, lean_y * 1.05, h * 0.72))
    p3 = Vector((lean_x, lean_y, h))

    # Build spine sample list with sculpted annular leaf-scar rings
    spine_pts: List[Vector] = []
    spine_rads: List[float] = []
    ring_flags: List[bool] = []  # True for scar-ring bands

    def trunk_radius(t: float) -> float:
        # Root collar flare at base, slim mid-shaft waist, clean crown neck
        if t < 0.12:
            u = 1.0 - (t / 0.12)
            return r_base * (1.0 + 0.34 * (u ** 1.8))
        u = (t - 0.12) / 0.88
        w0 = (1.0 - u) ** 2
        w1 = 2.0 * u * (1.0 - u)
        w2 = u ** 2
        return r_base * w0 + r_mid * w1 + r_top * w2

    # Base collar points
    for t_b in (0.0, 0.04, 0.09):
        spine_pts.append(cubic_bezier(p0, p1, p2, p3, t_b))
        spine_rads.append(trunk_radius(t_b))
        ring_flags.append(False)

    # Repeating sculpted annular rings along t in [0.12 .. 0.95]
    for r_i in range(ring_count):
        t_center = 0.13 + (0.81 * r_i) / max(1, ring_count - 1)
        dt = 0.28 / max(6, ring_count)
        t_lo = max(0.10, t_center - dt)
        t_hi = min(0.97, t_center + dt * 0.55)
        r_lo = trunk_radius(t_lo) * 0.96
        r_hi = trunk_radius(t_hi) * 1.11  # Raised leaf-scar lip
        spine_pts.append(cubic_bezier(p0, p1, p2, p3, t_lo))
        spine_rads.append(r_lo)
        ring_flags.append(True)
        spine_pts.append(cubic_bezier(p0, p1, p2, p3, t_hi))
        spine_rads.append(r_hi)
        ring_flags.append(False)

    # Crown collar neck
    spine_pts.append(cubic_bezier(p0, p1, p2, p3, 0.99))
    spine_rads.append(r_top * 1.08)
    ring_flags.append(False)
    spine_pts.append(p3)
    spine_rads.append(r_top * 0.90)
    ring_flags.append(False)

    def trunk_mat(seg_idx: int, _theta: float) -> str:
        if seg_idx <= 2:
            return "palm_bark_base"
        if seg_idx >= len(spine_pts) - 3:
            return "palm_crown_fiber"
        return "palm_bark_ring" if ring_flags[seg_idx] else "palm_bark_trunk"

    def trunk_flute(ring_idx: int, theta: float) -> float:
        if ring_idx == 0:
            return 1.0 + 0.14 * math.cos(5.0 * theta + 0.4)
        if ring_idx == 1:
            return 1.0 + 0.06 * math.cos(5.0 * theta + 0.4)
        return 1.0 + 0.03 * math.sin(2.0 * theta + ring_idx * 0.35)

    def trunk_smooth(seg_idx: int) -> bool:
        return not ring_flags[seg_idx]

    mb.add_curved_tube(
        spine_pts,
        spine_rads,
        radial_segments=8,
        mat_fn=trunk_mat,
        smooth_fn=trunk_smooth,
        flute_fn=trunk_flute,
        cap_bottom=True,
        cap_top=True,
        v_scale=0.65,
    )

    # Fibrous crown heart cradling coconuts and frond bases
    crown_center = p3 + Vector((0.0, 0.0, 0.04))
    mb.add_sculpted_ellipsoid(
        center=crown_center,
        radii=(r_top * 1.38, r_top * 1.38, r_top * 1.55),
        subdiv=1,
        displace_fn=lambda u: 1.0 + 0.08 * math.sin(6.0 * math.atan2(u.y, u.x)),
        default_mat="palm_crown_fiber",
        smooth=False,
    )

    # Coconuts tucked tightly beneath the lower fronds
    coco_z = p3.z - r_top * 1.15
    for c_i in range(coconut_count):
        ang = c_i * (2.0 * math.pi / max(1, coconut_count)) + rng.uniform(-0.22, 0.22)
        radial_off = r_top * 1.48 + rng.uniform(-0.02, 0.04)
        z_jit = rng.uniform(-0.08, 0.05)
        c_pos = Vector((
            p3.x + math.cos(ang) * radial_off,
            p3.y + math.sin(ang) * radial_off,
            coco_z + z_jit,
        ))
        c_dir = Vector((math.cos(ang) * 0.55, math.sin(ang) * 0.55, -0.82)).normalized()
        c_mat = "palm_coconut_ripe" if (c_i / max(1, coconut_count)) < ripe_ratio else "palm_coconut_green"
        _add_coconut(
            mb,
            center=c_pos,
            direction=c_dir,
            radius=rng.uniform(0.105, 0.132),
            length=rng.uniform(0.24, 0.30),
            mat_name=c_mat,
        )

    # Crown of fronds in two natural spiral phyllotaxis tiers
    golden = 2.39996323
    lower_count = max(5, int(round(frond_count * 0.56)))
    upper_count = frond_count - lower_count
    base_phase = rng.uniform(0.0, 2.0 * math.pi)

    # Lower mature sweeping fronds
    for i in range(lower_count):
        az = base_phase + i * (2.0 * math.pi / lower_count) + rng.uniform(-0.14, 0.14)
        origin = p3 + Vector((math.cos(az) * r_top * 0.72, math.sin(az) * r_top * 0.72, -0.02))
        f_len = frond_length * rng.uniform(0.92, 1.08)
        elev = rng.uniform(12.0, 26.0)
        drop = rng.uniform(0.46, 0.62)
        roll = rng.uniform(-0.22, 0.22)
        _add_palm_frond(
            mb,
            origin=origin,
            azimuth=az,
            elevation_deg=elev,
            length=f_len,
            arch_drop=drop,
            roll_rad=roll,
            blade_mat_inner="palma_fronda_deep",
            blade_mat_outer="palma_fronda_mid",
            rng=rng,
            pinnae_pairs=9,
        )

    # Upper younger sun-catching arching fronds
    for i in range(upper_count):
        az = base_phase + 0.55 + i * golden + rng.uniform(-0.12, 0.12)
        origin = p3 + Vector((math.cos(az) * r_top * 0.42, math.sin(az) * r_top * 0.42, 0.11))
        f_len = frond_length * rng.uniform(0.76, 0.92)
        elev = rng.uniform(36.0, 56.0)
        drop = rng.uniform(0.32, 0.46)
        roll = rng.uniform(-0.16, 0.16)
        _add_palm_frond(
            mb,
            origin=origin,
            azimuth=az,
            elevation_deg=elev,
            length=f_len,
            arch_drop=drop,
            roll_rad=roll,
            blade_mat_inner="palma_fronda_mid",
            blade_mat_outer="palma_fronda_sun",
            rng=rng,
            pinnae_pairs=8,
        )

    return mb, False


# ---------------------------------------------------------------------------
# 2. FLAMBOYÁN Y ÁRBOLES DE SOMBRA EN SOMBRILLA
# ---------------------------------------------------------------------------

def _add_flamboyan_pod(
    mb: MeshBuilder,
    attach: Vector,
    yaw: float,
    length: float,
) -> None:
    """Add a hanging dark woody Delonix regia seed pod (characteristic flattened sword blade)."""
    d_x = math.cos(yaw)
    d_y = math.sin(yaw)
    pts = [
        attach,
        attach + Vector((d_x * 0.03, d_y * 0.03, -length * 0.35)),
        attach + Vector((d_x * 0.07, d_y * 0.07, -length * 0.72)),
        attach + Vector((d_x * 0.05, d_y * 0.05, -length)),
    ]
    rads = [0.012, 0.026, 0.028, 0.008]
    mb.add_curved_tube(
        pts,
        rads,
        radial_segments=4,
        default_mat="flamboyan_pod",
        smooth_fn=lambda _i: False,
        flute_fn=lambda _i, th: 1.45 if abs(math.cos(th)) > 0.5 else 0.55,
        cap_bottom=True,
        cap_top=True,
    )


def _add_hanging_vine(
    mb: MeshBuilder,
    attach: Vector,
    length: float,
    sway_az: float,
    rng: random.Random,
    leaf_mat: str = "flamboyan_hoja_liana",
) -> None:
    """Add a slender hanging tropical vine tendril with paired drooping leaf-blades."""
    dx = math.cos(sway_az)
    dy = math.sin(sway_az)
    sx = -dy
    sy = dx
    n_pts = 5
    pts: List[Vector] = []
    rads: List[float] = []
    for k in range(n_pts):
        t = k / (n_pts - 1)
        curve = math.sin(t * math.pi * 1.15) * (0.08 + 0.06 * length)
        wiggle = math.sin(t * math.pi * 2.1 + sway_az) * 0.035
        pts.append(attach + Vector((dx * curve + sx * wiggle, dy * curve + sy * wiggle, -length * t)))
        rads.append(max(0.005, 0.013 * (1.0 - 0.62 * t)))

    mb.add_curved_tube(
        pts,
        rads,
        radial_segments=3,
        default_mat=leaf_mat,
        smooth_fn=lambda _i: False,
        cap_bottom=False,
        cap_top=True,
    )

    # 4 pairs of graceful tapered leaves alternating along the hanging vine
    for k in range(1, n_pts):
        t = k / (n_pts - 1)
        node = pts[k]
        l_len = (0.14 + 0.06 * (1.0 - t)) * rng.uniform(0.85, 1.15)
        l_w = l_len * 0.36
        for side in (-1.0, 1.0):
            ang = sway_az + side * (1.15 + rng.uniform(-0.25, 0.25)) + k * 0.55
            out = Vector((math.cos(ang), math.sin(ang), -0.45)).normalized()
            lat = Vector((-math.sin(ang), math.cos(ang), 0.0))
            v0 = mb.new_vert(node)
            v1 = mb.new_vert(node + out * (l_len * 0.48) + lat * (l_w * 0.5))
            v2 = mb.new_vert(node + out * l_len + Vector((0.0, 0.0, -l_len * 0.22)))
            v3 = mb.new_vert(node + out * (l_len * 0.48) - lat * (l_w * 0.5))
            mb.add_face(
                (v0, v1, v2, v3),
                mat_name=leaf_mat,
                smooth=False,
                is_solid=False,
                up_hint=Vector((0.0, 0.0, 1.0)),
                uvs=((0.0, 0.5), (0.5, 0.0), (1.0, 0.5), (0.5, 1.0)),
            )


def build_flamboyan(asset_spec: Dict) -> Tuple[MeshBuilder, bool]:
    """Build a lush sculptural Caribbean Flamboyán / shade tree with buttress roots, gnarled boughs,
    overlapping pillowy multi-tier foliage & blossom clusters, and hanging tropical vine tendrils.
    """
    params = asset_spec["params"]
    rng = random.Random(asset_spec["seed"])
    mb = MeshBuilder(asset_spec["asset_id"])

    trunk_h = float(params["trunk_height"])
    r_base = float(params["base_radius"])
    r_top = float(params["top_radius"])
    canopy_r = float(params["canopy_radius"])
    canopy_base_z = float(params["canopy_base_z"])
    canopy_top_z = float(params["canopy_top_z"])
    main_branches = int(params["main_branches"])
    bloom_ratio = float(params["bloom_ratio"])
    pod_count = int(params["pod_count"])
    cluster_count = int(params.get("pad_count", 56))
    vine_count = int(params.get("vine_count", 16))

    # 1. Sculptural gnarled fluted trunk rising to fork height
    lean_x = rng.uniform(-0.20, 0.20)
    lean_y = rng.uniform(-0.22, 0.16)
    p0 = Vector((0.0, 0.0, 0.0))
    p1 = Vector((lean_x * 0.30, lean_y * 0.22, trunk_h * 0.34))
    p2 = Vector((lean_x * 0.88, lean_y * 0.82, trunk_h * 0.72))
    p3 = Vector((lean_x, lean_y, trunk_h))

    n_trunk = 10
    trunk_pts = [cubic_bezier(p0, p1, p2, p3, i / (n_trunk - 1)) for i in range(n_trunk)]
    trunk_rads = []
    for i in range(n_trunk):
        t = i / (n_trunk - 1)
        flare = 1.0 + 0.58 * ((1.0 - t) ** 2.4)
        waist = 1.0 - 0.07 * math.sin(t * math.pi)
        r = (r_base * (1.0 - t) + r_top * t) * (flare if t < 0.48 else 1.0 + 0.10 * t) * waist
        trunk_rads.append(r)

    buttress_phase = rng.uniform(0.0, 2.0 * math.pi)
    n_roots = max(5, main_branches)

    def trunk_flute(ring_i: int, theta: float) -> float:
        t = ring_i / (n_trunk - 1)
        root_strength = 0.38 * ((1.0 - t) ** 2.1)
        knurl = 0.06 * math.sin(3.0 * theta + ring_i * 0.65)
        return 1.0 + root_strength * math.cos(n_roots * theta + buttress_phase) + knurl

    mb.add_curved_tube(
        trunk_pts,
        trunk_rads,
        radial_segments=10,
        mat_fn=lambda i, _th: "flamboyan_bark_dark" if i < 6 else "flamboyan_bark_warm",
        smooth_fn=lambda _i: True,
        flute_fn=trunk_flute,
        cap_bottom=True,
        cap_top=True,
    )

    # 2. Explicit sculptural gnarled buttress roots sweeping into the plaza earth
    for r_i in range(n_roots):
        raz = buttress_phase + r_i * (2.0 * math.pi / n_roots) + rng.uniform(-0.18, 0.18)
        rh = Vector((math.cos(raz), math.sin(raz), 0.0))
        rlat = Vector((-math.sin(raz), math.cos(raz), 0.0))
        root_reach = r_base * rng.uniform(2.55, 3.25)
        root_top_z = trunk_h * rng.uniform(0.32, 0.46)
        bend = rng.uniform(-0.18, 0.18) * root_reach

        r_p0 = Vector((0.0, 0.0, root_top_z)) + rh * (r_base * 0.52)
        r_p1 = rh * (root_reach * 0.38) + rlat * (bend * 0.5) + Vector((0.0, 0.0, root_top_z * 0.55))
        r_p2 = rh * (root_reach * 0.74) + rlat * bend + Vector((0.0, 0.0, 0.14))
        r_p3 = rh * root_reach + rlat * (bend * 0.8) + Vector((0.0, 0.0, 0.03))
        r_pts = [cubic_bezier(r_p0, r_p1, r_p2, r_p3, k / 4.0) for k in range(5)]
        r_rads = [r_base * 0.42, r_base * 0.36, r_base * 0.25, r_base * 0.15, r_base * 0.06]
        mb.add_curved_tube(
            r_pts,
            r_rads,
            radial_segments=5,
            default_mat="flamboyan_bark_dark",
            smooth_fn=lambda _k: True,
            flute_fn=lambda _k, th: 1.25 if abs(math.sin(th)) > 0.55 else 0.78,
            cap_bottom=False,
            cap_top=True,
        )

    # 3. Wide-spreading sculptural dark-bark primary, secondary & tertiary umbrella boughs
    branch_tips: List[Vector] = []
    bough_mids: List[Vector] = []
    pod_anchors: List[Vector] = []
    vine_anchors: List[Vector] = []
    base_az = rng.uniform(0.0, 2.0 * math.pi)

    for b_i in range(main_branches):
        az = base_az + b_i * (2.0 * math.pi / main_branches) + rng.uniform(-0.20, 0.20)
        horiz = Vector((math.cos(az), math.sin(az), 0.0))
        lat = Vector((-math.sin(az), math.cos(az), 0.0))
        reach = canopy_r * rng.uniform(0.60, 0.78)
        end_z = canopy_base_z + rng.uniform(-0.10, 0.48)
        twist = rng.uniform(-0.32, 0.32)

        b_start = p3 + Vector((0.0, 0.0, -0.20)) + horiz * (r_top * 0.34)
        b_ctrl1 = b_start + horiz * (reach * 0.36) + lat * twist + Vector((0.0, 0.0, (end_z - b_start.z) * 0.54))
        b_ctrl2 = b_start + horiz * (reach * 0.74) - lat * (twist * 0.4) + Vector((0.0, 0.0, (end_z - b_start.z) * 0.92))
        b_end = p3 + horiz * reach + Vector((0.0, 0.0, end_z - p3.z))

        b_pts = [cubic_bezier(b_start, b_ctrl1, b_ctrl2, b_end, k / 5.0) for k in range(6)]
        b_r0 = r_top * rng.uniform(0.52, 0.64)
        b_rads = [b_r0 * (1.0 - 0.58 * (k / 5.0)) for k in range(6)]

        mb.add_curved_tube(
            b_pts,
            b_rads,
            radial_segments=6,
            mat_fn=lambda k, _th: "flamboyan_bark_dark" if k < 3 else "flamboyan_bark_warm",
            smooth_fn=lambda _k: True,
            cap_bottom=False,
            cap_top=True,
        )
        branch_tips.append(b_end)
        bough_mids.append(b_pts[3])
        pod_anchors.append(b_pts[3] + Vector((0.0, 0.0, -0.05)))
        vine_anchors.append(b_pts[4] + Vector((0.0, 0.0, -0.06)))

        # Two spreading secondary boughs + an upward crown-supporting fork
        for s_dir in (-1.0, 1.0):
            fork_idx = 3 if s_dir < 0 else 4
            s_origin = b_pts[fork_idx]
            sub_az = az + s_dir * rng.uniform(0.44, 0.76)
            sub_h = Vector((math.cos(sub_az), math.sin(sub_az), 0.0))
            sub_len = canopy_r * rng.uniform(0.30, 0.46)
            sub_rise = rng.uniform(0.45, 1.05)
            s_p1 = s_origin + sub_h * (sub_len * 0.48) + Vector((0.0, 0.0, sub_rise * 0.62))
            s_p2 = s_origin + sub_h * sub_len + Vector((0.0, 0.0, sub_rise))
            s_pts = [
                s_origin,
                s_origin.lerp(s_p1, 0.52) + Vector((0.0, 0.0, 0.10)),
                s_p1,
                s_p2,
            ]
            s_r0 = b_rads[fork_idx] * 0.78
            s_rads = [s_r0, s_r0 * 0.76, s_r0 * 0.52, max(0.030, s_r0 * 0.32)]
            mb.add_curved_tube(
                s_pts,
                s_rads,
                radial_segments=5,
                mat_fn=lambda k, _th: "flamboyan_bark_dark" if k == 0 else "flamboyan_bark_warm",
                smooth_fn=lambda _k: True,
                cap_bottom=False,
                cap_top=True,
            )
            branch_tips.append(s_p2)
            vine_anchors.append(s_p1 + Vector((0.0, 0.0, -0.04)))
            vine_anchors.append(s_p2 + Vector((0.0, 0.0, -0.06)))

        # Tertiary upward canopy support twig reaching into upper crown
        t_orig = b_pts[2]
        t_az = az + rng.uniform(-0.35, 0.35)
        t_h = Vector((math.cos(t_az), math.sin(t_az), 0.0))
        t_top = t_orig + t_h * (canopy_r * rng.uniform(0.18, 0.32)) + Vector((0.0, 0.0, rng.uniform(1.15, 1.85)))
        t_pts = [t_orig, t_orig.lerp(t_top, 0.55) + t_h * 0.14, t_top]
        t_r0 = b_rads[2] * 0.56
        mb.add_curved_tube(
            t_pts,
            [t_r0, t_r0 * 0.62, max(0.026, t_r0 * 0.28)],
            radial_segments=4,
            default_mat="flamboyan_bark_warm",
            smooth_fn=lambda _k: True,
            cap_bottom=False,
            cap_top=True,
        )
        branch_tips.append(t_top)

    # 4. Hanging dark woody Delonix regia seed pods
    for p_i in range(min(pod_count, len(pod_anchors))):
        _add_flamboyan_pod(
            mb,
            attach=pod_anchors[p_i],
            yaw=rng.uniform(0.0, 2.0 * math.pi),
            length=rng.uniform(0.38, 0.54),
        )

    # 5. Multi-tier lush overlapping pillowy foliage & blossom clusters (NO pancake pads!)
    canopy_mid_z = 0.5 * (canopy_base_z + canopy_top_z)

    def cluster_palette(is_blossom: bool, golden_tip: bool = False) -> Tuple[str, str, str]:
        if is_blossom:
            if golden_tip:
                return (
                    "flamboyan_flor_ambar",
                    "flamboyan_blossom_flame",
                    "flamboyan_blossom_crimson",
                )
            return (
                "flamboyan_blossom_flame",
                "flamboyan_blossom_vermilion",
                "flamboyan_blossom_crimson",
            )
        return (
            "flamboyan_follaje_sol",
            "flamboyan_follaje_medio",
            "flamboyan_follaje_oscuro",
        )

    def cluster_tint(is_blossom: bool, tier_bright: float) -> Tuple[float, float, float]:
        if is_blossom:
            return (
                rng.uniform(0.95, 1.08) * tier_bright,
                rng.uniform(0.90, 1.06) * tier_bright,
                rng.uniform(0.88, 1.02) * tier_bright,
            )
        # Organic lush emerald / sunlit olive / deep forest variation across green pillows
        return (
            rng.uniform(0.88, 1.12) * tier_bright,
            rng.uniform(0.92, 1.09) * tier_bright,
            rng.uniform(0.84, 1.05) * tier_bright,
        )

    # Allocate cluster budget cleanly across 4 organic tiers
    n_under = max(10, int(round(cluster_count * (0.22 if bloom_ratio > 0.5 else 0.28))))
    n_mid = max(16, int(round(cluster_count * 0.34)))
    n_outer = max(14, int(round(cluster_count * 0.24)))
    n_crown = max(10, cluster_count - n_under - n_mid - n_outer)

    # Tier A: Under-canopy lush emerald foliage pillows cradling the dark boughs
    for i in range(n_under):
        anchor = branch_tips[i % len(branch_tips)]
        c_pos = Vector((
            anchor.x + rng.uniform(-0.45, 0.45),
            anchor.y + rng.uniform(-0.45, 0.45),
            canopy_base_z + rng.uniform(0.05, 0.65),
        ))
        top_m, mid_m, under_m = cluster_palette(is_blossom=False)
        rx = canopy_r * rng.uniform(0.18, 0.26)
        ry = canopy_r * rng.uniform(0.17, 0.24)
        rz = rng.uniform(0.46, 0.68)
        mb.add_pillowy_cluster(
            center=c_pos,
            radii=(rx, ry, rz),
            rot_euler=(rng.uniform(-0.18, 0.18), rng.uniform(-0.18, 0.18), rng.uniform(0.0, 6.28)),
            lobe_seed=rng.uniform(0.0, 12.0),
            top_mat=top_m,
            mid_mat=mid_m,
            under_mat=under_m,
            subdiv=1,
            tint_variation=cluster_tint(False, 0.90),
        )

    # Tier B: Mid-umbrella billowing main mass (wide organic cloud silhouette)
    for i in range(n_mid):
        az = base_az + i * (2.0 * math.pi / n_mid) + rng.uniform(-0.18, 0.18)
        rad = canopy_r * rng.uniform(0.36, 0.72)
        z_pos = canopy_base_z + (canopy_top_z - canopy_base_z) * rng.uniform(0.28, 0.62)
        c_pos = Vector((p3.x + math.cos(az) * rad, p3.y + math.sin(az) * rad, z_pos))
        is_bloom = rng.random() < (bloom_ratio * 0.92)
        top_m, mid_m, under_m = cluster_palette(is_bloom, golden_tip=(is_bloom and bloom_ratio > 0.65 and i % 4 == 0))
        rx = canopy_r * rng.uniform(0.20, 0.29)
        ry = canopy_r * rng.uniform(0.18, 0.26)
        rz = rng.uniform(0.56, 0.84)
        mb.add_pillowy_cluster(
            center=c_pos,
            radii=(rx, ry, rz),
            rot_euler=(rng.uniform(-0.14, 0.14), rng.uniform(-0.14, 0.14), az + rng.uniform(-0.5, 0.5)),
            lobe_seed=rng.uniform(0.0, 12.0),
            top_mat=top_m,
            mid_mat=mid_m,
            under_mat=under_m,
            subdiv=1,
            tint_variation=cluster_tint(is_bloom, 0.99),
        )

    # Tier C: Outer feathered rim puffs (asymmetrical organic breaks along canopy perimeter)
    for i in range(n_outer):
        az = base_az + 0.24 + i * (2.0 * math.pi / n_outer) + rng.uniform(-0.15, 0.15)
        rad = canopy_r * rng.uniform(0.70, 0.96)
        z_pos = canopy_base_z + (canopy_top_z - canopy_base_z) * rng.uniform(0.22, 0.56)
        c_pos = Vector((p3.x + math.cos(az) * rad, p3.y + math.sin(az) * rad, z_pos))
        is_bloom = rng.random() < (bloom_ratio * 1.05) if bloom_ratio > 0.0 else False
        top_m, mid_m, under_m = cluster_palette(is_bloom)
        rx = canopy_r * rng.uniform(0.14, 0.21)
        ry = canopy_r * rng.uniform(0.13, 0.19)
        rz = rng.uniform(0.40, 0.62)
        mb.add_pillowy_cluster(
            center=c_pos,
            radii=(rx, ry, rz),
            rot_euler=(math.sin(az) * 0.16, -math.cos(az) * 0.16, az),
            lobe_seed=rng.uniform(0.0, 12.0),
            top_mat=top_m,
            mid_mat=mid_m,
            under_mat=under_m,
            subdiv=1,
            tint_variation=cluster_tint(is_bloom, 1.03),
        )
        if i % 2 == 0:
            vine_anchors.append(c_pos + Vector((0.0, 0.0, -rz * 0.55)))

    # Tier D: Sunlit upper crown billows & rich flowering crest bouquets
    for i in range(n_crown):
        if i == 0:
            rad = canopy_r * 0.06
            az = rng.uniform(0.0, 2.0 * math.pi)
            z_pos = canopy_top_z - rng.uniform(0.55, 0.72)
            rx_fac, ry_fac = 0.28, 0.26
            rz = rng.uniform(0.64, 0.82)
        else:
            az = base_az + (i - 1) * (2.0 * math.pi / max(1, n_crown - 1)) + rng.uniform(-0.22, 0.22)
            rad = canopy_r * rng.uniform(0.18, 0.52)
            z_pos = canopy_mid_z + (canopy_top_z - canopy_mid_z) * rng.uniform(0.32, 0.74)
            rx_fac = rng.uniform(0.18, 0.26)
            ry_fac = rng.uniform(0.16, 0.24)
            rz = rng.uniform(0.52, 0.76)
        c_pos = Vector((p3.x + math.cos(az) * rad, p3.y + math.sin(az) * rad, z_pos))
        is_bloom = rng.random() < min(1.0, bloom_ratio * 1.24) if bloom_ratio > 0.0 else False
        top_m, mid_m, under_m = cluster_palette(is_bloom, golden_tip=(is_bloom and bloom_ratio > 0.55 and i % 2 == 0))
        mb.add_pillowy_cluster(
            center=c_pos,
            radii=(canopy_r * rx_fac, canopy_r * ry_fac, rz),
            rot_euler=(rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12), az),
            lobe_seed=rng.uniform(0.0, 12.0),
            top_mat=top_m,
            mid_mat=mid_m,
            under_mat=under_m,
            subdiv=1,
            tint_variation=cluster_tint(is_bloom, 1.08),
        )

    # 6. Hanging tropical vine tendrils draping gracefully beneath boughs & outer skirt
    rng.shuffle(vine_anchors)
    for v_i in range(min(vine_count, len(vine_anchors))):
        anc = vine_anchors[v_i]
        v_len = rng.uniform(0.62, 1.55)
        # Keep vines comfortably above head clearance (~2.2m above plaza ground)
        max_len = max(0.38, anc.z - 2.25)
        _add_hanging_vine(
            mb,
            attach=anc,
            length=min(v_len, max_len),
            sway_az=rng.uniform(0.0, 2.0 * math.pi),
            rng=rng,
            leaf_mat="flamboyan_hoja_liana",
        )

    return mb, False


# ---------------------------------------------------------------------------
# 3. PLATANERAS (MUSÁCEAS DE SOLAR CARIBEÑO)
# ---------------------------------------------------------------------------

def _add_banana_leaf(
    mb: MeshBuilder,
    origin: Vector,
    azimuth: float,
    elevation_deg: float,
    length: float,
    width: float,
    arch_drop: float,
    blade_mat: str,
    rng: random.Random,
    slit_count: int = 3,
) -> None:
    """Build a broad arching banana leaf with central V-midrib and real geometric wind-slits."""
    horiz = Vector((math.cos(azimuth), math.sin(azimuth), 0.0))
    side_base = Vector((-math.sin(azimuth), math.cos(azimuth), 0.0))
    up_world = Vector((0.0, 0.0, 1.0))

    elev = math.radians(elevation_deg)
    n_steps = 8  # Petiole base + 7 blade stations (clean silhouette & wind-slits, light tri budget)
    spine: List[Vector] = []
    mid_rads: List[float] = []

    for i in range(n_steps):
        t = i / (n_steps - 1)
        reach = length * (t - 0.07 * t * t)
        rise = length * (math.sin(elev) * t * (1.0 - 0.58 * t) - arch_drop * (t ** 2.15))
        pt = origin + horiz * (reach * math.cos(elev * 0.42)) + up_world * rise
        spine.append(pt)
        mid_rads.append(max(0.006, 0.026 * ((1.0 - t) ** 0.9) + 0.005))

    # Sculpted curved petiole & central midrib (nervadura central)
    mb.add_curved_tube(
        spine,
        mid_rads,
        radial_segments=3,
        default_mat="banana_leaf_midrib",
        smooth_fn=lambda _i: False,
        cap_bottom=True,
        cap_top=True,
    )

    frames = compute_parallel_transport_frames(spine)

    # Choose longitudinal station indices where wind tears open natural slits in the lamina
    left_slits = set(rng.sample(range(2, n_steps - 2), k=min(slit_count, n_steps - 4)))
    right_slits = set(rng.sample(range(2, n_steps - 2), k=min(slit_count, n_steps - 4)))

    # Build left and right broad paddle wings starting after the bare petiole (i = 1)
    for side, slits in ((-1.0, left_slits), (1.0, right_slits)):
        prev_in = None
        prev_mid = None
        prev_out = None
        ribbon_droop = 0.0

        for i in range(1, n_steps):
            t_blade = (i - 1) / (n_steps - 2)  # 0 at blade base, 1 at leaf tip
            tang, _n, _b = frames[i]
            lat = up_world.cross(tang)
            if lat.length < 1e-5:
                lat = side_base.copy()
            else:
                lat = lat.normalized()
            up_loc = tang.cross(lat).normalized()

            # Broad paddle profile: rapidly widens after petiole, stays wide, tapers cleanly at tip
            if t_blade >= 0.99:
                half_w = 0.012
            else:
                half_w = width * 0.5 * (math.sin(math.pi * (0.06 + 0.92 * t_blade)) ** 0.58)

            # Transverse leaf camber: rises slightly from V-midrib channel then curves gently down
            p_rib = spine[i]
            p_in = p_rib + lat * (side * mid_rads[i] * 0.65) + up_loc * 0.008
            p_mid = (
                p_rib
                + lat * (side * half_w * 0.52)
                + up_loc * (0.025 * (1.0 - t_blade) - 0.03 * half_w + ribbon_droop * 0.45)
            )
            p_out = (
                p_rib
                + lat * (side * half_w)
                + up_loc * (-0.14 * half_w + ribbon_droop)
                + tang * (0.03 * half_w)
            )

            v_in = mb.new_vert(p_in)
            v_mid = mb.new_vert(p_mid)
            v_out = mb.new_vert(p_out)

            if prev_in is not None:
                # If this station opens a natural wind-slit, break outer & mid strip to leave a crisp tear!
                if i in slits:
                    # Connect only inner root bridge next to midrib, leaving outer 75% torn open!
                    v_notch = mb.new_vert(p_in.lerp(p_mid, 0.34) - tang * 0.025)
                    mb.add_face(
                        (prev_in, prev_mid, v_notch, v_in),
                        mat_name=blade_mat,
                        smooth=False,
                        is_solid=False,
                        up_hint=up_loc,
                        uvs=((0.0, t_blade - 0.1), (0.4, t_blade - 0.1), (0.2, t_blade), (0.0, t_blade)),
                    )
                    # Start fresh torn ribbon slightly offset downward/forward for crisp natural drape
                    ribbon_droop = rng.uniform(-0.045, 0.02)
                    p_mid_new = p_mid + up_loc * (ribbon_droop * 0.6) + tang * 0.022
                    p_out_new = p_out + up_loc * ribbon_droop + tang * 0.042
                    v_mid = mb.new_vert(p_mid_new)
                    v_out = mb.new_vert(p_out_new)
                    # Connect narrow inner sliver to keep ribbon attached to midrib
                    mb.add_face(
                        (v_in, v_notch, v_mid),
                        mat_name=blade_mat,
                        smooth=False,
                        is_solid=False,
                        up_hint=up_loc,
                        uvs=((0.0, t_blade), (0.2, t_blade), (0.5, t_blade)),
                    )
                else:
                    # Continuous broad folded lamina quads (inner half + outer half)
                    mb.add_face(
                        (prev_in, prev_mid, v_mid, v_in),
                        mat_name=blade_mat,
                        smooth=False,
                        is_solid=False,
                        up_hint=up_loc,
                        uvs=((0.0, t_blade - 0.1), (0.5, t_blade - 0.1), (0.5, t_blade), (0.0, t_blade)),
                    )
                    mb.add_face(
                        (prev_mid, prev_out, v_out, v_mid),
                        mat_name=blade_mat,
                        smooth=False,
                        is_solid=False,
                        up_hint=up_loc,
                        uvs=((0.5, t_blade - 0.1), (1.0, t_blade - 0.1), (1.0, t_blade), (0.5, t_blade)),
                    )

            prev_in, prev_mid, prev_out = v_in, v_mid, v_out


def _add_plantain_fruit(
    mb: MeshBuilder,
    attach: Vector,
    out_dir: Vector,
    length: float,
    radius: float,
    mat_name: str,
) -> None:
    """Build a single curved 5-sided Caribbean plantain (curving naturally upward from stalk)."""
    h_dir = Vector((out_dir.x, out_dir.y, 0.0))
    if h_dir.length < 1e-5:
        h_dir = Vector((1.0, 0.0, 0.0))
    else:
        h_dir = h_dir.normalized()
    up = Vector((0.0, 0.0, 1.0))

    # Plantains emerge slightly outward/downward then curve upward in a classic crescent
    p0 = attach
    p1 = attach + h_dir * (length * 0.42) + up * (-length * 0.08)
    p2 = attach + h_dir * (length * 0.80) + up * (length * 0.16)
    p3 = attach + h_dir * (length * 0.92) + up * (length * 0.48)
    pts = [p0, p1, p2, p3]
    rads = [radius * 0.45, radius, radius * 0.94, radius * 0.30]

    mb.add_curved_tube(
        pts,
        rads,
        radial_segments=4,
        default_mat=mat_name,
        smooth_fn=lambda _i: False,  # Crisp ridged facets characteristic of plátano macho
        cap_bottom=True,
        cap_top=True,
    )


def _add_plantain_bunch(
    mb: MeshBuilder,
    stem_top: Vector,
    azimuth: float,
    rng: random.Random,
) -> None:
    """Build an arching fruiting stalk, 3 tiered hands of plantains, and burgundy bellota flower."""
    horiz = Vector((math.cos(azimuth), math.sin(azimuth), 0.0))
    up = Vector((0.0, 0.0, 1.0))

    # Arching peduncle emerging from pseudostem throat and drooping straight down
    p0 = stem_top + Vector((0.0, 0.0, -0.06))
    p1 = stem_top + horiz * 0.24 + up * 0.26
    p2 = stem_top + horiz * 0.44 + up * 0.04
    p3 = stem_top + horiz * 0.48 + up * -0.78
    stalk_pts = [cubic_bezier(p0, p1, p2, p3, k / 6.0) for k in range(7)]
    stalk_rads = [0.042, 0.038, 0.034, 0.032, 0.028, 0.022, 0.016]

    mb.add_curved_tube(
        stalk_pts,
        stalk_rads,
        radial_segments=5,
        default_mat="banana_stem_sheath",
        smooth_fn=lambda _i: True,
        cap_bottom=True,
        cap_top=True,
    )

    # 3 tiered hands (manos) of curved plantains hanging along the vertical drop
    tiers = [
        (stalk_pts[3], 5, 0.24, 0.027, "banana_fruit_gold"),
        (stalk_pts[4], 5, 0.22, 0.025, "banana_fruit_green"),
        (stalk_pts[5], 4, 0.20, 0.023, "banana_fruit_green"),
    ]
    for tier_i, (t_center, count, f_len, f_rad, f_mat) in enumerate(tiers):
        for f_i in range(count):
            # Fan fingers around the outer 240 deg arc facing away from the pseudostem
            spread = -1.7 + (3.4 * f_i) / max(1, count - 1) + tier_i * 0.22
            ang = azimuth + spread + rng.uniform(-0.08, 0.08)
            f_dir = Vector((math.cos(ang), math.sin(ang), 0.0))
            attach = t_center + f_dir * 0.028 + Vector((0.0, 0.0, rng.uniform(-0.015, 0.015)))
            _add_plantain_fruit(
                mb,
                attach=attach,
                out_dir=f_dir,
                length=f_len * rng.uniform(0.92, 1.08),
                radius=f_rad,
                mat_name=f_mat,
            )

    # Drooping burgundy-crimson banana blossom bud (bellota / chira) at the tip
    bellota_center = stalk_pts[-1] + Vector((0.0, 0.0, -0.10))
    mb.add_sculpted_ellipsoid(
        center=bellota_center,
        radii=(0.068, 0.068, 0.135),
        subdiv=1,
        displace_fn=lambda u: 1.0 - 0.35 * max(0.0, -u.z) + 0.08 * math.cos(5.0 * math.atan2(u.y, u.x)),
        default_mat="banana_bellota",
        smooth=True,
    )


def build_platanera(asset_spec: Dict) -> Tuple[MeshBuilder, bool]:
    """Build a Caribbean backyard banana clump (macolla) with ribbed wind-slit leaves."""
    params = asset_spec["params"]
    rng = random.Random(asset_spec["seed"])
    mb = MeshBuilder(asset_spec["asset_id"])

    # Shared earthen/fibrous basal rhizome corm tying the macolla stems together
    mb.add_sculpted_ellipsoid(
        center=Vector((0.0, 0.08, 0.09)),
        radii=(0.38, 0.34, 0.14),
        subdiv=1,
        displace_fn=lambda u: 1.0 + 0.10 * math.sin(4.0 * math.atan2(u.y, u.x)),
        default_mat="banana_stem_base",
        smooth=False,
        flatten_bottom_ratio=0.55,
    )

    golden = 2.39996323
    for stem_i, scfg in enumerate(params["stems"]):
        ox, oy = float(scfg["offset"][0]), float(scfg["offset"][1])
        h = float(scfg["height"])
        r0 = float(scfg["radius"])
        lx, ly = float(scfg["lean"][0]), float(scfg["lean"][1])
        leaf_count = int(scfg["leaves"])
        leaf_len = float(scfg["leaf_len"])
        leaf_w = float(scfg["leaf_width"])
        has_bunch = bool(scfg.get("has_bunch", False))
        has_cogollo = bool(scfg.get("has_cogollo", False))

        p0 = Vector((ox, oy, 0.0))
        p1 = Vector((ox + lx * 0.28, oy + ly * 0.28, h * 0.36))
        p2 = Vector((ox + lx * 0.72, oy + ly * 0.72, h * 0.72))
        p3 = Vector((ox + lx, oy + ly, h))

        # Sculpted pseudostem with overlapping fibrous leaf-sheath steps
        n_seg = 7
        pts = [cubic_bezier(p0, p1, p2, p3, k / (n_seg - 1)) for k in range(n_seg)]
        rads = []
        for k in range(n_seg):
            t = k / (n_seg - 1)
            step = 1.0 + (0.06 if k % 2 == 1 else -0.02)
            base_flare = 1.24 if k == 0 else 1.0
            rads.append(r0 * (1.0 - 0.30 * t) * step * base_flare)

        mb.add_curved_tube(
            pts,
            rads,
            radial_segments=6,
            mat_fn=lambda k, _th: "banana_stem_base" if k < 3 else "banana_stem_sheath",
            smooth_fn=lambda _k: True,
            cap_bottom=True,
            cap_top=True,
        )

        # Optional furled central cigar leaf (cogollo) emerging upright from young stem
        if has_cogollo:
            cg_pts = [
                p3 + Vector((0.0, 0.0, -0.08)),
                p3 + Vector((lx * 0.08, ly * 0.08, 0.38)),
                p3 + Vector((lx * 0.18, ly * 0.18, 0.78)),
            ]
            mb.add_curved_tube(
                cg_pts,
                [r0 * 0.34, r0 * 0.24, 0.012],
                radial_segments=5,
                default_mat="banana_leaf_sun",
                smooth_fn=lambda _i: True,
                cap_bottom=False,
                cap_top=True,
            )

        # Spiral rosette of broad arching wind-slit leaves
        az0 = rng.uniform(0.0, 2.0 * math.pi)
        for l_i in range(leaf_count):
            frac = l_i / max(1, leaf_count - 1)  # 0 = older outer drooping, 1 = younger upright
            az = az0 + l_i * golden + rng.uniform(-0.18, 0.18)
            elev = 22.0 + 44.0 * frac + rng.uniform(-4.0, 4.0)
            drop = 0.56 - 0.26 * frac + rng.uniform(-0.04, 0.04)
            llen = leaf_len * (0.94 + 0.14 * (1.0 - abs(2.0 * frac - 1.0))) * rng.uniform(0.92, 1.08)
            lw = leaf_w * (0.90 + 0.16 * (1.0 - frac))
            l_origin = p3 + Vector((
                math.cos(az) * r0 * 0.36,
                math.sin(az) * r0 * 0.36,
                -0.14 * (1.0 - frac),
            ))
            if frac < 0.34:
                bmat = "banana_leaf_deep"
                slits = 3
            elif frac < 0.72:
                bmat = "banana_leaf_mid"
                slits = 2
            else:
                bmat = "banana_leaf_sun"
                slits = 1
            _add_banana_leaf(
                mb,
                origin=l_origin,
                azimuth=az,
                elevation_deg=elev,
                length=llen,
                width=lw,
                arch_drop=drop,
                blade_mat=bmat,
                rng=rng,
                slit_count=slits,
            )

        if has_bunch:
            # Orient fruiting stalk toward Blender -Y (+Z glTF front) so the racimo reads clearly
            _add_plantain_bunch(mb, stem_top=p3, azimuth=-math.pi * 0.5 + 0.28, rng=rng)

    return mb, False


# ---------------------------------------------------------------------------
# 4. CANTOS RODADOS Y FORMACIONES DE PIEDRA DE RÍO / ORILLA
# ---------------------------------------------------------------------------

def _make_fluvial_displacer(
    rng: random.Random,
    facet_strength: float,
) -> callable:
    """Create a deterministic fluvial water-worn boulder displacement function.

    Combines subtle asymmetric egg taper, 3 water-beveled cleavage planes, and smooth
    low-frequency undulations so rocks look carved by river current rather than raw spheres.
    """
    p1 = rng.uniform(0.0, 6.28)
    p2 = rng.uniform(0.0, 6.28)
    p3 = rng.uniform(0.0, 6.28)
    asym = rng.uniform(-0.14, 0.14)

    # 3 random cleavage/erosion plane normals that subtly flatten sides of the boulder
    planes = []
    for _ in range(3):
        v = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.4, 0.9))).normalized()
        cut = rng.uniform(0.68, 0.84)
        planes.append((v, cut))

    def displace(u: Vector) -> float:
        # Organic river-egg longitudinal taper
        egg = 1.0 + asym * u.x * (1.0 - 0.4 * abs(u.z))
        # Smooth harmonic undulations
        wave = (
            0.075 * math.sin(2.4 * u.x + 1.8 * u.y + p1)
            + 0.055 * math.cos(3.1 * u.y - 2.2 * u.z + p2)
            + 0.035 * math.sin(4.2 * u.z + 2.5 * u.x + p3)
        )
        # Soft fluvial plane beveling (water-smoothed facets)
        facet = 0.0
        for n_plane, cut in planes:
            proj = u.dot(n_plane)
            if proj > cut:
                facet -= facet_strength * ((proj - cut) / (1.0 - cut)) ** 1.35
        return max(0.58, egg + wave + facet)

    return displace


def _add_river_boulder(
    mb: MeshBuilder,
    center: Vector,
    radii: Tuple[float, float, float],
    rot_euler: Tuple[float, float, float],
    subdiv: int,
    primary_mat: str,
    secondary_mat: str,
    wet_height_ratio: float,
    facet_strength: float,
    flatten_bottom_ratio: float,
    rng: random.Random,
) -> None:
    """Add one sculpted fluvial boulder with damp waterline base & sunlit ivory crown."""
    displace = _make_fluvial_displacer(rng, facet_strength=facet_strength)
    z_min_est = center.z - radii[2] * flatten_bottom_ratio
    z_max_est = center.z + radii[2] * 1.05
    z_span = max(0.05, z_max_est - z_min_est)
    wet_z = z_min_est + z_span * wet_height_ratio

    def rock_mat(face_center: Vector, face_normal: Vector) -> str:
        if face_center.z < wet_z and wet_height_ratio > 0.0:
            return "canto_wet_base"
        # Afternoon oblique sun warms upper & sun-facing facets; shaded sides take secondary limestone
        sun_dot = face_normal.dot(Vector((-0.45, -0.35, 0.82)).normalized())
        if sun_dot > 0.25 or face_normal.z > 0.52:
            return primary_mat
        return secondary_mat

    mb.add_sculpted_ellipsoid(
        center=center,
        radii=radii,
        rot_euler=rot_euler,
        subdiv=subdiv,
        displace_fn=displace,
        mat_fn=rock_mat,
        smooth=True,
        flatten_bottom_ratio=flatten_bottom_ratio,
    )


def build_canto_rodado(asset_spec: Dict) -> Tuple[MeshBuilder, bool]:
    """Build a solitary sculpted pale river boulder (canto rodado)."""
    params = asset_spec["params"]
    rng = random.Random(asset_spec["seed"])
    mb = MeshBuilder(asset_spec["asset_id"])

    rx = float(params["rx"])
    ry = float(params["ry"])
    rz = float(params["rz"])
    subdiv = int(params.get("subdiv", 2))
    wet_ratio = float(params.get("wet_height_ratio", 0.28))
    primary_mat = str(params.get("primary_mat", "canto_ivory_sun"))
    secondary_mat = str(params.get("secondary_mat", "canto_limestone_warm"))
    facet_strength = float(params.get("facet_strength", 0.14))

    _add_river_boulder(
        mb,
        center=Vector((0.0, 0.0, rz * 0.68)),
        radii=(rx, ry, rz),
        rot_euler=(rng.uniform(-0.06, 0.06), rng.uniform(-0.06, 0.06), rng.uniform(-0.3, 0.3)),
        subdiv=subdiv,
        primary_mat=primary_mat,
        secondary_mat=secondary_mat,
        wet_height_ratio=wet_ratio,
        facet_strength=facet_strength,
        flatten_bottom_ratio=0.66,
        rng=rng,
    )
    return mb, True


def build_formacion_rocas(asset_spec: Dict) -> Tuple[MeshBuilder, bool]:
    """Build an interlocked riverbank boulder formation with damp crevices and subtle moss."""
    params = asset_spec["params"]
    rng = random.Random(asset_spec["seed"])
    mb = MeshBuilder(asset_spec["asset_id"])

    for idx, rcfg in enumerate(params["rocks"]):
        px, py, pz = [float(v) for v in rcfg["pos"]]
        rx, ry, rz = [float(v) for v in rcfg["r"]]
        rot = tuple(float(v) for v in rcfg["rot"])
        # Hero boulder gets subdiv=2 for clean large curves; companion stones use subdiv=1
        subdiv = 2 if idx == 0 else 1
        _add_river_boulder(
            mb,
            center=Vector((px, py, pz + rz * 0.64)),
            radii=(rx, ry, rz),
            rot_euler=rot,
            subdiv=subdiv,
            primary_mat=str(rcfg["mat"]),
            secondary_mat=str(rcfg["alt"]),
            wet_height_ratio=0.30,
            facet_strength=0.16,
            flatten_bottom_ratio=0.64,
            rng=rng,
        )

    # Subtle river-moss cushions nestled into the damp crevices between boulders
    if params.get("moss_tufts", False):
        crevices = [
            (Vector((0.02, -0.02, 0.17)), (0.20, 0.16, 0.09)),
            (Vector((-0.34, -0.26, 0.13)), (0.17, 0.14, 0.07)),
            (Vector((0.36, 0.24, 0.14)), (0.16, 0.13, 0.07)),
        ]
        for c_pos, c_rad in crevices:
            mb.add_sculpted_ellipsoid(
                center=c_pos,
                radii=c_rad,
                subdiv=1,
                displace_fn=lambda u: 1.0 + 0.14 * math.sin(5.0 * u.x + 4.0 * u.y),
                default_mat="canto_moss_crevice",
                smooth=False,
                flatten_bottom_ratio=0.50,
            )

    return mb, True


def build_piedras_sendero(asset_spec: Dict) -> Tuple[MeshBuilder, bool]:
    """Build a low water-worn cluster of stepping & shallow-creek stones resting on Z=0."""
    params = asset_spec["params"]
    rng = random.Random(asset_spec["seed"])
    mb = MeshBuilder(asset_spec["asset_id"])

    for scfg in params["stones"]:
        px, py, pz = [float(v) for v in scfg["pos"]]
        rx, ry, rz = [float(v) for v in scfg["r"]]
        rot = tuple(float(v) for v in scfg["rot"])
        primary = str(scfg["mat"])
        secondary = "canto_river_cool" if primary != "canto_river_cool" else "canto_limestone_warm"

        # Flattened river stepping stone: broad smooth top, softly beveled rim, stable flat base
        _add_river_boulder(
            mb,
            center=Vector((px, py, pz + rz * 0.58)),
            radii=(rx, ry, rz),
            rot_euler=rot,
            subdiv=1,
            primary_mat=primary,
            secondary_mat=secondary,
            wet_height_ratio=0.22,
            facet_strength=0.18,
            flatten_bottom_ratio=0.56,
            rng=rng,
        )

    return mb, True


# Builder dispatch registry
BUILDERS = {
    "palma_caribena": build_palma_caribena,
    "flamboyan": build_flamboyan,
    "platanera": build_platanera,
    "canto_rodado": build_canto_rodado,
    "formacion_rocas": build_formacion_rocas,
    "piedras_sendero": build_piedras_sendero,
}
