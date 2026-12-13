#!/usr/bin/env python3
"""Headless Blender wrapper that runs `build_arquitectura.py` with BVH Vertex AO baking.

Allows baking raytraced Vertex AO + warm/cool sky bounce into `COLOR_0` on every
arquitectura asset without modifying `blender_lib/arquitectura/*`.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Dict, List, Optional, Sequence


def main(argv: Optional[Sequence[str]] = None) -> int:
    import bpy  # noqa: E402

    raw = list(sys.argv if argv is None else argv)
    user_args = raw[raw.index("--") + 1 :] if "--" in raw else raw[1:]

    # Locate sibling/staged `arquitectura/` and `bake_vertex_ao.py`
    here = Path(__file__).resolve().parent
    roots = [here, here.parent, here.parent / "blender_lib"]
    arq_dir: Optional[Path] = None
    for r in roots:
        cand = r / "arquitectura"
        if (cand / "build_arquitectura.py").is_file():
            arq_dir = cand
            break
    if arq_dir is None:
        raise FileNotFoundError(f"Could not find arquitectura/build_arquitectura.py near {here}")

    for p in (str(arq_dir), str(arq_dir.parent), str(here)):
        if p not in sys.path:
            sys.path.insert(0, p)

    import bake_vertex_ao as ao_mod  # noqa: E402
    import build_arquitectura as ba  # noqa: E402

    ao_stats_by_id: Dict[str, Dict[str, object]] = {}

    orig_build_kwargs = ba.build_filtered_gltf_kwargs
    orig_export = ba.export_single_object_glb

    def patched_gltf_kwargs(bpy_mod, filepath: str) -> Dict[str, object]:
        base = orig_build_kwargs(bpy_mod, filepath)
        return ao_mod.configure_gltf_vertex_color_kwargs(bpy_mod, base)

    def patched_export(bpy_mod, obj, filepath: str) -> int:
        stats = ao_mod.bake_vertex_ao(obj, num_rays=56)
        ao_stats_by_id[obj.name] = stats
        print(
            f"  [AO] {obj.name:28s} verts={stats['vertices']:5d} "
            f"ao=({stats['min_ao']:.2f}/{stats['mean_ao']:.2f}/{stats['max_ao']:.2f}) "
            f"{stats['elapsed_sec']:.2f}s",
            flush=True,
        )
        return orig_export(bpy_mod, obj, filepath)

    ba.build_filtered_gltf_kwargs = patched_gltf_kwargs
    ba.export_single_object_glb = patched_export

    args = ba.parse_args(user_args)
    only_list = [x.strip() for x in args.only.split(",") if x.strip()] if args.only else []
    ba.build_library(bpy, args.out_dir, only_ids=only_list, skip_blend=args.skip_blend)

    # Enrich arquitectura_manifest.json with AO bake stats
    mf_path = Path(args.out_dir).resolve() / "arquitectura_manifest.json"
    if mf_path.is_file():
        mf = json.loads(mf_path.read_text(encoding="utf-8"))
        for entry in mf.get("assets", []):
            aid = entry.get("asset_id")
            if aid in ao_stats_by_id:
                entry["ao_bake"] = ao_stats_by_id[aid]
        mf_path.write_text(json.dumps(mf, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
