// Indian Museum exterior for AR: drops SketchUp's stand-in figure (Colin) and zero-size leftovers,
// merges duplicate materials and textures, welds vertices and compresses the vertex data.
// The building, grounds, trees and streets are otherwise untouched.
// Usage: node ext_slim.mjs INDIAN_MUSEUM_OBJ.glb indian_museum_exterior.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, weld, quantize, getBounds, flatten, join } from '@gltf-transform/functions';
const [,, inp, out] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
let dropped = 0, droppedTris = 0;
for (const n of doc.getRoot().listNodes()) {
  const m = n.getMesh(); if (!m) continue;
  const names = m.listPrimitives().map(p => (p.getMaterial() && p.getMaterial().getName()) || '');
  const b = getBounds(n); const size = Math.max(...b.max.map((v, i) => v - b.min[i]));
  if (names.some(x => x.startsWith('Colin_')) || size < 0.05) {
    for (const p of m.listPrimitives()) droppedTris += (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3;
    n.dispose(); dropped++;
  }
}
console.log('dropped', dropped, 'nodes,', droppedTris, 'triangles (Colin and zero-size leftovers)');
await doc.transform(dedup(), weld(), flatten(), join({ keepNamed: false }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }), prune(), dedup());
let t = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3;
console.log('triangles', t, 'meshes', doc.getRoot().listMeshes().length, 'materials', doc.getRoot().listMaterials().length);
await io.write(out, doc);
