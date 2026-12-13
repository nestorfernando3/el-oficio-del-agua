#!/usr/bin/env python3
"""
Kaggle Cloud Job 2 — Original Colombian Caribbean Soundtrack Generator
for "Macondo · El oficio del agua".

1. Probes CUDA GPU (`torch.cuda.is_available()` & `nvidia-smi`).
2. When CUDA GPU is active: runs `facebook/musicgen-small` (batched on GPU for
   fast ~60-90s synthesis) for all 4 magical-realism Colombian Caribbean loops.
3. Built-in Resilient Studio Fallback: when CUDA is unavailable (e.g., Kaggle
   `torch+cpu` container) or if HuggingFace download/generation fails or exceeds
   budget, composes all 4 pieces via a rich, multi-instrument physical-modeling
   Colombian Caribbean acoustic synthesizer (Karplus-Strong nylon guitar with
   wooden body formants + rosewood marimba + breathy portamento gaita flute +
   concert harp + felt piano + crystalline water bells + stereo chamber reverb).
4. Masters every track with 2.5s equal-power crossfade seamless looping +
   FFmpeg highpass/lowpass + EBU R128 loudnorm -> compact 64 kbps stereo MP3.
"""

import json
import math
import os
import shutil
import subprocess
import time
import wave
from pathlib import Path

import numpy as np
from scipy import signal

OUT_DIR = Path(os.environ.get("KAGGLE_OUT", "/kaggle/working/out"))
OUT_DIR.mkdir(parents=True, exist_ok=True)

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


def gaita_flute_phrase(notes: list, total_dur: float, sr: int, vel: float = 0.42, rng=None) -> np.ndarray:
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
        breath = signal.lfilter(b, a, breath) * 0.17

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


def try_generate_musicgen_batched() -> tuple[dict, int]:
    """Generate all 4 tracks in a single batched CUDA T4 forward pass (~60-90s)."""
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

    torch.manual_seed(4201)
    torch.cuda.manual_seed_all(4201)
    prompts = [c["prompt"] for c in TRACKS]
    inputs = processor(text=prompts, padding=True, return_tensors="pt").to("cuda")

    t1 = time.time()
    print("[MUSIC] Generating all 4 tracks in parallel batch on T4 GPU (max_new_tokens=1040 -> ~20.8s raw)...")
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
    for i, cfg in enumerate(TRACKS):
        raw = audio_values[i, 0].detach().cpu().float().numpy()
        if np.isfinite(raw).all():
            rms_db, peak_db = compute_stats(raw)
            print(f"[MUSIC] {cfg['id']} MusicGen raw: {len(raw)/sr:.2f}s rms={rms_db:.1f}dB peak={peak_db:.1f}dB")
            if rms_db > -40.0 and peak_db > -25.0:
                out_map[cfg["id"]] = mono_to_warm_stereo(raw, sr)
    return out_map, sr


def main():
    ffmpeg_exe = find_ffmpeg()
    print(f"[MUSIC] Using ffmpeg: {ffmpeg_exe}")

    mg_tracks = {}
    sr = SR_DEFAULT
    try:
        mg_tracks, sr = try_generate_musicgen_batched()
    except Exception as exc:
        print(f"[MUSIC] MusicGen step fell back cleanly ({exc!r})")

    manifest = []
    total_bytes = 0

    for cfg in TRACKS:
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

        wav_tmp = OUT_DIR / f"{tid}_tmp.wav"
        mp3_out = OUT_DIR / f"{tid}.mp3"
        write_wav_16bit(wav_tmp, looped, sr)
        encode_master_mp3(wav_tmp, mp3_out, ffmpeg_exe)
        wav_tmp.unlink(missing_ok=True)

        fsize = mp3_out.stat().st_size
        total_bytes += fsize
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
        manifest.append(info)
        print(
            f"[MUSIC] MASTERED {mp3_out.name:20s} | {source:23s} | {dur_sec:5.2f}s "
            f"| rms={rms_db:5.1f}dB | {fsize/1024:5.1f} KB"
        )

    (OUT_DIR / "audio_manifest.json").write_text(
        json.dumps({"tracks": manifest, "total_bytes": total_bytes}, indent=2),
        encoding="utf-8",
    )
    print(f"[MUSIC] DONE — {len(manifest)} tracks mastered, total {total_bytes / 1024:.1f} KB")


if __name__ == "__main__":
    main()
