#!/usr/bin/env python3
"""
Builds a 100% self-contained Kaggle/Colab CPU Python kernel script
(`run_blender_kernel_inline.py`) that embeds ONLY the privacy-audited modeling
scripts (`arquitectura/*.py,*.json` and `botanica/*.py,*.json`) plus
`run_blender_batch.py` as an in-memory base64 ZIP archive.

Running the generated script requires ZERO Kaggle Datasets API calls (`--in`).
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import sys
import tempfile
import zipfile
from pathlib import Path

from audit_staging import stage_and_audit


def build_inline_kernel(oficio_dir: Path, runner_path: Path, out_script: Path) -> dict:
    with tempfile.TemporaryDirectory(prefix="blender-inline-stage-") as td:
        stage_dir = Path(td)
        report = stage_and_audit(oficio_dir, stage_dir, runner_path)
        if not report["ok"]:
            raise RuntimeError(f"Privacy audit failed: {report['findings']}")

        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for item in report["staged_files"]:
                rel = item["path"]
                zf.write(stage_dir / rel, arcname=rel)
            zf.write(runner_path, arcname="run_blender_batch.py")
        payload_b64 = base64.b64encode(buf.getvalue()).decode("ascii")

    wrapped = "\n".join(payload_b64[i : i + 100] for i in range(0, len(payload_b64), 100))
    script = f'''#!/usr/bin/env python3
"""Self-contained Kaggle/Colab CPU Blender batch kernel (audited modeling scripts only)."""
import base64
import io
import os
import subprocess
import sys
import zipfile
from pathlib import Path

PAYLOAD_B64 = """\\
{wrapped}
"""

def main() -> int:
    stage = Path("/tmp/oficio_blender_inline")
    stage.mkdir(parents=True, exist_ok=True)
    raw = base64.b64decode("".join(PAYLOAD_B64.split()))
    with zipfile.ZipFile(io.BytesIO(raw), "r") as zf:
        zf.extractall(stage)

    out_dir = os.environ.get("KAGGLE_OUT") or os.environ.get("COLAB_OUT") or "/kaggle/working/out"
    runner = stage / "run_blender_batch.py"
    cmd = [sys.executable, str(runner), "--in-dir", str(stage), "--out-dir", out_dir]
    res = subprocess.run(cmd, check=False)
    return res.returncode

if __name__ == "__main__":
    raise SystemExit(main())
'''
    out_script.parent.mkdir(parents=True, exist_ok=True)
    out_script.write_text(script, encoding="utf-8")
    return {
        "ok": True,
        "out_script": str(out_script),
        "script_bytes": out_script.stat().st_size,
        "staged_count": report["staged_count"],
        "staged_bytes": report["staged_bytes"],
        "zip_bytes": len(buf.getvalue()),
    }


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(description="Build self-contained inline Kaggle/Colab Blender kernel script.")
    p.add_argument("--oficio-dir", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--runner", default=str(Path(__file__).resolve().parent / "run_blender_batch.py"))
    args = p.parse_args(argv)
    info = build_inline_kernel(Path(args.oficio_dir), Path(args.runner), Path(args.out))
    print(json.dumps(info, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
