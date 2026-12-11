import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [,, inp, out, dx, dy, dz] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
const sc = doc.getRoot().listScenes()[0];
const g = doc.createNode('root').setTranslation([+dx, +dy, +dz]);
for (const n of sc.listChildren()) { sc.removeChild(n); g.addChild(n); }
sc.addChild(g);
await io.write(out, doc);
