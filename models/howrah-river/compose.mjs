// Builds the exhibit's Howrah Bridge GLBs: the textured bridge + a river plane + boats + traffic,
// and, when the scene file has a "crowd" section, pedestrians on the footpaths (used for the walkthrough).
// Usage: node compose.mjs <bridge.glb> <out.glb> <scene.json>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureTransform } from '@gltf-transform/extensions';
import { prune, dedup, textureCompress, mergeDocuments, unpartition, instance, quantize, getBounds } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [,, bridgePath, outPath, sceneJson] = process.argv;
const cfg = JSON.parse(fs.readFileSync(sceneJson, 'utf8'));
const doc = await io.read(bridgePath);
const root = doc.getRoot();
const scene = root.listScenes()[0];
const buffer = root.listBuffers()[0];
// The bridge file has a stray 0.6 m object (14k triangles) at its origin that nothing needs: drop it.
for (const n of scene.listChildren()) { const b = getBounds(n); const size = b.max.map((v, i) => v - b.min[i]); if (n.getMesh() && Math.max(...size) < 1) { console.log('dropping stray', n.getName(), size.map(v => v.toFixed(2))); n.dispose(); } }

// ---------- river plane ----------
const R = cfg.river;
const [X0, X1, Z0, Z1, Y, TILE] = [R.x[0], R.x[1], R.z[0], R.z[1], R.y, R.colorTileMeters];
const pos = new Float32Array([X0,Y,Z0, X1,Y,Z0, X1,Y,Z1, X0,Y,Z1]);
const nor = new Float32Array([0,1,0, 0,1,0, 0,1,0, 0,1,0]);
const uv = new Float32Array([X0/TILE,Z0/TILE, X1/TILE,Z0/TILE, X1/TILE,Z1/TILE, X0/TILE,Z1/TILE]);
const idx = new Uint16Array([0,2,1, 0,3,2]);
const acc = (a, type) => doc.createAccessor().setArray(a).setType(type).setBuffer(buffer);
const tex = (name, file) => doc.createTexture(name).setImage(fs.readFileSync(file)).setMimeType('image/jpeg');
const tt = doc.createExtension(KHRTextureTransform);
const water = doc.createMaterial('river_water')
  .setBaseColorTexture(tex('river_color', R.colorTexture)).setNormalTexture(tex('river_normal', R.normalTexture))
  .setNormalScale(R.normalStrength).setMetallicFactor(0).setRoughnessFactor(R.roughness);
water.getNormalTextureInfo().setExtension('KHR_texture_transform', tt.createTransform().setScale([TILE / R.rippleTileMeters, TILE / R.rippleTileMeters]));
const prim = doc.createPrimitive().setAttribute('POSITION', acc(pos,'VEC3')).setAttribute('NORMAL', acc(nor,'VEC3'))
  .setAttribute('TEXCOORD_0', acc(uv,'VEC2')).setIndices(acc(idx,'SCALAR')).setMaterial(water);
scene.addChild(doc.createNode('river').setMesh(doc.createMesh('river').addPrimitive(prim)));

// ---------- templates: each model (or one named part of a pack), centred, sitting on y = 0 ----------
const loaded = new Map();
async function sourceRoots(file) {
  if (!loaded.has(file)) {
    const src = await io.read(file);
    const map = mergeDocuments(doc, src);
    loaded.set(file, map.get(src.getRoot().listScenes()[0]));
  }
  return loaded.get(file);
}
function findNode(sceneLike, name) {
  let hit = null;
  sceneLike.traverse(n => { if (!hit && n.getName() === name) hit = n; });
  return hit;
}
function cloneTree(n) {
  const c = doc.createNode(n.getName()).setMatrix(n.getMatrix());
  if (n.getMesh()) c.setMesh(n.getMesh());
  for (const ch of n.listChildren()) c.addChild(cloneTree(ch));
  return c;
}
// "people": { "file": ..., "count": N } expands to one template per figure, person_00 ... person_NN
for (const [key, t] of Object.entries({ ...cfg.templates })) if (t.count) {
  delete cfg.templates[key];
  for (let i = 0; i < t.count; i++) cfg.templates['person_' + String(i).padStart(2, '0')] = { file: t.file, node: 'person_' + String(i).padStart(2, '0') };
}
const templates = {};
for (const [key, t] of Object.entries(cfg.templates)) {
  const srcScene = await sourceRoots(t.file);
  const parts = t.node ? [findNode(srcScene, t.node)] : srcScene.listChildren();
  if (parts.some(p => !p)) throw new Error('missing node ' + t.node);
  // bounds in the source's world space
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) { const b = getBounds(p); for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], b.min[i]); max[i] = Math.max(max[i], b.max[i]); } }
  const base = t.waterline !== undefined ? t.waterline : min[1];
  templates[key] = { parts, centre: [(min[0] + max[0]) / 2, base, (min[2] + max[2]) / 2], scale: t.scale || 1, yawOffset: t.front === '-z' ? 180 : 0,
                     length: (max[2] - min[2]) * (t.scale || 1) };
}
function place(key, x, y, z, yawDeg, group) {
  const t = templates[key];
  const s = t.scale, c = t.centre;
  const yaw = (yawDeg + t.yawOffset) * Math.PI / 180;
  const holder = doc.createNode(key).setTranslation([x, y, z]).setRotation([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]);
  const offset = doc.createNode(key + '_fit').setScale([s, s, s]).setTranslation([-c[0] * s, -c[1] * s, -c[2] * s]);
  for (const p of t.parts) { const cl = cloneTree(p); cl.setMatrix(p.getWorldMatrix()); offset.addChild(cl); }
  holder.addChild(offset); group.addChild(holder);
}

// ---------- boats and buoys on the river ----------
const river = doc.createNode('boats'); scene.addChild(river);
for (const b of cfg.boats) place(b.template, b.position[0], R.y, b.position[1], b.yawDeg, river);

// ---------- traffic on the road deck (seeded, so the layout is the same every build) ----------
let seed = cfg.traffic.seed;
const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (weights) => { const tot = Object.values(weights).reduce((a, b) => a + b, 0); let r = rand() * tot; for (const [k, w] of Object.entries(weights)) { r -= w; if (r <= 0) return k; } return Object.keys(weights)[0]; };
const traffic = doc.createNode('traffic'); scene.addChild(traffic);
let count = 0;
for (const lane of cfg.traffic.lanes) {
  let x = cfg.traffic.x[0] + rand() * 20;
  while (x < cfg.traffic.x[1]) {
    const key = pick(lane.mix);
    const len = templates[key].length;
    const cx = x + len / 2;
    const blocked = (cfg.traffic.keepClear || []).some(k => cx > k.x[0] && cx < k.x[1] && Math.abs(lane.z) <= k.maxAbsZ);
    if (!blocked && cx + len / 2 < cfg.traffic.x[1]) {
      const wobble = (rand() - 0.5) * 0.5;               // vehicles are never perfectly centred in a lane
      const yaw = (lane.dir > 0 ? 90 : -90) + (rand() - 0.5) * 3;
      place(key, cx, cfg.traffic.roadY, lane.z + wobble, yaw, traffic); count++;
    }
    x += len + cfg.traffic.gap[0] + rand() * (cfg.traffic.gap[1] - cfg.traffic.gap[0]);
  }
}
console.log('vehicles placed', count);

// ---------- pedestrians on the footpaths (scene_walk.json only) ----------
if (cfg.crowd) {
  const C = cfg.crowd; seed = C.seed;
  const people = Object.keys(templates).filter(k => k.startsWith('person_'));
  const crowd = doc.createNode('crowd'); scene.addChild(crowd);
  let n = 0;
  for (const path of C.paths) {
    let x = C.x[0] + rand() * 3;
    while (x < C.x[1]) {
      // a person, or now and then a small group walking together
      const group = rand() < C.groupChance ? 2 + Math.floor(rand() * 3) : 1;
      const dir = rand() < 0.5 ? 1 : -1;
      const zc = path.z[0] + rand() * (path.z[1] - path.z[0]);
      for (let g = 0; g < group; g++) {
        const key = people[Math.floor(rand() * people.length)];
        const z = Math.min(path.z[1], Math.max(path.z[0], zc + (g - (group - 1) / 2) * 0.6 + (rand() - 0.5) * 0.3));
        const stand = rand() < C.standChance;          // some stop at the railing to look at the river
        const yaw = stand ? (path.z[0] > 0 ? 180 : 0) + (rand() - 0.5) * 40 : (dir > 0 ? 90 : -90) + (rand() - 0.5) * 16;
        place(key, x + (rand() - 0.5) * 0.8, C.y, z, yaw, crowd); n++;
      }
      x += C.spacing[0] + rand() * (C.spacing[1] - C.spacing[0]);
    }
  }
  console.log('pedestrians placed', n);
}
for (const s of loaded.values()) s.dispose();   // the merged source scenes themselves are not shown

await doc.transform(
  textureCompress({ encoder: sharp, targetFormat: 'jpeg', quality: 82, slots: /baseColor/, formats: /png/, pattern: /^(?!.*Autorickshaw)/ }),
  ...(process.env.NOINST ? [dedup(), prune()] : [dedup(), instance({ min: 2 }), prune()]), quantize({ quantizePosition: 16, quantizeTexcoord: 14, quantizeNormal: 10 }), unpartition());
await io.write(outPath, doc);
let tris = 0; scene.traverse(n => { const m = n.getMesh(); if (m) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() || 0) / 3; });
console.log('wrote', outPath, (fs.statSync(outPath).size / 1e6).toFixed(2), 'MB');
