"""Cuts the visitor's three-view sheet into a paper puppet: body, arms, legs, eyelids and lantern, for all three views.
The numbers are places in that one drawing (2000 x 1125), so a new drawing needs new numbers.

  python3 tools/visitor.py sheet.jpg townsfolk.jpg art/visitor.webp   -> also prints T.visitorRig for js/cutout.js
"""
import json, sys
import cv2
import numpy as np
from art import key, pack, save, thin_lines

SHEET, FOLK, OUT = sys.argv[1:4]
H = 1068.
C, A = key(cv2.imread(SHEET)); A = thin_lines(A); h, w = A.shape
mask = lambda pts: cv2.GaussianBlur(cv2.fillPoly(np.zeros((h, w), np.float32), [np.array(pts, np.int32)], 1.), (0, 0), .8)
box = lambda x0, y0, x1, y1: mask([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
rig, ims, names = {}, [], []


def big(a, least):
    """without crumbs"""
    n, l, st, _ = cv2.connectedComponentsWithStats((a > .05).astype(np.uint8)); return a * np.isin(l, [i for i in range(1, n) if st[i, 4] > least])


def out(name, c, a, view, grow=1.):
    """keep the part that is there, and remember where it belongs. view: middle x and ground y"""
    a = big(a, 200); ys, xs = np.where(a > .02); x0, x1, y0, y1 = xs.min() - 3, xs.max() + 4, ys.min() - 3, ys.max() + 4; mx, my = view
    ims.append(np.dstack([c, a * 255])[y0:y1, x0:x1].astype(np.float32)); names.append(name); rig[name] = {'r': [round(v, 4) for v in ((x0 - mx) / H, (my - y1) / H, (x1 - mx) / H, (my - y0) / H)]}


def fill(c, m):
    """paint over a hole with what surrounds it"""
    return cv2.inpaint(np.clip(c, 0, 255).astype(np.uint8), (cv2.dilate(m, np.ones((5, 5))) > .1).astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32)


def sleeve(c, a, quad, colour):
    """more sleeve, hidden under the cape, so that a swinging arm never shows a cut end"""
    m = mask(quad); m2 = m * (a < .5); c = c * (1 - m2[..., None]) + np.float32(colour) * m2[..., None]; a = np.maximum(a, m)
    for p, q in ((quad[0], quad[1]), (quad[3], quad[2])): cv2.line(c, p, q, (24, 20, 20), 3, cv2.LINE_AA)
    return c, a


def leg(name, cols, y, view, poly=None):
    """a leg from just under the lace, with more stocking above it"""
    m = mask(poly) if poly else box(cols[0], y, cols[1], 1110); c, a = C.copy(), A * m; c[y - 85:y + 2] = c[y + 3]; a[y - 85:y + 2] = a[y + 3]; a[y - 85:y + 2, :cols[0]] = a[y - 85:y + 2, cols[1]:] = 0; out(name, c, a, view)


def hem(cols, lo=836, hi=868):
    """body without legs: cut each column just below its lowest pale piece of lace"""
    a = A.copy(); lum = C.mean(2); a[hi:] = 0; a[:, :max(0, cols[0][0] - 300)] = 0; a[:, cols[-1][1] + 300:] = 0
    for x0, x1 in cols:
        low = np.array([max([y for y in range(lo, hi) if lum[y, x] > 112 and A[y, x] > .5] or [lo]) for x in range(x0, x1)], np.float32); low = cv2.dilate(low[None], np.ones((1, 7)))[0]; low = cv2.blur(low[None], (5, 1)).ravel()
        for x, v in zip(range(x0, x1), low): a[int(v) + 3:, x] = 0
    return a


def lids(name, eyes, skin, view):
    c, a = np.zeros((h, w, 3), np.float32) + np.float32(skin), np.zeros((h, w), np.float32)
    for x, y, rx, ry in eyes:
        cv2.ellipse(a, (x, y), (rx, ry), 0, 0, 360, 1., -1, cv2.LINE_AA)
    a = cv2.GaussianBlur(a, (0, 0), 1.2)
    for x, y, rx, ry in eyes: cv2.ellipse(c, (x, y - 2), (rx - 1, ry - 4), 0, 15, 165, (30, 22, 40), 3, cv2.LINE_AA)
    out(name, c, a, view)


F, S, B = (348, 1100), (985, 1098), (1649, 1096)
mir = lambda pts, k: [(k - x, y) for x, y in pts]
# ---- front
armL = [(226, 395), (219, 443), (210, 452), (206, 472), (184, 528), (168, 528), (150, 570), (162, 580), (118, 640), (122, 664), (150, 664), (184, 634), (190, 598), (214, 597), (225, 562), (237, 530), (258, 480), (268, 440), (272, 405)]
armR = [(475, 395), (482, 441), (492, 451), (496, 470), (517, 528), (531, 528), (548, 570), (537, 580), (577, 640), (574, 664), (545, 664), (518, 636), (508, 599), (496, 600), (484, 585), (473, 558), (447, 500), (431, 440), (428, 405)]
capeL = [(198, 399), (222, 404), (250, 415), (280, 425), (309, 431), (312, 300), (240, 285)]; capeR = [(500, 399), (476, 404), (448, 415), (418, 426), (389, 431), (386, 300), (458, 285)]
body = hem([(262, 340), (360, 440)]); c = C.copy(); a = body.copy()
for m, inner in ((mask(armL), [(226, 395), (206, 470), (222, 520), (240, 505), (260, 480), (273, 405)]), (mask(armR), [(475, 395), (496, 470), (480, 520), (458, 505), (440, 480), (427, 405)])):
    c = fill(c, m); a = np.where(cv2.dilate(m, np.ones((5, 5))) > .2, mask(inner) * (m > .02), a)
out('fBody', c, a, F)
lowL, lowR = mask(armL) * (1 - mask(capeL)), mask(armR) * (1 - mask(capeR)); blue = np.median(C[430:500, 225:245].reshape(-1, 3), 0)
out('fArmA', *sleeve(C.copy(), A * lowL, [(223, 412), (238, 330), (288, 330), (270, 428)], blue), F); out('fArmB', *sleeve(C.copy(), A * lowR, [(478, 412), (460, 330), (410, 330), (430, 428)], blue), F)
out('fTop', C, A * np.maximum(mask(capeL), mask(capeR)), F); leg('fLegA', (268, 338), 866, F); leg('fLegB', (364, 436), 866, F)
lids('fLids', [(317, 187, 17, 16), (378, 187, 17, 16)], np.median(C[206:214, 335:345].reshape(-1, 3), 0), F)
# ---- side
arm = [(923, 398), (918, 480), (926, 512), (931, 541), (926, 556), (936, 604), (948, 603), (946, 625), (951, 643), (980, 671), (989, 671), (989, 650), (997, 651), (1000, 620), (991, 598), (999, 592), (994, 544), (985, 540), (978, 500), (975, 478), (973, 455), (980, 415), (980, 398)]
cape = [(890, 409), (924, 403), (949, 405), (978, 417), (1003, 425), (1003, 300), (925, 285)]
body = hem([(925, 1040)]); c = C.copy(); m = mask(arm); hole = cv2.dilate(m * (1 - mask(cape)), np.ones((13, 13))) > .1; hole[:, 1003:] = 0
for y in range(398, 700):
    xs = np.where(hole[y])[0]
    if len(xs) and y < 540:   # coat mirrored from her front, hair mirrored from behind, and the line between them
        x = np.arange(xs[0], 982); e = int(946 - max(0, y - 420) * .14); c[y, x] = np.where((x > e)[:, None], C[max(y, 431), np.minimum(1964 - x, 1022)], C[y, np.clip(1830 - x, 860, 914)]); c[y, e - 1:e + 2] = (26, 20, 20)
    elif len(xs): p, q = c[y, xs[0] - 6:xs[0]].mean(0), c[y, 1003:1009].mean(0); t = np.linspace(0, 1, 1003 - xs[0])[:, None]; c[y, xs[0]:1003] = p * (1 - t) + q * t
c[540:700, 910:1003] = cv2.GaussianBlur(c[540:700, 910:1003], (0, 0), 3) + np.random.default_rng(1).normal(0, 2.5, (160, 93, 1)).astype(np.float32); out('sBody', c, body, S)
out('sArm', *sleeve(C.copy(), A * m * (1 - mask(cape)), [(922, 410), (930, 330), (985, 330), (978, 425)], blue), S); out('sTop', C, A * mask(cape), S)
leg('sLeg', (930, 997), 866, S, [(925, 780), (997, 780), (997, 866), (989, 948), (996, 953), (996, 965), (1003, 975), (1002, 1003), (1000, 1010), (1004, 1025), (1016, 1046), (1024, 1055), (1040, 1063), (1060, 1075), (1068, 1085), (1066, 1092), (1040, 1106), (925, 1106)])
lids('sLids', [(1041, 187, 15, 15)], np.median(C[206:212, 1030:1040].reshape(-1, 3), 0), S)
# ---- back: her hair hangs over the sleeves
arm = [(1484, 480), (1466, 523), (1458, 523), (1446, 566), (1450, 577), (1424, 640), (1424, 662), (1446, 662), (1470, 640), (1482, 594), (1503, 594), (1520, 554), (1518, 547), (1540, 497), (1540, 480)]
m = np.maximum(mask(arm), mask(mir(arm, 3298))); g = cv2.GaussianBlur(C, (0, 0), 1.5); hair = ((g[..., 2] > g[..., 1] + 1) & (A > .4)).astype(np.uint8); hair[540:] = 0; hair = cv2.morphologyEx(hair, cv2.MORPH_OPEN, np.ones((3, 3))); hair = big(cv2.dilate(hair, np.ones((5, 5))).astype(np.float32), 9000); hair[540:] = 0
body = hem([(1562, 1632), (1660, 1732)]); out('bBody', C, body * (1 - m * (1 - hair)), B)
c = np.where(((hair > .5) & (m > .3))[..., None], blue, C).astype(np.float32); half = np.arange(w)[None] < 1649
for name, on, quad in (('bArmA', half, [(1482, 502), (1520, 380), (1572, 380), (1537, 502)]), ('bArmB', ~half, mir([(1482, 502), (1520, 380), (1572, 380), (1537, 502)], 3298))): out(name, *sleeve(c.copy(), A * m * on, quad, blue), B)
top = np.maximum(mask([(1440, 330), (1600, 330), (1600, 470), (1560, 560), (1440, 560)]), mask(mir([(1440, 330), (1600, 330), (1600, 470), (1560, 560), (1440, 560)], 3298))) * hair; out('bTop', C, A * top, B)
leg('bLegA', (1564, 1630), 866, B); leg('bLegB', (1664, 1730), 866, B)
# ---- the lantern, borrowed from the lamplighter; its handle is finished by hand
c2, a2 = key(cv2.imread(FOLK)); y0, x0 = 280, 660; k = 1.4; a2[:308] = 0; a2[:, :664] = 0; a2[:, 716:] = 0
for t, col in ((4, (30, 36, 44)), (2, (92, 108, 124))): cv2.ellipse(c2, (690, 316), (13, 25), 0, 180, 360, col, t, cv2.LINE_AA)
arc = np.zeros(a2.shape, np.float32); cv2.ellipse(arc, (690, 316), (13, 25), 0, 180, 360, 1., 4, cv2.LINE_AA); a2 = np.maximum(a2, arc)
im = cv2.resize(np.dstack([c2, a2 * 255])[y0:420, x0:720].astype(np.float32), None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC).clip(0, 255); ims.append(im); names.append('lantern'); mx, my = (690 - x0) * k, (292 - y0) * k
rig['lantern'] = {'r': [round(v / H, 4) for v in (-mx, my - im.shape[0], im.shape[1] - mx, my)]}   # 0,0 is where the hand holds it

at, uv = pack(ims, 2048)
for n, b in zip(names, uv): rig[n]['uv'] = b
save(OUT, at, 90); print(at.shape); print('T.visitorRig = ' + json.dumps(rig, separators=(',', ':')).replace('"', '') + ';')
