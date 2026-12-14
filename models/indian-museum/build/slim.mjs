// Slim a GLB for phones: flatten, join meshes by material, weld, simplify, resize textures to JPEG/PNG.
// Usage: node slim.mjs in.glb out.glb ratio error maxTex
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, flatten, join, weld, simplify, textureCompress, resample, dequantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const [,, inp, out, ratio='0.2', error='0.002', maxTex='1024', flat=''] = process.argv;   // flat = 'flat': drop normals first (see below)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
const tris = () => { let t = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const i = p.getIndices(); t += (i ? i.getCount() : p.getAttribute('POSITION').getCount()) / 3; } return t | 0; };
// Models exported with one normal per face corner can't be welded, so nothing simplifies. 'flat' drops the
// normals so the vertices weld and simplify; three.js then shades those meshes flat, which suits buildings.
if (flat === 'flat') for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const n = p.getAttribute('NORMAL'); if (n) p.setAttribute('NORMAL', null); }
console.log('before', tris(), 'tris', doc.getRoot().listMeshes().length, 'meshes');
await doc.transform(dequantize(), dedup(), flatten(), join({ keepNamed: false }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: +error, lockBorder: false }),
  textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [+maxTex, +maxTex], quality: 82, pattern: /^(?!.*alpha).*/ }), prune(), dedup());
console.log('after', tris(), 'tris', doc.getRoot().listMeshes().length, 'meshes', doc.getRoot().listNodes().length, 'nodes');
await io.write(out, doc);
