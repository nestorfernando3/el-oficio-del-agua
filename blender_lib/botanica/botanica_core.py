"""Core utilities and procedural bmesh primitives for oficio-del-agua botanica library.

Compatible with Blender 3.6 LTS through 4.x in headless Linux mode (--background --factory-startup).
Uses only bpy, bmesh, mathutils, and Python standard library (zero external textures or pip packages).
"""

from __future__ import annotations

import math
from typing import Callable, Dict, Iterable, List, Optional, Sequence, Tuple

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


# ---------------------------------------------------------------------------
# Color & Material Helpers (Blender 3.6 LTS - 4.x safe)
# ---------------------------------------------------------------------------

def srgb_channel_to_linear(channel: float) -> float:
    """Convert a single sRGB channel [0..1] to scene-linear float (IEC 61966-2-1)."""
    c = max(0.0, min(1.0, float(channel)))
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_color: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    """Convert '#RRGGBB' sRGB hex code into linear RGBA tuple for Blender Principled BSDF."""
    s = hex_color.strip().lstrip("#")
    if len(s) != 6:
        raise ValueError(f"Expected 6-digit hex color, got {hex_color!r}")
    r = srgb_channel_to_linear(int(s[0:2], 16) / 255.0)
    g = srgb_channel_to_linear(int(s[2:4], 16) / 255.0)
    b = srgb_channel_to_linear(int(s[4:6], 16) / 255.0)
    return (r, g, b, float(alpha))


def set_bsdf_input(bsdf, candidate_names: Sequence[str], value) -> Optional[str]:
    """Safely assign a Principled BSDF input across Blender 3.6 and 4.x socket renames.

    Examples:
      - ('Specular IOR Level', 'Specular')
      - ('Coat Weight', 'Clearcoat')
      - ('Subsurface Weight', 'Subsurface')
      - ('Emission Color', 'Emission')
    """
    inputs = getattr(bsdf, "inputs", None)
    if inputs is None:
        return None
    for name in candidate_names:
        if name in inputs:
            sock = inputs[name]
            sock.default_value = value
            return name
    return None


def find_principled_bsdf(node_tree):
    """Locate the Principled BSDF node by node.type (UI-language independent)."""
    for node in node_tree.nodes:
        if getattr(node, "type", None) == "BSDF_PRINCIPLED":
            return node
    return None


def create_principled_material(name: str, cfg: Dict) -> object:
    """Create a clean glTF 2.0-ready Principled BSDF material without external textures."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = find_principled_bsdf(nt)
    if bsdf is None:
        nt.nodes.clear()
        bsdf = nt.nodes.new(type="ShaderNodeBsdfPrincipled")
        out = nt.nodes.new(type="ShaderNodeOutputMaterial")
        nt.links.new(bsdf.outputs[0], out.inputs[0])

    rgba = hex_to_linear_rgba(cfg["hex"], alpha=1.0)
    set_bsdf_input(bsdf, ("Base Color",), rgba)
    set_bsdf_input(bsdf, ("Roughness",), float(cfg.get("roughness", 0.72)))
    set_bsdf_input(bsdf, ("Metallic",), float(cfg.get("metallic", 0.0)))
    set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), float(cfg.get("specular", 0.30)))
    if "coat" in cfg:
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), float(cfg["coat"]))
    if "subsurface" in cfg:
        set_bsdf_input(bsdf, ("Subsurface Weight", "Subsurface"), float(cfg["subsurface"]))

    # Match Solid viewport shading to the linear palette color
    if hasattr(mat, "diffuse_color"):
        mat.diffuse_color = rgba

    # Double-sided leaf/frond materials export doubleSided=true when backface culling is False
    double_sided = bool(cfg.get("double_sided", False))
    if hasattr(mat, "use_backface_culling"):
        mat.use_backface_culling = not double_sided

    return mat


def create_material_library(material_specs: Dict[str, Dict]) -> Dict[str, object]:
    """Instantiate all materials declared in spec_botanica.json."""
    return {name: create_principled_material(name, cfg) for name, cfg in material_specs.items()}


# ---------------------------------------------------------------------------
# Scene & Export Helpers (Blender 3.6 LTS - 4.x safe)
# ---------------------------------------------------------------------------

def clear_scene() -> None:
    """Remove all default objects, collections, meshes, and materials without UI bpy.ops."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat)

    scene = bpy.context.scene
    if hasattr(scene, "unit_settings"):
        scene.unit_settings.system = "METRIC"
        scene.unit_settings.scale_length = 1.0


def ensure_gltf_exporter_enabled() -> None:
    """Ensure the built-in io_scene_gltf2 addon is loaded even in stripped headless builds."""
    if not hasattr(bpy.ops.export_scene, "gltf"):
        import addon_utils
        addon_utils.enable("io_scene_gltf2", default_set=False, persistent=False)


def get_supported_gltf_export_props() -> set:
    """Inspect supported keyword arguments for bpy.ops.export_scene.gltf in the running Blender."""
    ensure_gltf_exporter_enabled()
    return set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())


def filter_gltf_export_kwargs(raw_kwargs: Dict) -> Dict:
    """Filter glTF export kwargs to only those supported by the active Blender version."""
    supported = get_supported_gltf_export_props()
    return {k: v for k, v in raw_kwargs.items() if k in supported}


def export_object_glb(obj, filepath: str) -> Dict:
    """Export a single Blender object cleanly at its current transform to an uncompressed GLB."""
    view_layer = bpy.context.view_layer
    for other in bpy.data.objects:
        other.select_set(False)
    obj.select_set(True)
    view_layer.objects.active = obj
    view_layer.update()

    raw_kwargs = {
        "filepath": str(filepath),
        "export_format": "GLB",
        "use_selection": True,
        "export_yup": True,
        "export_apply": True,
        "export_normals": True,
        "export_texcoords": True,
        "export_materials": "EXPORT",
        "export_vertex_color": "ACTIVE",
        "export_colors": True,
        "export_draco_mesh_compression_enable": False,
        "export_animations": False,
        "export_cameras": False,
        "export_lights": False,
        "export_extras": False,
    }
    filtered = filter_gltf_export_kwargs(raw_kwargs)
    bpy.ops.export_scene.gltf(**filtered)
    obj.select_set(False)
    view_layer.update()
    return filtered


def blender_point_to_gltf(pt: Sequence[float]) -> Tuple[float, float, float]:
    """Convert Blender Z-up (-Y forward) coordinates to glTF Y-up (+Z forward) coordinates."""
    return (float(pt[0]), float(pt[2]), float(-pt[1]))


def compute_gltf_bbox(coords: Iterable[Sequence[float]]) -> Dict[str, List[float]]:
    """Compute bounding box in glTF Y-up meters from Blender-space vertex coordinates."""
    pts = [blender_point_to_gltf(p) for p in coords]
    if not pts:
        return {"min": [0.0, 0.0, 0.0], "max": [0.0, 0.0, 0.0], "size": [0.0, 0.0, 0.0]}
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    zs = [p[2] for p in pts]
    mn = [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)]
    mx = [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)]
    sz = [round(mx[i] - mn[i], 4) for i in range(3)]
    return {"min": mn, "max": mx, "size": sz}


# ---------------------------------------------------------------------------
# Pure Vector / Frame Math Helpers
# ---------------------------------------------------------------------------

def _clamp(x: float, lo: float, hi: float) -> float:
    return lo if x < lo else (hi if x > hi else x)


def rotate_vector_axis_angle(vec: Vector, axis: Vector, angle: float) -> Vector:
    """Rodrigues' rotation formula for rotating vec around unit axis by angle (radians)."""
    c = math.cos(angle)
    s = math.sin(angle)
    return vec * c + axis.cross(vec) * s + axis * (axis.dot(vec) * (1.0 - c))


def compute_parallel_transport_frames(
    points: Sequence[Vector],
) -> List[Tuple[Vector, Vector, Vector]]:
    """Compute twist-free (Tangent, Normal, Binormal) Bishop frames along a 3D polyline."""
    n = len(points)
    if n < 2:
        raise ValueError("Need at least 2 points to compute frames")

    tangents: List[Vector] = []
    for i in range(n):
        if i == 0:
            t = points[1] - points[0]
        elif i == n - 1:
            t = points[-1] - points[-2]
        else:
            t = points[i + 1] - points[i - 1]
        if t.length < 1e-8:
            t = Vector((0.0, 0.0, 1.0))
        else:
            t = t.normalized()
        tangents.append(t)

    t0 = tangents[0]
    ref = Vector((1.0, 0.0, 0.0)) if abs(t0.x) < 0.85 else Vector((0.0, 1.0, 0.0))
    b0 = t0.cross(ref).normalized()
    n0 = b0.cross(t0).normalized()

    frames: List[Tuple[Vector, Vector, Vector]] = [(t0, n0, b0)]
    prev_t, prev_n = t0, n0
    for i in range(1, n):
        cur_t = tangents[i]
        axis = prev_t.cross(cur_t)
        if axis.length > 1e-7:
            axis_u = axis.normalized()
            angle = math.acos(_clamp(prev_t.dot(cur_t), -1.0, 1.0))
            cur_n = rotate_vector_axis_angle(prev_n, axis_u, angle)
        else:
            cur_n = prev_n.copy()
        cur_n = cur_n - cur_t * cur_n.dot(cur_t)
        if cur_n.length < 1e-7:
            ref_alt = Vector((1.0, 0.0, 0.0)) if abs(cur_t.x) < 0.85 else Vector((0.0, 1.0, 0.0))
            cur_n = cur_t.cross(ref_alt).normalized()
        else:
            cur_n = cur_n.normalized()
        cur_b = cur_t.cross(cur_n).normalized()
        frames.append((cur_t, cur_n, cur_b))
        prev_t, prev_n = cur_t, cur_n

    return frames


def cubic_bezier(p0: Vector, p1: Vector, p2: Vector, p3: Vector, t: float) -> Vector:
    """Evaluate a 3D cubic Bezier curve at parameter t in [0..1]."""
    u = 1.0 - t
    return (
        p0 * (u * u * u)
        + p1 * (3.0 * u * u * t)
        + p2 * (3.0 * u * t * t)
        + p3 * (t * t * t)
    )


def _icosahedron_data() -> Tuple[List[Vector], List[Tuple[int, int, int]]]:
    """Return unit-radius icosahedron vertices and outward-wound triangle indices."""
    phi = (1.0 + math.sqrt(5.0)) * 0.5
    raw_verts = [
        (-1, phi, 0), (1, phi, 0), (-1, -phi, 0), (1, -phi, 0),
        (0, -1, phi), (0, 1, phi), (0, -1, -phi), (0, 1, -phi),
        (phi, 0, -1), (phi, 0, 1), (-phi, 0, -1), (-phi, 0, 1),
    ]
    verts = [Vector(v).normalized() for v in raw_verts]
    faces = [
        (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11),
        (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
        (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
        (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1),
    ]
    return verts, faces


def generate_geodesic_sphere(subdivisions: int = 1) -> Tuple[List[Vector], List[Tuple[int, int, int]]]:
    """Generate a deterministic subdivided geodesic unit sphere in pure Python."""
    verts, faces = _icosahedron_data()
    for _ in range(max(0, int(subdivisions))):
        midpoint_cache: Dict[Tuple[int, int], int] = {}

        def midpoint(a: int, b: int) -> int:
            key = (a, b) if a < b else (b, a)
            if key in midpoint_cache:
                return midpoint_cache[key]
            m = (verts[a] + verts[b]).normalized()
            idx = len(verts)
            verts.append(m)
            midpoint_cache[key] = idx
            return idx

        new_faces: List[Tuple[int, int, int]] = []
        for i0, i1, i2 in faces:
            a = midpoint(i0, i1)
            b = midpoint(i1, i2)
            c = midpoint(i2, i0)
            new_faces.extend([
                (i0, a, c),
                (i1, b, a),
                (i2, c, b),
                (a, b, c),
            ])
        faces = new_faces
    return verts, faces


# ---------------------------------------------------------------------------
# Organic Procedural MeshBuilder (bmesh wrapper)
# ---------------------------------------------------------------------------

class MeshBuilder:
    """Clean procedural bmesh builder with multi-material tracking, UVs, and normal hygiene."""

    def __init__(self, name: str):
        self.name = name
        self.bm = bmesh.new()
        self.uv_layer = self.bm.loops.layers.uv.verify()
        self.material_names: List[str] = []
        self._mat_to_idx: Dict[str, int] = {}
        self.solid_faces: List = []
        self.open_faces: List[Tuple[object, Vector]] = []
        self.vert_tints: Dict[int, Tuple[float, float, float]] = {}

    def mat_idx(self, mat_name: str) -> int:
        if mat_name not in self._mat_to_idx:
            self._mat_to_idx[mat_name] = len(self.material_names)
            self.material_names.append(mat_name)
        return self._mat_to_idx[mat_name]

    def new_vert(self, co: Sequence[float], tint: Optional[Tuple[float, float, float]] = None) -> object:
        v = self.bm.verts.new((float(co[0]), float(co[1]), float(co[2])))
        if tint is not None:
            self.vert_tints[id(v)] = (float(tint[0]), float(tint[1]), float(tint[2]))
        return v

    def add_face(
        self,
        verts: Sequence,
        mat_name: str,
        smooth: bool = False,
        is_solid: bool = True,
        up_hint: Optional[Vector] = None,
        uvs: Optional[Sequence[Tuple[float, float]]] = None,
    ):
        """Create a bmesh face safely, assign material/smoothing/UVs, and register normal class."""
        if len(verts) < 3:
            return None
        # Prevent duplicate vertices in the same face
        if len(set(verts)) != len(verts):
            return None
        try:
            face = self.bm.faces.new(verts)
        except ValueError:
            return None

        face.material_index = self.mat_idx(mat_name)
        face.smooth = bool(smooth)

        if uvs is not None and len(uvs) == len(face.loops):
            for loop, uv in zip(face.loops, uvs):
                loop[self.uv_layer].uv = (float(uv[0]), float(uv[1]))
        else:
            for loop in face.loops:
                co = loop.vert.co
                loop[self.uv_layer].uv = (float(co.x * 0.5), float(co.z * 0.5))

        if is_solid:
            self.solid_faces.append(face)
        else:
            hint = up_hint if up_hint is not None else Vector((0.0, 0.0, 1.0))
            self.open_faces.append((face, hint))
        return face

    def add_curved_tube(
        self,
        points: Sequence[Vector],
        radii: Sequence[float],
        radial_segments: int = 8,
        mat_fn: Optional[Callable[[int, float], str]] = None,
        smooth_fn: Optional[Callable[[int], bool]] = None,
        flute_fn: Optional[Callable[[int, float], float]] = None,
        cap_bottom: bool = True,
        cap_top: bool = True,
        default_mat: str = "palm_bark_trunk",
        v_scale: float = 1.0,
    ) -> List[List]:
        """Sweep a variable-radius organic tube along a 3D spine using Bishop parallel transport."""
        if len(points) != len(radii) or len(points) < 2:
            raise ValueError("points and radii must match and have length >= 2")

        frames = compute_parallel_transport_frames(points)
        n_rings = len(points)
        segs = max(3, int(radial_segments))

        # Cumulative arc length for clean V coordinates
        arc = [0.0]
        for i in range(1, n_rings):
            arc.append(arc[-1] + (points[i] - points[i - 1]).length)

        rings: List[List] = []
        for i, (pt, rad, (_t, n_vec, b_vec)) in enumerate(zip(points, radii, frames)):
            ring: List = []
            for j in range(segs):
                theta = (2.0 * math.pi * j) / segs
                r_mod = 1.0 if flute_fn is None else float(flute_fn(i, theta))
                r = max(0.004, float(rad) * r_mod)
                pos = pt + (n_vec * math.cos(theta) + b_vec * math.sin(theta)) * r
                ring.append(self.new_vert(pos))
            rings.append(ring)

        for i in range(n_rings - 1):
            v0 = arc[i] * v_scale
            v1 = arc[i + 1] * v_scale
            sm = True if smooth_fn is None else bool(smooth_fn(i))
            for j in range(segs):
                jn = (j + 1) % segs
                u0 = j / segs
                u1 = (j + 1) / segs
                theta_mid = (2.0 * math.pi * (j + 0.5)) / segs
                mname = default_mat if mat_fn is None else mat_fn(i, theta_mid)
                self.add_face(
                    (rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]),
                    mat_name=mname,
                    smooth=sm,
                    is_solid=True,
                    uvs=((u0, v0), (u1, v0), (u1, v1), (u0, v1)),
                )

        if cap_bottom and radii[0] > 0.004:
            m_bot = default_mat if mat_fn is None else mat_fn(0, 0.0)
            if segs <= 4:
                self.add_face(
                    tuple(reversed(rings[0])),
                    mat_name=m_bot,
                    smooth=False,
                    is_solid=True,
                )
            else:
                c_bot = self.new_vert(points[0])
                for j in range(segs):
                    jn = (j + 1) % segs
                    self.add_face(
                        (c_bot, rings[0][jn], rings[0][j]),
                        mat_name=m_bot,
                        smooth=False,
                        is_solid=True,
                        uvs=((0.5, 0.5), (0.5 + 0.5 * math.cos(jn), 0.5 + 0.5 * math.sin(jn)),
                             (0.5 + 0.5 * math.cos(j), 0.5 + 0.5 * math.sin(j))),
                    )

        if cap_top and radii[-1] > 0.004:
            m_top = default_mat if mat_fn is None else mat_fn(n_rings - 2, 0.0)
            if segs <= 4:
                self.add_face(
                    tuple(rings[-1]),
                    mat_name=m_top,
                    smooth=False,
                    is_solid=True,
                )
            else:
                c_top = self.new_vert(points[-1])
                for j in range(segs):
                    jn = (j + 1) % segs
                    self.add_face(
                        (c_top, rings[-1][j], rings[-1][jn]),
                        mat_name=m_top,
                        smooth=False,
                        is_solid=True,
                        uvs=((0.5, 0.5), (0.5 + 0.5 * math.cos(j), 0.5 + 0.5 * math.sin(j)),
                             (0.5 + 0.5 * math.cos(jn), 0.5 + 0.5 * math.sin(jn))),
                    )

        return rings

    def add_sculpted_ellipsoid(
        self,
        center: Vector,
        radii: Tuple[float, float, float],
        rot_euler: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        subdiv: int = 1,
        displace_fn: Optional[Callable[[Vector], float]] = None,
        mat_fn: Optional[Callable[[Vector, Vector], str]] = None,
        default_mat: str = "canto_ivory_sun",
        smooth: bool = True,
        flatten_bottom_ratio: Optional[float] = None,
    ) -> List:
        """Build a sculpted geodesic ellipsoid (boulders, coconuts, blossoms, bellota)."""
        unit_verts, tri_faces = generate_geodesic_sphere(subdivisions=subdiv)
        rot_mat = Euler(rot_euler, "XYZ").to_matrix()
        rx, ry, rz = float(radii[0]), float(radii[1]), float(radii[2])

        world_pts: List[Vector] = []
        bm_verts: List = []
        for u in unit_verts:
            scale = 1.0 if displace_fn is None else max(0.35, float(displace_fn(u)))
            local = Vector((u.x * rx * scale, u.y * ry * scale, u.z * rz * scale))
            if flatten_bottom_ratio is not None:
                z_floor = -rz * float(flatten_bottom_ratio)
                if local.z < z_floor:
                    # Soft fluvial flattening on underside so boulders rest stably
                    local.z = z_floor + (local.z - z_floor) * 0.22
            wpt = center + (rot_mat @ local)
            world_pts.append(wpt)
            bm_verts.append(self.new_vert(wpt))

        created_faces: List = []
        for i0, i1, i2 in tri_faces:
            p0, p1, p2 = world_pts[i0], world_pts[i1], world_pts[i2]
            fc = (p0 + p1 + p2) / 3.0
            fn = (p1 - p0).cross(p2 - p0)
            fn_u = fn.normalized() if fn.length > 1e-8 else Vector((0.0, 0.0, 1.0))
            mname = default_mat if mat_fn is None else mat_fn(fc, fn_u)
            uvs = []
            for idx in (i0, i1, i2):
                u_dir = unit_verts[idx]
                u_coord = 0.5 + math.atan2(u_dir.y, u_dir.x) / (2.0 * math.pi)
                v_coord = 0.5 + math.asin(_clamp(u_dir.z, -1.0, 1.0)) / math.pi
                uvs.append((u_coord, v_coord))
            f = self.add_face(
                (bm_verts[i0], bm_verts[i1], bm_verts[i2]),
                mat_name=mname,
                smooth=smooth,
                is_solid=True,
                uvs=uvs,
            )
            if f is not None:
                created_faces.append(f)
        return created_faces

    def add_pillowy_cluster(
        self,
        center: Vector,
        radii: Tuple[float, float, float],
        rot_euler: Tuple[float, float, float],
        lobe_seed: float,
        top_mat: str,
        mid_mat: str,
        under_mat: str,
        subdiv: int = 2,
        tint_variation: Tuple[float, float, float] = (1.0, 1.0, 1.0),
    ) -> None:
        """Build an organically displaced multi-lobe pillowy foliage/blossom cluster.

        Uses geodesic topology with multi-harmonic organic billowing, subtle underside
        flattening, smooth normals, three-tier material zoning, and per-vertex sunlit/shadow
        tint modulation for lush painted Caribbean canopy volume.
        """
        unit_verts, tri_faces = generate_geodesic_sphere(subdivisions=subdiv)
        rot_mat = Euler(rot_euler, "XYZ").to_matrix()
        rx, ry, rz = float(radii[0]), float(radii[1]), float(radii[2])
        sun_dir = Vector((-0.42, -0.36, 0.83)).normalized()
        tv_r, tv_g, tv_b = tint_variation

        world_pts: List[Vector] = []
        bm_verts: List = []
        s1 = lobe_seed
        s2 = lobe_seed * 1.73 + 0.9
        s3 = lobe_seed * 2.41 - 1.3

        for u in unit_verts:
            theta = math.atan2(u.y, u.x)
            # Multi-lobe billowing foliage puffs (cumulus organic silhouette, never a flat disc)
            puff = (
                1.0
                + 0.16 * math.sin(3.0 * theta + s1) * (1.0 - 0.35 * abs(u.z))
                + 0.12 * math.cos(5.0 * theta - s2) * (0.4 + 0.6 * math.sqrt(max(0.0, 1.0 - u.z * u.z)))
                + 0.11 * math.sin(2.6 * u.x + 2.3 * u.y + 3.1 * u.z + s3)
                + 0.07 * math.cos(4.1 * u.y - 3.4 * u.x + 2.2 * u.z - s1)
            )
            # Plump billowing upper crown, gently tucked softer underside
            z_mod = 1.14 if u.z >= 0.0 else 0.72
            local = Vector((
                u.x * rx * puff,
                u.y * ry * puff,
                u.z * rz * z_mod * (0.94 + 0.12 * puff),
            ))
            wpt = center + (rot_mat @ local)
            world_pts.append(wpt)

            # Organic sunlit-to-deep-shade per-vertex color modulation (composed with BVH AO)
            w_dir = (rot_mat @ u).normalized()
            sun_f = _clamp(0.5 + 0.5 * w_dir.dot(sun_dir), 0.0, 1.0)
            up_f = _clamp(0.5 + 0.5 * w_dir.z, 0.0, 1.0)
            lift = 0.76 + 0.34 * (0.58 * up_f + 0.42 * sun_f)
            warm_r = lift * (0.94 + 0.14 * sun_f) * tv_r
            warm_g = lift * (0.98 + 0.06 * up_f) * tv_g
            warm_b = lift * (1.04 - 0.14 * sun_f) * tv_b
            bm_verts.append(self.new_vert(wpt, tint=(warm_r, warm_g, warm_b)))

        for i0, i1, i2 in tri_faces:
            p0, p1, p2 = world_pts[i0], world_pts[i1], world_pts[i2]
            fn = (p1 - p0).cross(p2 - p0)
            fn_u = fn.normalized() if fn.length > 1e-8 else Vector((0.0, 0.0, 1.0))
            sun_score = 0.55 * fn_u.z + 0.45 * fn_u.dot(sun_dir)
            if sun_score > 0.34:
                mname = top_mat
            elif fn_u.z < -0.22:
                mname = under_mat
            else:
                mname = mid_mat

            uvs = []
            for idx in (i0, i1, i2):
                ud = unit_verts[idx]
                uvs.append((
                    0.5 + math.atan2(ud.y, ud.x) / (2.0 * math.pi),
                    0.5 + math.asin(_clamp(ud.z, -1.0, 1.0)) / math.pi,
                ))
            self.add_face(
                (bm_verts[i0], bm_verts[i1], bm_verts[i2]),
                mat_name=mname,
                smooth=True,
                is_solid=True,
                uvs=uvs,
            )

    def add_canopy_pad(
        self,
        center: Vector,
        rx: float,
        ry: float,
        rz: float,
        yaw: float,
        tilt_x: float,
        tilt_y: float,
        lobe_seed: float,
        top_mat: str,
        mid_mat: str,
        under_mat: str,
        rings_u: int = 8,
        rings_v: int = 4,
    ) -> None:
        """Build a lightweight sculpted umbrella foliage/blossom pad (never a generic sphere).

        Uses an asymmetrical scalloped silhouette with a gently domed sunlit top and flatter
        shaded underside, ideal for stylized woodcut Flamboyan and shade tree tiers.
        """
        rot_mat = Euler((tilt_x, tilt_y, yaw), "XYZ").to_matrix()
        ring_verts: List[List] = []
        ring_dirs: List[List[Vector]] = []

        # Create pole-to-pole sculpted scalloped pad (flat bottom, undulating rim, domed top)
        def shape_point(phi: float, theta: float) -> Tuple[Vector, Vector]:
            # phi in [-pi/2 .. +pi/2]
            c_phi = math.cos(phi)
            s_phi = math.sin(phi)
            u_dir = Vector((c_phi * math.cos(theta), c_phi * math.sin(theta), s_phi))
            # Multi-lobe organic edge undulation
            lobe = (
                1.0
                + 0.16 * math.sin(3.0 * theta + lobe_seed)
                + 0.11 * math.cos(5.0 * theta - lobe_seed * 1.7)
                + 0.06 * math.sin(2.0 * theta + 1.1)
            )
            # Flatter underside, plumper domed sunlit top
            z_asym = 1.08 if s_phi >= 0.0 else 0.62
            doming = 1.0 + 0.14 * max(0.0, s_phi) * math.cos(2.0 * theta + lobe_seed)
            local = Vector((
                u_dir.x * rx * lobe,
                u_dir.y * ry * lobe,
                u_dir.z * rz * z_asym * doming,
            ))
            world = center + (rot_mat @ local)
            return world, u_dir

        bot_pt, _ = shape_point(-math.pi * 0.5, 0.0)
        top_pt, _ = shape_point(math.pi * 0.5, 0.0)
        v_bot = self.new_vert(bot_pt)
        v_top = self.new_vert(top_pt)

        # Intermediate latitude rings (rings_v - 1 rings between poles)
        lat_angles = [
            -0.36 * math.pi + (0.72 * math.pi * k) / max(1, rings_v - 2)
            for k in range(max(2, rings_v - 1))
        ]
        for phi in lat_angles:
            rv: List = []
            rd: List[Vector] = []
            for j in range(rings_u):
                theta = (2.0 * math.pi * j) / rings_u
                wpt, udir = shape_point(phi, theta)
                rv.append(self.new_vert(wpt))
                rd.append(udir)
            ring_verts.append(rv)
            ring_dirs.append(rd)

        def pick_pad_mat(z_avg: float, j_idx: int) -> str:
            if z_avg > 0.28:
                return top_mat
            if z_avg < -0.18:
                return under_mat
            return mid_mat if (j_idx % 3 != 0) else top_mat

        # Bottom cap fan
        first_ring = ring_verts[0]
        for j in range(rings_u):
            jn = (j + 1) % rings_u
            self.add_face(
                (v_bot, first_ring[jn], first_ring[j]),
                mat_name=under_mat,
                smooth=False,
                is_solid=True,
                uvs=((0.5, 0.0), ((j + 1) / rings_u, 0.25), (j / rings_u, 0.25)),
            )

        # Middle bands
        for r_i in range(len(ring_verts) - 1):
            r0 = ring_verts[r_i]
            r1 = ring_verts[r_i + 1]
            z_avg = 0.5 * (math.sin(lat_angles[r_i]) + math.sin(lat_angles[r_i + 1]))
            for j in range(rings_u):
                jn = (j + 1) % rings_u
                mname = pick_pad_mat(z_avg, j)
                self.add_face(
                    (r0[j], r0[jn], r1[jn], r1[j]),
                    mat_name=mname,
                    smooth=False,
                    is_solid=True,
                    uvs=(
                        (j / rings_u, (r_i + 1) / rings_v),
                        ((j + 1) / rings_u, (r_i + 1) / rings_v),
                        ((j + 1) / rings_u, (r_i + 2) / rings_v),
                        (j / rings_u, (r_i + 2) / rings_v),
                    ),
                )

        # Top cap fan
        last_ring = ring_verts[-1]
        for j in range(rings_u):
            jn = (j + 1) % rings_u
            self.add_face(
                (v_top, last_ring[j], last_ring[jn]),
                mat_name=top_mat,
                smooth=False,
                is_solid=True,
                uvs=((0.5, 1.0), (j / rings_u, 0.75), ((j + 1) / rings_u, 0.75)),
            )

    def finalize_to_object(
        self,
        materials_map: Dict[str, object],
        center_xy: bool = False,
        ground_z: float = 0.0,
    ) -> Tuple[object, Dict]:
        """Ground mesh cleanly on Z=ground_z, fix normals, and convert to bpy Object + stats."""
        if len(self.bm.verts) == 0 or len(self.bm.faces) == 0:
            raise RuntimeError(f"Asset {self.name!r} generated empty geometry")

        # Grounding and optional horizontal centering (rocks center XY; trees keep trunk at origin)
        xs = [v.co.x for v in self.bm.verts]
        ys = [v.co.y for v in self.bm.verts]
        zs = [v.co.z for v in self.bm.verts]
        dx = -0.5 * (min(xs) + max(xs)) if center_xy else 0.0
        dy = -0.5 * (min(ys) + max(ys)) if center_xy else 0.0
        dz = float(ground_z) - min(zs)
        if abs(dx) > 1e-7 or abs(dy) > 1e-7 or abs(dz) > 1e-7:
            shift = Vector((dx, dy, dz))
            for v in self.bm.verts:
                v.co += shift

        # Recalculate outward normals on all closed solid faces
        valid_solids = [f for f in self.solid_faces if getattr(f, "is_valid", True)]
        if valid_solids:
            bmesh.ops.recalc_face_normals(self.bm, faces=valid_solids)

        # Orient open single-sheet foliage faces deterministically along their local upward hints
        self.bm.normal_update()
        for face, up_hint in self.open_faces:
            if getattr(face, "is_valid", True):
                if face.normal.dot(up_hint) < 0.0:
                    face.normal_flip()
        self.bm.normal_update()

        # Gather vertex coordinates and optional pre-authored foliage_tint before freeing bmesh
        coords = [(v.co.x, v.co.y, v.co.z) for v in self.bm.verts]
        has_tints = bool(self.vert_tints)
        tint_list = (
            [self.vert_tints.get(id(v), (1.0, 1.0, 1.0)) for v in self.bm.verts]
            if has_tints
            else None
        )
        bbox_m = compute_gltf_bbox(coords)

        mesh = bpy.data.meshes.new(name=self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        mesh.update()

        if tint_list is not None and hasattr(mesh, "color_attributes"):
            ft_attr = mesh.color_attributes.new(name="foliage_tint", type="FLOAT_COLOR", domain="POINT")
            flat_tints: List[float] = []
            for tr, tg, tb in tint_list:
                flat_tints.extend((tr, tg, tb, 1.0))
            ft_attr.data.foreach_set("color", flat_tints)

        for mat_name in self.material_names:
            if mat_name not in materials_map:
                raise KeyError(f"Material {mat_name!r} missing from material library")
            mesh.materials.append(materials_map[mat_name])

        mesh.calc_loop_triangles()
        vert_count = len(mesh.vertices)
        tri_count = len(mesh.loop_triangles)

        obj = bpy.data.objects.new(name=self.name, object_data=mesh)
        obj.location = (0.0, 0.0, 0.0)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)

        col = bpy.data.collections.new(name=self.name)
        bpy.context.scene.collection.children.link(col)
        col.objects.link(obj)

        stats = {
            "vertices": vert_count,
            "triangles": tri_count,
            "bbox_m": bbox_m,
            "materials": list(self.material_names),
        }
        return obj, stats
