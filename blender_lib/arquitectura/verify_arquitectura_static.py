#!/usr/bin/env python3
"""Auditoría estática y prueba unitaria en Python puro (SIN Blender ni `bpy`).

Valida:
  1. Sintaxis (`py_compile`) de todos los módulos en `blender_lib/arquitectura/`.
  2. Ausencia de rutas absolutas locales, datos privados, dependencias externas o APIs
     eliminadas en Blender 4.1+ (`use_auto_smooth`).
  3. Guardas de compatibilidad Blender 3.6 LTS y 4.x (Principled BSDF sockets y
     filtrado de kwargs de `export_scene.gltf` vía `get_rna_type().properties.keys()`).
  4. Parseo CLI estilo Blender (`-- --out-dir <DIR>`).
  5. Ejecución completa de TODOS los 22 constructores sobre un shim mínimo de
     `bpy`/`bmesh`/`mathutils`, verificando:
       - geometría válida (sin NaN, sin caras degeneradas, índices de material válidos),
       - base apoyada en Z=0 -> glTF Y=0 (`bbox_m.min[1] == 0.0`),
       - escalas coherentes con `oficio-del-agua/game.js` y `Direccion.md`,
       - presupuestos de triángulos equilibrados para HTML autónomo,
       - generación de `arquitectura_manifest.json` conforme al esquema acordado.
"""

from __future__ import annotations

import json
import math
import os
import py_compile
import re
import sys
import tempfile
import types
from pathlib import Path
from typing import Dict, List, Sequence, Tuple

ARCH_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ARCH_DIR))


# ---------------------------------------------------------------------------
# Shim mínimo de mathutils, bmesh y bpy para validar la geometría sin Blender
# ---------------------------------------------------------------------------

class _MockVector:
    __slots__ = ("x", "y", "z")

    def __init__(self, coords=(0.0, 0.0, 0.0)):
        if isinstance(coords, _MockVector):
            self.x, self.y, self.z = coords.x, coords.y, coords.z
        else:
            c = tuple(coords)
            self.x = float(c[0])
            self.y = float(c[1])
            self.z = float(c[2]) if len(c) > 2 else 0.0

    def copy(self):
        return _MockVector((self.x, self.y, self.z))

    def __add__(self, o):
        return _MockVector((self.x + o.x, self.y + o.y, self.z + o.z))

    def __iadd__(self, o):
        self.x += o.x
        self.y += o.y
        self.z += o.z
        return self

    def __sub__(self, o):
        return _MockVector((self.x - o.x, self.y - o.y, self.z - o.z))

    def __mul__(self, s):
        return _MockVector((self.x * s, self.y * s, self.z * s))

    __rmul__ = __mul__

    @property
    def length(self) -> float:
        return math.sqrt(self.x * self.x + self.y * self.y + self.z * self.z)

    def normalize(self):
        l = self.length
        if l > 1e-12:
            self.x /= l
            self.y /= l
            self.z /= l
        return self

    def normalized(self):
        return self.copy().normalize()

    def dot(self, o) -> float:
        return self.x * o.x + self.y * o.y + self.z * o.z

    def cross(self, o):
        return _MockVector((
            self.y * o.z - self.z * o.y,
            self.z * o.x - self.x * o.z,
            self.x * o.y - self.y * o.x,
        ))


class _MockMatrix:
    def __init__(self, rows: List[List[float]]):
        self.m = rows

    @classmethod
    def Identity(cls, n=4):
        return cls([[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)])

    @classmethod
    def Translation(cls, vec: _MockVector):
        m = cls.Identity(4)
        m.m[0][3], m.m[1][3], m.m[2][3] = vec.x, vec.y, vec.z
        return m

    def to_4x4(self):
        if len(self.m) == 4:
            return self
        return _MockMatrix([
            self.m[0] + [0.0],
            self.m[1] + [0.0],
            self.m[2] + [0.0],
            [0.0, 0.0, 0.0, 1.0],
        ])

    def __matmul__(self, other):
        if isinstance(other, _MockVector):
            r = self.m
            return _MockVector((
                r[0][0] * other.x + r[0][1] * other.y + r[0][2] * other.z + r[0][3],
                r[1][0] * other.x + r[1][1] * other.y + r[1][2] * other.z + r[1][3],
                r[2][0] * other.x + r[2][1] * other.y + r[2][2] * other.z + r[2][3],
            ))
        if isinstance(other, _MockMatrix):
            a, b = self.m, other.m
            return _MockMatrix([
                [sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)]
                for i in range(4)
            ])
        raise TypeError(type(other))


class _MockEuler:
    def __init__(self, angles, order="XYZ"):
        self.rx, self.ry, self.rz = (float(angles[0]), float(angles[1]), float(angles[2]))
        self.order = order

    def to_matrix(self):
        cx, sx = math.cos(self.rx), math.sin(self.rx)
        cy, sy = math.cos(self.ry), math.sin(self.ry)
        cz, sz = math.cos(self.rz), math.sin(self.rz)
        mx = _MockMatrix([[1, 0, 0, 0], [0, cx, -sx, 0], [0, sx, cx, 0], [0, 0, 0, 1]])
        my = _MockMatrix([[cy, 0, sy, 0], [0, 1, 0, 0], [-sy, 0, cy, 0], [0, 0, 0, 1]])
        mz = _MockMatrix([[cz, -sz, 0, 0], [sz, cz, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]])
        return mz @ my @ mx


class _MockUVVal:
    __slots__ = ("uv",)

    def __init__(self):
        self.uv = (0.0, 0.0)


class _MockLoop:
    __slots__ = ("vert", "_layers")

    def __init__(self, vert):
        self.vert = vert
        self._layers: Dict[str, _MockUVVal] = {}

    def __getitem__(self, layer_name: str):
        if layer_name not in self._layers:
            self._layers[layer_name] = _MockUVVal()
        return self._layers[layer_name]


class _MockVert:
    __slots__ = ("co",)

    def __init__(self, co: _MockVector):
        self.co = co.copy()


class _MockFace:
    __slots__ = ("verts", "loops", "material_index", "smooth", "normal")

    def __init__(self, verts: Sequence[_MockVert]):
        self.verts = list(verts)
        self.loops = [_MockLoop(v) for v in self.verts]
        self.material_index = 0
        self.smooth = False
        self.normal = _MockVector((0.0, 0.0, 1.0))

    def update_normal(self):
        v0, v1, v2 = self.verts[0].co, self.verts[1].co, self.verts[2].co
        n = (v1 - v0).cross(v2 - v0)
        self.normal = n.normalized() if n.length > 1e-9 else _MockVector((0.0, 0.0, 1.0))


class _MockList(list):
    def ensure_lookup_table(self):
        return None


class _MockVertSeq(_MockList):
    def new(self, co):
        v = _MockVert(co if isinstance(co, _MockVector) else _MockVector(co))
        self.append(v)
        return v


class _MockFaceSeq(_MockList):
    def __init__(self):
        super().__init__()
        self._seen = set()

    def new(self, verts):
        key = frozenset(id(v) for v in verts)
        if len(key) < 3 or key in self._seen:
            raise ValueError("duplicate or degenerate face")
        self._seen.add(key)
        f = _MockFace(verts)
        f.update_normal()
        self.append(f)
        return f


class _MockBMesh:
    def __init__(self):
        self.verts = _MockVertSeq()
        self.faces = _MockFaceSeq()
        self.loops = types.SimpleNamespace(
            layers=types.SimpleNamespace(
                uv=types.SimpleNamespace(verify=lambda: "UVMap")
            )
        )

    def normal_update(self):
        for f in self.faces:
            f.update_normal()

    def to_mesh(self, mesh):
        mesh._verts = list(self.verts)
        mesh._faces = list(self.faces)

    def free(self):
        self.verts.clear()
        self.faces.clear()


def _install_mock_blender(version_tuple: Tuple[int, int, int] = (4, 2, 0)):
    """Instala módulos simulados `mathutils`, `bmesh` y devuelve un `bpy` mock."""
    mathutils_mod = types.ModuleType("mathutils")
    mathutils_mod.Vector = _MockVector
    mathutils_mod.Matrix = _MockMatrix
    mathutils_mod.Euler = _MockEuler
    sys.modules["mathutils"] = mathutils_mod

    bmesh_mod = types.ModuleType("bmesh")
    bmesh_mod.new = _MockBMesh
    bmesh_mod.ops = types.SimpleNamespace(
        recalc_face_normals=lambda bm, faces=None: bm.normal_update()
    )
    sys.modules["bmesh"] = bmesh_mod

    # Simulación de sockets Principled BSDF según versión (3.6 vs 4.x)
    is_v4 = version_tuple[0] >= 4

    class _MockSocket:
        def __init__(self, name):
            self.name = name
            self.default_value = None

    class _MockNode:
        def __init__(self, ntype):
            self.type = ntype
            self.location = (0, 0)
            self.outputs = {"BSDF": _MockSocket("BSDF")}
            if ntype == "ShaderNodeBsdfPrincipled":
                names = [
                    "Base Color", "Metallic", "Roughness", "IOR", "Alpha",
                    "Emission Strength",
                ]
                if is_v4:
                    names += ["Specular IOR Level", "Coat Weight", "Subsurface Weight", "Emission Color"]
                else:
                    names += ["Specular", "Clearcoat", "Subsurface", "Emission"]
                self.inputs = {n: _MockSocket(n) for n in names}
            else:
                self.inputs = {"Surface": _MockSocket("Surface")}

    class _MockNodes(list):
        def clear(self):
            super().clear()

        def new(self, type):
            n = _MockNode(type)
            self.append(n)
            return n

    class _MockMaterial:
        def __init__(self, name):
            self.name = name
            self.use_nodes = False
            self.use_backface_culling = True
            self.diffuse_color = (1, 1, 1, 1)
            self.blend_method = "OPAQUE"
            self.node_tree = types.SimpleNamespace(
                nodes=_MockNodes(),
                links=types.SimpleNamespace(new=lambda a, b: None),
            )

    class _MockDataList(list):
        def get(self, name):
            for x in self:
                if getattr(x, "name", None) == name:
                    return x
            return None

        def remove(self, item, do_unlink=True):
            if item in self:
                super().remove(item)

    class _MockMaterials(_MockDataList):
        def new(self, name):
            m = _MockMaterial(name)
            self.append(m)
            return m

    class _MockMesh:
        def __init__(self, name):
            self.name = name
            self.materials = []
            self._verts = []
            self._faces = []

        def update(self):
            return None

    class _MockMeshes(_MockDataList):
        def new(self, name):
            m = _MockMesh(name)
            self.append(m)
            return m

    class _MockObject:
        def __init__(self, name, object_data=None):
            self.name = name
            self.data = object_data
            self.location = (0.0, 0.0, 0.0)
            self.rotation_euler = (0.0, 0.0, 0.0)
            self.scale = (1.0, 1.0, 1.0)
            self._selected = False

        def select_set(self, val):
            self._selected = bool(val)

    class _MockObjects(_MockDataList):
        def new(self, name, object_data=None):
            o = _MockObject(name, object_data)
            self.append(o)
            return o

    class _MockColObjects(list):
        def link(self, obj):
            if obj not in self:
                self.append(obj)

    class _MockCollection:
        def __init__(self, name):
            self.name = name
            self.objects = _MockColObjects()
            self.children = _MockColObjects()

    class _MockCollections(_MockDataList):
        def new(self, name):
            c = _MockCollection(name)
            self.append(c)
            return c

    class _MockLights(_MockDataList):
        def new(self, name, type="SUN"):
            l = types.SimpleNamespace(name=name, type=type, energy=1.0)
            self.append(l)
            return l

    class _MockCameras(_MockDataList):
        def new(self, name):
            c = types.SimpleNamespace(name=name, lens=35.0)
            self.append(c)
            return c

    root_col = _MockCollection("Scene Collection")
    data = types.SimpleNamespace(
        objects=_MockObjects(),
        meshes=_MockMeshes(),
        materials=_MockMaterials(),
        collections=_MockCollections(),
        lights=_MockLights(),
        cameras=_MockCameras(),
    )

    def _all_scene_objects():
        res = list(root_col.objects)
        for ch in root_col.children:
            res.extend(ch.objects)
        return res

    class _MockViewLayer:
        def __init__(self):
            self.objects = types.SimpleNamespace(active=None)

        def update(self):
            return None

    view_layer = _MockViewLayer()

    class _MockViewLayerObjects(list):
        def __init__(self):
            super().__init__()
            self.active = None

        def __iter__(self):
            return iter(_all_scene_objects())

    view_layer.objects = _MockViewLayerObjects()

    scene = types.SimpleNamespace(
        collection=root_col,
        camera=None,
        unit_settings=types.SimpleNamespace(system="METRIC", scale_length=1.0),
    )

    # Propiedades RNA del exportador glTF en 3.6 vs 4.x
    gltf_props = {
        "filepath": None,
        "export_format": None,
        "use_selection": None,
        "export_yup": None,
        "export_apply": None,
        "export_materials": None,
        "export_normals": None,
        "export_texcoords": None,
        "export_draco_mesh_compression_enable": None,
        "export_lights": None,
        "export_cameras": None,
        "export_animations": None,
        "export_skins": None,
        "export_morph": None,
        "export_tangents": None,
    }
    if not is_v4:
        gltf_props.pop("export_tangents")

    class _MockGltfOp:
        def get_rna_type(self):
            return types.SimpleNamespace(properties=gltf_props)

        def __call__(self, **kwargs):
            for k in kwargs:
                if k not in gltf_props:
                    raise TypeError(f"Unrecognized glTF kwarg for {version_tuple}: {k}")
            selected = [o for o in _all_scene_objects() if o._selected]
            assert len(selected) == 1, f"Se esperaba exactamente 1 objeto seleccionado, hay {len(selected)}"
            assert selected[0].location == (0.0, 0.0, 0.0), "Objeto debe exportarse en (0,0,0)"
            # Estimar tamaño realista de GLB en bytes (28 B/vtx + 6 B/tri + 1200 B cabecera)
            mesh = selected[0].data
            est_bytes = 1200 + len(mesh._verts) * 28 + sum(max(1, len(f.verts) - 2) for f in mesh._faces) * 6
            with open(kwargs["filepath"], "wb") as fh:
                fh.write(b"glTF" + b"\x00" * (est_bytes - 4))
            return {"FINISHED"}

    def _save_mainfile(filepath: str):
        with open(filepath, "wb") as fh:
            fh.write(b"BLENDER_MOCK")
        return {"FINISHED"}

    bpy_mod = types.ModuleType("bpy")
    bpy_mod.app = types.SimpleNamespace(version=version_tuple)
    bpy_mod.data = data
    bpy_mod.context = types.SimpleNamespace(scene=scene, view_layer=view_layer)
    bpy_mod.ops = types.SimpleNamespace(
        export_scene=types.SimpleNamespace(gltf=_MockGltfOp()),
        wm=types.SimpleNamespace(save_as_mainfile=_save_mainfile),
    )
    sys.modules["bpy"] = bpy_mod
    return bpy_mod


# ---------------------------------------------------------------------------
# Pruebas de auditoría estática y ejecución simulada
# ---------------------------------------------------------------------------

def audit_static_rules() -> None:
    py_files = sorted(ARCH_DIR.glob("*.py"))
    assert len(py_files) >= 6, f"Faltan módulos en {ARCH_DIR}"

    forbidden_patterns = [
        ("/" + "Users/", "ruta absoluta de macOS"),
        ("/" + "home/", "ruta absoluta de Linux"),
        ("C:" + r"\\\\", "ruta absoluta de Windows"),
        (r"\buse_auto_" + r"smooth\b", "API eliminada en Blender 4.1+"),
        (r"bpy\.ops\.mesh\.", "operador bpy.ops.mesh dependiente de contexto"),
        (r"bpy\.ops\.object\.delete", "operador bpy.ops.object.delete dependiente de UI"),
    ]

    for pf in py_files:
        # 1. Sintaxis
        py_compile.compile(str(pf), doraise=True)
        # 2. Auditoría textual (omitiendo este mismo script de auditoría)
        if pf.name == Path(__file__).name:
            continue
        text = pf.read_text(encoding="utf-8")
        for pat, desc in forbidden_patterns:
            assert not re.search(pat, text), f"Violación en {pf.name}: {desc} ({pat})"

    # Verificar que build_arquitectura.py inspecciona get_rna_type().properties.keys()
    build_src = (ARCH_DIR / "build_arquitectura.py").read_text(encoding="utf-8")
    assert "get_rna_type().properties.keys()" in build_src, "Falta filtro dinámico de kwargs glTF"
    assert "export_draco_mesh_compression_enable" in build_src, "Falta flag Draco=False explícito"

    # Verificar que palette.py cubre sockets 3.6 y 4.x
    pal_src = (ARCH_DIR / "palette.py").read_text(encoding="utf-8")
    for tok in ("Specular IOR Level", "Specular", "Coat Weight", "Clearcoat", "Subsurface Weight", "Subsurface"):
        assert tok in pal_src, f"Falta guarda de socket Principled BSDF: {tok}"

    print("[audit] Sintaxis y reglas estáticas Blender 3.6–4.x: OK")


def audit_cli_parsing() -> None:
    import build_arquitectura as ba

    extracted = ba.extract_cli_args([
        "blender", "--background", "--factory-startup", "--python", "build_arquitectura.py",
        "--", "--out-dir", "/tmp/out_test", "--only", "pozo_plaza_macondo",
    ])
    parsed = ba.parse_args(extracted)
    assert parsed.out_dir == "/tmp/out_test"
    assert parsed.only == "pozo_plaza_macondo"
    assert parsed.skip_blend is False
    print("[audit] Parseo CLI '-- --out-dir': OK")


def audit_simulated_build(version_tuple: Tuple[int, int, int]) -> Dict[str, object]:
    # Limpiar módulos importados para probar limpiamente contra cada versión simulada
    for name in ("palette", "mesh_utils", "builders_houses", "builders_bridge", "builders_well", "builders_props", "build_arquitectura"):
        sys.modules.pop(name, None)

    bpy_mod = _install_mock_blender(version_tuple)
    import build_arquitectura as ba

    spec = ba.load_spec()
    spec_by_id = {a["asset_id"]: a for a in spec["assets"]}

    with tempfile.TemporaryDirectory() as tmpdir:
        manifest = ba.build_library(bpy_mod, tmpdir)

        # Verificar existencia de entregables
        assert (Path(tmpdir) / "arquitectura.blend").is_file()
        assert (Path(tmpdir) / "arquitectura_manifest.json").is_file()
        assert manifest["schema_version"] == 1
        assert manifest["library"] == "arquitectura"
        assert len(manifest["assets"]) == len(spec["assets"])

        total_tris = 0
        total_est_bytes = 0

        for asset in manifest["assets"]:
            aid = asset["asset_id"]
            meta = spec_by_id[aid]
            glb_path = Path(tmpdir) / asset["glb_file"]
            assert glb_path.is_file(), f"No se exportó {glb_path}"
            assert asset["glb_bytes"] > 0
            assert asset["facing_axis"] == "+Z"
            assert len(asset["materials"]) >= 1

            # Verificar base apoyada exactamente en Y=0 en glTF (Z=0 en Blender)
            bmin = asset["bbox_m"]["min"]
            bmax = asset["bbox_m"]["max"]
            bsize = asset["bbox_m"]["size"]
            assert abs(bmin[1]) <= 1e-4, f"{aid}: base Y={bmin[1]} != 0.0"
            for val in (*bmin, *bmax, *bsize):
                assert math.isfinite(val), f"{aid}: coordenada no finita"

            # Validar presupuestos y restricciones espaciales con game.js
            tris = int(asset["triangles"])
            lo_tri, hi_tri = meta["tri_budget"]
            assert lo_tri <= tris <= hi_tri, (
                f"{aid}: triángulos={tris} fuera de presupuesto [{lo_tri}, {hi_tri}]"
            )

            if aid.startswith("casa_"):
                # Altura <= 4.95 m (clear(4.95) en game.js) y huella contenida en cámara
                assert bsize[1] <= 4.95, f"{aid}: altura {bsize[1]}m > 4.95m"
                assert 6.5 <= bsize[0] <= 7.8, f"{aid}: ancho {bsize[0]}m fuera de rango"
                assert 6.5 <= bsize[2] <= 7.8, f"{aid}: fondo {bsize[2]}m fuera de rango"
            elif aid.startswith("puente_"):
                assert 9.4 <= bsize[2] <= 9.8, f"{aid}: luz puente {bsize[2]}m != ~9.6m"
                assert 3.2 <= bsize[0] <= 3.9, f"{aid}: ancho puente {bsize[0]}m fuera de rango"
                assert 1.45 <= bsize[1] <= 1.72, f"{aid}: altura puente {bsize[1]}m fuera de [1.45, 1.72]"
                # Verificar que los tablones de calzada (mat_madera_clara / mat_madera_miel)
                # alcanzan exactamente la cota caminable deck_surface_y_m ≈ 0.555 m
                obj_p = bpy_mod.data.objects.get(aid)
                plank_mat_idxs = {
                    idx for idx, m in enumerate(obj_p.data.materials)
                    if m.name in ("mat_madera_clara", "mat_madera_miel")
                }
                deck_zs = [
                    v.co.z
                    for f in obj_p.data._faces
                    if f.material_index in plank_mat_idxs
                    for v in f.verts
                ]
                assert deck_zs, f"{aid}: no se hallaron vértices de tablones de calzada"
                deck_top = max(deck_zs)
                exp_deck = float(meta["game_mapping"]["deck_surface_y_m"])
                assert abs(deck_top - exp_deck) <= 0.015, (
                    f"{aid}: cota calzada={deck_top:.3f}m != esperada {exp_deck:.3f}m"
                )
            elif aid == "pozo_plaza_macondo":
                assert bsize[1] <= 3.45, f"{aid}: altura {bsize[1]}m > clear(3.48)"
                assert bsize[0] <= 3.05, f"{aid}: ancho {bsize[0]}m demasiado grande"

            # Validar índices de material válidos en la malla
            obj = bpy_mod.data.objects.get(aid)
            assert obj is not None
            n_mats = len(obj.data.materials)
            assert n_mats == len(asset["materials"])
            for f in obj.data._faces:
                assert 0 <= f.material_index < n_mats, f"{aid}: material_index fuera de rango"

            total_tris += tris
            total_est_bytes += int(asset["glb_bytes"])

        print(
            f"[audit] Simulación Blender {manifest['blender_version']}: "
            f"{len(manifest['assets'])} activos verificados | "
            f"{total_tris} tris totales | ~{total_est_bytes / 1024.0:.1f} KiB GLB est."
        )
        return manifest


def main() -> int:
    audit_static_rules()
    audit_cli_parsing()
    manifest_36 = audit_simulated_build((3, 6, 12))
    manifest_42 = audit_simulated_build((4, 2, 1))

    # Resumen por activo (usando ejecución 4.2)
    print("\n--- Catálogo verificado (glTF Y-up) ---")
    for a in manifest_42["assets"]:
        sx, sy, sz = a["bbox_m"]["size"]
        print(
            f"  {a['asset_id']:26s} | {a['category']:8s} | "
            f"{a['vertices']:5d} v | {a['triangles']:5d} tris | "
            f"{sx:5.2f}×{sy:5.2f}×{sz:5.2f} m | {len(a['materials'])} mats"
        )
    assert len(manifest_36["assets"]) == len(manifest_42["assets"])
    print("\n[audit] TODAS LAS VERIFICACIONES PASARON OK.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
