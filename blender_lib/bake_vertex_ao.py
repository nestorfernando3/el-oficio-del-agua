"""BVH-raytraced Vertex Ambient Occlusion + Warm/Cool Sky Bounce + Cavity Baker.

Runs headlessly inside Blender 3.6 LTS / 4.2 LTS (pure bpy + mathutils.bvhtree,
zero Cycles GPU/OpenGL dependency, zero external packages).

For each mesh object:
  1. Ensures identity object transforms (baking any residual matrix into mesh
     vertices so exported glTF nodes carry ZERO translation/rotation/scale).
  2. Builds a triangle BVHTree in local mesh space and casts stratified
     cosine-weighted hemisphere rays (default 56 rays/vertex) per vertex.
  3. Computes raytraced AO + oblique Caribbean afternoon sun visibility +
     upward sky visibility + smooth ground-contact darkening near Z = 0.
  4. Combines material Principled BSDF linear Base Color (plus optional
     pre-authored `foliage_tint` attribute) with warm-sky / cool-teal-crevice
     bounce and writes scene-linear RGBA into `COLOR_0` (`FLOAT_COLOR` on
     `CORNER` domain, preserving razor-sharp material seams).
"""

from __future__ import annotations

import math
import re
import time
from typing import Dict, List, Optional, Sequence, Tuple

from mathutils import Vector

try:
    from mathutils.bvhtree import BVHTree
except ImportError:  # pragma: no cover - local mock verification fallback
    BVHTree = None


_GOLDEN_ANGLE = 2.399963229728653
_SUN_DIR = Vector((-0.42, -0.36, 0.83)).normalized()

_RE_FOLIAGE = re.compile(
    r"follaje|foliage|hoja|palma|fronda|flor|blossom|leaf|liana|begonia|canopy",
    re.IGNORECASE,
)
_RE_METALLIC = re.compile(
    r"oro|dorado|bronce|metal|laton|brass|plata|hierro",
    re.IGNORECASE,
)
_RE_EMISSIVE = re.compile(
    r"vidrio_farol|ojo_joya|farol_ambar|glow|brillo",
    re.IGNORECASE,
)

# Assets that float, fly, swim, or mount on walls (skip Z=0 ground-contact darkening)
NON_GROUNDED_ASSETS = frozenset({
    "pez_dorado_filigrana",
    "astrolabio_mural",
    "garza_blanca_vuelo",
})


def _clamp01(x: float) -> float:
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 <= edge0:
        return 1.0 if x >= edge1 else 0.0
    t = _clamp01((x - edge0) / (edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


def _hemisphere_samples(num_rays: int) -> List[Tuple[float, float, float]]:
    """Deterministic stratified cosine-weighted unit hemisphere directions."""
    n = max(16, int(num_rays))
    samples: List[Tuple[float, float, float]] = []
    for k in range(n):
        # Stratified u1 in [0.025 .. 0.995] so grazing rays avoid coplanar self-hits
        u1 = 0.025 + 0.970 * ((k + 0.5) / n)
        cos_theta = math.sqrt(u1)
        sin_theta = math.sqrt(max(0.0, 1.0 - u1))
        phi = k * _GOLDEN_ANGLE
        samples.append((sin_theta * math.cos(phi), sin_theta * math.sin(phi), cos_theta))
    return samples


def _extract_material_info(mat) -> Tuple[Tuple[float, float, float], str]:
    """Return (linear_rgb, kind) for a Blender material ('emissive'|'foliage'|'metallic'|'solid')."""
    if mat is None:
        return (0.8, 0.8, 0.8), "solid"

    name = str(getattr(mat, "name", ""))
    rgb = (0.8, 0.8, 0.8)
    metallic = 0.0
    emission_strength = 0.0

    nt = getattr(mat, "node_tree", None)
    if getattr(mat, "use_nodes", False) and nt is not None:
        for node in getattr(nt, "nodes", ()):
            if getattr(node, "type", None) == "BSDF_PRINCIPLED":
                inputs = getattr(node, "inputs", {})
                if "Base Color" in inputs:
                    dv = inputs["Base Color"].default_value
                    rgb = (float(dv[0]), float(dv[1]), float(dv[2]))
                if "Metallic" in inputs:
                    metallic = float(inputs["Metallic"].default_value)
                if "Emission Strength" in inputs:
                    emission_strength = float(inputs["Emission Strength"].default_value)
                break
    elif hasattr(mat, "diffuse_color"):
        dc = mat.diffuse_color
        rgb = (float(dc[0]), float(dc[1]), float(dc[2]))

    if emission_strength > 0.05 or _RE_EMISSIVE.search(name):
        kind = "emissive"
    elif (hasattr(mat, "use_backface_culling") and not mat.use_backface_culling) or _RE_FOLIAGE.search(name):
        kind = "foliage"
    elif metallic >= 0.45 or _RE_METALLIC.search(name):
        kind = "metallic"
    else:
        kind = "solid"

    return rgb, kind


def ensure_identity_transform(obj) -> bool:
    """Bake any non-identity object transform into mesh data and reset to identity.

    Returns True if a non-identity transform was baked, False if already identity.
    """
    loc = tuple(float(c) for c in obj.location)
    rot = tuple(float(c) for c in obj.rotation_euler)
    scl = tuple(float(c) for c in obj.scale)
    is_identity = (
        all(abs(c) < 1e-6 for c in loc)
        and all(abs(c) < 1e-6 for c in rot)
        and all(abs(c - 1.0) < 1e-6 for c in scl)
    )
    if is_identity:
        return False

    if hasattr(obj, "matrix_basis") and hasattr(obj.data, "transform"):
        obj.data.transform(obj.matrix_basis.copy())
        obj.location = (0.0, 0.0, 0.0)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)
        if hasattr(obj.data, "update"):
            obj.data.update()
        return True
    return False


def configure_gltf_vertex_color_kwargs(bpy_mod, raw_kwargs: Dict[str, object]) -> Dict[str, object]:
    """Inject Blender 3.6/4.x vertex-color export kwargs filtered by RNA properties."""
    merged = dict(raw_kwargs)
    merged["export_vertex_color"] = "ACTIVE"
    merged["export_colors"] = True
    merged["export_draco_mesh_compression_enable"] = False
    rna_props = set(bpy_mod.ops.export_scene.gltf.get_rna_type().properties.keys())
    return {k: v for k, v in merged.items() if k in rna_props}


def bake_vertex_ao(
    obj,
    num_rays: int = 56,
    grounded: Optional[bool] = None,
    ao_dist: Optional[float] = None,
    attr_name: str = "COLOR_0",
) -> Dict[str, object]:
    """Raytrace Vertex AO + Warm/Cool Sky Bounce + Cavity into `COLOR_0` (FLOAT_COLOR CORNER).

    Safe in headless Blender 3.6 LTS and 4.2 LTS. Returns summary telemetry dict.
    """
    start_time = time.monotonic()
    mesh = obj.data
    asset_name = str(getattr(obj, "name", "mesh"))

    ensure_identity_transform(obj)

    # Check if running in real Blender mesh environment
    if BVHTree is None or not hasattr(mesh, "color_attributes") or not hasattr(mesh, "polygons"):
        return {
            "asset": asset_name,
            "baked": False,
            "reason": "mock_or_no_bvhtree",
            "vertices": len(getattr(mesh, "vertices", ())),
            "rays": 0,
            "mean_ao": 1.0,
            "min_ao": 1.0,
            "max_ao": 1.0,
            "elapsed_sec": 0.0,
        }

    mesh.update()
    mesh.calc_loop_triangles()

    n_verts = len(mesh.vertices)
    n_loops = len(mesh.loops)
    n_tris = len(mesh.loop_triangles)
    if n_verts == 0 or n_tris == 0:
        return {
            "asset": asset_name,
            "baked": False,
            "reason": "empty_mesh",
            "vertices": n_verts,
            "rays": 0,
            "mean_ao": 1.0,
            "min_ao": 1.0,
            "max_ao": 1.0,
            "elapsed_sec": 0.0,
        }

    if grounded is None:
        grounded = asset_name not in NON_GROUNDED_ASSETS

    # Extract vertex coordinates, normals, and bounding box
    verts_co: List[Vector] = [v.co.copy() for v in mesh.vertices]
    verts_no: List[Vector] = []
    min_x = min_y = min_z = 1e9
    max_x = max_y = max_z = -1e9
    for v in mesh.vertices:
        c = v.co
        if c.x < min_x:
            min_x = c.x
        if c.y < min_y:
            min_y = c.y
        if c.z < min_z:
            min_z = c.z
        if c.x > max_x:
            max_x = c.x
        if c.y > max_y:
            max_y = c.y
        if c.z > max_z:
            max_z = c.z
        n = v.normal.copy()
        if n.length < 1e-6:
            n = Vector((0.0, 0.0, 1.0))
        else:
            n.normalize()
        verts_no.append(n)

    dx = max_x - min_x
    dy = max_y - min_y
    dz = max_z - min_z
    diag = max(0.25, math.sqrt(dx * dx + dy * dy + dz * dz))

    # Material metadata per slot
    mat_rgb: List[Tuple[float, float, float]] = []
    mat_kind: List[str] = []
    for mat in mesh.materials:
        rgb, kind = _extract_material_info(mat)
        mat_rgb.append(rgb)
        mat_kind.append(kind)
    if not mat_rgb:
        mat_rgb.append((0.8, 0.8, 0.8))
        mat_kind.append("solid")

    # Classify each vertex by its dominant material class (used for ray bias / AO floor)
    vert_kind: List[str] = ["solid"] * n_verts
    for poly in mesh.polygons:
        mi = poly.material_index if 0 <= poly.material_index < len(mat_kind) else 0
        kind = mat_kind[mi]
        if kind != "solid":
            for vi in poly.vertices:
                if vert_kind[vi] == "solid" or kind == "emissive":
                    vert_kind[vi] = kind

    # Optional pre-authored per-vertex/per-corner foliage_tint attribute
    pre_tint_domain: Optional[str] = None
    pre_tint_data: Optional[List[float]] = None
    if "foliage_tint" in mesh.color_attributes:
        ft = mesh.color_attributes["foliage_tint"]
        pre_tint_domain = ft.domain
        buf = [1.0] * (len(ft.data) * 4)
        ft.data.foreach_get("color", buf)
        pre_tint_data = buf

    # Build BVH from triangulated mesh
    tri_polys = [
        (t.vertices[0], t.vertices[1], t.vertices[2])
        for t in mesh.loop_triangles
    ]
    bvh = BVHTree.FromPolygons(verts_co, tri_polys, epsilon=1e-5)

    # Adaptive ray distance & origin bias scaled cleanly to asset size
    max_dist = float(ao_dist) if ao_dist is not None else min(3.2, max(0.45, diag * 0.34))
    ray_bias = max(0.0025, min(0.014, diag * 0.0008))
    ground_band = max(0.16, min(0.58, dz * 0.14))

    hemi = _hemisphere_samples(num_rays)
    inv_rays = 1.0 / len(hemi)
    ray_cast = bvh.ray_cast

    # Pre-allocate per-vertex bounce multipliers
    r_mul = [1.0] * n_verts
    g_mul = [1.0] * n_verts
    b_mul = [1.0] * n_verts

    ao_sum_all = 0.0
    ao_min_all = 1.0
    ao_max_all = 0.0

    up_ref = Vector((0.0, 0.0, 1.0))
    alt_ref = Vector((1.0, 0.0, 0.0))

    for vi in range(n_verts):
        kind = vert_kind[vi]
        if kind == "emissive":
            r_mul[vi] = 1.0
            g_mul[vi] = 1.0
            b_mul[vi] = 1.0
            ao_sum_all += 1.0
            ao_max_all = 1.0
            continue

        p = verts_co[vi]
        n = verts_no[vi]
        if kind == "foliage":
            # Gently lift hemisphere orientation on double-sided leaves so canopies feel luminous
            n_ray = (n + Vector((0.0, 0.0, 0.35))).normalized()
        else:
            n_ray = n

        # Orthonormal tangent frame around n_ray with deterministic per-vertex azimuth twist
        ref = up_ref if abs(n_ray.z) < 0.92 else alt_ref
        t0 = ref.cross(n_ray)
        t0.normalize()
        b0 = n_ray.cross(t0)

        twist = (vi * _GOLDEN_ANGLE) % (2.0 * math.pi)
        ct = math.cos(twist)
        st = math.sin(twist)
        tx = t0.x * ct + b0.x * st
        ty = t0.y * ct + b0.y * st
        tz = t0.z * ct + b0.z * st
        bx = -t0.x * st + b0.x * ct
        by = -t0.y * st + b0.y * ct
        bz = -t0.z * st + b0.z * ct
        nx, ny, nz = n_ray.x, n_ray.y, n_ray.z

        orig = Vector((p.x + nx * ray_bias, p.y + ny * ray_bias, p.z + nz * ray_bias))

        vis_sum = 0.0
        sky_num = 0.0
        sky_den = 0.0
        sun_num = 0.0
        sun_den = 0.0

        sx_d, sy_d, sz_d = _SUN_DIR.x, _SUN_DIR.y, _SUN_DIR.z

        for lx, ly, lz in hemi:
            dx_r = tx * lx + bx * ly + nx * lz
            dy_r = ty * lx + by * ly + ny * lz
            dz_r = tz * lx + bz * ly + nz * lz
            wdir = Vector((dx_r, dy_r, dz_r))

            hit_loc, _hit_n, _hit_i, hit_dist = ray_cast(orig, wdir, max_dist)
            if hit_loc is None:
                vis = 1.0
            else:
                # Smooth distance falloff: tight crevices darken cleanly, distant walls stay soft
                vis = (hit_dist / max_dist) ** 0.72

            vis_sum += vis
            if dz_r > 0.0:
                sky_num += vis * dz_r
                sky_den += dz_r
            sdot = dx_r * sx_d + dy_r * sy_d + dz_r * sz_d
            if sdot > 0.0:
                sun_num += vis * sdot
                sun_den += sdot

        ao = vis_sum * inv_rays
        sky_vis = (sky_num / sky_den) if sky_den > 1e-5 else max(0.0, nz)
        sun_vis = (sun_num / sun_den) if sun_den > 1e-5 else max(0.0, n.dot(_SUN_DIR))

        # Ground-contact darkening near Z = min_z (roots, plinths, walls meeting plaza earth)
        g_ao = 1.0
        if grounded and kind != "foliage":
            z_rel = p.z - min_z
            if z_rel < ground_band:
                s_g = _smoothstep(0.0, ground_band, z_rel)
                # Softer on flat upward surfaces (steps/tops), stronger on vertical ground contact
                horiz_weight = 1.0 - 0.55 * max(0.0, n.z)
                g_ao = 1.0 - (1.0 - s_g) * 0.28 * horiz_weight

        ao_eff = _clamp01(ao * g_ao)
        ao_sum_all += ao_eff
        if ao_eff < ao_min_all:
            ao_min_all = ao_eff
        if ao_eff > ao_max_all:
            ao_max_all = ao_eff

        # Warm-Sky / Cool-Teal-Crevice directional bounce curve
        sky_mix = _clamp01(0.45 * sky_vis + 0.30 * max(0.0, n.z) + 0.25 * sun_vis)

        if kind == "foliage":
            ao_shade = 0.54 + 0.46 * (ao_eff ** 0.72)
            # Deep lush emerald-teal shadow fill -> warm sunlit golden-green rim
            cool_r, cool_g, cool_b = 0.74, 0.94, 0.96
            warm_r, warm_g, warm_b = 1.09, 1.04, 0.90
        elif kind == "metallic":
            ao_shade = 0.44 + 0.56 * (ao_eff ** 0.82)
            # Cool bronze patina in recesses -> warm sunlit gold specular bounce
            cool_r, cool_g, cool_b = 0.75, 0.88, 0.96
            warm_r, warm_g, warm_b = 1.08, 1.03, 0.91
        else:
            ao_shade = 0.40 + 0.60 * (ao_eff ** 0.80)
            # Caribbean cool turquoise-teal crevice fill -> warm afternoon ivory sky bounce
            cool_r, cool_g, cool_b = 0.76, 0.93, 1.04
            warm_r, warm_g, warm_b = 1.07, 1.02, 0.93

        inv_s = 1.0 - sky_mix
        r_mul[vi] = ao_shade * (cool_r * inv_s + warm_r * sky_mix)
        g_mul[vi] = ao_shade * (cool_g * inv_s + warm_g * sky_mix)
        b_mul[vi] = ao_shade * (cool_b * inv_s + warm_b * sky_mix)

    # Create or replace COLOR_0 attribute on CORNER domain (FLOAT_COLOR = linear RGBA)
    if attr_name in mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes[attr_name])
    color_attr = mesh.color_attributes.new(name=attr_name, type="FLOAT_COLOR", domain="CORNER")

    # Populate loop colors in bulk
    rgba_flat = [1.0] * (n_loops * 4)
    loops = mesh.loops

    for poly in mesh.polygons:
        mi = poly.material_index if 0 <= poly.material_index < len(mat_rgb) else 0
        mr, mg, mb = mat_rgb[mi]
        mk = mat_kind[mi]
        is_em = mk == "emissive"

        for li in poly.loop_indices:
            vi = loops[li].vertex_index
            base_off = li * 4

            tr = tg = tb = 1.0
            if pre_tint_data is not None:
                t_idx = (vi if pre_tint_domain == "POINT" else li) * 4
                if t_idx + 2 < len(pre_tint_data):
                    tr = pre_tint_data[t_idx]
                    tg = pre_tint_data[t_idx + 1]
                    tb = pre_tint_data[t_idx + 2]

            if is_em:
                rr = _clamp01(mr * tr)
                gg = _clamp01(mg * tg)
                bb = _clamp01(mb * tb)
            else:
                rr = _clamp01(mr * tr * r_mul[vi])
                gg = _clamp01(mg * tg * g_mul[vi])
                bb = _clamp01(mb * tb * b_mul[vi])

            rgba_flat[base_off] = rr
            rgba_flat[base_off + 1] = gg
            rgba_flat[base_off + 2] = bb
            rgba_flat[base_off + 3] = 1.0

    color_attr.data.foreach_set("color", rgba_flat)

    # Remove temporary pre-tint attribute so COLOR_0 is the sole exported color attribute
    if "foliage_tint" in mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes["foliage_tint"])

    # Mark COLOR_0 as active & render color attribute so Blender 4.2 glTF exporter picks it up
    idx = mesh.color_attributes.find(attr_name)
    if idx >= 0:
        mesh.color_attributes.active_color_index = idx
        if hasattr(mesh.color_attributes, "render_color_index"):
            mesh.color_attributes.render_color_index = idx

    mesh.update()
    elapsed = round(time.monotonic() - start_time, 3)

    return {
        "asset": asset_name,
        "baked": True,
        "vertices": n_verts,
        "loops": n_loops,
        "triangles": n_tris,
        "rays": len(hemi),
        "grounded": bool(grounded),
        "ao_dist_m": round(max_dist, 3),
        "min_ao": round(ao_min_all, 4),
        "mean_ao": round(ao_sum_all / max(1, n_verts), 4),
        "max_ao": round(ao_max_all, 4),
        "elapsed_sec": elapsed,
    }
