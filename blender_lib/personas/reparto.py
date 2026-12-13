"""Blender 3.6/4.2. Piezas en metros, +Y hacia la cara, Z vertical.

Reparto articulado de 18 personajes (8 de la Época I + 2 de la Época II:
Melchor el caminante y Candelaria la vidriera + 2 de la Época III:
Amparo la boticaria y Mateo el escribano + 2 de la Época IV:
El Platero silencioso y Soledad la tejedora + 2 de la Época V:
El Maquinista y La Proyeccionista + 2 de la Época VI:
La Archivista y El Pregonero). Conserva intactos los 10
personajes originales cuando se ejecuta directamente o desde build_personas.py.
"""
from __future__ import annotations

import math
import os
import struct
import sys
import json
from math import asin as math_asin, cos, exp, pi, sin, sqrt
from pathlib import Path
from random import Random
from functools import lru_cache

try:
    import bpy
    from mathutils import Vector
except ImportError:  # Permite validación geométrica en Python puro sin Blender.
    bpy = None
    Vector = None

_HERE = str(Path(__file__).resolve().parent)
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

from rostros import curve, g, light as tint_light, mix, rgb, sculpt  # noqa: E402

PARTS = (
    'thighL',
    'shinL',
    'armL',
    'forearmL',
    'thighR',
    'shinR',
    'armR',
    'forearmR',
    'torso',
    'head',
)

# (who, skin, shirt, pants, hair, accent)
CAST = [
    ('viajero', 'ae6241', 'ffedc3', '264250', '251716', 'b1321f'),
    ('elena', '743820', 'fff3db', '237778', '221516', 'ef9a23'),
    ('ines', 'bd7151', 'ffce62', 'a43332', '472629', 'fff3dd'),
    ('saul', '935137', '80ac9f', '303743', '453a34', '774027'),
    ('tomasa', '864228', 'f3b8a0', '22476b', '281a23', 'b62436'),
    ('jacinta', 'ab6c4a', 'bc6742', '693753', 'a29b8b', 'f6d297'),
    ('remero', '693021', 'fff4da', '81401e', '211b20', '204e55'),
    ('alfarera', 'd79562', '37867e', '873349', '452a21', 'f2cb59'),
    # Época II — La caravana del hielo y el imán
    ('melchor', '9b6040', '203052', '192238', 'd8dce4', 'd99b38'),
    ('candelaria', '85482c', 'f7e7c4', '8d3f2b', '2d1b18', '1a7a78'),
    # Época III — La vigilia de los nombres
    ('amparo', '9e5c3e', 'f3e7ce', '1b4a50', '2e2629', '1f6b64'),
    ('mateo', 'ab6847', 'f2ead8', '273444', '32221d', '2a4452'),
    # Época IV — El tiempo detenido y los talleres
    ('coronel', '985b3f', 'e3d9c3', '2d2926', 'b8bec8', '5a3520'),
    ('soledad', 'b4704d', 'c95f38', 'a84728', '281917', 'f2e3c6'),
    # Época V — El tren amarillo y el salitre
    ('maquinista', '88492e', '1b2d4a', '172236', '231918', 'bf2826'),
    ('proyeccionista', 'c27c57', 'f7edd8', '5a2130', '4b231b', 'a92431'),
    # Época VI — El diluvio y los pergaminos
    ('archivista', 'a16143', '1a4459', '1d4652', '2b282d', 'dfa43e'),
    ('pregonero', '7e4128', '9a7632', '202d38', '3a373a', '4a341e'),
]
cast = CAST
CAST_IDS = tuple(row[0] for row in CAST)
CAST_INDEX = {row[0]: idx for idx, row in enumerate(CAST)}
FEMALE_INDICES = {1, 2, 4, 5, 7, 9, 10, 13, 15, 16}

CAST_META = {
    'viajero': {'chapter': 'cap-01-oficio-del-agua', 'role': 'El viajero'},
    'elena': {'chapter': 'cap-01-oficio-del-agua', 'role': 'Elena'},
    'ines': {'chapter': 'cap-01-oficio-del-agua', 'role': 'Inés'},
    'saul': {'chapter': 'cap-01-oficio-del-agua', 'role': 'Saúl'},
    'tomasa': {'chapter': 'cap-01-oficio-del-agua', 'role': 'Tomasa'},
    'jacinta': {'chapter': 'cap-01-oficio-del-agua', 'role': 'Jacinta'},
    'remero': {'chapter': 'cap-01-oficio-del-agua', 'role': 'El remero'},
    'alfarera': {'chapter': 'cap-01-oficio-del-agua', 'role': 'La alfarera'},
    'melchor': {'chapter': 'cap-02-caravana-del-hielo', 'role': 'Melchor el caminante'},
    'candelaria': {'chapter': 'cap-02-caravana-del-hielo', 'role': 'Candelaria la vidriera'},
    'amparo': {'chapter': 'cap-03-vigilia-de-los-nombres', 'role': 'Amparo, boticaria de la vigilia'},
    'mateo': {'chapter': 'cap-03-vigilia-de-los-nombres', 'role': 'Mateo, escribano de letreros'},
    'coronel': {'chapter': 'cap-04-tiempo-detenido', 'role': 'El Platero silencioso'},
    'soledad': {'chapter': 'cap-04-tiempo-detenido', 'role': 'Soledad, tejedora del patio'},
    'maquinista': {'chapter': 'cap-05-tren-amarillo', 'role': 'El Maquinista del tren amarillo'},
    'proyeccionista': {'chapter': 'cap-05-tren-amarillo', 'role': 'La Proyeccionista del cinematógrafo'},
    'archivista': {'chapter': 'cap-06-diluvio-y-pergaminos', 'role': 'La Archivista de los pergaminos'},
    'pregonero': {'chapter': 'cap-06-diluvio-y-pergaminos', 'role': 'El Pregonero, vigía del viento'},
}

CREAM = 'ffedcb'
METAL = 'e9a43f'
BRASS_HI = 'f4c96b'
SILVER_METAL = 'cfd7df'
INK = '261619'
HIDE = '6d331b'
DARK_HIDE = '4b2414'
LIGHT_HIDE = 'c37031'
METALLIC_HEXES = {METAL, BRASS_HI, SILVER_METAL, 'e6b44c', 'eab043', 'e7a93c', 'dfa43e', 'd8a346'}


def _line_basis(a, b):
    """Return unit basis (u, w) orthogonal to segment a->b, matching mathutils in Blender."""
    if Vector is not None:
        va, vb = Vector(a), Vector(b)
        v = (vb - va).normalized()
        u = v.orthogonal().normalized()
        w = v.cross(u)
        return (
            (va.x, va.y, va.z),
            (vb.x, vb.y, vb.z),
            (u.x, u.y, u.z),
            (w.x, w.y, w.z),
        )
    dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
    ln = sqrt(dx * dx + dy * dy + dz * dz) or 1.0
    vx, vy, vz = dx / ln, dy / ln, dz / ln
    # Orthogonal vector deterministic fallback
    if abs(vx) < abs(vy) and abs(vx) < abs(vz):
        ux, uy, uz = 0.0, -vz, vy
    elif abs(vy) < abs(vz):
        ux, uy, uz = -vz, 0.0, vx
    else:
        ux, uy, uz = -vy, vx, 0.0
    ul = sqrt(ux * ux + uy * uy + uz * uz) or 1.0
    ux, uy, uz = ux / ul, uy / ul, uz / ul
    wx = vy * uz - vz * uy
    wy = vz * ux - vx * uz
    wz = vx * uy - vy * ux
    return tuple(a), tuple(b), (ux, uy, uz), (wx, wy, wz)


def _add_grid(V, F, rings, color, caps=True):
    n = len(rings[0])
    a = len(V)
    V.extend(p for ring in rings for p in ring)
    for i in range(len(rings) - 1):
        for j in range(n):
            p = a + i * n + j
            q = a + i * n + (j + 1) % n
            F.append(((p, q, q + n, p + n), color))
    if caps:
        F.append((tuple(reversed(range(a, a + n))), color))
        b = len(V) - n
        F.append((tuple(range(b, b + n)), color))


def _add_form(V, F, c, profile, x=0.0, y=0.0, n=20, fold=0.0):
    rings = []
    for z, w, d, *offset in profile:
        ring = []
        oy = offset[0] if offset else 0.0
        for j in range(n):
            a = 2 * pi * j / n
            k = 1 + fold * cos(10 * a + 0.7 * z)
            ring.append((x + w * cos(a) * k, y + d * sin(a) * k + oy, z))
        rings.append(ring)
    _add_grid(V, F, rings, c)


def _add_oval(V, F, c, x, y, z, w, d, h, n=10):
    _add_form(
        V,
        F,
        c,
        [(z + h * sin(t), w * cos(t), d * cos(t)) for t in [-1.48, -1.05, -0.56, 0, 0.56, 1.05, 1.48]],
        x,
        y,
        n,
    )


def _add_line(V, F, c, a, b, r, r2=None, n=8):
    pa, pb, u, w = _line_basis(a, b)
    r_end = r2 if r2 is not None else r
    rings = []
    for p, k in ((pa, r), (pb, r_end)):
        ring = []
        for idx in range(n):
            ang = 2 * pi * idx / n
            ca, sa = cos(ang), sin(ang)
            ring.append((
                p[0] + (ca * u[0] + sa * w[0]) * k,
                p[1] + (ca * u[1] + sa * w[1]) * k,
                p[2] + (ca * u[2] + sa * w[2]) * k,
            ))
        rings.append(ring)
    _add_grid(V, F, rings, c)


def _add_weave(V, F, c, x, y, z, w, d, r, segs=24):
    for i in range(segs):
        a = 2 * pi * i / segs
        b = 2 * pi * (i + 1) / segs
        _add_line(
            V,
            F,
            c,
            (x + w * cos(a), y + d * sin(a), z),
            (x + w * cos(b), y + d * sin(b), z),
            r,
            n=4 if segs != 24 else 5,
        )


def _add_back_cape(V, F, color, profile, a0=1.12 * pi, a1=1.88 * pi, n=22, thickness=0.012, fold=0.032):
    """Solid thickened curved cloak panel behind the torso (clean outward normals)."""
    outer_rings = []
    inner_rings = []
    for z, rx, ry, oy in profile:
        o_ring = []
        i_ring = []
        for j in range(n + 1):
            t = j / n
            a = a0 + (a1 - a0) * t
            wave = 1.0 + fold * cos(7.0 * pi * t + 1.8 * z) * sin(pi * t)
            xo = rx * cos(a) * wave
            yo = ry * sin(a) * wave + oy
            xi = max(0.02, rx - thickness) * cos(a) * wave
            yi = max(0.02, ry - thickness) * sin(a) * wave + oy
            o_ring.append((xo, yo, z))
            i_ring.append((xi, yi, z))
        outer_rings.append(o_ring)
        inner_rings.append(i_ring)

    # Combine outer + reversed inner into a closed cross-section ring per level.
    closed_rings = [o_ring + list(reversed(i_ring)) for o_ring, i_ring in zip(outer_rings, inner_rings)]
    _add_grid(V, F, closed_rings, color, caps=True)


def _add_felt_hat(V, F, felt_hex, shadow_hex, band_hex, buckle_hex):
    """Wide dark indigo felt traveler's hat for Melchor (max Z ~ 1.86 m < 2.04 m)."""
    # Sweeping brim + tapered creased crown (all vertices strictly < 1.87 m in Z)
    profile = [
        # (z_base, rx, ry, brim_wave, crown_crease)
        (1.696, 0.118, 0.132, 0.000, 0.000),
        (1.691, 0.215, 0.228, -0.007, 0.000),
        (1.696, 0.302, 0.320, -0.014, 0.000),
        (1.706, 0.308, 0.326, -0.014, 0.000),
        (1.711, 0.296, 0.314, -0.013, 0.000),
        (1.706, 0.205, 0.218, -0.006, 0.000),
        (1.708, 0.134, 0.148, 0.000, 0.000),
        (1.760, 0.128, 0.142, 0.000, 0.000),
        (1.815, 0.118, 0.132, 0.000, 0.000),
        (1.852, 0.102, 0.116, 0.000, -0.008),
        (1.860, 0.068, 0.080, 0.000, -0.014),
        (1.854, 0.022, 0.030, 0.000, -0.016),
    ]
    n = 44
    rings = []
    for z, rx, ry, wave, crease in profile:
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            x = rx * ca
            y = ry * sa
            # Classic coastal slouch: slight dip at front (+Y) and back (-Y), lift at sides
            dz = wave * (sa * sa - 0.55 * ca * ca)
            # Subtle front-to-back fedora pinch/crease at crown summit
            dz += crease * exp(-((x / 0.036) ** 2))
            ring.append((x, y, z + dz))
        rings.append(ring)
    _add_grid(V, F, rings, felt_hex, caps=True)

    # Dark indigo brim welt around the outer rim for crisp silhouette contrast
    welt_rings = []
    for z_off, dr in ((-0.004, 0.002), (0.004, 0.002)):
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            dz = -0.014 * (sa * sa - 0.55 * ca * ca)
            ring.append(((0.307 + dr) * ca, (0.325 + dr) * sa, 1.701 + z_off + dz))
        welt_rings.append(ring)
    _add_grid(V, F, welt_rings, shadow_hex, caps=False)

    # Warm bronze-leather hatband hugging the base of the crown
    _add_form(
        V,
        F,
        band_hex,
        [
            (1.711, 0.137, 0.151),
            (1.727, 0.136, 0.150),
            (1.744, 0.134, 0.148),
        ],
        n=36,
    )
    # Sculpted brass buckle on the left flank of the hatband
    bx, by, bz = -0.133, 0.044, 1.728
    _add_oval(V, F, buckle_hex, bx, by, bz, 0.007, 0.015, 0.017, n=10)
    _add_oval(V, F, band_hex, bx - 0.003, by, bz, 0.004, 0.008, 0.009, n=8)
    _add_line(V, F, buckle_hex, (bx - 0.005, by - 0.002, bz - 0.012), (bx - 0.005, by - 0.002, bz + 0.012), 0.0022, n=6)


def _add_forehead_spectacles(V, F, brass_hex, hi_brass_hex, lens_hex, glint_hex):
    """Perched round brass optician spectacles resting cleanly on Candelaria's forehead."""
    pitch = -0.24  # tilted back along upper forehead / headscarf edge
    yaw_mag = 0.22
    radius = 0.0205
    tube_r = 0.0031
    ring_segs = 22
    tube_segs = 8

    for k in (-1, 1):
        cx, cy, cz = k * 0.036, 0.125, 1.668
        cp, sp = cos(pitch), sin(pitch)
        cyw, syw = cos(yaw_mag), sin(yaw_mag)
        # Orthonormal right-handed lens frame: u x n = v, n x v = u, v x u = n
        u_ax = (cyw, -k * syw, 0.0)
        n_ax = (k * syw * cp, cyw * cp, -sp)
        v_ax = (k * syw * sp, cyw * sp, cp)

        def _pt(su, sv, sn):
            return (
                cx + su * u_ax[0] + sv * v_ax[0] + sn * n_ax[0],
                cy + su * u_ax[1] + sv * v_ax[1] + sn * n_ax[1],
                cz + su * u_ax[2] + sv * v_ax[2] + sn * n_ax[2],
            )

        # Brass circular rim (torus): i=ring angle, j=tube angle -> outward normal
        torus_rings = []
        for i in range(ring_segs + 1):
            a = 2 * pi * i / ring_segs
            ca, sa = cos(a), sin(a)
            t_ring = []
            for j in range(tube_segs):
                b = 2 * pi * j / tube_segs
                cb, sb = cos(b), sin(b)
                rr = radius + tube_r * cb
                sn = tube_r * sb
                t_ring.append(_pt(rr * ca, rr * sa, sn))
            torus_rings.append(t_ring)
        _add_grid(V, F, torus_rings, brass_hex, caps=False)

        # Thin aqua-crystal optical lens disc nestled inside the brass rim
        lens_segs = 16
        lens_r = radius - 0.0018
        lens_rings = [
            [_pt(lens_r * 0.22 * cos(2 * pi * j / lens_segs), lens_r * 0.22 * sin(2 * pi * j / lens_segs), -0.0008) for j in range(lens_segs)],
            [_pt(lens_r * cos(2 * pi * j / lens_segs), lens_r * sin(2 * pi * j / lens_segs), -0.0006) for j in range(lens_segs)],
            [_pt(lens_r * cos(2 * pi * j / lens_segs), lens_r * sin(2 * pi * j / lens_segs), 0.0008) for j in range(lens_segs)],
            [_pt(lens_r * 0.22 * cos(2 * pi * j / lens_segs), lens_r * 0.22 * sin(2 * pi * j / lens_segs), 0.0014) for j in range(lens_segs)],
        ]
        _add_grid(V, F, lens_rings, lens_hex, caps=True)

        # Crisp diagonal crystal glint on the upper-outer lens face
        glint_c = _pt(k * 0.006, 0.007, 0.0018)
        _add_oval(V, F, glint_hex, glint_c[0], glint_c[1], glint_c[2], 0.0045, 0.0015, 0.0028, n=8)

        # Outer hinge stud and curved brass temple arm hugging the headscarf edge
        hinge = _pt(k * (radius + 0.0025), 0.002, 0.0)
        _add_oval(V, F, hi_brass_hex, hinge[0], hinge[1], hinge[2], 0.004, 0.004, 0.004, n=8)
        temple_pts = [
            hinge,
            (k * 0.088, 0.095, 1.672),
            (k * 0.118, 0.042, 1.676),
            (k * 0.118, -0.020, 1.675),
        ]
        for p0, p1 in zip(temple_pts, temple_pts[1:]):
            _add_line(V, F, brass_hex, p0, p1, 0.0022, n=6)

    # Arched brass nose bridge connecting the two inner rims
    bridge_pts = [
        (-0.0155, 0.129, 1.669),
        (-0.0075, 0.133, 1.673),
        (0.0000, 0.134, 1.675),
        (0.0075, 0.133, 1.673),
        (0.0155, 0.129, 1.669),
    ]
    for p0, p1 in zip(bridge_pts, bridge_pts[1:]):
        _add_line(V, F, hi_brass_hex, p0, p1, 0.0024, n=6)


def sculpt_extended(who, hair_hex):
    """High-craft sculpted facial surfaces for Cap. 2 characters (`melchor`, `candelaria`).

    Follows the exact millimetre coordinate system and material contract of
    `rostros.py` (+Y anterior, eye level at Z = 1.61 m, materials 'Piel',
    'Ojo' [4], 'Pestaña' [5], 'Tocado', all with vertex pigments).
    """
    if who == 'melchor':
        # Older coastal traveler-chronicler: weathered olive-bronze skin, amber-hazel eyes
        W, J, E, H, T, N, M, S, L = 1.03, 1.06, 39.0, 8.2, 0.8, 1.08, 35.0, 5.0, 0.82
        tone_hex, iris_hex = 'aa6f4e', '7a5934'
        female = False
        seed = 35
        flow, fringe, curl = 0.54, 65.0, 16.0
    elif who == 'candelaria':
        # Lively coastal optician & ice-keeper: warm bronze skin, bright amber eyes
        W, J, E, H, T, N, M, S, L = 0.965, 0.94, 38.0, 10.2, 2.4, 0.96, 34.0, 8.0, 1.08
        tone_hex, iris_hex = '9a5a3d', '8a5228'
        female = True
        seed = 36
        flow, fringe, curl = -0.35, 68.0, 21.0
    else:
        raise ValueError(f'Unsupported extended sculpt character: {who!r}')

    skin = rgb(tone_hex)
    iris = rgb(iris_hex)
    hair = rgb(hair_hex)
    brow = mix(hair, rgb('8f97a6'), 0.26) if who == 'melchor' else hair
    liner = rgb('2a151b')
    shadow = rgb('60232a')
    rng = Random(seed)

    V = []
    F = []

    def surface(n, m, fn, kind='Piel', reverse=False):
        base = len(V)
        for j in range(m + 1):
            for k in range(n + 1):
                x, y, z, c = fn(k / n, j / m)
                V.append(((x / 1000.0, y / 1000.0, 1.61 + z / 1000.0), c))
                if j and k:
                    a = base + j * (n + 1) + k
                    ids = (a, a - n - 1, a - n - 2, a - 1)
                    F.append((ids[::-1] if reverse else ids, kind))

    def oval(x, y, z, w, d, h, col, kind='Piel', n=14, m=8, tilt=0.0):
        def vertex(u, v):
            a = u * 2 * pi
            b = (v - 0.5) * pi
            dx = w * cos(a) * cos(b)
            return x + dx, y + d * sin(a) * cos(b), z + h * sin(b) + dx * tilt, col

        surface(n, m, vertex, kind, True)

    profile = [
        (-126, 2, 73, 70),
        (-123, 24, 95, 42),
        (-115, 39, 107, 7),
        (-101, 55, 110, -26),
        (-81, 71, 110, -60),
        (-56, 84, 109, -87),
        (-30, 93, 109, -109),
        (-11, 97, 108, -121),
        (10, 97, 106, -128),
        (30, 96, 110, -132),
        (60, 97, 108, -130),
        (90, 94, 98, -118),
        (117, 81, 78, -100),
        (140, 58, 51, -81),
        (152, 33, 26, -49),
        (157, 2, -8, -12),
    ]

    @lru_cache(maxsize=4096)
    def section(z):
        j = next((j for j in range(len(profile) - 1) if profile[j + 1][0] >= z), len(profile) - 2)
        t = max(0.0, min(1.0, (z - profile[j][0]) / (profile[j + 1][0] - profile[j][0])))
        _, w, d, b = curve(profile, j + t)
        return w * W * (1 + (J - 1) * g(z + 85, 34)), d, b

    def front(x, z):
        w, d, b = section(z)
        r = abs(x)
        a = min(1.0, r / w)
        f = sqrt(max(0.0, 1.0 - a * a))
        depth = (b + d) / 2 + (d - b) / 2 * f * (1 + 0.28 * a * a)
        relief = -10 * g(r - E, 24) * g(z - 2, 15) + 5 * g(r - E, 31) * g(z - 23, 10)
        relief += 9 * g(r - 53, 29) * g(z + 21, 21) + 6 * g(r, 39) * g(z + 65, 26)
        relief += 3.5 * g(r, 24) * g(z + 101, 15) - 2.8 * g(r, 21) * g(z + 86, 7)
        relief += 1.2 * g(r - 5, 3) * g(z + 55, 8)
        relief += (17 if female else 21) * g(r, 12 * N) * g(z + 13, 32)
        relief += 22 * g(r, 14 * N) * g(z + 30, 11) + 5 * g(r, 6) * g(z + 40, 5)
        relief += 12 * g(r - 14 * N, 7 * N) * g(z + 36, 8) - 2 * g(r - 22 * N, 3) * g(z + 37, 8)
        relief -= (2.2 if who == 'melchor' else 1.0) * g(r - (23 * N - 0.43 * (z + 40)), 4) * g(z + 54, 18)
        return depth + relief * f

    def paint(x, z):
        r = abs(x)
        c = tint_light(
            skin,
            1
            - 0.18 * g(r - E, 29) * g(z - 4, 16)
            - 0.19 * g(r, 19) * g(z + 43, 5)
            - 0.16 * g(r, 23) * g(z + 85, 7)
            - 0.23 * g(r - M, 5) * g(z + 69 - S, 5)
            - 0.14 * g(r - 86, 25)
            - 0.15 * g(z - 80, 20),
        )
        c = mix(c, (204, 68, 65), (0.24 if female else 0.12) * g(r - 58, 26) * g(z + 27, 16))
        c = mix(c, (176, 56, 46), 0.14 * g(r, 17) * g(z + 34, 10))
        c = mix(c, shadow, 0.17 * g(r - E, 25) * g(z - 11, 7))
        if who == 'melchor':
            # Soft silver-grey beard root shading on lower jaw under the sculpted beard
            c = mix(c, (158, 164, 174), 0.34 * g(z + 96, 36) * (1 - g(r, 34) * g(z + 66, 16)))
        return c

    def skull(u, v):
        z = -126 + 283 * v
        w, d, b = section(z)
        a = (u - 0.5) * pi
        x = w * sin(a)
        return x, front(x, z), z, paint(x, z)

    surface(96, 100, skull)

    def back(u, v):
        z = -126 + 283 * v
        w, d, b = section(z)
        a = pi * (u - 0.5)
        return -w * sin(a), (b + d) / 2 - (d - b) / 2 * cos(a), z, tint_light(skin, 0.86)

    surface(32, 100, back)

    for k in (-1, 1):
        def strip(n, m, fn, kind='Piel'):
            surface(n, m, fn, kind, k < 0)

        ex = k * W * 97
        oval(ex, 1, -20, 18, 14, 34, tint_light(skin, 0.96))
        oval(ex + k * 6, 11, -17, 10, 5, 22, mix(skin, shadow, 0.44))
        oval(ex + k * 2, 15, -21, 6, 4, 13, tint_light(skin, 1.04))

        def nostril(u, v):
            x = (11 + 4.25 * cos(pi * u)) * N
            z = -40 + (v - 0.5) * 3.35 * sin(pi * u) + 0.16 * (x / N - 11)
            return k * x, front(x, z) + 0.8, z, mix(mix(shadow, skin, 0.25), liner, sin(pi * u) * 0.4)

        surface(12, 4, nostril, reverse=k > 0)

        A = 20.3 if female else 19.2

        def eyelid(t):
            f = max(0.0, 1.0 - t * t) ** 0.75
            return T * t - 0.64 * H * f, T * t + 0.92 * H * f * (1 - 0.14 * t)

        def globe(t, z):
            x = E + A * t
            return front(x, z) + 1.3 + max(0.0, 1.0 - t * t) * (6.4 - 0.026 * z * z)

        def sclera(u, v):
            t = 2 * u - 1
            lo, hi = eyelid(t)
            z = lo + (hi - lo) * v
            c = mix(rgb('fce9d8'), rgb('a3635b'), 0.62 * abs(t) ** 4)
            return k * (E + A * t), globe(t, z), z, tint_light(c, 1 - 0.28 * v ** 4)

        strip(32, 10, sclera, 'Ojo')
        R = H * 1.058

        def disc(radius, offset, fn, dx=-1.05, dz=1.05):
            def patch(u, v):
                s = 2 * u - 1
                t = (radius * s + dx) / A
                lo, hi = eyelid(t)
                dy = radius * sqrt(max(0.0, 1.0 - s * s))
                z = max(lo, dz - dy) * (1 - v) + min(hi, dz + dy) * v
                r = sqrt(s * s + ((z - dz) / radius) ** 2)
                return k * (E + A * t), globe(t, z) + offset, z, fn(r, s, z)

            strip(32 if radius > 6 else 14, 20 if radius > 6 else 8, patch, 'Ojo')

        def iris_color(r, s, z):
            c = tint_light(iris, 1.05 - 0.7 * z / R + 0.09 * cos(38 * s))
            return mix(c, liner, max((r - 0.79) * 5, (0.6 - r) * 6))

        disc(R, 0.42, iris_color)
        disc(0.51 * R, 0.78, lambda *args: rgb('150f17'))
        disc(1.95, 1.08, lambda *args: rgb('ffffff'), -1.05 + 3.2 * k, 3.6)
        disc(0.8, 1.08, lambda *args: rgb('ffdfa6'), -1.05 - 3.5 * k, -3.3)

        def lash(u, v):
            t = u * 2 - 1
            lo, hi = eyelid(t)
            z = hi + (v - 0.22) * (1.1 + (2.65 if female else 1.65) * u) * sin(pi * u) ** 0.32
            return k * (E + A * t), globe(t, hi) + 1.32, z, liner

        strip(36, 3, lash, 'Pestaña')

        def lid(u, v):
            t = 2 * u - 1
            lo, hi = eyelid(t)
            z = lo - v * 4 * sin(pi * u)
            c = mix(mix(skin, shadow, 0.53), paint(E + A * t, z), sqrt(v))
            return k * (E + A * t), globe(t, lo) * (1 - v) + (front(E + A * t, z) + 0.24) * v + 0.65 * sin(v * pi), z, c

        surface(32, 5, lid, reverse=k > 0)

        def fold(u, v):
            t = u * 1.9 - 0.93
            x = E + A * t
            z = eyelid(t)[1] + (3.5 + v * 1.65) * sin(pi * u) ** 0.6
            return k * x, front(x, z) + 0.48, z, mix(paint(x, z), shadow, 0.59 * sin(pi * u))

        strip(26, 2, fold)

        def eyebrow(u, v):
            x = 17.5 + 51 * u
            z = 25 + (7 if female else 5.2) * sin(pi * (u ** 1.34)) + 1.2 * k * (1 - u) - (6 if female else 4.8) * u ** 3
            z += (v - 0.5) * (7 if female else 9.6) * sin(pi * u) ** 0.25 * (1.24 - 0.89 * u)
            return k * x, front(x, z) + 1.1 + 0.7 * sin(pi * v), z, mix(brow, skin, 0.28 * v + 0.22 * g(u, 0.15))

        strip(28, 5, eyebrow)

        if female:
            for j in range(6):
                t = 0.43 + 0.093 * j
                hi = eyelid(t)[1]
                x = E + A * t

                def flick(u, v, _t=t, _hi=hi, _x=x, _j=j):
                    return k * (_x + u * (2 + _j * 0.77)), globe(_t, _hi) + 1.4 + 2 * u, _hi + u * u * 4 + (v - 0.5) * (1 - u) * 2, liner

                strip(5, 1, flick, 'Pestaña')

        if who == 'melchor':
            # Weathered laugh & wisdom creases at the outer corners of the eyes
            for j in range(3):
                def crease(u, v, _j=j):
                    x = E + 19 + 14 * u
                    z = -2 - _j * 3.1 - u * (1.8 + _j * 5.2) + (v - 0.5) * 1.25
                    return k * x, front(x, z) + 0.45, z, tint_light(paint(x, z), 1 - 0.26 * sin(pi * u))

                strip(10, 1, crease)

    # Lips & mouth seam
    lip = mix(skin, rgb('a1283d'), 0.56 if female else 0.22)

    def mouth(t):
        return -69 + (S + 1) * t * t + 0.72 * g(abs(t) - 0.28, 0.17) - 0.43 * g(t, 0.14) + 0.95 * t

    def lips(u, v):
        t = 2 * u - 1
        x = M * t
        q = 1 - t * t
        dz = (v - 0.5) * 2
        upper = dz > 0
        h = (7 + 2 * g(abs(t) - 0.28, 0.19) if upper else 10) * L
        z = mouth(t) + dz * h * q ** 0.7 * (1 if female else 0.8)
        y = front(x, z) + 0.47 + q * (1 - abs(dz)) ** 0.7 * (4 + (5 if upper else 7) * sin(abs(dz) * pi))
        c = tint_light(lip, 0.91 if upper else 1.10 + 0.10 * g(dz + 0.5, 0.25))
        return x, y, z, mix(c, paint(x, z), abs(dz) ** 6)

    surface(46, 14, lips)

    def seam(u, v):
        t = 2 * u - 1
        x = t * M
        z = mouth(t) + (v - 0.5) * 1.86 * (1 - t * t) ** 0.4
        return x, front(x, z) + 1.1 + 5.6 * (1 - t * t), z, mix(shadow, liner, 0.38)

    surface(46, 2, seam)

    if who == 'candelaria':
        # Subtle coastal sun freckles across cheeks and nose bridge
        for _ in range(34):
            fx = rng.choice([-1, 1]) * rng.uniform(22, 64)
            fz = rng.uniform(-30, -14)
            fr = rng.uniform(0.4, 1.15)
            oval(fx, front(fx, fz) + 0.45, fz, fr, 0.3, fr, tint_light(paint(fx, fz), 0.78), 'Piel', 6, 3)

    if who == 'melchor':
        # Generous silver moustache + full sculpted silver chronicler's beard
        for k in (-1, 1):
            def moustache(u, v):
                x = 1.0 + 41.0 * u
                z = -51.0 - 13.5 * (u ** 1.75) + 13.0 * (v - 0.5) * sin(pi * u) ** 0.42
                y = front(x, z) + 2.8 + 3.4 * sin(v * pi)
                shade = 0.84 + 0.22 * v + 0.08 * cos(u * 44)
                return k * x, y, z, tint_light(hair, shade)

            surface(34, 6, moustache, 'Tocado', reverse=k < 0)

        # Under-lip silver tuft bridging mouth and full beard
        def soul_patch(u, v):
            t = 2 * u - 1
            x = 18.0 * t
            z = -96.0 + 17.0 * v - 3.0 * t * t
            y = front(x, z) + 2.2 + 4.0 * sin(pi * u) * sin(pi * v)
            shade = 0.88 + 0.14 * v + 0.06 * cos(u * 20)
            return x, y, z, tint_light(hair, shade)

        surface(18, 6, soul_patch, 'Tocado', reverse=False)

        # Full wraparound silver beard (v=0 bottom tip tucked under chin -> v=1 upper cheek edge)
        def beard(u, v):
            a = (u - 0.5) * pi
            ca, sa = cos(a), sin(a)
            # Top boundary from under lower lip (-86 mm) rising to sideburns (-28 mm)
            z_top = -86.0 + 58.0 * (sa * sa)
            # Bottom silhouette tapering to a dignified chronicler point at chin (-150 mm)
            z_bot = -150.0 + 76.0 * (sa * sa)
            z = z_bot + (z_top - z_bot) * v
            # Reference skull width/front at clamped z
            z_ref = max(-124.0, min(0.0, z))
            w_s, d_s, b_s = section(z_ref)
            # Narrow gracefully toward the chin point below z=-120
            chin_taper = 1.0 - 0.24 * max(0.0, (0.35 - v) / 0.35) * (ca * ca)
            x = (w_s + 5.5 * sin(pi * v)) * sa * chin_taper
            # Outward sculpted beard volume with vertical lock striations
            lock_ridge = 2.4 * cos(24.0 * a + 1.2 * v) * sin(pi * v)
            fullness = (12.5 * ca + 5.5) * sin(pi * (v ** 0.75)) + lock_ridge
            # Gently curve the very bottom edge (v < 0.18) back under the jaw
            under_tuck = -14.0 * max(0.0, 1.0 - v / 0.18) ** 1.6
            # Blend cleanly into cheek/jaw skin at the upper margin (v > 0.90)
            y_face = front(min(abs(x), w_s * 0.98), z_ref)
            y = y_face + fullness + under_tuck - 1.5 * max(0.0, (v - 0.90) / 0.10)
            # Silvery strand shading (deeper slate under chin, luminous silver on ridges)
            strand = 0.80 + 0.20 * sin(pi * (v ** 0.65)) + 0.08 * cos(24.0 * a)
            c = tint_light(hair, strand)
            if v < 0.22:
                c = mix(c, rgb('9aa3b2'), 0.35 * (1.0 - v / 0.22))
            return x, y, z, c

        surface(48, 16, beard, 'Tocado', reverse=False)

    # Skull hair locks (compressed under Melchor's felt hat or Candelaria's turquoise headscarf)
    def locks(u, v):
        a = (u - 0.5) * 2 * pi
        root = -43 + fringe * max(0.0, cos(a)) ** 0.5 + 44 * max(0.0, cos(a)) ** 0.13
        root += 6 * sin(4 * a + seed) + 3 * cos(9 * a) + 8 * sin(2 * a) * flow
        wave = curl * a + 0.62 * sin(5 * a) + 0.83 * sin(10 * v + seed)
        tilt = math_asin(max(-0.99, min(0.99, (root - 26) / 158))) * (1 - v) + v * pi * 0.5
        th = a + flow * (sin(2.3 * v) + 0.08 * sin(8 * v))
        height = (3.3 * cos(wave) + 1.2 * sin(2 * wave) + 3 * sin(3 * a + 7 * v)) * sin(pi * (v ** 0.55))
        thick = (1 - exp(-v * 36)) * (1 - v ** 6)
        r = (1 + 0.17 * thick + 0.01 * height) * cos(tilt)
        x = W * 99 * r * sin(th)
        y = -8 + 125 * r * cos(th)
        z = 26 + (158 + height + 6 * thick) * sin(tilt)
        if v < 0.045:
            f = 1 - 0.093 * max(0.0, 1 - v / 0.045)
            x *= f
            y *= f
        if who == 'melchor':
            # Tuck upper silver hair cleanly inside the dark indigo felt hat crown
            gather = max(0.0, min(1.0, (z - 52.0) / 26.0))
            x *= 1.0 - 0.18 * gather
            y *= 1.0 - 0.18 * gather
            if z > 136.0:
                z = 136.0 + (z - 136.0) * 0.35
        else:
            # Tuck Candelaria's dark brown hair cleanly beneath her turquoise headscarf
            gather = max(0.0, min(1.0, (z - 46.0) / 22.0))
            x *= 1.0 - 0.17 * gather
            y *= 1.0 - 0.21 * gather
        dye = 1 + 0.14 * cos(wave) + 0.06 * sin(wave * 3) + 0.07 * cos(7 * a)
        if who == 'melchor':
            c = tint_light(hair, 0.90 + 0.12 * cos(wave))
        else:
            c = mix(tint_light(hair, dye), (228, 172, 120), 0.11 * g(v - 0.36, 0.12) * (0.7 + 0.3 * cos(wave)))
        return x, y, z, c

    surface(182, 32, locks, 'Tocado')

    if who == 'candelaria':
        # Draped turquoise coastal headscarf (`1a7a78`) with brass-gold selvedge (`e9a43f`)
        fabric = rgb('1a7a78')
        gold = rgb('e9a43f')
        teal_hi = rgb('2c9a96')

        def wrap(u, v):
            a = u * 2 * pi
            # Slightly higher at front forehead (sin(a) > 0 -> +Y) to frame perched spectacles
            front_lift = 10.0 * max(0.0, sin(a)) * (1.0 - v)
            swing = sin(a - 0.5)
            r = 1.0 + 0.085 * sin(v * pi) + 0.020 * sin(3 * a + v * 5)
            z = 64.0 + front_lift + v * 106.0 + 11.0 * swing * cos(v * pi)
            relief = sin(v * 6 * pi + 1.2 * cos(a))
            r += 0.022 * relief + 0.018 * sin(5 * a)
            stripe = (v * 54 + 1.2 * cos(a) * 9 / pi) % 18
            c = tint_light(fabric, 0.95 + 0.09 * relief + 0.03 * sin(34 * a))
            if relief > 0.55:
                c = mix(c, teal_hi, 0.18 * (relief - 0.55))
            if 0.032 < v < 0.092:
                c = mix(c, gold, 0.88)
            if stripe < 1.0:
                c = mix(c, gold, 0.16)
            return 124.0 * r * cos(a), -13.0 + 135.0 * r * sin(a), z, c

        surface(96, 54, wrap, 'Tocado', True)
        oval(0, -14, 150, 126, 138, 56, fabric, 'Tocado', 36, 14)
        # Expressive side knot/rosette on upper-right (+X) with gleaming brass brooch pin
        for j in range(7):
            a = j * 2 * pi / 7
            oval(
                80 + 24 * cos(a),
                98 + 11 * sin(a),
                150 + 25 * sin(a),
                29,
                29,
                28,
                tint_light(fabric, 0.92 + 0.14 * sin(a)),
                'Tocado',
                16,
                10,
            )
        oval(80, 124, 149, 22, 16, 22, tint_light(teal_hi, 1.04), 'Tocado', 16, 10)
        oval(80, 138, 150, 10, 6, 10, gold, 'Tocado', 14, 8)

    return V, F


def _add_open_spectacles(
    V,
    F,
    frame_hex,
    hi_hex,
    glint_hex,
    eye_x=0.039,
    eye_y=0.119,
    eye_z=1.608,
    radius=0.020,
    oval_y=1.0,
):
    """Open-rim spectacles framing the eyes cleanly without occluding sculpted irises or blink morph."""
    ring_segs = 18
    tube_segs = 6
    tube_r = 0.0024
    yaw_mag = 0.16

    for k in (-1, 1):
        cx, cy, cz = k * eye_x, eye_y, eye_z
        cyw, syw = cos(yaw_mag), sin(yaw_mag)
        u_ax = (cyw, -k * syw, 0.0)
        n_ax = (k * syw, cyw, 0.0)
        v_ax = (0.0, 0.0, 1.0)

        def _pt(su, sv, sn):
            return (
                cx + su * u_ax[0] + sv * v_ax[0] + sn * n_ax[0],
                cy + su * u_ax[1] + sv * v_ax[1] + sn * n_ax[1],
                cz + su * u_ax[2] + sv * v_ax[2] + sn * n_ax[2],
            )

        torus_rings = []
        for i in range(ring_segs + 1):
            a = 2 * pi * i / ring_segs
            ca, sa = cos(a), sin(a)
            t_ring = []
            for j in range(tube_segs):
                b = 2 * pi * j / tube_segs
                cb, sb = cos(b), sin(b)
                rr_x = radius + tube_r * cb
                rr_z = radius * oval_y + tube_r * cb
                sn = tube_r * sb
                t_ring.append(_pt(rr_x * ca, rr_z * sa, sn))
            torus_rings.append(t_ring)
        _add_grid(V, F, torus_rings, frame_hex, caps=False)

        g0 = _pt(k * radius * 0.62, radius * oval_y * 0.68, tube_r * 0.9)
        g1 = _pt(k * radius * 0.84, radius * oval_y * 0.42, tube_r * 0.9)
        _add_line(V, F, glint_hex, g0, g1, 0.0014, n=5)

        hinge = _pt(k * (radius + 0.0025), 0.001, 0.0)
        _add_oval(V, F, hi_hex, hinge[0], hinge[1], hinge[2], 0.0034, 0.0034, 0.0034, n=6)
        temple_pts = [
            hinge,
            (k * 0.088, 0.088, eye_z + 0.003),
            (k * 0.106, 0.025, eye_z + 0.004),
            (k * 0.105, -0.026, eye_z - 0.012),
        ]
        for p0, p1 in zip(temple_pts, temple_pts[1:]):
            _add_line(V, F, frame_hex, p0, p1, 0.0019, n=5)

    bridge_pts = [
        (-(eye_x - radius + 0.002), eye_y + 0.004, eye_z + 0.003),
        (-0.009, eye_y + 0.010, eye_z + 0.007),
        (0.000, eye_y + 0.012, eye_z + 0.008),
        (0.009, eye_y + 0.010, eye_z + 0.007),
        (eye_x - radius + 0.002, eye_y + 0.004, eye_z + 0.003),
    ]
    for p0, p1 in zip(bridge_pts, bridge_pts[1:]):
        _add_line(V, F, hi_hex, p0, p1, 0.0020, n=5)


def _add_braided_bun_and_pin(V, F, hair_hex, silver_hex, pin_hex, bead_hex):
    """Amparo's sculpted braided silver-streaked nape/occipital bun with apothecary hairpin."""
    _add_oval(V, F, hair_hex, 0.0, -0.126, 1.636, 0.068, 0.052, 0.066, n=14)
    for j in range(10):
        a = 2 * pi * j / 10
        col = silver_hex if j in (1, 4, 7) else hair_hex
        _add_oval(
            V,
            F,
            col,
            0.050 * cos(a),
            -0.132 - 0.010 * cos(2 * a),
            1.638 + 0.048 * sin(a),
            0.026,
            0.026,
            0.026,
            n=8,
        )
    _add_line(V, F, pin_hex, (-0.088, -0.118, 1.610), (0.098, -0.110, 1.690), 0.0032, n=6)
    _add_oval(V, F, bead_hex, 0.104, -0.108, 1.694, 0.011, 0.011, 0.011, n=8)
    _add_line(V, F, pin_hex, (0.082, -0.120, 1.608), (-0.092, -0.112, 1.682), 0.0028, n=6)
    _add_oval(V, F, pin_hex, -0.098, -0.110, 1.685, 0.008, 0.008, 0.008, n=8)


def _add_low_artisan_cap(V, F, cap_hex, shadow_hex, brim_hex, rivet_hex):
    """Mateo's low flat artisan newsboy/escribano cap (max Z ~ 1.79 m, width ~ 0.24 m)."""
    n = 28
    profile = [
        (1.688, 0.108, 0.120, -0.004),
        (1.706, 0.122, 0.136, -0.002),
        (1.734, 0.128, 0.144, 0.006),
        (1.762, 0.120, 0.136, 0.010),
        (1.780, 0.092, 0.106, 0.008),
        (1.788, 0.036, 0.042, 0.004),
    ]
    rings = []
    for z, rx, ry, oy in profile:
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            dz = 0.006 * sa
            ring.append((rx * ca, ry * sa + oy, z + dz))
        rings.append(ring)
    _add_grid(V, F, rings, cap_hex, caps=True)

    _add_oval(V, F, shadow_hex, 0.0, 0.004, 1.790, 0.013, 0.013, 0.005, n=8)
    _add_form(V, F, shadow_hex, [(1.686, 0.111, 0.123, -0.003), (1.704, 0.117, 0.130, -0.002)], n=24)

    v_n = 14
    visor_rings = []
    for z_v, rad_x, rad_y, oy in (
        (1.690, 0.098, 0.118, 0.012),
        (1.681, 0.104, 0.172, 0.016),
        (1.686, 0.102, 0.170, 0.016),
        (1.696, 0.096, 0.118, 0.012),
    ):
        ring = []
        for j in range(v_n + 1):
            a = 0.08 * pi + 0.84 * pi * (j / v_n)
            ring.append((rad_x * cos(a), rad_y * sin(a) + oy, z_v - 0.005 * sin(a)))
        visor_rings.append(ring)
    v_closed = [visor_rings[0] + list(reversed(visor_rings[3])), visor_rings[1] + list(reversed(visor_rings[2]))]
    _add_grid(V, F, v_closed, brim_hex, caps=True)

    for k in (-1, 1):
        _add_oval(V, F, rivet_hex, k * 0.114, 0.030, 1.700, 0.005, 0.005, 0.005, n=6)


def _add_mantilla_and_comb(V, F, comb_hex, hi_gold_hex, lace_hex, lace_shadow_hex):
    """Soledad's gilded tortoiseshell peineta haircomb & draped cream lace mantilla (max Z ~ 1.85 m)."""
    c_n = 16
    comb_outer = []
    comb_inner = []
    for z, rx, ry, arch in (
        (1.718, 0.072, 0.060, 0.000),
        (1.768, 0.084, 0.068, 0.024),
        (1.812, 0.078, 0.062, 0.034),
        (1.820, 0.064, 0.052, 0.028),
    ):
        o_r = []
        i_r = []
        for j in range(c_n + 1):
            t = j / c_n
            a = 1.16 * pi + 0.68 * pi * t
            dome = arch * sin(pi * t)
            xo = rx * cos(a)
            yo = -0.048 + ry * sin(a)
            xi = (rx - 0.007) * cos(a)
            yi = -0.048 + (ry - 0.007) * sin(a)
            o_r.append((xo, yo, z + dome))
            i_r.append((xi, yi, z + dome))
        comb_outer.append(o_r)
        comb_inner.append(i_r)
    _add_grid(V, F, [o + list(reversed(i)) for o, i in zip(comb_outer, comb_inner)], comb_hex, caps=True)

    for j in range(7):
        t = (j + 0.5) / 7
        a = 1.20 * pi + 0.60 * pi * t
        z_stud = 1.818 + 0.028 * sin(pi * t)
        _add_oval(V, F, hi_gold_hex, 0.070 * cos(a), -0.050 + 0.058 * sin(a), z_stud, 0.006, 0.006, 0.006, n=6)

    m_n = 18
    mantilla_profile = [
        (1.462, 0.146, 0.140, -0.024),
        (1.560, 0.142, 0.142, -0.022),
        (1.665, 0.136, 0.138, -0.018),
        (1.755, 0.120, 0.126, -0.016),
        (1.816, 0.088, 0.098, -0.024),
        (1.842, 0.046, 0.060, -0.032),
    ]
    m_out = []
    m_in = []
    for z, rx, ry, oy in mantilla_profile:
        o_r = []
        i_r = []
        for j in range(m_n + 1):
            t = j / m_n
            a = 0.96 * pi + 1.08 * pi * t
            scallop = 1.0 + 0.028 * cos(10.0 * pi * t) * sin(pi * t)
            xo = rx * cos(a) * scallop
            yo = ry * sin(a) * scallop + oy
            xi = (rx - 0.006) * cos(a) * scallop
            yi = (ry - 0.006) * sin(a) * scallop + oy
            o_r.append((xo, yo, z))
            i_r.append((xi, yi, z))
        m_out.append(o_r)
        m_in.append(i_r)
    _add_grid(V, F, [o + list(reversed(i)) for o, i in zip(m_out, m_in)], lace_hex, caps=True)

    b_out = []
    b_in = []
    for z, rx, ry in ((1.456, 0.149, 0.143), (1.474, 0.148, 0.142)):
        o_r = []
        i_r = []
        for j in range(m_n + 1):
            t = j / m_n
            a = 0.96 * pi + 1.08 * pi * t
            o_r.append((rx * cos(a), ry * sin(a) - 0.024, z))
            i_r.append(((rx - 0.007) * cos(a), (ry - 0.007) * sin(a) - 0.024, z))
        b_out.append(o_r)
        b_in.append(i_r)
    _add_grid(V, F, [o + list(reversed(i)) for o, i in zip(b_out, b_in)], lace_shadow_hex, caps=True)


def _add_railway_cap(V, F, navy_hex, band_hex, visor_hex, gold_hex):
    """El Maquinista's crisp navy-and-gold peaked railway cap (max Z ~ 1.83 m, width ~ 0.27 m)."""
    n = 30
    profile = [
        (1.690, 0.108, 0.120, 0.000),
        (1.734, 0.111, 0.124, 0.000),
        (1.768, 0.124, 0.138, 0.004),
        (1.808, 0.132, 0.146, 0.008),
        (1.822, 0.124, 0.136, 0.008),
        (1.826, 0.072, 0.080, 0.005),
        (1.822, 0.018, 0.022, 0.002),
    ]
    rings = []
    for z, rx, ry, oy in profile:
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            dz = 0.012 * max(0.0, sa) * max(0.0, (z - 1.73) / 0.09)
            ring.append((rx * ca, ry * sa + oy, z + dz))
        rings.append(ring)
    _add_grid(V, F, rings, navy_hex, caps=True)

    _add_form(V, F, band_hex, [(1.694, 0.113, 0.126), (1.734, 0.114, 0.127)], n=26)
    _add_form(V, F, gold_hex, [(1.732, 0.117, 0.130), (1.741, 0.118, 0.131)], n=26)
    top_gold = []
    for z, rx, ry in ((1.804, 0.135, 0.149), (1.814, 0.134, 0.148)):
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            dz = 0.012 * max(0.0, sa) * max(0.0, (z - 1.73) / 0.09)
            ring.append((rx * ca, ry * sa + 0.008, z + dz))
        top_gold.append(ring)
    _add_grid(V, F, top_gold, gold_hex, caps=False)

    v_n = 16
    vis_top = []
    vis_bot = []
    for frac, rad_x, rad_y, z_v in (
        (0.0, 0.106, 0.124, 1.696),
        (1.0, 0.114, 0.184, 1.676),
    ):
        top_r = []
        bot_r = []
        for j in range(v_n + 1):
            a = 0.05 * pi + 0.90 * pi * (j / v_n)
            sa = sin(a)
            top_r.append((rad_x * cos(a), rad_y * sa + 0.008, z_v + 0.004))
            bot_r.append((rad_x * cos(a), rad_y * sa + 0.008, z_v - 0.003))
        vis_top.append(top_r)
        vis_bot.append(bot_r)
    _add_grid(V, F, [vis_top[0] + list(reversed(vis_bot[0])), vis_top[1] + list(reversed(vis_bot[1]))], visor_hex, caps=True)

    cord_pts = [
        (-0.112, 0.025, 1.706),
        (-0.088, 0.095, 1.703),
        (-0.042, 0.126, 1.701),
        (0.000, 0.134, 1.701),
        (0.042, 0.126, 1.701),
        (0.088, 0.095, 1.703),
        (0.112, 0.025, 1.706),
    ]
    for p0, p1 in zip(cord_pts, cord_pts[1:]):
        _add_line(V, F, gold_hex, p0, p1, 0.0038, n=5)
    for k in (-1, 1):
        _add_oval(V, F, gold_hex, k * 0.114, 0.022, 1.708, 0.007, 0.007, 0.007, n=6)
    _add_oval(V, F, gold_hex, 0.0, 0.133, 1.758, 0.016, 0.007, 0.017, n=10)
    for k in (-1, 1):
        _add_line(V, F, gold_hex, (k * 0.012, 0.133, 1.758), (k * 0.036, 0.128, 1.764), 0.0045, 0.0020, n=5)
        _add_line(V, F, gold_hex, (k * 0.012, 0.133, 1.753), (k * 0.031, 0.129, 1.756), 0.0036, 0.0018, n=5)


def _add_fairground_beret(V, F, crimson_hex, shadow_hex, gold_hex, ribbon_hex):
    """La Proyeccionista's jaunty tilted crimson-gold vintage beret with ribbon bow (max Z ~ 1.82 m)."""
    n = 28
    tilt = 0.22
    ct, st = cos(tilt), sin(tilt)
    cx, cy, cz = 0.018, -0.010, 1.748

    def _beret_pt(lx, ly, lz):
        rx = lx * ct - lz * st
        rz = lx * st + lz * ct
        return (cx + rx, cy + ly, cz + rz)

    profile = [
        (-0.044, 0.106, 0.122),
        (-0.028, 0.120, 0.134),
        (-0.004, 0.144, 0.154),
        (0.024, 0.138, 0.148),
        (0.048, 0.108, 0.118),
        (0.060, 0.056, 0.064),
        (0.063, 0.012, 0.014),
    ]
    rings = []
    for lz, rx, ry in profile:
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            plush = 1.0 + 0.026 * sin(4 * a)
            ring.append(_beret_pt(rx * ca * plush, ry * sa * plush, lz))
        rings.append(ring)
    _add_grid(V, F, rings, crimson_hex, caps=True)

    band_rings = []
    for lz, rx, ry in ((-0.042, 0.109, 0.122), (-0.029, 0.114, 0.128)):
        band_rings.append([_beret_pt(rx * cos(2 * pi * j / n), ry * sin(2 * pi * j / n), lz) for j in range(n)])
    _add_grid(V, F, band_rings, gold_hex, caps=False)

    _add_oval(V, F, shadow_hex, *_beret_pt(0.0, 0.0, 0.068), 0.007, 0.007, 0.010, n=6)

    bx, by, bz = _beret_pt(0.114, 0.058, -0.018)
    _add_oval(V, F, gold_hex, bx, by, bz, 0.011, 0.009, 0.011, n=8)
    _add_oval(V, F, ribbon_hex, bx + 0.018, by - 0.008, bz + 0.012, 0.024, 0.010, 0.014, n=8)
    _add_oval(V, F, ribbon_hex, bx - 0.016, by + 0.012, bz - 0.010, 0.022, 0.010, 0.013, n=8)
    _add_line(V, F, ribbon_hex, (bx, by, bz), (bx + 0.022, by - 0.028, bz - 0.068), 0.009, 0.005, n=5)
    _add_line(V, F, gold_hex, (bx, by, bz), (bx + 0.006, by - 0.036, bz - 0.056), 0.006, 0.003, n=5)


def _add_rain_hood_cowl(V, F, cloak_hex, inner_hex, gold_hex):
    """La Archivista's sculpted teal-indigo rain-cloak hood framing head & full hair cleanly (max Z ~ 1.85 m)."""
    n = 24
    hood_levels = [
        (1.462, 0.136, 0.134, -0.010, 0.62 * pi),
        (1.545, 0.146, 0.148, -0.012, 0.64 * pi),
        (1.635, 0.152, 0.158, -0.008, 0.66 * pi),
        (1.720, 0.148, 0.162, -0.002, 0.70 * pi),
        (1.792, 0.128, 0.148, 0.002, 0.75 * pi),
        (1.836, 0.088, 0.110, -0.008, 0.84 * pi),
        (1.852, 0.036, 0.056, -0.020, 0.94 * pi),
    ]
    out_rings = []
    in_rings = []
    thick = 0.011
    for z, rx, ry, oy, half_span in hood_levels:
        o_r = []
        i_r = []
        a0 = 1.5 * pi - half_span
        a1 = 1.5 * pi + half_span
        for j in range(n + 1):
            t = j / n
            a = a0 + (a1 - a0) * t
            fold = 1.0 + 0.015 * sin(6.0 * pi * t) * sin(pi * t)
            xo = rx * cos(a) * fold
            yo = ry * sin(a) * fold + oy
            xi = max(0.015, rx - thick) * cos(a) * fold
            yi = max(0.015, ry - thick) * sin(a) * fold + oy
            o_r.append((xo, yo, z))
            i_r.append((xi, yi, z))
        out_rings.append(o_r)
        in_rings.append(i_r)
    _add_grid(V, F, [o + list(reversed(i)) for o, i in zip(out_rings, in_rings)], cloak_hex, caps=True)

    left_edge = [r[0] for r in out_rings]
    right_edge = [r[-1] for r in out_rings]
    front_loop = list(left_edge) + list(reversed(right_edge))
    for p0, p1 in zip(front_loop, front_loop[1:]):
        _add_line(V, F, gold_hex, p0, p1, 0.0062, n=6)
    _add_oval(V, F, inner_hex, 0.0, -0.056, 1.665, 0.112, 0.114, 0.116, n=14)


def _add_coastal_storm_hat(V, F, oilskin_hex, shadow_hex, band_hex, buckle_hex):
    """El Pregonero's wide-brimmed oilskin coastal storm hat (width 0.472m, max Z ~ 1.85m — zero portrait clip)."""
    profile = [
        (1.694, 0.114, 0.128, 0.000, 0.000),
        (1.688, 0.184, 0.198, -0.009, 0.000),
        (1.692, 0.234, 0.248, -0.016, 0.000),
        (1.701, 0.236, 0.250, -0.016, 0.000),
        (1.706, 0.228, 0.242, -0.014, 0.000),
        (1.704, 0.176, 0.190, -0.007, 0.000),
        (1.708, 0.130, 0.144, 0.000, 0.000),
        (1.758, 0.124, 0.138, 0.000, 0.000),
        (1.810, 0.114, 0.128, 0.000, 0.000),
        (1.844, 0.098, 0.110, 0.000, -0.008),
        (1.852, 0.064, 0.074, 0.000, -0.013),
        (1.846, 0.020, 0.026, 0.000, -0.015),
    ]
    n = 32
    rings = []
    for z, rx, ry, wave, crease in profile:
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            x = rx * ca
            y = ry * sa
            dz = wave * (sa * sa - 0.50 * ca * ca)
            dz += crease * exp(-((x / 0.036) ** 2))
            ring.append((x, y, z + dz))
        rings.append(ring)
    _add_grid(V, F, rings, oilskin_hex, caps=True)

    welt_rings = []
    for z_off in (-0.004, 0.004):
        ring = []
        for j in range(n):
            a = 2 * pi * j / n
            ca, sa = cos(a), sin(a)
            dz = -0.016 * (sa * sa - 0.50 * ca * ca)
            ring.append((0.237 * ca, 0.251 * sa, 1.697 + z_off + dz))
        welt_rings.append(ring)
    _add_grid(V, F, welt_rings, shadow_hex, caps=False)

    _add_form(V, F, band_hex, [(1.710, 0.133, 0.147), (1.728, 0.131, 0.145), (1.744, 0.129, 0.143)], n=26)
    bx, by, bz = -0.129, 0.042, 1.727
    _add_oval(V, F, buckle_hex, bx, by, bz, 0.007, 0.014, 0.016, n=8)
    _add_oval(V, F, band_hex, bx - 0.003, by, bz, 0.004, 0.008, 0.009, n=6)


SAGA_FACE_SPECS = {
    # who: (W, J, E, H, T, N, M, S, L, tone, iris, female, seed, flow, fringe, curl, locks_n, locks_m)
    'amparo': (0.970, 0.96, 38.0, 9.6, 2.0, 0.96, 33.5, 6.5, 0.98, 'a76747', '6a4829', True, 41, -0.46, 66.0, 17.0, 174, 30),
    'mateo': (1.020, 1.05, 38.5, 8.6, 1.0, 1.04, 34.0, 5.5, 0.86, 'b37352', '5f4328', False, 42, 0.48, 64.0, 15.0, 166, 30),
    'coronel': (1.035, 1.08, 39.0, 7.9, 0.5, 1.08, 35.0, 3.0, 0.78, 'a26549', '5e422a', False, 43, 0.62, 62.0, 14.0, 178, 32),
    'soledad': (0.960, 0.93, 37.5, 10.1, 2.5, 0.93, 33.0, 7.5, 1.08, 'be7a56', '613724', True, 44, -0.32, 68.0, 19.0, 174, 30),
    'maquinista': (1.045, 1.09, 39.5, 8.8, 1.4, 1.12, 36.0, 6.8, 0.92, '945337', '4c2f20', False, 45, 0.40, 65.0, 18.0, 172, 30),
    'proyeccionista': (0.955, 0.92, 37.5, 10.3, 2.4, 0.91, 33.0, 8.2, 1.06, 'cc8660', '7d5326', True, 46, 0.58, 67.0, 21.0, 172, 30),
    'archivista': (0.975, 0.97, 38.0, 9.2, 1.6, 0.98, 33.0, 4.8, 0.92, 'ac6c4c', '5a473a', True, 47, -0.28, 65.0, 16.0, 168, 30),
    'pregonero': (1.050, 1.10, 39.5, 8.3, 0.9, 1.15, 36.5, 4.5, 0.88, '8a4b31', '4c3224', False, 48, 0.52, 64.0, 19.0, 168, 30),
}


def sculpt_saga(who, hair_hex):
    """High-craft sculpted facial surfaces for Saga (Época III+) cast."""
    (
        W,
        J,
        E,
        H,
        T,
        N,
        M,
        S,
        L,
        tone_hex,
        iris_hex,
        female,
        seed,
        flow,
        fringe,
        curl,
        locks_n,
        locks_m,
    ) = SAGA_FACE_SPECS[who]

    skin = rgb(tone_hex)
    iris = rgb(iris_hex)
    hair = rgb(hair_hex)
    brow = mix(hair, rgb('7f8694'), 0.25) if who == 'coronel' else hair
    liner = rgb('2a151b')
    shadow = rgb('60232a')
    rng = Random(seed)

    V = []
    F = []

    def surface(n, m, fn, kind='Piel', reverse=False):
        base = len(V)
        for j in range(m + 1):
            for k in range(n + 1):
                x, y, z, c = fn(k / n, j / m)
                V.append(((x / 1000.0, y / 1000.0, 1.61 + z / 1000.0), c))
                if j and k:
                    a = base + j * (n + 1) + k
                    ids = (a, a - n - 1, a - n - 2, a - 1)
                    F.append((ids[::-1] if reverse else ids, kind))

    def oval(x, y, z, w, d, h, col, kind='Piel', n=12, m=6, tilt=0.0):
        def vertex(u, v):
            a = u * 2 * pi
            b = (v - 0.5) * pi
            dx = w * cos(a) * cos(b)
            return x + dx, y + d * sin(a) * cos(b), z + h * sin(b) + dx * tilt, col

        surface(n, m, vertex, kind, True)

    profile = [
        (-126, 2, 73, 70),
        (-123, 24, 95, 42),
        (-115, 39, 107, 7),
        (-101, 55, 110, -26),
        (-81, 71, 110, -60),
        (-56, 84, 109, -87),
        (-30, 93, 109, -109),
        (-11, 97, 108, -121),
        (10, 97, 106, -128),
        (30, 96, 110, -132),
        (60, 97, 108, -130),
        (90, 94, 98, -118),
        (117, 81, 78, -100),
        (140, 58, 51, -81),
        (152, 33, 26, -49),
        (157, 2, -8, -12),
    ]

    @lru_cache(maxsize=4096)
    def section(z):
        j = next((j for j in range(len(profile) - 1) if profile[j + 1][0] >= z), len(profile) - 2)
        t = max(0.0, min(1.0, (z - profile[j][0]) / (profile[j + 1][0] - profile[j][0])))
        _, w, d, b = curve(profile, j + t)
        return w * W * (1 + (J - 1) * g(z + 85, 34)), d, b

    def front(x, z):
        w, d, b = section(z)
        r = abs(x)
        a = min(1.0, r / w)
        f = sqrt(max(0.0, 1.0 - a * a))
        depth = (b + d) / 2 + (d - b) / 2 * f * (1 + 0.28 * a * a)
        relief = -10 * g(r - E, 24) * g(z - 2, 15) + 5 * g(r - E, 31) * g(z - 23, 10)
        relief += 9 * g(r - 53, 29) * g(z + 21, 21) + 6 * g(r, 39) * g(z + 65, 26)
        relief += 3.5 * g(r, 24) * g(z + 101, 15) - 2.8 * g(r, 21) * g(z + 86, 7)
        relief += 1.2 * g(r - 5, 3) * g(z + 55, 8)
        relief += (17 if female else 21) * g(r, 12 * N) * g(z + 13, 32)
        relief += 22 * g(r, 14 * N) * g(z + 30, 11) + 5 * g(r, 6) * g(z + 40, 5)
        relief += 12 * g(r - 14 * N, 7 * N) * g(z + 36, 8) - 2 * g(r - 22 * N, 3) * g(z + 37, 8)
        naso = 2.4 if who in ('coronel', 'pregonero') else 1.5 if who in ('amparo', 'archivista') else 1.0
        relief -= naso * g(r - (23 * N - 0.43 * (z + 40)), 4) * g(z + 54, 18)
        return depth + relief * f

    def paint(x, z):
        r = abs(x)
        c = tint_light(
            skin,
            1
            - 0.18 * g(r - E, 29) * g(z - 4, 16)
            - 0.19 * g(r, 19) * g(z + 43, 5)
            - 0.16 * g(r, 23) * g(z + 85, 7)
            - 0.23 * g(r - M, 5) * g(z + 69 - S, 5)
            - 0.14 * g(r - 86, 25)
            - 0.15 * g(z - 80, 20),
        )
        blush = 0.25 if who in ('soledad', 'proyeccionista') else 0.19 if female else 0.11
        c = mix(c, (204, 68, 65), blush * g(r - 58, 26) * g(z + 27, 16))
        c = mix(c, (176, 56, 46), 0.14 * g(r, 17) * g(z + 34, 10))
        c = mix(c, shadow, 0.17 * g(r - E, 25) * g(z - 11, 7))
        if who == 'coronel':
            c = mix(c, (148, 154, 164), 0.28 * g(z + 96, 36) * (1 - g(r, 34) * g(z + 66, 16)))
        elif who in ('mateo', 'pregonero'):
            strength = 0.36 if who == 'pregonero' else 0.22
            c = mix(c, (52, 42, 44), strength * g(z + 96, 38) * (1 - g(r, 36) * g(z + 66, 18)))
        return c

    def skull(u, v):
        z = -126 + 283 * v
        w, d, b = section(z)
        a = (u - 0.5) * pi
        x = w * sin(a)
        return x, front(x, z), z, paint(x, z)

    surface(88, 90, skull)

    def back(u, v):
        z = -126 + 283 * v
        w, d, b = section(z)
        a = pi * (u - 0.5)
        return -w * sin(a), (b + d) / 2 - (d - b) / 2 * cos(a), z, tint_light(skin, 0.86)

    surface(24, 80, back)

    for k in (-1, 1):
        def strip(n, m, fn, kind='Piel'):
            surface(n, m, fn, kind, k < 0)

        ex = k * W * 97
        oval(ex, 1, -20, 18, 14, 34, tint_light(skin, 0.96))
        oval(ex + k * 6, 11, -17, 10, 5, 22, mix(skin, shadow, 0.44))
        oval(ex + k * 2, 15, -21, 6, 4, 13, tint_light(skin, 1.04))

        def nostril(u, v):
            x = (11 + 4.25 * cos(pi * u)) * N
            z = -40 + (v - 0.5) * 3.35 * sin(pi * u) + 0.16 * (x / N - 11)
            return k * x, front(x, z) + 0.8, z, mix(mix(shadow, skin, 0.25), liner, sin(pi * u) * 0.4)

        surface(10, 4, nostril, reverse=k > 0)

        A = 20.2 if female else 19.2

        def eyelid(t):
            f = max(0.0, 1.0 - t * t) ** 0.75
            return T * t - 0.64 * H * f, T * t + 0.92 * H * f * (1 - 0.14 * t)

        def globe(t, z):
            x = E + A * t
            return front(x, z) + 1.3 + max(0.0, 1.0 - t * t) * (6.4 - 0.026 * z * z)

        def sclera(u, v):
            t = 2 * u - 1
            lo, hi = eyelid(t)
            z = lo + (hi - lo) * v
            c = mix(rgb('fce9d8'), rgb('a3635b'), 0.62 * abs(t) ** 4)
            return k * (E + A * t), globe(t, z), z, tint_light(c, 1 - 0.28 * v ** 4)

        strip(28, 8, sclera, 'Ojo')
        R = H * 1.058

        def disc(radius, offset, fn, dx=-1.05, dz=1.05):
            def patch(u, v):
                s = 2 * u - 1
                t = (radius * s + dx) / A
                lo, hi = eyelid(t)
                dy = radius * sqrt(max(0.0, 1.0 - s * s))
                z = max(lo, dz - dy) * (1 - v) + min(hi, dz + dy) * v
                r = sqrt(s * s + ((z - dz) / radius) ** 2)
                return k * (E + A * t), globe(t, z) + offset, z, fn(r, s, z)

            strip(28 if radius > 6 else 12, 16 if radius > 6 else 6, patch, 'Ojo')

        def iris_color(r, s, z):
            c = tint_light(iris, 1.05 - 0.7 * z / R + 0.09 * cos(38 * s))
            return mix(c, liner, max((r - 0.79) * 5, (0.6 - r) * 6))

        disc(R, 0.42, iris_color)
        disc(0.51 * R, 0.78, lambda *args: rgb('150f17'))
        disc(1.95, 1.08, lambda *args: rgb('ffffff'), -1.05 + 3.2 * k, 3.6)
        disc(0.8, 1.08, lambda *args: rgb('ffdfa6'), -1.05 - 3.5 * k, -3.3)

        def lash(u, v):
            t = u * 2 - 1
            lo, hi = eyelid(t)
            z = hi + (v - 0.22) * (1.1 + (2.65 if female else 1.65) * u) * sin(pi * u) ** 0.32
            return k * (E + A * t), globe(t, hi) + 1.32, z, liner

        strip(32, 3, lash, 'Pestaña')

        def lid(u, v):
            t = 2 * u - 1
            lo, hi = eyelid(t)
            z = lo - v * 4 * sin(pi * u)
            c = mix(mix(skin, shadow, 0.53), paint(E + A * t, z), sqrt(v))
            return k * (E + A * t), globe(t, lo) * (1 - v) + (front(E + A * t, z) + 0.24) * v + 0.65 * sin(v * pi), z, c

        surface(28, 5, lid, reverse=k > 0)

        def fold(u, v):
            t = u * 1.9 - 0.93
            x = E + A * t
            z = eyelid(t)[1] + (3.5 + v * 1.65) * sin(pi * u) ** 0.6
            return k * x, front(x, z) + 0.48, z, mix(paint(x, z), shadow, 0.59 * sin(pi * u))

        strip(22, 2, fold)

        def eyebrow(u, v):
            x = 17.5 + 51 * u
            z = 25 + (7 if female else 5.0) * sin(pi * (u ** 1.34)) + 1.2 * k * (1 - u) - (6 if female else 4.8) * u ** 3
            z += (v - 0.5) * (7 if female else 9.4) * sin(pi * u) ** 0.25 * (1.24 - 0.89 * u)
            return k * x, front(x, z) + 1.1 + 0.7 * sin(pi * v), z, mix(brow, skin, 0.28 * v + 0.22 * g(u, 0.15))

        strip(24, 4, eyebrow)

        if female:
            for j in range(6):
                t = 0.43 + 0.093 * j
                hi = eyelid(t)[1]
                x = E + A * t

                def flick(u, v, _t=t, _hi=hi, _x=x, _j=j):
                    return k * (_x + u * (2 + _j * 0.77)), globe(_t, _hi) + 1.4 + 2 * u, _hi + u * u * 4 + (v - 0.5) * (1 - u) * 2, liner

                strip(4, 1, flick, 'Pestaña')

        if who in ('coronel', 'pregonero', 'amparo'):
            n_lines = 3 if who == 'coronel' else 2
            for j in range(n_lines):
                def crease(u, v, _j=j):
                    x = E + 19 + 13 * u
                    z = -2 - _j * 3.1 - u * (1.8 + _j * 5.0) + (v - 0.5) * 1.2
                    return k * x, front(x, z) + 0.45, z, tint_light(paint(x, z), 1 - 0.24 * sin(pi * u))

                strip(8, 1, crease)

    lip_mix = 0.62 if who == 'proyeccionista' else 0.54 if female else 0.22
    lip = mix(skin, rgb('a1283d'), lip_mix)

    def mouth(t):
        return -69 + (S + 1) * t * t + 0.72 * g(abs(t) - 0.28, 0.17) - 0.43 * g(t, 0.14) + 0.95 * t

    def lips(u, v):
        t = 2 * u - 1
        x = M * t
        q = 1 - t * t
        dz = (v - 0.5) * 2
        upper = dz > 0
        h = (7 + 2 * g(abs(t) - 0.28, 0.19) if upper else 10) * L
        z = mouth(t) + dz * h * q ** 0.7 * (1 if female else 0.8)
        y = front(x, z) + 0.47 + q * (1 - abs(dz)) ** 0.7 * (4 + (5 if upper else 7) * sin(abs(dz) * pi))
        c = tint_light(lip, 0.91 if upper else 1.10 + 0.10 * g(dz + 0.5, 0.25))
        return x, y, z, mix(c, paint(x, z), abs(dz) ** 6)

    surface(40, 12, lips)

    def seam(u, v):
        t = 2 * u - 1
        x = t * M
        z = mouth(t) + (v - 0.5) * 1.86 * (1 - t * t) ** 0.4
        return x, front(x, z) + 1.1 + 5.6 * (1 - t * t), z, mix(shadow, liner, 0.38)

    surface(40, 2, seam)

    if who == 'proyeccionista':
        for _ in range(22):
            fx = rng.choice([-1, 1]) * rng.uniform(22, 62)
            fz = rng.uniform(-30, -14)
            fr = rng.uniform(0.4, 1.05)
            oval(fx, front(fx, fz) + 0.45, fz, fr, 0.3, fr, tint_light(paint(fx, fz), 0.79), 'Piel', 5, 2)

    if who == 'coronel':
        for k in (-1, 1):
            def moustache_c(u, v):
                x = 1.0 + 44.0 * u
                z = -50.0 - 15.0 * (u ** 1.7) + 14.0 * (v - 0.5) * sin(pi * u) ** 0.42
                y = front(x, z) + 3.0 + 3.6 * sin(v * pi)
                shade = 0.82 + 0.24 * v + 0.09 * cos(u * 46)
                return k * x, y, z, tint_light(hair, shade)

            surface(34, 6, moustache_c, 'Tocado', reverse=k < 0)

    elif who == 'maquinista':
        for k in (-1, 1):
            def moustache_m(u, v):
                x = 1.0 + 36.0 * u
                z = -52.5 - 8.5 * (u ** 1.8) + 10.5 * (v - 0.5) * sin(pi * u) ** 0.40
                y = front(x, z) + 2.2 + 2.4 * sin(v * pi)
                shade = 0.78 + 0.28 * v + 0.12 * cos(u * 40)
                return k * x, y, z, tint_light(hair, shade)

            surface(28, 5, moustache_m, 'Tocado', reverse=k < 0)

    elif who == 'pregonero':
        for k in (-1, 1):
            def moustache_p(u, v):
                x = 1.0 + 39.0 * u
                z = -52.0 - 11.0 * (u ** 1.7) + 11.5 * (v - 0.5) * sin(pi * u) ** 0.42
                y = front(x, z) + 2.4 + 2.8 * sin(v * pi)
                c_base = mix(hair, rgb('b8bec8'), 0.28 * (0.5 + 0.5 * cos(u * 18)))
                return k * x, y, z, tint_light(c_base, 0.84 + 0.20 * v)

            surface(26, 5, moustache_p, 'Tocado', reverse=k < 0)

        def short_beard(u, v):
            a = (u - 0.5) * pi
            ca, sa = cos(a), sin(a)
            z_top = -86.0 + 52.0 * (sa * sa)
            z_bot = -132.0 + 62.0 * (sa * sa)
            z = z_bot + (z_top - z_bot) * v
            z_ref = max(-124.0, min(0.0, z))
            w_s, _, _ = section(z_ref)
            x = (w_s + 3.8 * sin(pi * v)) * sa
            fullness = (8.0 * ca + 3.5) * sin(pi * (v ** 0.78)) + 1.6 * cos(20.0 * a) * sin(pi * v)
            y_face = front(min(abs(x), w_s * 0.98), z_ref)
            y = y_face + fullness - 1.2 * max(0.0, (v - 0.88) / 0.12)
            c_b = mix(hair, rgb('bfc5ce'), 0.26 * (0.5 + 0.5 * cos(16.0 * a + v * 4)))
            return x, y, z, tint_light(c_b, 0.80 + 0.20 * sin(pi * (v ** 0.65)))

        surface(32, 10, short_beard, 'Tocado', reverse=False)

    hatted = who in ('mateo', 'maquinista', 'pregonero')

    def locks(u, v):
        a = (u - 0.5) * 2 * pi
        root = -43 + fringe * max(0.0, cos(a)) ** 0.5 + 44 * max(0.0, cos(a)) ** 0.13
        root += 6 * sin(4 * a + seed) + 3 * cos(9 * a) + 8 * sin(2 * a) * flow
        wave = curl * a + 0.62 * sin(5 * a) + 0.83 * sin(10 * v + seed)
        tilt = math_asin(max(-0.99, min(0.99, (root - 26) / 158))) * (1 - v) + v * pi * 0.5
        th = a + flow * (sin(2.3 * v) + 0.08 * sin(8 * v))
        height = (3.3 * cos(wave) + 1.2 * sin(2 * wave) + 3 * sin(3 * a + 7 * v)) * sin(pi * (v ** 0.55))
        thick = (1 - exp(-v * 36)) * (1 - v ** 6)
        r = (1 + 0.17 * thick + 0.01 * height) * cos(tilt)
        x = W * 99 * r * sin(th)
        y = -8 + 125 * r * cos(th)
        z = 26 + (158 + height + 6 * thick) * sin(tilt)
        if v < 0.045:
            f = 1 - 0.093 * max(0.0, 1 - v / 0.045)
            x *= f
            y *= f
        if hatted:
            gather = max(0.0, min(1.0, (z - 64.0) / 24.0))
            x *= 1.0 - 0.16 * gather
            y *= 1.0 - 0.16 * gather
            if z > 136.0:
                z = 136.0 + (z - 136.0) * 0.34
        dye = 1 + 0.14 * cos(wave) + 0.06 * sin(wave * 3) + 0.07 * cos(7 * a)
        if who == 'coronel':
            c = tint_light(hair, 0.88 + 0.14 * cos(wave))
        elif who == 'amparo':
            streak = max(0.0, g(abs(a) - 1.15, 0.28) + 0.7 * g(abs(a) - 0.55, 0.14))
            c = mix(tint_light(hair, dye), rgb('cfd4dc'), min(0.82, 0.72 * streak))
        elif who == 'archivista':
            streak = g(abs(a) - 1.05, 0.22)
            c = mix(tint_light(hair, dye), rgb('b9c1cc'), 0.45 * streak)
        elif who == 'pregonero':
            c = mix(tint_light(hair, dye), rgb('bfc4cc'), 0.25 * (0.5 + 0.5 * cos(wave * 0.6)))
        else:
            c = mix(tint_light(hair, dye), (228, 172, 120), 0.11 * g(v - 0.36, 0.12) * (0.7 + 0.3 * cos(wave)))
        return x, y, z, c

    surface(locks_n, locks_m, locks, 'Tocado')
    return V, F


def _generate_saga_character_parts(i):
    """Build raw geometry for all 10 articulated parts of Saga (Época III+) character `i`."""
    who, skin, shirt, pants, hair, accent = CAST[i]
    girl = i in FEMALE_INDICES
    shoulder_x = 0.196 if girl else 0.216
    parts = {}
    V = []
    F = []

    def commit(part, pigments=None):
        parts[part] = {
            'verts': list(V),
            'faces': list(F),
            'pigments': list(pigments) if pigments is not None else None,
        }
        V.clear()
        F.clear()

    for k, side in ((-1, 'L'), (1, 'R')):
        x = 0.099 * k
        _add_form(
            V,
            F,
            pants,
            [(0.456, 0.061, 0.065), (0.502, 0.077, 0.076), (0.526, 0.074, 0.078), (0.746, 0.096, 0.109), (0.847, 0.106, 0.12), (0.937, 0.094, 0.099)],
            x,
            n=12,
        )
        commit('thigh' + side)

        boot_col = DARK_HIDE if who in ('maquinista', 'pregonero', 'coronel') else HIDE
        shin_col = skin if (girl and who != 'archivista') else pants
        _add_form(
            V,
            F,
            shin_col,
            [(0.096, 0.054, 0.06), (0.14, 0.074, 0.079), (0.17, 0.078, 0.072), (0.22, 0.056, 0.059), (0.365, 0.077, 0.076, -0.012), (0.445, 0.067, 0.067), (0.514, 0.069, 0.068)],
            x,
            n=12,
        )
        _add_form(V, F, INK, [(0.004, 0.069, 0.128), (0.033, 0.078, 0.142), (0.041, 0.077, 0.139)], x, 0.055, n=12)
        _add_form(
            V,
            F,
            boot_col,
            [(0.037, 0.076, 0.14, 0.055), (0.075, 0.078, 0.138, 0.055), (0.098, 0.068, 0.109, 0.034), (0.141, 0.065, 0.07)],
            x,
            n=12,
        )
        for a in range(2):
            _add_line(V, F, LIGHT_HIDE, (x - 0.038, 0.114 - a * 0.018, 0.098 + a * 0.014), (x + 0.038, 0.114 - a * 0.018, 0.098 + a * 0.014), 0.004, n=5)
        commit('shin' + side)

        x = k * shoulder_x
        sleeve_col = '1c485e' if who == 'archivista' else shirt
        _add_form(
            V,
            F,
            sleeve_col,
            [(1.074, 0.069, 0.072), (1.11, 0.074, 0.075), (1.15, 0.067, 0.072), (1.20, 0.076, 0.081), (1.32, 0.087, 0.095), (1.377, 0.075, 0.078), (1.408, 0.051, 0.057), (1.419, 0.019, 0.022)],
            x,
            n=12,
        )
        if who == 'proyeccionista':
            _add_form(V, F, CREAM, [(1.090, 0.080, 0.082), (1.118, 0.086, 0.088), (1.148, 0.081, 0.083)], x, n=12)
        elif who == 'maquinista':
            _add_form(V, F, METAL, [(1.076, 0.076, 0.078), (1.092, 0.078, 0.080)], x, n=12)
            _add_form(V, F, METAL, [(1.106, 0.077, 0.079), (1.118, 0.078, 0.080)], x, n=12)
        else:
            cuff_col = accent if (girl or who == 'pregonero') else CREAM
            _add_form(V, F, cuff_col, [(1.069, 0.075, 0.075), (1.092, 0.081, 0.084), (1.124, 0.078, 0.080)], x, n=12)
        commit('arm' + side)

        forearm_col = sleeve_col if who in ('coronel', 'maquinista', 'archivista') else skin
        _add_form(
            V,
            F,
            forearm_col,
            [(0.795, 0.032, 0.038, 0.046), (0.84, 0.04, 0.043, 0.038), (0.97, 0.057, 0.06, 0.015), (1.061, 0.059, 0.061), (1.113, 0.053, 0.055)],
            x,
            n=12,
        )
        if who in ('coronel', 'maquinista', 'archivista'):
            c_band = METAL if who in ('maquinista', 'archivista') else CREAM
            _add_form(V, F, c_band, [(0.818, 0.039, 0.045, 0.042), (0.845, 0.043, 0.048, 0.038)], x, n=12)
        _add_oval(V, F, skin, x, 0.053, 0.761, 0.037, 0.05, 0.068, n=8)
        for j in range(4):
            _add_line(V, F, skin, (x, 0.02 + j * 0.021, 0.748), (x - k * 0.013, 0.032 + j * 0.019, 0.671 + abs(j - 2) * 0.012), 0.012, 0.009, n=5)
        _add_line(V, F, skin, (x - k * 0.018, 0.081, 0.783), (x - k * 0.035, 0.111, 0.725), 0.018, 0.011, n=5)
        if girl and who != 'archivista':
            _add_weave(V, F, METAL, x, 0.04, 0.841, 0.042, 0.045, 0.006, segs=12)
        commit('forearm' + side)

    if girl:
        _add_form(
            V,
            F,
            pants,
            [(0.184, 0.333, 0.258), (0.24, 0.310, 0.24), (0.38, 0.284, 0.226), (0.64, 0.244, 0.196), (0.86, 0.213, 0.154), (0.983, 0.164, 0.134)],
            n=26,
            fold=0.062,
        )
        if who == 'soledad':
            for z, w, d, bc in (
                (0.194, 0.340, 0.265, METAL),
                (0.262, 0.316, 0.244, CREAM),
                (0.334, 0.299, 0.235, '8f3620'),
            ):
                _add_form(V, F, bc, [(z, w, d), (z + 0.020, w - 0.003, d - 0.003)], n=26, fold=0.062)
        elif who == 'proyeccionista':
            for z, w, d, bc in ((0.196, 0.340, 0.265, METAL), (0.268, 0.314, 0.243, accent)):
                _add_form(V, F, bc, [(z, w, d), (z + 0.018, w - 0.003, d - 0.003)], n=26, fold=0.062)
        else:
            band_c = METAL if who == 'archivista' else accent
            for z, w, d in ((0.196, 0.340, 0.265), (0.268, 0.314, 0.243)):
                _add_form(V, F, band_c, [(z, w, d), (z + 0.018, w - 0.003, d - 0.003)], n=26, fold=0.062)
    else:
        _add_form(V, F, pants, [(0.816, 0.194, 0.126), (0.888, 0.198, 0.136), (0.955, 0.178, 0.112)], n=18)
        if who != 'coronel':
            _add_form(
                V,
                F,
                DARK_HIDE if who in ('maquinista', 'pregonero') else HIDE,
                [(0.892, 0.215, 0.152), (0.950, 0.208, 0.148)],
                n=20,
            )

    torso_profile = [
        (0.888, 0.198, 0.145),
        (0.962, 0.183, 0.137),
        (1.015, 0.192, 0.145),
        (1.060, 0.184, 0.138),
        (1.135, 0.181, 0.138),
        (1.253, 0.214, 0.153, 0.009),
        (1.345, 0.234, 0.135),
        (1.385, 0.222, 0.123),
        (1.420, 0.158, 0.096),
        (1.450, 0.079, 0.082),
    ]
    w_scale = 0.91 if girl else 1.0
    _add_form(V, F, shirt, [(z, w * w_scale, d, *v) for z, w, d, *v in torso_profile], n=22, fold=0.016)
    _add_form(V, F, skin, [(1.398, 0.075, 0.072), (1.535, 0.06, 0.068)], n=14)
    _add_form(V, F, accent, [(1.398, 0.177, 0.117), (1.422, 0.157, 0.118), (1.440, 0.132, 0.093), (1.464, 0.100, 0.092)], n=18)
    if girl:
        _add_form(V, F, accent, [(0.908, 0.212, 0.162), (0.966, 0.194, 0.154), (0.990, 0.192, 0.153)], n=22)

    if who == 'amparo':
        shawl_dark = '164e54'
        _add_back_cape(
            V,
            F,
            accent,
            [
                (0.92, 0.244, 0.204, -0.020),
                (1.12, 0.230, 0.182, -0.014),
                (1.32, 0.216, 0.160, -0.008),
                (1.41, 0.172, 0.126, -0.004),
            ],
            a0=1.02 * pi,
            a1=1.98 * pi,
            n=16,
            thickness=0.011,
            fold=0.030,
        )
        _add_back_cape(
            V,
            F,
            METAL,
            [(0.905, 0.248, 0.208, -0.021), (0.928, 0.246, 0.206, -0.020)],
            a0=1.02 * pi,
            a1=1.98 * pi,
            n=16,
            thickness=0.012,
            fold=0.030,
        )
        _add_form(
            V,
            F,
            shawl_dark,
            [(1.275, 0.214, 0.169, 0.008), (1.350, 0.228, 0.150), (1.392, 0.214, 0.136), (1.425, 0.162, 0.110)],
            n=22,
            fold=0.016,
        )
        _add_oval(V, F, METAL, 0.0, 0.168, 1.352, 0.018, 0.009, 0.018, n=8)
        for pts in (
            [(0.145, 0.098, 1.396), (0.062, 0.166, 1.258), (-0.048, 0.174, 1.112), (-0.158, 0.142, 0.972), (-0.226, 0.036, 0.888)],
            [(0.145, -0.088, 1.396), (0.056, -0.148, 1.252), (-0.054, -0.160, 1.106), (-0.162, -0.130, 0.968), (-0.226, -0.054, 0.888)],
        ):
            for p0, p1 in zip(pts, pts[1:]):
                _add_line(V, F, HIDE, p0, p1, 0.015, n=5)
        _add_oval(V, F, HIDE, -0.240, -0.012, 0.842, 0.064, 0.098, 0.092, n=12)
        _add_oval(V, F, LIGHT_HIDE, -0.262, -0.010, 0.874, 0.048, 0.086, 0.050, n=10)
        _add_oval(V, F, METAL, -0.296, -0.010, 0.858, 0.010, 0.016, 0.016, n=8)
        for vx, vy, vz, vcol in (
            (0.088, 0.160, 1.298, 'e59b32'),
            (0.044, 0.175, 1.236, '28a484'),
            (-0.002, 0.180, 1.174, '3b6cb8'),
        ):
            _add_line(V, F, vcol, (vx, vy, vz - 0.016), (vx, vy, vz + 0.014), 0.008, n=6)
            _add_oval(V, F, CREAM, vx, vy, vz + 0.018, 0.006, 0.006, 0.005, n=6)

    elif who == 'mateo':
        vest_profile = [
            (0.952, 0.202, 0.154),
            (1.015, 0.208, 0.160),
            (1.060, 0.202, 0.155),
            (1.135, 0.200, 0.155),
            (1.253, 0.230, 0.169, 0.009),
            (1.325, 0.244, 0.154),
            (1.360, 0.232, 0.144),
        ]
        _add_form(V, F, accent, vest_profile, n=22, fold=0.016)
        _add_oval(V, F, '182034', 0.095, 0.162, 1.035, 0.026, 0.009, 0.022, n=8)
        _add_oval(V, F, '1c2842', 0.118, 0.152, 1.012, 0.014, 0.008, 0.015, n=6)
        _add_oval(V, F, '182034', -0.072, 0.164, 1.080, 0.016, 0.008, 0.014, n=6)
        for z in (1.02, 1.09, 1.16, 1.23, 1.30):
            _add_oval(V, F, METAL, 0.0, 0.178 - abs(z - 1.22) * 0.10, z, 0.008, 0.006, 0.008, n=6)
        chain_pts = [(0.008, 0.168, 1.085), (0.048, 0.168, 1.055), (0.094, 0.160, 1.062), (0.128, 0.146, 1.088)]
        for p0, p1 in zip(chain_pts, chain_pts[1:]):
            _add_line(V, F, METAL, p0, p1, 0.0030, n=5)
        _add_line(V, F, LIGHT_HIDE, (-0.098, 0.168, 1.225), (-0.118, 0.172, 1.345), 0.006, 0.004, n=5)
        _add_oval(V, F, INK, -0.120, 0.173, 1.353, 0.006, 0.006, 0.012, n=6)
        _add_line(V, F, CREAM, (-0.078, 0.172, 1.228), (-0.084, 0.176, 1.330), 0.010, n=6)
        _add_oval(V, F, METAL, 0.0, 0.155, 0.922, 0.022, 0.008, 0.020, n=8)

    elif who == 'coronel':
        coat_hem = [
            (0.660, 0.224, 0.164),
            (0.785, 0.216, 0.156),
            (0.895, 0.204, 0.148),
        ]
        _add_form(V, F, shirt, coat_hem, n=22, fold=0.016)
        _add_form(V, F, 'd6cab2', [(1.402, 0.154, 0.118), (1.448, 0.116, 0.100), (1.482, 0.098, 0.090)], n=18)
        _add_back_cape(
            V,
            F,
            accent,
            [
                (0.620, 0.244, 0.184, 0.004),
                (0.760, 0.236, 0.176, 0.004),
                (0.910, 0.224, 0.168, 0.004),
                (1.040, 0.214, 0.165, 0.004),
                (1.160, 0.216, 0.166, 0.006),
                (1.280, 0.226, 0.176, 0.010),
            ],
            a0=0.14 * pi,
            a1=0.86 * pi,
            n=16,
            thickness=0.010,
            fold=0.016,
        )
        _add_form(V, F, DARK_HIDE, [(0.902, 0.226, 0.168), (0.942, 0.222, 0.165)], n=22)
        for k in (-1, 1):
            _add_line(V, F, DARK_HIDE, (k * 0.112, 0.154, 1.275), (k * 0.096, 0.118, 1.415), 0.012, n=5)
        _add_oval(V, F, DARK_HIDE, 0.0, 0.184, 1.030, 0.084, 0.015, 0.052, n=10)
        _add_line(V, F, SILVER_METAL, (-0.042, 0.190, 1.048), (-0.052, 0.194, 1.122), 0.0045, n=5)
        _add_line(V, F, METAL, (0.036, 0.190, 1.048), (0.044, 0.194, 1.114), 0.0040, n=5)
        _add_oval(V, F, METAL, 0.068, 0.186, 1.242, 0.024, 0.009, 0.012, n=8)
        _add_oval(V, F, BRASS_HI, 0.044, 0.186, 1.242, 0.009, 0.006, 0.013, n=6)

    elif who == 'soledad':
        _add_form(
            V,
            F,
            CREAM,
            [(1.332, 0.226, 0.154), (1.378, 0.214, 0.142), (1.418, 0.164, 0.114)],
            n=22,
            fold=0.026,
        )
        for j in range(11):
            a = j * pi / 10
            _add_oval(V, F, METAL, 0.158 * cos(a), 0.076 + 0.092 * sin(a), 1.392 - 0.098 * sin(a), 0.010, 0.010, 0.012, n=6)
        _add_form(V, F, '8f3620', [(0.902, 0.218, 0.168), (0.976, 0.200, 0.159)], n=22)
        _add_form(V, F, METAL, [(0.930, 0.216, 0.167), (0.946, 0.212, 0.164)], n=22)
        _add_oval(V, F, HIDE, 0.220, 0.042, 0.915, 0.022, 0.068, 0.018, n=8)
        _add_oval(V, F, 'eab043', 0.226, 0.042, 0.915, 0.014, 0.032, 0.014, n=8)

    elif who == 'maquinista':
        _add_form(V, F, shirt, [(0.740, 0.212, 0.154), (0.885, 0.205, 0.146)], n=20)
        _add_oval(V, F, METAL, 0.0, 0.156, 0.922, 0.024, 0.008, 0.022, n=8)
        for k in (-1, 1):
            for z in (1.03, 1.11, 1.19, 1.27, 1.34):
                _add_oval(V, F, METAL, k * 0.056, 0.160 - abs(z - 1.22) * 0.12, z, 0.009, 0.006, 0.009, n=6)
            _add_line(V, F, METAL, (k * 0.108, 0.010, 1.430), (k * 0.210, 0.006, 1.398), 0.016, 0.018, n=6)
        _add_form(V, F, accent, [(1.388, 0.122, 0.108), (1.424, 0.108, 0.099), (1.454, 0.096, 0.090)], n=18)
        _add_oval(V, F, accent, 0.0, 0.122, 1.400, 0.026, 0.020, 0.024, n=8)
        _add_line(V, F, accent, (-0.008, 0.124, 1.392), (-0.044, 0.162, 1.282), 0.018, 0.024, n=6)
        _add_line(V, F, accent, (0.008, 0.124, 1.392), (0.034, 0.162, 1.300), 0.016, 0.022, n=6)
        for p0, p1 in (
            ((-0.056, 0.158, 1.270), (0.000, 0.166, 1.225)),
            ((0.000, 0.166, 1.225), (0.068, 0.156, 1.242)),
            ((0.068, 0.156, 1.242), (0.118, 0.136, 1.268)),
        ):
            _add_line(V, F, BRASS_HI, p0, p1, 0.0032, n=5)
        _add_line(V, F, SILVER_METAL, (0.120, 0.136, 1.266), (0.128, 0.142, 1.228), 0.009, 0.007, n=6)

    elif who == 'proyeccionista':
        vest_p = [
            (0.956, 0.194, 0.156),
            (1.015, 0.196, 0.158),
            (1.060, 0.190, 0.154),
            (1.135, 0.188, 0.154),
            (1.253, 0.214, 0.168, 0.009),
            (1.325, 0.224, 0.152),
            (1.358, 0.214, 0.142),
        ]
        _add_form(V, F, accent, vest_p, n=22, fold=0.016)
        _add_form(V, F, METAL, [(0.950, 0.202, 0.162), (0.968, 0.200, 0.160)], n=22, fold=0.016)
        for z in (1.03, 1.11, 1.19, 1.27):
            _add_oval(V, F, METAL, 0.0, 0.174 - abs(z - 1.22) * 0.10, z, 0.008, 0.006, 0.008, n=6)
        _add_oval(V, F, METAL, -0.232, 0.012, 0.892, 0.024, 0.068, 0.068, n=12)
        _add_oval(V, F, '361822', -0.248, 0.012, 0.892, 0.012, 0.052, 0.052, n=10)
        _add_oval(V, F, BRASS_HI, -0.258, 0.012, 0.892, 0.008, 0.016, 0.016, n=8)
        _add_oval(V, F, BRASS_HI, 0.078, 0.166, 1.268, 0.016, 0.008, 0.016, n=8)

    elif who == 'archivista':
        cloak_deep = '143445'
        _add_back_cape(
            V,
            F,
            cloak_deep,
            [
                (0.46, 0.296, 0.256, -0.028),
                (0.76, 0.272, 0.228, -0.022),
                (1.08, 0.246, 0.194, -0.016),
                (1.34, 0.220, 0.158, -0.008),
                (1.425, 0.168, 0.122, -0.004),
            ],
            a0=1.06 * pi,
            a1=1.94 * pi,
            n=16,
            thickness=0.012,
            fold=0.034,
        )
        _add_back_cape(
            V,
            F,
            accent,
            [(0.445, 0.300, 0.260, -0.029), (0.472, 0.298, 0.258, -0.028)],
            a0=1.06 * pi,
            a1=1.94 * pi,
            n=16,
            thickness=0.013,
            fold=0.034,
        )
        _add_form(V, F, cloak_deep, [(1.305, 0.224, 0.160), (1.372, 0.214, 0.146), (1.422, 0.164, 0.118)], n=22, fold=0.016)
        _add_form(V, F, accent, [(1.298, 0.228, 0.164), (1.316, 0.227, 0.162)], n=22, fold=0.016)
        _add_form(V, F, accent, [(1.418, 0.132, 0.106), (1.466, 0.104, 0.094)], n=18)
        _add_oval(V, F, METAL, 0.0, 0.136, 1.386, 0.020, 0.010, 0.020, n=8)
        _add_line(V, F, HIDE, (0.208, -0.130, 0.935), (0.228, 0.055, 0.815), 0.030, n=10)
        _add_oval(V, F, METAL, 0.208, -0.133, 0.937, 0.032, 0.014, 0.032, n=8)
        _add_oval(V, F, METAL, 0.229, 0.058, 0.813, 0.032, 0.014, 0.032, n=8)
        _add_line(V, F, CREAM, (0.238, -0.108, 0.958), (0.256, 0.048, 0.858), 0.020, n=8)

    elif who == 'pregonero':
        poncho_hi = 'b0863a'
        _add_form(
            V,
            F,
            poncho_hi,
            [
                (0.760, 0.285, 0.225),
                (0.920, 0.268, 0.204),
                (1.100, 0.252, 0.184),
                (1.275, 0.244, 0.168, 0.008),
                (1.375, 0.228, 0.144),
                (1.425, 0.165, 0.114),
            ],
            n=22,
            fold=0.042,
        )
        _add_form(V, F, accent, [(0.748, 0.292, 0.231), (0.774, 0.289, 0.228)], n=22, fold=0.042)
        _add_form(V, F, accent, [(1.252, 0.256, 0.182, 0.008), (1.276, 0.252, 0.178, 0.008)], n=22, fold=0.042)
        for pts in (
            [(-0.165, 0.108, 1.402), (-0.075, 0.182, 1.280), (0.035, 0.198, 1.135), (0.155, 0.182, 0.960), (0.240, 0.092, 0.840)],
            [(-0.165, -0.104, 1.402), (-0.072, -0.172, 1.272), (0.038, -0.192, 1.125), (0.158, -0.174, 0.955), (0.240, -0.088, 0.840)],
        ):
            for p0, p1 in zip(pts, pts[1:]):
                _add_line(V, F, DARK_HIDE, p0, p1, 0.024, n=6)
        _add_oval(V, F, METAL, -0.068, 0.194, 1.274, 0.028, 0.011, 0.028, n=8)
        _add_oval(V, F, DARK_HIDE, -0.068, 0.201, 1.274, 0.014, 0.007, 0.014, n=6)
        horn_pts = [
            ((0.244, -0.128, 0.905), 0.012),
            ((0.258, -0.062, 0.855), 0.018),
            ((0.268, 0.010, 0.810), 0.026),
            ((0.276, 0.082, 0.778), 0.044),
            ((0.282, 0.118, 0.768), 0.062),
        ]
        for (p0, r0), (p1, r1) in zip(horn_pts, horn_pts[1:]):
            _add_line(V, F, METAL, p0, p1, r0, r1, n=10)
        _add_oval(V, F, DARK_HIDE, 0.283, 0.120, 0.767, 0.048, 0.014, 0.048, n=8)

    commit('torso')

    _add_oval(V, F, hair, 0.0, -0.044, 1.667, 0.094, 0.105, 0.110, n=22)
    if girl and who != 'archivista':
        for k in (-1, 1):
            _add_oval(V, F, METAL, k * 0.103, 0.014, 1.560, 0.006, 0.006, 0.006, n=6)
            _add_line(V, F, METAL, (k * 0.103, 0.014, 1.558), (k * 0.106, 0.014, 1.540), 0.0017, n=5)
            _add_oval(V, F, METAL, k * 0.106, 0.014, 1.535, 0.008, 0.008, 0.013, n=8)

    if who == 'amparo':
        _add_braided_bun_and_pin(V, F, hair_hex=hair, silver_hex='cfd4dc', pin_hex=METAL, bead_hex='28a484')
    elif who == 'mateo':
        _add_low_artisan_cap(V, F, cap_hex='3c4a56', shadow_hex='27323c', brim_hex='1e262f', rivet_hex=METAL)
        _add_open_spectacles(V, F, frame_hex=METAL, hi_hex=BRASS_HI, glint_hex='eefaff', eye_x=0.039, eye_y=0.119, eye_z=1.609, radius=0.0205, oval_y=1.0)
    elif who == 'coronel':
        _add_oval(V, F, 'a7aeb9', 0.0, -0.104, 1.612, 0.072, 0.044, 0.062, n=12)
    elif who == 'soledad':
        _add_oval(V, F, hair, 0.0, -0.126, 1.630, 0.076, 0.074, 0.072, n=14)
        _add_mantilla_and_comb(V, F, comb_hex='9a5020', hi_gold_hex=METAL, lace_hex='f3e6cf', lace_shadow_hex='d6b989')
    elif who == 'maquinista':
        _add_railway_cap(V, F, navy_hex='1b2d4a', band_hex='111c30', visor_hex='14171e', gold_hex=METAL)
    elif who == 'proyeccionista':
        _add_oval(V, F, hair, 0.0, -0.122, 1.610, 0.068, 0.064, 0.062, n=14)
        _add_fairground_beret(V, F, crimson_hex='a92431', shadow_hex='6d141f', gold_hex=METAL, ribbon_hex='d94854')
    elif who == 'archivista':
        _add_rain_hood_cowl(V, F, cloak_hex='183e52', inner_hex='0e2533', gold_hex=METAL)
        _add_open_spectacles(V, F, frame_hex=SILVER_METAL, hi_hex='eef4fa', glint_hex='ffffff', eye_x=0.0385, eye_y=0.118, eye_z=1.609, radius=0.0198, oval_y=0.92)
    elif who == 'pregonero':
        _add_coastal_storm_hat(V, F, oilskin_hex='463421', shadow_hex='2d2115', band_hex='6e4822', buckle_hex=METAL)

    pigments = [None] * len(V)
    for face, c in F:
        col_rgb = tuple(int(c[j : j + 2], 16) for j in (0, 2, 4))
        for idx in face:
            pigments[idx] = col_rgb
    F[:] = [(face, 'Tocado') for face, _ in F]

    verts, faces = sculpt_saga(who, hair)
    offset = len(V)
    for v, c in verts:
        V.append(v)
        pigments.append(c)
    for face, kind in faces:
        F.append((tuple(offset + j for j in face), kind))

    commit('head', pigments=pigments)
    return parts


def generate_character_parts(i):
    """Build raw geometry for all 10 articulated parts of character index `i` (0..len(CAST)-1).

    Returns an ordered dict mapping part suffix (`thighL`..`head`) to:
        {"verts": [(x, y, z), ...], "faces": [(indices, mat_name), ...], "pigments": [(r, g, b), ...] | None}
    """
    if i >= 10:
        return _generate_saga_character_parts(i)
    who, skin, shirt, pants, hair, accent = CAST[i]
    girl = i in FEMALE_INDICES
    parts = {}
    V = []
    F = []

    def commit(part, pigments=None):
        parts[part] = {
            'verts': list(V),
            'faces': list(F),
            'pigments': list(pigments) if pigments is not None else None,
        }
        V.clear()
        F.clear()

    # Limbs: thighL/shinL/armL/forearmL, thighR/shinR/armR/forearmR
    for k, side in ((-1, 'L'), (1, 'R')):
        x = 0.099 * k
        _add_form(V, F, pants, [(0.456, 0.061, 0.065), (0.502, 0.077, 0.076), (0.526, 0.074, 0.078), (0.746, 0.096, 0.109), (0.847, 0.106, 0.12), (0.937, 0.094, 0.099)], x)
        commit('thigh' + side)

        _add_form(V, F, skin if girl else pants, [(0.096, 0.054, 0.06), (0.14, 0.074, 0.079), (0.15, 0.072, 0.072), (0.17, 0.078, 0.072), (0.215, 0.056, 0.059), (0.365, 0.077, 0.076, -0.012), (0.445, 0.067, 0.067), (0.514, 0.069, 0.068)], x)
        _add_form(V, F, INK, [(0.004, 0.069, 0.128), (0.033, 0.078, 0.142), (0.041, 0.077, 0.139)], x, 0.055)
        _add_form(V, F, HIDE, [(0.037, 0.076, 0.14, 0.055), (0.075, 0.078, 0.138, 0.055), (0.098, 0.068, 0.109, 0.034), (0.141, 0.065, 0.07)], x)
        for a in range(3):
            _add_line(V, F, LIGHT_HIDE, (x - 0.04, 0.115 - a * 0.014, 0.097 + a * 0.01), (x + 0.04, 0.115 - a * 0.014, 0.097 + a * 0.01), 0.004)
        commit('shin' + side)

        x = k * (0.196 if girl else 0.216)
        _add_form(V, F, shirt, [(1.074, 0.069, 0.072), (1.11, 0.074, 0.075), (1.15, 0.067, 0.072), (1.2, 0.076, 0.081), (1.32, 0.087, 0.095), (1.377, 0.075, 0.078), (1.408, 0.051, 0.057), (1.419, 0.019, 0.022)], x)
        cuff_color = accent if (girl or i == 8) else CREAM
        _add_form(V, F, cuff_color, [(1.069, 0.075, 0.075), (1.09, 0.081, 0.084), (1.127, 0.078, 0.08)], x)
        commit('arm' + side)

        _add_form(V, F, skin, [(0.795, 0.032, 0.038, 0.046), (0.84, 0.04, 0.043, 0.038), (0.97, 0.057, 0.06, 0.015), (1.061, 0.059, 0.061), (1.113, 0.053, 0.055)], x)
        _add_oval(V, F, skin, x, 0.053, 0.761, 0.037, 0.05, 0.068)
        for j in range(4):
            _add_line(V, F, skin, (x, 0.02 + j * 0.021, 0.748), (x - k * 0.013, 0.032 + j * 0.019, 0.671 + abs(j - 2) * 0.012), 0.012, 0.009)
        _add_line(V, F, skin, (x - k * 0.018, 0.081, 0.783), (x - k * 0.035, 0.111, 0.725), 0.018, 0.011)
        if girl:
            _add_weave(V, F, METAL, x, 0.04, 0.841, 0.042, 0.045, 0.007)
        commit('forearm' + side)

    # Torso
    if girl:
        _add_form(V, F, pants, [(0.184, 0.333, 0.258), (0.232, 0.312, 0.24), (0.36, 0.288, 0.229), (0.64, 0.244, 0.196), (0.86, 0.213, 0.154), (0.983, 0.164, 0.134)], n=40, fold=0.065)
        for idx_band, (z, w, d) in enumerate([(0.192, 0.342, 0.267), (0.256, 0.317, 0.245), (0.33, 0.301, 0.237)]):
            band_c = METAL if (i == 9 and idx_band == 1) else accent
            _add_form(V, F, band_c, [(z, w, d), (z + 0.019, w - 0.003, d - 0.003)], n=40, fold=0.065)
    else:
        _add_form(V, F, pants, [(0.816, 0.198, 0.129), (0.888, 0.204, 0.141), (0.96, 0.185, 0.114)])
        _add_form(V, F, HIDE, [(0.896, 0.207, 0.144), (0.948, 0.199, 0.14)])

    profile = [
        (0.888, 0.198, 0.145),
        (0.962, 0.183, 0.137),
        (1.0, 0.194, 0.147),
        (1.032, 0.178, 0.137),
        (1.056, 0.184, 0.138),
        (1.12, 0.179, 0.137),
        (1.253, 0.214, 0.153, 0.009),
        (1.345, 0.234, 0.135),
        (1.38, 0.224, 0.123),
        (1.418, 0.16, 0.096),
        (1.45, 0.079, 0.082),
    ]
    _add_form(V, F, shirt, [(z, w * (0.91 if girl else 1), d, *v) for z, w, d, *v in profile], n=30, fold=0.017)
    for z in (1.07, 1.14, 1.21, 1.28, 1.35):
        _add_oval(V, F, METAL, 0, 0.163 - abs(z - 1.25) * 0.16, z, 0.009, 0.006, 0.009)
    _add_form(V, F, skin, [(1.398, 0.075, 0.072), (1.535, 0.06, 0.068)])
    _add_form(V, F, accent, [(1.398, 0.177, 0.117), (1.42, 0.159, 0.119), (1.434, 0.137, 0.093), (1.464, 0.101, 0.093)])

    if girl:
        _add_form(V, F, accent, [(0.91, 0.204, 0.156), (0.966, 0.182, 0.147), (0.982, 0.181, 0.147)])
        for j in range(13):
            a = j * pi / 12
            _add_oval(V, F, METAL, 0.151 * cos(a), 0.073 + 0.09 * sin(a), 1.406 - 0.114 * sin(a), 0.011, 0.011, 0.013)

    if i == 0:
        for k in (-1, 1):
            points = [(-0.175, k * 0.083, 1.406), (-0.092, k * 0.145, 1.289), (0.01, k * 0.165, 1.165), (0.105, k * 0.133, 1.021), (0.202, k * 0.083, 0.886)]
            for a, b in zip(points, points[1:]):
                _add_line(V, F, HIDE, a, b, 0.029)
        _add_oval(V, F, HIDE, 0.217, -0.08, 0.826, 0.147, 0.107, 0.156, 18)
        _add_oval(V, F, LIGHT_HIDE, 0.214, -0.157, 0.867, 0.133, 0.05, 0.088, 18)
        for t in (-0.06, -0.02, 0.02, 0.06):
            _add_line(V, F, CREAM, (0.214 + t, -0.207, 0.859), (0.23 + t, -0.207, 0.898), 0.005)
        _add_oval(V, F, METAL, 0.214, -0.209, 0.84, 0.019, 0.01, 0.019)
        _add_line(V, F, accent, (-0.039, -0.107, 1.431), (-0.137, -0.146, 1.213), 0.034, 0.048)

    if i == 3:
        _add_form(V, F, HIDE, [(0.65, 0.223, 0.175), (0.88, 0.219, 0.165), (0.96, 0.21, 0.158)])
        for k in (-1, 1):
            _add_line(V, F, HIDE, (0.162 * k, 0.091, 1.39), (0.092 * k, 0.162, 0.94), 0.019)

    if i == 8:
        # Melchor: draped deep indigo traveler's cloak + warm leather/bronze diagonal sash + scroll tube
        cloak_dark = '182440'
        _add_back_cape(
            V,
            F,
            cloak_dark,
            [
                (0.68, 0.275, 0.245, -0.028),
                (0.90, 0.255, 0.215, -0.022),
                (1.16, 0.238, 0.188, -0.016),
                (1.36, 0.220, 0.162, -0.008),
                (1.425, 0.172, 0.125, -0.004),
            ],
            n=24,
            thickness=0.013,
            fold=0.036,
        )
        # Bronze hem trim along the lower cloak border
        _add_back_cape(
            V,
            F,
            accent,
            [
                (0.665, 0.281, 0.250, -0.029),
                (0.695, 0.278, 0.247, -0.028),
            ],
            n=24,
            thickness=0.015,
            fold=0.036,
        )
        # Shoulder mantle collar framing Melchor's neck without blocking arm pivots
        _add_form(V, F, cloak_dark, [(1.355, 0.215, 0.148), (1.395, 0.205, 0.136), (1.425, 0.165, 0.118)], n=28, fold=0.022)
        # Broad warm leather/bronze diagonal sash (tahalí) across chest and back
        front_sash = [
            (-0.158, 0.095, 1.402),
            (-0.075, 0.154, 1.292),
            (0.018, 0.172, 1.175),
            (0.112, 0.148, 1.040),
            (0.198, 0.088, 0.918),
        ]
        back_sash = [
            (-0.158, -0.095, 1.402),
            (-0.072, -0.145, 1.280),
            (0.024, -0.165, 1.158),
            (0.118, -0.148, 1.032),
            (0.198, -0.092, 0.918),
        ]
        for pts in (front_sash, back_sash):
            for p0, p1 in zip(pts, pts[1:]):
                _add_line(V, F, accent, p0, p1, 0.031, n=8)
        # Bronze waist sash band + ornate brass astrolabe medallion clasp on chest
        _add_form(V, F, accent, [(0.892, 0.212, 0.150), (0.946, 0.206, 0.146)], n=24)
        _add_oval(V, F, METAL, -0.068, 0.168, 1.288, 0.024, 0.010, 0.024, n=12)
        _add_oval(V, F, shirt, -0.068, 0.175, 1.288, 0.011, 0.006, 0.011, n=10)
        # Chronicler's leather scroll tube & brass end-caps slung at the right hip
        _add_line(V, F, HIDE, (0.218, -0.135, 0.915), (0.232, 0.035, 0.805), 0.034, n=12)
        _add_oval(V, F, METAL, 0.218, -0.138, 0.917, 0.036, 0.018, 0.036, n=10)
        _add_oval(V, F, METAL, 0.233, 0.038, 0.803, 0.036, 0.018, 0.036, n=10)

    if i == 9:
        # Candelaria: optician's leather-and-brass lens satchel (morral de lentes) on left hip
        sienna_dark = '6c2d1d'
        strap_front = [
            (0.148, 0.088, 1.398),
            (0.068, 0.150, 1.265),
            (-0.042, 0.165, 1.115),
            (-0.152, 0.132, 0.975),
            (-0.224, 0.040, 0.892),
        ]
        strap_back = [
            (0.148, -0.082, 1.398),
            (0.062, -0.138, 1.258),
            (-0.048, -0.152, 1.110),
            (-0.158, -0.124, 0.972),
            (-0.224, -0.055, 0.892),
        ]
        for pts in (strap_front, strap_back):
            for p0, p1 in zip(pts, pts[1:]):
                _add_line(V, F, HIDE, p0, p1, 0.015, n=6)
        _add_oval(V, F, HIDE, -0.238, -0.015, 0.848, 0.062, 0.095, 0.088, n=14)
        _add_oval(V, F, sienna_dark, -0.258, -0.012, 0.875, 0.048, 0.086, 0.052, n=12)
        # Circular brass magnifying-lens clasp gleaming on the satchel flap
        _add_oval(V, F, METAL, -0.296, -0.012, 0.868, 0.011, 0.024, 0.024, n=12)
        _add_oval(V, F, 'b4ecee', -0.304, -0.012, 0.868, 0.005, 0.015, 0.015, n=10)

    commit('torso')

    # Head: hair cap, locks, earrings, hats/spectacles, and sculpted facial surfaces
    _add_oval(V, F, hair, 0, -0.044, 1.667, 0.094, 0.105, 0.11, 32)
    for k in (-1, 1):
        if girl:
            _add_oval(V, F, METAL, k * 0.103, 0.014, 1.56, 0.006, 0.006, 0.006)
            _add_line(V, F, METAL, (k * 0.103, 0.014, 1.558), (k * 0.106, 0.014, 1.539), 0.0017)
            _add_oval(V, F, METAL, k * 0.106, 0.014, 1.534, 0.008, 0.008, 0.014, 14)
            _add_oval(V, F, 'ffed9c', k * 0.105, 0.021, 1.536, 0.003, 0.0018, 0.005)
    if girl:
        if i in (2, 4, 7):
            for j in range(10):
                _add_oval(V, F, hair, 0.016 * cos(j * pi), -0.131, 1.645 - j * 0.035, 0.056 - 0.002 * j, 0.054, 0.051)
            _add_oval(V, F, accent, 0, -0.132, 1.33, 0.053, 0.044, 0.02)
        elif i == 9:
            # Candelaria: low dark-brown coiled nape bun peeking neatly below her turquoise headscarf
            _add_oval(V, F, hair, 0, -0.126, 1.608, 0.074, 0.072, 0.068, 18)
        else:
            _add_oval(V, F, hair, 0, -0.129, 1.65, 0.094, 0.096, 0.092)
        if i in (2, 5):
            for j in range(8):
                t = j * pi / 4
                _add_oval(V, F, 'e83756' if j % 2 == 0 else 'ff6163', 0.101 + 0.018 * sin(t), 0.093 + 0.014 * sin(t), 1.684 + 0.025 * cos(t), 0.017, 0.016, 0.017, 18)
            _add_oval(V, F, 'ffe274', 0.114, 0.115, 1.683, 0.013, 0.016, 0.016)
    if i == 6:
        _add_form(V, F, 'edbb65', [(1.698, 0.128, 0.145), (1.689, 0.211, 0.215), (1.7, 0.302, 0.312), (1.727, 0.345, 0.352), (1.74, 0.344, 0.35), (1.708, 0.294, 0.305), (1.706, 0.159, 0.171), (1.782, 0.152, 0.17), (1.841, 0.122, 0.136), (1.859, 0.105, 0.125), (1.841, 0.066, 0.086)], n=40)
        for j in range(5):
            _add_weave(V, F, '946032', 0, 0, 1.711 + j * 0.004, 0.244 + 0.021 * j, 0.251 + 0.021 * j, 0.0029)
        _add_form(V, F, INK, [(1.708, 0.161, 0.175), (1.754, 0.157, 0.174)], n=32)
        for j in range(22):
            a = pi * j / 11
            _add_oval(V, F, CREAM, 0.158 * cos(a), 0.175 * sin(a), 1.731, 0.009, 0.009, 0.009, 6)
    if i == 8:
        # Melchor: wide dark indigo felt brimmed traveler's hat with warm bronze band & brass buckle
        _add_felt_hat(V, F, felt_hex='1c2a48', shadow_hex='141f36', band_hex=accent, buckle_hex=METAL)
    if i == 9:
        # Candelaria: perched round brass spectacles on her forehead
        _add_forehead_spectacles(V, F, brass_hex=METAL, hi_brass_hex='f6d17a', lens_hex='b4ecee', glint_hex='f4ffff')

    # Bake full headwear/accessories palette into vertex colours (`Pigmento`) for glTF
    pigments = [None] * len(V)
    for face, c in F:
        col_rgb = tuple(int(c[j : j + 2], 16) for j in (0, 2, 4))
        for idx in face:
            pigments[idx] = col_rgb
    F[:] = [(face, 'Tocado') for face, _ in F]

    if i < 8:
        verts, faces = sculpt(i, hair)
    else:
        verts, faces = sculpt_extended(who, hair)

    offset = len(V)
    for v, c in verts:
        V.append(v)
        pigments.append(c)
    for face, kind in faces:
        F.append((tuple(offset + j for j in face), kind))
    commit('head', pigments=pigments)
    return parts


def _get_tinte_material(h, materials_cache, use_metallic_prefix=False):
    cache_key = ('laton', h) if (use_metallic_prefix and h in METALLIC_HEXES) else h
    if cache_key not in materials_cache:
        is_metal = use_metallic_prefix and h in METALLIC_HEXES
        prefix = 'Tinte_laton_' if is_metal else 'Tinte_'
        m = bpy.data.materials.new(prefix + h)
        m.diffuse_color = tuple((int(h[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
        m.roughness = 0.28 if is_metal else 0.78
        materials_cache[cache_key] = m
    return materials_cache[cache_key]


def _get_head_material(name):
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        tree = mat.node_tree
        tint = tree.nodes.new('ShaderNodeVertexColor')
        tint.layer_name = 'Pigmento'
        base = tree.nodes.get('Principled BSDF')
        if base is None:
            base = next((n for n in tree.nodes if getattr(n, 'type', None) == 'BSDF_PRINCIPLED'), None)
        base.inputs['Roughness'].default_value = 0.27 if name == 'Ojo' else 0.64
        tree.links.new(tint.outputs['Color'], base.inputs['Base Color'])
    return mat


def build_character_blender(i, materials_cache=None):
    """Instantiate all 10 articulated Blender mesh objects for character `i` at identity transforms."""
    if bpy is None:
        raise RuntimeError('build_character_blender requires running inside Blender (bpy).')
    if materials_cache is None:
        materials_cache = {}
    who = CAST[i][0]
    parts_data = generate_character_parts(i)

    col = bpy.data.collections.new(who.title())
    bpy.context.scene.collection.children.link(col)
    bpy.ops.object.select_all(action='DESELECT')

    objects = []
    part_stats = {}
    for part in PARTS:
        pdata = parts_data[part]
        V = pdata['verts']
        F = pdata['faces']
        pigments = pdata['pigments']
        name = who + '_' + part

        m = bpy.data.meshes.new(name)
        m.from_pydata(V, [], [p for p, _ in F])
        if part == 'head':
            color = m.color_attributes.new(name='Pigmento', type='FLOAT_COLOR', domain='POINT')
            for point, c in zip(color.data, pigments):
                point.color = tuple((v / 255.0) ** 2.2 for v in c) + (1.0,)
            if hasattr(m.color_attributes, 'active_color_index'):
                m.color_attributes.active_color_index = 0
        palette = list(dict.fromkeys(c for _, c in F))
        for c in palette:
            if part == 'head':
                m.materials.append(_get_head_material(c))
            else:
                m.materials.append(_get_tinte_material(c, materials_cache, use_metallic_prefix=(i >= 10)))
        for poly, (_, c) in zip(m.polygons, F):
            poly.material_index = palette.index(c)
            poly.use_smooth = True
        m.validate()
        m.update()
        m.calc_loop_triangles()

        obj = bpy.data.objects.new(name, m)
        obj.location = (0.0, 0.0, 0.0)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)
        col.objects.link(obj)
        obj.select_set(True)
        objects.append(obj)

        part_stats[part] = {
            'name': name,
            'vertices': len(m.vertices),
            'triangles': len(m.loop_triangles),
            'materials': palette,
        }

    bpy.context.view_layer.update()
    return col, objects, part_stats


def export_character_glb(objects, filepath):
    """Export the 10 selected character parts to GLB with Draco disabled and COLOR_0 preserved."""
    if bpy is None:
        raise RuntimeError('export_character_glb requires running inside Blender (bpy).')
    if not hasattr(bpy.ops.export_scene, 'gltf'):
        import addon_utils
        addon_utils.enable('io_scene_gltf2', default_set=False, persistent=False)

    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.location = (0.0, 0.0, 0.0)
        obj.rotation_euler = (0.0, 0.0, 0.0)
        obj.scale = (1.0, 1.0, 1.0)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[-1]
    bpy.context.view_layer.update()

    raw = {
        'filepath': str(filepath),
        'export_format': 'GLB',
        'use_selection': True,
        'export_yup': True,
        'export_normals': True,
        'export_materials': 'EXPORT',
        'export_colors': True,
        'export_vertex_color': 'MATERIAL',
        'export_draco_mesh_compression_enable': False,
        'export_animations': False,
    }
    supported = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    kwargs = {k: v for k, v in raw.items() if k in supported}
    bpy.ops.export_scene.gltf(**kwargs)
    return os.path.getsize(filepath) if os.path.exists(filepath) else 0


def verify_glb_contract(filepath, who):
    """Parse an exported character GLB and assert every `empaquetar.cjs` / `retratos.cjs` contract."""
    data = Path(filepath).read_bytes()
    if len(data) < 28 or data[:4] != b'glTF':
        raise AssertionError(f'{filepath}: invalid glTF header')
    total_len = struct.unpack_from('<I', data, 8)[0]
    if total_len != len(data):
        raise AssertionError(f'{filepath}: GLB length mismatch ({total_len} != {len(data)})')
    json_len = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20 : 20 + json_len].decode('utf-8'))

    used_ext = set(doc.get('extensionsUsed') or [])
    if 'KHR_draco_mesh_compression' in used_ext:
        raise AssertionError(f'{filepath}: Draco compression must be disabled')

    expected_nodes = {f'{who}_{part}' for part in PARTS}
    mesh_nodes = [n for n in doc.get('nodes', []) if 'mesh' in n]
    found_nodes = {n.get('name') for n in mesh_nodes}
    if found_nodes != expected_nodes:
        raise AssertionError(f'{filepath}: expected nodes {sorted(expected_nodes)}, got {sorted(found_nodes)}')

    materials_list = doc.get('materials', [])
    accessors = doc.get('accessors', [])
    buffer_views = doc.get('bufferViews', [])

    total_verts = 0
    total_tris = 0
    head_verts = 0
    head_max_abs = 0.0
    head_mats = []
    all_mats = []
    gmin = [float('inf')] * 3
    gmax = [float('-inf')] * 3

    for node in mesh_nodes:
        for xf in ('translation', 'rotation', 'scale', 'matrix'):
            if xf in node:
                raise AssertionError(f'{filepath}: non-identity transform {xf!r} on {node["name"]}')
        mesh = doc['meshes'][node['mesh']]
        is_head = node['name'] == f'{who}_head'
        node_verts = 0
        for prim in mesh.get('primitives', []):
            attrs = prim.get('attributes', {})
            pos_acc = accessors[attrs['POSITION']]
            pos_bv = buffer_views[pos_acc['bufferView']]
            if pos_bv.get('byteStride') or pos_acc.get('sparse'):
                raise AssertionError(f'{filepath}: disallowed byteStride/sparse on {node["name"]}')
            cnt = int(pos_acc['count'])
            node_verts += cnt
            idx_acc = accessors[prim['indices']]
            total_tris += int(idx_acc['count']) // 3

            pmin = pos_acc.get('min') or [0.0, 0.0, 0.0]
            pmax = pos_acc.get('max') or [0.0, 0.0, 0.0]
            for axis in range(3):
                gmin[axis] = min(gmin[axis], float(pmin[axis]))
                gmax[axis] = max(gmax[axis], float(pmax[axis]))
                max_coord = max(abs(float(pmin[axis])), abs(float(pmax[axis])))
                if is_head:
                    head_max_abs = max(head_max_abs, max_coord)
                elif max_coord >= 32.0:
                    raise AssertionError(f'{filepath}: {node["name"]} exceeds 32m bound ({max_coord})')

            m_idx = prim.get('material')
            m_name = materials_list[m_idx].get('name', '') if m_idx is not None else ''
            if m_name and m_name not in all_mats:
                all_mats.append(m_name)
            if is_head:
                if 'COLOR_0' not in attrs:
                    raise AssertionError(f'{filepath}: missing COLOR_0 on {node["name"]}')
                if m_name and m_name not in head_mats:
                    head_mats.append(m_name)

        if node_verts <= 0 or node_verts >= 65536:
            raise AssertionError(f'{filepath}: {node["name"]} vertex count {node_verts} out of (0, 65536)')
        total_verts += node_verts
        if is_head:
            head_verts = node_verts
            if head_verts <= 20000:
                raise AssertionError(f'{filepath}: {node["name"]} vertex count {head_verts} <= 20000')
            if head_max_abs >= 2.04:
                raise AssertionError(f'{filepath}: {node["name"]} |v|={head_max_abs:.4f}m >= 2.04m')
            if 'Ojo' not in head_mats or 'Pestaña' not in head_mats:
                raise AssertionError(f'{filepath}: {node["name"]} missing Ojo/Pestaña materials ({head_mats})')

    return {
        'glb_bytes': len(data),
        'part_count': len(mesh_nodes),
        'parts': [f'{who}_{p}' for p in PARTS],
        'vertices': total_verts,
        'triangles': total_tris,
        'head_vertices': head_verts,
        'head_max_abs_m': round(head_max_abs, 4),
        'head_has_color_0': True,
        'head_materials': head_mats,
        'materials': all_mats,
        'bbox_m': {
            'min': [round(v, 4) for v in gmin],
            'max': [round(v, 4) for v in gmax],
            'size': [round(gmax[k] - gmin[k], 4) for k in range(3)],
        },
    }


def _run_direct_cli():
    out = Path(sys.argv[-1])
    (out / 'glb').mkdir(exist_ok=True, parents=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials_cache = {}
    center_offset = (len(CAST) - 1) * 0.5
    for i, row in enumerate(CAST):
        who = row[0]
        col, objects, _ = build_character_blender(i, materials_cache)
        glb_path = out / 'glb' / f'{who}.glb'
        export_character_glb(objects, glb_path)
        verify_glb_contract(glb_path, who)
        for ob in col.objects:
            ob.location.x = (i - center_offset) * 0.94
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'reparto.blend'))


if __name__ == '__main__':
    _run_direct_cli()
