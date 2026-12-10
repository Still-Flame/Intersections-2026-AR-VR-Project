// Slims the downloaded Sketchfab/Poly Haven models for phones: drops unwanted parts,
// reduces triangles and shrinks textures. Writes to ./prepped/.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, weld, simplify, textureCompress, flatten, join, getBounds } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const SRC = process.env.SRC || 'downloads/'; // the original Sketchfab .glb files
const assets = [
  { out: 'ambassador', src: 'ambassador.glb', ratio: 0.1, tex: 512, error: 0.01 },
  { out: 'auto_rickshaw', src: 'autorikshaw_-_indian_tuk_tuk.glb', ratio: 0.35, error: 0.01, tex: 512, png: true, mask: true },
  { out: 'nouka_a', src: 'boat.glb', ratio: 0.25, tex: 512 },
  { out: 'nouka_b', src: 'traditional_bangladeshi_boat.glb', ratio: 0.15, tex: 256, drop: ['Object_3'] },
  { out: 'barge', src: 'river_barge_amar.glb', ratio: 0.12, tex: 256, error: 0.01, dropNormals: true },
  { out: 'traffic', src: 'bus_simulator_india_-_traffic_cars.glb', ratio: 1, tex: 512 },
];
fs.mkdirSync('prepped', { recursive: true });
for (const a of assets.filter(x => !process.argv[2] || process.argv.slice(2).includes(x.out))) {
  const doc = await io.read(SRC + a.src);
  const root = doc.getRoot();
  for (const n of root.listNodes()) if ((a.drop || []).includes(n.getName())) n.dispose();
  if (a.dropNormals) for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const n = p.getAttribute('NORMAL'); if (n) p.setAttribute('NORMAL', null); }
  if (a.mask) for (const m of root.listMaterials()) if (m.getAlphaMode() === 'BLEND') m.setAlphaMode('MASK').setAlphaCutoff(0.5);
  const steps = [prune(), dedup()];
  if (a.ratio < 1) steps.push(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: a.ratio, error: a.error || 0.004 }));
  steps.push(textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [a.tex, a.tex], quality: 80 }));
  if (a.png) steps.push(textureCompress({ encoder: sharp, targetFormat: 'png', resize: [a.tex, a.tex] }));
  steps.push(prune());
  await doc.transform(...steps);
  let tris = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? 0) / 3;
  const b = getBounds(root.listScenes()[0]);
  await io.write(`prepped/${a.out}.glb`, doc);
  console.log(a.out.padEnd(14), 'tris', tris | 0, 'size', b.max.map((v, i) => +(v - b.min[i]).toFixed(2)), 'min', b.min.map(v => +v.toFixed(2)), (fs.statSync(`prepped/${a.out}.glb`).size / 1e6).toFixed(2) + 'MB');
}
