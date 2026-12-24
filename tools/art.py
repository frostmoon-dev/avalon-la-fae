"""Turns drawn sheets into game pictures: cuts things out of a flat pink, green or blue background and packs them.
Needs opencv-python and numpy. Used by hand when new art arrives; the game itself does not need it.

  python3 tools/art.py surface in.jpg art/road.webp            -> repeating surface, prints its average colour
  python3 tools/art.py wall    in.jpg art/walls-dover.webp     -> flat wall picture
  python3 tools/art.py sprites in.jpg art/trees.webp x,y,w,h ...  -> things cut out and packed, prints uv boxes
  python3 tools/art.py doll    in.jpg art/tam.webp             -> front, side and back of one character
  python3 tools/art.py solo    in.jpg art/folk.webp x,y,w,h ...   -> the same as sprites, but only the biggest shape in each box
  python3 tools/art.py smoke   in.jpg art/guest.webp           -> the same, for someone whose edges are soft smoke
  python3 tools/art.py mist    in.jpg art/mist.webp x,y,w,h ...   -> white shapes on black, brightness becomes softness
"""
import json, sys
import cv2
import numpy as np


def save(path, im, q=86):
    cv2.imwrite(path, np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])


def key(p, soft=False):
    """flat background -> clear, with the background's colour taken out of soft edges"""
    p = p.astype(np.float32); bg = np.median(p[:40].reshape(-1, 3), 0); green = bg[1] > 150; blue = not green and bg[2] < 100
    d = np.linalg.norm(p - bg, axis=2); a = np.clip((d - 40) / 90, 0, 1); B, G, R = p[..., 0], p[..., 1], p[..., 2]; c = p.copy()
    edge = cv2.dilate((a < .97).astype(np.uint8), np.ones((9, 9) if soft or blue else (7, 7), np.uint8)) > 0
    if green:
        ex = np.clip(G - np.maximum(R, B) * 1.02, 0, None); ex = ex * (soft | edge | (ex > 34)); c[..., 1] = G - ex
        a = np.clip(1.04 - ex / 215, 0, 1) if soft else a * np.clip(1.15 - ex / 110, 0, 1)
    elif blue:
        ex = np.clip(B - np.maximum(R, G) * 1.04, 0, None) * edge; c[..., 0] = B - ex; a = a * np.clip(1.15 - ex / 120, 0, 1)
    else:
        ex = np.clip(R - G - (.2 * G + 5), 0, None) * np.clip((B - G) / 18, 0, 1) * edge
        c[..., 2] = R - ex; c[..., 0] = np.where(ex > 0, np.minimum(B - ex * .45, G * 1.1 + 6), B); a = a * np.clip(1.1 - ex / 130, 0, 1)
    k = (a > .6).astype(np.float32); bl = cv2.GaussianBlur(c * k[..., None], (0, 0), 4); w = cv2.GaussianBlur(k, (0, 0), 4)
    c = np.where((a > .35)[..., None], c, bl / np.maximum(w, 1e-3)[..., None])   # colour bleeds outward so small copies have no halo
    return c, a


def thin_lines(a, n=7):
    """drops hairlines such as a drawn floor line, keeping anything taller than n pixels"""
    on = (a > .3).astype(np.uint8); return a * cv2.dilate(cv2.morphologyEx(on, cv2.MORPH_OPEN, np.ones((n, 1), np.uint8)), np.ones((3, 3), np.uint8))


def pack(items, width=2048, gap=8):
    x = y = gap; row = 0; pos = []
    for im in items:
        h, w = im.shape[:2]
        if x + w + gap > width: x = gap; y += row + gap; row = 0
        pos.append((x, y)); x += w + gap; row = max(row, h)
    H = (y + row + gap + 3) // 4 * 4; at = np.zeros((H, width, 4), np.float32); uv = []
    for im, (x, y) in zip(items, pos):
        h, w = im.shape[:2]; at[y:y + h, x:x + w] = im; uv.append([round(v, 5) for v in (x / width, 1 - (y + h) / H, (x + w) / width, 1 - y / H)])
    return at, uv


def main(kind, src, out, *boxes):
    p = cv2.imread(src)
    if kind == 'surface':
        im = cv2.resize(p, (1024, 1024), interpolation=cv2.INTER_AREA); save(out, im, 80); s = im[..., ::-1] / 255.
        print(out, 'mean', np.round(np.where(s < .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4).reshape(-1, 3).mean(0), 3).tolist())
    elif kind == 'wall':
        h, w = p.shape[:2]; k = 2048 / max(h, w); save(out, cv2.resize(p, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA), 84)
    elif kind == 'mist':
        ims = []
        for b in boxes:
            x, y, w, h = (int(v) for v in b.split(',')); g = np.clip((p[y:y + h, x:x + w].max(2).astype(np.float32) - 6) / 190, 0, 1); f = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None] / 40, np.minimum(np.arange(h), np.arange(h)[::-1])[:, None] / 25).clip(0, 1)
            g = cv2.resize(g * f, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); ims.append(np.dstack([np.full((*g.shape, 3), 255, np.float32), g * 255]))
        at, uv = pack(ims, 1024); save(out, at, 80); print(out, at.shape[:2], json.dumps(uv))
    else:
        c, a = key(p, kind == 'smoke')
        if kind not in ('sprites', 'solo'):
            kind = 'doll'; a = thin_lines(a); n, l, st, _ = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8)); big = sorted((i for i in range(1, n) if st[i, 4] > 40000), key=lambda i: st[i, 0]); boxes = [tuple(st[i, :4]) for i in big]
        else: boxes = [tuple(int(v) for v in b.split(',')) for b in boxes]
        ims = []
        for x, y, w, h in boxes:
            im = np.dstack([c, a * 255])[max(0, y - 3):y + h + 3, max(0, x - 3):x + w + 3].copy()
            if kind == 'solo': n, l, st, _ = cv2.connectedComponentsWithStats((im[..., 3] > 25).astype(np.uint8)); im[..., 3] *= l == 1 + np.argmax(st[1:, 4])
            if kind == 'doll': im = cv2.resize(im, None, fx=.72, fy=.72, interpolation=cv2.INTER_AREA)
            ims.append(im)
        at, uv = pack(ims, 1024 if kind == 'doll' else 2048); save(out, at, 88); print(out, at.shape[:2], json.dumps(uv)); print('boxes', [tuple(int(v) for v in b) for b in boxes])


if __name__ == '__main__': main(*sys.argv[1:])
