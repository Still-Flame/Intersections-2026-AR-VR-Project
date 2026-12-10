import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, weld, simplify, textureCompress, getBounds } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function prep(src, out, dropNames, ratio, texSize) {
  const doc = await io.read(src);
  const root = doc.getRoot();
  for (const n of root.listNodes()) if (dropNames.some(d => n.getName().includes(d))) n.dispose();
  await doc.transform(prune(), dedup(), weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.002 }),
    textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [texSize, texSize], quality: 80 }), prune());
  let tris = 0;
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() || 0) / 3;
  const b = getBounds(root.listScenes()[0]);
  console.log(out, 'tris', tris, 'bounds', b.min.map(v=>+v.toFixed(2)), b.max.map(v=>+v.toFixed(2)));
  await io.write(out, doc);
}
await prep('/home/claude/boats_dl/polyhaven/ship_pinnace/ship_pinnace_1k.gltf', 'pinnace_hull.glb', ['rigging', 'sails'], 0.12, 512);
await prep('/home/claude/boats_dl/polyhaven/ocean_buoy/ocean_buoy_1k.gltf', 'buoy.glb', [], 0.3, 256);
