#!/usr/bin/env python3
"""
Pre-upload privacy & hygiene auditor for Kaggle CPU Blender batch staging.

Copies ONLY modeling source files (.py, .json) from:
  - <oficio_dir>/blender_lib/arquitectura/
  - <oficio_dir>/blender_lib/botanica/
into a clean staging directory, and audits both staged files and
run_blender_batch.py to guarantee zero private data, credentials, local Mac
paths, or base game files ever leave the machine.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path
from typing import Dict, List, Tuple

ALLOWED_EXTENSIONS = {".py", ".json"}
IGNORED_NAMES = {"__pycache__", ".DS_Store", ".git", ".pytest_cache"}

FORBIDDEN_PATTERNS: List[Tuple[str, re.Pattern[str]]] = [
    ("local_macos_path", re.compile(r"/Users/[^\s'\"`]+")),
    ("local_linux_home", re.compile(r"/home/[^\s'\"`]+")),
    ("local_windows_path", re.compile(r"[A-Za-z]:\\Users\\[^\s'\"`]+")),
    ("kaggle_secret", re.compile(r"(KAGGLE_KEY|KAGGLE_API_TOKEN|kaggle\.json)", re.IGNORECASE)),
    ("generic_secret", re.compile(r"(PRIVATE KEY|BEGIN RSA|API_SECRET|ACCESS_TOKEN)\b")),
    ("email_address", re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")),
    ("env_file_ref", re.compile(r"(^|[^\w])\.env($|[^\w])")),
]


def scan_text_file(path: Path) -> List[str]:
    findings: List[str] = []
    text = path.read_text(encoding="utf-8", errors="replace")
    for line_no, line in enumerate(text.splitlines(), start=1):
        for label, pat in FORBIDDEN_PATTERNS:
            m = pat.search(line)
            if m:
                findings.append(f"{path.name}:{line_no}: matched {label} ({m.group(0)!r})")
    return findings


def stage_and_audit(oficio_dir: Path, stage_dir: Path, runner_script: Path) -> Dict[str, object]:
    lib_root = oficio_dir / "blender_lib"
    if stage_dir.exists():
        shutil.rmtree(stage_dir)
    stage_dir.mkdir(parents=True, exist_ok=True)

    staged_files: List[Dict[str, object]] = []
    findings: List[str] = []

    for lib in ("arquitectura", "botanica", "encantos_y_mundo"):
        src_dir = lib_root / lib
        if not src_dir.is_dir():
            raise FileNotFoundError(f"Missing modeling directory: {src_dir}")
        dst_dir = stage_dir / lib
        dst_dir.mkdir(parents=True, exist_ok=True)

        found_entry = False
        for src in sorted(src_dir.rglob("*")):
            if any(part in IGNORED_NAMES for part in src.parts):
                continue
            if src.is_dir():
                continue
            if src.suffix.lower() not in ALLOWED_EXTENSIONS:
                continue
            # Skip purely local test files if named test_* to keep Kaggle input minimal
            if src.name.startswith("test_") or src.name.startswith("verify_"):
                continue
            rel = src.relative_to(src_dir)
            dst = dst_dir / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            if src.name == f"build_{lib}.py":
                found_entry = True
            staged_files.append(
                {
                    "library": lib,
                    "path": f"{lib}/{rel.as_posix()}",
                    "bytes": dst.stat().st_size,
                }
            )
            findings.extend(scan_text_file(dst))

        if not found_entry:
            raise FileNotFoundError(f"Missing entry script build_{lib}.py in {src_dir}")

    # Stage shared BVH AO baker + arquitectura AO wrapper
    ao_baker = lib_root / "bake_vertex_ao.py"
    if ao_baker.is_file():
        dst_ao = stage_dir / "bake_vertex_ao.py"
        shutil.copy2(ao_baker, dst_ao)
        staged_files.append({"library": "shared", "path": "bake_vertex_ao.py", "bytes": dst_ao.stat().st_size})
        findings.extend(scan_text_file(dst_ao))

    arq_ao = runner_script.parent / "run_arquitectura_ao.py"
    if arq_ao.is_file():
        dst_arq_ao = stage_dir / "run_arquitectura_ao.py"
        shutil.copy2(arq_ao, dst_arq_ao)
        staged_files.append({"library": "shared", "path": "run_arquitectura_ao.py", "bytes": dst_arq_ao.stat().st_size})
        findings.extend(scan_text_file(dst_arq_ao))

    if not runner_script.is_file():
        raise FileNotFoundError(f"Missing runner script: {runner_script}")
    findings.extend(scan_text_file(runner_script))

    return {
        "ok": len(findings) == 0,
        "staged_count": len(staged_files),
        "staged_bytes": sum(int(f["bytes"]) for f in staged_files),
        "staged_files": staged_files,
        "runner_script": runner_script.name,
        "findings": findings,
    }


def main(argv: List[str]) -> int:
    parser = argparse.ArgumentParser(description="Stage and audit Blender modeling scripts for Kaggle.")
    parser.add_argument("--oficio-dir", required=True, help="Path to oficio-del-agua directory.")
    parser.add_argument("--stage-dir", required=True, help="Clean staging directory to create.")
    parser.add_argument(
        "--runner",
        default=str(Path(__file__).resolve().parent / "run_blender_batch.py"),
        help="Path to run_blender_batch.py",
    )
    args = parser.parse_args(argv)

    report = stage_and_audit(Path(args.oficio_dir), Path(args.stage_dir), Path(args.runner))
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
