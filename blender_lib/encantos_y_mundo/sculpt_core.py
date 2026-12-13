"""Core sculpting utilities and bmesh primitives for `encantos_y_mundo` hero 3D assets.

Pure bpy + bmesh + mathutils + Python standard library. Compatible with headless
Blender 3.6 LTS and 4.2 LTS (--background --factory-startup).
"""

from __future__ import annotations

import math
from typing import Callable, Dict, Iterable, List, Optional, Sequence, Tuple

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


# ---------------------------------------------------------------------------
# Color & Principled BSDF Materials (Blender 3.6 - 4.x safe)
# ---------------------------------------------------------------------------

def srgb_to_linear(c: float) -> float:
    c = max(0.0, min(1.0, float(c)))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_color: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    s = hex_color.strip().lstrip("#")
    if len(s) != 6:
        raise ValueError(f"Invalid hex color: {hex_color!r}")
    return (
        srgb_to_linear(int(s[0:2], 16) / 255.0),
        srgb_to_linear(int(s[2:4], 16) / 255.0),
        srgb_to_linear(int(s[4:6], 16) / 255.0),
        float(alpha),
    )


def _set_bsdf(bsdf, names: Sequence[str], value) -> None:
    inputs = getattr(bsdf, "inputs", None)
    if inputs is None:
        return
    for name in names:
        if name in inputs:
            inputs[name].default_value = value
            return


def create_material(name: str, cfg: Dict[str, object]):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if getattr(n, "type", None) == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        nt.nodes.clear()
        bsdf = nt.nodes.new(type="ShaderNodeBsdfPrincipled")
        out = nt.nodes.new(type="ShaderNodeOutputMaterial")
        nt.links.new(bsdf.outputs[0], out.inputs[0])

    rgba = hex_to_linear_rgba(str(cfg["hex"]), 1.0)
    _set_bsdf(bsdf, ("Base Color",), rgba)
    _set_bsdf(bsdf, ("Roughness",), float(cfg.get("roughness", 0.65)))
    _set_bsdf(bsdf, ("Metallic",), float(cfg.get("metallic", 0.0)))
    _set_bsdf(bsdf, ("Specular IOR Level", "Specular"), float(cfg.get("specular", 0.35)))
    if "coat" in cfg:
        _set_bsdf(bsdf, ("Coat Weight", "Clearcoat"), float(cfg["coat"]))
    if "emission_hex" in cfg and float(cfg.get("emission_strength", 0.0)) > 0.0:
        _set_bsdf(bsdf, ("Emission Color", "Emission"), hex_to_linear_rgba(str(cfg["emission_hex"]), 1.0))
        _set_bsdf(bsdf, ("Emission Strength",), float(cfg["emission_strength"]))

    if hasattr(mat, "diffuse_color"):
        mat.diffuse_color = rgba
    if hasattr(mat, "use_backface_culling"):
        mat.use_backface_culling = not bool(cfg.get("double_sided", False))
    return mat


def clear_scene() -> None:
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


def export_single_glb(obj, filepath: str) -> int:
    import os
    if not hasattr(bpy.ops.export_scene, "gltf"):
        import addon_utils
        addon_utils.enable("io_scene_gltf2", default_set=False, persistent=False)

    view_layer = bpy.context.view_layer
    for other in bpy.data.objects:
        other.select_set(False)
    obj.select_set(True)
    view_layer.objects.active = obj
    view_layer.update()

    raw = {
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
    supported = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    kwargs = {k: v for k, v in raw.items() if k in supported}
    bpy.ops.export_scene.gltf(**kwargs)
    obj.select_set(False)
    view_layer.update()
    return os.path.getsize(filepath) if os.path.exists(filepath) else 0


# ---------------------------------------------------------------------------
# Pure Math Helpers
# ---------------------------------------------------------------------------

def clamp(x: float, lo: float, hi: float) -> float:
    return lo if x < lo else (hi if x > hi else x)


def cubic_bezier(p0: Vector, p1: Vector, p2: Vector, p3: Vector, t: float) -> Vector:
    u = 1.0 - t
    return (
        p0 * (u * u * u)
        + p1 * (3.0 * u * u * t)
        + p2 * (3.0 * u * t * t)
        + p3 * (t * t * t)
    )


def rotate_axis_angle(vec: Vector, axis: Vector, angle: float) -> Vector:
    c = math.cos(angle)
    s = math.sin(angle)
    return vec * c + axis.cross(vec) * s + axis * (axis.dot(vec) * (1.0 - c))


def bishop_frames(points: Sequence[Vector]) -> List[Tuple[Vector, Vector, Vector]]:
    n = len(points)
    if n < 2:
        raise ValueError("Need at least 2 points for frames")
    tangents: List[Vector] = []
    for i in range(n):
        if i == 0:
            t = points[1] - points[0]
        elif i == n - 1:
            t = points[-1] - points[-2]
        else:
            t = points[i + 1] - points[i - 1]
        tangents.append(t.normalized() if t.length > 1e-8 else Vector((0.0, 0.0, 1.0)))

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
            ang = math.acos(clamp(prev_t.dot(cur_t), -1.0, 1.0))
            cur_n = rotate_axis_angle(prev_n, axis.normalized(), ang)
        else:
            cur_n = prev_n.copy()
        cur_n = cur_n - cur_t * cur_n.dot(cur_t)
        if cur_n.length < 1e-7:
            ref_a = Vector((1.0, 0.0, 0.0)) if abs(cur_t.x) < 0.85 else Vector((0.0, 1.0, 0.0))
            cur_n = cur_t.cross(ref_a).normalized()
        else:
            cur_n = cur_n.normalized()
        cur_b = cur_t.cross(cur_n).normalized()
        frames.append((cur_t, cur_n, cur_b))
        prev_t, prev_n = cur_t, cur_n
    return frames


def geodesic_sphere(subdivisions: int = 1) -> Tuple[List[Vector], List[Tuple[int, int, int]]]:
    phi = (1.0 + math.sqrt(5.0)) * 0.5
    raw = [
        (-1, phi, 0), (1, phi, 0), (-1, -phi, 0), (1, -phi, 0),
        (0, -1, phi), (0, 1, phi), (0, -1, -phi), (0, 1, -phi),
        (phi, 0, -1), (phi, 0, 1), (-phi, 0, -1), (-phi, 0, 1),
    ]
    verts = [Vector(v).normalized() for v in raw]
    faces = [
        (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11),
        (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
        (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
        (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1),
    ]
    for _ in range(max(0, int(subdivisions))):
        cache: Dict[Tuple[int, int], int] = {}

        def mid(a: int, b: int) -> int:
            k = (a, b) if a < b else (b, a)
            if k not in cache:
                cache[k] = len(verts)
                verts.append((verts[a] + verts[b]).normalized())
            return cache[k]

        nf = []
        for i0, i1, i2 in faces:
            a, b, c = mid(i0, i1), mid(i1, i2), mid(i2, i0)
            nf.extend([(i0, a, c), (i1, b, a), (i2, c, b), (a, b, c)])
        faces = nf
    return verts, faces


def compute_gltf_bbox(coords: Iterable[Sequence[float]]) -> Dict[str, List[float]]:
    pts = [(float(p[0]), float(p[2]), float(-p[1])) for p in coords]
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
# SculptBuilder: Rich Procedural BMesh Sculptor
# ---------------------------------------------------------------------------

class SculptBuilder:
    """Versatile procedural bmesh sculptor with multi-material, tint & normal hygiene."""

    def __init__(self, asset_id: str) -> None:
        self.asset_id = asset_id
        self.bm = bmesh.new()
        self.uv_layer = self.bm.loops.layers.uv.verify()
        self.material_names: List[str] = []
        self._mat_to_idx: Dict[str, int] = {}
        self.solid_faces: List = []
        self.open_faces: List[Tuple[object, Vector]] = []
        self.vert_tints: Dict[int, Tuple[float, float, float]] = {}

    def mat_idx(self, name: str) -> int:
        if name not in self._mat_to_idx:
            self._mat_to_idx[name] = len(self.material_names)
            self.material_names.append(name)
        return self._mat_to_idx[name]

    def new_vert(self, co: Sequence[float], tint: Optional[Tuple[float, float, float]] = None):
        v = self.bm.verts.new((float(co[0]), float(co[1]), float(co[2])))
        if tint is not None:
            self.vert_tints[id(v)] = (float(tint[0]), float(tint[1]), float(tint[2]))
        return v

    def add_face(
        self,
        verts: Sequence,
        mat_name: str,
        smooth: bool = True,
        is_solid: bool = True,
        up_hint: Optional[Vector] = None,
        uvs: Optional[Sequence[Tuple[float, float]]] = None,
    ):
        if len(verts) < 3 or len(set(verts)) != len(verts):
            return None
        try:
            f = self.bm.faces.new(verts)
        except ValueError:
            return None
        f.material_index = self.mat_idx(mat_name)
        f.smooth = bool(smooth)
        if uvs is not None and len(uvs) == len(f.loops):
            for loop, uv in zip(f.loops, uvs):
                loop[self.uv_layer].uv = (float(uv[0]), float(uv[1]))
        else:
            for loop in f.loops:
                c = loop.vert.co
                loop[self.uv_layer].uv = (float(c.x * 0.5), float(c.z * 0.5))
        if is_solid:
            self.solid_faces.append(f)
        else:
            self.open_faces.append((f, up_hint if up_hint is not None else Vector((0.0, 0.0, 1.0))))
        return f

    # --- Lathe (surface of revolution around Z) ---
    def add_lathe(
        self,
        profile: Sequence[Tuple[float, float]],
        segments: int = 20,
        center: Vector = Vector((0.0, 0.0, 0.0)),
        mat_fn: Optional[Callable[[int, float], str]] = None,
        default_mat: str = "bronce_campana",
        smooth: bool = True,
        flute_fn: Optional[Callable[[int, float], float]] = None,
        cap_bottom: bool = True,
        cap_top: bool = True,
    ) -> List[List]:
        """Revolve a (radius, z) profile around local Z axis."""
        segs = max(4, int(segments))
        rings: List[List] = []
        for idx, (rad, z) in enumerate(profile):
            ring = []
            for j in range(segs):
                th = (2.0 * math.pi * j) / segs
                rmod = 1.0 if flute_fn is None else float(flute_fn(idx, th))
                r = max(0.0005, float(rad) * rmod)
                ring.append(self.new_vert(center + Vector((math.cos(th) * r, math.sin(th) * r, z))))
            rings.append(ring)

        for i in range(len(rings) - 1):
            for j in range(segs):
                jn = (j + 1) % segs
                th_mid = (2.0 * math.pi * (j + 0.5)) / segs
                mname = default_mat if mat_fn is None else mat_fn(i, th_mid)
                self.add_face(
                    (rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]),
                    mat_name=mname,
                    smooth=smooth,
                    is_solid=True,
                )
        if cap_bottom and profile[0][0] > 0.002:
            c_bot = self.new_vert(center + Vector((0.0, 0.0, profile[0][1])))
            m0 = default_mat if mat_fn is None else mat_fn(0, 0.0)
            for j in range(segs):
                jn = (j + 1) % segs
                self.add_face((c_bot, rings[0][jn], rings[0][j]), mat_name=m0, smooth=False, is_solid=True)
        if cap_top and profile[-1][0] > 0.002:
            c_top = self.new_vert(center + Vector((0.0, 0.0, profile[-1][1])))
            m1 = default_mat if mat_fn is None else mat_fn(len(profile) - 2, 0.0)
            for j in range(segs):
                jn = (j + 1) % segs
                self.add_face((c_top, rings[-1][j], rings[-1][jn]), mat_name=m1, smooth=False, is_solid=True)
        return rings

    # --- Swept Tube along 3D Curve ---
    def add_tube(
        self,
        points: Sequence[Vector],
        radii: Sequence[float],
        radial_segments: int = 8,
        mat_fn: Optional[Callable[[int, float], str]] = None,
        default_mat: str = "oro_filigrana",
        smooth: bool = True,
        flute_fn: Optional[Callable[[int, float], float]] = None,
        scale_xy: Tuple[float, float] = (1.0, 1.0),
        cap_bottom: bool = True,
        cap_top: bool = True,
        closed: bool = False,
    ) -> List[List]:
        frames = bishop_frames(points)
        n_rings = len(points)
        segs = max(3, int(radial_segments))
        sx, sy = float(scale_xy[0]), float(scale_xy[1])
        rings: List[List] = []
        for i, (pt, rad, (_t, nv, bv)) in enumerate(zip(points, radii, frames)):
            ring = []
            for j in range(segs):
                th = (2.0 * math.pi * j) / segs
                rm = 1.0 if flute_fn is None else float(flute_fn(i, th))
                r = max(0.002, float(rad) * rm)
                pos = pt + (nv * (math.cos(th) * sx) + bv * (math.sin(th) * sy)) * r
                ring.append(self.new_vert(pos))
            rings.append(ring)

        n_spans = n_rings if closed else (n_rings - 1)
        for i in range(n_spans):
            inext = (i + 1) % n_rings
            for j in range(segs):
                jn = (j + 1) % segs
                th_mid = (2.0 * math.pi * (j + 0.5)) / segs
                mname = default_mat if mat_fn is None else mat_fn(i, th_mid)
                self.add_face(
                    (rings[i][j], rings[i][jn], rings[inext][jn], rings[inext][j]),
                    mat_name=mname,
                    smooth=smooth,
                    is_solid=True,
                )
        if not closed and cap_bottom and radii[0] > 0.002:
            m0 = default_mat if mat_fn is None else mat_fn(0, 0.0)
            c0 = self.new_vert(points[0])
            for j in range(segs):
                jn = (j + 1) % segs
                self.add_face((c0, rings[0][jn], rings[0][j]), mat_name=m0, smooth=False, is_solid=True)
        if not closed and cap_top and radii[-1] > 0.002:
            m1 = default_mat if mat_fn is None else mat_fn(max(0, n_rings - 2), 0.0)
            c1 = self.new_vert(points[-1])
            for j in range(segs):
                jn = (j + 1) % segs
                self.add_face((c1, rings[-1][j], rings[-1][jn]), mat_name=m1, smooth=False, is_solid=True)
        return rings

    # --- Torus Ring in arbitrary plane ---
    def add_torus(
        self,
        center: Vector,
        major_r: float,
        minor_rx: float,
        minor_ry: Optional[float] = None,
        axis: str = "Y",
        major_segs: int = 36,
        minor_segs: int = 8,
        mat_name: str = "oro_filigrana",
        smooth: bool = True,
        rot_euler: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    ) -> None:
        mry = minor_rx if minor_ry is None else minor_ry
        rot_m = Euler(rot_euler, "XYZ").to_matrix()
        rings: List[List] = []
        for i in range(major_segs):
            a = (2.0 * math.pi * i) / major_segs
            ca, sa = math.cos(a), math.sin(a)
            ring = []
            for j in range(minor_segs):
                b = (2.0 * math.pi * j) / minor_segs
                cb, sb = math.cos(b), math.sin(b)
                r_loc = major_r + minor_rx * cb
                if axis == "Y":
                    # Ring lies in XZ plane (normal along Y -> faces glTF +Z!)
                    p = Vector((r_loc * ca, mry * sb, r_loc * sa))
                elif axis == "X":
                    p = Vector((mry * sb, r_loc * ca, r_loc * sa))
                else:
                    p = Vector((r_loc * ca, r_loc * sa, mry * sb))
                ring.append(self.new_vert(center + (rot_m @ p)))
            rings.append(ring)

        for i in range(major_segs):
            inext = (i + 1) % major_segs
            for j in range(minor_segs):
                jn = (j + 1) % minor_segs
                self.add_face(
                    (rings[i][j], rings[inext][j], rings[inext][jn], rings[i][jn]),
                    mat_name=mat_name,
                    smooth=smooth,
                    is_solid=True,
                )

    # --- Molded/Beveled Box ---
    def add_box(
        self,
        center: Sequence[float],
        size: Sequence[float],
        mat_name: str,
        rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        bevel: float = 0.0,
        smooth: bool = False,
    ) -> None:
        sx, sy, sz = float(size[0]), float(size[1]), float(size[2])
        if sx <= 1e-5 or sy <= 1e-5 or sz <= 1e-5:
            return
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
        c_vec = Vector(center)
        rot_m = Euler(rot, "XYZ").to_matrix()

        if bevel > 1e-4:
            b = min(bevel, hx * 0.32, hy * 0.32, hz * 0.32)
            # Clean chamfered top/bottom prism (octagon profile extruded with chamfered caps)
            profile = [
                (-hx + b, -hy), (hx - b, -hy), (hx, -hy + b), (hx, hy - b),
                (hx - b, hy), (-hx + b, hy), (-hx, hy - b), (-hx, -hy + b),
            ]
            r_bot = [self.new_vert(c_vec + (rot_m @ Vector((x * (1.0 - 0.04), y * (1.0 - 0.04), -hz)))) for x, y in profile]
            r_lo = [self.new_vert(c_vec + (rot_m @ Vector((x, y, -hz + b)))) for x, y in profile]
            r_hi = [self.new_vert(c_vec + (rot_m @ Vector((x, y, hz - b)))) for x, y in profile]
            r_top = [self.new_vert(c_vec + (rot_m @ Vector((x * (1.0 - 0.04), y * (1.0 - 0.04), hz)))) for x, y in profile]
            n = len(profile)
            for ring_a, ring_b in ((r_bot, r_lo), (r_lo, r_hi), (r_hi, r_top)):
                for i in range(n):
                    inext = (i + 1) % n
                    self.add_face((ring_a[i], ring_a[inext], ring_b[inext], ring_b[i]), mat_name=mat_name, smooth=smooth)
            c0 = self.new_vert(c_vec + (rot_m @ Vector((0.0, 0.0, -hz))))
            c1 = self.new_vert(c_vec + (rot_m @ Vector((0.0, 0.0, hz))))
            for i in range(n):
                inext = (i + 1) % n
                self.add_face((c0, r_bot[inext], r_bot[i]), mat_name=mat_name, smooth=False)
                self.add_face((c1, r_top[i], r_top[inext]), mat_name=mat_name, smooth=False)
            return

        corners = [
            Vector((-hx, -hy, -hz)), Vector((hx, -hy, -hz)), Vector((hx, hy, -hz)), Vector((-hx, hy, -hz)),
            Vector((-hx, -hy, hz)), Vector((hx, -hy, hz)), Vector((hx, hy, hz)), Vector((-hx, hy, hz)),
        ]
        vs = [self.new_vert(c_vec + (rot_m @ p)) for p in corners]
        quads = [
            (0, 3, 2, 1), (4, 5, 6, 7),
            (0, 1, 5, 4), (2, 3, 7, 6),
            (1, 2, 6, 5), (3, 0, 4, 7),
        ]
        for q in quads:
            self.add_face((vs[q[0]], vs[q[1]], vs[q[2]], vs[q[3]]), mat_name=mat_name, smooth=smooth)

    # --- Sculpted Ellipsoid / Organic Pillow ---
    def add_ellipsoid(
        self,
        center: Vector,
        radii: Tuple[float, float, float],
        rot_euler: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        subdiv: int = 1,
        displace_fn: Optional[Callable[[Vector], float]] = None,
        mat_fn: Optional[Callable[[Vector, Vector], str]] = None,
        default_mat: str = "oro_filigrana",
        smooth: bool = True,
        tint_fn: Optional[Callable[[Vector], Tuple[float, float, float]]] = None,
    ) -> None:
        uverts, tfaces = geodesic_sphere(subdiv)
        rot_m = Euler(rot_euler, "XYZ").to_matrix()
        rx, ry, rz = float(radii[0]), float(radii[1]), float(radii[2])
        wpts: List[Vector] = []
        bvs: List = []
        for u in uverts:
            s = 1.0 if displace_fn is None else max(0.28, float(displace_fn(u)))
            loc = Vector((u.x * rx * s, u.y * ry * s, u.z * rz * s))
            w = center + (rot_m @ loc)
            wpts.append(w)
            t = None if tint_fn is None else tint_fn(rot_m @ u)
            bvs.append(self.new_vert(w, tint=t))
        for i0, i1, i2 in tfaces:
            p0, p1, p2 = wpts[i0], wpts[i1], wpts[i2]
            fc = (p0 + p1 + p2) / 3.0
            fn = (p1 - p0).cross(p2 - p0)
            fn_u = fn.normalized() if fn.length > 1e-8 else Vector((0.0, 0.0, 1.0))
            mname = default_mat if mat_fn is None else mat_fn(fc, fn_u)
            self.add_face((bvs[i0], bvs[i1], bvs[i2]), mat_name=mname, smooth=smooth, is_solid=True)

    # --- Double-sided Sculpted Leaf / Petal / Fin Blade ---
    def add_curved_blade(
        self,
        origin: Vector,
        forward: Vector,
        up: Vector,
        length: float,
        max_width: float,
        arch_up: float,
        tip_drop: float,
        mat_name: str,
        steps: int = 5,
        width_profile: Optional[Callable[[float], float]] = None,
        cup_depth: float = 0.06,
        twist_rad: float = 0.0,
    ) -> None:
        fwd = forward.normalized()
        lat0 = fwd.cross(up)
        if lat0.length < 1e-5:
            lat0 = fwd.cross(Vector((1.0, 0.0, 0.0)))
        lat0 = lat0.normalized()
        up0 = lat0.cross(fwd).normalized()

        prev = None
        for i in range(steps):
            t = i / max(1, steps - 1)
            if width_profile is None:
                wf = math.sin(math.pi * (0.08 + 0.90 * t)) ** 0.65
            else:
                wf = max(0.0, float(width_profile(t)))
            hw = max(0.003, max_width * 0.5 * wf)
            ang = twist_rad * t
            lat = rotate_axis_angle(lat0, fwd, ang)
            upl = rotate_axis_angle(up0, fwd, ang)
            spine = origin + fwd * (length * t) + up0 * (arch_up * math.sin(t * math.pi) - tip_drop * (t ** 2.1))

            v_l = self.new_vert(spine - lat * hw + upl * (cup_depth * hw))
            v_c = self.new_vert(spine - upl * (cup_depth * hw * 0.45))
            v_r = self.new_vert(spine + lat * hw + upl * (cup_depth * hw))
            if prev is not None:
                pl, pc, pr = prev
                self.add_face((pl, pc, v_c, v_l), mat_name=mat_name, smooth=True, is_solid=False, up_hint=upl)
                self.add_face((pc, pr, v_r, v_c), mat_name=mat_name, smooth=True, is_solid=False, up_hint=upl)
            prev = (v_l, v_c, v_r)

    # --- Finalize Mesh Object ---
    def finalize(
        self,
        materials_map: Dict[str, object],
        center_xy: bool = True,
        ground_z: float = 0.0,
    ) -> Tuple[object, Dict[str, object]]:
        if len(self.bm.verts) == 0 or len(self.bm.faces) == 0:
            raise RuntimeError(f"Asset {self.asset_id!r} produced empty geometry")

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

        valid_solids = [f for f in self.solid_faces if getattr(f, "is_valid", True)]
        if valid_solids:
            bmesh.ops.recalc_face_normals(self.bm, faces=valid_solids)
        self.bm.normal_update()
        for f, hint in self.open_faces:
            if getattr(f, "is_valid", True) and f.normal.dot(hint) < 0.0:
                f.normal_flip()
        self.bm.normal_update()

        coords = [(v.co.x, v.co.y, v.co.z) for v in self.bm.verts]
        has_tints = bool(self.vert_tints)
        tints = [self.vert_tints.get(id(v), (1.0, 1.0, 1.0)) for v in self.bm.verts] if has_tints else None
        bbox_m = compute_gltf_bbox(coords)

        mesh = bpy.data.meshes.new(name=self.asset_id)
        self.bm.to_mesh(mesh)
        self.bm.free()
        mesh.update()

        if tints is not None and hasattr(mesh, "color_attributes"):
            ft = mesh.color_attributes.new(name="foliage_tint", type="FLOAT_COLOR", domain="POINT")
            flat: List[float] = []
            for r, g, b in tints:
                flat.extend((r, g, b, 1.0))
            ft.data.foreach_set("color", flat)

        for mname in self.material_names:
            if mname not in materials_map:
                raise KeyError(f"Missing material {mname!r} for {self.asset_id!r}")
            mesh.materials.append(materials_map[mname])

        mesh.calc_loop_triangles()
        obj = bpy.data.objects.new(name=self.asset_id, object_data=mesh)
        obj.location = (0.0, 0.0, 0.0)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)

        col = bpy.data.collections.new(name=self.asset_id)
        bpy.context.scene.collection.children.link(col)
        col.objects.link(obj)

        stats = {
            "vertices": len(mesh.vertices),
            "triangles": len(mesh.loop_triangles),
            "bbox_m": bbox_m,
            "materials": list(self.material_names),
        }
        return obj, stats
