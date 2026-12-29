"""Traces employer logos into outlines for the 3D road signs (src/three/logos.json).

    python scripts/trace-logos.py <folder with the logo files> [preview.png]

Needs opencv-python and numpy. Only rerun when a logo changes.
"""
import json, sys
import cv2
import numpy as np

SRC = sys.argv[1]

def load(name, up):
    im = cv2.imread(f"{SRC}/{name}", cv2.IMREAD_UNCHANGED)
    if im.ndim == 3 and im.shape[2] == 4:
        a = im[..., 3:].astype(float) / 255
        im = (im[..., :3] * a + 255 * (1 - a)).astype(np.uint8)
    im = cv2.resize(im[..., :3], None, fx=up, fy=up, interpolation=cv2.INTER_CUBIC)
    return im[..., ::-1].astype(float)

def layer(im, color, others, up, crop=None, eps=0.12, min_area=2.0, thick=0):
    """Outlines of the pixels closer to `color` than to any of `others`."""
    dist = lambda c: np.linalg.norm(im - np.array(c, float), axis=2)
    d = np.min([dist(c) for c in others], axis=0) - dist(color)
    d = cv2.GaussianBlur(d, (0, 0), up * 0.28)
    m = (d > 0).astype(np.uint8)
    if thick:  # drop slivers of anti-aliasing
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((int(thick * up),) * 2, np.uint8))
    if crop:
        x0, y0, x1, y1 = [int(v * up) for v in crop]
        k = np.zeros_like(m); k[y0:y1, x0:x1] = 1; m &= k
    cs, hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    pts = lambda c: [[round(float(x) / up, 2), round(float(y) / up, 2)] for x, y in cv2.approxPolyDP(c, eps * up, True)[:, 0]]
    for i, c in enumerate(cs):
        if hier[0][i][3] != -1 or cv2.contourArea(c) < min_area * up * up:
            continue
        holes = []
        j = hier[0][i][2]
        while j != -1:
            if cv2.contourArea(cs[j]) > min_area * up * up * 0.5 and len(pts(cs[j])) > 2:
                holes.append(pts(cs[j]))
            j = hier[0][j][0]
        if len(pts(c)) > 2:
            out.append([pts(c), *holes])
    return out

W, OR, BR, GY = (245, 245, 245), (245, 133, 31), (80, 32, 30), (200, 200, 200)
b = load("bhoj.png", 8)
f = load("foodmandu.png", 8)
m = load("mindrsiers.png", 4)
v = load("maw-vriddhi.jpg", 16)
Y, N = (255, 222, 0), (10, 30, 50)
logos = {
    "bhoj": {"orange": layer(b, OR, [W, BR, GY], 8), "brown": layer(b, BR, [W, OR, GY], 8), "grey": layer(b, (190, 190, 190), [W, OR, BR], 8, (0, 0, 120, 100), min_area=6, thick=2)},
    "foodmandu": {"ink": layer(f, N, [Y], 8)},
    "mindrisers": {"green": layer(m, (0, 135, 70), [(255, 255, 255), (70, 70, 70)], 4, None, 0.25), "grey": layer(m, (70, 70, 70), [(255, 255, 255)], 4, (150, 178, 640, 320), 0.25)},
    "maw": {"maw": layer(v, (120, 50, 170), [(255, 255, 255)], 16, (0, 85, 80, 115), 0.1, 1), "ink": layer(v, (30, 40, 90), [(255, 255, 255)], 16, (84, 85, 200, 115), 0.1, 0.6)},
}
json.dump(logos, open("src/three/logos.json", "w"), separators=(",", ":"))
if len(sys.argv) > 2:
    tiles = []
    for name, ls in logos.items():
        allp = np.array([p for l in ls.values() for s in l for p in s[0]])
        lo, hi = allp.min(0), allp.max(0)
        k = 900 / (hi[0] - lo[0])
        t = np.full((int((hi[1] - lo[1]) * k) + 20, 920, 3), 255, np.uint8)
        for c, l in zip([(30, 120, 240), (40, 30, 90), (150, 150, 150)], ls.values()):
            for s in l:
                cv2.fillPoly(t, [((np.array(r) - lo) * k + 10).astype(np.int32) for r in s], c, cv2.LINE_AA)
        print(name, lo, hi, sum(len(r) for l in ls.values() for s in l for r in s), "points")
        tiles.append(t)
    cv2.imwrite(sys.argv[2], np.vstack(tiles))
