#!/usr/bin/env python3
"""Generador headless de la biblioteca 3D de arquitectura y utilería para `oficio-del-agua`.

Uso en Kaggle CPU (Linux) / Blender 3.6 LTS – 4.x:
    blender --background --factory-startup --python build_arquitectura.py -- --out-dir <DIR>

Produce en <DIR>:
    1. <DIR>/arquitectura.blend            (colección limpia por activo + grilla de inspección)
    2. <DIR>/glb/<asset_id>.glb            (cada activo en origen (0,0,0), base Z=0 -> glTF Y=0)
    3. <DIR>/arquitectura_manifest.json    (manifiesto completo compatible con `oficio-del-agua`)
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
from typing import Callable, Dict, List, Optional, Sequence, Tuple

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)


def extract_cli_args(raw_argv: Sequence[str]) -> List[str]:
    """Extrae argumentos posteriores a '--' según la convención CLI de Blender."""
    if "--" in raw_argv:
        idx = list(raw_argv).index("--")
        return list(raw_argv[idx + 1 :])
    return []


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    """Parsea argumentos CLI de `build_arquitectura.py`."""
    parser = argparse.ArgumentParser(
        prog="build_arquitectura.py",
        description="Construye la biblioteca arquitectónica y de utilería de `oficio-del-agua`.",
    )
    parser.add_argument(
        "--out-dir",
        required=True,
        help="Directorio de salida donde se escriben arquitectura.blend, glb/*.glb y arquitectura_manifest.json.",
    )
    parser.add_argument(
        "--only",
        default="",
        help="Lista opcional separada por comas de asset_id a construir (por defecto todos).",
    )
    parser.add_argument(
        "--skip-blend",
        action="store_true",
        help="Omite la escritura de arquitectura.blend (exporta solo GLB y manifiesto).",
    )
    args_list = list(argv) if argv is not None else extract_cli_args(sys.argv)
    return parser.parse_args(args_list)


def load_spec() -> Dict[str, object]:
    spec_path = os.path.join(SCRIPT_DIR, "spec_arquitectura.json")
    with open(spec_path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def get_builder_registry() -> Dict[str, Callable]:
    """Importa y combina todos los constructores de activos de la biblioteca."""
    from builders_bridge import BRIDGE_BUILDERS
    from builders_houses import HOUSE_BUILDERS
    from builders_props import PROP_BUILDERS
    from builders_well import WELL_BUILDERS

    registry: Dict[str, Callable] = {}
    for group in (HOUSE_BUILDERS, BRIDGE_BUILDERS, WELL_BUILDERS, PROP_BUILDERS):
        for aid, fn in group.items():
            if aid in registry:
                raise RuntimeError(f"asset_id duplicado en registro: {aid!r}")
            registry[aid] = fn
    return registry


def reset_scene_headless(bpy_mod) -> None:
    """Limpia la escena de arranque sin depender de operadores UI de 3D View."""
    scene = bpy_mod.context.scene

    for obj in list(bpy_mod.data.objects):
        bpy_mod.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy_mod.data.meshes):
        bpy_mod.data.meshes.remove(mesh, do_unlink=True)
    for mat in list(bpy_mod.data.materials):
        bpy_mod.data.materials.remove(mat, do_unlink=True)
    for cam in list(bpy_mod.data.cameras):
        bpy_mod.data.cameras.remove(cam, do_unlink=True)
    for light in list(bpy_mod.data.lights):
        bpy_mod.data.lights.remove(light, do_unlink=True)
    for col in list(bpy_mod.data.collections):
        if col != scene.collection:
            bpy_mod.data.collections.remove(col)

    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def build_filtered_gltf_kwargs(bpy_mod, filepath: str) -> Dict[str, object]:
    """Construye kwargs de `export_scene.gltf` filtrados por RNA properties (3.6 LTS y 4.x)."""
    desired: Dict[str, object] = {
        "filepath": filepath,
        "export_format": "GLB",
        "use_selection": True,
        "export_yup": True,
        "export_apply": True,
        "export_materials": "EXPORT",
        "export_normals": True,
        "export_texcoords": True,
        "export_draco_mesh_compression_enable": False,
        "export_lights": False,
        "export_cameras": False,
        "export_animations": False,
        "export_skins": False,
        "export_morph": False,
        "export_tangents": False,
    }
    rna_props = set(bpy_mod.ops.export_scene.gltf.get_rna_type().properties.keys())
    return {k: v for k, v in desired.items() if k in rna_props}


def export_single_object_glb(bpy_mod, obj, filepath: str) -> int:
    """Selecciona explícitamente un solo objeto en (0,0,0) y lo exporta como GLB autónomo."""
    view_layer = bpy_mod.context.view_layer
    view_layer.update()

    for scene_obj in view_layer.objects:
        scene_obj.select_set(False)
    obj.select_set(True)
    view_layer.objects.active = obj
    view_layer.update()

    kwargs = build_filtered_gltf_kwargs(bpy_mod, filepath)
    bpy_mod.ops.export_scene.gltf(**kwargs)

    obj.select_set(False)
    return os.path.getsize(filepath) if os.path.exists(filepath) else 0


def arrange_inspection_layout(
    bpy_mod,
    built_entries: Sequence[Tuple[object, Dict[str, object]]],
) -> None:
    """Distribuye los activos en filas ordenadas por categoría dentro de `arquitectura.blend`."""
    category_order = ("casas", "puentes", "pozo", "utileria")
    grouped: Dict[str, List[Tuple[object, Dict[str, object]]]] = {c: [] for c in category_order}
    for obj, entry in built_entries:
        cat = str(entry["category"])
        grouped.setdefault(cat, []).append((obj, entry))

    cursor_y = 0.0
    for cat in category_order:
        items = grouped.get(cat, [])
        if not items:
            continue
        row_depth = max(float(e["bbox_m"]["size"][2]) for _, e in items)
        cursor_x = 0.0
        max_row_w = 34.0
        for obj, entry in items:
            w = float(entry["bbox_m"]["size"][0])
            d = float(entry["bbox_m"]["size"][2])
            if cursor_x > 0.0 and cursor_x + w > max_row_w:
                cursor_x = 0.0
                cursor_y += row_depth + 3.2
                row_depth = d
            row_depth = max(row_depth, d)
            obj.location = (cursor_x + w * 0.5, cursor_y, 0.0)
            cursor_x += w + 2.4
        cursor_y += row_depth + 5.2

    # Rig ligero de luz solar y cámara en colección aparte para inspección del .blend
    rig_col = bpy_mod.data.collections.new("Inspection_Rig")
    bpy_mod.context.scene.collection.children.link(rig_col)

    sun_data = bpy_mod.data.lights.new(name="Macondo_Sun", type="SUN")
    sun_data.energy = 3.2
    sun_obj = bpy_mod.data.objects.new(name="Macondo_Sun", object_data=sun_data)
    sun_obj.location = (-20.0, -25.0, 32.0)
    sun_obj.rotation_euler = (math.radians(48.0), math.radians(-18.0), math.radians(32.0))
    rig_col.objects.link(sun_obj)

    cam_data = bpy_mod.data.cameras.new(name="Inspection_Camera")
    cam_data.lens = 35.0
    cam_obj = bpy_mod.data.objects.new(name="Inspection_Camera", object_data=cam_data)
    cam_obj.location = (16.0, -24.0, 14.0)
    cam_obj.rotation_euler = (math.radians(66.0), 0.0, math.radians(8.0))
    rig_col.objects.link(cam_obj)
    bpy_mod.context.scene.camera = cam_obj

    bpy_mod.context.view_layer.update()


def build_library(
    bpy_mod,
    out_dir: str,
    only_ids: Optional[Sequence[str]] = None,
    skip_blend: bool = False,
) -> Dict[str, object]:
    """Ejecuta el pipeline completo: construcción, exportación GLB, .blend y manifiesto."""
    spec = load_spec()
    registry = get_builder_registry()

    out_dir_abs = os.path.abspath(out_dir)
    glb_dir = os.path.join(out_dir_abs, "glb")
    os.makedirs(glb_dir, exist_ok=True)

    reset_scene_headless(bpy_mod)
    scene = bpy_mod.context.scene

    only_set = {x.strip() for x in (only_ids or []) if x.strip()}
    spec_assets = list(spec["assets"])
    if only_set:
        unknown = sorted(only_set - set(registry.keys()))
        if unknown:
            raise ValueError(f"asset_id desconocidos en --only: {unknown}")
        spec_assets = [a for a in spec_assets if a["asset_id"] in only_set]

    manifest_assets: List[Dict[str, object]] = []
    built_entries: List[Tuple[object, Dict[str, object]]] = []

    for meta in spec_assets:
        aid = str(meta["asset_id"])
        if aid not in registry:
            raise KeyError(f"Falta constructor Python para {aid!r}")

        col = bpy_mod.data.collections.new(aid)
        scene.collection.children.link(col)

        obj, stats = registry[aid](bpy_mod, col)

        glb_rel = f"glb/{aid}.glb"
        glb_path = os.path.join(glb_dir, f"{aid}.glb")
        glb_bytes = export_single_object_glb(bpy_mod, obj, glb_path)

        entry: Dict[str, object] = {
            "asset_id": aid,
            "category": meta["category"],
            "glb_file": glb_rel,
            "glb_bytes": glb_bytes,
            "vertices": stats["vertices"],
            "triangles": stats["triangles"],
            "bbox_m": stats["bbox_m"],
            "facing_axis": meta.get("facing_axis", "+Z"),
            "materials": stats["materials"],
            "game_mapping": meta.get("game_mapping", {}),
        }
        manifest_assets.append(entry)
        built_entries.append((obj, entry))

    arrange_inspection_layout(bpy_mod, built_entries)

    if not skip_blend:
        blend_path = os.path.join(out_dir_abs, "arquitectura.blend")
        bpy_mod.ops.wm.save_as_mainfile(filepath=blend_path)

    version_tuple = getattr(bpy_mod.app, "version", (0, 0, 0))
    blender_ver = ".".join(str(x) for x in version_tuple)

    manifest: Dict[str, object] = {
        "schema_version": 1,
        "library": "arquitectura",
        "blender_version": blender_ver,
        "coordinate_system": spec["coordinate_system"],
        "assets": manifest_assets,
    }

    manifest_path = os.path.join(out_dir_abs, "arquitectura_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write("\n")

    total_tris = sum(int(a["triangles"]) for a in manifest_assets)
    total_bytes = sum(int(a["glb_bytes"]) for a in manifest_assets)
    print(
        f"[arquitectura] OK: {len(manifest_assets)} activos | "
        f"{total_tris} tris | {total_bytes / 1024.0:.1f} KiB GLB | Blender {blender_ver}"
    )
    return manifest


def main(argv: Optional[Sequence[str]] = None) -> int:
    import bpy  # Importado aquí para permitir pruebas unitarias sin Blender instalado

    args = parse_args(argv)
    only_list = [x.strip() for x in args.only.split(",") if x.strip()] if args.only else []
    build_library(bpy, args.out_dir, only_ids=only_list, skip_blend=args.skip_blend)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
