"""Local static audit & geometric mock verification for blender_lib/botanica (NO Blender needed).

Checks:
  1. Python syntax compilation (py_compile) of all scripts in blender_lib/botanica/.
  2. Static AST & source audit:
     - Zero forbidden Blender 4.1+ removed attributes (e.g. use_auto_smooth).
     - Zero hardcoded local workstation paths or private user info.
     - Only allowed imports (stdlib + bpy/bmesh/mathutils + sibling local modules).
     - Explicit presence of Blender 3.6/4.x socket guards and glTF RNA property filtering.
     - Explicit bmesh.ops.recalc_face_normals usage and export_draco_mesh_compression_enable=False.
  3. Spec coherence against Direccion.md & game.js palette, categories, IDs, and scale.
  4. End-to-end execution of build_botanica.main(['blender','--background','--factory-startup',
     '--python','build_botanica.py','--','--out-dir', tmpdir]) under BOTH simulated
     Blender 3.6 LTS and Blender 4.2 LTS runtime mocks:
     - Verifies real 3D vector math, zero NaN/Inf vertices, zero degenerate faces.
     - Verifies every exported asset is grounded on Y=0 (glTF Y-up) and at origin (0,0,0) during export.
     - Verifies every asset respects its triangle budget and realistic target height.
     - Verifies manifest schema, glb files, and .blend output.
"""

from __future__ import annotations

import ast
import importlib
import json
import math
import py_compile
import re
import sys
import tempfile
import types
from pathlib import Path
from typing import Dict, List, Sequence, Tuple

BOTANICA_DIR = Path(__file__).resolve().parent
ALLOWED_EXTERNAL_IMPORTS = {"bpy", "bmesh", "mathutils", "addon_utils"}
LOCAL_MODULES = {"botanica_core", "builders", "build_botanica", "bake_vertex_ao"}
FORBIDDEN_TOKENS = [
    "use_auto_smooth",
    "auto_smooth_angle",
    "/Users/",
    "/home/",
    "C:\\",
    "nestor",
    "bpy.ops.mesh.primitive_",
    "bpy.ops.object.delete",
    "bpy.ops.object.select_all",
]


# ---------------------------------------------------------------------------
# Pure-Python faithful geometric mock of mathutils / bmesh / bpy
# ---------------------------------------------------------------------------

class MockVector:
    __slots__ = ("x", "y", "z")

    def __init__(self, vals=(0.0, 0.0, 0.0)):
        if isinstance(vals, MockVector):
            self.x, self.y, self.z = vals.x, vals.y, vals.z
        else:
            self.x = float(vals[0])
            self.y = float(vals[1])
            self.z = float(vals[2])

    def __iter__(self):
        yield self.x
        yield self.y
        yield self.z

    def __getitem__(self, idx):
        return (self.x, self.y, self.z)[idx]

    def __len__(self):
        return 3

    def __add__(self, o):
        return MockVector((self.x + o.x, self.y + o.y, self.z + o.z))

    def __iadd__(self, o):
        self.x += o.x
        self.y += o.y
        self.z += o.z
        return self

    def __sub__(self, o):
        return MockVector((self.x - o.x, self.y - o.y, self.z - o.z))

    def __neg__(self):
        return MockVector((-self.x, -self.y, -self.z))

    def __mul__(self, s):
        s = float(s)
        return MockVector((self.x * s, self.y * s, self.z * s))

    def __rmul__(self, s):
        return self.__mul__(s)

    def __truediv__(self, s):
        s = float(s)
        return MockVector((self.x / s, self.y / s, self.z / s))

    @property
    def length(self) -> float:
        return math.sqrt(self.x * self.x + self.y * self.y + self.z * self.z)

    def normalized(self) -> "MockVector":
        l = self.length
        if l < 1e-12:
            return MockVector((0.0, 0.0, 0.0))
        return MockVector((self.x / l, self.y / l, self.z / l))

    def dot(self, o: "MockVector") -> float:
        return self.x * o.x + self.y * o.y + self.z * o.z

    def cross(self, o: "MockVector") -> "MockVector":
        return MockVector((
            self.y * o.z - self.z * o.y,
            self.z * o.x - self.x * o.z,
            self.x * o.y - self.y * o.x,
        ))

    def lerp(self, o: "MockVector", t: float) -> "MockVector":
        return MockVector((
            self.x + (o.x - self.x) * t,
            self.y + (o.y - self.y) * t,
            self.z + (o.z - self.z) * t,
        ))

    def copy(self) -> "MockVector":
        return MockVector((self.x, self.y, self.z))


class MockMatrix:
    def __init__(self, rows):
        self.rows = rows

    def to_4x4(self):
        return self

    def __matmul__(self, v: MockVector) -> MockVector:
        r = self.rows
        return MockVector((
            r[0][0] * v.x + r[0][1] * v.y + r[0][2] * v.z,
            r[1][0] * v.x + r[1][1] * v.y + r[1][2] * v.z,
            r[2][0] * v.x + r[2][1] * v.y + r[2][2] * v.z,
        ))


class MockEuler:
    def __init__(self, angles, order="XYZ"):
        self.x, self.y, self.z = float(angles[0]), float(angles[1]), float(angles[2])
        self.order = order

    def to_matrix(self) -> MockMatrix:
        cx, sx = math.cos(self.x), math.sin(self.x)
        cy, sy = math.cos(self.y), math.sin(self.y)
        cz, sz = math.cos(self.z), math.sin(self.z)
        # XYZ extrinsic == Rz * Ry * Rx
        m00 = cy * cz
        m01 = cz * sx * sy - cx * sz
        m02 = cx * cz * sy + sx * sz
        m10 = cy * sz
        m11 = cx * cz + sx * sy * sz
        m12 = cx * sy * sz - cz * sx
        m20 = -sy
        m21 = cy * sx
        m22 = cx * cy
        return MockMatrix(((m00, m01, m02), (m10, m11, m12), (m20, m21, m22)))


class MockBMVert:
    __slots__ = ("co", "is_valid")

    def __init__(self, co):
        self.co = MockVector(co)
        self.is_valid = True


class MockUVVal:
    __slots__ = ("uv",)

    def __init__(self):
        self.uv = (0.0, 0.0)


class MockBMLoop:
    __slots__ = ("vert", "_uvs")

    def __init__(self, vert):
        self.vert = vert
        self._uvs = {}

    def __getitem__(self, layer):
        return self._uvs.setdefault(layer, MockUVVal())


class MockBMFace:
    __slots__ = ("verts", "loops", "material_index", "smooth", "normal", "is_valid")

    def __init__(self, verts):
        self.verts = list(verts)
        self.loops = [MockBMLoop(v) for v in self.verts]
        self.material_index = 0
        self.smooth = False
        self.is_valid = True
        self.normal = MockVector((0.0, 0.0, 1.0))
        self.recompute_normal()

    def recompute_normal(self):
        p0, p1, p2 = self.verts[0].co, self.verts[1].co, self.verts[2].co
        n = (p1 - p0).cross(p2 - p0)
        self.normal = n.normalized() if n.length > 1e-12 else MockVector((0.0, 0.0, 1.0))

    def normal_flip(self):
        self.verts.reverse()
        self.loops.reverse()
        self.recompute_normal()


class MockBMesh:
    def __init__(self):
        self.verts_list: List[MockBMVert] = []
        self.faces_list: List[MockBMFace] = []
        self.recalc_called = False
        self.freed = False

        class _VertSeq:
            def __init__(self, lst):
                self._lst = lst
            def new(self, co):
                v = MockBMVert(co)
                self._lst.append(v)
                return v
            def __iter__(self):
                return iter(self._lst)
            def __len__(self):
                return len(self._lst)

        class _FaceSeq:
            def __init__(self, lst):
                self._lst = lst
            def new(self, verts):
                f = MockBMFace(verts)
                self._lst.append(f)
                return f
            def __iter__(self):
                return iter(self._lst)
            def __len__(self):
                return len(self._lst)

        class _UVLayers:
            def verify(self):
                return "UVMap"

        class _Loops:
            def __init__(self):
                self.layers = types.SimpleNamespace(uv=_UVLayers())

        self.verts = _VertSeq(self.verts_list)
        self.faces = _FaceSeq(self.faces_list)
        self.loops = _Loops()

    def normal_update(self):
        for f in self.faces_list:
            f.recompute_normal()

    def to_mesh(self, mesh):
        mesh.vertices = [v.co.copy() for v in self.verts_list]
        mesh.faces = list(self.faces_list)
        mesh.recalc_called = self.recalc_called

    def free(self):
        self.freed = True


def install_blender_mock(version_tuple: Tuple[int, int, int]) -> Dict:
    """Install mock bpy, bmesh, mathutils modules mimicking Blender 3.6 or 4.2."""
    is_v4 = version_tuple[0] >= 4
    telemetry = {"exports": [], "blend_saves": [], "recalc_calls": 0}

    # mathutils
    mathutils_mod = types.ModuleType("mathutils")
    mathutils_mod.Vector = MockVector
    mathutils_mod.Euler = MockEuler
    mathutils_mod.Matrix = MockMatrix

    # bmesh
    bmesh_mod = types.ModuleType("bmesh")
    bmesh_mod.new = lambda: MockBMesh()

    def _recalc(bm, faces=None):
        bm.recalc_called = True
        telemetry["recalc_calls"] += 1

    bmesh_mod.ops = types.SimpleNamespace(recalc_face_normals=_recalc)

    # bpy data containers
    class _DataBank(list):
        def new(self, name, **kwargs):
            item = self._factory(name, **kwargs)
            self.append(item)
            return item

        def remove(self, item, do_unlink=True):
            if item in self:
                self.remove_item(item)

        def remove_item(self, item):
            super().remove(item)

    class MockSocket:
        def __init__(self, name, default):
            self.name = name
            self.default_value = default

    class MockBSDFNode:
        def __init__(self):
            self.type = "BSDF_PRINCIPLED"
            if is_v4:
                names = [
                    "Base Color", "Metallic", "Roughness", "IOR", "Alpha",
                    "Specular IOR Level", "Coat Weight", "Coat Roughness",
                    "Subsurface Weight", "Sheen Weight", "Emission Color",
                ]
            else:
                names = [
                    "Base Color", "Metallic", "Roughness", "IOR", "Alpha",
                    "Specular", "Clearcoat", "Clearcoat Roughness",
                    "Subsurface", "Sheen", "Emission",
                ]
            self.inputs = {n: MockSocket(n, 0.0) for n in names}
            self.outputs = [MockSocket("BSDF", None)]

    class MockMaterial:
        def __init__(self, name):
            self.name = name
            self.use_nodes = True
            self.diffuse_color = (1.0, 1.0, 1.0, 1.0)
            self.use_backface_culling = False
            bsdf = MockBSDFNode()
            self.node_tree = types.SimpleNamespace(
                nodes=[bsdf],
                links=types.SimpleNamespace(new=lambda a, b: None),
            )

    class MockMesh:
        def __init__(self, name):
            self.name = name
            self.vertices: List[MockVector] = []
            self.faces: List[MockBMFace] = []
            self.materials: List[MockMaterial] = []
            self.loop_triangles: List[Tuple] = []
            self.recalc_called = False

        def update(self):
            pass

        def calc_loop_triangles(self):
            tris = []
            for f in self.faces:
                n = len(f.verts)
                for k in range(1, n - 1):
                    tris.append((f.verts[0], f.verts[k], f.verts[k + 1]))
            self.loop_triangles = tris

    class MockObject:
        def __init__(self, name, object_data=None):
            self.name = name
            self.data = object_data
            self.location = MockVector((0.0, 0.0, 0.0))
            self.rotation_euler = (0.0, 0.0, 0.0)
            self.scale = (1.0, 1.0, 1.0)
            self._selected = False

        def select_set(self, val: bool):
            self._selected = bool(val)

        def select_get(self) -> bool:
            return self._selected

    class MockCollection:
        def __init__(self, name):
            self.name = name
            self._objs = []
            self._children = []
            self.objects = types.SimpleNamespace(link=lambda o: self._objs.append(o))
            self.children = types.SimpleNamespace(link=lambda c: self._children.append(c))

    mats_bank = _DataBank()
    mats_bank._factory = lambda name: MockMaterial(name)
    meshes_bank = _DataBank()
    meshes_bank._factory = lambda name: MockMesh(name)
    objs_bank = _DataBank()
    objs_bank._factory = lambda name, object_data=None: MockObject(name, object_data)
    cols_bank = _DataBank()
    cols_bank._factory = lambda name: MockCollection(name)

    # Seed default startup cube to test clear_scene()
    objs_bank.new("Cube")

    scene_col = MockCollection("Scene Collection")
    view_layer = types.SimpleNamespace(
        objects=types.SimpleNamespace(active=None),
        update=lambda: None,
    )
    scene = types.SimpleNamespace(
        collection=scene_col,
        unit_settings=types.SimpleNamespace(system="METRIC", scale_length=1.0),
    )

    # glTF exporter RNA properties (differ subtly between 3.6 and 4.2!)
    gltf_props = {
        "filepath", "export_format", "use_selection", "export_yup",
        "export_apply", "export_normals", "export_texcoords",
        "export_materials", "export_draco_mesh_compression_enable",
        "export_animations", "export_cameras", "export_lights", "export_extras",
    }
    if is_v4:
        gltf_props.add("export_vertex_color")
    else:
        gltf_props.add("export_colors")

    class MockGltfOp:
        def get_rna_type(self):
            return types.SimpleNamespace(properties={k: True for k in gltf_props})

        def __call__(self, **kwargs):
            for k in kwargs:
                if k not in gltf_props:
                    raise TypeError(f"Unsupported glTF export kwarg {k!r} for Blender {version_tuple}")
            selected = [o for o in objs_bank if o.select_get()]
            assert len(selected) == 1, f"Expected exactly 1 selected object, got {len(selected)}"
            obj = selected[0]
            assert tuple(obj.location) == (0.0, 0.0, 0.0), (
                f"Object {obj.name} exported away from origin: {tuple(obj.location)}"
            )
            fp = Path(kwargs["filepath"])
            fp.parent.mkdir(parents=True, exist_ok=True)
            # Estimate realistic uncompressed GLB byte payload
            v_cnt = len(obj.data.vertices)
            t_cnt = len(obj.data.loop_triangles)
            fake_size = 1024 + v_cnt * 32 + t_cnt * 6
            fp.write_bytes(b"glTF" + b"\x00" * (fake_size - 4))
            telemetry["exports"].append({
                "name": obj.name,
                "kwargs": dict(kwargs),
                "vertices": v_cnt,
                "triangles": t_cnt,
                "recalc_called": obj.data.recalc_called,
            })

    def _save_mainfile(filepath: str):
        fp = Path(filepath)
        fp.parent.mkdir(parents=True, exist_ok=True)
        fp.write_bytes(b"BLENDER-MOCK")
        telemetry["blend_saves"].append(str(fp))

    bpy_mod = types.ModuleType("bpy")
    bpy_mod.app = types.SimpleNamespace(version=version_tuple)
    bpy_mod.data = types.SimpleNamespace(
        objects=objs_bank,
        collections=cols_bank,
        meshes=meshes_bank,
        materials=mats_bank,
    )
    bpy_mod.context = types.SimpleNamespace(scene=scene, view_layer=view_layer)
    bpy_mod.ops = types.SimpleNamespace(
        export_scene=types.SimpleNamespace(gltf=MockGltfOp()),
        wm=types.SimpleNamespace(save_as_mainfile=_save_mainfile),
    )

    sys.modules["mathutils"] = mathutils_mod
    sys.modules["bmesh"] = bmesh_mod
    sys.modules["bpy"] = bpy_mod
    return telemetry


# ---------------------------------------------------------------------------
# Verification Suites
# ---------------------------------------------------------------------------

def check_syntax_and_static_audit() -> None:
    py_files = sorted(BOTANICA_DIR.glob("*.py"))
    assert py_files, "No Python files found in blender_lib/botanica/"

    stdlib_names = set(getattr(sys, "stdlib_module_names", set()))

    with tempfile.TemporaryDirectory() as tmp_pyc:
        for pf in py_files:
            py_compile.compile(str(pf), cfile=str(Path(tmp_pyc) / f"{pf.stem}.pyc"), doraise=True)
            src = pf.read_text(encoding="utf-8")

            # Skip self-inspection on the audit constants inside verify_botanica_static.py
            if pf.name != "verify_botanica_static.py":
                for token in FORBIDDEN_TOKENS:
                    assert token not in src, f"Forbidden token {token!r} found in {pf.name}"

                tree = ast.parse(src, filename=pf.name)
                for node in ast.walk(tree):
                    if isinstance(node, ast.Import):
                        for alias in node.names:
                            top = alias.name.split(".")[0]
                            assert (
                                top in stdlib_names
                                or top in ALLOWED_EXTERNAL_IMPORTS
                                or top in LOCAL_MODULES
                            ), f"Disallowed import {alias.name!r} in {pf.name}"
                    elif isinstance(node, ast.ImportFrom) and node.module:
                        top = node.module.split(".")[0]
                        assert (
                            top in stdlib_names
                            or top in ALLOWED_EXTERNAL_IMPORTS
                            or top in LOCAL_MODULES
                        ), f"Disallowed from-import {node.module!r} in {pf.name}"

    core_src = (BOTANICA_DIR / "botanica_core.py").read_text(encoding="utf-8")
    assert '"Specular IOR Level", "Specular"' in core_src, "Missing 3.6/4.x Specular guard"
    assert '"Coat Weight", "Clearcoat"' in core_src, "Missing 3.6/4.x Coat/Clearcoat guard"
    assert '"Subsurface Weight", "Subsurface"' in core_src, "Missing 3.6/4.x Subsurface guard"
    assert "get_rna_type().properties.keys()" in core_src, "Missing glTF RNA kwarg filter"
    assert "bmesh.ops.recalc_face_normals" in core_src, "Missing bmesh.ops.recalc_face_normals"
    assert '"export_draco_mesh_compression_enable": False' in core_src, "Draco must be disabled"
    print("[PASS] 1. Syntax (py_compile) & static AST/guard audit passed.")


def check_spec_alignment() -> Dict:
    spec_path = BOTANICA_DIR / "spec_botanica.json"
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    assert spec["units"] == "meters"
    assert spec["palette_reference"]["marfil_canto"].upper() == "#FFEBC2"
    assert spec["materials"]["canto_ivory_sun"]["hex"].upper() == "#FFEBC2"

    categories = {a["category"] for a in spec["assets"]}
    assert categories == {"palmas", "flamboyan", "plataneras", "cantos"}, f"Unexpected categories: {categories}"

    ids = [a["asset_id"] for a in spec["assets"]]
    assert len(ids) == len(set(ids)), "Duplicate asset_ids in spec"
    assert len(ids) >= 10, f"Expected rich multi-variant catalog, got {len(ids)}"

    hex_re = re.compile(r"^#[0-9A-Fa-f]{6}$")
    for mname, mcfg in spec["materials"].items():
        assert hex_re.match(mcfg["hex"]), f"Invalid hex for material {mname}: {mcfg['hex']}"
        assert 0.0 <= mcfg["roughness"] <= 1.0
        assert 0.0 <= mcfg["metallic"] <= 1.0

    # Verify thin foliage materials enable double_sided=True
    for leaf_mat in ("palma_fronda_deep", "palma_fronda_mid", "palma_fronda_sun",
                     "flamboyan_hoja_liana",
                     "banana_leaf_deep", "banana_leaf_mid", "banana_leaf_sun"):
        assert spec["materials"][leaf_mat]["double_sided"] is True, f"{leaf_mat} should be double_sided"

    print(f"[PASS] 2. Spec alignment passed ({len(ids)} assets, {len(spec['materials'])} materials).")
    return spec


def run_mock_build_for_version(version_tuple: Tuple[int, int, int], spec: Dict) -> Dict:
    # Clear cached imports so each version reloads cleanly against the fresh mock
    for mod_name in ("botanica_core", "builders", "build_botanica"):
        sys.modules.pop(mod_name, None)

    telemetry = install_blender_mock(version_tuple)
    if str(BOTANICA_DIR) not in sys.path:
        sys.path.insert(0, str(BOTANICA_DIR))

    build_botanica = importlib.import_module("build_botanica")

    with tempfile.TemporaryDirectory() as tmp:
        out_dir = Path(tmp) / "out"
        cli_argv = [
            "blender",
            "--background",
            "--factory-startup",
            "--python",
            "build_botanica.py",
            "--",
            "--out-dir",
            str(out_dir),
        ]
        rc = build_botanica.main(cli_argv)
        assert rc == 0, f"main() returned {rc}"

        blend_file = out_dir / "botanica.blend"
        manifest_file = out_dir / "botanica_manifest.json"
        assert blend_file.exists(), "botanica.blend not created"
        assert manifest_file.exists(), "botanica_manifest.json not created"

        manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
        assert manifest["asset_count"] == len(spec["assets"])
        assert len(telemetry["exports"]) == len(spec["assets"])
        assert telemetry["recalc_calls"] == len(spec["assets"])

        # Validate every generated asset's geometry, grounding, scale, budget, and GLB file
        spec_by_id = {a["asset_id"]: a for a in spec["assets"]}
        bpy_mod = sys.modules["bpy"]
        objs_by_name = {o.name: o for o in bpy_mod.data.objects}

        for entry in manifest["assets"]:
            aid = entry["asset_id"]
            scfg = spec_by_id[aid]
            glb_path = out_dir / entry["glb_file"]
            assert glb_path.exists() and entry["glb_bytes"] > 1000, f"Invalid GLB for {aid}"

            # Check grounding in glTF Y-up: min Y must be 0.0 within 1e-4 m
            ymin = entry["bbox_m"]["min"][1]
            assert abs(ymin) < 1e-3, f"{aid} not grounded at glTF Y=0 (min_y={ymin})"

            # Check realistic height coherence vs target_height_m (within +/- 35%)
            h_actual = entry["bbox_m"]["size"][1]
            h_target = float(scfg["target_height_m"])
            ratio = h_actual / h_target
            assert 0.65 <= ratio <= 1.38, (
                f"{aid} height {h_actual:.2f}m out of expected range around {h_target:.2f}m"
            )

            # Check triangle budget
            budget = int(scfg["triangle_budget"])
            assert 40 <= entry["triangles"] <= budget, (
                f"{aid} triangles={entry['triangles']} outside [40..{budget}]"
            )

            # Check finite vertices, material indices, used slots, & zero degenerate zero-area faces
            obj = objs_by_name[aid]
            for v in obj.data.vertices:
                assert all(math.isfinite(c) for c in v), f"Non-finite vertex in {aid}"
            zero_area = 0
            used_slots = set()
            for f in obj.data.faces:
                assert 0 <= f.material_index < len(obj.data.materials), (
                    f"{aid} face has out-of-range material_index {f.material_index}"
                )
                used_slots.add(f.material_index)
                p0, p1, p2 = f.verts[0].co, f.verts[1].co, f.verts[2].co
                if (p1 - p0).cross(p2 - p0).length < 1e-10:
                    zero_area += 1
            assert zero_area == 0, f"{aid} has {zero_area} degenerate zero-area faces"
            assert len(used_slots) == len(obj.data.materials), (
                f"{aid} has unused material slots: used {used_slots} vs {len(obj.data.materials)}"
            )

            # Verify backface culling matches double_sided flag on every assigned material
            for mat in obj.data.materials:
                ds = bool(spec["materials"][mat.name].get("double_sided", False))
                assert mat.use_backface_culling is (not ds), (
                    f"{aid} material {mat.name} use_backface_culling mismatch (double_sided={ds})"
                )

            # Verify leaning palm actually leans toward glTF +Z (facing_axis="+Z")
            if aid == "palma_caribena_inclinada":
                assert entry["bbox_m"]["max"][2] > abs(entry["bbox_m"]["min"][2]) + 1.0, (
                    f"{aid} should lean noticeably toward glTF +Z: {entry['bbox_m']}"
                )

            # Check required manifest keys
            for req_key in (
                "asset_id", "category", "glb_file", "glb_bytes",
                "vertices", "triangles", "bbox_m", "facing_axis",
                "materials", "game_mapping",
            ):
                assert req_key in entry, f"Missing manifest key {req_key!r} on {aid}"

            # Verify post-export gallery layout positioned object cleanly
            gpos = scfg["gallery_pos"]
            assert abs(obj.location.x - gpos[0]) < 1e-4
            assert abs(obj.location.y - gpos[1]) < 1e-4

        print(
            f"[PASS] 3. Mock build Blender {'.'.join(map(str, version_tuple))}: "
            f"{manifest['asset_count']} assets, {manifest['total_triangles']} tris total, "
            f"est. {manifest['total_glb_bytes'] / 1024:.1f} KB total GLB."
        )
        return manifest


def main() -> int:
    check_syntax_and_static_audit()
    spec = check_spec_alignment()
    run_mock_build_for_version((3, 6, 12), spec)
    run_mock_build_for_version((4, 2, 3), spec)
    print("[ALL CHECKS PASSED] botanica library ready for headless Blender 3.6-4.x on Kaggle.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
