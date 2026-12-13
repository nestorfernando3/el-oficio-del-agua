#!/usr/bin/env python3
"""
Kaggle GPU Job 1 — Seamless Multi-Scale PBR Normal & Roughness Map Generator
for "Macondo · El oficio del agua".

Processes all surface textures in $KAGGLE_IN using periodic-padded (circular)
PyTorch GPU convolutions to guarantee 100% seamless tiling, producing:
  - <stem>_nrm.webp : 512x512 RGB OpenGL tangent-space normal map (+Y up)
  - <stem>_rgh.webp : 512x512 Grayscale material-calibrated roughness map
"""

import json
import math
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image
import torch
import torch.nn.functional as F

IN_DIR = Path(os.environ.get("KAGGLE_IN", "/kaggle/input"))
OUT_DIR = Path(os.environ.get("KAGGLE_OUT", "/kaggle/working/out"))
OUT_DIR.mkdir(parents=True, exist_ok=True)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"[PBR] Running on device: {DEVICE} (CUDA available: {torch.cuda.is_available()})")
if torch.cuda.is_available():
    print(f"[PBR] GPU: {torch.cuda.get_device_name(0)}")
try:
    import shutil, transformers, scipy
    print(f"[ENV] torch={torch.__version__} transformers={transformers.__version__} scipy={scipy.__version__} ffmpeg={shutil.which('ffmpeg')}")
except Exception as _e:
    print(f"[ENV] probe note: {_e}")

# Material calibration table:
# (r_min, r_max, normal_strength, w_micro, w_meso, w_macro, cavity_weight, grout_boost)
MATERIAL_PROFILES = {
    "clay_roof_tiles_02": {
        "r_min": 0.52,
        "r_max": 0.84,
        "strength": 3.5,
        "w_micro": 0.22,
        "w_meso": 0.48,
        "w_macro": 0.30,
        "cavity_weight": 0.72,
        "grout_boost": 0.25,
    },
    "rough_plaster_03": {
        "r_min": 0.78,
        "r_max": 0.96,
        "strength": 2.6,
        "w_micro": 0.45,
        "w_meso": 0.38,
        "w_macro": 0.17,
        "cavity_weight": 0.65,
        "grout_boost": 0.10,
    },
    "wood_table_worn": {
        "r_min": 0.45,
        "r_max": 0.78,
        "strength": 2.7,
        "w_micro": 0.40,
        "w_meso": 0.42,
        "w_macro": 0.18,
        "cavity_weight": 0.78,
        "grout_boost": 0.15,
    },
    "stony_dirt_path": {
        "r_min": 0.80,
        "r_max": 0.98,
        "strength": 3.8,
        "w_micro": 0.30,
        "w_meso": 0.45,
        "w_macro": 0.25,
        "cavity_weight": 0.70,
        "grout_boost": 0.15,
    },
    "grass_path_2": {
        "r_min": 0.72,
        "r_max": 0.95,
        "strength": 2.9,
        "w_micro": 0.46,
        "w_meso": 0.36,
        "w_macro": 0.18,
        "cavity_weight": 0.62,
        "grout_boost": 0.10,
    },
    "palm_bark": {
        "r_min": 0.82,
        "r_max": 0.97,
        "strength": 3.9,
        "w_micro": 0.34,
        "w_meso": 0.44,
        "w_macro": 0.22,
        "cavity_weight": 0.75,
        "grout_boost": 0.18,
    },
    "baldosas_hidraulicas": {
        "r_min": 0.28,
        "r_max": 0.55,
        "strength": 2.2,
        "w_micro": 0.25,
        "w_meso": 0.50,
        "w_macro": 0.25,
        "cavity_weight": 0.68,
        "grout_boost": 0.45,
    },
    "tapete_caribeno": {
        "r_min": 0.78,
        "r_max": 0.95,
        "strength": 2.5,
        "w_micro": 0.55,
        "w_meso": 0.32,
        "w_macro": 0.13,
        "cavity_weight": 0.60,
        "grout_boost": 0.10,
    },
}

DEFAULT_PROFILE = {
    "r_min": 0.65,
    "r_max": 0.92,
    "strength": 2.8,
    "w_micro": 0.35,
    "w_meso": 0.42,
    "w_macro": 0.23,
    "cavity_weight": 0.68,
    "grout_boost": 0.15,
}

SKIP_STEMS = {"sky"}


def make_gaussian_kernel_1d(sigma: float, device: torch.device) -> torch.Tensor:
    radius = max(1, int(math.ceil(sigma * 3.0)))
    x = torch.arange(-radius, radius + 1, dtype=torch.float32, device=device)
    k = torch.exp(-0.5 * (x / sigma) ** 2)
    k = k / k.sum()
    return k


def periodic_gaussian_blur(t: torch.Tensor, sigma: float) -> torch.Tensor:
    """Separable circular-padded Gaussian blur on (1, 1, H, W) tensor."""
    if sigma <= 0.0:
        return t
    k1d = make_gaussian_kernel_1d(sigma, t.device)
    r = k1d.numel() // 2
    kx = k1d.view(1, 1, 1, -1)
    ky = k1d.view(1, 1, -1, 1)
    # Horizontal pass with circular padding
    out = F.pad(t, (r, r, 0, 0), mode="circular")
    out = F.conv2d(out, kx)
    # Vertical pass with circular padding
    out = F.pad(out, (0, 0, r, r), mode="circular")
    out = F.conv2d(out, ky)
    return out


def periodic_scharr_gradients(h: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
    """Compute circular-padded Scharr 3x3 gradients (dx, dy) on (1, 1, H, W)."""
    kx = torch.tensor(
        [[-3.0, 0.0, 3.0], [-10.0, 0.0, 10.0], [-3.0, 0.0, 3.0]],
        dtype=torch.float32,
        device=h.device,
    ).view(1, 1, 3, 3) / 32.0
    ky = torch.tensor(
        [[-3.0, -10.0, -3.0], [0.0, 0.0, 0.0], [3.0, 10.0, 3.0]],
        dtype=torch.float32,
        device=h.device,
    ).view(1, 1, 3, 3) / 32.0
    hp = F.pad(h, (1, 1, 1, 1), mode="circular")
    dx = F.conv2d(hp, kx)
    dy = F.conv2d(hp, ky)
    return dx, dy


def periodic_sobel5_gradients(h: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
    """Compute circular-padded 5x5 Sobel gradients for smooth meso/macro relief."""
    kx = torch.tensor(
        [
            [-1.0, -2.0, 0.0, 2.0, 1.0],
            [-4.0, -8.0, 0.0, 8.0, 4.0],
            [-6.0, -12.0, 0.0, 12.0, 6.0],
            [-4.0, -8.0, 0.0, 8.0, 4.0],
            [-1.0, -2.0, 0.0, 2.0, 1.0],
        ],
        dtype=torch.float32,
        device=h.device,
    ).view(1, 1, 5, 5) / 96.0
    ky = kx.transpose(-1, -2).contiguous()
    hp = F.pad(h, (2, 2, 2, 2), mode="circular")
    dx = F.conv2d(hp, kx)
    dy = F.conv2d(hp, ky)
    return dx, dy


def percentile_norm(t: torch.Tensor, p_lo: float = 0.02, p_hi: float = 0.98) -> torch.Tensor:
    flat = t.reshape(-1)
    lo = torch.quantile(flat, p_lo)
    hi = torch.quantile(flat, p_hi)
    denom = torch.clamp(hi - lo, min=1e-5)
    return torch.clamp((t - lo) / denom, 0.0, 1.0)


@torch.no_grad()
def process_texture(path: Path, out_size: int = 512) -> dict:
    stem = path.stem
    prof = MATERIAL_PROFILES.get(stem, DEFAULT_PROFILE)

    im = Image.open(path).convert("RGB")
    work_size = 1024 if max(im.size) >= 768 else 512
    if im.size != (work_size, work_size):
        im = im.resize((work_size, work_size), Image.Resampling.BICUBIC)

    arr = np.asarray(im, dtype=np.float32) / 255.0
    # Convert sRGB -> linear
    lin = np.where(arr <= 0.04045, arr / 12.92, ((arr + 0.055) / 1.055) ** 2.4)

    rgb = torch.from_numpy(lin).permute(2, 0, 1).unsqueeze(0).to(DEVICE)  # (1, 3, H, W)
    # Perceptual luminance
    lum = (0.2126 * rgb[:, 0:1] + 0.7152 * rgb[:, 1:2] + 0.0722 * rgb[:, 2:3])
    # Warm-surface chroma contrast helps separate terracotta crowns/grout or patterned tiles
    max_c = rgb.max(dim=1, keepdim=True).values
    min_c = rgb.min(dim=1, keepdim=True).values
    sat = (max_c - min_c) / torch.clamp(max_c, min=1e-4)

    # Base height signal (smooth normalized luminance with mild contrast enhancement)
    h_raw = percentile_norm(lum, 0.015, 0.985)

    # Multi-scale periodic Gaussian decomposition (micro + meso + macro)
    b1 = periodic_gaussian_blur(h_raw, 1.0)
    b2 = periodic_gaussian_blur(h_raw, 2.8)
    b3 = periodic_gaussian_blur(h_raw, 7.5)
    b4 = periodic_gaussian_blur(h_raw, 18.0)

    h_micro = h_raw - b2
    h_meso = b1 - b3
    h_macro = b2 - b4

    # Combine multi-scale height for normal estimation
    # Each band gets its own gradient scale so micro pores stay crisp & macro form is broad
    dx_micro, dy_micro = periodic_scharr_gradients(h_micro)
    dx_meso, dy_meso = periodic_sobel5_gradients(h_meso)
    dx_macro, dy_macro = periodic_sobel5_gradients(periodic_gaussian_blur(h_macro, 2.5))

    # For hydraulic tiles, sharpen grout boundaries using luminance + saturation edge drops
    if stem == "baldosas_hidraulicas":
        # Grout lines are typically darker & lower saturation seams
        grout_mask = torch.clamp((0.35 - lum) * 3.0, 0.0, 1.0) * (1.0 - 0.5 * sat)
        grout_h = -periodic_gaussian_blur(grout_mask, 1.4)
        dx_g, dy_g = periodic_scharr_gradients(grout_h)
        dx_meso = dx_meso + 0.65 * dx_g
        dy_meso = dy_meso + 0.65 * dy_g

    # Weighted multi-scale slope combination
    scale_fac = prof["strength"] * (work_size / 512.0)
    dx = scale_fac * (
        prof["w_micro"] * dx_micro * 1.45
        + prof["w_meso"] * dx_meso * 2.15
        + prof["w_macro"] * dx_macro * 3.10
    )
    dy = scale_fac * (
        prof["w_micro"] * dy_micro * 1.45
        + prof["w_meso"] * dy_meso * 2.15
        + prof["w_macro"] * dy_macro * 3.10
    )

    # OpenGL / Three.js tangent-space normal convention (+X right, +Y up, +Z out):
    # nx = -dh/dx, ny = +dh/d(row) (since image row increases downward = -Y), nz = 1.0
    nx = -dx
    ny = dy
    nz = torch.ones_like(nx)
    norm_vec = torch.cat([nx, ny, nz], dim=1)  # (1, 3, H, W)
    norm_vec = norm_vec / torch.clamp(torch.linalg.norm(norm_vec, dim=1, keepdim=True), min=1e-6)

    # Downsample cleanly to out_size x out_size and re-normalize unit vectors
    if work_size != out_size:
        norm_small = F.interpolate(norm_vec, size=(out_size, out_size), mode="area")
        norm_small = norm_small / torch.clamp(
            torch.linalg.norm(norm_small, dim=1, keepdim=True), min=1e-6
        )
    else:
        norm_small = norm_vec

    # Encode tangent-space normal into [0, 255] RGB
    nrm_rgb = torch.clamp(norm_small * 0.5 + 0.5, 0.0, 1.0)
    nrm_np = (nrm_rgb[0].permute(1, 2, 0).cpu().numpy() * 255.0 + 0.5).astype(np.uint8)

    # --- Material-Calibrated Roughness Map ---
    # Cavity signal: dark crevices and recessed meso-valleys are rougher
    cavity = 1.0 - percentile_norm(b1 - 0.55 * b4, 0.02, 0.98)
    # Local micro-variance (surface grain/grit density)
    micro_var = periodic_gaussian_blur(h_micro.pow(2), 3.0).sqrt()
    micro_var_n = percentile_norm(micro_var, 0.02, 0.98)
    # Gradient magnitude (cracks, joints, grout edges)
    grad_mag = (dx_micro.pow(2) + dy_micro.pow(2) + dx_meso.pow(2) + dy_meso.pow(2)).sqrt()
    grad_n = percentile_norm(periodic_gaussian_blur(grad_mag, 1.2), 0.02, 0.98)

    cw = prof["cavity_weight"]
    gb = prof["grout_boost"]
    r_signal = cw * cavity + (1.0 - cw - gb) * micro_var_n + gb * grad_n

    if stem == "baldosas_hidraulicas":
        # Ceramic faces stay smooth/glossy, recessed grout jumps toward r_max
        grout_r = percentile_norm(
            periodic_gaussian_blur(torch.clamp((0.38 - lum) * 2.5, 0.0, 1.0) + 0.6 * grad_n, 1.2),
            0.05,
            0.98,
        )
        r_signal = 0.52 * r_signal + 0.48 * grout_r

    r_norm = percentile_norm(r_signal, 0.02, 0.98)
    r_cal = prof["r_min"] + r_norm * (prof["r_max"] - prof["r_min"])

    if work_size != out_size:
        r_small = F.interpolate(r_cal, size=(out_size, out_size), mode="area")
    else:
        r_small = r_cal

    rgh_np = (torch.clamp(r_small[0, 0], 0.0, 1.0).cpu().numpy() * 255.0 + 0.5).astype(np.uint8)

    # Check periodic seam continuity on 512x512 outputs
    nrm_seam_x = float(np.abs(nrm_np[:, 0].astype(np.float32) - nrm_np[:, -1].astype(np.float32)).mean())
    nrm_seam_y = float(np.abs(nrm_np[0, :].astype(np.float32) - nrm_np[-1, :].astype(np.float32)).mean())

    nrm_path = OUT_DIR / f"{stem}_nrm.webp"
    rgh_path = OUT_DIR / f"{stem}_rgh.webp"

    # Quality calibrated for crisp tangent gradients & compact total footprint (~500-900 KB)
    Image.fromarray(nrm_np, mode="RGB").save(nrm_path, "WEBP", quality=84, method=6)
    Image.fromarray(rgh_np, mode="L").save(rgh_path, "WEBP", quality=82, method=6)

    r_vals = rgh_np.astype(np.float32) / 255.0
    nz_mean = float(norm_small[0, 2].mean().cpu().item())

    info = {
        "stem": stem,
        "size": [out_size, out_size],
        "nrm_file": nrm_path.name,
        "nrm_bytes": nrm_path.stat().st_size,
        "rgh_file": rgh_path.name,
        "rgh_bytes": rgh_path.stat().st_size,
        "roughness_range": [round(float(r_vals.min()), 3), round(float(r_vals.max()), 3)],
        "roughness_mean": round(float(r_vals.mean()), 3),
        "normal_z_mean": round(nz_mean, 4),
        "seam_diff_xy": [round(nrm_seam_x, 2), round(nrm_seam_y, 2)],
    }
    print(
        f"[PBR] {stem:22s} | nrm={info['nrm_bytes']/1024:5.1f}KB (nz={nz_mean:.3f}) "
        f"| rgh={info['rgh_bytes']/1024:5.1f}KB (range={info['roughness_range'][0]:.2f}-{info['roughness_range'][1]:.2f}, mean={info['roughness_mean']:.2f})"
    )
    return info


def main():
    exts = {".jpg", ".jpeg", ".png", ".webp"}
    files = sorted(
        p for p in IN_DIR.rglob("*")
        if p.is_file() and p.suffix.lower() in exts and p.stem not in SKIP_STEMS
        and not p.stem.endswith("_nrm") and not p.stem.endswith("_rgh")
    )
    if not files:
        print(f"[PBR] ERROR: No input surface textures found under {IN_DIR}", file=sys.stderr)
        sys.exit(1)

    print(f"[PBR] Found {len(files)} surface textures: {[f.name for f in files]}")
    manifest = []
    total_bytes = 0
    for f in files:
        info = process_texture(f, out_size=512)
        manifest.append(info)
        total_bytes += info["nrm_bytes"] + info["rgh_bytes"]

    (OUT_DIR / "pbr_manifest.json").write_text(
        json.dumps({"maps": manifest, "total_bytes": total_bytes}, indent=2),
        encoding="utf-8",
    )
    print(f"[PBR] DONE — {len(manifest) * 2} PBR maps generated, total {total_bytes / 1024:.1f} KB")


if __name__ == "__main__":
    main()
