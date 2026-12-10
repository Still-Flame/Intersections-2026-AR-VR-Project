"""Victoria Memorial Hall, Kolkata: exterior model at real scale (metres, Y up).
x = east-west (long axis, 103 m), z = north-south (69 m, north = -z), y = up.
Overall 103.02 x 69.49 m; 56.08 m to the base of the Angel of Victory, which is 4.88 m tall."""
import numpy as np
from kit import Builder

B = Builder()
B.material("marble", "#EEECE6", rough=0.55)
B.material("marble_shade", "#DCD8CF", rough=0.6)
B.material("dome", "#F2F0EA", rough=0.45)
B.material("openings", "#3B3833", rough=0.9)
B.material("bronze", "#2E2B27", metal=0.6, rough=0.45)
B.material("steps", "#CFCAC0", rough=0.8)

TAU = 2 * np.pi
PLINTH = 2.2           # raised terrace
WING_H = 18.0          # top of the perimeter wings (parapet below)
CORE_H = 26.0          # top of the central octagon
CX, CZ = 47.0, 28.0    # corner tower centres


def octagon(r, cx=0.0, cz=0.0):
    a = np.arange(8) * TAU / 8 + TAU / 16
    return [(cx + r * np.cos(t), cz + r * np.sin(t)) for t in a]


def arched_window(group, x, z, y0, w, h, normal, depth=0.25):
    """Dark recessed opening with a round head, set just proud of the wall it faces."""
    nx, nz = normal
    off = 0.06
    cx, cz = x + nx * off, z + nz * off
    rot = np.arctan2(nx, nz)
    B.box(group, "openings", [cx, y0 + (h - w / 2) / 2, cz], [w, h - w / 2, depth], rot_y=rot)
    # the head: a flat half-disc facing outwards
    t = np.linspace(0, np.pi, 9)
    for i in range(8):
        a0, a1 = t[i], t[i + 1]
        p0 = np.array([np.cos(a0) * w / 2, y0 + h - w / 2 + np.sin(a0) * w / 2])
        p1 = np.array([np.cos(a1) * w / 2, y0 + h - w / 2 + np.sin(a1) * w / 2])
        mid = (p0 + p1) / 2
        seg = np.linalg.norm(p1 - p0)
        hgt = mid[1] - (y0 + h - w / 2)
        # vertical slice from the spring line up to the arc
        lx = mid[0]
        px = cx + np.cos(rot) * lx
        pz = cz - np.sin(rot) * lx
        B.box(group, "openings", [px, y0 + h - w / 2 + hgt / 2, pz], [seg, max(hgt, 0.05), depth], rot_y=rot)


def balustrade(group, a, b, y, spacing=1.6, h=1.1):
    """Parapet rail with posts between two points on the roof edge."""
    a, b = np.array(a, float), np.array(b, float)
    L = np.linalg.norm(b - a)
    B.beam(group, "marble", [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.45, 0.25)
    B.beam(group, "marble", [a[0], y + 0.15, a[1]], [b[0], y + 0.15, b[1]], 0.5, 0.3)
    n = max(2, int(L / spacing))
    for i in range(n + 1):
        p = a + (b - a) * i / n
        B.box(group, "marble", [p[0], y + h / 2, p[1]], [0.35, h, 0.35])


# ---------------------------------------------------------------- terrace and steps
B.box("terrace", "steps", [0, PLINTH / 2, 0], [100, PLINTH, 62])
for side in (-1, 1):                         # broad flights up to the north and south porches
    for k in range(5):
        y = PLINTH * (k + 0.5) / 5
        B.box("terrace", "steps", [0, y / 2 + 0.01, side * (31 + 4.2 - k * 0.8)], [24, y, 0.8])

# ---------------------------------------------------------------- perimeter wings (long north and south ranges)
for side in (-1, 1):
    zc = side * 23.0
    B.box("wings", "marble", [0, PLINTH + (WING_H - PLINTH) / 2, zc], [84, WING_H - PLINTH, 11])
    B.box("wings", "marble_shade", [0, PLINTH + 0.6, zc], [84.6, 1.2, 11.6])           # base course
    B.box("wings", "marble_shade", [0, WING_H - 0.6, zc], [84.8, 1.2, 11.8])           # cornice
    balustrade("wings", (-42, zc + side * 5.6), (-9, zc + side * 5.6), WING_H)
    balustrade("wings", (9, zc + side * 5.6), (42, zc + side * 5.6), WING_H)
    # two storeys of arched windows on the outer face, skipping the porch bay
    face = zc + side * 5.5
    for x in np.arange(-38, 39, 5.0):
        if abs(x) < 11:
            continue
        arched_window("wings", x, face, PLINTH + 2.2, 2.0, 5.0, (0, side))
        arched_window("wings", x, face, PLINTH + 9.6, 1.8, 4.2, (0, side))

# ---------------------------------------------------------------- east and west end blocks with apses
for side in (-1, 1):
    xc = side * 36.0
    B.box("end_blocks", "marble", [xc, PLINTH + (WING_H - PLINTH) / 2, 0], [12, WING_H - PLINTH, 36])
    # apse: half octagon-ish curve made from a 24-sided prism, clipped by keeping the outer half
    pts = []
    for t in np.linspace(-np.pi / 2, np.pi / 2, 19):
        pts.append((xc + side * 15.5 * np.cos(t), 15.5 * np.sin(t)))
    B.prism("end_blocks", "marble", pts, PLINTH, WING_H - 1.5)
    cpts = [(xc + side * 16.0 * np.cos(t), 16.0 * np.sin(t)) for t in np.linspace(-np.pi / 2, np.pi / 2, 19)]
    B.prism("end_blocks", "marble_shade", cpts, WING_H - 1.5, WING_H - 0.3)                    # apse cornice
    for t in np.linspace(-np.pi / 2 + 0.35, np.pi / 2 - 0.35, 7):
        nx, nz = side * np.cos(t), np.sin(t)
        arched_window("end_blocks", xc + nx * 15.5, nz * 15.5, PLINTH + 2.2, 2.0, 5.0, (nx, nz))
        arched_window("end_blocks", xc + nx * 15.5, nz * 15.5, PLINTH + 9.6, 1.8, 4.2, (nx, nz))

# ---------------------------------------------------------------- inner ranges between the core and the wings
B.box("inner_ranges", "marble_shade", [0, PLINTH + 6, 0], [72, 12, 36])

# ---------------------------------------------------------------- central octagon
B.prism("core", "marble", octagon(18.5), PLINTH, CORE_H)
B.prism("core", "marble_shade", octagon(19.0), CORE_H - 1.4, CORE_H)                    # cornice
for i in range(8):
    a = TAU / 8 * i
    nx, nz = np.cos(a), np.sin(a)
    r = 18.5 * np.cos(TAU / 16)
    arched_window("core", nx * r, nz * r, WING_H + 1.0, 2.6, 5.5, (nx, nz))

# ---------------------------------------------------------------- north and south porches
for side in (-1, 1):
    zf = side * 33.5
    B.box("porches", "marble", [0, PLINTH + (22 - PLINTH) / 2, side * 30.0], [20, 22 - PLINTH, 7])
    B.box("porches", "marble_shade", [0, 22 - 0.7, side * 30.0], [20.8, 1.4, 7.8])
    # three-arched loggia on the front
    for x in (-6.0, 0.0, 6.0):
        arched_window("porches", x, zf, PLINTH + 0.2, 4.4, 11.5, (0, side), depth=0.4)
    # paired columns between the arches
    for x in (-9.0, -3.0, 3.0, 9.0):
        for dx in (-0.45, 0.45):
            B.cyl("porches", "marble", (x + dx, zf + side * 0.5), PLINTH, PLINTH + 13.5, 0.38, sections=12)
    # attic with a sculpture group on top
    B.box("porches", "marble", [0, 22 + 1.6, side * 30.0], [12, 3.2, 5])
    for dx, hh in ((-2.6, 3.2), (0, 4.0), (2.6, 3.2)):
        B.cyl("porches", "bronze", (dx, side * 30.0), 25.2, 25.2 + hh, 0.7, sections=10, r_top=0.35)
        B.dome("porches", "bronze", (dx, side * 30.0), 25.2 + hh, 0.45, 0.6, sections=10, rings=5)

# ---------------------------------------------------------------- corner towers with domes
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = sx * CX, sz * CZ
        B.box("corner_towers", "marble", [x, (PLINTH + 22) / 2, z], [8.5, 22 - PLINTH, 8.5])
        B.box("corner_towers", "marble_shade", [x, 21.4, z], [9.1, 1.2, 9.1])
        B.prism("corner_towers", "marble", octagon(3.8, x, z), 22, 25)
        for i in range(8):
            a = TAU / 8 * i
            arched_window("corner_towers", x + 3.5 * np.cos(a), z + 3.5 * np.sin(a), 22.3, 0.9, 2.3,
                          (np.cos(a), np.sin(a)), depth=0.15)
        B.dome("corner_towers", "dome", (x, z), 25, 3.9, 4.8)
        B.cyl("corner_towers", "bronze", (x, z), 29.7, 31.2, 0.18, sections=8)
        for dx in (-1, 1):
            for dz in (-1, 1):
                arched_window("corner_towers", x + dx * 4.25, z, PLINTH + 3, 1.6, 4.5, (dx, 0))
                arched_window("corner_towers", x, z + dz * 4.25, PLINTH + 3, 1.6, 4.5, (0, dz))

# ---------------------------------------------------------------- four chhatris round the drum
for i in range(4):
    a = TAU / 8 + i * TAU / 4
    x, z = 15.2 * np.cos(a), 15.2 * np.sin(a)
    B.prism("chhatris", "marble", octagon(3.0, x, z), CORE_H, CORE_H + 1.0)
    for k in range(8):
        t = TAU / 8 * k + TAU / 16
        B.cyl("chhatris", "marble", (x + 2.5 * np.cos(t), z + 2.5 * np.sin(t)), CORE_H + 1.0, CORE_H + 4.6, 0.22, sections=8)
    B.prism("chhatris", "marble_shade", octagon(3.2, x, z), CORE_H + 4.6, CORE_H + 5.4)
    B.dome("chhatris", "dome", (x, z), CORE_H + 5.4, 3.0, 3.6)
    B.cyl("chhatris", "bronze", (x, z), CORE_H + 9.0, CORE_H + 10.3, 0.15, sections=8)

# ---------------------------------------------------------------- drum, colonnade and main dome
DRUM0, DRUM1 = CORE_H, CORE_H + 8.5
B.cyl("dome", "marble_shade", (0, 0), DRUM0, DRUM0 + 1.0, 14.6, sections=48)            # base ring
B.cyl("dome", "marble", (0, 0), DRUM0 + 1.0, DRUM1, 12.4, sections=48)                  # drum wall
for k in range(24):
    t = TAU / 24 * k
    B.cyl("dome", "marble", (13.5 * np.cos(t), 13.5 * np.sin(t)), DRUM0 + 1.0, DRUM1 - 0.4, 0.42, sections=10)
    if k % 3 == 0:
        arched_window("dome", 12.4 * np.cos(t + TAU / 48), 12.4 * np.sin(t + TAU / 48), DRUM0 + 2.2, 1.3, 4.0,
                      (np.cos(t + TAU / 48), np.sin(t + TAU / 48)), depth=0.15)
B.cyl("dome", "marble_shade", (0, 0), DRUM1 - 0.4, DRUM1 + 1.2, 14.4, sections=48)       # entablature
B.cyl("dome", "marble", (0, 0), DRUM1 + 1.2, DRUM1 + 2.4, 12.2, sections=48)             # dome base
DOME0, DOME_R, DOME_RISE = DRUM1 + 2.4, 11.6, 16.0
B.dome("dome", "dome", (0, 0), DOME0, DOME_R, DOME_RISE, sections=48, rings=16)
# lantern and the ball under the angel
LAN0 = DOME0 + DOME_RISE - 0.6
B.cyl("dome", "marble", (0, 0), LAN0, LAN0 + 2.6, 1.9, sections=16)
B.dome("dome", "dome", (0, 0), LAN0 + 2.6, 1.9, 1.2, sections=16, rings=6)
TOP = 56.08
B.cyl("dome", "bronze", (0, 0), LAN0 + 3.7, TOP - 0.9, 0.3, sections=8)
B.dome("angel", "bronze", (0, 0), TOP - 0.9, 0.9, 0.9, sections=12, rings=6)

# ---------------------------------------------------------------- Angel of Victory (4.88 m, simplified)
A0 = TOP
B.cyl("angel", "bronze", (0, 0), A0, A0 + 2.4, 0.75, sections=12, r_top=0.35)           # robe
B.cyl("angel", "bronze", (0, 0), A0 + 2.4, A0 + 3.5, 0.35, sections=10, r_top=0.28)     # torso
B.dome("angel", "bronze", (0, 0), A0 + 3.5, 0.28, 0.55, sections=10, rings=5)           # head
for s in (-1, 1):                                                                       # wings
    B.beam("angel", "bronze", [s * 0.25, A0 + 3.2, -0.15], [s * 1.6, A0 + 4.8, -0.55], 0.12, 0.9)
B.beam("angel", "bronze", [0.2, A0 + 3.3, 0.1], [0.9, A0 + 4.6, 0.5], 0.1)               # raised arm and trumpet

if __name__ == "__main__":
    import os
    os.makedirs("/home/claude/models/out", exist_ok=True)
    sc, tris = B.export("/home/claude/models/out/victoria_memorial")
    b = sc.bounds
    print("triangles", tris, "bounds", np.round(b, 2).tolist(), "size", np.round(b[1] - b[0], 2).tolist())
