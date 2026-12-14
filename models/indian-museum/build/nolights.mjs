// Remove KHR_lights_punctual lights: the walkthrough lights scenes itself, and many point lights are slow on phones.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [,, inp, out] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
let n = 0;
for (const node of doc.getRoot().listNodes()) { const l = node.getExtension('KHR_lights_punctual'); if (l) { console.log(l.getType(), l.getIntensity(), l.getRange()); node.setExtension('KHR_lights_punctual', null); n++; } }
for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === 'KHR_lights_punctual') e.dispose();
console.log('lights removed', n);
await io.write(out, doc);
