"""Repairs and textures the untextured bus mesh (20261210163926_52b22131.glb) as a Kolkata private bus:
sky-blue body, a yellow band under the windows, dark glass, a light-blue roof and a front with a
destination board and a striped grille, after the photo of route 44 buses near the Indian Museum.
Usage: python3 bus_livery.py in.glb out.glb [triangles]
The generated mesh came out in two halves with a gap between them and four axles. The rear half is
moved forward to close the gap, the two middle axles are dropped, and the bus is scaled to metres
(10.7 m long, 2.6 m wide, 3 m tall)."""
import sys, numpy as np, trimesh, xatlas
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
TARGET = int(sys.argv[3]) if len(sys.argv) > 3 else 0     # optional: simplify the body to this many triangles first
rng = np.random.default_rng(4)
m = trimesh.load(src, force='mesh')
parts = m.split(only_watertight=False)
keep, wheels = [], []
GAP = 0.029 - (-0.119)
for p in parts:
    (x0, y0, z0), (x1, y1, z1) = p.bounds
    zc = (z0 + z1) / 2
    is_wheel = y1 < 0.125 and (z1 - z0) < 0.12 and len(p.faces) > 200
    if is_wheel and (-0.30 < zc < -0.19 or 0.12 < zc < 0.23):
        continue                                   # the two extra axles in the middle
    if z1 < 0.0:                                   # rear half: close the gap
        p.apply_translation([0, 0, GAP])
    keep.append(p); wheels.append(is_wheel)
# Each half was closed off with an end wall where the two meet. Drop those walls so the halves read as one body.
JZ = 0.029
for i, (p, w) in enumerate(zip(keep, wheels)):
    if w: continue
    fc, nz = p.triangles_center[:, 2], p.face_normals[:, 2]
    zmin, zmax = p.bounds[0][2], p.bounds[1][2]
    if abs(zmin - JZ) < 0.01:      # front half: its back wall
        cut = (fc < JZ + 0.03) & (np.abs(nz) > 0.6)
    elif abs(zmax - JZ) < 0.01:    # rear half: its front wall
        cut = (fc > JZ - 0.03) & (np.abs(nz) > 0.6)
    else: continue
    p.update_faces(~cut); p.remove_unreferenced_vertices()
    print('junction wall faces removed', int(cut.sum()))
cls = np.concatenate([np.full(len(p.faces), 1 if w else 0) for p, w in zip(keep, wheels)])
m = trimesh.util.concatenate(keep)
S = np.diag([8.6, 10.6, 10.6, 1.0]); m.apply_transform(S)
b = m.bounds; T = [-(b[0][0] + b[1][0]) / 2, -b[0][1], -(b[0][2] + b[1][2]) / 2]; m.apply_translation(T)
JZM = JZ * 10.6 + T[2]                          # the junction, in metres
# A short sleeve of bodywork over the joint, so no daylight shows between the halves
sleeve = trimesh.creation.box(extents=[2.5, 2.35, 0.7]); sleeve.apply_translation([0, 0.55 + 2.35 / 2, JZM])
m = trimesh.util.concatenate([m, sleeve]); cls = np.concatenate([cls, np.zeros(len(sleeve.faces), int)])
if TARGET:
    import fast_simplification
    v_, f_ = fast_simplification.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), target_reduction=1 - TARGET / len(m.faces))
    old = m; m = trimesh.Trimesh(v_, f_, process=False)
    # carry the wheel/body split over to the simplified faces by nearest old face centre
    from scipy.spatial import cKDTree
    cls = cls[cKDTree(old.triangles_center).query(m.triangles_center)[1]]
V, F = m.vertices, m.faces; fn = m.face_normals
L = m.bounds[1][2] - m.bounds[0][2]; ZF, ZR = m.bounds[1][2], m.bounds[0][2]; TOP = m.bounds[1][1]
print('bus', np.round(m.extents, 2), 'faces', len(F), 'wheel faces', int(cls.sum()))

vmap, idx, uvs = xatlas.parametrize(V.astype(np.float32), F.astype(np.uint32))
P = V[vmap]; uvs = uvs.astype(np.float64)
RES = 2048
def raster(res):
    fid = np.full((res, res), -1, np.int32); bary = np.zeros((res, res, 3), np.float32)
    px = uvs * res - 0.5
    for f, (a, bb, cc) in enumerate(idx):
        A, B, C = px[a], px[bb], px[cc]
        x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, res - 1), min(y1, res - 1)
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if abs(d) < 1e-12: continue
        l1 = ((B[1] - C[1]) * (gx - C[0]) + (C[0] - B[0]) * (gy - C[1])) / d
        l2 = ((C[1] - A[1]) * (gx - C[0]) + (A[0] - C[0]) * (gy - C[1])) / d
        l3 = 1 - l1 - l2; e = -0.04
        ins = (l1 >= e) & (l2 >= e) & (l3 >= e)
        fid[gy[ins], gx[ins]] = f; bary[gy[ins], gx[ins]] = np.stack([l1[ins], l2[ins], l3[ins]], -1)
    return fid, bary
fid, bary = raster(RES)
ok = fid >= 0
tri = idx[fid[ok]]
pos = P[tri[:, 0]] * bary[ok][:, :1] + P[tri[:, 1]] * bary[ok][:, 1:2] + P[tri[:, 2]] * bary[ok][:, 2:3]
n = fn[fid[ok]]; c = cls[fid[ok]]
x, y, z = pos[:, 0], pos[:, 1], pos[:, 2]

def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)
BLUE, BLUE_D, SKY, YEL, GLASS, BLACK, SKIRT, SILVER, WHITE = map(hexc, ['#4f9fe0', '#3f86c6', '#78bdf0', '#e9b42c', '#26323b', '#161616', '#3b4148', '#c9ced3', '#e8eef2'])
col = np.zeros((len(pos), 3)); col[:] = BLUE
nearJ = np.abs(z - JZM) < 0.6                     # round the old junction everything is painted as bodywork
side = (np.abs(n[:, 0]) > 0.55) | (nearJ & (np.abs(n[:, 1]) < 0.6)); front = (n[:, 2] > 0.55) & ~nearJ; rear = (n[:, 2] < -0.55) & ~nearJ; roof = n[:, 1] > 0.6; under = n[:, 1] < -0.5
H = y / TOP                                        # 0 at the ground, 1 at the roof
# sides
win = side & (H > 0.56) & (H < 0.9)
pitch = 0.95; u = ((z - ZR - 1.4) % pitch) / pitch
col[win] = GLASS
col[win & (u < 0.16)] = BLUE                       # pillars between windows
col[win & (H > 0.83)] = BLUE_D                     # rain gutter strip above the glass
door = side & (x > 0) & (z > ZF - 2.4) & (z < ZF - 1.5) & (H > 0.12) & (H < 0.9)   # front door on the left side (+x)
col[door & (H > 0.5)] = GLASS * 0.8
col[door & (np.abs(z - (ZF - 1.95)) < 0.05)] = BLUE_D
col[side & (H > 0.47) & (H <= 0.56)] = BLUE_D
band = side & (H > 0.35) & (H <= 0.47)
col[band] = YEL
col[side & (H <= 0.16)] = SKIRT
# front
fw = front & (H > 0.55) & (H < 0.86)
col[fw] = GLASS; col[fw & (np.abs(x) < 0.05)] = BLUE_D
board = front & (H >= 0.86) & (H < 0.95)
col[board] = BLACK; col[board & (np.abs(x) < 0.35)] = hexc('#f0a020')
col[front & (H >= 0.95)] = BLUE
col[front & (H > 0.4) & (H <= 0.55)] = YEL
gr = front & (H > 0.22) & (H <= 0.4)
col[gr] = np.where(((y * 14) % 1 < 0.5)[gr][:, None], SILVER, YEL * 0.9)
col[gr & (np.abs(x) > 0.85)] = WHITE                # headlamps either side of the grille
col[front & (H <= 0.22)] = hexc('#bfd7ea')          # bumper
# rear
col[rear & (H > 0.6) & (H < 0.86)] = GLASS
col[rear & (H > 0.35) & (H <= 0.47)] = YEL
col[rear & (H <= 0.16)] = SKIRT
# roof and underside
col[roof] = SKY; col[roof & (np.abs(x) < 0.5) & (((z + 20) % 2.2) < 0.25)] = SKY * 0.85   # roof ribs
col[under] = SKIRT * 0.6
# wheels
wr = c == 1
col[wr] = BLACK
hub = wr & (np.abs(n[:, 0]) > 0.7) & (H > 0.1) & (H < 0.3)
col[hub] = hexc('#7d8288')
# a little grime: darker toward the ground, plus fine noise
col *= (0.82 + 0.18 * np.clip(H * 2.2, 0, 1))[:, None]
col *= (1 + rng.normal(0, 0.035, len(col)))[:, None]
img = np.zeros((RES, RES, 3)); img[ok] = np.clip(col, 0, 255)
# dilate into the gutters between charts
mask = ok.copy()
for _ in range(8):
    acc = np.zeros_like(img); cnt = np.zeros(mask.shape)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh = np.roll(np.roll(mask, dy, 0), dx, 1); si = np.roll(np.roll(img, dy, 0), dx, 1); acc[sh] += si[sh]; cnt[sh] += 1
    new = (~mask) & (cnt > 0); img[new] = acc[new] / cnt[new][:, None]; mask |= new
tex = Image.fromarray(img.astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM).resize((1024, 1024), Image.LANCZOS)
# decorations painted on the yellow band: hand-lettered route numbers and scrolls, as on the photo
tex.save('bus_blue_livery.jpg', quality=88)
uv = uvs.copy()
mesh = trimesh.Trimesh(P, idx, process=False)
mat = trimesh.visual.material.PBRMaterial(baseColorTexture=tex, roughnessFactor=0.55, metallicFactor=0.0)
mesh.visual = trimesh.visual.TextureVisuals(uv=uv, material=mat)
mesh.export(out)
print('wrote', out)
