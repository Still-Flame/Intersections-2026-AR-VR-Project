"""Low-poly tree and hedge models for the garden (vertex-coloured, real scale, base at y = 0)."""
import numpy as np, trimesh
rng = np.random.default_rng(11)
def colour(m, rgb, jitter=0.08):
    c = np.clip(np.array(rgb)[None, :] * (1 + rng.normal(0, jitter, (len(m.vertices), 1))), 0, 1)
    m.visual.vertex_colors = np.c_[(c * 255).astype(np.uint8), np.full(len(c), 255, np.uint8)]
    return m
def blob(r, centre, squash=0.85, rough=0.12):
    s = trimesh.creation.icosphere(subdivisions=1, radius=r)
    s.vertices *= 1 + rng.normal(0, rough, (len(s.vertices), 1))
    s.vertices[:, 1] *= squash
    s.apply_translation(centre)
    return s
def tree(height, crown, leaf, n_blobs, trunk_frac):
    th = height * trunk_frac
    trunk = trimesh.creation.cylinder(radius=crown * 0.045 + 0.15, height=th, sections=6)
    trunk.apply_translation([0, 0, th / 2]); trunk.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
    colour(trunk, (0.33, 0.25, 0.18), 0.05)
    parts = [trunk]
    cy = th + (height - th) * 0.5
    for i in range(n_blobs):
        a = 2 * np.pi * i / n_blobs + rng.random()
        off = crown * 0.22 if i else 0
        c = [np.cos(a) * off, cy + rng.normal(0, 0.12) * crown * 0.3, np.sin(a) * off]
        b = blob(crown * (0.5 if i == 0 else 0.36), c)
        colour(b, np.array(leaf) * (0.9 + 0.2 * rng.random()), 0.1)
        parts.append(b)
    m = trimesh.util.concatenate(parts)
    # normalise so the tree is 1 m crown diameter on the ground plane; scaled per instance later
    w = max(m.extents[0], m.extents[2]); m.apply_scale(1 / w)
    return m
# three broadleaf kinds seen in the gardens: a broad shade tree, a rounder tree, a tall narrow one
kinds = [tree(10, 10, (0.20, 0.36, 0.15), 5, 0.30),
         tree(8, 8, (0.24, 0.40, 0.17), 4, 0.25),
         tree(12, 7, (0.18, 0.32, 0.14), 4, 0.40)]
for i, k in enumerate(kinds):
    k.export(f'tree_{i}.glb'); print('tree', i, len(k.faces), 'tris, height/width', round(k.extents[1], 2))
# hedge: a clipped block, slightly rounded on top
h = trimesh.creation.box([1.35, 0.95, 1.1]); h.apply_translation([0, 0.475, 0])
top = trimesh.creation.box([1.2, 0.12, 0.95]); top.apply_translation([0, 1.0, 0])
hedge = trimesh.util.concatenate([colour(h, (0.17, 0.33, 0.13), 0.06), colour(top, (0.19, 0.36, 0.14), 0.06)])
hedge.export('hedge.glb'); print('hedge', len(hedge.faces))
