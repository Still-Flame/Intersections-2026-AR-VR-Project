"""Low-poly pedestrians for the Howrah Bridge walkthrough: men in shirts and trousers, kurtas or lungis,
women in saris and salwar kameez, children, porters with loads on their heads, and people under umbrellas.
Each figure is ~1.5-1.75 m tall, faces +z, stands on y = 0, and is about 300 triangles.
All figures share one small colour-swatch texture, so the whole crowd uses one material.
Usage: python3 make_people.py people.glb   (writes people.glb with nodes person_00 ... person_NN)"""
import sys, numpy as np, trimesh
from PIL import Image
rng = np.random.default_rng(21)
SW = 16                                         # 16 x 16 swatches in a 256 px texture
pal = []
def sw(hexc):
    if hexc not in pal: pal.append(hexc)
    i = pal.index(hexc); return ((i % SW) + 0.5) / SW, 1 - ((i // SW) + 0.5) / SW
def part(mesh, colour):
    u, v = sw(colour); mesh.visual = trimesh.visual.TextureVisuals(uv=np.tile([u, v], (len(mesh.vertices), 1))); return mesh
def cyl(r0, r1, h, seg=7):
    m = trimesh.creation.cone(radius=1, height=1, sections=seg) if False else trimesh.creation.cylinder(radius=1, height=h, sections=seg)
    v = m.vertices; t = (v[:, 2] + h / 2) / h; s = r0 + (r1 - r0) * t; v[:, 0] *= s; v[:, 1] *= s
    m.vertices = v; m.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0])); m.apply_translation([0, h / 2, 0]); return m   # y from 0 to h, radius r0 at the bottom
def at(m, x, y, z, rx=0, rz=0):
    if rx: m.apply_transform(trimesh.transformations.rotation_matrix(rx, [1, 0, 0]))
    if rz: m.apply_transform(trimesh.transformations.rotation_matrix(rz, [0, 0, 1]))
    m.apply_translation([x, y, z]); return m
def leg(rtop, rbot, L, x, swing):
    m = cyl(rtop, rbot, L)                                   # 0..L, thick end at the bottom for now
    m.apply_transform(trimesh.transformations.rotation_matrix(np.pi, [1, 0, 0]))   # hangs from 0 down to -L, thick end at the top
    m.apply_transform(trimesh.transformations.rotation_matrix(swing, [1, 0, 0]))
    m.apply_translation([x, L, 0]); return m
def sphere(r, sub=1): return trimesh.creation.icosphere(subdivisions=sub, radius=r)
SKIN = ['#8d5a3b', '#a8714a', '#6e432a', '#b98260', '#7c4e33']
HAIR = ['#1b1512', '#231a14', '#3a2b20', '#8f8f8f']
def figure(kind, H, stride, cols):
    parts = []; skin = rng.choice(SKIN); hair = rng.choice(HAIR[:3] if kind != 'old' else HAIR)
    hip = H * 0.52; sh = H * 0.82; legr = H * 0.055
    a = stride                                     # leg swing in radians
    if kind in ('sari', 'lungi', 'salwar_long'):
        lower = cols['lower']
        if kind == 'sari':
            parts.append(part(at(cyl(H * 0.15, H * 0.11, hip), 0, 0, 0), lower))                          # draped skirt to the ankle
        elif kind == 'lungi':
            parts.append(part(at(cyl(H * 0.12, H * 0.11, hip * 0.62), 0, hip * 0.38, 0), lower))
            for s in (-1, 1): parts.append(part(leg(legr * 0.9, legr * 0.8, hip, s * H * 0.045, s * a * 0.4), skin))
        else:
            parts.append(part(at(cyl(H * 0.12, H * 0.13, hip * 0.5), 0, hip * 0.5, 0), cols['upper']))     # kameez hem
            for s in (-1, 1): parts.append(part(leg(legr, legr * 0.85, hip, s * H * 0.05, s * a), lower))
    else:
        for s in (-1, 1):
            parts.append(part(leg(legr, legr * 0.8, hip, s * H * 0.055, s * a), cols['lower']))
    for s in (-1, 1): parts.append(part(at(trimesh.creation.box([H * 0.06, H * 0.035, H * 0.13]), s * H * 0.055, H * 0.017 + hip * (1 - np.cos(s * a)) * 0, H * 0.03 - hip * np.sin(s * a)), '#2a211b'))   # feet
    torso_top = sh; torso = cyl(H * 0.115, H * 0.135, torso_top - hip)
    parts.append(part(at(torso, 0, hip, 0), cols['upper']))
    if kind == 'kurta': parts.append(part(at(cyl(H * 0.13, H * 0.12, H * 0.16), 0, hip - H * 0.14, 0), cols['upper']))
    if kind == 'sari': parts.append(part(at(trimesh.creation.box([H * 0.05, (torso_top - hip) * 1.05, H * 0.2]), -H * 0.09, (hip + torso_top) / 2, 0, rz=0.35), cols['lower']))  # pallu over the shoulder
    arm_l = H * 0.34
    for s in (-1, 1):
        sw_ = -s * a * 0.9
        up = (kind == 'porter') or (kind == 'umbrella' and s == 1)
        arm = cyl(H * 0.032, H * 0.04, arm_l)
        if up:
            arm.apply_transform(trimesh.transformations.rotation_matrix(-s * np.pi * (0.1 if kind == 'porter' else 0.05), [0, 0, 1]))
            if kind == 'umbrella': arm.apply_transform(trimesh.transformations.rotation_matrix(0.5, [1, 0, 0]))
            arm.apply_translation([s * H * 0.15, torso_top - H * 0.02, 0])
        else:
            arm.apply_transform(trimesh.transformations.rotation_matrix(np.pi, [1, 0, 0]))   # hang down
            arm.apply_transform(trimesh.transformations.rotation_matrix(sw_, [1, 0, 0]))
            arm.apply_translation([s * H * 0.15, torso_top - H * 0.02, 0])
        parts.append(part(arm, skin if kind in ('lungi', 'porter') or rng.random() < 0.5 else cols['upper']))
    parts.append(part(at(cyl(H * 0.03, H * 0.03, H * 0.04), 0, torso_top, 0), skin))
    head = sphere(H * 0.068); head.vertices[:, 1] *= 1.15
    parts.append(part(at(head, 0, torso_top + H * 0.1, 0), skin))
    hr = sphere(H * 0.071); hr.vertices[:, 1] *= 0.8; parts.append(part(at(hr, 0, torso_top + H * 0.125, -H * 0.012), hair))
    if kind == 'sari' and rng.random() < 0.5:     # bun
        parts.append(part(at(sphere(H * 0.035, 0), 0, torso_top + H * 0.1, -H * 0.07), hair))
    if kind == 'porter':                          # a basket or bundle carried on the head
        load = trimesh.creation.box([H * 0.36, H * 0.16, H * 0.3]) if rng.random() < 0.5 else cyl(H * 0.2, H * 0.22, H * 0.14, seg=8)
        parts.append(part(at(load, 0, torso_top + H * 0.2, 0), cols['load']))
    if kind == 'umbrella':
        can = trimesh.creation.cone(radius=H * 0.48, height=H * 0.16, sections=8); can.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
        parts.append(part(at(can, H * 0.17, H * 1.22, H * 0.1), cols['umbrella']))
        parts.append(part(at(cyl(H * 0.008, H * 0.008, H * 0.3, 4), H * 0.17, H * 0.95, H * 0.1), '#222222'))
    if kind == 'bag' or rng.random() < 0.25:       # shoulder bag
        parts.append(part(at(trimesh.creation.box([H * 0.05, H * 0.14, H * 0.12]), H * 0.15, hip + H * 0.03, 0), rng.choice(['#3b2a1f', '#6b4a2b', '#1f2f4a'])))
    return trimesh.util.concatenate(parts)
SHIRTS = ['#e8e4da', '#f2efe6', '#7fa3c8', '#3f5f8a', '#c7b08a', '#9a3b2f', '#4b6b3a', '#d6c35a', '#ffffff', '#5a5a5a']
TROUS = ['#2c2c30', '#3b3f4a', '#5b4a3a', '#1f2a3a', '#7a6a55', '#d9d2c2']
SARI = ['#c2185b', '#e65100', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#d84315', '#00838f', '#ad1457', '#f5f0e6']
LUNGI = ['#2f6f4f', '#3a4f8a', '#8a3a3a', '#5a4a8a', '#c9b37a']
kinds = (['shirt'] * 7 + ['kurta'] * 3 + ['lungi'] * 3 + ['sari'] * 6 + ['salwar_long'] * 3 + ['porter'] * 3 + ['umbrella'] * 3 + ['child'] * 2 + ['old'] * 2)
scene = trimesh.Scene(); n = 0
for k in kinds:
    H = {'child': rng.uniform(1.15, 1.3)}.get(k, rng.uniform(1.52, 1.78) if k not in ('sari', 'salwar_long') else rng.uniform(1.48, 1.62))
    stride = rng.choice([0.0, 0.25, 0.4])
    cols = {'upper': rng.choice(SHIRTS), 'lower': rng.choice(TROUS), 'load': rng.choice(['#b08a4a', '#8a6a3a', '#d9cfb8', '#5a7a3a']), 'umbrella': rng.choice(['#111111', '#1a1a2a', '#6a1b2a', '#1f3a5a'])}
    kind = k
    if k == 'sari': cols['lower'] = rng.choice(SARI); cols['upper'] = rng.choice(SARI)
    if k == 'salwar_long': cols['upper'] = rng.choice(SARI); cols['lower'] = rng.choice(['#f5f0e6', '#2c2c30', cols['upper']])
    if k == 'lungi': cols['lower'] = rng.choice(LUNGI)
    if k == 'kurta': cols['upper'] = rng.choice(['#f2efe6', '#e8e0c8', '#cfd8dc', '#f5f5f5']); cols['lower'] = rng.choice(['#f2efe6', '#e8e0c8', '#2c2c30'])
    if k in ('child', 'old'): kind = 'shirt'
    if k == 'umbrella': kind = 'umbrella'
    m = figure(kind, H, stride, cols)
    scene.add_geometry(m, node_name=f'person_{n:02d}', geom_name=f'person_{n:02d}'); n += 1
# palette texture
img = Image.new('RGB', (SW * 16, SW * 16))
for i, h in enumerate(pal):
    c = tuple(int(h.lstrip('#')[j:j + 2], 16) for j in (0, 2, 4)); x, y = (i % SW) * 16, (i // SW) * 16
    img.paste(c, (x, y, x + 16, y + 16))
mat = trimesh.visual.material.PBRMaterial(name='crowd', baseColorTexture=img, roughnessFactor=0.9, metallicFactor=0)
for g in scene.geometry.values(): g.visual.material = mat
scene.export(sys.argv[1])
print(n, 'figures,', len(pal), 'colours, triangles each ~', int(np.mean([len(g.faces) for g in scene.geometry.values()])))
