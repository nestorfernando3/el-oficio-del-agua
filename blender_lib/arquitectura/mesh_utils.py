"""Kit de modelado arquitectónico puro en `bmesh` + `mathutils` (sin `bpy.ops` de UI).

Genera geometría sólida (manifold con espesor real), normales consistentes hacia afuera,
UVs triplanares (1 unidad UV = 1 metro) y sombreado explícito por cara (`face.smooth`),
manteniendo compatibilidad total entre Blender 3.6 LTS y 4.x.
"""

from __future__ import annotations

import math
import random
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

import bmesh
from mathutils import Euler, Matrix, Vector

from palette import get_or_create_material


def _make_xform(
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> Matrix:
    """Construye matriz 4x4 de traslación + rotación XYZ."""
    t_mat = Matrix.Translation(Vector(center))
    if rot == (0.0, 0.0, 0.0):
        return t_mat
    r_mat = Euler(rot, "XYZ").to_matrix().to_4x4()
    return t_mat @ r_mat


def _poly_area_2d(pts: Sequence[Tuple[float, float]]) -> float:
    """Área con signo de un polígono 2D (>0 si CCW)."""
    area = 0.0
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        area += x0 * y1 - x1 * y0
    return 0.5 * area


class AssetBuilder:
    """Constructor incremental de un activo 3D sobre un único `BMesh` multimaterial."""

    def __init__(self, bpy_mod, asset_id: str) -> None:
        self.bpy = bpy_mod
        self.asset_id = asset_id
        self.bm = bmesh.new()
        self._mat_index: Dict[str, int] = {}
        self._mat_keys: List[str] = []
        self._mat_objects: List[object] = []

    def mat(self, key: str) -> int:
        """Devuelve el índice de slot del material, creándolo bajo demanda."""
        if key not in self._mat_index:
            idx = len(self._mat_objects)
            self._mat_index[key] = idx
            self._mat_keys.append(key)
            self._mat_objects.append(get_or_create_material(self.bpy, key))
        return self._mat_index[key]

    @property
    def material_names(self) -> List[str]:
        return [f"mat_{k}" for k in self._mat_keys]

    def _new_verts(self, coords: Iterable[Vector], xform: Optional[Matrix] = None) -> List[object]:
        if xform is None:
            return [self.bm.verts.new(p) for p in coords]
        return [self.bm.verts.new(xform @ p) for p in coords]

    def _safe_face(self, verts: Sequence[object], mat_idx: int, smooth: bool = False):
        cleaned: List[object] = []
        seen = set()
        for v in verts:
            vid = id(v)
            if vid not in seen:
                seen.add(vid)
                cleaned.append(v)
        if len(cleaned) < 3:
            return None
        try:
            f = self.bm.faces.new(cleaned)
        except ValueError:
            return None
        f.material_index = mat_idx
        f.smooth = smooth
        return f

    # ------------------------------------------------------------------
    # Primitivas arquitectónicas con biseles y perfiles sólidos
    # ------------------------------------------------------------------

    def add_box(
        self,
        center: Tuple[float, float, float],
        size: Tuple[float, float, float],
        mat_key: str,
        rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        bevel: float = 0.0,
        bevel_axis: str = "full",
        smooth: bool = False,
    ) -> None:
        """Agrega una caja sólida con opción de biselado puro-matemático.

        bevel_axis:
          - 'full': biselado en las 12 aristas (24 vértices, aspecto tallado)
          - 'z': sección octagonal en XY extruida en Z (ideal para pilares/horcones)
          - 'x': sección octagonal en YZ extruida en X (ideal para vigas/tablones X)
          - 'y': sección octagonal en XZ extruida en Y (ideal para vigas/barandas Y)
        """
        sx, sy, sz = (float(size[0]), float(size[1]), float(size[2]))
        if sx <= 1e-6 or sy <= 1e-6 or sz <= 1e-6:
            return
        mat_idx = self.mat(mat_key)
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5

        if bevel > 1e-5:
            if bevel_axis == "z":
                b = min(bevel, hx * 0.38, hy * 0.38)
                prof = [
                    (-hx + b, -hy), (hx - b, -hy), (hx, -hy + b), (hx, hy - b),
                    (hx - b, hy), (-hx + b, hy), (-hx, hy - b), (-hx, -hy + b),
                ]
                self.add_prism(prof, sz, mat_key, plane="XY", center=center, rot=rot, smooth=smooth)
                return
            if bevel_axis == "x":
                b = min(bevel, hy * 0.38, hz * 0.38)
                prof = [
                    (-hy + b, -hz), (hy - b, -hz), (hy, -hz + b), (hy, hz - b),
                    (hy - b, hz), (-hy + b, hz), (-hy, hz - b), (-hy, -hz + b),
                ]
                self.add_prism(prof, sx, mat_key, plane="YZ", center=center, rot=rot, smooth=smooth)
                return
            if bevel_axis == "y":
                b = min(bevel, hx * 0.38, hz * 0.38)
                prof = [
                    (-hx + b, -hz), (hx - b, -hz), (hx, -hz + b), (hx, hz - b),
                    (hx - b, hz), (-hx + b, hz), (-hx, hz - b), (-hx, -hz + b),
                ]
                self.add_prism(prof, sy, mat_key, plane="XZ", center=center, rot=rot, smooth=smooth)
                return
            if bevel_axis == "full":
                self._add_full_chamfer_box(center, (sx, sy, sz), mat_idx, rot, bevel, smooth)
                return

        xform = _make_xform(center, rot)
        pts = [
            Vector((-hx, -hy, -hz)),  # 0
            Vector((hx, -hy, -hz)),   # 1
            Vector((hx, hy, -hz)),    # 2
            Vector((-hx, hy, -hz)),   # 3
            Vector((-hx, -hy, hz)),   # 4
            Vector((hx, -hy, hz)),    # 5
            Vector((hx, hy, hz)),     # 6
            Vector((-hx, hy, hz)),    # 7
        ]
        v = self._new_verts(pts, xform)
        quads = [
            (0, 3, 2, 1),  # -Z
            (4, 5, 6, 7),  # +Z
            (0, 1, 5, 4),  # -Y
            (2, 3, 7, 6),  # +Y
            (1, 2, 6, 5),  # +X
            (3, 0, 4, 7),  # -X
        ]
        for q in quads:
            self._safe_face([v[i] for i in q], mat_idx, smooth=smooth)

    def _add_full_chamfer_box(
        self,
        center: Tuple[float, float, float],
        size: Tuple[float, float, float],
        mat_idx: int,
        rot: Tuple[float, float, float],
        bevel: float,
        smooth: bool,
    ) -> None:
        """Caja biselada en todas sus aristas (32 vértices -> 3 niveles en Z + octágonos)."""
        hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        b = min(bevel, hx * 0.34, hy * 0.34, hz * 0.34)
        if b <= 1e-5:
            return
        xform = _make_xform(center, rot)

        # 4 anillos de 8 vértices a Z = -hz, -hz+b, hz-b, hz
        def oct_ring(rx: float, ry: float, ch: float, z: float) -> List[Vector]:
            return [
                Vector((-rx + ch, -ry, z)),
                Vector((rx - ch, -ry, z)),
                Vector((rx, -ry + ch, z)),
                Vector((rx, ry - ch, z)),
                Vector((rx - ch, ry, z)),
                Vector((-rx + ch, ry, z)),
                Vector((-rx, ry - ch, z)),
                Vector((-rx, -ry + ch, z)),
            ]

        r0 = self._new_verts(oct_ring(hx - b, hy - b, b * 0.35, -hz), xform)
        r1 = self._new_verts(oct_ring(hx, hy, b, -hz + b), xform)
        r2 = self._new_verts(oct_ring(hx, hy, b, hz - b), xform)
        r3 = self._new_verts(oct_ring(hx - b, hy - b, b * 0.35, hz), xform)

        # Tapa inferior (-Z) y tapa superior (+Z)
        self._safe_face(list(reversed(r0)), mat_idx, smooth=False)
        self._safe_face(r3, mat_idx, smooth=False)

        for lo, hi in ((r0, r1), (r1, r2), (r2, r3)):
            for i in range(8):
                j = (i + 1) % 8
                self._safe_face([lo[i], lo[j], hi[j], hi[i]], mat_idx, smooth=smooth)

    def add_prism(
        self,
        profile_2d: Sequence[Tuple[float, float]],
        depth: float,
        mat_key: str,
        plane: str = "XY",
        center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        smooth: bool = False,
        cap: bool = True,
    ) -> None:
        """Extruye un polígono 2D sólido simétricamente a lo largo del eje perpendicular."""
        if len(profile_2d) < 3 or depth <= 1e-6:
            return
        pts = list(profile_2d)
        if _poly_area_2d(pts) < 0.0:
            pts.reverse()

        mat_idx = self.mat(mat_key)
        hd = float(depth) * 0.5
        xform = _make_xform(center, rot)

        def to_vec(u: float, v: float, w: float) -> Vector:
            if plane == "XY":
                return Vector((u, v, w))
            if plane == "XZ":
                return Vector((u, -w, v))  # derecho-mano: +U=X, +V=Z, +W=-Y
            if plane == "YZ":
                return Vector((w, u, v))   # derecho-mano: +U=Y, +V=Z, +W=X
            raise ValueError(f"Plano desconocido: {plane!r}")

        back_v = self._new_verts([to_vec(u, v, -hd) for u, v in pts], xform)
        front_v = self._new_verts([to_vec(u, v, hd) for u, v in pts], xform)

        n = len(pts)
        for i in range(n):
            j = (i + 1) % n
            self._safe_face([back_v[i], back_v[j], front_v[j], front_v[i]], mat_idx, smooth=smooth)

        if cap:
            self._safe_face(list(reversed(back_v)), mat_idx, smooth=False)
            self._safe_face(front_v, mat_idx, smooth=False)

    def add_cylinder(
        self,
        center: Tuple[float, float, float],
        r_bot: float,
        r_top: float,
        height: float,
        segments: int,
        mat_key: str,
        rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        smooth: bool = True,
        cap_bot: bool = True,
        cap_top: bool = True,
    ) -> None:
        """Cilindro o tronco de cono sólido con tapas planas y costado suave opcional."""
        seg = max(3, int(segments))
        hh = float(height) * 0.5
        self.add_lathe(
            profile_rz=[(max(0.0, r_bot), -hh), (max(0.0, r_top), hh)],
            segments=seg,
            mat_key=mat_key,
            center=center,
            rot=rot,
            smooth=smooth,
            cap_bot=cap_bot,
            cap_top=cap_top,
        )

    def add_lathe(
        self,
        profile_rz: Sequence[Tuple[float, float]],
        segments: int,
        mat_key: str,
        center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        smooth: bool = True,
        cap_bot: bool = True,
        cap_top: bool = True,
    ) -> None:
        """Superficie de revolución alrededor del eje Z local a partir de pares (radio, z)."""
        if len(profile_rz) < 2:
            return
        seg = max(4, int(segments))
        mat_idx = self.mat(mat_key)
        xform = _make_xform(center, rot)

        is_closed_loop = (
            len(profile_rz) >= 3
            and abs(float(profile_rz[0][0]) - float(profile_rz[-1][0])) < 1e-6
            and abs(float(profile_rz[0][1]) - float(profile_rz[-1][1])) < 1e-6
            and float(profile_rz[0][0]) > 1e-5
        )
        effective_profile = profile_rz[:-1] if is_closed_loop else profile_rz

        rings: List[Tuple[bool, List[object]]] = []
        for r, z in effective_profile:
            rf = max(0.0, float(r))
            zf = float(z)
            if rf <= 1e-5:
                pole = self._new_verts([Vector((0.0, 0.0, zf))], xform)
                rings.append((True, pole))
            else:
                pts = [
                    Vector((rf * math.cos(2.0 * math.pi * i / seg), rf * math.sin(2.0 * math.pi * i / seg), zf))
                    for i in range(seg)
                ]
                rings.append((False, self._new_verts(pts, xform)))

        if is_closed_loop:
            rings.append(rings[0])

        for k in range(len(rings) - 1):
            p0, v0 = rings[k]
            p1, v1 = rings[k + 1]
            if p0 and p1:
                continue
            if p0 and not p1:
                pole = v0[0]
                for i in range(seg):
                    j = (i + 1) % seg
                    self._safe_face([pole, v1[j], v1[i]], mat_idx, smooth=smooth)
            elif not p0 and p1:
                pole = v1[0]
                for i in range(seg):
                    j = (i + 1) % seg
                    self._safe_face([v0[i], v0[j], pole], mat_idx, smooth=smooth)
            else:
                for i in range(seg):
                    j = (i + 1) % seg
                    self._safe_face([v0[i], v0[j], v1[j], v1[i]], mat_idx, smooth=smooth)

        if cap_bot and not rings[0][0]:
            self._safe_face(list(reversed(rings[0][1])), mat_idx, smooth=False)
        if cap_top and not rings[-1][0]:
            self._safe_face(rings[-1][1], mat_idx, smooth=False)

    def add_sphere_ellipsoid(
        self,
        center: Tuple[float, float, float],
        radii: Tuple[float, float, float],
        mat_key: str,
        u_seg: int = 10,
        v_seg: int = 6,
        rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        smooth: bool = True,
    ) -> None:
        """Elipsoide ligero para frutas, pomos de bronce y remates."""
        rx, ry, rz = (float(radii[0]), float(radii[1]), float(radii[2]))
        u_n = max(5, int(u_seg))
        v_n = max(3, int(v_seg))
        mat_idx = self.mat(mat_key)
        xform = _make_xform(center, rot)

        south = self._new_verts([Vector((0.0, 0.0, -rz))], xform)[0]
        north = self._new_verts([Vector((0.0, 0.0, rz))], xform)[0]
        rings: List[List[object]] = []
        for iv in range(1, v_n):
            phi = -math.pi * 0.5 + math.pi * iv / v_n
            cp, sp = math.cos(phi), math.sin(phi)
            pts = [
                Vector((rx * cp * math.cos(2.0 * math.pi * iu / u_n),
                        ry * cp * math.sin(2.0 * math.pi * iu / u_n),
                        rz * sp))
                for iu in range(u_n)
            ]
            rings.append(self._new_verts(pts, xform))

        for iu in range(u_n):
            ju = (iu + 1) % u_n
            self._safe_face([south, rings[0][ju], rings[0][iu]], mat_idx, smooth=smooth)
            self._safe_face([rings[-1][iu], rings[-1][ju], north], mat_idx, smooth=smooth)

        for r_idx in range(len(rings) - 1):
            r_lo, r_hi = rings[r_idx], rings[r_idx + 1]
            for iu in range(u_n):
                ju = (iu + 1) % u_n
                self._safe_face([r_lo[iu], r_lo[ju], r_hi[ju], r_hi[iu]], mat_idx, smooth=smooth)

    def add_arch_voussoirs(
        self,
        center: Tuple[float, float, float],
        inner_r: float,
        outer_r: float,
        depth: float,
        start_deg: float,
        end_deg: float,
        count: int,
        mat_keys: Sequence[str],
        plane: str = "XZ",
        gap_deg: float = 0.6,
        keystone_extra_r: float = 0.045,
        keystone_extra_d: float = 0.03,
        rot: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    ) -> None:
        """Arco de mampostería formado por dovelas trapezoidales independientes y clave saliente."""
        n = max(3, int(count))
        span = float(end_deg) - float(start_deg)
        step = span / n
        mid_idx = n // 2
        xform = _make_xform(center, rot)

        for i in range(n):
            a0 = math.radians(start_deg + i * step + gap_deg * 0.5)
            a1 = math.radians(start_deg + (i + 1) * step - gap_deg * 0.5)
            is_key = (i == mid_idx)
            r_in = inner_r - (0.012 if is_key else 0.0)
            r_out = outer_r + (keystone_extra_r if is_key else 0.0)
            d_i = depth + (keystone_extra_d if is_key else 0.0)
            prof = [
                (r_in * math.cos(a0), r_in * math.sin(a0)),
                (r_out * math.cos(a0), r_out * math.sin(a0)),
                (r_out * math.cos(a1), r_out * math.sin(a1)),
                (r_in * math.cos(a1), r_in * math.sin(a1)),
            ]
            # Aplicar transformación global en vez de doble rotación
            mkey = mat_keys[i % len(mat_keys)]
            hd = d_i * 0.5
            mat_idx = self.mat(mkey)
            if _poly_area_2d(prof) < 0.0:
                prof.reverse()

            def to_vec(u: float, v: float, w: float) -> Vector:
                if plane == "XZ":
                    return Vector((u, -w, v))
                if plane == "YZ":
                    return Vector((w, u, v))
                return Vector((u, v, w))

            bv = self._new_verts([to_vec(u, v, -hd) for u, v in prof], xform)
            fv = self._new_verts([to_vec(u, v, hd) for u, v in prof], xform)
            for k in range(4):
                kn = (k + 1) % 4
                self._safe_face([bv[k], bv[kn], fv[kn], fv[k]], mat_idx, smooth=False)
            self._safe_face(list(reversed(bv)), mat_idx, smooth=False)
            self._safe_face(fv, mat_idx, smooth=False)

    def add_tube_path(
        self,
        points: Sequence[Tuple[float, float, float]],
        radius: float,
        segments: int,
        mat_key: str,
        smooth: bool = True,
        cap_ends: bool = True,
        radius_profile: Optional[Sequence[float]] = None,
    ) -> None:
        """Barre una sección circular sólida a lo largo de una polilínea 3D (cuerdas, hierros, asas)."""
        if len(points) < 2:
            return
        pts = [Vector(p) for p in points]
        seg = max(4, int(segments))
        mat_idx = self.mat(mat_key)

        # Marco de transporte paralelo inicial
        t0 = (pts[1] - pts[0])
        if t0.length < 1e-6:
            return
        t_prev = t0.normalized()
        ref = Vector((0.0, 0.0, 1.0)) if abs(t_prev.z) < 0.9 else Vector((1.0, 0.0, 0.0))
        n_vec = t_prev.cross(ref).normalized()
        b_vec = t_prev.cross(n_vec).normalized()

        rings: List[List[object]] = []
        for idx, p in enumerate(pts):
            if idx == 0:
                tang = (pts[1] - pts[0]).normalized()
            elif idx == len(pts) - 1:
                tang = (pts[-1] - pts[-2]).normalized()
            else:
                v_a = (pts[idx] - pts[idx - 1]).normalized()
                v_b = (pts[idx + 1] - pts[idx]).normalized()
                tang = v_a + v_b
                tang = tang.normalized() if tang.length > 1e-5 else v_b

            # Re-ortogonalizar normal con transporte paralelo
            proj = n_vec - tang * n_vec.dot(tang)
            if proj.length > 1e-5:
                n_vec = proj.normalized()
            else:
                alt = Vector((0.0, 0.0, 1.0)) if abs(tang.z) < 0.9 else Vector((1.0, 0.0, 0.0))
                n_vec = tang.cross(alt).normalized()
            b_vec = tang.cross(n_vec).normalized()

            r_i = radius_profile[idx] if radius_profile is not None else radius
            ring_coords = [
                p + (n_vec * math.cos(2.0 * math.pi * k / seg) + b_vec * math.sin(2.0 * math.pi * k / seg)) * r_i
                for k in range(seg)
            ]
            rings.append(self._new_verts(ring_coords))

        for r_i in range(len(rings) - 1):
            lo, hi = rings[r_i], rings[r_i + 1]
            for k in range(seg):
                kn = (k + 1) % seg
                self._safe_face([lo[k], lo[kn], hi[kn], hi[k]], mat_idx, smooth=smooth)

        if cap_ends:
            self._safe_face(list(reversed(rings[0])), mat_idx, smooth=False)
            self._safe_face(rings[-1], mat_idx, smooth=False)

    def add_thick_sheet(
        self,
        grid_pts: Sequence[Sequence[Tuple[float, float, float]]],
        thickness: float,
        mat_key: str,
        smooth: bool = True,
    ) -> None:
        """Convierte una malla 2D de puntos 3D en una lámina sólida con espesor y cantos cerrados."""
        rows = len(grid_pts)
        if rows < 2:
            return
        cols = len(grid_pts[0])
        if cols < 2:
            return
        pts = [[Vector(p) for p in row] for row in grid_pts]
        mat_idx = self.mat(mat_key)
        ht = float(thickness) * 0.5

        # Estimación de normal por vértice
        normals: List[List[Vector]] = []
        for r in range(rows):
            n_row: List[Vector] = []
            for c in range(cols):
                r0, r1 = max(0, r - 1), min(rows - 1, r + 1)
                c0, c1 = max(0, c - 1), min(cols - 1, c + 1)
                du = pts[r][c1] - pts[r][c0]
                dv = pts[r1][c] - pts[r0][c]
                nrm = du.cross(dv)
                if nrm.length < 1e-6:
                    nrm = Vector((0.0, 0.0, 1.0))
                else:
                    nrm.normalize()
                n_row.append(nrm)
            normals.append(n_row)

        top_v = [
            self._new_verts([pts[r][c] + normals[r][c] * ht for c in range(cols)])
            for r in range(rows)
        ]
        bot_v = [
            self._new_verts([pts[r][c] - normals[r][c] * ht for c in range(cols)])
            for r in range(rows)
        ]

        # Caras frontal y posterior
        for r in range(rows - 1):
            for c in range(cols - 1):
                self._safe_face(
                    [top_v[r][c], top_v[r][c + 1], top_v[r + 1][c + 1], top_v[r + 1][c]],
                    mat_idx,
                    smooth=smooth,
                )
                self._safe_face(
                    [bot_v[r][c], bot_v[r + 1][c], bot_v[r + 1][c + 1], bot_v[r][c + 1]],
                    mat_idx,
                    smooth=smooth,
                )

        # Bordes perimetrales cerrados
        for c in range(cols - 1):
            self._safe_face([top_v[0][c], bot_v[0][c], bot_v[0][c + 1], top_v[0][c + 1]], mat_idx, smooth=False)
            self._safe_face([top_v[-1][c], top_v[-1][c + 1], bot_v[-1][c + 1], bot_v[-1][c]], mat_idx, smooth=False)
        for r in range(rows - 1):
            self._safe_face([top_v[r][0], top_v[r + 1][0], bot_v[r + 1][0], bot_v[r][0]], mat_idx, smooth=False)
            self._safe_face([top_v[r][-1], bot_v[r][-1], bot_v[r + 1][-1], top_v[r + 1][-1]], mat_idx, smooth=False)

    def add_barrel_tile_slope(
        self,
        ridge_center: Tuple[float, float, float],
        width_x: float,
        slope_len: float,
        pitch_rad: float,
        side_sign: float,
        cols: int,
        courses: int,
        mat_keys: Sequence[str],
        under_mat_key: str = "madera_cedro",
        tile_h: float = 0.068,
        seed: int = 11,
    ) -> None:
        """Construye un faldón de cubierta con tablero base e hiladas reales de teja criolla.

        side_sign: -1.0 cae hacia el frente (-Y Blender / +Z glTF), +1.0 hacia atrás (+Y Blender).
        """
        rng = random.Random(seed)
        cp, sp = math.cos(pitch_rad), math.sin(pitch_rad)
        rx0, ry0, rz0 = ridge_center

        # Dirección descendente del faldón y normal superior
        d_vec = Vector((0.0, side_sign * cp, -sp))
        n_vec = Vector((0.0, side_sign * sp, cp))

        # 1. Tablero de base bajo teja (da volumen, evita luz filtrada y aporta alero de madera)
        mid = Vector((rx0, ry0, rz0)) + d_vec * (slope_len * 0.5) - n_vec * 0.032
        rot_x = -side_sign * pitch_rad
        self.add_box(
            center=(mid.x, mid.y, mid.z),
            size=(width_x, slope_len, 0.065),
            mat_key=under_mat_key,
            rot=(rot_x, 0.0, 0.0),
            bevel=0.0,
        )

        # 2. Hiladas de tejas criollas abovedadas (perfil trapezoidal de 3 facetas + solape real)
        col_w = width_x / max(1, cols)
        course_len = slope_len / max(1, courses)
        half_t = col_w * 0.36  # deja canales de sombra entre tejas

        for ci in range(cols):
            cx = rx0 - width_x * 0.5 + (ci + 0.5) * col_w
            for ri in range(courses):
                s0 = ri * course_len
                s1 = min(slope_len + 0.04, (ri + 1) * course_len + 0.035)
                # Ligero escalonado de solape (la teja superior monta sobre la inferior)
                lift_top = 0.006
                lift_bot = 0.022
                h_loc = tile_h * (0.94 + 0.12 * rng.random())
                mkey = mat_keys[(ci * 3 + ri + rng.randint(0, 1)) % len(mat_keys)]
                mat_idx = self.mat(mkey)

                # Perfil abovedado en sección transversal X-Normal (4 puntos formando arco sólido)
                def ring_pts(s_dist: float, base_lift: float, r_scale: float) -> List[Vector]:
                    base = Vector((cx, ry0, rz0)) + d_vec * s_dist + n_vec * base_lift
                    w = half_t * r_scale
                    h = h_loc * r_scale
                    return [
                        base + Vector((-w, 0.0, 0.0)),
                        base + Vector((-w * 0.44, 0.0, 0.0)) + n_vec * h,
                        base + Vector((w * 0.44, 0.0, 0.0)) + n_vec * h,
                        base + Vector((w, 0.0, 0.0)),
                    ]

                top_r = self._new_verts(ring_pts(s0, lift_top, 0.90))
                bot_r = self._new_verts(ring_pts(s1, lift_bot, 1.02))

                # Caras exteriores del lomo de teja (3 facetas abovedadas)
                for k in range(3):
                    if side_sign < 0:
                        self._safe_face([top_r[k], bot_r[k], bot_r[k + 1], top_r[k + 1]], mat_idx, smooth=True)
                    else:
                        self._safe_face([top_r[k], top_r[k + 1], bot_r[k + 1], bot_r[k]], mat_idx, smooth=True)
                # Base inferior y boca del alero (cierra la teja sólida)
                if side_sign < 0:
                    self._safe_face([top_r[0], top_r[3], bot_r[3], bot_r[0]], mat_idx, smooth=False)
                    self._safe_face(list(reversed(bot_r)), mat_idx, smooth=False)
                    self._safe_face(top_r, mat_idx, smooth=False)
                else:
                    self._safe_face([top_r[0], bot_r[0], bot_r[3], top_r[3]], mat_idx, smooth=False)
                    self._safe_face(bot_r, mat_idx, smooth=False)
                    self._safe_face(list(reversed(top_r)), mat_idx, smooth=False)

    # ------------------------------------------------------------------
    # UVs, validación, grounding en Z=0 y finalización a Object
    # ------------------------------------------------------------------

    def apply_box_uvs(self, scale: float = 1.0) -> None:
        """Proyección UV triplanar pura en bmesh (1 unidad UV = 1 m * scale)."""
        uv_layer = self.bm.loops.layers.uv.verify()
        inv_s = float(scale)
        for face in self.bm.faces:
            n = face.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in face.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    u, v = co.x * inv_s, co.y * inv_s
                elif ax >= ay:
                    u, v = co.y * inv_s, co.z * inv_s
                else:
                    u, v = co.x * inv_s, co.z * inv_s
                loop[uv_layer].uv = (u, v)

    def finalize(
        self,
        collection,
        ground_z: bool = True,
        uv_scale: float = 1.0,
    ) -> Tuple[object, Dict[str, object]]:
        """Limpia normales, apoya la base en Z=0, genera UVs y devuelve (obj, stats)."""
        self.bm.verts.ensure_lookup_table()
        self.bm.faces.ensure_lookup_table()

        if len(self.bm.verts) == 0 or len(self.bm.faces) == 0:
            raise RuntimeError(f"El activo {self.asset_id!r} no generó geometría.")

        # Apoyar la base exactamente en Z = 0.0
        if ground_z:
            min_z = min(v.co.z for v in self.bm.verts)
            if abs(min_z) > 1e-6:
                offset = Vector((0.0, 0.0, -min_z))
                for v in self.bm.verts:
                    v.co += offset

        # Recalcular normales hacia afuera y actualizar normales de caras
        bmesh.ops.recalc_face_normals(self.bm, faces=list(self.bm.faces))
        self.bm.normal_update()

        # Generar UVs limpias sin bpy.ops
        self.apply_box_uvs(scale=uv_scale)

        # Estadísticas y bounding box en coordenadas glTF Y-up: (x, y, z)_BL -> (x, z, -y)_glTF
        vert_count = len(self.bm.verts)
        tri_count = sum(max(1, len(f.verts) - 2) for f in self.bm.faces)

        xs = [v.co.x for v in self.bm.verts]
        ys_gltf = [v.co.z for v in self.bm.verts]
        zs_gltf = [-v.co.y for v in self.bm.verts]

        bmin = [round(min(xs), 4), round(min(ys_gltf), 4), round(min(zs_gltf), 4)]
        bmax = [round(max(xs), 4), round(max(ys_gltf), 4), round(max(zs_gltf), 4)]
        bsize = [
            round(bmax[0] - bmin[0], 4),
            round(bmax[1] - bmin[1], 4),
            round(bmax[2] - bmin[2], 4),
        ]

        mesh = self.bpy.data.meshes.new(name=f"mesh_{self.asset_id}")
        self.bm.to_mesh(mesh)
        self.bm.free()

        for mat_obj in self._mat_objects:
            mesh.materials.append(mat_obj)

        mesh.update()

        obj = self.bpy.data.objects.new(name=self.asset_id, object_data=mesh)
        obj.location = (0.0, 0.0, 0.0)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)
        collection.objects.link(obj)

        stats: Dict[str, object] = {
            "vertices": vert_count,
            "triangles": tri_count,
            "bbox_m": {"min": bmin, "max": bmax, "size": bsize},
            "materials": list(self.material_names),
        }
        return obj, stats
