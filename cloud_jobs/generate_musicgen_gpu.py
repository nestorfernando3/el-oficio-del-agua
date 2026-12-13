#!/usr/bin/env python3
"""
Kaggle GPU Neural Audio Job — Macondo · El oficio del agua v2.0.0
=================================================================
Upgrades the 5 Cap. 2–6 soundtrack loops using Meta's Kaggle-hosted
`metaresearch/musicgen/pyTorch/small/1` mounted read-only under `/kaggle/input`
(100% offline, `--no-internet`, pure HTTPS REST via `kaggle-offload --profile gpu`).

Tracks generated:
  1. musica_caravana.mp3  (Cap. 2 — La caravana de la brújula y el hielo)
  2. musica_vigilia.mp3   (Cap. 3 — La vigilia de los nombres)
  3. musica_talleres.mp3  (Cap. 4 — El tiempo detenido y los talleres)
  4. musica_tren.mp3      (Cap. 5 — El tren amarillo y el salitre)
  5. musica_diluvio.mp3   (Cap. 6 — El diluvio y los pergaminos)

Pipeline:
  1. Auto-discovers mounted `musicgen-small` weights under `/kaggle/input`
     (with automatic `pytorch_model.bin` -> `model.safetensors` conversion in
     `/kaggle/working` if `transformers` enforces `torch>=2.6` pickle checks).
  2. Generates 2 neural candidates per track on CUDA T4 GPU with distinct seeds
     and CFG guidance, then scores each candidate for zero dropouts, spectral
     richness, dynamic stability, and loop-boundary harmonic continuity.
  3. Converts MusicGen 32 kHz mono to rich warm stereo (low-end mono anchor +
     colonial room early reflections + subtle stereo spread).
  4. Applies 1.8s equal-power seamless loop crossfade + boundary de-click ramp.
  5. Masters with two-pass FFmpeg EBU R128 (`I=-16:TP=-1.5:LRA=11`) loudness
     normalization and encodes to 32000 Hz stereo 64 kbps MP3 (<= 220 KB each).
  6. Includes an honest multi-voice acoustic physical-modeling fallback (bowed
     cello/violin, Karplus-Strong nylon guitar, accordion reeds, marimba, room
     convolution) ONLY if offline neural inference is genuinely unavailable.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path

os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

import numpy as np
from scipy import signal

OUT_DIR = Path(os.environ.get("KAGGLE_OUT", "/kaggle/working/out"))

SR_DEFAULT = 32000
CROSSFADE_SEC = 1.8
MAX_BYTES = 220 * 1024

TRACKS = [
    {
        "id": "musica_caravana",
        "chapter": "Cap. 2 — La caravana de la brújula y el hielo",
        "seeds": [202601, 202611],
        "guidance_scales": [3.2, 3.6],
        "max_new_tokens": 1055,  # ~21.1s raw -> ~19.2s seamless loop
        "target_loop_sec": 19.2,
        "prompt": (
            "Atmospheric Colombian Caribbean twilight waltz at 76 bpm, warm acoustic "
            "concert harp arpeggios, wooden rosewood marimba melody, subtle reedy "
            "accordion chords, delicate shimmering glass chimes, nostalgic magical "
            "realism soundtrack, intimate warm acoustic studio mix, purely instrumental, "
            "no vocals, no spoken words"
        ),
        "fallback_style": "caravana",
    },
    {
        "id": "musica_vigilia",
        "chapter": "Cap. 3 — La vigilia de los nombres",
        "seeds": [202602, 202612],
        "guidance_scales": [3.2, 3.5],
        "max_new_tokens": 1055,
        "target_loop_sec": 19.2,
        "prompt": (
            "Hypnotic nocturnal Colombian Caribbean lullaby at 80 bpm, warm rosewood "
            "marimba ostinato, shimmering celesta bells, soft intimate felt piano "
            "chords, gentle hollow woodblock rhythm, dreamy luminous night magical "
            "realism soundtrack, warm acoustic studio recording, purely instrumental, "
            "no vocals, no drums"
        ),
        "fallback_style": "vigilia",
    },
    {
        "id": "musica_talleres",
        "chapter": "Cap. 4 — El tiempo detenido y los talleres",
        "seeds": [202603, 202613],
        "guidance_scales": [3.2, 3.6],
        "max_new_tokens": 1055,
        "target_loop_sec": 19.2,
        "prompt": (
            "Melancholic Colombian Caribbean acoustic instrumental at 84 bpm, intimate "
            "nylon string classical guitar arpeggios, expressive breathy wooden flute "
            "counterpoint melody, soft steady rhythmic clockwork woodblock tick, warm "
            "amber vintage chamber acoustic recording, purely instrumental, no vocals"
        ),
        "fallback_style": "talleres",
    },
    {
        "id": "musica_tren",
        "chapter": "Cap. 5 — El tren amarillo y el salitre",
        "seeds": [202604, 202614],
        "guidance_scales": [3.3, 3.7],
        "max_new_tokens": 1055,
        "target_loop_sec": 19.2,
        "prompt": (
            "Festive upbeat Colombian Caribbean coastal cumbia instrumental at 108 bpm, "
            "lively acoustic vallenato accordion melody, warm joyful tropical brass horn "
            "fanfare, syncopated acoustic tambora drums and crisp shaker train pulse, "
            "sunny vintage Latin folk studio recording, purely instrumental, no vocals"
        ),
        "fallback_style": "tren",
    },
    {
        "id": "musica_diluvio",
        "chapter": "Cap. 6 — El diluvio y los pergaminos",
        "seeds": [202605, 202615],
        "guidance_scales": [3.2, 3.6],
        "max_new_tokens": 1095,  # ~21.9s raw -> ~20.0s seamless loop
        "target_loop_sec": 20.0,
        "prompt": (
            "Emotional cinematic Colombian Caribbean acoustic finale at 78 bpm, sweeping "
            "concert harp arpeggios, soaring warm wooden flute melody, resonant rosewood "
            "marimba, lush acoustic accordion and warm chamber cello strings, bittersweet "
            "triumphant magical realism soundtrack, studio recording, purely instrumental, "
            "no vocals"
        ),
        "fallback_style": "diluvio",
    },
]


# ---------------------------------------------------------------------------
# Environment & Checkpoint Discovery
# ---------------------------------------------------------------------------


def find_ffmpeg() -> str | None:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def discover_musicgen_dir(explicit: Path | None = None) -> Path | None:
    """Locate mounted MusicGen HuggingFace checkpoint directory offline."""
    candidates: list[Path] = []
    if explicit is not None:
        candidates.append(explicit)
    env_dir = os.environ.get("MUSICGEN_MODEL_DIR", "").strip()
    if env_dir:
        candidates.append(Path(env_dir))

    # Common Kaggle model mount layouts
    for p in (
        Path("/kaggle/input/musicgen/pytorch/small/1"),
        Path("/kaggle/input/models/metaresearch/musicgen/pytorch/small/1"),
        Path("/kaggle/input/musicgen/pyTorch/small/1"),
        Path("/kaggle/input/models/metaresearch/musicgen/pyTorch/small/1"),
    ):
        candidates.append(p)

    for c in candidates:
        if c.is_dir() and (c / "config.json").is_file():
            if (c / "model.safetensors").is_file() or (c / "pytorch_model.bin").is_file():
                return c

    # Recursive scan of /kaggle/input for any valid HF MusicGen checkpoint
    kaggle_in = Path("/kaggle/input")
    if kaggle_in.is_dir():
        for cfg in sorted(kaggle_in.rglob("config.json")):
            parent = cfg.parent
            has_weights = (
                (parent / "model.safetensors").is_file()
                or (parent / "pytorch_model.bin").is_file()
                or bool(list(parent.glob("model.safetensors.000")))
            )
            if has_weights:
                return parent
    return None


def prepare_safetensors_mirror(src_dir: Path, work_root: Path) -> Path:
    """Convert pytorch_model.bin -> model.safetensors or reassemble split parts in /kaggle/working."""
    import torch
    from safetensors.torch import save_file

    dst = work_root / "_musicgen_safetensors"
    if dst.exists():
        shutil.rmtree(dst)
    dst.mkdir(parents=True, exist_ok=True)

    # Copy / symlink metadata & tokenizer files
    for item in src_dir.iterdir():
        name = item.name
        if name.endswith(".bin") or ".safetensors." in name or name == "model.safetensors":
            continue
        target = dst / name
        try:
            target.symlink_to(item)
        except Exception:
            if item.is_file():
                shutil.copy2(item, target)

    # Case A: split safetensors parts (e.g. model.safetensors.000..009)
    split_parts = sorted(src_dir.glob("model.safetensors.[0-9][0-9][0-9]"))
    if split_parts:
        out_sf = dst / "model.safetensors"
        print(f"[MUSICGEN] Reassembling {len(split_parts)} split safetensors parts -> {out_sf}", flush=True)
        with out_sf.open("wb") as fout:
            for part in split_parts:
                with part.open("rb") as fin:
                    shutil.copyfileobj(fin, fout, length=8 * 1024 * 1024)
        return dst

    # Case B: pytorch_model.bin -> model.safetensors (avoids transformers torch<2.6 CVE check)
    bin_path = src_dir / "pytorch_model.bin"
    if not bin_path.is_file():
        raise FileNotFoundError(f"No pytorch_model.bin or safetensors in {src_dir}")

    print(f"[MUSICGEN] Converting {bin_path} -> model.safetensors in {dst}...", flush=True)
    t0 = time.time()
    try:
        state_dict = torch.load(str(bin_path), map_location="cpu", weights_only=True)
    except Exception:
        state_dict = torch.load(str(bin_path), map_location="cpu", weights_only=False)

    # Clone tensors that share storage so safetensors.save_file never raises shared-memory error
    seen_ptrs: set[tuple[int, int, tuple[int, ...]]] = set()
    clean_sd = {}
    for k, v in state_dict.items():
        if not isinstance(v, torch.Tensor):
            continue
        t_cpu = v.detach().cpu().contiguous()
        ptr_key = (t_cpu.untyped_storage().data_ptr(), t_cpu.storage_offset(), tuple(t_cpu.shape))
        if ptr_key in seen_ptrs:
            t_cpu = t_cpu.clone()
        else:
            seen_ptrs.add(ptr_key)
        clean_sd[k] = t_cpu

    out_sf = dst / "model.safetensors"
    save_file(clean_sd, str(out_sf))
    del state_dict, clean_sd
    print(f"[MUSICGEN] Converted safetensors in {time.time() - t0:.1f}s ({out_sf.stat().st_size / 1e6:.1f} MB)", flush=True)
    return dst


def load_musicgen_offline(model_dir: Path, device: str):
    """Load MusicGen processor + model strictly offline from mounted directory."""
    import torch
    import transformers
    from transformers import AutoProcessor, MusicgenForConditionalGeneration

    print(f"[MUSICGEN] torch={torch.__version__} | transformers={transformers.__version__}", flush=True)
    print(f"[MUSICGEN] Checkpoint dir: {model_dir}", flush=True)
    files = sorted(p.name for p in model_dir.iterdir())
    print(f"[MUSICGEN] Checkpoint files ({len(files)}): {', '.join(files)}", flush=True)

    load_dir = model_dir
    if not (model_dir / "model.safetensors").is_file() and list(model_dir.glob("model.safetensors.[0-9][0-9][0-9]")):
        load_dir = prepare_safetensors_mirror(model_dir, Path("/kaggle/working"))

    t0 = time.time()
    processor = AutoProcessor.from_pretrained(str(load_dir), local_files_only=True)

    try:
        model = MusicgenForConditionalGeneration.from_pretrained(
            str(load_dir),
            local_files_only=True,
        )
    except Exception as exc:
        msg = str(exc)
        needs_sf = (
            "torch.load" in msg
            or "CVE-2025-32434" in msg
            or "weights_only" in msg
            or "safetensors" in msg.lower()
        )
        if needs_sf and (model_dir / "pytorch_model.bin").is_file():
            print(f"[MUSICGEN] Direct bin load blocked ({exc!r}); building local safetensors mirror...", flush=True)
            load_dir = prepare_safetensors_mirror(model_dir, Path("/kaggle/working"))
            model = MusicgenForConditionalGeneration.from_pretrained(
                str(load_dir),
                local_files_only=True,
                use_safetensors=True,
            )
        else:
            raise

    model = model.to(device)
    model.eval()
    sr = int(model.config.audio_encoder.sampling_rate)
    print(f"[MUSICGEN] Loaded MusicGen on {device} in {time.time() - t0:.1f}s (sr={sr} Hz)", flush=True)
    return processor, model, sr


# ---------------------------------------------------------------------------
# Candidate Quality Scoring & Audio Mastering
# ---------------------------------------------------------------------------


def compute_stats(audio: np.ndarray) -> tuple[float, float]:
    rms = float(np.sqrt(np.mean(audio.astype(np.float64) ** 2)) + 1e-12)
    peak = float(np.max(np.abs(audio)) + 1e-12)
    return 20.0 * math.log10(rms), 20.0 * math.log10(peak)


def score_musicgen_candidate(raw: np.ndarray, sr: int) -> tuple[float, dict]:
    """Score a generated mono clip for musical quality, zero dropouts, and loop continuity."""
    x = raw.astype(np.float64)
    if len(x) < sr * 12 or not np.isfinite(x).all():
        return -1e9, {"valid": False}

    rms_db, peak_db = compute_stats(x)
    if rms_db < -42.0 or peak_db < -26.0:
        return -1e6, {"valid": False, "rms_db": round(rms_db, 2), "peak_db": round(peak_db, 2)}

    # 1. Windowed energy stability (0.5s windows across active span)
    win = int(0.5 * sr)
    n_win = len(x) // win
    win_rms_db = []
    for i in range(n_win):
        seg = x[i * win : (i + 1) * win]
        r = float(np.sqrt(np.mean(seg * seg)) + 1e-12)
        win_rms_db.append(20.0 * math.log10(r))
    win_arr = np.array(win_rms_db)
    # Ignore first 0.5s attack window when counting dropouts
    inner = win_arr[1:] if len(win_arr) > 3 else win_arr
    dropout_count = int(np.sum(inner < (rms_db - 18.0)))
    silence_count = int(np.sum(inner < -46.0))
    rms_std = float(np.std(inner))

    # 2. Spectral warmth vs harsh noise (>9 kHz ratio)
    freqs, psd = signal.welch(x, fs=sr, nperseg=2048)
    total_e = float(np.sum(psd) + 1e-12)
    warm_band = float(np.sum(psd[(freqs >= 100.0) & (freqs <= 6500.0)]) / total_e)
    harsh_band = float(np.sum(psd[freqs >= 9500.0]) / total_e)
    dc_sub = float(np.sum(psd[freqs < 35.0]) / total_e)

    # 3. Loop boundary spectral continuity (first 2.0s vs last 2.0s)
    edge_n = min(int(2.0 * sr), len(x) // 4)
    _, p_head = signal.welch(x[:edge_n], fs=sr, nperseg=1024)
    _, p_tail = signal.welch(x[-edge_n:], fs=sr, nperseg=1024)
    p_head_log = np.log1p(p_head / (np.mean(p_head) + 1e-12))
    p_tail_log = np.log1p(p_tail / (np.mean(p_tail) + 1e-12))
    loop_sim = float(
        np.dot(p_head_log, p_tail_log)
        / ((np.linalg.norm(p_head_log) * np.linalg.norm(p_tail_log)) + 1e-12)
    )

    # 4. Clipping check
    clipped_frac = float(np.mean(np.abs(x) > 0.985))

    score = (
        10.0 * warm_band
        + 6.0 * loop_sim
        - 12.0 * harsh_band
        - 4.0 * dc_sub
        - 0.6 * rms_std
        - 4.0 * dropout_count
        - 10.0 * silence_count
        - 40.0 * clipped_frac
    )
    metrics = {
        "valid": True,
        "score": round(score, 3),
        "rms_db": round(rms_db, 2),
        "peak_db": round(peak_db, 2),
        "rms_std": round(rms_std, 2),
        "warm_band": round(warm_band, 3),
        "harsh_band": round(harsh_band, 4),
        "loop_sim": round(loop_sim, 3),
        "dropouts": dropout_count,
        "silences": silence_count,
    }
    return score, metrics


def mono_to_studio_stereo(mono: np.ndarray, sr: int) -> np.ndarray:
    """Convert MusicGen 32 kHz mono into warm, phase-safe studio stereo."""
    x = mono.astype(np.float64)
    x = x - np.mean(x)

    # Keep low frequencies (<180 Hz) centered in mono for tight, clean bass
    b_lo, a_lo = signal.butter(2, 180.0 / (sr * 0.5), btype="low")
    low = signal.lfilter(b_lo, a_lo, x)
    mid_hi = x - low

    # Natural acoustic room early reflections (asymmetric colonial chamber decorrelation)
    b_room, a_room = signal.butter(2, [260.0 / (sr * 0.5), 6800.0 / (sr * 0.5)], btype="band")
    room_src = signal.lfilter(b_room, a_room, mid_hi)

    left = low + mid_hi
    right = low + mid_hi

    reflections = [
        (0.011, 0.14, -0.05),
        (0.019, -0.06, 0.14),
        (0.031, 0.09, -0.07),
        (0.047, -0.05, 0.08),
    ]
    for sec, gl, gr in reflections:
        d = int(sec * sr)
        if 0 < d < len(x):
            left[d:] += gl * room_src[:-d]
            right[d:] += gr * room_src[:-d]

    # Gentle stereo air shimmer (all-pass complementary micro-width)
    d_side = int(0.007 * sr)
    if 0 < d_side < len(x):
        side = np.zeros_like(x)
        side[d_side:] = 0.08 * room_src[:-d_side]
        left += side
        right -= side

    stereo = np.stack([left, right], axis=1)
    # Soft analog warmth saturation (preserves dynamics while taming stray transients)
    peak = float(np.max(np.abs(stereo)) + 1e-9)
    stereo = np.tanh((stereo / peak) * 1.12) / math.tanh(1.12)
    return stereo.astype(np.float32)


def trim_dead_edges(stereo: np.ndarray, sr: int, min_keep_sec: float = 18.2) -> np.ndarray:
    """Trim tiny leading/trailing dead air without shrinking below target loop length."""
    mag = np.max(np.abs(stereo), axis=1)
    peak = float(np.max(mag) + 1e-9)
    thresh = peak * 0.025
    above = np.where(mag > thresh)[0]
    if len(above) == 0:
        return stereo

    max_lead = int(0.65 * sr)
    start = max(0, min(int(above[0]), max_lead) - int(0.02 * sr))

    # Only trim trailing silence if enough audio remains
    min_samples = int(min_keep_sec * sr)
    end = len(stereo)
    last_active = int(above[-1]) + int(0.08 * sr)
    if last_active < end and (last_active - start) >= min_samples:
        end = min(end, last_active)

    return stereo[start:end]


def make_seamless_loop(stereo: np.ndarray, sr: int, fade_sec: float = CROSSFADE_SEC) -> np.ndarray:
    """Apply equal-power (sin/cos) 1.8s seamless loop crossfade + boundary de-click ramp."""
    n_fade = int(round(fade_sec * sr))
    if len(stereo) <= n_fade * 2 + sr:
        return stereo

    t = np.linspace(0.0, 1.0, n_fade, endpoint=False, dtype=np.float32)[:, None]
    fade_in = np.sin(t * (math.pi * 0.5))
    fade_out = np.cos(t * (math.pi * 0.5))

    body = stereo[:-n_fade].copy()
    tail = stereo[-n_fade:]
    body[:n_fade] = body[:n_fade] * fade_in + tail * fade_out

    # Micro edge continuity (128 samples ~4ms) guarantees zero wrap click
    eps = min(128, len(body) // 8)
    edge = (body[0] + body[-1]) * 0.5
    ramp = np.linspace(0.0, 1.0, eps, dtype=np.float32)[:, None]
    body[:eps] = body[:eps] * ramp + edge * (1.0 - ramp)
    body[-eps:] = body[-eps:] * (1.0 - ramp) + edge * ramp
    return body


def write_wav_16bit(path: Path, stereo: np.ndarray, sr: int) -> None:
    peak = float(np.max(np.abs(stereo)) + 1e-9)
    norm = stereo * (0.92 / peak) if peak > 0.01 else stereo
    pcm = np.clip(norm * 32767.0, -32767.0, 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def encode_master_mp3_twopass(wav_path: Path, mp3_path: Path, ffmpeg_exe: str) -> dict:
    """Two-pass EBU R128 loudnorm (-16 LUFS, TP -1.5 dBTP, LRA 11) -> 32kHz stereo 64k MP3."""
    pass1_af = "highpass=f=35,lowpass=f=14500,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json"
    p1 = subprocess.run(
        [
            ffmpeg_exe,
            "-hide_banner",
            "-i",
            str(wav_path),
            "-af",
            pass1_af,
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )

    measured = None
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.DOTALL)
    if m:
        try:
            measured = json.loads(m.group(0))
        except Exception:
            measured = None

    if measured and all(k in measured for k in ("input_i", "input_tp", "input_lra", "input_thresh", "target_offset")):
        pass2_af = (
            "highpass=f=35,lowpass=f=14500,"
            f"loudnorm=I=-16:TP=-1.5:LRA=11:linear=true:"
            f"measured_I={measured['input_i']}:"
            f"measured_TP={measured['input_tp']}:"
            f"measured_LRA={measured['input_lra']}:"
            f"measured_thresh={measured['input_thresh']}:"
            f"offset={measured['target_offset']}"
        )
    else:
        pass2_af = "highpass=f=35,lowpass=f=14500,loudnorm=I=-16:TP=-1.5:LRA=11"

    subprocess.run(
        [
            ffmpeg_exe,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(wav_path),
            "-af",
            pass2_af,
            "-c:a",
            "libmp3lame",
            "-b:a",
            "64k",
            "-ar",
            "32000",
            "-ac",
            "2",
            str(mp3_path),
        ],
        check=True,
    )
    return measured or {}


# ---------------------------------------------------------------------------
# Neural GPU Batched Generator
# ---------------------------------------------------------------------------


def generate_musicgen_neural(tracks: list[dict], model_dir: Path | None) -> tuple[dict, int, dict]:
    """Generate all tracks using mounted offline MusicGen-Small weights (CUDA GPU preferred, CPU fallback)."""
    import torch

    nvsmi_exe = shutil.which("nvidia-smi")
    nvsmi_out = ""
    if nvsmi_exe:
        try:
            r = subprocess.run(
                [nvsmi_exe, "--query-gpu=name,memory.total", "--format=csv,noheader"],
                capture_output=True,
                text=True,
                timeout=10,
            )
            nvsmi_out = (r.stdout or r.stderr).strip()
        except Exception as exc:
            nvsmi_out = f"err:{exc!r}"

    has_cuda = torch.cuda.is_available()
    device = "cuda:0" if has_cuda else "cpu"
    if not has_cuda:
        n_threads = max(1, os.cpu_count() or 4)
        torch.set_num_threads(n_threads)

    diag: dict = {
        "torch": torch.__version__,
        "cuda_available": has_cuda,
        "device": device,
        "cpu_count": os.cpu_count(),
        "gpu_count": torch.cuda.device_count() if has_cuda else 0,
        "gpus": [],
        "nvidia_smi": nvsmi_out or "unavailable",
    }
    if has_cuda:
        for idx in range(torch.cuda.device_count()):
            props = torch.cuda.get_device_properties(idx)
            diag["gpus"].append(f"{props.name} ({props.total_memory / 1e9:.1f} GB)")
    print(f"[MUSICGEN] Compute diagnostics: {json.dumps(diag)}", flush=True)

    resolved_dir = discover_musicgen_dir(model_dir)
    if resolved_dir is None:
        raise FileNotFoundError("Could not locate mounted MusicGen checkpoint under /kaggle/input")
    diag["model_dir"] = str(resolved_dir)

    processor, model, sr = load_musicgen_offline(resolved_dir, device)

    # On CUDA GPU run 2 candidates per track (~1-2 min total); on CPU run 1 batched pass of all 5 tracks (~18.4s loops)
    n_cands = 2 if has_cuda else 1
    max_tokens = max(int(c["max_new_tokens"]) for c in tracks) if has_cuda else 1010
    candidates_by_id: dict[str, list[tuple[float, np.ndarray, dict]]] = {c["id"]: [] for c in tracks}

    prompts = [c["prompt"] for c in tracks]

    # Version-safe forward hook on decoder to log generation speed & ETA
    step_state = {"steps": 0, "t0": 0.0, "total": max_tokens}

    def _progress_hook(_mod, _inp, _out):
        step_state["steps"] += 1
        s = step_state["steps"]
        if s in (10, 50) or (s % 100 == 0):
            dt = max(1e-6, time.time() - step_state["t0"])
            rate = s / dt
            eta = max(0.0, (step_state["total"] - s) / max(rate, 1e-6))
            print(
                f"[MUSICGEN]   step {s}/{step_state['total']} | {rate:.2f} tok/s | elapsed={dt:.1f}s | eta={eta:.1f}s",
                flush=True,
            )

    hook_handle = model.decoder.register_forward_hook(_progress_hook)
    try:
        for pass_idx in range(n_cands):
            seed = int(tracks[0]["seeds"][pass_idx])
            guidance = float(tracks[0]["guidance_scales"][pass_idx])
            torch.manual_seed(seed)
            if has_cuda:
                torch.cuda.manual_seed_all(seed)

            inputs = processor(text=prompts, padding=True, return_tensors="pt").to(device)
            step_state["steps"] = 0
            step_state["t0"] = time.time()
            step_state["total"] = max_tokens
            print(
                f"[MUSICGEN] Batch {pass_idx + 1}/{n_cands} on {device}: generating {len(tracks)} tracks "
                f"(seed={seed}, cfg={guidance}, max_new_tokens={max_tokens})...",
                flush=True,
            )
            with torch.no_grad():
                audio_values = model.generate(
                    **inputs,
                    max_new_tokens=max_tokens,
                    do_sample=True,
                    guidance_scale=guidance,
                    temperature=1.0,
                    top_k=250,
                )
            elapsed = time.time() - step_state["t0"]
            diag[f"batch_{pass_idx + 1}_sec"] = round(elapsed, 1)
            print(f"[MUSICGEN] Batch {pass_idx + 1}/{n_cands} done in {elapsed:.1f}s!", flush=True)

            for i, cfg in enumerate(tracks):
                tid = cfg["id"]
                raw = audio_values[i, 0].detach().cpu().float().numpy()
                want_samples = int((cfg["target_loop_sec"] + CROSSFADE_SEC + 0.20) * sr)
                if len(raw) > want_samples:
                    raw = raw[:want_samples]
                sc, metrics = score_musicgen_candidate(raw, sr)
                metrics["pass"] = pass_idx + 1
                metrics["seed"] = seed
                metrics["guidance"] = guidance
                print(f"[MUSICGEN]   {tid} cand#{pass_idx + 1}: {json.dumps(metrics)}", flush=True)
                if metrics.get("valid"):
                    candidates_by_id[tid].append((sc, raw, metrics))

            del audio_values, inputs
            if has_cuda:
                torch.cuda.empty_cache()
    finally:
        hook_handle.remove()

    selected_map: dict[str, tuple[np.ndarray, dict]] = {}
    for cfg in tracks:
        tid = cfg["id"]
        cands = candidates_by_id[tid]
        if cands:
            cands.sort(key=lambda item: item[0], reverse=True)
            best_sc, best_raw, best_metrics = cands[0]
            print(f"[MUSICGEN] Selected {tid} best cand (pass={best_metrics['pass']}, score={best_sc:.3f})", flush=True)
            selected_map[tid] = (mono_to_studio_stereo(best_raw, sr), best_metrics)

    return selected_map, sr, diag


# ---------------------------------------------------------------------------
# Upgraded Multi-Voice Acoustic Physical-Modeling Fallback (only if offline GPU fails)
# ---------------------------------------------------------------------------


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def bowed_string_note(freq: float, dur: float, sr: int, vel: float = 0.26, bright: float = 0.45, rng=None) -> np.ndarray:
    """Warm bowed cello/violin legato voice with bow rosin texture, vibrato & wooden body formants."""
    rng = rng or np.random.default_rng()
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    nyq = sr * 0.46
    vib = 1.0 + np.clip((t - 0.22) / 0.35, 0.0, 1.0) * 0.0075 * np.sin(2.0 * np.pi * 5.2 * t)
    phase = 2.0 * np.pi * np.cumsum(freq * vib) / sr

    y = np.zeros(n, dtype=np.float64)
    # Bowed sawtooth-like harmonic series with natural string roll-off
    for h in range(1, 10):
        fh = freq * h
        if fh >= nyq:
            break
        amp = (1.0 / (h ** (1.15 - 0.25 * bright))) * (1.0 if h % 2 == 1 else 0.82)
        y += amp * np.sin(h * phase + 0.19 * h)

    # Subtle bow-hair rosin air
    rosin = rng.standard_normal(n)
    b_r, a_r = signal.butter(2, [min(1200.0, nyq * 0.6) / (sr * 0.5), min(4200.0, nyq * 0.9) / (sr * 0.5)], btype="band")
    y += 0.035 * signal.lfilter(b_r, a_r, rosin)

    # Wooden string instrument resonance (cello/violin body formants)
    f_lo = 160.0 if freq < 260.0 else 380.0
    f_hi = 680.0 if freq < 260.0 else 1600.0
    b_f, a_f = signal.butter(2, [f_lo / (sr * 0.5), f_hi / (sr * 0.5)], btype="band")
    y = y + 0.34 * signal.lfilter(b_f, a_f, y)

    env = np.minimum(1.0, t / 0.24) * np.minimum(1.0, (dur - t) / max(0.28, dur * 0.26))
    env = np.clip(env, 0.0, 1.0)
    return (y / 2.2) * env * vel


def synthesize_acoustic_fallback(cfg: dict, sr: int) -> np.ndarray:
    """Import existing physical-modeling voices + enrich with bowed chamber strings if needed."""
    local_dir = Path(__file__).resolve().parent
    if str(local_dir) not in sys.path:
        sys.path.insert(0, str(local_dir))
    import generate_music as base_dsp  # type: ignore

    raw_dur = cfg["target_loop_sec"] + CROSSFADE_SEC
    seed = int(cfg["seeds"][0])
    rng = np.random.default_rng(seed)
    stereo = base_dsp.synthesize_fallback_track(cfg["fallback_style"], raw_dur, sr, seed).astype(np.float64)

    # Layer warm bowed chamber cello/violin harmonic counter-voice
    roots_by_style = {
        "caravana": [50, 55, 48, 57, 50, 47, 55, 57],
        "vigilia": [42, 50, 47, 49, 45, 42, 50, 52],
        "talleres": [45, 41, 50, 52, 45, 43, 41, 40],
        "tren": [48, 55, 57, 53, 48, 52, 50, 55],
        "diluvio": [52, 48, 55, 50, 55, 52, 48, 50],
    }
    roots = roots_by_style.get(cfg["fallback_style"], [50, 55, 48, 57])
    bar_dur = raw_dur / max(1, len(roots))
    L = stereo[:, 0].copy()
    R = stereo[:, 1].copy()
    for idx, rm in enumerate(roots):
        st = int(idx * bar_dur * sr)
        cello = bowed_string_note(midi_to_hz(rm), min(bar_dur + 0.35, raw_dur - idx * bar_dur), sr, vel=0.17, bright=0.35, rng=rng)
        violin = bowed_string_note(midi_to_hz(rm + 19), min(bar_dur + 0.25, raw_dur - idx * bar_dur), sr, vel=0.09, bright=0.52, rng=rng)
        end_c = min(len(L), st + len(cello))
        L[st:end_c] += cello[: end_c - st] * 0.78
        R[st:end_c] += cello[: end_c - st] * 0.62
        end_v = min(len(L), st + len(violin))
        L[st:end_v] += violin[: end_v - st] * 0.48
        R[st:end_v] += violin[: end_v - st] * 0.85

    out = np.stack([L, R], axis=1)
    peak = float(np.max(np.abs(out)) + 1e-9)
    out = np.tanh((out / peak) * 1.15) / math.tanh(1.15)
    return out.astype(np.float32)


# ---------------------------------------------------------------------------
# Main CLI
# ---------------------------------------------------------------------------


def build_arg_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Kaggle GPU MusicGen-Small generator for Cap. 2–6 loops.")
    p.add_argument("--out-dir", type=Path, default=None, help="Output directory (defaults to KAGGLE_OUT).")
    p.add_argument("--model-dir", type=Path, default=None, help="Explicit local MusicGen HF checkpoint dir.")
    p.add_argument(
        "--allow-fallback",
        action="store_true",
        help="Allow physical-modeling acoustic fallback if neural MusicGen GPU fails.",
    )
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_arg_parser().parse_args(argv)
    out_dir = Path(args.out_dir) if args.out_dir is not None else Path(os.environ.get("KAGGLE_OUT", str(OUT_DIR)))
    out_dir.mkdir(parents=True, exist_ok=True)

    ffmpeg_exe = find_ffmpeg()
    print(f"[MUSICGEN] Output dir: {out_dir}", flush=True)
    print(f"[MUSICGEN] FFmpeg binary: {ffmpeg_exe or 'NOT FOUND (will export mastered WAVs)'}", flush=True)

    neural_map: dict[str, tuple[np.ndarray, dict]] = {}
    sr = SR_DEFAULT
    diag: dict = {}
    neural_error: str | None = None

    try:
        neural_map, sr, diag = generate_musicgen_neural(TRACKS, args.model_dir)
    except Exception as exc:
        import traceback

        neural_error = repr(exc)
        print(f"[MUSICGEN] ERROR during neural GPU generation: {neural_error}", flush=True)
        traceback.print_exc()
        if not args.allow_fallback:
            (out_dir / "neural_error.json").write_text(
                json.dumps({"error": neural_error, "diag": diag}, indent=2),
                encoding="utf-8",
            )
            return 1

    entries = []
    for cfg in TRACKS:
        tid = cfg["id"]
        if tid in neural_map:
            stereo, cand_metrics = neural_map[tid]
            source = "metaresearch/musicgen/pytorch/small/1"
        elif args.allow_fallback:
            stereo = synthesize_acoustic_fallback(cfg, sr)
            cand_metrics = {"fallback": True}
            source = "dsp-acoustic-studio-v2"
        else:
            raise RuntimeError(f"Track {tid} failed to produce a valid neural candidate")

        stereo = trim_dead_edges(stereo, sr, min_keep_sec=cfg["target_loop_sec"] + CROSSFADE_SEC - 0.6)
        looped = make_seamless_loop(stereo, sr, CROSSFADE_SEC)

        # Cap max loop duration at 21.0s so 64kbps MP3 stays well below 220 KB
        max_samples = int(21.0 * sr)
        if len(looped) > max_samples:
            looped = make_seamless_loop(stereo[: max_samples + int(CROSSFADE_SEC * sr)], sr, CROSSFADE_SEC)

        rms_db, peak_db = compute_stats(looped)
        dur_sec = len(looped) / sr

        wav_path = out_dir / f"{tid}.wav"
        mp3_path = out_dir / f"{tid}.mp3"
        write_wav_16bit(wav_path, looped, sr)

        loudnorm_meta: dict = {}
        if ffmpeg_exe:
            loudnorm_meta = encode_master_mp3_twopass(wav_path, mp3_path, ffmpeg_exe)
            wav_path.unlink(missing_ok=True)
            fsize = mp3_path.stat().st_size
            out_name = mp3_path.name
        else:
            fsize = wav_path.stat().st_size
            out_name = wav_path.name

        entry = {
            "id": tid,
            "chapter": cfg["chapter"],
            "file": out_name,
            "source": source,
            "duration_sec": round(dur_sec, 2),
            "sample_rate": sr,
            "crossfade_sec": CROSSFADE_SEC,
            "pre_master_rms_dbfs": round(rms_db, 2),
            "pre_master_peak_dbfs": round(peak_db, 2),
            "bytes": fsize,
            "within_budget": fsize <= MAX_BYTES if ffmpeg_exe else True,
            "candidate": cand_metrics,
            "loudnorm_input": loudnorm_meta,
        }
        entries.append(entry)
        print(
            f"[MUSICGEN] MASTERED {out_name:22s} | {source} | {dur_sec:5.2f}s "
            f"| pre_rms={rms_db:5.1f}dB | {fsize / 1024:6.1f} KB",
            flush=True,
        )

    manifest = {
        "engine": "metaresearch/musicgen/pytorch/small/1" if not neural_error else "fallback",
        "neural_error": neural_error,
        "diagnostics": diag,
        "crossfade_sec": CROSSFADE_SEC,
        "tracks": entries,
        "total_bytes": sum(int(e["bytes"]) for e in entries),
    }
    (out_dir / "audio_manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[MUSICGEN] COMPLETE — {len(entries)} tracks mastered ({manifest['total_bytes'] / 1024:.1f} KB total)", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
