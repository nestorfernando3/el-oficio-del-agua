#!/usr/bin/env python3
"""
Kaggle Cloud Job 2 — Original Colombian Caribbean Soundtrack Generator
for "Macondo · El oficio del agua".

1. Probes CUDA GPU (`torch.cuda.is_available()` & `nvidia-smi`) unless `--force-dsp`.
2. When CUDA GPU is active: runs `facebook/musicgen-small` (batched on GPU for
   fast ~60-90s synthesis) for all selected magical-realism Colombian Caribbean loops.
3. Built-in Resilient Studio Fallback: when CUDA is unavailable (e.g., Kaggle
   `torch+cpu` container), when `--force-dsp` is passed, or if HuggingFace
   download/generation fails or exceeds budget, composes pieces via a rich,
   multi-instrument physical-modeling Colombian Caribbean acoustic synthesizer
   (Karplus-Strong nylon guitar & concert harp with wooden body formants +
   rosewood marimba + breathy portamento gaita flute + felt piano + reedy
   acoustic accordion + crystalline glass/water chimes + stereo chamber reverb).
4. Masters every track with 2.5s equal-power crossfade seamless looping +
   FFmpeg highpass/lowpass + EBU R128 loudnorm -> compact 64 kbps stereo MP3.
5. Supports CLI flags (`--out-dir`, `--only`, `--force-dsp`) and `MUSIC_ONLY`
   env fallback while remaining 100% compatible with zero-arg Kaggle execution.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import subprocess
import time
import wave
from pathlib import Path

import numpy as np
from scipy import signal

OUT_DIR = Path(os.environ.get("KAGGLE_OUT", "/kaggle/working/out"))

SR_DEFAULT = 32000
CROSSFADE_SEC = 2.5

TRACKS = [
    {
        "id": "musica_pueblo",
        "seed": 4201,
        "prompt": (
            "Warm acoustic nylon guitar arpeggios and soft wooden marimba melody, "
            "sunny coastal Colombian Caribbean afternoon, gentle nostalgic magical realism, "
            "purely instrumental, no drums, no vocals, intimate studio recording"
        ),
        "fallback_style": "pueblo",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_encantos",
        "seed": 4207,
        "prompt": (
            "Dreamy magical celesta, harp arpeggios and warm plucked strings, "
            "intimate enchanted colonial room, soft shimmering resonance, "
            "warm acoustic magical realism, purely instrumental, no drums, no vocals"
        ),
        "fallback_style": "encantos",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_cienaga",
        "seed": 4219,
        "prompt": (
            "Atmospheric tropical river voyage at sunset, warm wooden gaita flute melody, "
            "soft rhythmic wooden percussion and acoustic nylon guitar, "
            "Colombian Caribbean folk instrumental, nostalgic magical realism, no vocals"
        ),
        "fallback_style": "cienaga",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_patio",
        "seed": 4231,
        "prompt": (
            "Ethereal nocturnal solo harp and soft felt piano lullaby with subtle "
            "crystalline water bell harmonics, peaceful reflective magical realism, "
            "warm ambient acoustics, purely instrumental, no drums, no vocals"
        ),
        "fallback_style": "patio",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_caravana",
        "seed": 4243,
        "prompt": (
            "Atmospheric Colombian Caribbean twilight waltz with warm harp arpeggios, "
            "wooden marimba, subtle acoustic accordion and crystalline glass chimes, "
            "nostalgic magical realism caravan wonder, purely instrumental, no vocals"
        ),
        "fallback_style": "caravana",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_vigilia",
        "seed": 4301,
        "prompt": (
            "Luminous nocturnal Colombian Caribbean insomnia atmosphere with warm rosewood "
            "marimba ostinato, shimmering celesta bells, soft woodblocks and gentle distant "
            "tropical crickets, magical realism, purely instrumental, no vocals"
        ),
        "fallback_style": "vigilia",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_talleres",
        "seed": 4409,
        "prompt": (
            "Steady brass pendulum clock tick escapement with melancholic Colombian Caribbean "
            "nylon guitar arpeggios and warm wooden gaita flute counterpoint, amber sepia "
            "timeless afternoon workshop, purely instrumental, no vocals"
        ),
        "fallback_style": "talleres",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_tren",
        "seed": 4517,
        "prompt": (
            "Festive syncopated Colombian Caribbean brass band and cumbia pulse with "
            "steam locomotive brush rhythm, warm accordion waltz and sunny tropical horn "
            "fanfare, vivid midday celebration, purely instrumental, no vocals"
        ),
        "fallback_style": "tren",
        "target_loop_sec": 19.2,
    },
    {
        "id": "musica_diluvio",
        "seed": 4621,
        "prompt": (
            "Sweeping silver-teal monsoon rain chime prelude blooming into a grand cyclical "
            "Colombian Caribbean river reprise with concert harp, rosewood marimba, soaring "
            "gaita flute and warm acoustic accordion, magical realism finale, no vocals"
        ),
        "fallback_style": "diluvio",
        "target_loop_sec": 20.0,
    },
]


def find_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    raise RuntimeError("ffmpeg binary not found")


# ---------------------------------------------------------------------------
# Studio Physical-Modeling Multi-Instrument Colombian Caribbean Synthesizer
# ---------------------------------------------------------------------------

def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def clamp_norm_freq(hz: float, sr: int, lo: float = 0.002, hi: float = 0.94) -> float:
    return float(max(lo, min(hi, hz / (sr * 0.5))))


def karplus_strong_nylon(freq: float, dur: float, sr: int, vel: float = 0.65, bright: float = 0.45, rng=None) -> np.ndarray:
    """Warm nylon-string acoustic guitar / concert harp via Karplus-Strong + wooden body resonance."""
    rng = rng or np.random.default_rng()
    n = max(1, int(dur * sr))
    period = max(2, int(round(sr / max(freq, 40.0))))

    # Shaped warm pluck excitation (pinkish burst + comb for finger pluck position)
    exc = rng.standard_normal(period)
    cutoff = min(0.92, (1300.0 + 2800.0 * bright) / (sr * 0.5))
    b, a = signal.butter(2, cutoff, btype="low")
    buf = signal.lfilter(b, a, exc)
    buf -= buf.mean()
    buf /= (np.max(np.abs(buf)) + 1e-6)
    comb = max(1, period // 5)
    if comb < period:
        buf[comb:] -= 0.45 * buf[:-comb]

    # Vectorized block Karplus-Strong synthesis (super fast & smooth!)
    decay = 0.9968 - 0.0014 * (1.0 - bright)
    out = np.zeros(n, dtype=np.float64)
    n_blocks = (n + period - 1) // period
    cur = buf.astype(np.float64)
    pos = 0
    for _ in range(n_blocks):
        take = min(period, n - pos)
        out[pos : pos + take] = cur[:take]
        pos += take
        if pos >= n:
            break
        # Circular 3-tap lowpass damping (nylon string warmth)
        nxt = np.roll(cur, -1)
        prv = np.roll(cur, 1)
        cur = decay * (0.52 * cur + 0.36 * nxt + 0.12 * prv)

    # Acoustic guitar wooden body resonance boost (gentle warm chest around 115-240 Hz)
    b_body, a_body = signal.butter(2, [95.0 / (sr * 0.5), 340.0 / (sr * 0.5)], btype="band")
    body = signal.lfilter(b_body, a_body, out)
    out = out + 0.28 * body

    t = np.arange(n, dtype=np.float64) / sr
    env = np.minimum(1.0, t / 0.007) * np.exp(-t * 0.42)
    return out * env * vel


def rosewood_marimba(freq: float, dur: float, sr: int, vel: float = 0.55) -> np.ndarray:
    """Warm Colombian Pacific/Caribbean rosewood marimba with yarn-mallet transient."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    atk = 1.0 - np.exp(-t / 0.0045)
    y = (
        1.00 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * 2.9)
        + 0.22 * np.sin(2.0 * np.pi * (freq * 3.98) * t) * np.exp(-t * 10.5)
        + 0.06 * np.sin(2.0 * np.pi * (freq * 9.15) * t) * np.exp(-t * 28.0)
        + 0.16 * np.sin(2.0 * np.pi * (freq * 0.5) * t) * np.exp(-t * 38.0)
    )
    return y * atk * vel


def felt_piano_note(freq: float, dur: float, sr: int, vel: float = 0.42) -> np.ndarray:
    """Intimate nocturnal felt piano note (warm damped overtones + soft hammer thump)."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    atk = 1.0 - np.exp(-t / 0.014)
    y = (
        1.00 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * 0.95)
        + 0.34 * np.sin(2.0 * np.pi * (freq * 2.001) * t + 0.3) * np.exp(-t * 1.8)
        + 0.12 * np.sin(2.0 * np.pi * (freq * 3.003) * t + 0.7) * np.exp(-t * 3.2)
        + 0.04 * np.sin(2.0 * np.pi * (freq * 4.006) * t) * np.exp(-t * 5.2)
    )
    # Soft felt hammer thud
    y += 0.10 * np.sin(2.0 * np.pi * 110.0 * t) * np.exp(-t * 45.0)
    return y * atk * vel


def celesta_water_bell(freq: float, dur: float, sr: int, vel: float = 0.35) -> np.ndarray:
    """Shimmering magical celesta & crystalline water bell harmonic."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    atk = 1.0 - np.exp(-t / 0.006)
    y = (
        1.00 * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * 1.15)
        + 0.30 * np.sin(2.0 * np.pi * (freq * 2.002) * t) * np.exp(-t * 2.1)
        + 0.14 * np.sin(2.0 * np.pi * (freq * 3.996) * t) * np.exp(-t * 4.0)
        + 0.06 * np.sin(2.0 * np.pi * (freq * 5.42) * t) * np.exp(-t * 6.5)
    )
    return y * atk * vel


def gaita_flute_phrase(
    notes: list,
    total_dur: float,
    sr: int,
    vel: float = 0.42,
    rng=None,
    breath_amt: float = 0.17,
) -> np.ndarray:
    """Expressive breathy Colombian wooden gaita flute with legato portamento & vibrato."""
    rng = rng or np.random.default_rng()
    n = int(total_dur * sr)
    out = np.zeros(n, dtype=np.float64)
    for idx, (st, midi, d) in enumerate(notes):
        if st >= total_dur - 0.1:
            continue
        dur = min(d, total_dur - st)
        m = max(1, int(dur * sr))
        t = np.arange(m, dtype=np.float64) / sr
        f_target = midi_to_hz(midi)
        # Gentle upward scoop on phrase entry or legato slide from previous note
        f_start = f_target * 0.965
        if idx > 0 and (st - (notes[idx - 1][0] + notes[idx - 1][2])) < 0.25:
            f_start = midi_to_hz(notes[idx - 1][1])
        glide = f_target + (f_start - f_target) * np.exp(-t / 0.045)
        vib_depth = np.clip((t - 0.16) / 0.35, 0.0, 1.0) * 0.012
        freq_inst = glide * (1.0 + vib_depth * np.sin(2.0 * np.pi * 5.3 * t))
        phase = 2.0 * np.pi * np.cumsum(freq_inst) / sr

        env = np.minimum(1.0, t / 0.11) * np.minimum(1.0, (dur - t) / max(0.14, dur * 0.24))
        env = np.clip(env, 0.0, 1.0)
        # Expressive mid-note breath swell
        env *= 0.85 + 0.15 * np.sin(math.pi * np.clip(t / max(dur, 0.01), 0.0, 1.0))

        tone = (
            0.76 * np.sin(phase)
            + 0.19 * np.sin(2.0 * phase + 0.35)
            + 0.05 * np.sin(3.0 * phase + 0.1)
        )
        breath = rng.standard_normal(m)
        lo = max(250.0, min(f_target * 1.45, sr * 0.41))
        hi = max(lo + 320.0, min(f_target * 3.7, sr * 0.47))
        b, a = signal.butter(2, [lo / (sr * 0.5), hi / (sr * 0.5)], btype="band")
        breath = signal.lfilter(b, a, breath) * breath_amt

        start_i = int(st * sr)
        end_i = min(n, start_i + m)
        out[start_i:end_i] += (tone[: end_i - start_i] + breath[: end_i - start_i]) * env[: end_i - start_i] * vel
    return out


def soft_caribbean_perc(dur: float, sr: int, kind: str = "tambora", vel: float = 0.25, rng=None) -> np.ndarray:
    """Organic Caribbean hand percussion: warm wooden tambora thump or maraca brush."""
    rng = rng or np.random.default_rng()
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    if kind == "tambora":
        body = np.sin(2.0 * np.pi * (128.0 + 48.0 * np.exp(-t * 28.0)) * t) * np.exp(-t * 14.0)
        return body * vel
    elif kind == "tambora_rim":
        wood = (
            np.sin(2.0 * np.pi * 640.0 * t) * np.exp(-t * 34.0)
            + 0.55 * np.sin(2.0 * np.pi * 1180.0 * t) * np.exp(-t * 48.0)
        )
        return wood * vel
    elif kind == "clave":
        wood = (
            np.sin(2.0 * np.pi * 1680.0 * t) * np.exp(-t * 42.0)
            + 0.45 * np.sin(2.0 * np.pi * 2420.0 * t) * np.exp(-t * 60.0)
        )
        return wood * vel
    else:  # maraca brush
        sh = rng.standard_normal(n) * np.exp(-t * 28.0) * np.minimum(1.0, t / 0.012)
        b, a = signal.butter(2, [2800.0 / (sr * 0.5), 8200.0 / (sr * 0.5)], btype="band")
        return signal.lfilter(b, a, sh) * vel


def warm_pad_chord(midis: list, dur: float, sr: int, vel: float = 0.12) -> np.ndarray:
    """Subtle warm breathing acoustic string/harmonium pad supporting the harmony."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    env = np.minimum(1.0, t / 0.85) * np.minimum(1.0, (dur - t) / 0.95)
    env = np.clip(env, 0.0, 1.0)
    y = np.zeros(n, dtype=np.float64)
    for i, m in enumerate(midis):
        f = midi_to_hz(m)
        det = 1.0 + (i - 1.5) * 0.0008
        y += np.sin(2.0 * np.pi * f * det * t) * 0.65
        y += np.sin(2.0 * np.pi * f * 2.0 * det * t) * 0.14
    return (y / max(1, len(midis))) * env * vel


def acoustic_accordion_chord(midis: list, dur: float, sr: int, vel: float = 0.14, rng=None) -> np.ndarray:
    """Warm coastal Caribbean free-reed accordion chord with musette detuning & bellows swell."""
    rng = rng or np.random.default_rng()
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    nyq = sr * 0.46
    # Expressive bellows attack, waltz breath swell, and soft release
    env = np.minimum(1.0, t / 0.22) * np.minimum(1.0, (dur - t) / 0.34)
    env = np.clip(env, 0.0, 1.0)
    env *= 0.84 + 0.16 * np.sin(math.pi * np.clip(t / max(dur, 0.01), 0.0, 1.0))

    y = np.zeros(n, dtype=np.float64)
    reed_harmonics = [(1, 1.00), (2, 0.50), (3, 0.28), (4, 0.15), (5, 0.08), (6, 0.04)]
    for i, m in enumerate(midis):
        f0 = midi_to_hz(m)
        # Dual-reed subtle Caribbean musette chorus (-4.2 / +4.5 cents)
        for det in (0.9976, 1.0026):
            ph0 = (i * 0.61 + det * 3.1) % (2.0 * math.pi)
            for h, amp in reed_harmonics:
                fh = f0 * det * h
                if fh < nyq:
                    y += amp * np.sin(2.0 * np.pi * fh * t + ph0 * h)
    y /= max(1.0, len(midis) * 2.2)

    # Warm wooden reed-chamber formant shaping (softens upper buzz, highlights woody 750-1650 Hz body)
    b_lp, a_lp = signal.butter(2, min(2650.0, nyq) / (sr * 0.5), btype="low")
    y_warm = signal.lfilter(b_lp, a_lp, y)
    b_fm, a_fm = signal.butter(2, [680.0 / (sr * 0.5), 1750.0 / (sr * 0.5)], btype="band")
    y_formant = signal.lfilter(b_fm, a_fm, y_warm)

    # Subtle acoustic bellows air whisper
    air = rng.standard_normal(n)
    b_air, a_air = signal.butter(2, [900.0 / (sr * 0.5), 3200.0 / (sr * 0.5)], btype="band")
    air = signal.lfilter(b_air, a_air, air) * 0.012

    return (y_warm + 0.26 * y_formant + air) * env * vel


def crystalline_ice_chime(freq: float, dur: float, sr: int, vel: float = 0.20) -> np.ndarray:
    """Crystalline glass chime / ice-bell harmonic with shimmering inharmonic partials."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    nyq = sr * 0.46
    atk = 1.0 - np.exp(-t / 0.0035)
    shimmer = 1.0 + 0.065 * np.sin(2.0 * np.pi * 4.6 * t)

    y = np.zeros(n, dtype=np.float64)
    partials = [
        (1.000, 1.00, 1.05),
        (2.003, 0.24, 2.25),
        (2.756, 0.17, 3.40),
        (5.404, 0.07, 6.80),
    ]
    for mult, amp, decay in partials:
        fh = freq * mult
        if fh < nyq:
            y += amp * np.sin(2.0 * np.pi * fh * t) * np.exp(-t * decay)
    return y * shimmer * atk * vel


def soft_woodblock(pitch_hz: float, dur: float, sr: int, vel: float = 0.22, rng=None) -> np.ndarray:
    """Warm hollow nocturnal wooden block / slit-drum tap."""
    rng = rng or np.random.default_rng()
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    atk = 1.0 - np.exp(-t / 0.0018)
    y = (
        1.00 * np.sin(2.0 * np.pi * pitch_hz * t) * np.exp(-t * 26.0)
        + 0.42 * np.sin(2.0 * np.pi * (pitch_hz * 1.56) * t) * np.exp(-t * 42.0)
        + 0.16 * np.sin(2.0 * np.pi * (pitch_hz * 2.83) * t) * np.exp(-t * 68.0)
    )
    click = rng.standard_normal(n) * np.exp(-t * 140.0)
    b, a = signal.butter(
        2,
        [clamp_norm_freq(500.0, sr), clamp_norm_freq(2400.0, sr)],
        btype="band",
    )
    y += 0.25 * signal.lfilter(b, a, click)
    return y * atk * vel


def tropical_crickets_bed(
    total_dur: float,
    sr: int,
    vel: float = 0.042,
    rng=None,
) -> tuple[np.ndarray, np.ndarray]:
    """Gentle nocturnal Caribbean cricket chorus (soft harmonic trills panned wide)."""
    rng = rng or np.random.default_rng()
    n = int(total_dur * sr)
    t = np.arange(n, dtype=np.float64) / sr
    L = np.zeros(n, dtype=np.float64)
    R = np.zeros(n, dtype=np.float64)

    voices = [
        (4380.0, 29.0, 0.625, 0.0, -0.58, 0.72),
        (4860.0, 34.0, 0.4167, 1.9, 0.62, 0.65),
        (5240.0, 26.0, 0.8333, 3.4, -0.24, 0.45),
    ]
    for f0, pulse_hz, burst_hz, ph, pan, gain in voices:
        burst_wave = np.sin(2.0 * np.pi * burst_hz * t + ph)
        burst_env = np.clip((burst_wave - 0.18) / 0.82, 0.0, 1.0) ** 1.6
        ripple = (0.5 + 0.5 * np.sin(2.0 * np.pi * pulse_hz * t + ph * 2.1)) ** 1.4
        carrier = (
            0.84 * np.sin(2.0 * np.pi * f0 * t)
            + 0.16 * np.sin(2.0 * np.pi * (f0 * 1.004) * t + 0.7)
        )
        sig = carrier * burst_env * ripple * gain * vel
        ang = (pan * 0.5 + 0.5) * (math.pi * 0.5)
        L += sig * math.cos(ang)
        R += sig * math.sin(ang)

    b, a = signal.butter(
        2,
        [clamp_norm_freq(3600.0, sr), clamp_norm_freq(6200.0, sr)],
        btype="band",
    )
    L = signal.lfilter(b, a, L)
    R = signal.lfilter(b, a, R)
    return L, R


def clock_escapement_tick(sr: int, is_tock: bool = False, vel: float = 0.24, rng=None) -> np.ndarray:
    """Crisp metallic brass clock escapement tick / warm wooden-case pendulum tock."""
    rng = rng or np.random.default_rng()
    dur = 0.13
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr

    if not is_tock:
        metal = (
            0.72 * np.sin(2.0 * np.pi * 2280.0 * t) * np.exp(-t * 58.0)
            + 0.45 * np.sin(2.0 * np.pi * 3940.0 * t) * np.exp(-t * 82.0)
            + 0.24 * np.sin(2.0 * np.pi * 5620.0 * t) * np.exp(-t * 110.0)
        )
        wood = 0.35 * np.sin(2.0 * np.pi * 840.0 * t) * np.exp(-t * 52.0)
        imp_lo, imp_hi = 1800.0, 5800.0
    else:
        metal = (
            0.64 * np.sin(2.0 * np.pi * 1760.0 * t) * np.exp(-t * 54.0)
            + 0.38 * np.sin(2.0 * np.pi * 3180.0 * t) * np.exp(-t * 76.0)
            + 0.18 * np.sin(2.0 * np.pi * 4720.0 * t) * np.exp(-t * 105.0)
        )
        wood = 0.46 * np.sin(2.0 * np.pi * 660.0 * t) * np.exp(-t * 46.0)
        imp_lo, imp_hi = 1300.0, 4400.0

    click = rng.standard_normal(n) * np.exp(-t * 195.0)
    b, a = signal.butter(
        2,
        [clamp_norm_freq(imp_lo, sr), clamp_norm_freq(imp_hi, sr)],
        btype="band",
    )
    click = signal.lfilter(b, a, click) * 0.55
    atk = 1.0 - np.exp(-t / 0.0008)
    return (metal + wood + click) * atk * vel


def steam_brush_chug(dur: float, sr: int, accent: bool = False, vel: float = 0.16, rng=None) -> np.ndarray:
    """Rhythmic steam-locomotive brush chug synced with Caribbean cumbia pulse."""
    rng = rng or np.random.default_rng()
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    noise = rng.standard_normal(n)
    lo = 1400.0 if accent else 2100.0
    hi = 6800.0 if accent else 7600.0
    b, a = signal.butter(
        2,
        [clamp_norm_freq(lo, sr), clamp_norm_freq(hi, sr)],
        btype="band",
    )
    hiss = signal.lfilter(b, a, noise)
    atk_t = 0.012 if accent else 0.008
    dec_r = 16.0 if accent else 26.0
    env = np.minimum(1.0, t / atk_t) * np.exp(-t * dec_r)
    if accent:
        puff = np.sin(2.0 * np.pi * 165.0 * t) * np.exp(-t * 24.0) * 0.22
        return (hiss * env + puff) * vel
    return hiss * env * vel


def accordion_lead_note(freq: float, dur: float, sr: int, vel: float = 0.28) -> np.ndarray:
    """Bright festive vallenato/coastal single-reed musette accordion lead note."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    nyq = sr * 0.46
    env = np.minimum(1.0, t / 0.025) * np.minimum(1.0, (dur - t) / max(0.055, dur * 0.22))
    env = np.clip(env, 0.0, 1.0)
    y = np.zeros(n, dtype=np.float64)
    harmonics = [(1, 1.0), (2, 0.58), (3, 0.34), (4, 0.20), (5, 0.11), (6, 0.06)]
    for det in (0.9974, 1.0028):
        for h, amp in harmonics:
            fh = freq * det * h
            if fh < nyq:
                y += amp * np.sin(2.0 * np.pi * fh * t)
    y /= 2.3
    b_lp, a_lp = signal.butter(2, clamp_norm_freq(3600.0, sr), btype="low")
    y = signal.lfilter(b_lp, a_lp, y)
    return y * env * vel


def tropical_brass_note(freq: float, dur: float, sr: int, vel: float = 0.30) -> np.ndarray:
    """Warm coastal Colombian brass-band cornet / flugelhorn note with brassy bloom."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    nyq = sr * 0.46

    glide = freq * (1.0 - 0.018 * np.exp(-t / 0.028))
    vib = 1.0 + np.clip((t - 0.12) / 0.25, 0.0, 1.0) * 0.008 * np.sin(2.0 * np.pi * 5.6 * t)
    phase = 2.0 * np.pi * np.cumsum(glide * vib) / sr

    bloom = np.minimum(1.0, t / 0.065)
    y = np.zeros(n, dtype=np.float64)
    brass_h = [
        (1, 1.00, 0.0),
        (2, 0.78, 0.2),
        (3, 0.56, 0.4),
        (4, 0.38, 0.6),
        (5, 0.24, 0.8),
        (6, 0.14, 1.0),
        (7, 0.07, 1.0),
    ]
    for h, amp, b_wt in brass_h:
        if freq * h < nyq:
            mod = (1.0 - b_wt) + b_wt * bloom
            y += amp * mod * np.sin(h * phase + 0.15 * h)
    y /= 2.1

    b_lp, a_lp = signal.butter(2, clamp_norm_freq(3400.0, sr), btype="low")
    y_lp = signal.lfilter(b_lp, a_lp, y)
    b_fm, a_fm = signal.butter(
        2,
        [clamp_norm_freq(880.0, sr), clamp_norm_freq(2300.0, sr)],
        btype="band",
    )
    y_fm = signal.lfilter(b_fm, a_fm, y_lp)

    env = np.minimum(1.0, t / 0.032) * np.minimum(1.0, (dur - t) / max(0.06, dur * 0.22))
    env = np.clip(env, 0.0, 1.0)
    return (y_lp + 0.32 * y_fm) * env * vel


def tuba_bajo_note(freq: float, dur: float, sr: int, vel: float = 0.36) -> np.ndarray:
    """Bouncy coastal brass-band bombardino / tuba bass pulse."""
    n = max(1, int(dur * sr))
    t = np.arange(n, dtype=np.float64) / sr
    atk = np.minimum(1.0, t / 0.022)
    rel = np.minimum(1.0, (dur - t) / max(0.06, dur * 0.30))
    env = np.clip(atk * rel, 0.0, 1.0) * np.exp(-t * 1.4)
    y = (
        1.00 * np.sin(2.0 * np.pi * freq * t)
        + 0.54 * np.sin(2.0 * np.pi * (freq * 2.0) * t + 0.2) * np.exp(-t * 2.2)
        + 0.24 * np.sin(2.0 * np.pi * (freq * 3.0) * t + 0.4) * np.exp(-t * 3.8)
        + 0.09 * np.sin(2.0 * np.pi * (freq * 4.0) * t) * np.exp(-t * 5.5)
    )
    return (y / 1.55) * env * vel


def monsoon_rain_bed(
    total_dur: float,
    sr: int,
    vel: float = 0.065,
    rng=None,
) -> tuple[np.ndarray, np.ndarray]:
    """Soft stereo Caribbean rain wash that swells during prelude/return and parts during the golden reprise."""
    rng = rng or np.random.default_rng()
    n = int(total_dur * sr)
    t = np.arange(n, dtype=np.float64) / sr

    cyc = (t % 20.0) / 20.0
    contour = 0.42 + 0.58 * (0.5 + 0.5 * np.cos(2.0 * math.pi * cyc))

    nl = rng.standard_normal(n)
    nr = rng.standard_normal(n)
    b, a = signal.butter(
        2,
        [clamp_norm_freq(950.0, sr), clamp_norm_freq(5200.0, sr)],
        btype="band",
    )
    rl = signal.lfilter(b, a, nl) * contour * vel
    rr = signal.lfilter(b, a, nr) * contour * vel

    n_drops = int(total_dur * 5.5)
    for _ in range(n_drops):
        st = rng.uniform(0.05, total_dur - 0.15)
        dn = int(0.08 * sr)
        td = np.arange(dn, dtype=np.float64) / sr
        f_drop = rng.uniform(1450.0, 3100.0)
        f_inst = f_drop * (1.0 + 0.16 * (1.0 - np.exp(-td * 48.0)))
        drop = np.sin(2.0 * np.pi * np.cumsum(f_inst) / sr) * np.exp(-td * 42.0) * (1.0 - np.exp(-td / 0.002))
        pan = rng.uniform(-0.78, 0.78)
        amp = rng.uniform(0.012, 0.028) * (0.55 + 0.45 * math.cos(2.0 * math.pi * ((st % 20.0) / 20.0)))
        idx = int(st * sr)
        end = min(n, idx + dn)
        ang = (pan * 0.5 + 0.5) * (math.pi * 0.5)
        rl[idx:end] += drop[: end - idx] * amp * math.cos(ang)
        rr[idx:end] += drop[: end - idx] * amp * math.sin(ang)

    return rl, rr


def apply_chamber_reverb(L: np.ndarray, R: np.ndarray, sr: int, wet: float = 0.28, decay_s: float = 1.7) -> np.ndarray:
    """Warm colonial courtyard / acoustic chamber stereo FFT convolution reverb."""
    rng = np.random.default_rng(1967)
    ir_len = int(decay_s * sr)
    t = np.arange(ir_len, dtype=np.float64) / sr
    env = np.exp(-t * (4.6 / decay_s))
    ir_l = rng.standard_normal(ir_len) * env
    ir_r = rng.standard_normal(ir_len) * env
    b, a = signal.butter(2, 4100.0 / (sr * 0.5), btype="low")
    ir_l = signal.lfilter(b, a, ir_l)
    ir_r = signal.lfilter(b, a, ir_r)
    for ms, gl, gr in [(16, 0.30, 0.16), (29, 0.15, 0.27), (44, 0.20, 0.14), (63, 0.11, 0.18)]:
        d = int(ms * 0.001 * sr)
        if d < ir_len:
            ir_l[d] += gl
            ir_r[d] += gr
    ir_l /= (np.sqrt(np.sum(ir_l ** 2)) + 1e-9)
    ir_r /= (np.sqrt(np.sum(ir_r ** 2)) + 1e-9)
    wl = signal.fftconvolve(L, ir_l, mode="full")[: len(L)]
    wr = signal.fftconvolve(R, ir_r, mode="full")[: len(R)]
    out_l = (1.0 - wet) * L + wet * wl
    out_r = (1.0 - wet) * R + wet * wr
    # Subtle analog tape warmth
    out = np.stack([out_l, out_r], axis=1)
    peak = float(np.max(np.abs(out)) + 1e-9)
    out = np.tanh((out / peak) * 1.18) / math.tanh(1.18)
    return out.astype(np.float32)


def add_note(buf_l: np.ndarray, buf_r: np.ndarray, audio: np.ndarray, start_idx: int, pan: float = 0.0):
    if start_idx < 0:
        audio = audio[-start_idx:]
        start_idx = 0
    end = min(len(buf_l), start_idx + len(audio))
    if start_idx >= len(buf_l) or end <= start_idx:
        return
    seg = audio[: end - start_idx]
    ang = (pan * 0.5 + 0.5) * (math.pi * 0.5)
    buf_l[start_idx:end] += seg * math.cos(ang)
    buf_r[start_idx:end] += seg * math.sin(ang)


def synthesize_fallback_track(style: str, total_dur: float, sr: int, seed: int) -> np.ndarray:
    """Compose a rich, evocative ~22s Colombian Caribbean magical-realism piece."""
    rng = np.random.default_rng(seed)
    n = int(total_dur * sr)
    L = np.zeros(n, dtype=np.float64)
    R = np.zeros(n, dtype=np.float64)

    if style == "pueblo":
        # Sunny Macondo afternoon — G Major 9 / E minor 9 / C Lydian / D add9 (gentle 6/8 coastal sway)
        chords = [
            [55, 59, 62, 66, 69],  # Gmaj9
            [52, 59, 62, 66, 67],  # Em9
            [48, 55, 59, 62, 64],  # Cmaj9
            [50, 57, 62, 66, 69],  # Dadd9
        ]
        bar_dur = 2.7
        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.3:
                break
            ch = chords[b_idx % len(chords)]
            # Warm subtle string pad
            pad = warm_pad_chord(ch[:4], min(bar_dur + 0.4, total_dur - t_bar), sr, vel=0.11)
            add_note(L, R, pad, int(t_bar * sr), pan=0.0)
            # Deep warm guitar bass root & fifth
            bass1 = karplus_strong_nylon(midi_to_hz(ch[0] - 12), 2.5, sr, vel=0.40, bright=0.22, rng=rng)
            add_note(L, R, bass1, int(t_bar * sr), pan=-0.08)
            bass2 = karplus_strong_nylon(midi_to_hz(ch[0] - 5), 1.6, sr, vel=0.26, bright=0.25, rng=rng)
            add_note(L, R, bass2, int((t_bar + bar_dur * 0.5) * sr), pan=0.08)
            # Rolling 6/8 nylon guitar arpeggio (humanized timing)
            arp_order = [0, 1, 2, 3, 4, 2, 3, 1, 4, 2, 3, 1]
            step = bar_dur / 12.0
            for k, ci in enumerate(arp_order):
                tn = t_bar + k * step + rng.uniform(-0.009, 0.009)
                if tn < total_dur - 0.15:
                    vel = 0.36 if k in (0, 6) else 0.24
                    g = karplus_strong_nylon(midi_to_hz(ch[ci]), 1.9, sr, vel=vel, bright=0.46 + 0.1 * (k % 3), rng=rng)
                    add_note(L, R, g, int(tn * sr), pan=-0.34 + 0.18 * math.sin(k * 0.7))

        # Lyrical wooden marimba melody (syncopated coastal phrasing with breathing room)
        marimba_mel = [
            (0.45, 74, 0.9), (1.12, 76, 0.7), (1.58, 78, 1.1), (2.25, 74, 0.9),
            (3.15, 71, 1.2), (4.05, 74, 0.8), (4.72, 76, 1.3),
            (5.85, 79, 1.1), (6.52, 78, 0.8), (7.00, 76, 0.9), (7.65, 74, 1.2),
            (8.55, 71, 0.8), (9.22, 69, 1.1), (9.90, 71, 0.8), (10.35, 74, 1.5),
            (11.70, 76, 0.9), (12.38, 78, 0.8), (13.05, 81, 1.2), (13.95, 78, 1.0),
            (14.85, 76, 1.1), (15.75, 74, 0.9), (16.42, 71, 1.3),
            (17.55, 74, 0.9), (18.22, 76, 0.8), (18.90, 74, 1.5), (20.25, 71, 1.4),
        ]
        for st, m, d in marimba_mel:
            if st < total_dur - 0.2:
                mb = rosewood_marimba(midi_to_hz(m), d, sr, vel=0.36)
                add_note(L, R, mb, int(st * sr), pan=0.30)
                # Gentle lower-third marimba harmony on key accents
                if m in (78, 79, 81):
                    mb2 = rosewood_marimba(midi_to_hz(m - 4), d * 0.85, sr, vel=0.19)
                    add_note(L, R, mb2, int((st + 0.012) * sr), pan=0.16)

        stereo = apply_chamber_reverb(L, R, sr, wet=0.27, decay_s=1.55)

    elif style == "encantos":
        # Enchanted colonial room — D Lydian / B minor 9 harp + celesta + warm strings
        chords = [
            [50, 57, 62, 66, 69, 73],  # Dmaj9
            [47, 54, 59, 62, 66, 71],  # Bm9
            [55, 59, 62, 66, 69, 74],  # Gmaj9
            [57, 61, 64, 69, 71, 76],  # Aadd9
        ]
        bar_dur = 2.7
        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.3:
                break
            ch = chords[b_idx % len(chords)]
            pad = warm_pad_chord(ch[:4], min(bar_dur + 0.6, total_dur - t_bar), sr, vel=0.14)
            add_note(L, R, pad, int(t_bar * sr), pan=0.0)
            # Sweeping stereo harp arpeggio
            step = bar_dur / 8.0
            for k, ci in enumerate([0, 1, 2, 3, 4, 5, 4, 2]):
                tn = t_bar + k * step + rng.uniform(-0.008, 0.008)
                if tn < total_dur - 0.2:
                    hp = karplus_strong_nylon(midi_to_hz(ch[ci]), 2.6, sr, vel=0.31, bright=0.66, rng=rng)
                    add_note(L, R, hp, int(tn * sr), pan=-0.42 + 0.84 * (k / 7.0))
            # Shimmering celesta sparkles
            for off_frac, ci in [(0.18, 3), (0.52, 5), (0.78, 4)]:
                tn = t_bar + bar_dur * off_frac
                if tn < total_dur - 0.2:
                    cb = celesta_water_bell(midi_to_hz(ch[ci] + 12), 2.5, sr, vel=0.22)
                    add_note(L, R, cb, int(tn * sr), pan=0.38 * math.cos(b_idx + off_frac * 5.0))
        stereo = apply_chamber_reverb(L, R, sr, wet=0.38, decay_s=2.15)

    elif style == "cienaga":
        # Tropical river voyage at sunset — E Dorian gaita flute + nylon guitar + gentle wood rhythm
        chords = [
            [52, 59, 62, 67, 71],  # Em7
            [57, 61, 64, 67, 71],  # A9
            [48, 55, 59, 64, 67],  # Cmaj7
            [50, 57, 62, 66, 69],  # Dadd9
        ]
        bar_dur = 2.7
        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.3:
                break
            ch = chords[b_idx % len(chords)]
            pad = warm_pad_chord(ch[:3], min(bar_dur + 0.5, total_dur - t_bar), sr, vel=0.11)
            add_note(L, R, pad, int(t_bar * sr), pan=-0.1)
            # Acoustic nylon guitar river pulse
            step = bar_dur / 8.0
            for k in range(8):
                tn = t_bar + k * step
                if tn >= total_dur - 0.15:
                    break
                if k in (0, 2, 3, 5, 6):
                    g = karplus_strong_nylon(midi_to_hz(ch[k % len(ch)]), 1.8, sr, vel=0.32 if k == 0 else 0.23, bright=0.38, rng=rng)
                    add_note(L, R, g, int(tn * sr), pan=-0.32)
                if k in (0, 4):
                    tb = soft_caribbean_perc(0.28, sr, kind="tambora", vel=0.24 if k == 0 else 0.16, rng=rng)
                    add_note(L, R, tb, int(tn * sr), pan=0.18)
                if k in (1, 3, 5, 7):
                    mk = soft_caribbean_perc(0.14, sr, kind="maraca", vel=0.10, rng=rng)
                    add_note(L, R, mk, int(tn * sr), pan=0.40)
                if k == 6 and b_idx % 2 == 1:
                    cl = soft_caribbean_perc(0.12, sr, kind="clave", vel=0.09, rng=rng)
                    add_note(L, R, cl, int(tn * sr), pan=0.35)

        # Expressive Colombian gaita flute voyage melody
        flute_mel = [
            (0.45, 76, 1.35), (1.85, 79, 0.95), (2.85, 78, 1.55), (4.55, 74, 1.80),
            (6.85, 76, 1.15), (8.05, 74, 0.85), (8.95, 71, 1.95),
            (11.45, 74, 1.25), (12.75, 76, 1.10), (13.95, 79, 1.75), (15.85, 81, 1.15),
            (17.10, 79, 1.35), (18.55, 76, 2.15),
        ]
        fl = gaita_flute_phrase(flute_mel, total_dur, sr, vel=0.42, rng=rng)
        add_note(L, R, fl, 0, pan=0.12)
        stereo = apply_chamber_reverb(L, R, sr, wet=0.32, decay_s=1.85)

    elif style == "caravana":
        # Twilight 3/4 Caribbean waltz in D Dorian / D Major — concert harp arpeggios,
        # warm rosewood marimba melody, subtle reedy accordion chords & crystalline ice chimes.
        # 8 bars x 2.4s = 19.2s exact cycle -> bar 8 repeats bar 0 for phase-locked 2.5s crossfade.
        progression = [
            # (bass_midi, chord_midis, chime_midis)
            (38, [50, 57, 62, 64, 65, 69], [81, 86]),  # Bar 0: Dm9 (Dorian dusk)
            (43, [55, 59, 62, 64, 69, 71], [83, 86]),  # Bar 1: G6/9 (Dorian major IV lift)
            (48, [55, 59, 62, 64, 67, 71], [83, 88]),  # Bar 2: Cmaj9 (floating caravan wonder)
            (45, [52, 57, 62, 64, 67, 69], [81, 86]),  # Bar 3: A7sus4 (twilight suspension)
            (38, [50, 57, 61, 64, 66, 69], [85, 90]),  # Bar 4: Dmaj9 (luminous D major bloom)
            (47, [54, 59, 61, 62, 66, 69], [83, 88]),  # Bar 5: Bm9 (magical-realism memory)
            (43, [55, 59, 62, 66, 69, 71], [86, 90]),  # Bar 6: Gmaj9 (saffron-cobalt horizon)
            (45, [52, 57, 61, 64, 67, 69], [85, 88]),  # Bar 7: A9 (warm turnaround into Dm9)
        ]
        bar_dur = 2.4
        beat = bar_dur / 3.0  # 0.80s (75 BPM graceful 3/4 waltz)
        eighth = beat * 0.5   # 0.40s

        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.12:
                break
            bass_m, ch, chimes = progression[b_idx % len(progression)]

            # 1. Resonant concert harp bass root on waltz beat 1 (anchors t=0.0 cleanly)
            hbass = karplus_strong_nylon(midi_to_hz(bass_m), 2.55, sr, vel=0.35, bright=0.30, rng=rng)
            add_note(L, R, hbass, int(t_bar * sr), pan=-0.14)

            # 2. Sweeping 3/4 concert harp arpeggios (6 eighth-notes per bar)
            arp_pattern = [0, 2, 3, 5, 4, 2] if (b_idx % 2 == 0) else [0, 1, 3, 4, 5, 3]
            for k, ci in enumerate(arp_pattern):
                jitter = 0.0 if (b_idx == 0 and k == 0) else rng.uniform(-0.007, 0.007)
                tn = t_bar + k * eighth + jitter
                if tn < total_dur - 0.12:
                    vel = 0.30 if k == 0 else (0.24 if k in (2, 4) else 0.19)
                    hp = karplus_strong_nylon(
                        midi_to_hz(ch[ci]), 2.45, sr, vel=vel, bright=0.63 + 0.04 * (k % 3), rng=rng
                    )
                    add_note(L, R, hp, int(tn * sr), pan=-0.46 + 0.82 * (k / 5.0))

            # 3. Subtle reedy acoustic accordion waltz chord (breathes on beats 2-3)
            acc_start = t_bar + beat * 0.72
            if acc_start < total_dur - 0.25:
                acc_dur = min(bar_dur * 0.78, total_dur - acc_start)
                acc = acoustic_accordion_chord(ch[1:5], acc_dur, sr, vel=0.14, rng=rng)
                add_note(L, R, acc, int(acc_start * sr), pan=-0.22)

            # 4. Crystalline glass chimes / ice-bell twilight overtones
            chime_slots = [(0.50, chimes[0], 0.16, 0.42), (0.833, chimes[1], 0.12, -0.38)]
            for frac, cm, cvel, cpan in chime_slots:
                tn_c = t_bar + bar_dur * frac
                if tn_c < total_dur - 0.20:
                    ic = crystalline_ice_chime(midi_to_hz(cm), 2.75, sr, vel=cvel)
                    pan_dir = cpan if (b_idx % 2 == 0) else -cpan
                    add_note(L, R, ic, int(tn_c * sr), pan=pan_dir)

        # 5. Warm rosewood marimba melody (syncopated 3/4 Caribbean waltz phrasing,
        #    with bar 8 echoing bar 0 so the 2.5s crossfade loops seamlessly)
        caravana_marimba = [
            # Bar 0 (Dm9): D5 - F5 - E5
            (0.40, 74, 0.85), (1.20, 77, 0.75), (1.60, 76, 0.95),
            # Bar 1 (G6/9): D5 - B4 - D5 (Dorian sixth highlight)
            (2.40, 74, 0.95), (3.60, 71, 0.80), (4.00, 74, 0.95),
            # Bar 2 (Cmaj9): E5 - G5 - E5
            (4.80, 76, 1.10), (6.00, 79, 0.85), (6.40, 76, 0.95),
            # Bar 3 (A7sus4): D5 - C5 - D5
            (7.20, 74, 1.05), (8.40, 72, 0.75), (8.80, 74, 1.05),
            # Bar 4 (Dmaj9): F#5 - A5 - F#5 (radiant D major bloom)
            (9.60, 78, 1.15), (10.80, 81, 0.85), (11.20, 78, 0.95),
            # Bar 5 (Bm9): E5 - D5 - C#5
            (12.00, 76, 0.95), (13.20, 74, 0.85), (13.60, 73, 0.95),
            # Bar 6 (Gmaj9): D5 - F#5 - D5
            (14.40, 74, 1.10), (15.60, 78, 0.85), (16.00, 74, 0.95),
            # Bar 7 (A9): E5 - C#5 - E5
            (16.80, 76, 1.05), (18.00, 73, 0.85), (18.40, 76, 0.95),
            # Bar 8 (Dm9 echo of Bar 0 for phase-aligned seamless loop crossfade)
            (19.60, 74, 0.85), (20.40, 77, 0.75), (20.80, 76, 0.95),
        ]
        for st, m, d in caravana_marimba:
            if st < total_dur - 0.15:
                mb = rosewood_marimba(midi_to_hz(m), d, sr, vel=0.35)
                add_note(L, R, mb, int(st * sr), pan=0.28)
                # Warm lower-third / lower-fourth marimba double-stop on radiant waltz peaks
                if m in (77, 78, 79, 81):
                    interval = 4 if m in (78, 79) else 3
                    mb2 = rosewood_marimba(midi_to_hz(m - interval), d * 0.88, sr, vel=0.18)
                    add_note(L, R, mb2, int((st + 0.011) * sr), pan=0.14)

        stereo = apply_chamber_reverb(L, R, sr, wet=0.34, decay_s=2.05)

    elif style == "vigilia":
        # Cap. 3 — Época III: La vigilia de los nombres
        # Nocturnal Caribbean marimba + celesta + gentle crickets & soft woodblocks
        progression = [
            (42, [54, 57, 61, 64, 68, 73], [81, 85]),
            (38, [50, 57, 61, 64, 66, 73], [81, 88]),
            (47, [54, 59, 61, 62, 66, 73], [83, 85]),
            (49, [56, 61, 64, 66, 71, 76], [83, 88]),
            (45, [52, 57, 61, 64, 68, 76], [85, 88]),
            (42, [54, 59, 61, 64, 69, 73], [81, 86]),
            (38, [50, 57, 61, 66, 68, 73], [80, 85]),
            (40, [52, 56, 59, 61, 66, 71], [83, 88]),
        ]
        bar_dur = 2.4
        step = bar_dur / 8.0

        cr_l, cr_r = tropical_crickets_bed(total_dur, sr, vel=0.044, rng=rng)
        L += cr_l
        R += cr_r

        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.12:
                break
            bass_m, ch, cels = progression[b_idx % len(progression)]

            pad = warm_pad_chord(ch[:4], min(bar_dur + 0.5, total_dur - t_bar), sr, vel=0.11)
            add_note(L, R, pad, int(t_bar * sr), pan=0.0)
            pf_root = felt_piano_note(midi_to_hz(bass_m + 12), 2.8, sr, vel=0.25)
            add_note(L, R, pf_root, int(t_bar * sr), pan=-0.16)
            pf_mid = felt_piano_note(midi_to_hz(ch[2]), 2.5, sr, vel=0.16)
            add_note(L, R, pf_mid, int((t_bar + 0.04) * sr), pan=0.14)

            ost_idx = [0, 2, 3, 5, 4, 2, 3, 1] if (b_idx % 2 == 0) else [0, 1, 3, 4, 5, 3, 2, 4]
            for k, ci in enumerate(ost_idx):
                jitter = 0.0 if (b_idx == 0 and k == 0) else rng.uniform(-0.006, 0.006)
                tn = t_bar + k * step + jitter
                if tn < total_dur - 0.12:
                    vel = 0.29 if k in (0, 4) else 0.20
                    mb = rosewood_marimba(midi_to_hz(ch[ci]), 1.15, sr, vel=vel)
                    add_note(L, R, mb, int(tn * sr), pan=-0.38 + 0.72 * (k / 7.0))

            wb_pattern = [
                (0.30, 820.0, 0.14, 0.42),
                (0.90, 1080.0, 0.11, -0.35),
                (1.50, 820.0, 0.15, 0.36),
                (2.10, 960.0, 0.10, -0.44),
            ]
            for off_s, hz, wvel, wpan in wb_pattern:
                tn_w = t_bar + off_s
                if tn_w < total_dur - 0.12:
                    wb = soft_woodblock(hz, 0.18, sr, vel=wvel, rng=rng)
                    add_note(L, R, wb, int(tn_w * sr), pan=wpan)

            cel_slots = [(0.60, cels[0], 0.21, 0.44), (1.50, cels[1], 0.17, -0.42), (2.10, cels[0] - 5, 0.13, 0.26)]
            for off_s, cm, cvel, cpan in cel_slots:
                tn_c = t_bar + off_s
                if tn_c < total_dur - 0.18:
                    cb = celesta_water_bell(midi_to_hz(cm), 2.6, sr, vel=cvel)
                    add_note(L, R, cb, int(tn_c * sr), pan=cpan if (b_idx % 2 == 0) else -cpan)

        vigilia_mel = [
            (0.30, 73, 1.05), (1.20, 76, 0.90), (1.80, 80, 1.10),
            (2.70, 78, 1.15), (3.60, 76, 0.85), (4.20, 73, 1.20),
            (5.10, 74, 1.05), (6.00, 73, 0.90), (6.60, 71, 1.25),
            (7.50, 73, 1.10), (8.40, 76, 0.95), (9.00, 71, 1.25),
            (9.90, 76, 1.15), (10.80, 80, 0.95), (11.40, 81, 1.25),
            (12.30, 80, 1.05), (13.20, 76, 0.95), (13.80, 73, 1.20),
            (14.70, 78, 1.15), (15.60, 80, 0.95), (16.20, 76, 1.20),
            (17.10, 74, 1.05), (18.00, 73, 0.95), (18.60, 71, 1.15),
            (19.50, 73, 1.05), (20.40, 76, 0.90), (21.00, 80, 1.10),
        ]
        for st, m, d in vigilia_mel:
            if st < total_dur - 0.15:
                mb = rosewood_marimba(midi_to_hz(m), d, sr, vel=0.35)
                add_note(L, R, mb, int(st * sr), pan=0.22)
                if m in (78, 80, 81):
                    ic = crystalline_ice_chime(midi_to_hz(m + 12), 2.3, sr, vel=0.14)
                    add_note(L, R, ic, int((st + 0.015) * sr), pan=-0.28)

        stereo = apply_chamber_reverb(L, R, sr, wet=0.38, decay_s=2.20)

    elif style == "talleres":
        # Cap. 4 — Época IV: El tiempo detenido y los talleres
        # Steady metallic clock-tick percussion + melancholic Caribbean nylon guitar & warm wooden flute counterpoint
        progression = [
            (45, [52, 57, 60, 64, 67, 71]),
            (41, [53, 57, 60, 64, 67, 69]),
            (38, [50, 57, 60, 62, 65, 69]),
            (40, [52, 56, 59, 62, 64, 68]),
            (45, [52, 57, 60, 64, 67, 71]),
            (43, [55, 59, 62, 64, 67, 71]),
            (41, [53, 57, 60, 64, 67, 71]),
            (40, [52, 56, 59, 62, 65, 68]),
        ]
        bar_dur = 2.4
        beat = bar_dur / 4.0
        eighth = beat * 0.5

        n_ticks = int(total_dur / beat) + 1
        for tk in range(n_ticks):
            t_tk = tk * beat
            if t_tk >= total_dur - 0.08:
                break
            is_tock = (tk % 2 == 1)
            tick_s = clock_escapement_tick(sr, is_tock=is_tock, vel=0.26 if (tk % 4 == 0) else 0.21, rng=rng)
            add_note(L, R, tick_s, int(t_tk * sr), pan=0.34 if not is_tock else 0.24)
            t_sub = t_tk + eighth
            if t_sub < total_dur - 0.08 and (tk % 2 == 0):
                micro = clock_escapement_tick(sr, is_tock=True, vel=0.075, rng=rng)
                add_note(L, R, micro, int(t_sub * sr), pan=0.40)

        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.12:
                break
            bass_m, ch = progression[b_idx % len(progression)]

            pad = warm_pad_chord(ch[:4], min(bar_dur + 0.5, total_dur - t_bar), sr, vel=0.095)
            add_note(L, R, pad, int(t_bar * sr), pan=0.0)

            gb1 = karplus_strong_nylon(midi_to_hz(bass_m), 2.3, sr, vel=0.42, bright=0.25, rng=rng)
            add_note(L, R, gb1, int(t_bar * sr), pan=-0.26)
            gb2 = karplus_strong_nylon(midi_to_hz(bass_m + 7), 1.4, sr, vel=0.28, bright=0.28, rng=rng)
            add_note(L, R, gb2, int((t_bar + beat * 2.5) * sr), pan=-0.20)

            arp_seq = [0, 2, 3, 5, 4, 2, 3, 1]
            for k, ci in enumerate(arp_seq):
                jitter = 0.0 if (b_idx == 0 and k == 0) else rng.uniform(-0.007, 0.007)
                tn = t_bar + k * eighth + jitter
                if tn < total_dur - 0.15:
                    vel = 0.34 if k in (0, 3, 6) else 0.23
                    g = karplus_strong_nylon(
                        midi_to_hz(ch[ci]), 2.1, sr, vel=vel, bright=0.40 + 0.06 * (k % 3), rng=rng
                    )
                    add_note(L, R, g, int(tn * sr), pan=-0.42 + 0.14 * (k % 3))

            if b_idx % 2 == 0 and t_bar + beat < total_dur - 0.25:
                pf = felt_piano_note(midi_to_hz(ch[5]), 2.4, sr, vel=0.17)
                add_note(L, R, pf, int((t_bar + beat) * sr), pan=-0.08)

        guitar_counter = [
            (1.20, 72, 0.90), (1.80, 71, 0.85),
            (3.60, 69, 1.00), (4.20, 67, 0.80),
            (6.00, 69, 1.00), (6.60, 72, 0.95),
            (8.40, 71, 1.15), (9.00, 68, 0.95),
            (10.80, 72, 0.90), (11.40, 74, 0.95),
            (13.20, 71, 1.05), (13.80, 69, 0.90),
            (15.60, 69, 1.00), (16.20, 71, 0.95),
            (18.00, 68, 1.15), (18.60, 71, 0.95),
            (20.40, 72, 0.90), (21.00, 71, 0.85),
        ]
        for st, m, d in guitar_counter:
            if st < total_dur - 0.15:
                gc = karplus_strong_nylon(midi_to_hz(m), d + 0.5, sr, vel=0.31, bright=0.52, rng=rng)
                add_note(L, R, gc, int(st * sr), pan=-0.34)

        flute_mel = [
            (0.30, 76, 1.15), (1.50, 72, 0.85),
            (2.40, 69, 1.10), (3.60, 72, 0.90), (4.50, 76, 0.55),
            (5.10, 77, 1.15), (6.30, 76, 0.65), (7.00, 74, 0.55),
            (7.65, 76, 0.95), (8.70, 71, 1.00),
            (9.90, 81, 1.15), (11.10, 79, 0.85),
            (12.00, 79, 1.05), (13.20, 76, 0.85), (14.10, 74, 0.55),
            (14.70, 76, 1.00), (15.90, 74, 0.80), (16.80, 72, 0.60),
            (17.40, 71, 0.90), (18.35, 74, 0.75),
            (19.50, 76, 1.15), (20.70, 72, 0.85),
        ]
        fl = gaita_flute_phrase(flute_mel, total_dur, sr, vel=0.39, rng=rng, breath_amt=0.14)
        add_note(L, R, fl, 0, pan=0.18)

        stereo = apply_chamber_reverb(L, R, sr, wet=0.31, decay_s=1.80)

    elif style == "tren":
        # Cap. 5 — Época V: El tren amarillo y el salitre
        # Syncopated tropical brass-band/cumbia pulse + steam-rhythm brushes & festive accordion waltz
        progression = [
            (36, 43, [60, 64, 67, 69, 72]),
            (43, 38, [59, 62, 67, 69, 74]),
            (45, 40, [60, 64, 67, 69, 72]),
            (41, 43, [60, 65, 69, 71, 74]),
            (36, 43, [60, 64, 67, 72, 76]),
            (40, 45, [59, 64, 68, 71, 74]),
            (38, 45, [60, 62, 65, 69, 72]),
            (43, 38, [59, 62, 65, 67, 71]),
        ]
        bar_dur = 2.4
        beat3 = bar_dur / 3.0
        sub12 = bar_dur / 12.0

        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.10:
                break
            root_m, fifth_m, ch = progression[b_idx % len(progression)]

            bass_hits = [
                (0.00, root_m, 0.56, 0.40),
                (0.60, fifth_m, 0.36, 0.30),
                (1.20, root_m, 0.48, 0.36),
                (1.80, fifth_m, 0.42, 0.32),
            ]
            for off_s, bm, bd, bvel in bass_hits:
                tn = t_bar + off_s
                if tn < total_dur - 0.12:
                    tb = tuba_bajo_note(midi_to_hz(bm), bd, sr, vel=bvel)
                    add_note(L, R, tb, int(tn * sr), pan=-0.06)

            for k in range(12):
                tn = t_bar + k * sub12
                if tn >= total_dur - 0.08:
                    break
                is_acc = (k in (0, 4, 8))
                chug = steam_brush_chug(0.18, sr, accent=is_acc, vel=0.17 if is_acc else 0.095, rng=rng)
                add_note(L, R, chug, int(tn * sr), pan=0.36 if (k % 2 == 0) else -0.32)

                if k in (0, 6):
                    tam = soft_caribbean_perc(0.24, sr, kind="tambora", vel=0.25 if k == 0 else 0.18, rng=rng)
                    add_note(L, R, tam, int(tn * sr), pan=-0.16)
                if k in (3, 9):
                    rim = soft_caribbean_perc(0.12, sr, kind="tambora_rim", vel=0.14, rng=rng)
                    add_note(L, R, rim, int(tn * sr), pan=0.24)
                if k in (2, 5, 8, 11):
                    mk = soft_caribbean_perc(0.12, sr, kind="maraca", vel=0.09, rng=rng)
                    add_note(L, R, mk, int(tn * sr), pan=0.44)

            for b_slot, dur_f, avel in [(beat3 * 0.95, 0.62, 0.16), (beat3 * 1.95, 0.68, 0.15)]:
                tn_a = t_bar + b_slot
                if tn_a < total_dur - 0.18:
                    acc = acoustic_accordion_chord(ch[:4], min(dur_f, total_dur - tn_a), sr, vel=avel, rng=rng)
                    add_note(L, R, acc, int(tn_a * sr), pan=-0.30)

            for k_off, ci in [(0.40, 1), (1.00, 3), (1.60, 2), (2.20, 4)]:
                tn_g = t_bar + k_off
                if tn_g < total_dur - 0.14:
                    g = karplus_strong_nylon(midi_to_hz(ch[ci]), 0.85, sr, vel=0.20, bright=0.64, rng=rng)
                    add_note(L, R, g, int(tn_g * sr), pan=-0.42)

            if b_idx % 4 == 0 and t_bar + 0.20 < total_dur - 0.25:
                bell = celesta_water_bell(midi_to_hz(84), 1.6, sr, vel=0.14)
                add_note(L, R, bell, int((t_bar + 0.20) * sr), pan=0.48)

        acc_mel = [
            (0.20, 76, 0.38), (0.60, 79, 0.52), (1.20, 81, 0.42), (1.60, 79, 0.56),
            (2.60, 77, 0.42), (3.00, 74, 0.56), (3.80, 79, 0.60),
            (5.00, 76, 0.45), (5.40, 72, 0.52), (6.00, 76, 0.42), (6.40, 79, 0.58),
            (7.40, 81, 0.52), (8.00, 79, 0.42), (8.60, 77, 0.55),
            (9.80, 76, 0.42), (10.20, 79, 0.50), (10.80, 84, 0.55), (11.40, 81, 0.50),
            (12.20, 79, 0.44), (12.60, 76, 0.50), (13.20, 80, 0.58), (13.80, 76, 0.48),
            (14.60, 77, 0.48), (15.20, 81, 0.52), (15.80, 77, 0.48), (16.40, 74, 0.48),
            (17.00, 79, 0.48), (17.60, 77, 0.44), (18.20, 74, 0.46), (18.80, 76, 0.45),
            (19.40, 76, 0.38), (19.80, 79, 0.52), (20.40, 81, 0.42), (20.80, 79, 0.56),
        ]
        for st, m, d in acc_mel:
            if st < total_dur - 0.12:
                al = accordion_lead_note(midi_to_hz(m), d, sr, vel=0.25)
                add_note(L, R, al, int(st * sr), pan=-0.20)
                al2 = accordion_lead_note(midi_to_hz(m - 4 if m in (76, 80, 84) else m - 3), d * 0.92, sr, vel=0.13)
                add_note(L, R, al2, int(st * sr), pan=-0.34)

        brass_calls = [
            (1.80, 72, 0.42), (2.20, 74, 0.45), (4.00, 79, 0.58),
            (6.60, 76, 0.40), (7.00, 79, 0.42), (8.80, 83, 0.62),
            (9.60, 79, 0.50), (10.80, 84, 0.65), (13.60, 80, 0.62),
            (16.00, 77, 0.44), (16.60, 81, 0.46), (18.40, 79, 0.64),
            (21.00, 72, 0.42), (21.40, 74, 0.45),
        ]
        for st, m, d in brass_calls:
            if st < total_dur - 0.14:
                br = tropical_brass_note(midi_to_hz(m), d, sr, vel=0.29)
                add_note(L, R, br, int(st * sr), pan=0.28)
                if m in (79, 80, 83, 84):
                    br2 = tropical_brass_note(midi_to_hz(m - 5), d * 0.94, sr, vel=0.17)
                    add_note(L, R, br2, int((st + 0.01) * sr), pan=0.14)

        stereo = apply_chamber_reverb(L, R, sr, wet=0.24, decay_s=1.35)

    elif style == "diluvio":
        # Cap. 6 — Época VI: El diluvio y los pergaminos (Grand Finale)
        # Sweeping rain-chime prelude blooming into a grand cyclical reprise of Macondo's river motif
        progression = [
            (40, [52, 59, 62, 66, 67, 71], 0.55),
            (48, [55, 59, 62, 64, 67, 71], 0.68),
            (43, [55, 59, 62, 66, 69, 74], 0.84),
            (38, [50, 57, 62, 66, 69, 74], 0.90),
            (43, [55, 59, 62, 66, 69, 74], 1.00),
            (40, [52, 59, 62, 66, 67, 71], 0.98),
            (48, [55, 59, 62, 64, 67, 71], 0.94),
            (38, [50, 57, 62, 66, 69, 73], 0.72),
        ]
        bar_dur = 2.5
        step = bar_dur / 8.0

        rn_l, rn_r = monsoon_rain_bed(total_dur, sr, vel=0.068, rng=rng)
        L += rn_l
        R += rn_r

        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.12:
                break
            mod_b = b_idx % len(progression)
            bass_m, ch, inten = progression[mod_b]

            pad = warm_pad_chord(ch[:4], min(bar_dur + 0.6, total_dur - t_bar), sr, vel=0.11 + 0.08 * inten)
            add_note(L, R, pad, int(t_bar * sr), pan=0.0)

            hb = karplus_strong_nylon(midi_to_hz(bass_m), 2.7, sr, vel=0.34 + 0.10 * inten, bright=0.28, rng=rng)
            add_note(L, R, hb, int(t_bar * sr), pan=-0.10)

            arp_seq = [0, 1, 2, 3, 4, 5, 4, 2]
            for k, ci in enumerate(arp_seq):
                jitter = 0.0 if (b_idx == 0 and k == 0) else rng.uniform(-0.007, 0.007)
                tn = t_bar + k * step + jitter
                if tn < total_dur - 0.15:
                    vel = (0.20 + 0.13 * inten) * (1.15 if k in (0, 4) else 0.92)
                    hp = karplus_strong_nylon(
                        midi_to_hz(ch[ci]), 2.5, sr, vel=vel, bright=0.45 + 0.22 * inten, rng=rng
                    )
                    add_note(L, R, hp, int(tn * sr), pan=-0.46 + 0.92 * (k / 7.0))

            chime_density = (
                [(0.12, 3, 0.21), (0.38, 5, 0.19), (0.64, 4, 0.18), (0.86, 2, 0.15)]
                if mod_b in (0, 1, 7)
                else [(0.25, 5, 0.15), (0.75, 4, 0.13)]
            )
            for frac, ci, cvel in chime_density:
                tn_c = t_bar + bar_dur * frac
                if tn_c < total_dur - 0.20:
                    ic = crystalline_ice_chime(midi_to_hz(ch[ci] + 12), 2.8, sr, vel=cvel)
                    add_note(L, R, ic, int(tn_c * sr), pan=0.46 * math.sin((b_idx + frac) * 3.1))

            if mod_b in (3, 4, 5, 6):
                acc = acoustic_accordion_chord(ch[1:5], min(bar_dur * 0.90, total_dur - t_bar), sr, vel=0.115 * inten, rng=rng)
                add_note(L, R, acc, int((t_bar + 0.18) * sr), pan=-0.22)
                pf = felt_piano_note(midi_to_hz(ch[0]), 2.8, sr, vel=0.22 * inten)
                add_note(L, R, pf, int(t_bar * sr), pan=0.16)
                if mod_b in (4, 5, 6):
                    for k_p in (0, 4):
                        tn_p = t_bar + k_p * step
                        if tn_p < total_dur - 0.15:
                            tam = soft_caribbean_perc(0.30, sr, kind="tambora", vel=0.17 if k_p == 0 else 0.11, rng=rng)
                            add_note(L, R, tam, int(tn_p * sr), pan=0.05)

        reprise_marimba = [
            (0.625, 71, 1.15), (1.875, 74, 1.20),
            (3.125, 76, 1.15), (4.375, 74, 1.25),
            (5.312, 74, 0.95), (5.937, 76, 0.85), (6.562, 78, 1.15), (7.500, 74, 1.10),
            (8.125, 71, 1.05), (8.750, 74, 0.95), (9.375, 78, 1.20),
            (10.000, 74, 0.95), (10.625, 76, 0.85), (11.250, 78, 1.15), (11.875, 74, 0.95),
            (12.500, 79, 1.15), (13.125, 78, 0.90), (13.750, 76, 1.00), (14.375, 74, 1.15),
            (15.000, 76, 1.00), (15.625, 78, 0.95), (16.250, 81, 1.35), (17.000, 78, 1.10),
            (17.812, 76, 1.15), (18.750, 74, 1.25), (19.375, 71, 1.30),
            (20.625, 71, 1.15), (21.875, 74, 1.20),
        ]
        for st, m, d in reprise_marimba:
            if st < total_dur - 0.15:
                is_climax = (10.0 <= st <= 17.5)
                mb = rosewood_marimba(midi_to_hz(m), d, sr, vel=0.38 if is_climax else 0.27)
                add_note(L, R, mb, int(st * sr), pan=0.26)
                if is_climax and m in (78, 79, 81):
                    mb2 = rosewood_marimba(midi_to_hz(m - 4 if m in (78, 79) else m - 3), d * 0.90, sr, vel=0.21)
                    add_note(L, R, mb2, int((st + 0.012) * sr), pan=0.12)

        reprise_flute = [
            (5.60, 76, 1.25), (6.95, 79, 1.05), (8.10, 78, 1.45),
            (10.20, 78, 1.15), (11.45, 79, 1.05), (12.60, 83, 1.55),
            (14.30, 81, 1.10), (15.50, 79, 1.15), (16.75, 78, 1.35),
            (18.20, 76, 1.55),
        ]
        fl = gaita_flute_phrase(reprise_flute, total_dur, sr, vel=0.41, rng=rng, breath_amt=0.15)
        add_note(L, R, fl, 0, pan=-0.10)

        stereo = apply_chamber_reverb(L, R, sr, wet=0.40, decay_s=2.35)

    else:  # patio — ethereal nocturnal solo harp, felt piano & water bell lullaby
        chords = [
            [48, 55, 60, 64, 67, 71],  # Cmaj9
            [45, 52, 57, 60, 64, 69],  # Am9
            [41, 48, 53, 57, 60, 64],  # Fmaj7
            [43, 50, 55, 59, 62, 67],  # Gadd9
        ]
        bar_dur = 2.7
        for b_idx in range(int(total_dur / bar_dur) + 1):
            t_bar = b_idx * bar_dur
            if t_bar >= total_dur - 0.4:
                break
            ch = chords[b_idx % len(chords)]
            # Warm nocturnal felt piano sustained chord
            for idx_p, ci in enumerate([0, 2, 3, 5]):
                tn = t_bar + idx_p * 0.045
                if tn < total_dur - 0.3:
                    pf = felt_piano_note(midi_to_hz(ch[ci]), 3.1, sr, vel=0.24)
                    add_note(L, R, pf, int(tn * sr), pan=-0.22 + 0.15 * idx_p)
            # Flowing solo harp lullaby ripples
            step = bar_dur / 6.0
            for k in range(6):
                tn = t_bar + k * step + rng.uniform(-0.01, 0.01)
                if tn < total_dur - 0.25:
                    hp = karplus_strong_nylon(midi_to_hz(ch[k % len(ch)] + 12), 2.9, sr, vel=0.25, bright=0.34, rng=rng)
                    add_note(L, R, hp, int(tn * sr), pan=-0.36 + 0.72 * (k / 5.0))
            # Crystalline nocturnal water bells
            tn_bell = t_bar + bar_dur * (0.62 if b_idx % 2 == 0 else 0.38)
            if tn_bell < total_dur - 0.3:
                wb = celesta_water_bell(midi_to_hz(ch[4] + 12), 3.1, sr, vel=0.18)
                add_note(L, R, wb, int(tn_bell * sr), pan=0.40 * (1 if b_idx % 2 == 0 else -1))

        stereo = apply_chamber_reverb(L, R, sr, wet=0.42, decay_s=2.45)

    return stereo


# ---------------------------------------------------------------------------
# Post-Processing: Stereo Room Width, Equal-Power Loop & FFmpeg EBU R128 MP3
# ---------------------------------------------------------------------------

def mono_to_warm_stereo(mono: np.ndarray, sr: int) -> np.ndarray:
    mono = mono.astype(np.float64)
    d1 = int(0.014 * sr)
    d2 = int(0.023 * sr)
    b, a = signal.butter(2, [280.0 / (sr * 0.5), 5500.0 / (sr * 0.5)], btype="band")
    room = signal.lfilter(b, a, mono)
    left = mono.copy()
    right = mono.copy()
    left[d1:] += 0.15 * room[:-d1]
    right[d2:] -= 0.15 * room[:-d2]
    return np.stack([left, right], axis=1).astype(np.float32)


def trim_leading_silence(audio: np.ndarray, sr: int, max_trim_sec: float = 0.7) -> np.ndarray:
    mag = np.max(np.abs(audio), axis=1) if audio.ndim == 2 else np.abs(audio)
    peak = float(np.max(mag) + 1e-9)
    above = np.where(mag > peak * 0.025)[0]
    if len(above) == 0:
        return audio
    start = max(0, min(int(above[0]), int(max_trim_sec * sr)) - int(0.02 * sr))
    return audio[start:]


def make_seamless_loop(stereo: np.ndarray, sr: int, fade_sec: float = CROSSFADE_SEC) -> np.ndarray:
    n_fade = int(fade_sec * sr)
    if len(stereo) <= n_fade * 2 + sr:
        return stereo
    t = np.linspace(0.0, 1.0, n_fade, endpoint=False, dtype=np.float32)[:, None]
    fade_in = np.sin(t * (math.pi * 0.5))
    fade_out = np.cos(t * (math.pi * 0.5))

    body = stereo[:-n_fade].copy()
    tail = stereo[-n_fade:]
    body[:n_fade] = body[:n_fade] * fade_in + tail * fade_out

    eps = min(128, len(body) // 8)
    edge = (body[0] + body[-1]) * 0.5
    ramp = np.linspace(0.0, 1.0, eps, dtype=np.float32)[:, None]
    body[:eps] = body[:eps] * ramp + edge * (1.0 - ramp)
    body[-eps:] = body[-eps:] * (1.0 - ramp) + edge * ramp
    return body


def write_wav_16bit(path: Path, stereo: np.ndarray, sr: int):
    peak = float(np.max(np.abs(stereo)) + 1e-9)
    norm = stereo * (0.92 / peak) if peak > 0.01 else stereo
    pcm = np.clip(norm * 32767.0, -32767.0, 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def encode_master_mp3(wav_path: Path, mp3_path: Path, ffmpeg_exe: str):
    cmd = [
        ffmpeg_exe,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(wav_path),
        "-af",
        "highpass=f=35,lowpass=f=14500,loudnorm=I=-16:TP=-1.5:LRA=11",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "64k",
        "-ar",
        "32000",
        "-ac",
        "2",
        str(mp3_path),
    ]
    subprocess.run(cmd, check=True)


def compute_stats(stereo: np.ndarray) -> tuple[float, float]:
    rms = float(np.sqrt(np.mean(stereo.astype(np.float64) ** 2)) + 1e-12)
    peak = float(np.max(np.abs(stereo)) + 1e-12)
    return 20.0 * math.log10(rms), 20.0 * math.log10(peak)


def try_generate_musicgen_batched(tracks: list[dict] | None = None) -> tuple[dict, int]:
    """Generate selected tracks in a single batched CUDA T4 forward pass (~60-90s)."""
    selected = tracks if tracks is not None else TRACKS
    if not selected:
        return {}, SR_DEFAULT

    import torch
    print(f"[MUSIC] torch={torch.__version__}, cuda_available={torch.cuda.is_available()}")
    nvsmi = shutil.which("nvidia-smi")
    if nvsmi:
        res = subprocess.run([nvsmi, "--query-gpu=name,memory.total", "--format=csv,noheader"], capture_output=True, text=True)
        print(f"[MUSIC] nvidia-smi: {res.stdout.strip() or res.stderr.strip()}")
    if not torch.cuda.is_available():
        print("[MUSIC] CUDA GPU not active in container -> switching cleanly to studio physical-modeling DSP synthesizer!")
        return {}, SR_DEFAULT

    from transformers import AutoProcessor, MusicgenForConditionalGeneration

    t0 = time.time()
    print("[MUSIC] Loading facebook/musicgen-small on CUDA GPU...")
    processor = AutoProcessor.from_pretrained("facebook/musicgen-small")
    model = MusicgenForConditionalGeneration.from_pretrained("facebook/musicgen-small").to("cuda")
    model.eval()
    sr = int(model.config.audio_encoder.sampling_rate)
    print(f"[MUSIC] Loaded MusicGen in {time.time() - t0:.1f}s (sr={sr}Hz)")

    seed = int(selected[0]["seed"])
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    prompts = [c["prompt"] for c in selected]
    inputs = processor(text=prompts, padding=True, return_tensors="pt").to("cuda")

    t1 = time.time()
    print(f"[MUSIC] Generating {len(selected)} track(s) in parallel batch on T4 GPU (max_new_tokens=1040 -> ~20.8s raw)...")
    with torch.no_grad():
        audio_values = model.generate(
            **inputs,
            max_new_tokens=1040,
            do_sample=True,
            guidance_scale=3.0,
            temperature=1.0,
        )
    print(f"[MUSIC] Batched GPU generation finished in {time.time() - t1:.1f}s!")

    out_map = {}
    for i, cfg in enumerate(selected):
        raw = audio_values[i, 0].detach().cpu().float().numpy()
        if np.isfinite(raw).all():
            rms_db, peak_db = compute_stats(raw)
            print(f"[MUSIC] {cfg['id']} MusicGen raw: {len(raw)/sr:.2f}s rms={rms_db:.1f}dB peak={peak_db:.1f}dB")
            if rms_db > -40.0 and peak_db > -25.0:
                out_map[cfg["id"]] = mono_to_warm_stereo(raw, sr)
    return out_map, sr


def parse_only_ids(cli_values: list[str] | None, env_value: str | None) -> list[str] | None:
    """Parse CSV / whitespace-separated track IDs from --only or MUSIC_ONLY."""
    raw_items: list[str] = []
    if cli_values:
        raw_items = list(cli_values)
    elif env_value and env_value.strip():
        raw_items = [env_value]
    else:
        return None

    ids: list[str] = []
    for item in raw_items:
        for tok in re.split(r"[\s,]+", item.strip()):
            if tok and tok not in ids:
                ids.append(tok)
    return ids or None


def resolve_selected_tracks(only_ids: list[str] | None) -> list[dict]:
    """Return TRACKS filtered by only_ids (preserving canonical TRACKS order)."""
    if not only_ids:
        return list(TRACKS)
    valid_ids = {cfg["id"] for cfg in TRACKS}
    unknown = [tid for tid in only_ids if tid not in valid_ids]
    if unknown:
        valid_list = ", ".join(cfg["id"] for cfg in TRACKS)
        raise SystemExit(f"[MUSIC] Unknown track ID(s): {', '.join(unknown)}. Valid IDs: {valid_list}")
    wanted = set(only_ids)
    return [cfg for cfg in TRACKS if cfg["id"] in wanted]


def merge_audio_manifest(manifest_path: Path, new_entries: list[dict], partial: bool) -> dict:
    """Merge newly mastered entries into existing audio_manifest.json when partial=True."""
    by_id: dict[str, dict] = {}
    extra_order: list[str] = []

    if partial and manifest_path.exists():
        try:
            existing = json.loads(manifest_path.read_text(encoding="utf-8"))
            if isinstance(existing, dict) and isinstance(existing.get("tracks"), list):
                for entry in existing["tracks"]:
                    if isinstance(entry, dict) and isinstance(entry.get("id"), str):
                        eid = entry["id"]
                        by_id[eid] = entry
                        extra_order.append(eid)
        except Exception as exc:
            print(f"[MUSIC] Warning: could not parse existing {manifest_path.name} ({exc!r}); rebuilding manifest")

    for entry in new_entries:
        by_id[entry["id"]] = entry

    canonical_ids = [cfg["id"] for cfg in TRACKS]
    ordered_tracks: list[dict] = []
    seen: set[str] = set()
    for tid in canonical_ids:
        if tid in by_id:
            ordered_tracks.append(by_id[tid])
            seen.add(tid)
    for tid in extra_order:
        if tid not in seen and tid in by_id:
            ordered_tracks.append(by_id[tid])
            seen.add(tid)

    total_bytes = sum(int(t.get("bytes", 0)) for t in ordered_tracks)
    return {"tracks": ordered_tracks, "total_bytes": total_bytes}


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate and master Colombian Caribbean soundtrack loops for Macondo · El oficio del agua."
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
        help="Output directory for mastered MP3s and audio_manifest.json (defaults to KAGGLE_OUT or /kaggle/working/out).",
    )
    parser.add_argument(
        "--only",
        nargs="+",
        default=None,
        help="Generate only specific track ID(s), CSV or space-separated (fallback: MUSIC_ONLY env var).",
    )
    parser.add_argument(
        "--force-dsp",
        action="store_true",
        help="Skip CUDA/MusicGen probing and synthesize directly via the physical-modeling DSP engine.",
    )
    return parser


def main(argv: list[str] | None = None):
    args = build_arg_parser().parse_args(argv)
    out_dir = Path(args.out_dir) if args.out_dir is not None else Path(os.environ.get("KAGGLE_OUT", str(OUT_DIR)))
    out_dir.mkdir(parents=True, exist_ok=True)

    only_ids = parse_only_ids(args.only, os.environ.get("MUSIC_ONLY"))
    selected_tracks = resolve_selected_tracks(only_ids)
    partial_run = only_ids is not None

    ffmpeg_exe = find_ffmpeg()
    print(f"[MUSIC] Using ffmpeg: {ffmpeg_exe}")
    print(
        f"[MUSIC] Output dir: {out_dir} | Tracks ({len(selected_tracks)}): "
        f"{', '.join(c['id'] for c in selected_tracks)}"
    )

    mg_tracks = {}
    sr = SR_DEFAULT
    if args.force_dsp:
        print("[MUSIC] --force-dsp active -> skipping CUDA/MusicGen and using studio physical-modeling DSP synthesizer!")
    else:
        try:
            mg_tracks, sr = try_generate_musicgen_batched(selected_tracks)
        except Exception as exc:
            print(f"[MUSIC] MusicGen step fell back cleanly ({exc!r})")

    new_entries = []

    for cfg in selected_tracks:
        tid = cfg["id"]
        t0 = time.time()
        if tid in mg_tracks:
            stereo = mg_tracks[tid]
            source = "facebook/musicgen-small"
        else:
            raw_dur = cfg["target_loop_sec"] + CROSSFADE_SEC
            stereo = synthesize_fallback_track(cfg["fallback_style"], raw_dur, sr, cfg["seed"])
            source = "dsp-physical-modeling"
            print(f"[MUSIC] {tid} composed via studio physical-modeling DSP ({len(stereo)/sr:.2f}s in {time.time()-t0:.1f}s)")

        stereo = trim_leading_silence(stereo, sr)
        looped = make_seamless_loop(stereo, sr, CROSSFADE_SEC)
        rms_db, peak_db = compute_stats(looped)

        wav_tmp = out_dir / f"{tid}_tmp.wav"
        mp3_out = out_dir / f"{tid}.mp3"
        write_wav_16bit(wav_tmp, looped, sr)
        encode_master_mp3(wav_tmp, mp3_out, ffmpeg_exe)
        wav_tmp.unlink(missing_ok=True)

        fsize = mp3_out.stat().st_size
        dur_sec = len(looped) / sr
        info = {
            "id": tid,
            "file": mp3_out.name,
            "source": source,
            "duration_sec": round(dur_sec, 2),
            "sample_rate": sr,
            "rms_dbfs": round(rms_db, 2),
            "peak_dbfs": round(peak_db, 2),
            "bytes": fsize,
        }
        new_entries.append(info)
        print(
            f"[MUSIC] MASTERED {mp3_out.name:20s} | {source:23s} | {dur_sec:5.2f}s "
            f"| rms={rms_db:5.1f}dB | {fsize/1024:5.1f} KB"
        )

    manifest_path = out_dir / "audio_manifest.json"
    merged = merge_audio_manifest(manifest_path, new_entries, partial=partial_run)
    manifest_path.write_text(
        json.dumps(merged, indent=2),
        encoding="utf-8",
    )
    print(
        f"[MUSIC] DONE — {len(new_entries)} track(s) mastered "
        f"(manifest holds {len(merged['tracks'])} track(s), total {merged['total_bytes'] / 1024:.1f} KB)"
    )


if __name__ == "__main__":
    main()
