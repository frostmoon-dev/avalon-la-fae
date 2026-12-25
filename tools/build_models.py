"""Builds the game's 3D houses and landmarks in Blender and writes js/models.js.

    python3 -m venv v && v/bin/pip install bpy numpy
    v/bin/python tools/build_models.py            # everything
    v/bin/python tools/build_models.py york       # only models whose name starts with "york" (written to --out)

The walls keep the painted pictures in art/. Each window, door and beam in a picture is listed below in
pixels of that picture drawn 1500 wide, and is pushed in or out of the wall by some centimetres.
Units are metres, y is up, and a house stands with its picture's bottom edge at y = 0.
"""
import sys, os, json, math, base64, random, multiprocessing
import numpy as np
import bpy  # brings mathutils with it
from mathutils import Vector as V, geometry
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE = dict(roof=5, stone=5.4, wood=3.4, rock=6.5, thatch=4.6)  # metres before a drawn surface repeats (SURF in js/places.js)
PIC = dict(clock=(760, 1351), light=(760, 1351))                # every other picture is measured at 1500 x 844
pi = math.pi


class Model:
    """triangles, sorted by material and colour"""
    def __init__(s, name, reach=2.5): s.name, s.reach, s.t = name, reach, {}

    def tri(s, mat, col, p, uv, n):
        a, b, c = p; m = (b - a).cross(c - a)
        if m.length < 1e-7: return
        if m.dot(n) < 0: p, uv = (a, c, b), (uv[0], uv[2], uv[1])
        s.t.setdefault((mat, col), []).append((tuple(p), tuple(uv)))

    def flat(s, mat, col, p, n):
        """a flat polygon with the surface laid along it and up it"""
        k = SIZE.get(mat, 1); n = n.normalized(); up = V((0, 1, 0))
        t = V((1, 0, 0)) if abs(n.y) > .985 else up.cross(n).normalized(); w = V((0, 0, -1)) if abs(n.y) > .985 else n.cross(t)
        uv = [(q.dot(t) / k, q.dot(w) / k) for q in p]
        for i in range(1, len(p) - 1): s.tri(mat, col, (p[0], p[i], p[i + 1]), (uv[0], uv[i], uv[i + 1]), n)

    def hull(s, mat, col, rings, caps=(1, 1)):
        """rings of points joined one to the next, closed at the ends"""
        mid = sum((q for r in rings for q in r), V((0, 0, 0))) / sum(len(r) for r in rings)
        for a, b in zip(rings, rings[1:]):
            m = len(a); o = (sum(a, V((0, 0, 0))) + sum(b, V((0, 0, 0)))) / (2 * m)
            for i in range(m):
                q = [a[i], a[(i + 1) % m], b[(i + 1) % m], b[i]]; c = sum(q, V((0, 0, 0))) / 4; n = (q[2] - q[0]).cross(q[3] - q[1])
                if n.length < 1e-6: continue
                s.flat(mat, col, q, n if n.dot(c - o) > 0 else -n)
        for r, o, on in ((rings[0], rings[1], caps[0]), (rings[-1], rings[-2], caps[1])):
            if on and (r[0] - r[len(r) // 2]).length > 1e-4:
                n = sum(((r[i] - r[0]).cross(r[i + 1] - r[0]) for i in range(1, len(r) - 1)), V((0, 0, 0))); d = r[0] - o[0]; s.flat(mat, col, r, n if n.dot(d) > 0 else -n)

    def box(s, mat, col, x, y, z, w, h, d, ry=0, rz=0, rx=0, taper=1, skip=''):
        """w x h x d, standing on (x, y, z)"""
        c, k = math.cos(ry), math.sin(ry); cz, sz = math.cos(rz), math.sin(rz); cx, sx = math.cos(rx), math.sin(rx)
        def P(a, b, e):
            b, e = b * cx - e * sx, b * sx + e * cx; a, b = a * cz - b * sz, a * sz + b * cz; return V((x + a * c + e * k, y + b, z - a * k + e * c))
        W, D = w / 2, d / 2; r = [[P(a * W * t, q, b * D * t) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for q, t in ((0, 1), (h, taper))]
        s.hull(mat, col, r, ('b' not in skip, 't' not in skip)); return s

    def lathe(s, mat, col, x, z, prof, seg, a0=0, caps=(1, 1), sx=1, sz=1):
        """a round thing: prof is a list of (radius, y)"""
        s.hull(mat, col, [[V((x + math.sin(a0 + i / seg * 2 * pi) * max(r, 1e-5) * sx, y, z + math.cos(a0 + i / seg * 2 * pi) * max(r, 1e-5) * sz)) for i in range(seg)] for r, y in prof], caps); return s

    def pack(s, blob):
        """soft shadows in the corners, then everything squeezed into bytes"""
        tr = [(k, p, uv) for k, l in s.t.items() for p, uv in l]
        vs = [q for _, p, _ in tr for q in p]; bv = BVHTree.FromPolygons(vs, [(i, i + 1, i + 2) for i in range(0, len(vs), 3)])
        rng = random.Random(5); rays = []
        for i in range(28): u = (i + .5) / 28; a = i * 2.39996; r = math.sqrt(u); rays.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
        acc = {}; keys = []
        for k, p, _ in tr:
            n = (p[1] - p[0]).cross(p[2] - p[0]).normalized(); t = (V((0, 1, 0)) if abs(n.y) < .9 else V((1, 0, 0))).cross(n).normalized(); b = n.cross(t); c = (p[0] + p[1] + p[2]) / 3
            for q in p:
                key = (k[0], tuple(round(v, 2) for v in q), tuple(round(v * 4) for v in n)); keys.append(key); o = q + (c - q).normalized() * min(.12, (c - q).length * .5) + n * .015; sky = 0
                for x, y, z in rays:
                    d = t * x + b * y + n * z; hit = bv.ray_cast(o, d, s.reach)[3]
                    sky += 1 if hit is None else (hit / s.reach) ** .7
                a = acc.setdefault(key, [0, 0]); a[0] += sky / len(rays); a[1] += 1
        parts = []; i = 0; top = max(max(abs(v) for v in q) for q in vs)
        for (mat, col), l in s.t.items():
            seen = {}; pos, uvs, ao, idx = [], [], [], []
            um = max(1e-6, max(max(abs(a), abs(b)) for _, uv in l for a, b in uv))
            for p, uv in l:
                for q, w in zip(p, uv):
                    a = acc[keys[i]]; i += 1; v = (*(round(c / top * 32767) for c in q), *(round(c / um * 32767) for c in w), round(255 * min(1, .38 + .66 * a[0] / a[1])))
                    if v not in seen: seen[v] = len(pos) // 3; pos += v[:3]; uvs += v[3:5]; ao.append(v[5])
                    idx.append(seen[v])
            assert len(ao) < 65536, (s.name, mat, len(ao))
            e = dict(m=mat, c=col, n=len(ao), i=len(idx), u=round(um, 5), at=len(blob))
            blob += np.array(pos, '<i2').tobytes() + np.array(uvs, '<i2').tobytes() + np.array(idx, '<u2').tobytes() + bytes(ao); blob += b'\0' * (len(blob) % 2); parts.append(e)
        return dict(s=round(top, 5), p=parts)


# ---- walls pushed in and out -------------------------------------------------------------------------------
def rect(a, b, c, d): return [(a, d), (c, d), (c, b), (a, b)]
def grow(r, x, t, b=None): return (r[0] - x, r[1] - t, r[2] + x, r[3] + (t if b is None else b))
def disc(x, y, r, n=16, ry=None): return [(x + math.cos(i / n * 2 * pi) * r, y + math.sin(i / n * 2 * pi) * (ry or r)) for i in range(n)]
def lancet(x0, top, x1, bot, spring=None, n=4):
    """a pointed arch; spring: how far down its sides start to lean in"""
    w = x1 - x0; m = (x0 + x1) / 2; sp = top + w * .8 if spring is None else spring; h = sp - top
    side = [(math.sin(i / n * pi / 2 * .92) / math.sin(pi / 2 * .92), i / n) for i in range(n + 1)]
    L = [(x0 + w / 2 * (1 - math.cos(math.asin(min(1, a * .999))) if t < 1 else 1) ** 1.0, sp - h * a) for a, t in side]; L[-1] = (m, top)
    return [(x0, bot)] + L + [(x0 + x1 - x, y) for x, y in reversed(L[:-1])] + [(x1, bot)]
def round_top(x0, top, x1, bot, n=8):
    r = (x1 - x0) / 2; m = (x0 + x1) / 2; return [(x1, bot), (x0, bot)] + [(m - r * math.cos(i / n * pi), top + r - r * math.sin(i / n * pi)) for i in range(n + 1)]
def clip(p, x0, y0, x1, y1):
    for ax, v, sg in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        o = []
        for i in range(len(p)):
            a, b = p[i - 1], p[i]; da, db = (a[ax] - v) * sg, (b[ax] - v) * sg
            if (da >= 0) != (db >= 0): t = da / (da - db); o.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            if db >= 0: o.append(b)
        p = o
        if len(p) < 3: return []
    return p
def inside(p, x, y):
    s = 0
    for i in range(len(p)):
        a, b = p[i - 1], p[i]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: s ^= 1
    return s

def relief(M, mat, col, box, W, H, P, shapes, rows=(), cols=(), edge=1):
    """a wall W x H showing the piece box = (x0, y0, x1, y1) of a picture. shapes: (outline, depth, [material, colour]); later ones lie on top.
    depth may be a function of the picture's y, or None for a hole. P(x, y, d) places a point of the wall in the world."""
    x0, y0, x1, y1 = box; X = lambda p: (p[0] - x0) / (x1 - x0) * W; Y = lambda p: (y1 - p[1]) / (y1 - y0) * H
    art = mat not in SIZE and mat not in ('pane', 'flat'); pw, ph = PIC.get(mat, (1500, 844)); sh = []; vs, es = [], []
    def loop(p):
        i = len(vs); vs.extend(V((X(q), Y(q))) for q in p); es.extend((i + k, i + (k + 1) % len(p)) for k in range(len(p)))
    loop([(x0, y1), (x1, y1), (x1, y0), (x0, y0)])
    for o in shapes:
        q = clip(o[0], x0, y0, x1, y1)
        if q: sh.append((q, *o[1:])); loop(q)
    for y in rows: vs.extend([V((0, y)), V((W, y))]); es.append((len(vs) - 2, len(vs) - 1))
    for x in cols: vs.extend([V((x, 0)), V((x, H))]); es.append((len(vs) - 2, len(vs) - 1))
    v, _, f, *_ = geometry.delaunay_2d_cdt(vs, es, [], 0, 1e-4); back = lambda q: (x0 + q[0] / W * (x1 - x0), y1 - q[1] / H * (y1 - y0))
    info = []; edges = {}
    for t in f:
        c = back(((v[t[0]].x + v[t[1]].x + v[t[2]].x) / 3, (v[t[0]].y + v[t[1]].y + v[t[2]].y) / 3)); d, m, k = 0, mat, col
        for o in sh:
            if inside(o[0], *c): d = o[1]; m, k = (o[2], o[3]) if len(o) > 2 else (mat, col)
        info.append((t, d, m, k, c))
        for i in range(3): edges.setdefault(tuple(sorted((t[i], t[(i + 1) % 3]))), []).append(len(info) - 1)
    D = lambda d, q: d(back(q)[1]) if callable(d) else d
    def uv(m, q, s=0, c=None):
        if m in SIZE: return (q[0] / SIZE[m] + s, q[1] / SIZE[m])
        a, b = back(q)
        if c: l = math.hypot(c[0] - a, c[1] - b) or 1; a += (c[0] - a) / l * min(3, l); b += (c[1] - b) / l * min(3, l)
        return (a / pw, 1 - b / ph)
    for t, d, m, k, c in info:
        if d is None: continue
        p = [P(v[i].x, v[i].y, D(d, v[i])) for i in t]; o = sum((v[i] for i in t), V((0, 0))) / 3; M.tri(m, k, p, [uv(m, v[i]) for i in t], P(o.x, o.y, 1) - P(o.x, o.y, 0))
    for (a, b), ts in edges.items():
        A, B = v[a], v[b]
        if len(ts) == 1:
            i = info[ts[0]]
            if i[1] is None or not edge: continue
            hi, lo, da, db = i, None, 0, 0
        else:
            i, j = info[ts[0]], info[ts[1]]
            if i[1] is None and j[1] is None: continue
            if j[1] is None: hi, lo, da, db = i, j, -.6, -.6
            elif i[1] is None: hi, lo, da, db = j, i, -.6, -.6
            else:
                hi, lo = (i, j) if D(i[1], A) + D(i[1], B) > D(j[1], A) + D(j[1], B) else (j, i); da, db = D(lo[1], A), D(lo[1], B)
        ha, hb = D(hi[1], A), D(hi[1], B)
        if ha - da < .004 and hb - db < .004: continue
        hc = V((X(hi[4]), Y(hi[4]))); mid = (A + B) / 2; out = (B - A).orthogonal().normalized(); out = out if out.dot(mid - hc) > 0 else -out
        n = P(mid.x + out.x * .05, mid.y + out.y * .05, ha) - P(mid.x, mid.y, ha); m, k = hi[2], hi[3]
        q = [P(A.x, A.y, da), P(B.x, B.y, db), P(B.x, B.y, hb), P(A.x, A.y, ha)]
        if m in SIZE: M.flat(m, k, q, n)
        else: u = [uv(m, A, 0, hi[4]), uv(m, B, 0, hi[4])]; w = [u[0], u[1], u[1], u[0]]; M.tri(m, k, (q[0], q[1], q[2]), w[:3], n); M.tri(m, k, (q[0], q[2], q[3]), (w[0], w[2], w[3]), n)

def face(cx, cz, ry, half, out, y0):
    """a flat wall: `out` metres from (cx, cz) looking along ry, `half` to either side, starting at height y0"""
    c, s = math.cos(ry), math.sin(ry); return lambda x, y, d: V((cx + (x - half) * c + (out + d) * s, y0 + y, cz - (x - half) * s + (out + d) * c))
def drum(cx, cz, y0, r0, r1, H, a0, a1, W, seg):
    """a round wall made of flat pieces, from angle a0 to a1"""
    st = (a1 - a0) / seg
    def P(x, y, d):
        t = x / W * seg; i = min(seg - 1, int(t + 1e-6)); f = t - i; A = a0 + i * st; B = A + st; r = r0 + (r1 - r0) * y / H + d
        return V((cx + (math.sin(A) * (1 - f) + math.sin(B) * f) * r, y0 + y, cz + (math.cos(A) * (1 - f) + math.cos(B) * f) * r))
    return P

# ---- what is painted where: outlines in picture pixels ------------------------------------------------------
def win(r, frame=11, sill=9, deep=-.17, out=.07): return [(rect(*grow(r, frame, frame + 2, frame)), out), (rect(r[0] - frame - 3, r[3] + 4, r[2] + frame + 3, r[3] + 4 + sill), out + .09), (rect(*r), deep)]
def flatten(l): return [q for g in l for q in g]
def pointed(c, top, bot, w=27, deep=-.24, n=3): return [(lancet(c - w - 11, top - 18, c + w + 11, bot + 2, n=n), .09), (rect(c - w - 13, bot + 2, c + w + 13, bot + 17), .17), (lancet(c - w, top, c + w, bot, n=n), deep)]
def band(y0, y1, d=.12, x0=-9, x1=1509): return (rect(x0, y0, x1, y1), d)

ART = {
 'london': dict(floors=(.024, .312, .555, .797, 1), shapes=
    [band(565, 598), band(357, 396), band(162, 200)] +
    flatten(win(r) for r in [(104, 55, 146, 136), (337, 43, 378, 123), (605, 51, 680, 117), (852, 44, 885, 116), (1120, 50, 1158, 128), (1353, 50, 1392, 127), (117, 245, 160, 327), (331, 231, 372, 312), (611, 237, 684, 313), (853, 235, 886, 313),
      (1352, 247, 1391, 325), (122, 441, 163, 522), (336, 430, 378, 513), (620, 438, 654, 518), (845, 438, 880, 518), (1116, 443, 1154, 522), (332, 655, 381, 735), (817, 655, 893, 744)]) +
    [(round_top(92, 614, 230, 800), .11), (round_top(113, 637, 211, 800), -.3), (rect(78, 797, 240, 830), .42), (rect(586, 640, 607, 824), .1), (rect(706, 640, 724, 824), .1), (rect(577, 620, 730, 642), .2), (round_top(607, 643, 706, 812), -.3), (rect(597, 810, 712, 830), .42)]),
 'dover': dict(floors=(0, .271, .507, .747, .986), shapes=
    [band(601, 630, .14), band(403, 428, .1), band(200, 225, .1), band(0, 22, .1)] +
    flatten(win((x - 23, y, x + 23, y + 63), 9, 11, -.15) for x in (135, 363, 636, 864, 1137, 1365) for y in (75, 277, 479)) +
    flatten([(rect(x - 23, 683, x + 23, 698), .1), (rect(x - 23, 759, x + 23, 771), .15), (rect(x - 13, 700, x + 13, 757), -.22)] for x in (100, 399, 600, 899, 1132, 1369)) +
    [(round_top(173, 651, 326, 850), .13), (round_top(192, 677, 301, 850), -.34), (round_top(675, 651, 826, 850), .13), (round_top(693, 677, 807, 850), -.34)]),
 'york': dict(floors=(0, .256, .5, .744, .986), shapes=
    [band(617, 638, .13), band(412, 432, .1), band(207, 227, .1), band(0, 20, .1)] +
    [(lancet(c - 29, t, c + 29, t + 113), -.1) for t in (42, 245, 449) for c in (212, 286, 712, 787, 1212, 1287)] +
    flatten([(rect(*grow(r, 6, 6)), .05), (rect(*r), -.18)] for r in [(92, 62, 165, 151), (333, 62, 408, 151), (1094, 62, 1168, 151), (594, 267, 667, 358), (834, 267, 908, 358), (92, 472, 166, 562), (594, 472, 667, 562), (1094, 472, 1167, 562), (1335, 472, 1409, 562)]) +
    [(rect(*r), .09) for r in [(591, 57, 667, 153), (831, 57, 907, 153), (1331, 57, 1411, 153), (91, 263, 171, 360), (327, 263, 409, 360), (1092, 263, 1177, 360), (1333, 263, 1411, 360), (327, 470, 409, 565), (829, 470, 909, 565)]] +
    [(lancet(x - 19, 694, x + 19, 771), -.2) for x in (127, 374, 623, 881, 1128, 1373)] + [(rect(1187, 680, 1326, 790), .06), (rect(1203, 688, 1311, 782), -.35),
      (rect(178, 660, 322, 850), .12), (rect(200, 679, 301, 850), -.25), (rect(677, 655, 824, 850), .12), (rect(697, 679, 805, 850), -.25)]),
 'edinburgh': dict(floors=(0, .324, .551, .777, 1), shapes=
    [band(180, 197, .15), band(372, 386, .15), band(560, 576, .18)] +
    flatten(pointed(c, t, t + 121) for t in (31, 219, 409, 607) for c in (115, 384, 615, 885, 1116, 1386)) +
    [(lancet(c - 31, t, c + 31, t + 129), -.17) for t in (30, 217, 407) for c in (250, 750, 1251)] +
    [(lancet(186, 588, 316, 790, 668), .14), (lancet(207, 606, 292, 785, 668), -.42), (lancet(668, 578, 832, 790, 668), .14), (lancet(705, 603, 795, 785, 668), -.42)] +
    flatten([(rect(c - 77, 781, c + 77, 797), .3), (rect(c - 80, 797, c + 80, 812), .56), (rect(c - 84, 812, c + 84, 828), .82), (rect(c - 88, 828, c + 88, 850), 1.08), (rect(c - 95, 764, c - 72, 850), .95), (rect(c + 72, 764, c + 95, 850), .95)] for c in (250, 750))),
 'orkney': dict(floors=(0, .254, .505, .756, 1), shapes=
    flatten([(rect(x - 20, 682, x + 20, 748), .07), (rect(x - 10, 690, x + 10, 742), -.26)] for x in (102, 397, 602, 897, 1129, 1377)) +
    [(rect(164, 672, 196, 850), .1), (rect(302, 672, 334, 850), .1), (rect(150, 643, 350, 673), .2), (rect(198, 675, 300, 850), -.32), (rect(664, 672, 696, 850), .09), (rect(804, 672, 836, 850), .09), (rect(660, 640, 838, 672), .19), (rect(697, 675, 803, 850), -.32)]),
}
ART['edinburgh']['side'] = [band(180, 197, .15), band(372, 386, .15), band(560, 576, .18)] + [(lancet(c - 27, t, c + 27, t + 121, n=3), -.24) for t in (31, 219, 409, 607) for c in (115, 384, 615, 885, 1116, 1386)]
WOOD, DARK = '#5a4a40', '#3b3038'


# ---- roofs --------------------------------------------------------------------------------------------------
def saddle(M, mat, col, W, D, H, y0, sag=.25, thick=.2, flare=.62, seg=5, cx=0, cz=0, turn=0, under=DARK, lift=0):
    """a roof with its ridge along z, a little swaybacked and kicked out at the eaves. returns its outline: height at a distance from the middle"""
    prof = [(1, 0), (.66, .34 * flare / .62), (.3, .69), (0, 1)]; w = W / 2
    def yy(a, t): return y0 + H * a - sag * math.sin(pi * t) * (.35 + .65 * a) + lift * (abs(t - .5) * 2) ** 2 * a
    c, s = math.cos(turn), math.sin(turn); R = lambda x, y, z: V((cx + x * c + z * s, y, cz - x * s + z * c)); K = SIZE.get(mat, 1); run = [0]
    for (a, b), (e, f) in zip(prof, prof[1:]): run.append(run[-1] + math.hypot((a - e) * w, (f - b) * H))
    for sd in (1, -1):
        for i in range(seg):
            t0, t1 = i / seg, (i + 1) / seg; z0, z1 = (t0 - .5) * D, (t1 - .5) * D
            for j in range(3):
                (a, b), (e, f) = prof[j], prof[j + 1]; q = [(a, b, t0, z0, run[j]), (a, b, t1, z1, run[j]), (e, f, t1, z1, run[j + 1]), (e, f, t0, z0, run[j + 1])]
                top = [R(sd * x * w, yy(h, t), z) for x, h, t, z, _ in q]; uv = [(sd * -z / K, r / K) for *_, z, r in q]; n = R(sd * H * (f - b), 0, 0) - R(0, 0, 0) + V((0, (a - e) * w, 0))
                M.tri(mat, col, top[:3], uv[:3], n); M.tri(mat, col, (top[0], top[2], top[3]), (uv[0], uv[2], uv[3]), n)
                if j == 0 or i in (0, seg - 1): low = [p - V((0, thick, 0)) for p in top]; M.flat('wood', under, low, -n)
            e = [R(sd * w, yy(0, t), z) for t, z in ((t0, z0), (t1, z1))]; M.flat(mat, col, [e[0] - V((0, thick, 0)), e[1] - V((0, thick, 0)), e[1], e[0]], R(sd, 0, 0) - R(0, 0, 0))
        for t, f in ((0, -1), (1, 1)):
            for (a, b), (e, g) in zip(prof, prof[1:]): z = (t - .5) * D; p = [R(sd * a * w, yy(b, t), z), R(sd * e * w, yy(g, t), z)]; M.flat(mat, col, [p[0] - V((0, thick, 0)), p[1] - V((0, thick, 0)), p[1], p[0]], R(0, 0, f) - R(0, 0, 0))
    def at(x, t=.5):
        a = min(1, abs(x) / w)
        for (p, q), (r, s2) in zip(prof, prof[1:]):
            if r <= a <= p: return yy(q + (s2 - q) * (p - a) / (p - r), t)
        return yy(0, t)
    at.R = R; at.prof = prof; at.w = w; at.D = D; at.yy = yy; return at
def barge(M, roof, col, h=.34, t=.13, out=.05):
    """boards along the two sloping edges of a gable"""
    for f in (0, 1):
        z = (f - .5) * roof.D + (out if f else -out)
        for sd in (1, -1):
            for (a, b), (e, g) in zip(roof.prof, roof.prof[1:]):
                p = [roof.R(sd * a * roof.w, roof.yy(b, f) + .06, z), roof.R(sd * e * roof.w, roof.yy(g, f) + .06, z)]; d = roof.R(0, 0, t / 2) - roof.R(0, 0, 0); q = [p[0], p[1], p[1] - V((0, h, 0)), p[0] - V((0, h, 0))]; M.hull('wood', col, [[v - d for v in q], [v + d for v in q]])
def gable_end(M, mat, col, roof, half, y0, z, hole=None, window=True, wcol=WOOD):
    """the pointed piece of wall under a roof, with a small attic window"""
    for f in (1, -1):
        pts = [(-half, y0)] + [(x, roof(x, 1 if f > 0 else 0) - .16) for x in np.linspace(-half, half, 9)] + [(half, y0)]; q = [roof.R(x, y, f * z) for x, y in pts]
        for i in range(1, 9): M.flat(mat, col, [q[i], q[i + 1], roof.R(pts[i + 1][0], y0, f * z), roof.R(pts[i][0], y0, f * z)], roof.R(0, 0, f) - roof.R(0, 0, 0))
        if window:
            top = roof(0, 1) - y0; w, h = .42, min(1.15, top * .33); b = y0 + top * .17; turn = lambda x, y, d: roof.R(x, y, f * (z + d)); P = lambda x, y, d: turn(f * x, y, d)
            relief(M, 'wood', wcol, (0, 0, 10, 14), w * 2 + .36, h + .4, lambda x, y, d: P(x - w - .18, b + y, d), [(lancet(2, 2.4, 8, 12, 6, 2), -.02, 'pane', '#e8b45e')] + [(rect(4.75, 2, 5.25, 12), .05), (rect(2, 7.4, 8, 7.9), .05)] if h > .9 else [(rect(2, 2.5, 8, 11.5), -.02, 'pane', '#e8b45e'), (rect(4.75, 2.5, 5.25, 11.5), .05)])
def chimney(M, x, y, z, h, w=.95, col='#75605f', pots=2):
    M.box('stone', col, x, y, z, w, h, w * .8, rz=.02); M.box('stone', col, x - h * .02, y + h, z, w * 1.28, .22, w * 1.08); M.box('stone', col, x - h * .02, y + h + .22, z, w * 1.05, .16, w * .86)
    for i in range(pots): M.lathe('flat', '#8d5a48', x - h * .02 + (i - (pots - 1) / 2) * .42, z, [(.17, y + h + .36), (.13, y + h + .62), (.17, y + h + .8)], 6, caps=(0, 1))
def dormer(M, roof, sd, z, mat, col, w=1.7, wallcol=WOOD, at=.56):
    """a little window standing out of the roof; sd: which side"""
    x = roof.w * at; y = roof(x) - .1; xi = roof.w * .16; ry = sd * pi / 2; c = lambda a, b, e: V((sd * (x + e), y + b, z - sd * a)); h = 1.25
    relief(M, 'wood', wallcol, (0, 0, 34, 26), w, h, lambda a, b, d: c(a - w / 2, b, d), [(rect(5, 4, 29, 22), .05), (rect(7, 6, 27, 20), -.08, 'pane', '#ffc56a'), (rect(16, 6, 18, 20), .02), (rect(7, 12, 27, 13.4), .02)])
    for s in (1, -1): M.flat('wood', wallcol, [c(s * w / 2, 0, 0), c(s * w / 2, h, 0), c(s * w / 2, h, xi - x)], V((0, 0, -sd * s)))
    top = 1.0; r = w / 2 + .25; K = SIZE[mat]
    for s in (1, -1):
        q = [c(s * r, h - .12, .3), c(0, h + top, .3), c(0, h + top, xi - x - .7), c(s * r, h - .12, xi - x - .1)]; n = V((0, r, -sd * s * (top + .12))); uv = [(0, 0), (0, .3), (.5, .3), (.5, 0)]; M.tri(mat, col, q[:3], uv[:3], n); M.tri(mat, col, (q[0], q[2], q[3]), (uv[0], uv[2], uv[3]), n); M.flat('wood', DARK, [p - V((0, .1, 0)) for p in q], -n)
        M.hull('wood', DARK, [[c(s * r, h - .24, e), c(s * r, h - .06, e), c(0, h + top + .06, e), c(0, h + top - .16, e)] for e in (.22, .34)])
    M.flat('wood', wallcol, [c(-r + .1, h, .02), c(r - .1, h, .02), c(0, h + top - .1, .02)], V((sd, 0, 0)))


# ---- houses -------------------------------------------------------------------------------------------------
def storey(M, town, w, d, y0, f0, f1, H, rows=(), cut=None):
    A = ART[town]; f = A['floors']; y1, yt = (1 - f0) * 844, (1 - f1) * 844
    for i, (ry, wide, out) in enumerate(((0, w, d / 2), (pi, w, d / 2), (pi / 2, d, w / 2), (-pi / 2, d, w / 2))):
        p = min(i, 2); relief(M, town, '', (p * 500 + 5, yt, p * 500 + 495, y1), wide, H, face(0, 0, ry, wide / 2, out, y0), A['shapes'] if i < 2 or 'side' not in A else A['side'], rows=[H - .4] + list(rows))
def corners(M, w, d, y0, h, mat, col, t=.34, blocks=0):
    for a in (-1, 1):
        for b in (-1, 1):
            if not blocks: M.box(mat, col, a * (w / 2 - t * .22), y0, b * (d / 2 - t * .22), t, h, t, rz=0, skip='bt'); continue
            n = max(2, round(h / .62))
            for i in range(n): l, s = (.86, .5) if i % 2 else (.5, .86); k = h / n; M.box(mat, col, a * (w / 2 - l / 2 + .07), y0 + i * k + .015, b * (d / 2 - s / 2 + .07), l, k - .03, s)

STYLE = {
 'london': dict(roof='roof', post=('wood', '#80685a', 0), gable=('wood', '#80685a'), pitch=1.0, sag=.42, flare=.5, chim=1), 'dover': dict(roof='roof', post=('wood', '#6b5a4c', 0), low=('stone', '@wall', 1), gable=('wood', '#8a7a68'), pitch=.86, sag=.22, flare=.62, chim=1),
 'york': dict(roof='roof', post=('wood', '#3f3b3c', 0), gable=('wood', '#5a4c46'), pitch=.98, sag=.3, flare=.56, chim=2), 'edinburgh': dict(roof='roof', post=('stone', '#716c72', 1), gable=('stone', '#716c72'), pitch=.95, sag=.12, flare=.68, chim=2),
 'orkney': dict(roof='thatch', post=('stone', '@wall', 1), gable=('stone', '@wall'), pitch=.72, sag=.3, flare=.8, chim=1), 'salisbury': dict(roof='thatch', post=('stone', '@wall', 1), gable=('stone', '@wall'), pitch=.86, sag=.26, flare=.78, chim=1),
}
def cottage_wall(M, w, d, y0, H, door, rows=()):
    """Salisbury: no picture, so doors and leaded windows are modelled from drawn stone, wood and glass. measured in centimetres"""
    G = '#f0bd62'
    def pane(x, y, a, b): # mullioned window with its top left corner at x, y
        o = [(rect(x - 14, y - 16, x + a + 14, y + b + 10), .07, 'stone', '#e9e0d0'), (rect(x - 20, y - 27, x + a + 20, y - 15), .16, 'stone', '#e9e0d0'), (rect(x - 20, y + b + 8, x + a + 20, y + b + 20), .17, 'stone', '#e9e0d0'), (rect(x, y, x + a, y + b), -.2, 'pane', G)]; n = max(2, round(a / 45))
        return o + [(rect(x + a * i / n - 3, y, x + a * i / n + 3, y + b), -.06, 'stone', '#cfc4b2') for i in range(1, n)] + [(rect(x, y + b * t - 1.6, x + a, y + b * t + 1.6), -.14, 'wood', DARK) for t in (.33, .66)]
    for i, (ry, wide, out) in enumerate(((0, w, d / 2), (pi, w, d / 2), (pi / 2, d, w / 2), (-pi / 2, d, w / 2))):
        cw, ch = wide * 100, H * 100; s = []
        if i < 2 and door:
            c = cw * (.5 if i else .34); s += [(lancet(c - 74, ch - 262, c + 74, ch + 5, ch - 190), .12, 'stone', '#e9e0d0'), (lancet(c - 54, ch - 236, c + 54, ch + 5, ch - 180), -.3, 'wood', '#a5633f'), (rect(c - 54, ch - 60, c + 54, ch - 52), -.25, 'wood', DARK), (rect(c - 54, ch - 160, c + 54, ch - 152), -.25, 'wood', DARK)] + pane(cw * (.72 if i == 0 else .1), ch - 205, 104, 96) + (pane(cw * .76, ch - 205, 104, 96) if i else [])
        else:
            for t in ((.16, .62) if door or i > 1 else (.14, .4, .7)): s += pane(cw * t, ch * .28 if not door else ch - 205, 92, 104 if not door else 92)
        relief(M, 'stone', '@wall', (0, 0, cw, ch), wide, H, face(0, 0, ry, wide / 2, out, y0), s, rows=[H - .4] + list(rows))

def house(town, lo, hi, var):
    S = STYLE[town]; M = Model(f'{town}{lo}{hi}{var}'); w, d, h1, h2 = 7, 8, 3 * lo, 3 * hi; W, D = (w * 1.12, d * 1.1) if hi else (w, d); H = h1 + h2; f = ART.get(town, dict(floors=[0] * 5))['floors']; stone = S['post'][0] == 'stone'
    M.box('stone', '#8d8791' if not stone else '@wall', 0, -1.6, 0, w + .3, 1.62, d + .3, skip='b')
    if town == 'salisbury': cottage_wall(M, w, d, 0, h1, 1); hi and cottage_wall(M, W, D, h1, h2, 0)
    else: storey(M, town, w, d, 0, f[0], f[lo], h1); hi and storey(M, town, W, D, h1, f[4 - hi], f[4], h2)
    m, c, bl = S.get('low', S['post']); corners(M, w, d, 0, h1, m, c, blocks=bl); m, c, bl = S['post']; hi and corners(M, W, D, h1, h2, m, c, blocks=bl)
    if hi: # the upper floor leans out over the lower
        jc = c if stone else {'york': '#4c4746', 'dover': '#8c7b69'}.get(town, '#6d584c'); jm = 'stone' if stone else 'wood'; M.box(jm, jc, 0, h1 - .2, 0, W + .14, .24, D + .14)
        for s in (1, -1):
            for i in range(5):
                x = (i - 2) * w * .215
                if stone: M.hull(jm, jc, [[V((x + a, y, s * z)) for y, z in ((h1 - .2, d / 2), (h1 - .2, D / 2 + .05), (h1 - .38, D / 2 + .02), (h1 - .72, d / 2))] for a in (-.17, .17)])
                else: M.box(jm, jc, x, h1 - .36, s * (D / 2 - .2), .17, .17, .56)
            if not stone and lo == 1:
                for a in (-1, 1): x = a * (w / 2 - .1); M.hull('wood', jc, [[V((x + e, y, s * z)) for y, z in ((h1 - .3, d / 2), (h1 - .3, D / 2 + .08), (h1 - .55, D / 2 - .02), (h1 - 1.35, d / 2 + .04))] for e in (-.12, .12)])
    RW, RD, RH = w * 1.35, d * 1.25, w * S['pitch']
    if town == 'edinburgh': # crow-stepped gables: the roof sits between two stone stairs
        R = saddle(M, 'roof', '@roof', W + .7, D - .5, RH, H - .12, S['sag'], .2, S['flare']); gz = D / 2
        for s in (1, -1):
            n = 6
            for i in range(n):
                a, b = i / n, (i + 1) / n; x = (W / 2 + .15) * (1 - a); y = R(x - (W / 2) / n * .9, .5) + .5; yb = H - .1
                for q in ((1, -1) if i < n - 1 else (1,)):
                    ww = (W / 2 + .15) / n if i < n - 1 else 2 * (W / 2 + .15) / n; M.box('stone', c, q * (x - ww / 2) if i < n - 1 else 0, yb, s * (gz - .24), ww, y - yb, .5, skip='b'); M.box('stone', c, q * (x - ww / 2) if i < n - 1 else 0, y, s * (gz - .24), ww + .1, .13, .66)
            P = lambda x, y, dd: V((s * x, H + 1 + y, s * (gz + .012 + dd))); relief(M, 'stone', c, (0, 0, 13, 26), 1.3, 2.6, lambda x, y, dd: P(x - .65, y, dd), [(lancet(1, 2, 12, 24, 9), .08), (lancet(3, 5, 10, 22, 10), -.005, 'pane', '#e8b45e'), (rect(6.1, 4, 6.9, 22), .05), (rect(2.4, 22, 10.6, 24), .16)], edge=1)
        for s in (1, -1): chimney(M, 0, R(0) - .2, s * (gz - .3), 2.4, 1.5, '#6b666c', 3)
        if var == 'b': # a corner turret hung from the wall
            x, z = W / 2, D / 2; b = H - 2.6; M.lathe('stone', c, x, z, [(.12, b - 1.5), (.5, b - .9), (.8, b - .5), (.95, b), (.95, b + 3.4), (1.1, b + 3.5), (1.1, b + 3.75)], 9, caps=(0, 1)); M.lathe('roof', '@roof', x, z, [(1.32, b + 3.7), (.7, b + 4.9), (.3, b + 6.2), (0, b + 7.6)], 9, caps=(1, 0)); M.lathe('flat', '#c9a86a', x, z, [(.05, b + 7.5), (.13, b + 7.8), (0, b + 8.3)], 5)
            for a in (.2, .8, 1.4): M.box('pane', '#ffc56a', x + math.sin(a) * .93, b + 1.2, z + math.cos(a) * .93, .26, 1.1, .12, ry=a)
    else:
        th = .44 if S['roof'] == 'thatch' else .2; R = saddle(M, S['roof'], '@roof', RW, RD, RH, H - .12, S['sag'], th, S['flare'], lift=.18 if town == 'london' else 0)
        m, c = S['gable']; gable_end(M, m, c, R, W / 2 - .02, H - .05, D / 2 - .02, wcol='#4d3f39' if m == 'wood' else '#8d8174')
        if m == 'wood': M.box('wood', DARK, 0, H - .14, D / 2, W + .2, .28, .3); M.box('wood', DARK, 0, H - .14, -D / 2, W + .2, .28, .3)
        if S['roof'] == 'roof':
            barge(M, R, '#4a3b36' if town != 'dover' else '#7a6857')
            for f0 in (0, 1): z = (f0 - .5) * RD; y = R(0, f0); M.lathe('wood', DARK, 0, z, [(.09, y - .3), (.09, y + .25), (.2, y + .45), (.07, y + .62), (0, y + 1.35)], 5)
            n = 7 # ridge tiles
            for i in range(n): t = (i + .5) / n; M.box('roof', '@roof', 0, R(0, t) - .06, (t - .5) * RD, .34, .2, RD / n - .06, taper=.55, skip='b')
        else: # thatch: a thick ridge, held down with rope and pegs
            for i in range(6): t = (i + .5) / 6; M.hull('thatch', '@roof', [[V((x, R(0, t) + yy, (t - .5) * RD + e)) for x, yy in ((-.62, -.72), (-.5, -.1), (0, .28), (.5, -.1), (.62, -.72))] for e in (-RD / 12, RD / 12)])
            for sd in (1, -1):
                for k in (.38, .8): M.hull('wood', '#7d6a4d', [[V((sd * R.w * k + a, R(R.w * k, t) + b, (t - .5) * RD)) for a, b in ((-.05, .02), (0, .1), (.05, .02))] for t in (0, .25, .5, .75, 1)])
        for i in range(S['chim']): q = 1 if i == 0 else -1; x = q * w * .27; z = q * d * .25; chimney(M, x, R(x, .5 + z / RD) - .3, z, RH * .62 + (.5 if var == 'b' else 0), 1, '#75605f' if town != 'dover' else '#a59a8c', 2)
        if var == 'b' and S['roof'] == 'roof': dormer(M, R, 1, -.9, 'roof', '@roof'); dormer(M, R, -1, .9, 'roof', '@roof')
    M.meta = dict(w=w, d=d, h1=h1, h2=h2); return M

# ---- landmarks, at their real size ---------------------------------------------------------------------------
def pinnacle(M, x, y, z, w, h, col, top=None, gold=0):
    """a slim square shaft with little gables and a tall cap"""
    M.box('stone', col, x, y, z, w, h * .42, w); M.box('stone', col, x, y + h * .42, z, w * 1.3, h * .04, w * 1.3); M.lathe('stone' if top is None else 'roof', top or col, x, z, [(w * .72, y + h * .46), (w * .36, y + h * .7), (0, y + h)], 4, a0=pi / 4, caps=(1, 0)); M.lathe('flat', '#c9a13f' if gold else '#8f8778', x, z, [(0, y + h * .95), (w * .2, y + h * 1.0), (0, y + h * 1.06)], 4)
def buttress(M, x, z, ry, y0, col, w=1.1, steps=((2.0, 6), (1.35, 12), (.8, 17)), cap=4.2):
    """a stepped buttress leaning on a wall at (x, z), standing out along ry"""
    c, s = math.cos(ry), math.sin(ry); lo = y0
    for out, hi in steps:
        P = lambda a, y, e: V((x + a * c + e * s, y, z - a * s + e * c)); M.hull('stone', col, [[P(a, lo, -.1), P(a, lo, out), P(a, hi - out * .5, out), P(a, hi, out * .55), P(a, hi, -.1)] for a in (-w / 2, w / 2)]); lo = hi - .9
    if cap: pinnacle(M, x + s * steps[-1][0] * .5, steps[-1][1] - .3, z + c * steps[-1][0] * .5, w * .8, cap, col)
def steep(M, W, D, H, y0, cx, cz, turn, col, seg=3, crest='#8f8778'):
    R = saddle(M, 'roof', col, W, D, H, y0, .0, .25, .62, seg, cx, cz, turn)
    n = max(3, round(D / 2.4))
    for i in range(n): t = (i + .5) / n; p = R.R(0, R(0, t) - .1, (t - .5) * D); M.box('flat', crest, p.x, p.y, p.z, .16, .75, .5, ry=turn, taper=.1, skip='b')
    return R
def parapet(M, P, L, y, h, col, n, thick=.5):
    """battlements along a wall: P(u, v, d) with u from 0 to L"""
    for i in range(n):
        a = (i + .16) / n * L; b = (i + .84) / n * L; M.hull('stone', col, [[P(u, y, -thick), P(u, y, .06), P(u, y + h, .06), P(u, y + h + .18, -thick / 2 + .03), P(u, y + h, -thick)] for u in (a, b)])
def spire(M, x, y, z, r, h, col, seg=8, bands=(.22, .45, .66), lights=1, ribs=.16):
    M.lathe('stone', col, x, z, [(r, y), (r * .97, y + .6)] + [(r * (1 - t) * .97, y + .6 + (h - .6) * t) for t in (.25, .5, .75, 1)], seg, a0=pi / seg, caps=(0, 0))
    for i in range(seg):
        a = pi / seg + i / seg * 2 * pi; q = lambda t, k: V((x + math.sin(a) * (r * .97 * (1 - t) + k), y + .6 + (h - .6) * t, z + math.cos(a) * (r * .97 * (1 - t) + k))); e = V((math.cos(a), 0, -math.sin(a))) * ribs; M.hull('stone', col, [[q(t, -.05) - e, q(t, .2), q(t, -.05) + e] for t in (0, .5, .985)])
    for t in bands: rr = r * .97 * (1 - t); M.lathe('stone', col, x, z, [(rr + .02, y + h * t - .5), (rr + .3, y + h * t - .2), (rr + .3, y + h * t + .25), (rr - .1, y + h * t + .6)], seg, a0=pi / seg)
    if lights:
        for i in range(4):
            ry = i * pi / 2; c, s = math.cos(ry), math.sin(ry); d = r * .9; w = r * .2; P = lambda a, b, e: V((x + a * c + (d + e) * s, y + b, z - a * s + (d + e) * c)); H = h * .1
            relief(M, 'stone', col, (0, 0, 20, 40), w * 2, H, lambda a, b, e: P(a - w, b + .5, e), [(lancet(3, 6, 17, 38, 16), -.35, 'pane', '#9ee0d0')])
            for k in (1, -1): M.flat('stone', col, [P(k * w, .5, 0), P(k * w, H + .5, 0), P(k * w, H + .5, -r * .4), P(k * w, .5, -r * .3)], P(k, 0, 0) - P(0, 0, 0)); M.flat('stone', col, [P(k * w * 1.25, H + .2, .12), P(0, H + w * 2.6, .12), P(0, H + w * 2.6, -r * .55), P(k * w * 1.25, H + .2, -r * .4)], P(k, .5, 0) - P(0, 0, 0))
            M.flat('stone', col, [P(-w, H + .5, 0), P(w, H + .5, 0), P(0, H + w * 2.4, 0)], P(0, 0, 1) - P(0, 0, 0))

CWIN = lambda c, t, b, w: [(lancet(c - w - 12, t - 18, c + w + 12, b + 4, n=5), .16), (rect(c - w - 14, b + 2, c + w + 14, b + 12), .3), (lancet(c - w, t, c + w, b, n=5), -.45), (rect(c - 2.5, t + 80, c + 2.5, b), -.2), (rect(c - w * .52 - 2, t + 85, c - w * .52 + 2, b), -.26), (rect(c + w * .52 - 2, t + 85, c + w * .52 + 2, b), -.26)]
def cathedral():
    M = Model('cathedral', 5); st, sh, gr, pic = '#d9d2c3', '#cbc3b4', '#4f9a86', 'cathedral'; K = 844 / 19
    slate = lambda y: 1.5 - 1.5 * max(0, min(1, (428 - y) / 58)); low = [(rect(480, 428, 1010, 850), 1.5), (rect(480, 370, 1010, 428), slate)]
    def bays(cs): return low + [(rect(480, 44, 1010, 78), .3), (rect(480, 428, 1010, 470), 1.72)] + flatten(CWIN(c, 128, 342, 48) for c in cs) + flatten([(o[0], o[1] + 1.5) for o in CWIN(c, 505, 708, 46)] for c in cs)
    y1 = 844 * (1 - .003); y0 = 844 * (1 - .985)
    for i in range(-4, 4): # the long walls, one bay between each pair of buttresses
        a, b = max(-27, i * 7.4 + 2), min(27, (i + 1) * 7.4 + 2)
        if b - a < 2: continue
        big = b - a > 5; x0, x1 = (.341 * 1500, .559 * 1500) if big else (.341 * 1500, .441 * 1500)
        for f in (1, -1): relief(M, pic, '', (x0, y0, x1, y1), b - a, 19, face(0, (a + b) / 2, f * pi / 2, (b - a) / 2, 6.5, 0), bays((575, 750) if big else (575,)))
    for i in range(-3, 4):
        for f in (1, -1): buttress(M, f * 6.5, i * 7.4 + 2, f * pi / 2, -1.5, sh, 1.15, ((2.9, 8.5), (1.5, 14), (.9, 19)), 5)
    # west front: porch, rose window, turrets
    W0, W1 = .012 * 1500, .327 * 1500; rose = [(disc(252, 222, 122, 24), .3), (disc(252, 222, 106, 24), -.5)]
    porch = [(rect(-9, 350, 1500, 364), .3), (rect(-9, 458, 1500, 474), .3), (rect(0, 0, 68, 850), .5), (rect(436, 0, 500, 850), .5), ([(120, 640), (252, 420), (384, 640)], .9), (rect(120, 636, 384, 850), .9), (lancet(140, 530, 364, 850, 690), .45), (lancet(166, 560, 338, 850, 700), -.1), (rect(192, 684, 312, 834), -.7), (rect(130, 830, 374, 850), 1.5)]
    arc = [(lancet(82 + i * 44, 384, 112 + i * 44, 458, 402), -.18) for i in range(8)]
    relief(M, pic, '', (W0, y0, W1, y1), 13, 19, face(0, 0, 0, 6.5, 27, 0), rose + arc + porch)
    relief(M, pic, '', (.341 * 1500, y0, .559 * 1500, y1), 13, 19, face(0, 0, pi, 6.5, 27, 0), [(rect(480, 44, 1010, 78), .3)] + flatten(CWIN(c, 128, 342, 48) + CWIN(c, 505, 708, 46) for c in (575, 750)))
    for z, f in ((27, 1), (-27, -1)):
        R = 9.4; M.flat('stone', st, [V((-6.5, 19, z)), V((6.5, 19, z)), V((0, 19 + R, z))], V((0, 0, f)))
        relief(M, 'stone', st, (0, 0, 40, 40), 4, 4, lambda x, y, d, z=z, f=f: V((f * (x - 2), 20 + y, z + f * (d + .05))), [(disc(20, 20, 18, 16), .15), (disc(20, 20, 14, 16), -.02, 'pane', '#9ee0d0'), (rect(18.6, 6, 21.4, 34), .08), (rect(6, 18.6, 34, 21.4), .08)], edge=0)
        for k in (1, -1): M.hull('stone', sh, [[V((k * 7.6, 18.6, z + e)), V((0, 19.2 + R + .5, z + e)), V((0, 18.3 + R, z + e)), V((k * 6.6, 18.2, z + e))] for e in (-.35, .35)]); M.lathe('stone', st, k * 7, z, [(1.35, -1.5), (1.35, 20), (1.6, 20.3), (1.6, 20.9)], 8, a0=pi / 8, caps=(0, 1)); spire(M, k * 7, 20.8, z, 1.35, 10.5, gr if 0 else st, 8, (.3,), 0, .06)
        M.lathe('flat', '#c9a13f', 0, z, [(0, 19 + R + .3), (.28, 19 + R + 1), (0, 19 + R + 2)], 5)
    steep(M, 14.6, 53.4, 9, 19, 0, 0, 0, gr, 4)
    for f in (1, -1): # transepts
        relief(M, pic, '', (W0, y0, W1, y1), 11, 17, face(0, -4, f * pi / 2, 5.5, 20, 0), rose + arc + porch)
        for q in (1, -1):
            relief(M, pic, '', (.341 * 1500, y0, .665 * 1500, y1), 13.4, 17, face(f * 13.3, -4, 0 if q > 0 else pi, 6.7, 5.5, 0), [(rect(480, 44, 1010, 78), .3), (rect(642, 60, 684, 850), .6), (rect(816, 60, 858, 850), .6)] + flatten(CWIN(c, 128, 342, 48) + CWIN(c, 505, 708, 46) for c in (575, 750, 925)))
            M.lathe('stone', st, f * 20, -4 + q * 5.6, [(1.1, -1.5), (1.1, 18), (1.35, 18.3), (1.35, 18.9)], 8, a0=pi / 8, caps=(0, 1)); spire(M, f * 20, 18.8, -4 + q * 5.6, 1.1, 8, st, 8, (.3,), 0, .05)
        M.flat('stone', st, [V((f * 20, 17, -9.5)), V((f * 20, 17, 1.5)), V((f * 20, 24.8, -4))], V((f, 0, 0)))
    steep(M, 12.4, 39.6, 7.5, 17, 0, -4, pi / 2, gr, 4)
    # the crossing tower and its great spire
    sh_t = [(rect(1000, 62, 1500, 84), .45), (rect(1000, 438, 1500, 468), .45), (rect(1000, 0, 1115, 850), .55), (rect(1390, 0, 1500, 850), .55)] + flatten([(lancet(c - 66, 106, c + 66, 428, 200), .18), (lancet(c - 48, 134, c + 48, 424, 210), -.4)] for c in (1176, 1324)) + [(lancet(c - 9, t, c + 9, b), -.75) for c in (1176, 1324) for t, b in ((238, 302), (336, 402), (552, 650))]
    for i in range(4): relief(M, pic, '', (.672 * 1500, y0, .952 * 1500, y1), 13.5, 26, face(0, -4, i * pi / 2, 6.75, 6.75, 10), sh_t)
    M.box('stone', st, 0, 36, -4, 15, .7, 15); M.box('stone', st, 0, 10, -4, 13.4, .2, 13.4)
    for i in range(4): parapet(M, face(0, -4, i * pi / 2, 7.3, 7.3, 0), 14.6, 36.7, .8, st, 7, .45)
    for a in (-1, 1):
        for b in (-1, 1): M.lathe('stone', st, a * 6.7, -4 + b * 6.7, [(1.5, 34), (1.5, 40), (1.8, 40.3), (1.8, 41)], 8, a0=pi / 8); spire(M, a * 6.7, 40.9, -4 + b * 6.7, 1.5, 13, st, 8, (.25, .55), 0, .07)
    spire(M, 0, 36.6, -4, 6.4, 61, st); M.lathe('flat', '#caa94f', 0, -4, [(.16, 97), (.16, 99), (.6, 99.5), (.16, 100.1), (.12, 103), (0, 103.4)], 6)
    return M

def minster():
    M = Model('minster', 5); st, sh, sl, pic = '#e6d9c8', '#cdbfae', '#6d6f8a', 'minster'; y1, y0 = 844 * (1 - .005), 844 * (1 - .985)
    slate = lambda y: 1.3 - 1.3 * max(0, min(1, (430 - y) / 58)); hi = [(565, 142, 350, 48), (750, 142, 350, 48), (935, 142, 350, 48)]; lo = [(565, 522, 708, 41), (750, 522, 708, 41), (935, 522, 708, 41)]
    def bays(aisle):
        k = 1.3 if aisle else 0; o = [(rect(480, 430, 1060, 850), k), (rect(480, 372, 1060, 430), slate if aisle else 0), (rect(480, 430, 1060, 472), k + .2)] + [(rect(480, 56, 1060, 88), .3)]
        return o + flatten(CWIN(*w) for w in hi) + flatten([(q[0], q[1] + k) for q in CWIN(*w)] for w in lo)
    for f in (1, -1):
        L = 34 / 3
        for i in range(3): relief(M, pic, '', (.327 * 1500, y0, .678 * 1500, y1), L, 17, face(0, -33 + L * (i + .5), f * pi / 2, L / 2, 6, 0), bays(1))
        for i in range(10):
            z = -33 + L * i / 3
            if not (-26.5 < z < -13.5) and z < -3: buttress(M, f * 6, z, f * pi / 2, -1.5, sh, .95, ((2.5, 7.6), (1.4, 12.5), (.8, 17)), 4.4)
        relief(M, pic, '', (.032 * 1500, y0, .315 * 1500, y1), 10, 15, face(0, -20, f * pi / 2, 5, 16, 0), [(disc(260, 230, 106, 24), .28), (disc(260, 230, 92, 24), -.45), (rect(-9, 338, 1500, 352), .28), (rect(0, 0, 100, 850), .45), (rect(420, 0, 500, 850), .45), ([(135, 625), (260, 415), (385, 625)], .7), (rect(135, 622, 385, 850), .7), (lancet(150, 510, 372, 850, 680), .3), (lancet(178, 545, 342, 850, 690), -.15), (lancet(200, 585, 320, 820, 670), -.6)])
        for q in (1, -1):
            relief(M, pic, '', (.327 * 1500, y0, .678 * 1500, y1), 10, 15, face(f * 11, -20, 0 if q > 0 else pi, 5, 5, 0), bays(0)); M.lathe('stone', st, f * 16, -20 + q * 5, [(1, -1.5), (1, 16), (1.2, 16.3), (1.2, 16.9)], 8, a0=pi / 8, caps=(0, 1)); spire(M, f * 16, 16.8, -20 + q * 5, 1, 7, st, 8, (.3,), 0, .05)
        M.flat('stone', st, [V((f * 16, 15, -25)), V((f * 16, 15, -15)), V((f * 16, 21.6, -20))], V((f, 0, 0)))
    relief(M, pic, '', (.327 * 1500, y0, .678 * 1500, y1), 12, 17, face(0, 0, pi, 6, 33, 0), bays(0)); M.flat('stone', st, [V((-6, 17, -33)), V((6, 17, -33)), V((0, 25, -33))], V((0, 0, -1)))
    steep(M, 13.6, 35, 8, 17, 0, -16, 0, sl, 4); steep(M, 11, 32.6, 6.5, 15, 0, -20, pi / 2, sl, 4)
    # west front between the towers
    relief(M, pic, '', (.095 * 1500, y0, .253 * 1500, y1), 6.6, 23.4, face(0, 0, 0, 3.3, 1.78, 0), [(disc(260, 230, 106, 24), .28), (disc(260, 230, 92, 24), -.5), (rect(-9, 338, 1500, 352), .28), ([(130, 625), (260, 412), (390, 625)], .8), (rect(130, 622, 390, 850), .8), (lancet(150, 505, 372, 850, 680), .35), (lancet(178, 545, 342, 850, 690), -.2), (lancet(200, 585, 320, 820, 670), -.8), (rect(120, 822, 400, 850), 1.4)])
    M.box('stone', st, 0, 0, -.1, 6.6, 23.55, 1.9, skip='b'); parapet(M, face(0, 0, 0, 3.3, 1.8, 0), 6.6, 23.6, .8, st, 4)
    bell = [(rect(1000, 330, 1500, 346), .4), (rect(1000, 716, 1500, 730), .4), (rect(1000, 482, 1500, 500), .3), (rect(1000, 0, 1118, 850), .42), (rect(1378, 0, 1500, 850), .42)] + flatten([(lancet(c - 58, 26, c + 58, 326, 112), .16), (lancet(c - 43, 48, c + 43, 312, 118), -.35), (rect(c - 5, 120, c + 5, 312), -.05)] for c in (1184, 1314)) + flatten([(lancet(c - 30, 550, c + 30, 702, 596), .16), (lancet(c - 16, 574, c + 16, 692, 602), -.4)] for c in (1184, 1316))
    b0, b1 = .702 * 1500, .957 * 1500
    for f in (1, -1):
        for a, h, full in ((0, 17, 0), (17, 17, 1)):
            for i in range(4):
                if a == 0 and i == 2: continue
                relief(M, pic, '', (b0, y0, b1, y1), 7.5, h, face(f * 7, 2, i * pi / 2, 3.75, 3.75, a), bell)
        M.box('stone', st, f * 7, 34, 2, 8.6, .6, 8.6); M.box('stone', st, f * 7, 16.7, 2, 8.5, .5, 8.5)
        for i in range(4): parapet(M, face(f * 7, 2, i * pi / 2, 4.2, 4.2, 0), 8.4, 34.6, .8, st, 5, .4)
        for a in (-1, 1):
            for b in (-1, 1): pinnacle(M, f * 7 + a * 3.8, 34.4, 2 + b * 3.8, 1.25, 8, st)
        for a in (-1, 1): buttress(M, f * 7 + a * 3.4, 5.75, 0, -1.5, sh, .95, ((1.9, 9), (1.3, 19), (.8, 30)), 0)
        buttress(M, f * 10.75, 5.0, f * pi / 2, -1.5, sh, .95, ((1.9, 9), (1.3, 19), (.8, 30)), 0); buttress(M, f * 10.75, -1.0, f * pi / 2, -1.5, sh, .95, ((1.9, 9), (1.3, 19), (.8, 30)), 0)
    for i in range(4): relief(M, pic, '', (b0, y0, b1, y1), 11, 23, face(0, -20, i * pi / 2, 5.5, 5.5, 8), bell)
    M.box('stone', st, 0, 31, -20, 12.2, .6, 12.2); M.box('stone', st, 0, 8, -20, 10.9, .1, 10.9)
    for i in range(4): parapet(M, face(0, -20, i * pi / 2, 6, 6, 0), 12, 31.6, .8, st, 6, .4)
    for a in (-1, 1):
        for b in (-1, 1): pinnacle(M, a * 5.5, 31.4, -20 + b * 5.5, 1.4, 7.5, st)
    return M

def keep():
    """Edinburgh castle's great tower: 13 x 25 x 15"""
    M = Model('keep', 4); st, dk, sl = '#6c676d', '#5f5a62', '@roof'; pic = 'castle'
    door = [(rect(-9, 240, 1500, 256), .22), (rect(-9, 425, 1500, 442), .22), (rect(-9, 44, 1500, 66), .4), (rect(6, 260, 50, 850), .3), (rect(450, 0, 500, 850), .3)] + [(rect(c - 9, 66, c + 9, 102), .4) for c in (88, 143, 196, 250, 304, 358, 412)] + [(lancet(c - 21, 280, c + 21, 424, 318, n=3), -.16) for c in (74, 127, 183, 235, 290, 344, 398)] + [(rect(c - 6, 128, c + 6, 200), -.45) for c in (130, 369)] + [(lancet(108, 462, 392, 850, 640), .25), (lancet(140, 492, 360, 850, 650), -.15), (lancet(172, 534, 330, 850, 660), -.7)]
    wide = [(rect(500, 62, 1010, 80), .35), (rect(500, 424, 1010, 440), .2), (rect(500, 800, 1010, 850), .3), (rect(596, 0, 650, 850), .55), (rect(850, 0, 904, 850), .55)] + flatten([(lancet(674, t - 34, 826, b + 8, t + 60), .2), (lancet(706, t, 794, b, t + 60), -.5), (rect(747, t + 60, 753, b), -.25), (rect(690, b + 4, 810, b + 32), .38)] for t, b in ((150, 390), (512, 722))) + [(lancet(a, t + 10, b2, b, t + 70), -.4) for a, b2 in ((490, 537), (964, 1012)) for t, b in ((150, 390), (512, 722))]
    ya, yb = 844 * (1 - .004), 844 * (1 - .985)
    for ry, half, out, sh, x in ((0, 6.5, 7.5, wide, (502, 998)), (pi, 6.5, 7.5, wide, (502, 998)), (pi / 2, 7.5, 6.5, door, (6, 495)), (-pi / 2, 7.5, 6.5, wide, (502, 998))): relief(M, pic, '', (x[0], yb, x[1], ya), half * 2, 25, face(0, 0, ry, half, out, 0), sh)
    M.box('stone', dk, 0, -2, 0, 13.7, 2.1, 15.7); M.box('stone', dk, 0, 24.6, 0, 14.4, .9, 16.4)
    for i, (h, o) in enumerate(((7.2, 8.2), (7.2, 8.2), (8.2, 7.2), (8.2, 7.2))): parapet(M, face(0, 0, (0, pi, pi / 2, -pi / 2)[i], h, o, 0), h * 2, 25.5, 1.3, dk, 8, .55)
    R = steep(M, 11.4, 12.6, 9, 25.4, 0, 0, 0, sl, 4, '#c9a86a')
    for f in (1, -1): # crow-stepped ends with a lit window
        for i in range(7):
            x = 5.6 * (1 - i / 7); y = R(x - .8 if i < 6 else 0) + .7; M.box('stone', st, 0, 25.4, f * 6.4, x * 2, y - 25.4, .7, skip='b') if i == 6 else [M.box('stone', st, q * (x - .4), 25.4, f * 6.4, .8, y - 25.4, .7, skip='b') for q in (1, -1)]
        relief(M, 'stone', st, (0, 0, 20, 40), 2.2, 4.2, lambda x, y, d, f=f: V((f * (x - 1.1), 26.6 + y, f * (6.76 + d))), [(lancet(1, 2, 19, 38, 14), .14), (lancet(4, 6, 16, 36, 16), -.005, 'pane', '#ffd58a'), (rect(9.2, 6, 10.8, 36), .08)], edge=0); chimney(M, 0, 34, f * 6.3, 3, 1.6, dk, 3)
    for a in (-1, 1):
        for b in (-1, 1): # corner turrets
            x, z = a * 6.7, b * 7.7; M.lathe('stone', st, x, z, [(.2, 14.5), (.9, 15.6), (1.5, 16.5), (1.85, 17.6), (1.7, 17.8), (1.7, 28.2), (2.05, 28.6), (2.05, 29.3)], 10, caps=(0, 1)); M.lathe('roof', sl, x, z, [(2.4, 29.1), (1.35, 31.6), (.6, 34.2), (0, 37.4)], 10, caps=(1, 0)); M.lathe('flat', '#c9a86a', x, z, [(.06, 37), (.2, 37.7), (.05, 38.1), (0, 39.4)], 5)
            for t in (0, .8, -.8): ang = math.atan2(a, b) + t; M.box('pane', '#ffc56a', x + math.sin(ang) * 1.62, 23.5, z + math.cos(ang) * 1.62, .34, 1.9, .2, ry=ang); M.box('stone', dk, x + math.sin(ang) * 1.62, 23.2, z + math.cos(ang) * 1.62, .7, .25, .36, ry=ang)
    return M

def turret(art, roof=1):
    """a round tower of radius 3 and height 13; the game stretches it"""
    M = Model('turret_' + art, 3); r0, r1, H, seg = 3.36, 3, 13, 12; col = '@wall' if art == 'gate' else '#6c676d'
    if art == 'gate': box = (765, 13, 1485, 836); sh = [(rect(700, y - 4, 1500, y + 34), .16) for y in (188, 430)] + [(rect(700, 750, 1500, 850), .12)] + [(rect(x - 5, t, x + 5, t + 72), -.4) for t in (58, 300, 634) for x in (841, 1031, 1220, 1407)] + [(rect(x - 5, 508, x + 5, 578), -.4) for x in (937, 1125, 1312)]
    else: box = (1020, 13, 1485, 836); sh = [(rect(1000, a, 1500, b), .15) for a, b in ((242, 260), (424, 441), (596, 613))] + [(rect(1000, 778, 1500, 850), .14)] + [(rect(x - 5, a, x + 5, b), -.4) for x, a, b in ((1130, 128, 198), (1371, 128, 198), (1249, 302, 375), (1130, 482, 555), (1371, 482, 555), (1087, 660, 730), (1249, 660, 730), (1413, 660, 730))]
    for k in (0, 1): # the picture goes round twice, turned over the second time
        W = pi * 3.2; b = box if not k else (box[2], box[1], box[0], box[3]); P = drum(0, 0, 0, r0, r1, H - 1, k * pi, k * pi + pi, W, seg // 2)
        relief_flip(M, art, b, W, H - 1, P, sh, cols=[W * i / (seg // 2) for i in range(1, seg // 2)], flip=k)
    n = seg
    for i in range(n): a = (i + .5) / n * 2 * pi; M.box('stone', col, math.sin(a) * 3.12, H - 1.7, math.cos(a) * 3.12, .42, .8, .7, ry=a, skip='t') # corbels
    M.lathe('stone', col, 0, 0, [(3.0, H - 1.05), (3.55, H - .95), (3.55, H + .3)], seg, caps=(1, 1))
    for i in range(9 if art == 'gate' else 8): a = i / (9 if art == 'gate' else 8) * 2 * pi; M.box('stone', col, math.sin(a) * 3.32, H + .28, math.cos(a) * 3.32, 1.25, 1.0, .46, ry=a, skip='b'); M.box('stone', col, math.sin(a) * 3.32, H + 1.27, math.cos(a) * 3.32, 1.4, .14, .6, ry=a, taper=.8)
    M.lathe('stone', col, 0, 0, [(2.55, H + .3), (2.55, H + 1.5)], seg, caps=(0, 0)); M.lathe('roof', '@roof', 0, 0, [(3.15, H + 1.35), (2.0, H + 3.4), (.95, H + 6.3), (0, H + 10)], seg, caps=(1, 0)); M.lathe('flat', '#c9a13f', 0, 0, [(.07, H + 9.7), (.24, H + 10.4), (.06, H + 10.8), (0, H + 12.2)], 5)
    for i in range(3): a = i * 2.1 + .4; M.box('wood', DARK, math.sin(a) * 1.9, H + 3.1, math.cos(a) * 1.9, .9, 1.15, 1.1, ry=a); M.box('pane', '#ffc56a', math.sin(a) * 2.46, H + 3.3, math.cos(a) * 2.46, .5, .7, .06, ry=a); M.box('roof', '@roof', math.sin(a) * 1.95, H + 4.2, math.cos(a) * 1.95, 1.2, .5, 1.4, ry=a, taper=.1)
    return M
def relief_flip(M, mat, box, W, H, P, shapes, cols=(), flip=0):
    """the same wall with its picture mirrored"""
    if not flip: return relief(M, mat, '', box, W, H, P, shapes, cols=cols)
    b = (box[2], box[1], box[0], box[3]); relief(M, mat, '', b, W, H, lambda x, y, d: P(W - x, y, d), shapes, cols=cols)

def rampart(art):
    """a stretch of town wall 12 long, 9 high, 2.2 thick, along x"""
    M = Model('rampart_' + art, 3); L, H, t = 12, 9, 1.1; col = '@wall' if art == 'gate' else '#6c676d'
    if art == 'gate': box = (750, 13, 1492, 836); sh = [(rect(700, y - 4, 1500, y + 34), .2) for y in (188, 430)] + [(rect(700, 750, 1500, 850), .2)] + [(rect(x - 5, a, x + 5, a + 72), -.35) for a in (58, 300, 634) for x in (841, 1031, 1220, 1407)] + [(rect(x - 5, 508, x + 5, 578), -.35) for x in (937, 1125, 1312)]
    else: box = (1020, 13, 1485, 836); sh = [(rect(1000, a, 1500, b), .18) for a, b in ((242, 260), (424, 441), (596, 613))] + [(rect(1000, 778, 1500, 850), .2)] + [(rect(x - 5, a, x + 5, b), -.35) for x, a, b in ((1130, 128, 198), (1371, 128, 198), (1249, 302, 375), (1130, 482, 555), (1371, 482, 555), (1087, 660, 730), (1249, 660, 730), (1413, 660, 730))]
    for ry in (0, pi): relief(M, art, '', box, L, H, face(0, 0, ry, L / 2, t, 0), sh); parapet(M, face(0, 0, ry, L / 2, t + .12, 0), L, H, 1.15, col, 5, .5)
    M.box('stone', col, 0, H - .5, 0, L, .52, t * 2 + .3); M.box('stone', col, 0, -1.5, 0, L, 1.5, t * 2 + .3, skip='b')
    for x in (-L / 2, 0): # shallow buttresses
        for f in (1, -1): M.hull('stone', col, [[V((x + a, y, f * z)) for y, z in ((-1.5, t), (-1.5, t + .75), (5.2, t + .55), (6.6, t))] for a in (-.55, .55)], (1, 1))
    return M
def gatehouse():
    """the arch between York's gate towers: 12 wide, 4 deep, floor of the arch at y = 0"""
    M = Model('gatehouse', 4); col = '@wall'; L, H = 10, 15; hole = lancet(217, 480, 555, 900, 640, n=6); hole = [(x, y) for x, y in hole]
    box = (170, 100, 600, 745); X = lambda x: (x - box[0]) / 430 * L; Y = lambda y: (box[3] - y) / 645 * H; op = lancet(230, 408, 540, 760, 560, n=6)
    sh = [(rect(0, 266, 700, 282), .3), (rect(0, 420, 700, 440), .0), (rect(0, 150, 700, 166), .32)] + [(lancet(c - 18, 182, c + 18, 248, 204, n=3), -.25) for c in (241, 288, 336, 385, 433, 480, 528)] + [(lancet(c - 7, 290, c + 7, 376), -.4) for c in (278, 386, 493)] + [(lancet(206, 380, 564, 760, 552, n=6), .3), (op, None)]
    for ry in (0, pi): relief(M, 'gate', '', box, L, H, face(0, 0, ry, L / 2, 2, 0), sh)
    p = [(X(x) - L / 2, max(0, Y(y))) for x, y in op]; p = [q for i, q in enumerate(p)]
    for (a, b), (c, d) in zip(p, p[1:]): m = V((-(a + c) / 2, 6 - (b + d) / 2, 0)); M.flat('stone', col, [V((a, b, -1.5)), V((c, d, -1.5)), V((c, d, 1.5)), V((a, b, 1.5))], m)
    M.box('stone', col, 0, H - .1, 0, L, .5, 5.2)
    for ry in (0, pi): parapet(M, face(0, 0, ry, L / 2, 2.55, 0), L, H + .4, 1.1, col, 6, .5)
    for i in range(9): x = (i - 4) * .78; top = 7.4 - abs(x) * .55; M.box('flat', '#3a3636', x, 5.2, 0, .13, max(.4, top - 4.6), .13); M.lathe('flat', '#3a3636', x, 0, [(.02, 4.8), (.1, 5.2)], 4) # a raised portcullis
    for y in (5.6, 6.3): M.box('flat', '#3a3636', 0, y, 0, 6.6, .13, .1)
    steep(M, 4.6, 10.4, 3.4, H + .4, 0, 0, pi / 2, '@roof', 3, '#c9a13f'); return M

def clocktower():
    """London's bell tower, 10 x 10 and 46 high before its roof"""
    M = Model('clocktower', 4); pic = 'clock'; md = '#8b7466'; st = '#6e5f69'
    lancets = flatten([(lancet(343, t - 26, 417, t + 118, t + 14), .1), (rect(340, t + 116, 420, t + 130), .28), (lancet(356, t, 404, t + 114, t + 28), -.32)] for t in (420, 640, 860)) + flatten([(lancet(x - 17, 640, x + 17, 744, 662, n=3), .08), (rect(x - 22, 744, x + 22, 755), .2), (lancet(x - 10, 655, x + 10, 740, 672, n=3), -.25)] for x in (90, 669))
    beams = [(rect(-9, 578, 800, 607), .16), (rect(-9, 794, 800, 820), .16), (rect(-9, 350, 800, 382), .2), (rect(172, 380, 200, 1020), .1), (rect(562, 380, 588, 1020), .1), (rect(160, 1018, 600, 1050), .3), (rect(316, 380, 340, 1018), .07), (rect(420, 380, 444, 1018), .07)]
    H = 1351; ya, yb = H * (1 - 0), H * (1 - .735)
    door = [(round_top(270, 1060, 488, 1360), .28), (round_top(306, 1095, 454, 1360), -.4)]
    for i in range(4): relief(M, pic, '', (0, yb, 760, ya), 10, 13.0 * 992 / 760, face(0, 0, i * pi / 2, 5, 5, 2), beams + lancets + door)
    Y = 2 + 13.0 * 992 / 760 # the shaft, then one more tall stage with windows, then the clock
    for i in range(4): relief(M, pic, '', (0, H * (1 - .72), 760, H * (1 - .235)), 10, 34 - Y, face(0, 0, i * pi / 2, 5, 5, Y), beams + lancets)
    M.box('wood', md, 0, Y - .2, 0, 10.5, .5, 10.5); M.box('stone', '#6e666c', 0, -1.5, 0, 11, 3.6, 11)
    M.box('wood', md, 0, 33.4, 0, 12.4, .9, 12.4); M.box('wood', md, 0, 46, 0, 12.6, .7, 12.6)
    for i in range(4):
        P = face(0, 0, i * pi / 2, 5.5, 5.5, 34.2); relief(M, pic, '', (.322 * 760, H * (1 - .965), .678 * 760, H * (1 - .735)), 11, 11.8, P, [(disc(380, 217, 133, 28), .4), (disc(380, 217, 114, 28), .08)])
        for a in (-1, 1): # braces under the overhang
            for k in (-1, 0, 1):
                if a == 1: Q = face(0, 0, i * pi / 2, 0, 5, 0); M.hull('wood', md, [[Q(k * 3.6 + e, y, d) for y, d in ((33.5, 0), (33.5, 1.1), (33.0, 1.05), (31.2, .05))] for e in (-.2, .2)])
        for f in (-1, 1): Q = face(0, 0, i * pi / 2, 0, 5.5, 34.2); M.hull('wood', md, [[Q(f * 5.2 + a, y, d) for a, d in ((-.35, -.1), (-.35, .3), (.45, .3), (.45, -.1))] for y in (0, 11.8)])
    for i in range(4): # open belfry
        P = face(0, 0, i * pi / 2, 5.2, 5.2, 46.7); relief(M, 'wood', md, (0, 0, 104, 46), 10.4, 4.6, P, [(lancet(c - 13, 4, c + 13, 40, 18), .12) for c in (20, 52, 84)] + [(lancet(c - 9, 9, c + 9, 40, 20), -.5, 'pane', '#ffc56a') for c in (20, 52, 84)] + flatten([[(rect(c - 9, y, c + 9, y + 2), -.1) for y in (22, 28, 34)] for c in (20, 52, 84)]))
    M.box('wood', md, 0, 51.3, 0, 11.8, .5, 11.8); M.lathe('roof', '#2e6b6c', 0, 0, [(9.2, 51.5), (5.6, 54.6), (3.1, 60), (1.3, 66.5), (0, 73)], 4, a0=pi / 4, caps=(1, 0)); M.lathe('flat', '#c9a13f', 0, 0, [(.12, 72), (.12, 74), (.5, 74.6), (.12, 75.2), (0, 78)], 6)
    for a in (-1, 1):
        for b in (-1, 1): M.lathe('wood', md, a * 5.6, b * 5.6, [(.55, 46.6), (.55, 52.6), (.75, 52.8), (.75, 53.2)], 6); M.lathe('roof', '#2e6b6c', a * 5.6, b * 5.6, [(1.05, 53.1), (.5, 54.8), (0, 58)], 6, caps=(1, 0)); M.lathe('flat', '#c9a13f', a * 5.6, b * 5.6, [(0, 57.7), (.18, 58.2), (0, 59.2)], 4)
    for i in range(4): # gabled lights on the spire
        Q = face(0, 0, i * pi / 2, 0, 4.4, 54.2); relief(M, 'wood', md, (0, 0, 20, 26), 2, 2.6, lambda x, y, d: Q(x - 1, y, d), [(lancet(4, 4, 16, 24, 10), -.02, 'pane', '#ffc56a')])
        for s in (1, -1): M.flat('wood', md, [Q(s, 0, 0), Q(s, 2.6, 0), Q(s, 2.6, -1.6), Q(s, 0, -1)], Q(s, 0, 0) - Q(0, 0, 0)); M.flat('roof', '#2e6b6c', [Q(s * 1.35, 2.3, .25), Q(0, 4.4, .25), Q(0, 4.4, -2.4), Q(s * 1.35, 2.3, -1.6)], Q(s, 1, 0) - Q(0, 0, 0))
        M.flat('wood', md, [Q(-1, 2.6, 0), Q(1, 2.6, 0), Q(0, 4.2, 0)], Q(0, 0, 1) - Q(0, 0, 0))
    return M

def lighthouse():
    """radius 5.15 at the foot, 4.6 at 26 m, where the gallery starts"""
    M = Model('lighthouse', 4); H = 1351; seg = 16; sh = [(round_top(248, 1010, 506, 1360), .22), (round_top(306, 1070, 458, 1360), -.4), (rect(0, 1180, 246, 1200), .12), (rect(508, 1180, 760, 1200), .12)] + flatten([(disc(x, y, a, 14, b), .16), (disc(x, y, a * .62, 14, b * .62), -.25)] for x, y, a, b in ((380, 166, 60, 60), (380, 676, 60, 60), (79, 427, 42, 66), (688, 427, 44, 66))) + [(rect(456, y - 7, 540, y + 7), .16) for y in range(32, 1040, 62)]
    for k in (0, 1):
        W = pi * 4.9; P = drum(0, 0, 0, 5.15, 4.6, 25, k * pi - pi / 2, k * pi + pi / 2, W, 8); relief_flip(M, 'light', (0, 25, 760, 1345), W, 25, P, sh, cols=[W * i / 8 for i in range(1, 8)]) if not k else relief(M, 'light', '', (0, 25, 760, 1345), W, 25, lambda x, y, d, P=P: P(W - x, y, d), sh, cols=[W * i / 8 for i in range(1, 8)])
    st, red, ir = '#efe9dc', '#7d4038', '#3d3a40'; M.lathe('stone', st, 0, 0, [(5.4, -2), (5.4, .6), (5.2, .9)], seg, caps=(0, 1)); M.lathe('stone', st, 0, 0, [(4.62, 24.4), (5.0, 25), (6.1, 25.8), (6.1, 26.4)], seg)
    for i in range(12): a = i / 12 * 2 * pi; M.box('flat', ir, math.sin(a) * 5.85, 26.4, math.cos(a) * 5.85, .12, 1.25, .12, ry=a)
    for y in (27.0, 27.6): M.lathe('flat', ir, 0, 0, [(5.8, y), (5.92, y), (5.92, y + .1), (5.8, y + .1)], 12, caps=(0, 0))
    M.lathe('stone', st, 0, 0, [(3.3, 26.4), (3.3, 27.5), (3.5, 27.6), (3.5, 27.9)], 10); M.lathe('pane', '#ffe6a0', 0, 0, [(2.9, 27.9), (2.9, 31.6)], 10, caps=(0, 0))
    for i in range(10): a = i / 10 * 2 * pi; M.box('flat', ir, math.sin(a) * 2.95, 27.9, math.cos(a) * 2.95, .16, 3.7, .16, ry=a)
    M.lathe('flat', ir, 0, 0, [(3.0, 29.6), (3.05, 29.7), (3.0, 29.8)], 10, caps=(0, 0)); M.lathe('roof', red, 0, 0, [(3.9, 31.4), (3.75, 32), (2.9, 33.6), (1.4, 34.9), (.5, 35.4), (.5, 36.2)], 10); M.lathe('flat', '#caa94f', 0, 0, [(.1, 36), (.45, 36.6), (.1, 37.1), (.06, 39.4), (0, 39.5)], 6); return M

def bridgespan():
    """one arch of London bridge: 13 across (x), 11.6 along (z), road at y = 7.7; the pier is at z = 0"""
    M = Model('bridgespan', 5); c = '#7b7682'; L = 11.6; hw = 7.1
    for f in (1, -1):
        P = lambda x, y, d, f=f: V((f * (hw + d), y - 8, (x if f < 0 else L - x))); K = 1 / .1; op = [(28, 145)] + [(28 + 30 * (1 - math.cos(t)), 85 - 58 * math.sin(t) * 1.0) for t in np.linspace(0, pi / 2, 5)][:-1] + [(58, 25)] + [(88 - 30 * (1 - math.cos(t)), 85 - 58 * math.sin(t)) for t in np.linspace(pi / 2, 0, 5)][1:] + [(88, 145)]; op = [(x * 1.0, y + 12) for x, y in op]; ring = [(58 + (x - 58) * 1.16, y - (9 if y < 150 else -20)) for x, y in op]
        relief(M, 'stone', c, (0, 0, 116, 157), L, 15.7, P, [(rect(0, 0, 116, 14), .22), (ring, .16, 'stone', '#8d8791'), (op, None)])
    for (a, b), (e, g) in zip(op, op[1:]): y0, y1 = 7.7 - b / 10, 7.7 - g / 10; M.flat('stone', c, [V((-hw + .55, y0, a / 10)), V((hw - .55, y0, a / 10)), V((hw - .55, y1, e / 10)), V((-hw + .55, y1, e / 10))], V((0, 2 - (y0 + y1) / 2, 5.8 - (a + e) / 20)))
    for f in (1, -1): M.hull('stone', c, [[V((f * x, y, z)) for x, z in ((hw - .2, -2.4), (hw + 2.3, 0), (hw - .2, 2.4))] for y in (-8, 2.6)]); M.hull('stone', c, [[V((f * (hw - .2), 2.6, -2.4)), V((f * (hw + 2.3), 2.6, 0)), V((f * (hw - .2), 2.6, 2.4))], [V((f * (hw - .2), 5, -.3)), V((f * (hw + .1), 5, 0)), V((f * (hw - .2), 5, .3))]], (0, 0))
    M.flat('stone', '#8d8791', [V((-hw, 7.7, 0)), V((hw, 7.7, 0)), V((hw, 7.7, L)), V((-hw, 7.7, L))], V((0, 1, 0))); return M

def standing(i):
    """a weathered stone, 1 wide and 1 high, from a lump pushed about by noise"""
    import bmesh; from mathutils import noise
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=.5); o = V((i * 7.1, i * 3.3, i * 5.7)); r = random.Random(i)
    lean = r.uniform(-.1, .1); cut = r.uniform(-.35, .35)
    for v in bm.verts:
        p = v.co.copy(); q = V([math.copysign(abs(c * 2) ** .45, c) / 2 for c in p]); t = q.y + .5; n = noise.noise(q * 2.2 + o) * .16 + noise.noise(q * 6 + o) * .045; k = (1.06 - .34 * t ** 1.6) * (1 + n)
        v.co = V((q.x * k + lean * t * t, t * (1 + (q.x * cut if t > .6 else 0)) * .97 + n * .1 * t, q.z * k))
    me = bpy.data.meshes.new('s'); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); ob = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = .22
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); M = Model(f'stone{i}', .5)
    for t in e.loop_triangles: a, b, c = (V(e.vertices[k].co) for k in t.vertices); M.flat('rock', '@wall', [a, b, c], (b - a).cross(c - a))
    return M

LIST = {}
def add(name, f): LIST[name] = f
for t, l in dict(london=('11a', '12a', '12b', '22a', '22b', '23a', '23b'), dover=('11a',), york=('11a', '12a', '12b', '22a', '22b'), edinburgh=('11a', '22a', '22b', '23a', '23b'), orkney=('10a',), salisbury=('11a', '12a')).items():
    for v in l: add(t + v, lambda t=t, v=v: house(t, int(v[0]), int(v[1]), v[2]))

for n, f in dict(cathedral=cathedral, minster=minster, keep=keep, turret_gate=lambda: turret('gate'), turret_castle=lambda: turret('castle'), rampart_gate=lambda: rampart('gate'), rampart_castle=lambda: rampart('castle'), gatehouse=gatehouse, clocktower=clocktower, lighthouse=lighthouse, bridgespan=bridgespan, **{f'stone{i}': (lambda i=i: standing(i)) for i in range(4)}).items(): add(n, f)

def make(name): M = LIST[name](); b = bytearray(); e = M.pack(b); return name, {**e, **({'k': M.meta} if hasattr(M, 'meta') else {})}, bytes(b)

def main():
    out = os.path.join(HERE, '..', 'js', 'models.js'); want = [a for a in sys.argv[1:] if not a.startswith('--')]
    for a in sys.argv[1:]:
        if a.startswith('--out='): out = a[6:]
    blob = bytearray(); table = {}; total = 0; names = [n for n in LIST if not want or any(n.startswith(w) for w in want)]
    with multiprocessing.get_context('fork').Pool(4) as pool: done = pool.map(make, names, 1)
    for name, e, data in done:
        for q in e['p']: q['at'] += len(blob)
        blob += data; n = sum(p['i'] // 3 for p in e['p']); total += n; table[name] = e; print(f'{name:12} {n:6} triangles ', {q['m']: q['i'] // 3 for q in e['p']}, flush=True)
    with open(out, 'w') as fo: fo.write('// Houses and landmarks, made in Blender by tools/build_models.py. Do not edit by hand.\nwindow.TW = window.TW || {};\nTW.models = ' + json.dumps(table, separators=(',', ':')) + ';\nTW.modelData = "' + base64.b64encode(bytes(blob)).decode() + '";\n')
    print(total, 'triangles', os.path.getsize(out) // 1024, 'KB')
if __name__ == '__main__': main()
