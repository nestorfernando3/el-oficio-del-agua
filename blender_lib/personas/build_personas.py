#!/usr/bin/env python3
"""Constructor headless en Blender para el reparto articulado de `oficio-del-agua`.

Uso (Blender 3.6 LTS - 4.2 LTS, local o nube):
    blender --background --factory-startup --python-exit-code 1 \\
        --python build_personas.py -- --out-dir <DIR> [--only melchor,candelaria] [--skip-blend]

Produce en <DIR>:
    - <DIR>/glb/<who>.glb (10 partes articuladas por personaje, sin Draco, COLOR_0 en *_head)
    - <DIR>/personas_manifest.json
    - <DIR>/reparto.blend (salvo que se indique --skip-blend)
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Dict, List, Optional, Sequence

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

try:
    import bpy
except ImportError:  # Permite importar utilidades de CLI y validar sintaxis fuera de Blender.
    bpy = None

from reparto import (  # noqa: E402
    CAST,
    CAST_IDS,
    CAST_INDEX,
    CAST_META,
    PARTS,
    build_character_blender,
    export_character_glb,
    verify_glb_contract,
)


def resolve_requested_ids(raw_only: Optional[Sequence[str]]) -> List[str]:
    """Resolve `--only` values accepting comma-separated and/or space-separated IDs."""
    if not raw_only:
        return list(CAST_IDS)
    requested: List[str] = []
    for item in raw_only:
        for token in str(item).replace(';', ',').split(','):
            cid = token.strip().lower()
            if cid and cid not in requested:
                requested.append(cid)
    if not requested:
        return list(CAST_IDS)
    unknown = [cid for cid in requested if cid not in CAST_INDEX]
    if unknown:
        raise ValueError(
            f"Unknown persona ID(s): {', '.join(unknown)}. Valid IDs: {', '.join(CAST_IDS)}"
        )
    return requested


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    raw = list(sys.argv if argv is None else argv)
    user_args = raw[raw.index('--') + 1 :] if '--' in raw else raw[1:]
    parser = argparse.ArgumentParser(
        prog='build_personas.py',
        description='Build articulated character GLBs (10 parts per character) for oficio-del-agua.',
    )
    parser.add_argument(
        '--out-dir',
        required=True,
        help='Output directory for glb/, personas_manifest.json, and reparto.blend.',
    )
    parser.add_argument(
        '--only',
        nargs='*',
        default=None,
        help='Subset of character IDs (comma-separated or space-separated). Defaults to all 10.',
    )
    parser.add_argument(
        '--skip-blend',
        action='store_true',
        help='Skip writing reparto.blend (still exports GLBs and personas_manifest.json).',
    )
    return parser.parse_args(user_args)


def _reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    if hasattr(scene, 'unit_settings'):
        scene.unit_settings.system = 'METRIC'
        scene.unit_settings.scale_length = 1.0


def build_personas(
    out_dir: Path,
    only_ids: Optional[Sequence[str]] = None,
    skip_blend: bool = False,
) -> Dict[str, object]:
    if bpy is None:
        raise RuntimeError('build_personas must run inside Blender (bpy module not found).')

    selected_ids = resolve_requested_ids(only_ids)
    out_dir = Path(out_dir).resolve()
    glb_dir = out_dir / 'glb'
    glb_dir.mkdir(parents=True, exist_ok=True)

    _reset_scene()
    materials_cache: Dict[str, object] = {}
    manifest_assets: List[Dict[str, object]] = []
    built_collections = []

    for who in selected_ids:
        idx = CAST_INDEX[who]
        col, objects, _part_stats = build_character_blender(idx, materials_cache)

        glb_rel = f'glb/{who}.glb'
        glb_abs = glb_dir / f'{who}.glb'
        export_character_glb(objects, glb_abs)
        verified = verify_glb_contract(glb_abs, who)

        meta = CAST_META.get(who, {})
        entry: Dict[str, object] = {
            'asset_id': who,
            'category': 'personas',
            'chapter': meta.get('chapter', 'cap-01-oficio-del-agua'),
            'role': meta.get('role', who.title()),
            'glb_file': glb_rel,
            'glb_bytes': verified['glb_bytes'],
            'part_count': verified['part_count'],
            'parts': verified['parts'],
            'vertices': verified['vertices'],
            'triangles': verified['triangles'],
            'head_vertices': verified['head_vertices'],
            'head_max_abs_m': verified['head_max_abs_m'],
            'head_has_color_0': verified['head_has_color_0'],
            'head_materials': verified['head_materials'],
            'materials': verified['materials'],
            'bbox_m': verified['bbox_m'],
            'facing_axis': '-Z',
        }
        manifest_assets.append(entry)
        built_collections.append(col)

    # Arrange cast side-by-side in reparto.blend ONLY after exporting GLBs at identity origin
    center_offset = (len(built_collections) - 1) * 0.5
    for slot, col in enumerate(built_collections):
        x_shift = (slot - center_offset) * 0.94
        for ob in col.objects:
            ob.location.x = x_shift
    bpy.context.view_layer.update()

    blend_name: Optional[str] = None
    if not skip_blend:
        blend_name = 'reparto.blend'
        bpy.ops.wm.save_as_mainfile(filepath=str(out_dir / blend_name))

    blender_ver = '.'.join(str(x) for x in getattr(bpy.app, 'version', (0, 0, 0)))
    manifest: Dict[str, object] = {
        'schema_version': 1,
        'library': 'personas',
        'project': 'oficio-del-agua',
        'blender_version': blender_ver,
        'units': 'meters',
        'coordinate_convention': {
            'blender_up': '+Z',
            'blender_forward': '+Y',
            'gltf_up': '+Y',
            'gltf_forward': '-Z',
            'ground_plane_blender_z': 0.0,
            'ground_plane_gltf_y': 0.0,
        },
        'parts_contract': list(PARTS),
        'blend_file': blend_name,
        'requested_ids': selected_ids,
        'asset_count': len(manifest_assets),
        'total_vertices': sum(int(a['vertices']) for a in manifest_assets),
        'total_triangles': sum(int(a['triangles']) for a in manifest_assets),
        'total_glb_bytes': sum(int(a['glb_bytes']) for a in manifest_assets),
        'assets': manifest_assets,
    }
    manifest_path = out_dir / 'personas_manifest.json'
    manifest_path.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + '\n',
        encoding='utf-8',
    )

    print(
        f"[personas] Built {manifest['asset_count']} character(s) "
        f"({', '.join(selected_ids)}) | "
        f"{manifest['total_triangles']} tris | "
        f"{int(manifest['total_glb_bytes']) / 1024:.1f} KiB GLB | Blender {blender_ver}"
    )
    for a in manifest_assets:
        print(
            f"  - {str(a['asset_id']):12s} parts={a['part_count']} "
            f"verts={int(a['vertices']):5d} head_verts={int(a['head_vertices']):5d} "
            f"head_|v|={float(a['head_max_abs_m']):.4f}m bytes={a['glb_bytes']}"
        )
    return manifest


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    build_personas(
        out_dir=Path(args.out_dir),
        only_ids=args.only,
        skip_blend=bool(args.skip_blend),
    )
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
