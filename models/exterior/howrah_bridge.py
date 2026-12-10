"""Howrah Bridge (Rabindra Setu), Kolkata: exterior model at real scale (metres, Y up).
x = along the bridge, z = across, y = up from the river surface (y = 0).
Spans: approaches | 99.1 m anchor arm | 457.5 m main span (142.75 m cantilever arm,
172 m suspended span, 142.75 m cantilever arm) | 99.1 m anchor arm | approaches = about 705 m.
Towers about 82 m high; deck 21.6 m wide with a 4.6 m footpath outside each truss."""
import numpy as np
from kit import Builder

B = Builder()
B.material("steel", "#A7AAA6", metal=0.35, rough=0.55)
B.material("steel_dark", "#7E817D", metal=0.35, rough=0.6)
B.material("deck", "#55534F", rough=0.95)
B.material("footpath", "#8F8A80", rough=0.9)
B.material("concrete", "#B9B2A3", rough=0.95)

TOWER = 228.75            # half the main span
ANCHOR_END = TOWER + 99.125
SUSP = 86.0               # half the suspended span
END = 352.5               # half the overall length
DECK = 9.0                # road level above the river
TRUSS_Z = 11.6            # centre lines of the two main trusses
TOP = 82.0                # tower tops


def top_chord_y(x):
    """Height of the top chord at distance x from the centre of the bridge."""
    x = abs(x)
    if x <= SUSP:                                   # suspended span: shallow arch
        return DECK + 21.0 + 6.0 * np.cos(np.pi * x / (2 * SUSP)) ** 2 * 1.0 - 0.0
    if x <= TOWER:                                  # cantilever arm: curves up to the tower top
        t = (x - SUSP) / (TOWER - SUSP)
        return DECK + 21.0 + (TOP - DECK - 21.0) * t ** 1.6
    t = (x - TOWER) / (ANCHOR_END - TOWER)          # anchor arm: drops to the land end
    return TOP - (TOP - DECK - 13.0) * t ** 0.8


def panel_points():
    xs = list(np.linspace(0, SUSP, 7))                          # 6 panels each side of the centre
    xs += list(np.linspace(SUSP, TOWER, 11))[1:]                # 10 panels in each cantilever arm
    xs += list(np.linspace(TOWER, ANCHOR_END, 8))[1:]           # 7 panels in each anchor arm
    xs = np.array(xs)
    return np.concatenate([-xs[::-1], xs[1:]])


X = panel_points()

# ------------------------------------------------------------------ main trusses
for z in (-TRUSS_Z, TRUSS_Z):
    g = "truss_north" if z < 0 else "truss_south"
    for i in range(len(X) - 1):
        x0, x1 = X[i], X[i + 1]
        y0, y1 = top_chord_y(x0), top_chord_y(x1)
        B.beam(g, "steel", [x0, DECK, z], [x1, DECK, z], 1.6, 2.2)          # bottom chord
        B.beam(g, "steel", [x0, y0, z], [x1, y1, z], 1.8, 1.8)              # top chord
        # diagonals: lean towards the towers; tall panels get a full X
        tall = max(y0, y1) - DECK > 30
        toward_tower = (abs(x1) > abs(x0)) == (abs(x1) <= TOWER)
        a, b = ((x0, DECK), (x1, y1)) if toward_tower else ((x0, y0), (x1, DECK))
        B.beam(g, "steel", [a[0], a[1], z], [b[0], b[1], z], 0.9, 0.9)
        if tall:
            c, d = ((x0, y0), (x1, DECK)) if toward_tower else ((x0, DECK), (x1, y1))
            B.beam(g, "steel_dark", [c[0], c[1], z], [d[0], d[1], z], 0.7, 0.7)
            # a mid-height strut stiffens the tall panels
            ym = DECK + (min(y0, y1) - DECK) * 0.5
            B.beam(g, "steel_dark", [x0, ym, z], [x1, ym, z], 0.6, 0.6)
    for x in X:                                                             # verticals (hangers)
        B.beam(g, "steel", [x, DECK - 1.1, z], [x, top_chord_y(x), z], 1.0, 1.0)

# ------------------------------------------------------------------ towers (one pair of legs per truss)
for sx in (-1, 1):
    xt = sx * TOWER
    for z in (-TRUSS_Z, TRUSS_Z):
        g = "towers"
        for dx in (-3.2, 3.2):
            B.beam(g, "steel", [xt + dx, 2.0, z], [xt + dx * 0.45, TOP, z], 2.2, 2.2)
        for y in np.arange(8, TOP - 4, 12):                                 # tower lattice
            B.beam(g, "steel_dark", [xt - 3.2 + 1.75 * (y / TOP), y, z], [xt + 3.2 - 1.75 * (y / TOP), y + 12, z], 0.6, 0.6)
            B.beam(g, "steel_dark", [xt + 3.2 - 1.75 * (y / TOP), y, z], [xt - 3.2 + 1.75 * (y / TOP), y + 12, z], 0.6, 0.6)
        B.box(g, "steel", [xt, TOP + 0.8, z], [6.0, 1.6, 3.0])             # cap
    # cross-bracing between the two towers, above the road
    for y in (DECK + 30, DECK + 50, TOP - 2):
        B.beam("towers", "steel", [xt, y, -TRUSS_Z], [xt, y, TRUSS_Z], 1.4, 2.0)
    for y0, y1 in ((DECK + 30, DECK + 50), (DECK + 50, TOP - 2)):
        B.beam("towers", "steel_dark", [xt, y0, -TRUSS_Z], [xt, y1, TRUSS_Z], 0.8, 0.8)
        B.beam("towers", "steel_dark", [xt, y0, TRUSS_Z], [xt, y1, -TRUSS_Z], 0.8, 0.8)
    # piers under the towers
    for z in (-TRUSS_Z, TRUSS_Z):
        B.box("piers", "concrete", [xt, 1.0, z], [14, 4.0, 10])

# ------------------------------------------------------------------ overhead bracing between the trusses
for i, x in enumerate(X):
    yt = top_chord_y(x)
    if yt - DECK < 12:                                                      # keep clear of the traffic
        continue
    B.beam("overhead_bracing", "steel", [x, yt, -TRUSS_Z], [x, yt, TRUSS_Z], 1.0, 1.4)
    # knee braces form a portal at each panel point
    B.beam("overhead_bracing", "steel_dark", [x, yt - 4.5, -TRUSS_Z], [x, yt, -TRUSS_Z + 4.5], 0.6, 0.6)
    B.beam("overhead_bracing", "steel_dark", [x, yt - 4.5, TRUSS_Z], [x, yt, TRUSS_Z - 4.5], 0.6, 0.6)
    if i + 1 < len(X):                                                      # X-bracing in the plane of the top chords
        x1 = X[i + 1]
        y1 = top_chord_y(x1)
        if y1 - DECK >= 12:
            B.beam("overhead_bracing", "steel_dark", [x, yt, -TRUSS_Z], [x1, y1, TRUSS_Z], 0.5, 0.5)
            B.beam("overhead_bracing", "steel_dark", [x, yt, TRUSS_Z], [x1, y1, -TRUSS_Z], 0.5, 0.5)

# ------------------------------------------------------------------ deck, footpaths, railings
B.box("deck", "deck", [0, DECK + 0.25, 0], [2 * ANCHOR_END, 0.5, 2 * TRUSS_Z - 1.6])
for x in X:                                                                 # cross girders under the road
    B.beam("deck", "steel_dark", [x, DECK - 1.0, -TRUSS_Z], [x, DECK - 1.0, TRUSS_Z], 0.8, 1.8)
for s in (-1, 1):
    zc = s * (TRUSS_Z + 1.0 + 2.3)
    B.box("footpaths", "footpath", [0, DECK + 0.2, zc], [2 * ANCHOR_END, 0.4, 4.6])
    zr = s * (TRUSS_Z + 1.0 + 4.6)
    B.beam("footpaths", "steel", [-ANCHOR_END, DECK + 1.3, zr], [ANCHOR_END, DECK + 1.3, zr], 0.15, 0.15)
    for x in np.arange(-ANCHOR_END, ANCHOR_END + 0.1, 6.0):
        B.box("footpaths", "steel", [x, DECK + 0.85, zr], [0.15, 0.9, 0.15])
    for x in X:                                                             # brackets carrying the footpath
        B.beam("footpaths", "steel_dark", [x, DECK - 1.5, s * TRUSS_Z], [x, DECK, zr], 0.4, 0.4)

# ------------------------------------------------------------------ anchor piers and approaches
for sx in (-1, 1):
    B.box("approaches", "concrete", [sx * (ANCHOR_END + 2), DECK / 2, 0], [10, DECK, 2 * (TRUSS_Z + 6)])
    L = END - ANCHOR_END
    B.box("approaches", "concrete", [sx * (ANCHOR_END + L / 2 + 3), DECK / 2, 0], [L - 6, DECK, 2 * (TRUSS_Z + 6)])
    B.box("approaches", "deck", [sx * (ANCHOR_END + L / 2), DECK + 0.25, 0], [L, 0.5, 2 * TRUSS_Z - 1.6])

if __name__ == "__main__":
    import os
    os.makedirs("/home/claude/models/out", exist_ok=True)
    sc, tris = B.export("/home/claude/models/out/howrah_bridge")
    b = sc.bounds
    print("triangles", tris, "size", np.round(b[1] - b[0], 2).tolist(), "panels", len(X) - 1)
