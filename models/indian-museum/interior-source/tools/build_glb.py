#!/usr/bin/env python3
"""Builds the museum sculptures as binary glTF (.glb) files and writes the PNG textures.
Run:  python3 tools/build_glb.py        (needs numpy + Pillow)
Output: models/*.glb  and  assets/textures/*.png
The shapes are ports of the builders in js/gallery.js (same dimensions, in metres, Y up)."""
import math, json, struct, os, random
import numpy as np
from PIL import Image, ImageDraw

PI = math.pi
R = random.Random(11)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT, TEX = os.path.join(ROOT, 'models'), os.path.join(ROOT, 'assets', 'textures')
os.makedirs(OUT, exist_ok=True); os.makedirs(TEX, exist_ok=True)

# ---------------------------------------------------------------- primitives: (V, UV, F)
def sphere(r, ws=16, hs=12):
    V, UV, F = [], [], []
    for iy in range(hs + 1):
        v = iy / hs
        for ix in range(ws + 1):
            u = ix / ws
            V.append((-r * math.cos(u * 2 * PI) * math.sin(v * PI), r * math.cos(v * PI), r * math.sin(u * 2 * PI) * math.sin(v * PI)))
            UV.append((u, 1 - v))
    for iy in range(hs):
        for ix in range(ws):
            a, b = iy * (ws + 1) + ix + 1, iy * (ws + 1) + ix
            c, d = (iy + 1) * (ws + 1) + ix, (iy + 1) * (ws + 1) + ix + 1
            if iy != 0: F.append((a, b, d))
            if iy != hs - 1: F.append((b, c, d))
    return np.array(V), np.array(UV), np.array(F)

def cylinder(rt, rb, h, seg=14, hs=1):
    V, UV, F = [], [], []
    for y in range(hs + 1):
        v = y / hs; rad = v * (rb - rt) + rt
        for x in range(seg + 1):
            u = x / seg; t = u * 2 * PI
            V.append((rad * math.sin(t), -v * h + h / 2, rad * math.cos(t))); UV.append((u, 1 - v))
    for x in range(seg):
        for y in range(hs):
            a, b = y * (seg + 1) + x, (y + 1) * (seg + 1) + x
            c, d = (y + 1) * (seg + 1) + x + 1, y * (seg + 1) + x + 1
            F += [(a, b, d), (b, c, d)]
    for top, rad in ((1, rt), (0, rb)):
        if rad <= 0: continue
        yy = h / 2 if top else -h / 2; c0 = len(V)
        for x in range(1, seg + 1): V.append((0, yy, 0)); UV.append((.5, .5))
        c1 = len(V)
        for x in range(seg + 1):
            t = x / seg * 2 * PI; V.append((rad * math.sin(t), yy, rad * math.cos(t))); UV.append((math.sin(t) * .5 + .5, math.cos(t) * .5 + .5))
        for x in range(1, seg + 1):
            c, i = c0 + x - 1, c1 + x - 1
            F.append((i, i + 1, c) if top else (i + 1, i, c))
    return np.array(V), np.array(UV), np.array(F)

def torus(r, t, s, arc=2 * PI, rs=8):
    V, UV, F = [], [], []
    for j in range(rs + 1):
        for i in range(s + 1):
            u, v = i / s * arc, j / rs * 2 * PI
            V.append(((r + t * math.cos(v)) * math.cos(u), (r + t * math.cos(v)) * math.sin(u), t * math.sin(v))); UV.append((i / s, j / rs))
    for j in range(1, rs + 1):
        for i in range(1, s + 1):
            a, b = (s + 1) * j + i - 1, (s + 1) * (j - 1) + i - 1
            c, d = (s + 1) * (j - 1) + i, (s + 1) * j + i
            F += [(a, b, d), (b, c, d)]
    return np.array(V), np.array(UV), np.array(F)

def lathe(pts, seg=24):
    V, UV, F = [], [], []; n = len(pts)
    for i in range(seg + 1):
        phi = i / seg * 2 * PI
        for j, p in enumerate(pts):
            V.append((p[0] * math.sin(phi), p[1], p[0] * math.cos(phi))); UV.append((i / seg, j / (n - 1)))
    for i in range(seg):
        for j in range(n - 1):
            base = j + i * n; a, b, c, d = base, base + n, base + n + 1, base + 1
            F += [(a, b, d), (c, d, b)]
    return np.array(V), np.array(UV), np.array(F)

def box(w, h, d):
    V, UV, F = [], [], []
    for ax in range(3):
        for sg in (1, -1):
            n = np.zeros(3); n[ax] = sg
            u = np.zeros(3); u[(ax + 1) % 3] = 1; v = np.cross(n, u)
            c = n * (w, h, d)[ax] / 2; sz = np.array((w, h, d))
            base = len(V)
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                V.append(c + u * a * sz[(ax + 1) % 3] / 2 + v * b * sz[(ax + 2) % 3] / 2); UV.append(((a + 1) / 2, (b + 1) / 2))
            F += [(base, base + 1, base + 2), (base, base + 2, base + 3)]
    V = np.array(V); F = np.array(F)
    return V, np.array(UV), F

def ridged(rt, rb, h, k, amp):
    V, UV, F = cylinder(rt, rb, h, 40, 70); f = 1 + amp * np.sin(V[:, 1] * k); V = V.copy(); V[:, 0] *= f; V[:, 2] *= f; return V, UV, F

def pleats(rt, rb, h, n, amp):
    V, UV, F = cylinder(rt, rb, h, 48, 20); V = V.copy(); a = np.arctan2(V[:, 2], V[:, 0]); y = V[:, 1]
    f = 1 + amp * np.sin(a * n + y * 2.2) * (.6 + .4 * np.cos(y * 3)); V[:, 0] *= f; V[:, 2] *= f; return V, UV, F

def boulder(w, h):
    V, UV, F = sphere(1, 48, 32); V = V.copy(); x, y, z = V[:, 0].copy(), V[:, 1].copy(), V[:, 2].copy()
    n = 1 + .06 * np.sin(x * 7 + y * 5) + .05 * np.sin(y * 11 + z * 6) + .03 * np.sin(x * 17 + z * 13)
    V[:, 0] = x * n * w / 2; V[:, 1] = np.where(y > 0, y, y * .12) * n * h * .6 + h * .05; V[:, 2] = z * n * .16; return V, UV, F

def arch_slab(w, h, depth=.2, seg=28):
    r = w / 2; pts = [(-r, 0), (r, 0), (r, h - r)] + [(r * math.cos(t * PI / seg), h - r + r * math.sin(t * PI / seg)) for t in range(1, seg + 1)] + [(-r, h - r)]
    V, UV, F = [], [], []
    for zz, flip in ((depth / 2, 0), (-depth / 2, 1)):
        b = len(V)
        for p in pts + [(0, 0)]: V.append((p[0], p[1], zz)); UV.append(((p[0] + r) / w, p[1] / h))
        c = len(V) - 1
        for i in range(len(pts)):
            a, bb = b + i, b + (i + 1) % len(pts); F.append((c, bb, a) if flip else (c, a, bb))
    for i in range(len(pts)):
        j = (i + 1) % len(pts); b = len(V); p, q = pts[i], pts[j]
        for pp, zz in ((p, depth / 2), (q, depth / 2), (q, -depth / 2), (p, -depth / 2)): V.append((pp[0], pp[1], zz)); UV.append(((pp[0] + r) / w, pp[1] / h))
        F += [(b, b + 2, b + 1), (b, b + 3, b + 2)]
    return np.array(V), np.array(UV), np.array(F)

# ---------------------------------------------------------------- scene graph
def M4(x=0, y=0, z=0, sx=1, sy=1, sz=1, rx=0, ry=0, rz=0):
    cx, sx_, cy, sy_, cz, sz_ = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    Rx = np.array([[1, 0, 0], [0, cx, -sx_], [0, sx_, cx]]); Ry = np.array([[cy, 0, sy_], [0, 1, 0], [-sy_, 0, cy]]); Rz = np.array([[cz, -sz_, 0], [sz_, cz, 0], [0, 0, 1]])
    m = np.eye(4); m[:3, :3] = Rx @ Ry @ Rz @ np.diag([sx, sy, sz]); m[:3, 3] = (x, y, z); return m

class G:
    def __init__(s): s.items = []
    def A(s, m):
        def add(g, x=0, y=0, z=0, sx=1, sy=1, sz=1, rx=0, rz=0, ry=0): s.items.append((g, m, M4(x, y, z, sx, sy, sz, rx, ry, rz)))
        return add
    def put(s, child, x=0, y=0, z=0, ry=0, sc=1):
        m = M4(x, y, z, sc, sc, sc, 0, ry, 0); s.items += [(g, mt, m @ mm) for g, mt, mm in child.items]

S_ = lambda r, w=16, h=12: sphere(r, w, h)
C_ = lambda a, b, h, s=14: cylinder(a, b, h, s)
TR = lambda r, t, s, arc=2 * PI: torus(r, t, s, arc)
BX = box
LA = lambda pts, seg=24: lathe(pts, seg)

# ---------------------------------------------------------------- sculpture builders (ports of js/gallery.js)
def faceDetail(A, y):
    for s in (-1, 1):
        A(S_(.016, 10), s * .045, y + .022, .1, 1.7, .65, .5); A(TR(.036, .005, 12, PI), s * .045, y + .03, .104)
        A(TR(.044, .006, 12, PI), s * .047, y + .07, .097); A(S_(.008, 6), s * .014, y - .045, .113)
    A(S_(.02), 0, y - .056, .104, 1.7, .5, .8); A(S_(.018), 0, y - .072, .098, 1.4, .5, .8); A(S_(.012), 0, y - .005, .123, 1.2, 1, 1); A(S_(.006, 6), 0, y + .045, .112)

def hand(A, x, y, z, rz):
    A(BX(.045, .05, .014), x, y, z, rz=rz)
    for i in range(4): A(C_(.0065, .005, .05 - (.012 if i == 3 else 0), 6), x - .018 + i * .012, y + .05, z, rz=rz)
    A(C_(.007, .005, .035, 6), x + .03, y + .01, z, rz=rz - .9)

def head(A, y, o):
    A(S_(.11, 24), 0, y, .01, 1, 1.18, 1.05); A(S_(.058), 0, y + .17, 0); A(C_(.05, .06, .1), 0, y - .13, 0)
    for i in range(22):
        a = i / 22 * 2 * PI; A(S_(.022, 8), math.cos(a) * .1, y + .08 + (i % 2) * .03, math.sin(a) * .1 * .95)
    for s in (-1, 1): A(S_(.03), s * .115, y - .02, 0, .6, 2.2, .8)
    A(BX(.022, .045, .03), 0, y - .015, .11); A(TR(.03, .007, 12, PI), 0, y - .06, .105, rz=PI)
    for s in (-1, 1): A(TR(.028, .006, 10, PI), s * .044, y + .025, .105)
    faceDetail(A, y)
    if o.get('crown'):
        A(C_(0, .105, .2, 16), 0, y + .27, 0); A(TR(.115, .015, 24), 0, y + .1, 0, rx=PI / 2)
        for s in (-1, 1): A(S_(.035), s * .13, y - .07, 0)
        for i in range(5):
            r = .12 - i * .018; A(C_(r, r + .012, .06, 16), 0, y + .3 + i * .055, 0); A(TR(r, .008, 18), 0, y + .33 + i * .055, 0, rx=PI / 2)
        A(S_(.025), 0, y + .62, 0); A(C_(0, .02, .06), 0, y + .66, 0)
        for s in (-1, 1): A(TR(.05, .01, 12), s * .13, y - .1, .02); A(S_(.02), s * .13, y - .16, .02)
        A(S_(.014), 0, y + .06, .115)

def lotus(A, y, r, rings):
    for k in range(rings):
        n, rr = 10 + k * 2, r * (1 - k * .16)
        for i in range(n):
            a = i / n * 2 * PI + k * .3; A(S_(.08 * r / .3, 10), math.cos(a) * rr, y + k * .045, math.sin(a) * rr, 2.2, .45, 1, ry=-a)

def seated(m, o=None):
    o = o or {}; g = G(); A = g.A(m); f = 1.35 if o.get('fat') else 1
    A(C_(.36, .42, .1, 30), 0, .05, 0); A(TR(.37, .035, 30), 0, .11, 0, rx=PI / 2)
    for i in range(16):
        a = i / 16 * 2 * PI; A(S_(.065), math.cos(a) * .4, .1, math.sin(a) * .4, 1, .45, 1.9, ry=-a)
    A(S_(.3, 26), 0, .22, .02, 1.2 * f, .36, .8); A(TR(.27, .045, 24), 0, .31, .2, 1.1, 1, 1, rx=PI / 2.3); A(TR(.2, .03, 20, PI), 0, .29, .26, rx=PI / 2.1, rz=PI)
    A(LA([(a * f, b) for a, b in [(.22, 0), (.19, .14), (.17, .26), (.22, .4), (.255, .52), (.22, .6), (.085, .66), (.07, .72)]], 30), 0, .36, 0)
    A(TR(.22 * f, .02, 24, PI * 1.15), 0, .82, .02, rx=.35, rz=PI * .9)
    for s in (-1, 1):
        A(S_(.07), s * .25 * f, 1.03, 0); A(C_(.05, .045, .3), s * .29 * f, .88, .04, rx=.12, rz=s * .1)
        A(C_(.045, .04, .3), s * .3 * f, .58, .16, rx=.95 if s > 0 else 1.2)
        A(S_(.045), .32 * f if s > 0 else -.08, .43 if s > 0 else .4, .3 if s > 0 else .32, 1.2, .7, 1.3); A(TR(.02, .005, 8), s * .285 * f, .76, .07)
    if o.get('arms4'):
        for s in (-1, 1): A(C_(.04, .035, .34), s * .42, 1.12, 0, rz=-s * .9); A(S_(.045), s * .55, 1.27, 0); A(TR(.06, .012, 14), s * .55, 1.3, .02)
    A(TR(.17 * f, .012, 24), 0, .92, .1, rx=PI / 2.6)
    if o.get('goddess'):
        for i in range(7): A(S_(.02), -.12 + i * .04, .84 - abs(i - 3) * .012, .17)
    head(A, 1.12, o)
    if o.get('naga'):
        for i in range(7):
            t = PI * (i + .5) / 7; A(S_(.07), math.cos(t) * .38, 1.12 + math.sin(t) * .38, -.12, 1, 1.4, .8)
        A(C_(.4, .4, .04, 40), 0, 1.12, -.16, rx=PI / 2)
        for i in range(4): A(TR(.46 - i * .04, .065, 30), 0, .2 + i * .12, -.05, rx=PI / 2)
    else:
        A(C_(.34, .34, .03, 40), 0, 1.12, -.14, rx=PI / 2); A(TR(.34, .022, 40), 0, 1.12, -.125); A(TR(.26, .01, 40), 0, 1.12, -.12)
    if o.get('crown') or o.get('goddess'):
        for i, r in enumerate((.16, .2, .24)): A(TR(r, .008, 28, PI), 0, .92 - i * .07, .1 + i * .012, rx=PI / 2.3, rz=PI)
        A(S_(.02), 0, .75, .2)
        for s in (-1, 1): A(TR(.045, .012, 12), s * .3, .7, .1, rx=PI / 2); A(TR(.04, .01, 12), s * .31, .8, .04, rx=PI / 2)
        A(TR(.19, .016, 26), 0, .44, .08, rx=PI / 2.4)
        for i in range(7): A(C_(.012, .006, .1), -.12 + i * .04, .37 - abs(i - 3) * .01, .18)
    return g

def standing(m):
    g = G(); A = g.A(m)
    A(BX(.7, .1, .5), 0, .05, 0); A(pleats(.17, .27, 1.3, 9, .07), 0, .75, 0)
    A(LA([(.2, 0), (.19, .14), (.225, .34), (.2, .5), (.07, .6)], 30), 0, 1.12, 0)
    A(TR(.22, .022, 24, PI * 1.2), 0, 1.42, .05, rx=.3, rz=PI * .85); A(TR(.2, .018, 20, PI), 0, 1.1, .12, rx=PI / 2.4, rz=PI)
    for s in (-1, 1):
        A(S_(.07), s * .23, 1.62, 0); A(C_(.05, .045, .5), s * .26, 1.38, .02, rz=s * .08); A(pleats(.07, .09, .28, 5, .12), s * .27, 1.08, .05); A(S_(.05), s * .27, .96, .07, 1, 1.4, .8)
    A(C_(.045, .04, .4), .3, 1.3, .14, rx=-.8, rz=.2); A(S_(.045), .3, 1.12, .28, 1, 1.3, .7)
    head(A, 1.85, {})
    A(C_(.3, .3, .03, 36), 0, 1.87, -.15, rx=PI / 2); A(TR(.3, .02, 36), 0, 1.87, -.135)
    for i in range(30): a = i / 30 * 2 * PI; A(S_(.022, 8), math.cos(a) * .32, 1.87 + math.sin(a) * .32, -.13)
    return g

def goddess(m, o):
    g = G(); A = g.A(m)
    A(BX(.95, .1, .75), 0, .05, 0); A(BX(.8, .08, .6), 0, .14, 0)
    for i in range(9): A(S_(.03, 8), -.36 + i * .09, .05, .38, 1, 1, .6)
    lotus(A, .19, .26, 2); A(C_(.2, .22, .06, 24), 0, .26, 0)
    for s in (-1, 1):
        A(ridged(.095, .125, .64, 70, .06), s * .085, .6, 0); A(TR(.06, .012, 14), s * .085, .3, 0, rx=PI / 2); A(BX(.09, .035, .16), s * .085, .3, .03)
    A(ridged(.2, .16, .24, 80, .05), 0, .95, 0, 1, 1, .8); A(TR(.19, .02, 26), 0, 1.06, 0, 1, 1, .85, rx=PI / 2); A(S_(.04), 0, 1.06, .16)
    for i in range(-3, 4): A(C_(.014, .008, .16 - abs(i) * .012), i * .04, .94, .16)
    A(LA([(.13, 0), (.115, .1), (.125, .2), (.15, .3), (.11, .38)], 28), 0, 1.07, 0, 1, 1, .8)
    for s in (-1, 1):
        A(S_(.072), s * .07, 1.35, .08); A(S_(.035), s * .07, 1.35, .15); A(S_(.055), s * .17, 1.46, 0)
        A(C_(.034, .03, .22), s * .22, 1.36, 0, rz=s * .45); A(TR(.04, .012, 12), s * .23, 1.33, 0, rx=PI / 2); A(TR(.04, .012, 12), s * .22, 1.4, 0, rx=PI / 2)
    A(C_(.028, .024, .22), .285, 1.15, 0, rz=.15); A(S_(.035), .3, 1.02, 0, 1, 1.4, .6); A(TR(.03, .008, 10), .3, 1.07, 0, rx=PI / 2)
    A(C_(.028, .024, .24), -.3, 1.38, .03, rz=.3); A(S_(.035), -.33, 1.52, .05); A(S_(.04), -.33, 1.6, .05, 1, 1.6, 1)
    for i in range(5): a = i / 5 * 2 * PI; A(S_(.022), -.33 + math.cos(a) * .035, 1.58, .05 + math.sin(a) * .035, 1, 1.8, 1)
    for i in range(3): A(TR(.12 + i * .02, .009, 26), 0, 1.45 - i * .07, .02, 1, 1, .8, rx=PI / 2.2)
    A(S_(.02), 0, 1.2, .1)
    for s in (-1, 1):
        A(S_(.078), s * .17, 1.5, 0, 1.25, .55, 1.15); A(TR(.075, .01, 16), s * .17, 1.47, 0, rx=PI / 2)
        for i in range(7): a = i / 7 * PI; A(S_(.014, 6), s * .17 + math.cos(a) * .075 * s, 1.46, math.sin(a) * .075)
        A(BX(.11, .62, .014), s * .3, .78, -.03, rz=s * .12)
        for i in range(9): A(S_(.012, 6), s * .3 - .045 + i * .011 + s * .06, .46, -.03)
        A(TR(.045, .01, 12), s * .085, .24, .02, rx=PI / 2); A(TR(.045, .01, 12), s * .085, .2, .02, rx=PI / 2)
        for i in range(5): A(S_(.014, 6), s * .085 + (i - 2) * .018, .205, .14)
        A(C_(.012, .008, .3), s * .1, 1.5, -.06, rz=s * .1)
    A(TR(.17, .008, 24, PI), 0, .92, .1, 1, 1, .6, rx=PI / 2.1, rz=PI); A(TR(.15, .008, 24, PI), 0, .84, .14, 1, 1, .5, rx=PI / 2.1, rz=PI); A(S_(.045), 0, .84, .2, 1, 1, .6)
    A(S_(.075), 0, 1.74, -.1, 1.2, 1, 1); hand(A, .3, 1.0, 0, 0); hand(A, -.33, 1.5, .05, .3)
    head(A, 1.62, o)
    A(C_(.27, .27, .025, 36), 0, 1.62, -.14, rx=PI / 2)
    for i in range(26): a = i / 26 * 2 * PI; A(C_(0, .014, .08, 6), math.cos(a) * .3, 1.62 + math.sin(a) * .3, -.14, rz=a - PI / 2)
    if o.get('arms4'):
        for s in (-1, 1): A(C_(.03, .026, .3), s * .3, 1.6, -.04, rz=-s * .9); A(S_(.04), s * .46, 1.78, -.04, 1, 1.6, 1)
    if o.get('arch'):
        for i in range(17):
            t = PI * i / 16; px, py = math.cos(t) * .62, 1.45 + math.sin(t) * .62
            A(S_(.035, 8) if i % 2 else TR(.05, .012, 12), px, py, -.12)
        A(TR(.62, .02, 48, PI), 0, 1.45, -.12); A(TR(.52, .012, 48, PI), 0, 1.45, -.12)
        for j in range(11):
            for s in (-1, 1): A(S_(.034, 8) if j % 2 else TR(.045, .012, 12), s * .62, .3 + j * .1, -.12)
        for s in (-1, 1): A(C_(.02, .02, 1.3), s * .62, .8, -.12)
        A(S_(.11), 0, 2.12, -.1, 1.2, 1, .8)
        for s in (-1, 1): A(C_(0, .03, .14, 8), s * .1, 2.22, -.1, rz=-s * .5); A(S_(.012), s * .04, 2.14, 0)
    return g

def saraswati(m_wood):
    g = G(); A = g.A(m_wood)
    for i, d in enumerate([(1.05, .1, .8), (.95, .1, .72), (.86, .1, .64)]):
        A(BX(*d), 0, .05 + i * .1, 0)
        for k in range(9): A(S_(.03, 8), -.38 + k * .095, .05 + i * .1, d[2] / 2 + .01, 1, 1, .6)
    lotus(A, .36, .34, 3); g.put(seated(m_wood, {'crown': 1, 'arms4': 1, 'goddess': 1}), 0, .52, 0)
    A(C_(.013, .013, 1.0), .04, 1.14, .22, rz=-.72); A(S_(.1), -.3, .78, .22, 1, .8, .7); A(S_(.04), .38, 1.52, .22, 1.2, 1, 1)
    for i in range(7): A(TR(.017, .004, 8), -.15 + i * .075, .9 + i * .08, .22, rx=PI / 2)
    return g

def stele(w, h, relmat, fig=None, sc=None):
    g = G(); A = g.A(relmat); r = w / 2; A(arch_slab(w, h), 0, 0, 0)
    n = round(w * 22)
    for i in range(n + 1):
        t = PI * i / n; A(S_(.03, 8) if i % 2 else TR(.03, .01, 10), math.cos(t) * (r - .07), h - r + math.sin(t) * (r - .07), .11)
    j, yy = 0, .14
    while yy < h - r:
        for sd in (-1, 1): A(S_(.03, 8) if j % 2 else TR(.028, .01, 10), sd * (r - .07), yy, .11)
        j += 1; yy += .1
    A(BX(w * .96, .07, .2), 0, .04, .05)
    if fig: g.put(fig, 0, h * .06, .12, 0, sc or w * .95)
    return g

def gate(jm, red, black):
    g = G(); J = g.A(jm)
    for dx in (-.65, .65): J(BX(.4, 2.1, .34), dx, 1.4, 0)
    J(BX(1.9, .3, .42), 0, 2.6, 0); A = g.A(red); B = g.A(black)
    for i in range(14): A(S_(.07), -.86 + i * .132, 2.8, .1, 1, .7, 1)
    for s in (-1, 1): A(C_(.15, .15, .46), s * .95, 2.6, 0, rz=PI / 2)
    B(BX(1.8, .35, .8), 0, .175, 0); B(BX(1.5, .35, .65), 0, .52, 0); return g

def railing(pm, lm, red, black):
    g = G(); P, L, A, B = g.A(pm), g.A(lm), g.A(red), g.A(black)
    for dx in (-.9, 0, .9): P(BX(.5, 1.5, .28), dx, 1.25, 0)
    L(BX(2.7, .24, .36), 0, 2.37, 0)
    for dx in (-.45, .45): A(C_(.05, .05, .5), dx, 1.7, 0, rz=PI / 2)
    B(BX(3.2, .5, .9), 0, .25, 0); return g

# ---------------------------------------------------------------- textures
def noise_tex(base, lt, dk, size=256):
    im = np.zeros((size, size, 3), np.float32) + np.array(base, np.float32)
    rng = np.random.default_rng(3)
    for _ in range(9000):
        x, y, s = rng.integers(0, size), rng.integers(0, size), rng.integers(1, 6); c = np.array(lt if rng.random() < .5 else dk, np.float32); a = .05 + rng.random() * .15
        im[y:y + s, x:x + s] = im[y:y + s, x:x + s] * (1 - a) + c * a
    return Image.fromarray(im.clip(0, 255).astype(np.uint8))

def wood_tex(size=256):
    im = Image.new('RGB', (size, size), (139, 83, 48)); d = ImageDraw.Draw(im)
    for _ in range(700):
        x, y = R.randrange(size), R.randrange(size); c = (50, 25, 10) if R.random() < .5 else (190, 120, 70)
        d.line([x, y, x + R.randint(0, 2), y + R.randint(10, 50)], fill=c)
    return im

def relief_tex(kind, W=256, H=384):
    im = Image.new('L', (W, H), 120); d = ImageDraw.Draw(im)
    for _ in range(6000): x, y = R.randrange(W), R.randrange(H); v = R.randint(88, 168); d.point((x, y), fill=v)
    E = lambda x, y, rx, ry, v: d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=int(v))
    def man(x, y, s, v):
        E(x, y, 13 * s, 15 * s, v); E(x, y + 42 * s, 21 * s, 30 * s, v); E(x, y + 100 * s, 15 * s, 34 * s, v - 15)
        E(x - 26 * s, y + 45 * s, 6 * s, 24 * s, v - 10); E(x + 26 * s, y + 45 * s, 6 * s, 24 * s, v - 10); E(x, y + 34 * s, 24 * s, 6 * s, v + 15)
    def scroll(x, y, r): d.arc([x - r, y - r, x + r, y + r], 0, 310, fill=228, width=5); E(x, y, r * .35, r * .35, 240)
    if kind == 'buddha':
        d.line([12, H, 12, 128], fill=225, width=8); d.line([W - 12, H, W - 12, 128], fill=225, width=8); d.arc([12, 12, W - 12, 244], 180, 360, fill=225, width=8)
        for k in range(16):
            a = .1 + k * .2
            if a < PI: x, y = 128 - math.cos(a) * 100, 128 - math.sin(a) * 100; d.polygon([(x - 7, y + 4), (x, y - 20), (x + 7, y + 4)], fill=215)
        E(128, 150, 52, 52, 150); man(128, 138, 1.4, 235)
        for i in range(9): E(34 + i * 24, 350, 12, 20, 210)
        man(52, 235, .5, 205); man(204, 235, .5, 205)
    elif kind == 'couple':
        E(128, 120, 100, 100, 150); man(80, 70, 1.15, 230); man(176, 80, 1.1, 215)
    elif kind == 'panel':
        for r in range(4):
            y = 14 + r * 94; d.rectangle([14, y, W - 14, y + 84], outline=220, width=6)
            for x in (70, 130, 190): man(x, y + 6, .4, 215)
    elif kind == 'medal':
        for r in range(3):
            y = 60 + r * 120; E(128, y, 80, 80, 150); E(128, y, 64, 64, 200)
            for i in range(12): a = i * PI / 6; E(128 + math.cos(a) * 44, y + math.sin(a) * 44, 12, 12, 235)
            E(128, y, 20, 20, 240)
    else:  # 'dance' and 'shiva'
        for i in range(16): a = PI * (i + .5) / 16; scroll(128 - math.cos(a) * 108, 130 - math.sin(a) * 108, 13)
        for y in range(130, 300, 26): scroll(20, y, 11); scroll(236, y, 11)
        for i in range(8): scroll(20 + i * 31, 364, 12)
        for i in range(5): E(128, 78 - i * 9, 19 - i * 3, 7, 235 - i * 4)
        E(128, 100, 20, 23, 240)
        for i in range(4): d.arc([128 - 22 - i * 8, 118 - 22 - i * 8, 128 + 22 + i * 8, 118 + 22 + i * 8], 10, 170, fill=238, width=3)
        E(128, 172, 26, 40, 226)
        for s_, x1, y1, x2, y2 in [(1, 45, -10, 60, -55), (-1, 45, -10, 60, -55), (1, 52, 25, 84, 8), (-1, 52, 25, 84, 8), (1, 30, 42, 6, 72), (-1, 30, 42, 6, 72)]:
            d.line([128 + s_ * 18, 134, 128 + s_ * x1, 134 + y1, 128 + s_ * x2, 134 + y2], fill=222, width=11); E(128 + s_ * x2, 134 + y2, 9, 9, 238)
        E(128, 214, 42, 22, 216)
        for i in range(-5, 6): d.line([128 + i * 7, 200, 128 + i * 8, 232], fill=235, width=2)
        E(168, 240, 38, 13, 226); E(96, 270, 13, 36, 222)
        if kind == 'shiva':
            d.line([52, 60, 52, 230], fill=238, width=6)
            for dx in (-9, 0, 9): d.line([52 + dx, 60, 52 + dx, 42], fill=238, width=6)
            E(128, 326, 92, 26, 205); E(60, 306, 20, 22, 215); E(205, 296, 12, 14, 225)
    return im

def to_normal(gray, strength=3.0):
    h = np.asarray(gray.convert('L'), np.float32) / 255.
    dx = np.roll(h, -1, 1) - np.roll(h, 1, 1); dy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    n = np.dstack([-dx * strength, dy * strength, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8))

lin = lambda c: [(x / 255.) ** 2.2 for x in c]
TEXTURES, MATS = {}, {}
def tex(name, img):
    TEXTURES[name] = (img.convert('RGB'), to_normal(img)); img.convert('RGB').save(f'{TEX}/{name}.png'); to_normal(img).save(f'{TEX}/{name}_normal.png')
def stone(name, base, lt, dk):
    tex(name, noise_tex(base, lt, dk)); MATS[name] = dict(tex=name, rough=1, metal=0)
stone('sandstone_red', (169, 105, 74), (240, 180, 140), (70, 35, 25)); stone('basalt_dark', (58, 58, 61), (130, 130, 135), (6, 6, 8)); stone('stone_grey', (91, 90, 88), (150, 148, 142), (20, 20, 20))
tex('wood_carved', wood_tex()); MATS['wood_carved'] = dict(tex='wood_carved', rough=.55, metal=0)
MATS['bronze'] = dict(color=[.43, .2, .06], rough=.38, metal=.75); MATS['black_plinth'] = dict(color=[.006, .006, .006], rough=.5, metal=.1)
for k, tint in dict(buddha=(89, 89, 92), couple=(176, 117, 85), panel=(176, 117, 85), medal=(176, 117, 85), dance=(106, 90, 78), shiva=(90, 93, 98)).items():
    tex('relief_' + k, relief_tex(k)); MATS['relief_' + k] = dict(tex='relief_' + k, color=lin(tint), rough=1, metal=0)
MATS['relief_buddha_red'] = dict(tex='relief_buddha', color=lin((176, 117, 85)), rough=1, metal=0)

# ---------------------------------------------------------------- GLB writer
def write_glb(name, grp):
    by = {}
    for (V, UV, F), m, M in grp.items:
        P = (np.c_[V, np.ones(len(V))] @ M.T)[:, :3]; by.setdefault(m, []).append((P, UV, F))
    binb = bytearray(); views, accs, imgs, texs, mats_j, mesh_prims, tex_idx, mat_idx = [], [], [], [], [], [], {}, {}
    def view(data, target=None):
        while len(binb) % 4: binb.append(0)
        views.append(dict(buffer=0, byteOffset=len(binb), byteLength=len(data), **({'target': target} if target else {}))); binb.extend(data); return len(views) - 1
    def img_index(img):
        import io; b = io.BytesIO(); img.save(b, 'PNG'); imgs.append(dict(bufferView=view(b.getvalue()), mimeType='image/png')); texs.append(dict(source=len(imgs) - 1)); return len(texs) - 1
    for m, parts in by.items():
        P = np.concatenate([p[0] for p in parts]).astype(np.float32); UV = np.concatenate([p[1] for p in parts]).astype(np.float32)
        off = 0; Fs = []
        for p in parts: Fs.append(p[2] + off); off += len(p[0])
        F = np.concatenate(Fs).astype(np.uint32)
        keep = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) > 1e-12; F = F[keep]
        N = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        for k in range(3): np.add.at(N, F[:, k], fn)
        N = (N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)).astype(np.float32)
        UV = UV * np.array([1, -1], np.float32) + np.array([0, 1], np.float32) if False else UV
        a = {}
        for key, arr, typ, tgt in (('POSITION', P, 'VEC3', 34962), ('NORMAL', N, 'VEC3', 34962), ('TEXCOORD_0', UV, 'VEC2', 34962)):
            accs.append(dict(bufferView=view(arr.tobytes(), tgt), componentType=5126, count=len(arr), type=typ, **({'min': P.min(0).tolist(), 'max': P.max(0).tolist()} if key == 'POSITION' else {}))); a[key] = len(accs) - 1
        accs.append(dict(bufferView=view(F.ravel().tobytes(), 34963), componentType=5125, count=int(F.size), type='SCALAR'))
        d = MATS[m]; pbr = dict(baseColorFactor=list(d.get('color', [1, 1, 1])) + [1], metallicFactor=d['metal'], roughnessFactor=d['rough']); mj = dict(name=m, pbrMetallicRoughness=pbr)
        if 'tex' in d:
            t = d['tex']
            if t not in tex_idx: tex_idx[t] = (img_index(TEXTURES[t][0]), img_index(TEXTURES[t][1]))
            pbr['baseColorTexture'] = dict(index=tex_idx[t][0]); mj['normalTexture'] = dict(index=tex_idx[t][1], scale=1.0)
        mats_j.append(mj); mesh_prims.append(dict(attributes=a, indices=len(accs) - 1, material=len(mats_j) - 1))
    js = dict(asset=dict(version='2.0', generator='indian-museum-3d tools/build_glb.py'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name=name, mesh=0)],
              meshes=[dict(name=name, primitives=mesh_prims)], materials=mats_j, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(binb))],
              samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)])
    if imgs: js.update(images=imgs, textures=[dict(source=t['source'], sampler=0) for t in texs])
    jb = json.dumps(js, separators=(',', ':')).encode(); jb += b' ' * (-len(jb) % 4); binb.extend(b'\0' * (-len(binb) % 4))
    with open(f'{OUT}/{name}.glb', 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(jb) + 8 + len(binb))); f.write(struct.pack('<I4s', len(jb), b'JSON') + jb); f.write(struct.pack('<I4s', len(binb), b'BIN\0') + bytes(binb))
    print(f'{name}.glb', round(os.path.getsize(f"{OUT}/{name}.glb") / 1024), 'KB,', sum(len(p["attributes"]) and 1 for p in mesh_prims), 'materials')

MODELS = {
    'saraswati_wood': lambda: saraswati('wood_carved'),
    'goddess_bronze': lambda: goddess('bronze', {'crown': 1}),
    'goddess_bronze_four_arms_arch': lambda: goddess('bronze', {'crown': 1, 'arms4': 1, 'arch': 1}),
    'seated_buddha_dark': lambda: seated('basalt_dark'),
    'seated_deity_crowned_dark': lambda: seated('basalt_dark', {'crown': 1, 'arms4': 1, 'fat': 1}),
    'buddha_serpent_hood_dark': lambda: seated('basalt_dark', {'naga': 1}),
    'standing_buddha_red': lambda: standing('sandstone_red'),
    'stele_seated_buddha_dark': lambda: stele(1.0, 1.5, 'relief_buddha', seated('basalt_dark')),
    'stele_dancing_saraswati': lambda: stele(.85, 1.5, 'relief_dance'),
    'stele_shiva_on_elephant': lambda: stele(.9, 1.6, 'relief_shiva'),
    'stele_couple_red': lambda: stele(.8, 1.45, 'relief_couple'),
    'boulder_stone': lambda: (lambda g: (g.A('stone_grey')(boulder(.9, 1.8), 0, .0, 0), g)[1])(G()),
    'gateway_carved': lambda: gate('relief_panel', 'sandstone_red', 'black_plinth'),
    'railing_set': lambda: railing('relief_medal', 'relief_panel', 'sandstone_red', 'black_plinth'),
}
if __name__ == '__main__':
    for k, f in MODELS.items(): write_glb(k, f())
