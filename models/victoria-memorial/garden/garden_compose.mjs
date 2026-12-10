// Victoria Memorial exterior + garden: aerial-photo garden plane, trees and hedges (instanced).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, instance, mergeDocuments, quantize, unpartition } from '@gltf-transform/functions';
import fs from 'fs';
const G = process.env.GDIR || '/home/claude/garden/';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [,, buildingPath, outPath] = process.argv;
const doc = await io.read(buildingPath);
const root = doc.getRoot(), scene = root.listScenes()[0], buffer = root.listBuffers()[0];
const plan = JSON.parse(fs.readFileSync(G + 'planting.json', 'utf8'));
const H = plan.half, Y = 0.02;
const acc = (a, t) => doc.createAccessor().setArray(a).setType(t).setBuffer(buffer);
const tex = doc.createTexture('garden_aerial').setImage(fs.readFileSync(G + 'garden_plane.jpg')).setMimeType('image/jpeg');
const mat = doc.createMaterial('garden').setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(1);
const prim = doc.createPrimitive()
  .setAttribute('POSITION', acc(new Float32Array([-H,Y,-H, H,Y,-H, H,Y,H, -H,Y,H]), 'VEC3'))
  .setAttribute('NORMAL', acc(new Float32Array([0,1,0, 0,1,0, 0,1,0, 0,1,0]), 'VEC3'))
  .setAttribute('TEXCOORD_0', acc(new Float32Array([0,0, 1,0, 1,1, 0,1]), 'VEC2'))
  .setIndices(acc(new Uint16Array([0,2,1, 0,3,2]), 'SCALAR')).setMaterial(mat);
scene.addChild(doc.createNode('garden_plane').setMesh(doc.createMesh('garden_plane').addPrimitive(prim)));
// templates
const tmpl = {};
for (const name of ['tree_0', 'tree_1', 'tree_2', 'hedge']) {
  const src = await io.read(G + name + '.glb');
  const map = mergeDocuments(doc, src);
  const s = map.get(src.getRoot().listScenes()[0]);
  let mesh = null; s.traverse(n => { if (!mesh && n.getMesh()) mesh = n.getMesh(); });
  tmpl[name] = mesh; s.dispose();
}
const q = (deg) => { const a = deg * Math.PI / 360; return [0, Math.sin(a), 0, Math.cos(a)]; };
const trees = doc.createNode('trees'), hedges = doc.createNode('hedges');
scene.addChild(trees); scene.addChild(hedges);
for (const [x, z, size, kind, rot] of plan.trees)
  trees.addChild(doc.createNode('tree').setMesh(tmpl['tree_' + kind]).setTranslation([x, Y, z]).setRotation(q(rot)).setScale([size, size, size]));
let i = 0;
for (const [x, z] of plan.hedges) {
  const s = 0.9 + ((i * 7919) % 100) / 500;        // small size variation, repeatable
  hedges.addChild(doc.createNode('hedge').setMesh(tmpl.hedge).setTranslation([x, Y, z]).setRotation(q((i * 37) % 360)).setScale([s, s, s]));
  i++;
}
await doc.transform(dedup(), instance({ min: 2 }), prune(), quantize({ quantizePosition: 16, quantizeTexcoord: 14, quantizeNormal: 10 }), unpartition());
await io.write(outPath, doc);
console.log('trees', plan.trees.length, 'hedges', plan.hedges.length, (fs.statSync(outPath).size / 1e6).toFixed(2), 'MB');
