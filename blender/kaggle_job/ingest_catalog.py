#!/usr/bin/env python3
"""
Ingest and independently verify Blender catalog artifacts downloaded from Colab/Kaggle
into `oficio-del-agua/blender/` (preserving `kaggle_job/` untouched).
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

import run_blender_batch as verifier


def locate_payload_root(src: Path) -> Path:
    """Locate the directory containing arquitectura.blend / botanica.blend / glb/."""
    for cand in (src, src / "out"):
        if (cand / "glb").is_dir() and (cand / "arquitectura.blend").is_file():
            return cand
    found = list(src.rglob("arquitectura.blend"))
    if found:
        return found[0].parent
    raise FileNotFoundError(f"Could not find arquitectura.blend and glb/ under {src}")


def ingest(src: Path, dest: Path) -> dict:
    root = locate_payload_root(src)
    dest.mkdir(parents=True, exist_ok=True)
    dest_glb = dest / "glb"
    if dest_glb.exists():
        shutil.rmtree(dest_glb)
    dest_glb.mkdir(parents=True, exist_ok=True)

    copied_files: list[str] = []
    for name in (
        "arquitectura.blend",
        "botanica.blend",
        "encantos_y_mundo.blend",
        "arquitectura_manifest.json",
        "botanica_manifest.json",
        "encantos_y_mundo_manifest.json",
        "catalog_manifest.json",
        "verification_report.json",
    ):
        s = root / name
        if s.is_file():
            shutil.copy2(s, dest / name)
            copied_files.append(name)

    src_glb = root / "glb"
    if not src_glb.is_dir():
        raise FileNotFoundError(f"Missing glb/ directory under {root}")
    for gp in sorted(src_glb.glob("*.glb")):
        shutil.copy2(gp, dest_glb / gp.name)
        copied_files.append(f"glb/{gp.name}")

    # Preserve blender_version & source from remote verification_report.json if present
    remote_ver = "unknown"
    remote_src = "remote"
    remote_runs = []
    remote_rep_path = root / "verification_report.json"
    if remote_rep_path.is_file():
        try:
            rr = json.loads(remote_rep_path.read_text(encoding="utf-8"))
            remote_ver = rr.get("blender_version", remote_ver)
            remote_src = rr.get("blender_source", remote_src)
            remote_runs = rr.get("runs", [])
        except Exception:
            pass

    catalog, report = verifier.verify_and_build_catalog(
        out_dir=dest,
        blender_version=remote_ver,
        blender_source=remote_src,
        run_results=remote_runs,
    )
    return {
        "source_root": str(root),
        "dest": str(dest),
        "copied_count": len(copied_files),
        "status": report["status"],
        "summary": report["summary"],
        "catalog_summary": catalog["summary"],
        "warnings": report["warnings"],
        "errors": report["errors"],
    }


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(description="Ingest & verify Colab/Kaggle Blender outputs into oficio-del-agua/blender/.")
    p.add_argument("--src", required=True, help="Downloaded output directory (e.g. /tmp/macondo-swarm.ycjYIG/colab-out).")
    p.add_argument("--dest", required=True, help="Destination catalog directory (e.g. oficio-del-agua/blender).")
    args = p.parse_args(argv)
    res = ingest(Path(args.src), Path(args.dest))
    print(json.dumps(res, indent=2, ensure_ascii=False))
    return 0 if res["status"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
