"""Slims the textured red bus (20261210165503_ab49392c.glb, 79 MB, 2 million triangles) for phones:
the shape is simplified to about 24k triangles, unwrapped again, and its colour is baked from the
original's photo texture by casting a short ray from each texel onto the full-detail surface.
Then it is scaled to 11 m x 2.6 m x 3.2 m. Usage: python3 bus_red_bake.py in.glb out.glb"""
import sys, numpy as np, trimesh, xatlas, fast_simplification
from PIL import Image
from trimesh.ray.ray_pyembree import RayMeshIntersector
src, out = sys.argv[1], sys.argv[2]
TARGET = int(sys.argv[3]) if len(sys.argv) > 3 else 24000      # triangles to keep
KEEP_SIZE = len(sys.argv) > 4 and sys.argv[4] == 'keep'          # 'keep': leave size and position alone (used for the auto rickshaw)
hi = trimesh.load(src, force='mesh', process=False)
if hasattr(hi.visual, 'material') and not hasattr(hi.visual.material, 'baseColorTexture'): hi.visual.material = hi.visual.material.to_pbr()
img = hi.visual.material.baseColorTexture.convert('RGB'); TW, TH = img.size; tex = np.asarray(img)
huv = hi.visual.uv
print('hi', len(hi.faces), 'tex', img.size)
pos = trimesh.Trimesh(hi.vertices.copy(), hi.faces.copy(), process=True)      # weld by position only
pos.merge_vertices(); print('welded verts', len(pos.vertices))
v, f = fast_simplification.simplify(pos.vertices.astype(np.float32), pos.faces.astype(np.int32), target_reduction=1 - TARGET / len(pos.faces))
lo = trimesh.Trimesh(v, f, process=True); print('lo', len(lo.faces))
vmap, idx, uvs = xatlas.parametrize(lo.vertices.astype(np.float32), lo.faces.astype(np.uint32))
P = lo.vertices[vmap]; RES = 1024
fid = np.full((RES, RES), -1, np.int32); bary = np.zeros((RES, RES, 3), np.float32)
px = uvs * RES - 0.5
for fi, (a, b, c) in enumerate(idx):
    A, B, C = px[a], px[b], px[c]
    x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int)
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, RES - 1), min(y1, RES - 1)
    if x1 < x0 or y1 < y0: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
    d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
    if abs(d) < 1e-12: continue
    l1 = ((B[1] - C[1]) * (gx - C[0]) + (C[0] - B[0]) * (gy - C[1])) / d
    l2 = ((C[1] - A[1]) * (gx - C[0]) + (A[0] - C[0]) * (gy - C[1])) / d
    l3 = 1 - l1 - l2; ins = (l1 >= -0.08) & (l2 >= -0.08) & (l3 >= -0.08)
    fid[gy[ins], gx[ins]] = fi; bary[gy[ins], gx[ins]] = np.stack([l1[ins], l2[ins], l3[ins]], -1)
ok = fid >= 0; t = idx[fid[ok]]
p = P[t[:, 0]] * bary[ok][:, :1] + P[t[:, 1]] * bary[ok][:, 1:2] + P[t[:, 2]] * bary[ok][:, 2:3]
fnl = trimesh.Trimesh(P, idx, process=False).face_normals[fid[ok]]
ray = RayMeshIntersector(hi)
D = 0.01 * hi.scale
col = np.zeros((len(p), 3)); got = np.zeros(len(p), bool)
for sgn in (1, -1):   # from just outside, looking inward; then from inside, looking outward
    todo = np.where(~got)[0]
    o = p[todo] + fnl[todo] * D * sgn; dvec = -fnl[todo] * sgn
    tri_i, ray_i, loc = ray.intersects_id(o, dvec, multiple_hits=False, return_locations=True)
    near = np.linalg.norm(loc - o[ray_i], axis=1) < 3 * D
    tri_i, ray_i, loc = tri_i[near], ray_i[near], loc[near]
    bc = trimesh.triangles.points_to_barycentric(hi.triangles[tri_i], loc)
    uv = (huv[hi.faces[tri_i]] * bc[:, :, None]).sum(1)
    xs = np.clip((uv[:, 0] % 1) * (TW - 1), 0, TW - 1).astype(int); ys = np.clip((1 - uv[:, 1] % 1) * (TH - 1), 0, TH - 1).astype(int)
    col[todo[ray_i]] = tex[ys, xs]; got[todo[ray_i]] = True
    print('hit', got.mean().round(3))
# texels no ray found: nearest surface point
miss = np.where(~got)[0]
if len(miss):
    cp, _, tri_i = trimesh.proximity.closest_point(hi, p[miss])
    bc = trimesh.triangles.points_to_barycentric(hi.triangles[tri_i], cp)
    uv = (huv[hi.faces[tri_i]] * bc[:, :, None]).sum(1)
    xs = np.clip((uv[:, 0] % 1) * (TW - 1), 0, TW - 1).astype(int); ys = np.clip((1 - uv[:, 1] % 1) * (TH - 1), 0, TH - 1).astype(int)
    col[miss] = tex[ys, xs]
im = np.zeros((RES, RES, 3)); im[ok] = col; mask = ok.copy()
for _ in range(8):
    acc = np.zeros_like(im); cnt = np.zeros(mask.shape)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh = np.roll(np.roll(mask, dy, 0), dx, 1); si = np.roll(np.roll(im, dy, 0), dx, 1); acc[sh] += si[sh]; cnt[sh] += 1
    new = (~mask) & (cnt > 0); im[new] = acc[new] / cnt[new][:, None]; mask |= new
texo = Image.fromarray(im.astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM)
mesh = trimesh.Trimesh(P, idx, process=False)
if not KEEP_SIZE:
  b = mesh.bounds; ext = b[1] - b[0]
  mesh.apply_translation([-(b[0][0] + b[1][0]) / 2, -b[0][1], -(b[0][2] + b[1][2]) / 2])
  mesh.apply_transform(np.diag([2.6 / ext[0], 3.2 / ext[1], 11 / ext[2], 1]))
mesh.visual = trimesh.visual.TextureVisuals(uv=uvs, material=trimesh.visual.material.PBRMaterial(baseColorTexture=texo, roughnessFactor=0.6, metallicFactor=0.05))
mesh.export(out); print('wrote', out, len(mesh.faces), 'faces')
