"""Headless Blender builder for the oficio-del-agua botanical & river-stone 3D library.

Usage (Kaggle CPU Linux / Blender 3.6 LTS - 4.x):
    blender --background --factory-startup --python build_botanica.py -- --out-dir <DIR>

Outputs in <DIR>:
    - <DIR>/botanica.blend
    - <DIR>/glb/<asset_id>.glb (each grounded at Z=0 -> glTF Y=0, centered at origin)
    - <DIR>/botanica_manifest.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Dict, List, Optional, Sequence

# Ensure sibling modules in blender_lib/botanica/ and parent blender_lib/ are importable
SCRIPT_DIR = Path(__file__).resolve().parent
PARENT_DIR = SCRIPT_DIR.parent
for _p in (str(SCRIPT_DIR), str(PARENT_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

from botanica_core import (  # noqa: E402
    clear_scene,
    create_material_library,
    export_object_glb,
)
from builders import BUILDERS  # noqa: E402

try:
    from bake_vertex_ao import bake_vertex_ao  # noqa: E402
except ImportError:  # pragma: no cover - standalone mock fallback
    bake_vertex_ao = None


def parse_cli_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    """Parse arguments passed after Blender's '--' separator."""
    raw = list(sys.argv if argv is None else argv)
    if "--" in raw:
        idx = raw.index("--")
        user_args = raw[idx + 1 :]
    else:
        # Fallback if invoked directly from Python tests without '--'
        user_args = raw[1:] if raw and str(raw[0]).endswith(".py") else raw

    parser = argparse.ArgumentParser(
        prog="build_botanica.py",
        description="Build oficio-del-agua botanical and river-stone Blender/GLB library.",
    )
    parser.add_argument(
        "--out-dir",
        required=True,
        help="Destination directory for botanica.blend, glb/*.glb, and botanica_manifest.json.",
    )
    parser.add_argument(
        "--spec",
        default=str(SCRIPT_DIR / "spec_botanica.json"),
        help="Path to spec_botanica.json (defaults to sibling spec file).",
    )
    parser.add_argument(
        "--only",
        nargs="*",
        default=None,
        help="Optional subset of asset_ids to build.",
    )
    return parser.parse_args(user_args)


def load_spec(spec_path: Path) -> Dict:
    with spec_path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def build_library(out_dir: Path, spec_path: Path, only_ids: Optional[Sequence[str]] = None) -> Dict:
    """Execute full headless generation, GLB export, inspection layout, .blend save, and manifest."""
    spec = load_spec(spec_path)
    out_dir = out_dir.resolve()
    glb_dir = out_dir / "glb"
    glb_dir.mkdir(parents=True, exist_ok=True)

    clear_scene()
    materials_map = create_material_library(spec["materials"])

    only_set = set(only_ids) if only_ids else None
    manifest_assets: List[Dict] = []
    built_objects: List[tuple] = []

    for asset_spec in spec["assets"]:
        asset_id = asset_spec["asset_id"]
        if only_set is not None and asset_id not in only_set:
            continue

        builder_key = asset_spec["builder"]
        if builder_key not in BUILDERS:
            raise KeyError(f"Unknown builder {builder_key!r} for asset {asset_id!r}")

        builder_fn = BUILDERS[builder_key]
        mesh_builder, center_xy = builder_fn(asset_spec)
        obj, stats = mesh_builder.finalize_to_object(
            materials_map=materials_map,
            center_xy=center_xy,
            ground_z=0.0,
        )

        # Raytraced BVH Vertex AO + Warm/Cool Sky Bounce bake into COLOR_0 before GLB export
        ao_stats = bake_vertex_ao(obj, num_rays=56) if bake_vertex_ao is not None else None

        # Export individual GLB cleanly at origin (0,0,0) with identity transform
        glb_rel = f"glb/{asset_id}.glb"
        glb_abs = glb_dir / f"{asset_id}.glb"
        export_object_glb(obj, str(glb_abs))

        glb_bytes = glb_abs.stat().st_size if glb_abs.exists() else 0

        entry = {
            "asset_id": asset_id,
            "category": asset_spec["category"],
            "glb_file": glb_rel,
            "glb_bytes": glb_bytes,
            "vertices": stats["vertices"],
            "triangles": stats["triangles"],
            "bbox_m": stats["bbox_m"],
            "facing_axis": asset_spec.get("facing_axis", "+Z"),
            "materials": stats["materials"],
            "game_mapping": asset_spec.get("game_mapping", []),
            "ao_bake": ao_stats,
        }
        manifest_assets.append(entry)
        built_objects.append((obj, asset_spec.get("gallery_pos", [0.0, 0.0, 0.0])))

    # Arrange assets cleanly in inspection rows for botanica.blend (after GLB exports at origin!)
    for obj, gpos in built_objects:
        obj.location = Vector((float(gpos[0]), float(gpos[1]), float(gpos[2])))
    bpy.context.view_layer.update()

    blend_path = out_dir / "botanica.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    blender_ver = ".".join(str(x) for x in getattr(bpy.app, "version", (0, 0, 0)))
    manifest = {
        "schema_version": int(spec.get("schema_version", 1)),
        "library": spec.get("library", "botanica"),
        "project": spec.get("project", "oficio-del-agua"),
        "blender_version": blender_ver,
        "units": spec.get("units", "meters"),
        "coordinate_convention": spec.get("coordinate_convention", {}),
        "blend_file": "botanica.blend",
        "asset_count": len(manifest_assets),
        "total_triangles": sum(a["triangles"] for a in manifest_assets),
        "total_glb_bytes": sum(a["glb_bytes"] for a in manifest_assets),
        "assets": manifest_assets,
    }

    manifest_path = out_dir / "botanica_manifest.json"
    with manifest_path.open("w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
        fh.write("\n")

    print(
        f"[botanica] Built {manifest['asset_count']} assets | "
        f"{manifest['total_triangles']} tris | "
        f"{manifest['total_glb_bytes']} bytes GLB | "
        f"Blender {blender_ver} -> {out_dir}"
    )
    for a in manifest_assets:
        sz = a["bbox_m"]["size"]
        print(
            f"  - {a['asset_id']:28s} [{a['category']:10s}] "
            f"verts={a['vertices']:4d} tris={a['triangles']:4d} "
            f"size=({sz[0]:.2f}x{sz[1]:.2f}x{sz[2]:.2f}m) bytes={a['glb_bytes']}"
        )
    return manifest


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_cli_args(argv)
    build_library(
        out_dir=Path(args.out_dir),
        spec_path=Path(args.spec),
        only_ids=args.only,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
