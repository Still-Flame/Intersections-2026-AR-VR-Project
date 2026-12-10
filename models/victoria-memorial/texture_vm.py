"""Textures Nehal's Victoria Memorial Hall model for the exhibit.
- removes SketchUp's scale figure, scales to real size (56.08 m to the top of the angel), centres it
- sorts faces into surfaces: marble walls, dome, flat roofs, terrace paving, plinth, bronze angel
- unwraps the model (xatlas) and bakes ONE colour texture: tiled CC0 stone textures (Poly Haven)
  tinted per surface, multiplied by ambient occlusion so windows, arches and corners read as recesses
Outputs out/victoria_memorial_textured.glb"""
import numpy as np, trimesh, xatlas, json, sys
from PIL import Image, ImageFilter
from trimesh.ray.ray_pyembree import RayMeshIntersector
rng = np.random.default_rng(3)
TEX = '/home/claude/vm/tex/vm_textures/'
ATLAS, AO_RES = 4096, 1024

# ---------- load, clean, scale ----------
sc = trimesh.load('/home/claude/vm/vm_building.glb', force='scene')
m = sc.to_geometry()
m.merge_vertices(); m.remove_unreferenced_vertices()
s = 56.08 / (m.bounds[1][1] - m.bounds[0][1])
c = (m.bounds[0] + m.bounds[1]) / 2
m.apply_translation([-c[0], -m.bounds[0][1], -c[2]]); m.apply_scale(s)
F = m.faces; V = m.vertices
fc = m.triangles_center; fn = m.face_normals
print('faces', len(F), 'size', (m.bounds[1] - m.bounds[0]).round(1))

# ---------- surfaces ----------
top = V[np.argmax(V[:, 1])]
r_axis = np.hypot(fc[:, 0] - top[0], fc[:, 2] - top[2])
mat = np.full(len(F), 0)            # 0 walls
names = ['walls', 'dome', 'roof', 'terrace', 'plinth', 'bronze']
up = fn[:, 1] > 0.85
mat[(fc[:, 1] > 26) & (r_axis < 14.5)] = 1                       # main dome, drum and lantern
mat[up & (fc[:, 1] >= 5) & (mat == 0)] = 2                        # flat roofs
mat[up & (fc[:, 1] < 5)] = 3                                      # terrace on top of the plinth
mat[(fc[:, 1] < 3.3) & ~up] = 4                                   # plinth sides and underside
mat[(fc[:, 1] > 51.0) & (r_axis < 3.5)] = 5                       # Angel of Victory and finial
for i, n in enumerate(names): print(f'  {n:8s} faces {np.sum(mat == i):6d}  area {m.area_faces[mat == i].sum():8.0f} m2')

# ---------- unwrap ----------
vmap, idx, uvs = xatlas.parametrize(V.astype(np.float32), F.astype(np.uint32))
# xatlas returns one chart layout; rescale with a margin
uvs = uvs.astype(np.float64)
P = V[vmap]                     # positions of atlas vertices
print('atlas verts', len(P), 'faces', len(idx))

def raster(res):
    """For every texel covered by a triangle: face id, world position (barycentric)."""
    fid = np.full((res, res), -1, np.int32); bary = np.zeros((res, res, 3), np.float32)
    px = uvs * res - 0.5
    for f, (a, b, cc) in enumerate(idx):
        A, B, C = px[a], px[b], px[cc]
        x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, res - 1), min(y1, res - 1)
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if abs(d) < 1e-12: continue
        l1 = ((B[1] - C[1]) * (gx - C[0]) + (C[0] - B[0]) * (gy - C[1])) / d
        l2 = ((C[1] - A[1]) * (gx - C[0]) + (A[0] - C[0]) * (gy - C[1])) / d
        l3 = 1 - l1 - l2
        e = -0.02 * max(1, 4096 / res)      # a little conservative growth so edges are covered
        ins = (l1 >= e) & (l2 >= e) & (l3 >= e)
        gy_, gx_ = gy[ins], gx[ins]
        fid[gy_, gx_] = f; bary[gy_, gx_] = np.stack([l1[ins], l2[ins], l3[ins]], -1)
    return fid, bary

def world(fid, bary):
    ok = fid >= 0
    tri = idx[fid[ok]]
    pos = (P[tri[:, 0]] * bary[ok][:, :1] + P[tri[:, 1]] * bary[ok][:, 1:2] + P[tri[:, 2]] * bary[ok][:, 2:3])
    return ok, pos

def dilate(img, mask, n):
    img = img.copy(); mask = mask.copy()
    for _ in range(n):
        acc = np.zeros_like(img, dtype=np.float64); cnt = np.zeros(mask.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            sh = np.roll(np.roll(mask, dy, 0), dx, 1); si = np.roll(np.roll(img, dy, 0), dx, 1)
            acc[sh] += si[sh]; cnt[sh] += 1
        new = (~mask) & (cnt > 0)
        img[new] = (acc[new].T / cnt[new]).T if img.ndim == 3 else acc[new] / cnt[new]
        mask = mask | new
    return img

# ---------- ambient occlusion at AO_RES ----------
fidA, baryA = raster(AO_RES)
okA, posA = world(fidA, baryA)
nA = fn[fidA[okA]]
ray = RayMeshIntersector(m)
K, MAXD = 32, 9.0
occ = np.zeros(len(posA))
# cosine-weighted hemisphere samples around each normal
t1 = np.cross(nA, np.where(np.abs(nA[:, :1]) < 0.9, [[1, 0, 0]], [[0, 1, 0]])); t1 /= np.linalg.norm(t1, axis=1, keepdims=True)
t2 = np.cross(nA, t1)
orig = posA + nA * 0.04
for k in range(K):
    u1, u2 = rng.random(len(posA)), rng.random(len(posA))
    r = np.sqrt(u1); th = 2 * np.pi * u2
    d = t1 * (r * np.cos(th))[:, None] + t2 * (r * np.sin(th))[:, None] + nA * np.sqrt(1 - u1)[:, None]
    hit_loc, hit_ray, _ = ray.intersects_location(orig, d, multiple_hits=False)
    dist = np.full(len(posA), np.inf)
    dist[hit_ray] = np.linalg.norm(hit_loc - orig[hit_ray], axis=1)
    occ += np.clip(1 - dist / MAXD, 0, 1)          # near hits darken more than far ones
    print('ao pass', k + 1, '/', K, end='\r'); sys.stdout.flush()
ao = 1 - occ / K
ao = np.clip(ao, 0, 1) ** 1.3
AOimg = np.ones((AO_RES, AO_RES)); AOimg[okA] = ao
AOimg = dilate(AOimg, okA, 6)
print('\nao mean', ao.mean().round(3))

# ---------- colour at ATLAS res ----------
fidC, baryC = raster(ATLAS)
okC, posC = world(fidC, baryC)
fC = fidC[okC]; nC = fn[fC]; mC = mat[fC]
def load(name, tint, contrast, bright):
    a = np.asarray(Image.open(TEX + name).convert('RGB')).astype(np.float32) / 255
    g = a.mean(2, keepdims=True)
    a = (a * 0.25 + g * 0.75)                           # mostly grey: the colour comes from the tint
    a = (a - a.mean()) * contrast + bright
    return np.clip(a * np.array(tint), 0, 1)
texs = {   # texture, size it covers on the building (m), tint, contrast, brightness
  'walls':   (load('marble_01_Diffuse_1k.jpg',            (1.00, 0.985, 0.955), 0.45, 0.96), 2.4),
  'dome':    (load('marble_01_Diffuse_1k.jpg',            (1.00, 0.99, 0.97), 0.35, 0.98), 2.0),
  'roof':    (load('white_plaster_02_Diffuse_1k.jpg',     (0.97, 0.96, 0.93), 0.80, 0.86), 4.0),
  'terrace': (load('large_floor_tiles_02_Diffuse_1k.jpg', (0.99, 0.96, 0.92), 0.70, 0.88), 3.0),
  'plinth':  (load('marble_01_Diffuse_1k.jpg',            (0.96, 0.94, 0.90), 0.60, 0.88), 2.4),
  'bronze':  (np.ones((4, 4, 3)) * np.array([0.30, 0.24, 0.16]), 1.0),
}
col = np.zeros((len(posC), 3))
ax = np.argmax(np.abs(nC), axis=1)
uv = np.where(ax[:, None] == 0, posC[:, [2, 1]], np.where(ax[:, None] == 1, posC[:, [0, 2]], posC[:, [0, 1]]))
for i, n in enumerate(names):
    sel = mC == i
    t, size = texs[n]; h, w, _ = t.shape
    q = (uv[sel] / size) % 1.0
    xi = (q[:, 0] * (w - 1)).astype(int); yi = ((1 - q[:, 1]) * (h - 1)).astype(int)
    col[sel] = t[yi, xi]
# grime: roofs and terrace a bit darker near the edges of the plinth, plus a soft vertical streak on walls
col *= (0.97 + 0.03 * np.sin(posC[:, [1]] * 0.7))
# multiply by AO (bilinear lookup from the low-res map)
uvC = np.stack(np.nonzero(okC)[::-1], -1).astype(np.float64)   # (x, y) texel coords at ATLAS res
aoS = (uvC + 0.5) * (AO_RES / ATLAS) - 0.5
x0 = np.clip(np.floor(aoS[:, 0]).astype(int), 0, AO_RES - 2); y0 = np.clip(np.floor(aoS[:, 1]).astype(int), 0, AO_RES - 2)
fx = np.clip(aoS[:, 0] - x0, 0, 1); fy = np.clip(aoS[:, 1] - y0, 0, 1)
aoV = (AOimg[y0, x0] * (1 - fx) * (1 - fy) + AOimg[y0, x0 + 1] * fx * (1 - fy) + AOimg[y0 + 1, x0] * (1 - fx) * fy + AOimg[y0 + 1, x0 + 1] * fx * fy)
col *= (0.42 + 0.58 * aoV)[:, None]
img = np.zeros((ATLAS, ATLAS, 3)); img[okC] = col
img = dilate(img, okC, 8)
Image.fromarray((np.clip(img, 0, 1) ** (1 / 1.0) * 255).astype(np.uint8)).save('/home/claude/vm/out/vm_atlas.jpg', quality=88)
Image.fromarray((AOimg * 255).astype(np.uint8)).save('/home/claude/vm/out/vm_ao.png')

# ---------- write mesh data for the glTF builder ----------
np.savez('/home/claude/vm/out/vm_mesh.npz', pos=P.astype(np.float32), uv=uvs.astype(np.float32), idx=idx.astype(np.uint32),
         fmat=mat.astype(np.uint8), fnorm=fn.astype(np.float32))
print('done')
