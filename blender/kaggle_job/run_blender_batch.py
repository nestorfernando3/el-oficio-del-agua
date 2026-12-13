#!/usr/bin/env python3
"""
Kaggle CPU headless batch runner for the `oficio-del-agua` Blender asset library.

Executes inside a private Kaggle CPU Linux x86_64 VM:
  1. Downloads and unpacks an official portable Blender LTS (4.2 LTS or 3.6 LTS)
     into /tmp/blender (keeping /kaggle/working clean).
  2. Discovers build_arquitectura.py and build_botanica.py from KAGGLE_IN
     (extracting any dataset-uploaded zip archives automatically into /tmp).
  3. Runs both scripts with:
       blender --background --factory-startup --python-exit-code 1 \
               --python <script> -- --out-dir <KAGGLE_OUT>
  4. Strictly verifies every generated .blend and .glb binary (headers, chunks,
     non-empty meshes/nodes, zero external references, no Draco requirement) and
     cross-checks them against arquitectura_manifest.json and botanica_manifest.json.
  5. Writes catalog_manifest.json and verification_report.json to <KAGGLE_OUT>.

Uses Python standard library only. No local workstation paths or private data.
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import time
import urllib.error
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


GLB_MAGIC = b"glTF"
GLB_VERSION = 2
CHUNK_TYPE_JSON = 0x4E4F534A  # b"JSON"
CHUNK_TYPE_BIN = 0x004E4942   # b"BIN\x00"

BLENDER_RELEASE_INDEXES = [
    ("4.2", "https://download.blender.org/release/Blender4.2/"),
    ("4.2", "https://ftp.nluug.nl/pub/graphics/blender/release/Blender4.2/"),
    ("4.2", "https://mirrors.ocf.berkeley.edu/blender/release/Blender4.2/"),
    ("3.6", "https://download.blender.org/release/Blender3.6/"),
    ("3.6", "https://ftp.nluug.nl/pub/graphics/blender/release/Blender3.6/"),
    ("3.6", "https://mirrors.ocf.berkeley.edu/blender/release/Blender3.6/"),
]

BLENDER_FALLBACK_URLS = [
    "https://download.blender.org/release/Blender4.2/blender-4.2.7-linux-x64.tar.xz",
    "https://download.blender.org/release/Blender4.2/blender-4.2.6-linux-x64.tar.xz",
    "https://download.blender.org/release/Blender4.2/blender-4.2.5-linux-x64.tar.xz",
    "https://download.blender.org/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz",
    "https://download.blender.org/release/Blender4.2/blender-4.2.0-linux-x64.tar.xz",
    "https://ftp.nluug.nl/pub/graphics/blender/release/Blender4.2/blender-4.2.7-linux-x64.tar.xz",
    "https://ftp.nluug.nl/pub/graphics/blender/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz",
    "https://download.blender.org/release/Blender3.6/blender-3.6.20-linux-x64.tar.xz",
    "https://download.blender.org/release/Blender3.6/blender-3.6.17-linux-x64.tar.xz",
    "https://download.blender.org/release/Blender3.6/blender-3.6.5-linux-x64.tar.xz",
]

REQUIRED_LIBRARIES = ("arquitectura", "botanica", "encantos_y_mundo")


def log(msg: str) -> None:
    ts = datetime.now(timezone.utc).strftime("%H:%M:%S")
    print(f"[{ts}][blender-batch] {msg}", flush=True)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def discover_blender_urls() -> List[str]:
    urls: List[str] = []
    override = os.environ.get("BLENDER_URL", "").strip()
    if override:
        urls.append(override)

    headers = {"User-Agent": "oficio-del-agua-blender-batch/1.0"}
    for series, index_url in BLENDER_RELEASE_INDEXES:
        try:
            req = urllib.request.Request(index_url, headers=headers)
            with urllib.request.urlopen(req, timeout=20) as resp:
                html = resp.read().decode("utf-8", errors="ignore")
            pattern = re.compile(
                rf"blender-{re.escape(series)}\.(\d+)-linux-x64\.tar\.xz"
            )
            matches = pattern.findall(html)
            if matches:
                patches = sorted({int(m) for m in matches}, reverse=True)
                for patch in patches[:2]:
                    candidate = f"{index_url}blender-{series}.{patch}-linux-x64.tar.xz"
                    if candidate not in urls:
                        urls.append(candidate)
                # Once we found the official 4.2 LTS candidates, keep fallbacks after
                if series == "4.2" and len(urls) >= 2:
                    break
        except Exception as exc:
            log(f"Index probe skipped for {index_url}: {exc}")

    for fallback in BLENDER_FALLBACK_URLS:
        if fallback not in urls:
            urls.append(fallback)
    return urls


def download_file(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    if tmp.exists():
        tmp.unlink()
    headers = {"User-Agent": "oficio-del-agua-blender-batch/1.0"}
    req = urllib.request.Request(url, headers=headers)
    t0 = time.monotonic()
    with urllib.request.urlopen(req, timeout=60) as resp:
        total = int(resp.headers.get("Content-Length") or 0)
        downloaded = 0
        last_report = 0
        with tmp.open("wb") as out:
            while True:
                buf = resp.read(1024 * 1024)
                if not buf:
                    break
                out.write(buf)
                downloaded += len(buf)
                if downloaded - last_report >= 50 * 1024 * 1024:
                    pct = f" ({100.0 * downloaded / total:.1f}%)" if total else ""
                    log(f"Downloaded {downloaded / (1024 * 1024):.1f} MB{pct}")
                    last_report = downloaded
    if downloaded < 50 * 1024 * 1024:
        tmp.unlink(missing_ok=True)
        raise RuntimeError(f"Downloaded archive unexpectedly small ({downloaded} bytes) from {url}")
    tmp.replace(dest)
    dt = time.monotonic() - t0
    log(f"Download complete: {downloaded / (1024 * 1024):.1f} MB in {dt:.1f}s")


def ensure_blender_runtime_libs() -> None:
    if os.geteuid() != 0:
        return
    if not shutil.which("apt-get"):
        return
    pkgs = [
        "libgl1",
        "libxi6",
        "libxrender1",
        "libxfixes3",
        "libxxf86vm1",
        "libxkbcommon0",
        "libsm6",
        "libice6",
        "libx11-6",
    ]
    log(f"Installing minimal headless X11/GL runtime libs for Blender: {' '.join(pkgs)}")
    subprocess.run(["apt-get", "update", "-qq"], check=False)
    subprocess.run(
        ["apt-get", "install", "-y", "-qq", "--no-install-recommends", *pkgs],
        check=False,
    )


def verify_blender_binary(blender_bin: Path) -> str:
    proc = subprocess.run(
        [str(blender_bin), "--version"],
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0 and "shared libraries" in (proc.stderr + proc.stdout):
        ensure_blender_runtime_libs()
        proc = subprocess.run(
            [str(blender_bin), "--version"],
            capture_output=True,
            text=True,
        )
    if proc.returncode != 0:
        raise RuntimeError(
            f"Blender --version failed (rc={proc.returncode}):\n"
            f"STDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
        )
    first_line = next((ln.strip() for ln in proc.stdout.splitlines() if ln.strip()), "Blender (unknown)")
    return first_line


def find_mounted_blender_archive() -> Optional[Path]:
    """Check /kaggle/input for pre-mounted official Blender LTS tar.xz archives (offline-safe)."""
    input_root = Path("/kaggle/input")
    if not input_root.is_dir():
        return None
    for pattern in (
        "**/blender-4.2*-linux-x64.tar.xz",
        "**/blender-4.1*-linux-x64.tar.xz",
        "**/blender-3.6*-linux-x64.tar.xz",
        "**/blender-*-linux-x64.tar.xz",
    ):
        matches = sorted(input_root.glob(pattern))
        for m in matches:
            if m.is_file() and m.stat().st_size > 50 * 1024 * 1024:
                return m
    return None


def install_portable_blender(install_root: Path) -> Tuple[Path, str, str]:
    """Locate pre-mounted or download official Linux x86_64 Blender LTS into install_root."""
    existing = sorted(install_root.glob("**/blender"))
    for cand in existing:
        if cand.is_file() and os.access(cand, os.X_OK):
            ver = verify_blender_binary(cand)
            log(f"Reusing existing portable Blender: {cand} ({ver})")
            return cand, ver, "preinstalled"

    install_root.mkdir(parents=True, exist_ok=True)
    mounted_archive = find_mounted_blender_archive()
    chosen_url = ""
    delete_archive = False

    if mounted_archive is not None:
        archive_path = mounted_archive
        chosen_url = f"mounted:{mounted_archive}"
        log(f"Using pre-mounted offline Blender archive: {archive_path} ({archive_path.stat().st_size / (1024 * 1024):.1f} MB)")
    else:
        archive_path = Path("/tmp/blender_download/blender-linux-x64.tar.xz")
        delete_archive = True
        urls = discover_blender_urls()
        last_err: Optional[Exception] = None
        for url in urls:
            log(f"Trying Blender archive: {url}")
            try:
                download_file(url, archive_path)
                chosen_url = url
                break
            except Exception as exc:
                last_err = exc
                log(f"Failed downloading {url}: {exc}")

        if not chosen_url:
            raise RuntimeError(f"Could not download Blender LTS from any candidate URL. Last error: {last_err}")

    log(f"Extracting {archive_path} into {install_root}...")
    t0 = time.monotonic()
    subprocess.run(
        ["tar", "-xf", str(archive_path), "-C", str(install_root)],
        check=True,
    )
    if delete_archive:
        archive_path.unlink(missing_ok=True)
    log(f"Extracted Blender in {time.monotonic() - t0:.1f}s")

    candidates = [
        p for p in sorted(install_root.glob("**/blender"))
        if p.is_file() and os.access(p, os.X_OK)
    ]
    if not candidates:
        raise RuntimeError(f"No executable 'blender' binary found under {install_root}")

    blender_bin = candidates[0]
    ver = verify_blender_binary(blender_bin)
    log(f"Blender ready: {blender_bin} -> {ver}")
    return blender_bin, ver, chosen_url


def unpack_input_sources(in_dir: Path, stage_dir: Path) -> List[Path]:
    """Return roots to search for build_*.py, unpacking any .zip files from Kaggle dataset."""
    roots: List[Path] = []
    if in_dir.exists():
        roots.append(in_dir)
        zips = sorted(in_dir.rglob("*.zip"))
        if zips:
            stage_dir.mkdir(parents=True, exist_ok=True)
            for zf_path in zips:
                dest = stage_dir / zf_path.stem
                dest.mkdir(parents=True, exist_ok=True)
                log(f"Unpacking input archive {zf_path.name} -> {dest}")
                with zipfile.ZipFile(zf_path, "r") as zf:
                    zf.extractall(dest)
            roots.append(stage_dir)
    return roots


def find_library_script(search_roots: List[Path], lib_name: str) -> Path:
    targets = [f"run_{lib_name}_ao.py", f"build_{lib_name}.py"] if lib_name == "arquitectura" else [f"build_{lib_name}.py"]
    for target in targets:
        found: List[Path] = []
        for root in search_roots:
            for p in sorted(root.rglob(target)):
                if p.is_file():
                    found.append(p)
        if found:
            return found[0]
    listing: List[str] = []
    for root in search_roots:
        if root.exists():
            listing.extend(str(p.relative_to(root)) for p in sorted(root.rglob("*"))[:50])
    raise FileNotFoundError(
        f"Could not locate {targets} under {[str(r) for r in search_roots]}. "
        f"Sample entries: {listing}"
    )


def run_blender_library(
    blender_bin: Path,
    lib_name: str,
    script_path: Path,
    out_dir: Path,
) -> Dict[str, Any]:
    cmd = [
        str(blender_bin),
        "--background",
        "--factory-startup",
        "--python-exit-code",
        "1",
        "--python",
        str(script_path),
        "--",
        "--out-dir",
        str(out_dir),
    ]
    env = os.environ.copy()
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    env["BLENDER_USER_CONFIG"] = "/tmp/blender_user_config"
    env["BLENDER_USER_CACHE"] = "/tmp/blender_user_cache"
    prev_py = env.get("PYTHONPATH", "")
    env["PYTHONPATH"] = (
        f"{script_path.parent}:{prev_py}" if prev_py else str(script_path.parent)
    )

    log(f"Running {lib_name}: {' '.join(cmd)}")
    t0 = time.monotonic()
    proc = subprocess.run(
        cmd,
        cwd=str(script_path.parent),
        env=env,
        capture_output=True,
        text=True,
    )
    elapsed = round(time.monotonic() - t0, 2)

    if proc.stdout:
        tail = proc.stdout.splitlines()[-40:]
        print(f"--- [{lib_name} stdout tail] ---\n" + "\n".join(tail), flush=True)
    if proc.stderr:
        tail = proc.stderr.splitlines()[-40:]
        print(f"--- [{lib_name} stderr tail] ---\n" + "\n".join(tail), file=sys.stderr, flush=True)

    result = {
        "library": lib_name,
        "script": script_path.name,
        "returncode": proc.returncode,
        "elapsed_sec": elapsed,
        "stdout_lines": len(proc.stdout.splitlines()),
        "stderr_lines": len(proc.stderr.splitlines()),
    }
    if proc.returncode != 0:
        result["error_tail"] = "\n".join((proc.stderr or proc.stdout).splitlines()[-30:])
        raise RuntimeError(
            f"Blender build failed for '{lib_name}' (rc={proc.returncode}, {elapsed}s):\n"
            f"{result['error_tail']}"
        )
    log(f"Completed {lib_name} in {elapsed}s")
    return result


def verify_blend_file(path: Path) -> Dict[str, Any]:
    errors: List[str] = []
    warnings: List[str] = []
    if not path.is_file():
        return {"file": path.name, "ok": False, "errors": ["file missing"], "bytes": 0}

    size = path.stat().st_size
    if size <= 0:
        errors.append("file size is 0")

    raw_prefix = b""
    effective_prefix = b""
    compression = "none"
    with path.open("rb") as f:
        raw_prefix = f.read(16)

    if raw_prefix.startswith(b"BLENDER"):
        effective_prefix = raw_prefix
    elif raw_prefix.startswith(b"\x1f\x8b"):
        compression = "gzip"
        try:
            with gzip.open(path, "rb") as gz:
                effective_prefix = gz.read(16)
        except Exception as exc:
            errors.append(f"gzip decode error: {exc}")
    elif raw_prefix.startswith(b"\x28\xb5\x2f\xfd"):
        compression = "zstd"
        # Blender 3.x+ supports zstd-compressed .blend; try python zstd / CLI if present
        zstd_bin = shutil.which("zstd")
        if zstd_bin:
            proc = subprocess.run(
                [zstd_bin, "-dc", str(path)],
                capture_output=True,
            )
            if proc.returncode == 0:
                effective_prefix = proc.stdout[:16]
            else:
                errors.append("zstd decompression failed")
        else:
            warnings.append("zstd-compressed .blend detected; prefer uncompressed .blend")
            effective_prefix = b""
    else:
        errors.append(f"invalid .blend header bytes: {raw_prefix[:12]!r}")

    header_version = ""
    if effective_prefix:
        if not effective_prefix.startswith(b"BLENDER"):
            errors.append(f"decompressed header is not BLENDER: {effective_prefix[:12]!r}")
        else:
            # Classic header: BLENDER[_|-][v|V]NNN  (e.g. BLENDER-v402)
            # Blender 5.0+ large header: BLENDER...
            header_version = effective_prefix[:12].decode("ascii", errors="replace")

    return {
        "file": path.name,
        "ok": len(errors) == 0,
        "bytes": size,
        "sha256": sha256_file(path),
        "compression": compression,
        "header": header_version,
        "raw_blender_magic": raw_prefix.startswith(b"BLENDER"),
        "warnings": warnings,
        "errors": errors,
    }


def _count_gltf_geometry(gltf: Dict[str, Any]) -> Tuple[int, int]:
    """Compute (vertices, triangles) across all meshes/primitives in glTF JSON."""
    accessors = gltf.get("accessors", [])
    total_verts = 0
    total_tris = 0
    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            attrs = prim.get("attributes", {})
            pos_idx = attrs.get("POSITION")
            v_count = 0
            if isinstance(pos_idx, int) and 0 <= pos_idx < len(accessors):
                v_count = int(accessors[pos_idx].get("count", 0))
                total_verts += v_count

            mode = prim.get("mode", 4)  # 4 = TRIANGLES
            idx_acc = prim.get("indices")
            if isinstance(idx_acc, int) and 0 <= idx_acc < len(accessors):
                elem_count = int(accessors[idx_acc].get("count", 0))
            else:
                elem_count = v_count

            if mode == 4:
                total_tris += elem_count // 3
            elif mode in (5, 6):  # TRIANGLE_STRIP / TRIANGLE_FAN
                total_tris += max(0, elem_count - 2)
    return total_verts, total_tris


def verify_glb_file(path: Path) -> Dict[str, Any]:
    errors: List[str] = []
    warnings: List[str] = []
    if not path.is_file():
        return {"file": path.name, "ok": False, "errors": ["file missing"], "bytes": 0}

    data = path.read_bytes()
    size = len(data)
    if size < 20:
        return {
            "file": path.name,
            "ok": False,
            "bytes": size,
            "errors": [f"file too small for GLB header ({size} bytes)"],
        }

    magic, version, declared_len = struct.unpack_from("<4sII", data, 0)
    if magic != GLB_MAGIC:
        errors.append(f"invalid GLB magic {magic!r} (expected b'glTF')")
    if version != GLB_VERSION:
        errors.append(f"unsupported GLB version {version} (expected 2)")
    if declared_len != size:
        errors.append(f"GLB length mismatch: header={declared_len}, actual={size}")

    offset = 12
    json_chunk: Optional[Dict[str, Any]] = None
    bin_chunk_len = 0
    chunk_idx = 0

    while offset + 8 <= size:
        chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
        offset += 8
        if offset + chunk_len > size:
            errors.append(f"chunk {chunk_idx} overflows file ({offset + chunk_len} > {size})")
            break
        payload = data[offset : offset + chunk_len]
        offset += chunk_len

        if chunk_idx == 0:
            if chunk_type != CHUNK_TYPE_JSON:
                errors.append(f"chunk 0 is not JSON (type=0x{chunk_type:08x})")
            else:
                try:
                    json_chunk = json.loads(payload.decode("utf-8"))
                except Exception as exc:
                    errors.append(f"invalid JSON chunk: {exc}")
        elif chunk_type == CHUNK_TYPE_BIN:
            bin_chunk_len = chunk_len
        chunk_idx += 1

    if offset != size and not errors:
        warnings.append(f"trailing {size - offset} bytes after last chunk")

    node_count = 0
    mesh_count = 0
    material_count = 0
    vertices = 0
    triangles = 0
    extensions_required: List[str] = []
    gltf_version = ""

    if isinstance(json_chunk, dict):
        gltf_version = str(json_chunk.get("asset", {}).get("version", ""))
        if not gltf_version.startswith("2."):
            errors.append(f"unexpected glTF asset.version '{gltf_version}'")

        nodes = json_chunk.get("nodes", [])
        meshes = json_chunk.get("meshes", [])
        materials = json_chunk.get("materials", [])
        buffers = json_chunk.get("buffers", [])
        images = json_chunk.get("images", [])
        extensions_required = list(json_chunk.get("extensionsRequired", []))

        node_count = len(nodes)
        mesh_count = len(meshes)
        material_count = len(materials)

        if node_count == 0:
            errors.append("glTF contains 0 nodes")
        if mesh_count == 0:
            errors.append("glTF contains 0 meshes")

        for ni, node in enumerate(nodes):
            if "mesh" in node:
                for tf_key in ("translation", "rotation", "scale", "matrix"):
                    if tf_key in node:
                        errors.append(f"node[{ni}] has non-identity transform '{tf_key}'")

        has_color0 = True
        for mi, m in enumerate(meshes):
            prims = m.get("primitives", [])
            if not prims:
                errors.append(f"mesh[{mi}] has 0 primitives")
            for pi, p in enumerate(prims):
                attrs = p.get("attributes", {})
                if "POSITION" not in attrs:
                    errors.append(f"mesh[{mi}].primitives[{pi}] missing POSITION attribute")
                if "COLOR_0" not in attrs:
                    has_color0 = False
                    errors.append(f"mesh[{mi}].primitives[{pi}] missing baked COLOR_0 attribute")

        for bi, buf in enumerate(buffers):
            uri = buf.get("uri")
            if uri:
                errors.append(f"buffer[{bi}] has external/non-GLB uri: {uri!r}")
            byte_len = int(buf.get("byteLength", 0))
            if bi == 0 and byte_len > bin_chunk_len:
                errors.append(
                    f"buffer[0].byteLength ({byte_len}) exceeds BIN chunk ({bin_chunk_len})"
                )

        for ii, img in enumerate(images):
            uri = img.get("uri")
            if uri:
                errors.append(f"image[{ii}] has external uri: {uri!r}")

        if "KHR_draco_mesh_compression" in extensions_required:
            errors.append("KHR_draco_mesh_compression is required (disallowed for standalone HTML)")

        vertices, triangles = _count_gltf_geometry(json_chunk)
        if vertices == 0 or triangles == 0:
            errors.append(f"empty mesh geometry (vertices={vertices}, triangles={triangles})")
        if vertices >= 65535:
            errors.append(f"vertex count {vertices} exceeds Uint16 limit (65535)")
    else:
        errors.append("missing valid JSON chunk")

    return {
        "file": path.name,
        "ok": len(errors) == 0,
        "bytes": size,
        "sha256": sha256_file(path),
        "gltf_version": gltf_version,
        "nodes": node_count,
        "meshes": mesh_count,
        "materials": material_count,
        "vertices": vertices,
        "triangles": triangles,
        "bin_chunk_bytes": bin_chunk_len,
        "extensions_required": extensions_required,
        "warnings": warnings,
        "errors": errors,
    }


def resolve_glb_path(out_dir: Path, glb_file_ref: str) -> Path:
    ref = Path(glb_file_ref)
    direct = out_dir / ref
    if direct.is_file():
        return direct
    in_glb = out_dir / "glb" / ref.name
    if in_glb.is_file():
        return in_glb
    return direct


def verify_and_build_catalog(
    out_dir: Path,
    blender_version: str,
    blender_source: str,
    run_results: List[Dict[str, Any]],
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    errors: List[str] = []
    warnings: List[str] = []

    blend_checks: Dict[str, Dict[str, Any]] = {}
    for lib in REQUIRED_LIBRARIES:
        bp = out_dir / f"{lib}.blend"
        chk = verify_blend_file(bp)
        blend_checks[f"{lib}.blend"] = chk
        if not chk["ok"]:
            errors.append(f"{lib}.blend: {'; '.join(chk['errors'])}")

    glb_dir = out_dir / "glb"
    disk_glbs = sorted(glb_dir.glob("*.glb")) if glb_dir.is_dir() else []
    glb_checks: Dict[str, Dict[str, Any]] = {}
    for gp in disk_glbs:
        chk = verify_glb_file(gp)
        glb_checks[gp.name] = chk
        if not chk["ok"]:
            errors.append(f"glb/{gp.name}: {'; '.join(chk['errors'])}")

    if not disk_glbs:
        errors.append("No .glb files found in out/glb/")

    libraries_meta: Dict[str, Any] = {}
    merged_assets: List[Dict[str, Any]] = []
    seen_ids: Dict[str, str] = {}
    referenced_glbs: set[str] = set()
    category_counts: Dict[str, int] = {}

    for lib in REQUIRED_LIBRARIES:
        mf_path = out_dir / f"{lib}_manifest.json"
        if not mf_path.is_file():
            errors.append(f"Missing library manifest: {mf_path.name}")
            continue
        try:
            mf = json.loads(mf_path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"Invalid JSON in {mf_path.name}: {exc}")
            continue

        assets_list = mf.get("assets", [])
        if not isinstance(assets_list, list) or not assets_list:
            errors.append(f"{mf_path.name} has empty or missing 'assets' list")
            continue

        lib_glb_bytes = 0
        for entry in assets_list:
            aid = str(entry.get("asset_id", "")).strip()
            if not aid:
                errors.append(f"{mf_path.name} contains entry without asset_id")
                continue
            if aid in seen_ids:
                errors.append(
                    f"Duplicate asset_id '{aid}' in '{lib}' (already in '{seen_ids[aid]}')"
                )
            seen_ids[aid] = lib

            glb_ref = str(entry.get("glb_file", f"glb/{aid}.glb"))
            resolved = resolve_glb_path(out_dir, glb_ref)
            if not resolved.is_file():
                errors.append(f"Asset '{aid}' references missing GLB '{glb_ref}'")
                continue

            referenced_glbs.add(resolved.name)
            gchk = glb_checks.get(resolved.name)
            if gchk is None:
                gchk = verify_glb_file(resolved)
                glb_checks[resolved.name] = gchk
                if not gchk["ok"]:
                    errors.append(f"Asset '{aid}' GLB failed verification: {gchk['errors']}")

            rel_glb = str(resolved.relative_to(out_dir)).replace("\\", "/")
            lib_glb_bytes += gchk["bytes"]
            cat = str(entry.get("category", "uncategorized"))
            category_counts[cat] = category_counts.get(cat, 0) + 1

            enriched = dict(entry)
            enriched["library"] = lib
            enriched["glb_file"] = rel_glb
            enriched["glb_bytes"] = gchk["bytes"]
            enriched["glb_sha256"] = gchk["sha256"]
            enriched["verified_vertices"] = gchk["vertices"]
            enriched["verified_triangles"] = gchk["triangles"]
            merged_assets.append(enriched)

        blend_info = blend_checks.get(f"{lib}.blend", {})
        libraries_meta[lib] = {
            "manifest_file": mf_path.name,
            "blend_file": f"{lib}.blend",
            "blend_bytes": blend_info.get("bytes", 0),
            "blend_sha256": blend_info.get("sha256", ""),
            "blender_version": mf.get("blender_version", blender_version),
            "asset_count": len(assets_list),
            "glb_bytes": lib_glb_bytes,
        }

    orphan_glbs = sorted(set(glb_checks.keys()) - referenced_glbs)
    if orphan_glbs:
        warnings.append(f"Unreferenced .glb files on disk: {orphan_glbs}")

    total_glb_bytes = sum(a.get("glb_bytes", 0) for a in merged_assets)
    total_blend_bytes = sum(v.get("bytes", 0) for v in blend_checks.values())
    total_triangles = sum(a.get("verified_triangles", 0) for a in merged_assets)
    total_vertices = sum(a.get("verified_vertices", 0) for a in merged_assets)

    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    catalog_manifest = {
        "schema_version": 1,
        "project": "oficio-del-agua",
        "generated_at_utc": now_utc,
        "blender_version": blender_version,
        "coordinate_convention": {
            "units": "meters",
            "blender_up": "+Z",
            "blender_forward": "-Y",
            "gltf_up": "+Y",
            "gltf_forward": "+Z",
            "ground_plane_gltf_y": 0.0,
        },
        "libraries": libraries_meta,
        "summary": {
            "total_assets": len(merged_assets),
            "total_glb_files": len(referenced_glbs),
            "total_glb_bytes": total_glb_bytes,
            "total_blend_bytes": total_blend_bytes,
            "total_vertices": total_vertices,
            "total_triangles": total_triangles,
            "categories": dict(sorted(category_counts.items())),
        },
        "assets": merged_assets,
    }

    verification_report = {
        "schema_version": 1,
        "project": "oficio-del-agua",
        "generated_at_utc": now_utc,
        "status": "PASS" if not errors else "FAIL",
        "blender_version": blender_version,
        "blender_source": blender_source,
        "runs": run_results,
        "summary": {
            "blend_files_checked": len(blend_checks),
            "blend_files_ok": sum(1 for v in blend_checks.values() if v.get("ok")),
            "glb_files_checked": len(glb_checks),
            "glb_files_ok": sum(1 for v in glb_checks.values() if v.get("ok")),
            "manifest_assets_total": len(merged_assets),
            "orphan_glbs": orphan_glbs,
            "total_glb_bytes": total_glb_bytes,
            "total_blend_bytes": total_blend_bytes,
            "total_triangles": total_triangles,
        },
        "blend_checks": blend_checks,
        "glb_checks": glb_checks,
        "warnings": warnings,
        "errors": errors,
    }

    (out_dir / "catalog_manifest.json").write_text(
        json.dumps(catalog_manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    (out_dir / "verification_report.json").write_text(
        json.dumps(verification_report, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return catalog_manifest, verification_report


def parse_args(argv: List[str]) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Kaggle CPU Blender batch runner and asset verifier for oficio-del-agua."
    )
    p.add_argument(
        "--in-dir",
        default=os.environ.get("KAGGLE_IN", "/kaggle/input"),
        help="Input directory containing arquitectura/ and botanica/ modeling scripts.",
    )
    p.add_argument(
        "--out-dir",
        default=os.environ.get("KAGGLE_OUT", "/kaggle/working/out"),
        help="Output directory for .blend, glb/*.glb, manifests, and verification report.",
    )
    p.add_argument(
        "--blender-dir",
        default="/tmp/blender",
        help="Temporary directory where portable Blender LTS is unpacked (outside /kaggle/working).",
    )
    p.add_argument(
        "--blender-bin",
        default=os.environ.get("BLENDER_BIN", ""),
        help="Optional explicit path to an existing Blender binary.",
    )
    p.add_argument(
        "--verify-only",
        action="store_true",
        help="Skip downloading/running Blender and only run binary verification + catalog merge on --out-dir.",
    )
    return p.parse_args(argv)


def main(argv: List[str]) -> int:
    args = parse_args(argv)
    in_dir = Path(args.in_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "glb").mkdir(parents=True, exist_ok=True)

    run_results: List[Dict[str, Any]] = []
    blender_version = "verify-only"
    blender_source = "verify-only"

    if not args.verify_only:
        search_roots = unpack_input_sources(in_dir, Path("/tmp/blender_sources_unpacked"))
        scripts: Dict[str, Path] = {}
        for lib in REQUIRED_LIBRARIES:
            scripts[lib] = find_library_script(search_roots, lib)
            log(f"Found {lib} script: {scripts[lib]}")

        if args.blender_bin:
            blender_bin = Path(args.blender_bin)
            blender_version = verify_blender_binary(blender_bin)
            blender_source = "explicit"
        else:
            blender_bin, blender_version, blender_source = install_portable_blender(
                Path(args.blender_dir)
            )

        for lib in REQUIRED_LIBRARIES:
            res = run_blender_library(blender_bin, lib, scripts[lib], out_dir)
            run_results.append(res)

    catalog, report = verify_and_build_catalog(
        out_dir=out_dir,
        blender_version=blender_version,
        blender_source=blender_source,
        run_results=run_results,
    )

    log(
        f"Verification status: {report['status']} | "
        f"blends={report['summary']['blend_files_ok']}/{report['summary']['blend_files_checked']} | "
        f"glbs={report['summary']['glb_files_ok']}/{report['summary']['glb_files_checked']} | "
        f"assets={catalog['summary']['total_assets']} | "
        f"glb_total={catalog['summary']['total_glb_bytes'] / 1024:.1f} KiB | "
        f"tris={catalog['summary']['total_triangles']}"
    )
    if report["warnings"]:
        for w in report["warnings"]:
            log(f"WARNING: {w}")
    if report["errors"]:
        for e in report["errors"]:
            log(f"ERROR: {e}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
