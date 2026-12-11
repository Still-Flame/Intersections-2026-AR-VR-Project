# Indian Museum models

## In the exhibit (`assets/locations/indian-museum/`)

| File | What it is | Made from |
|---|---|---|
| `indian_museum_exterior.glb` | AR model: the museum, its courtyard, grounds, trees and the two streets beside it | Khadeera's `INDIAN_MUSEUM_OBJ.glb` (19 MB, not in the repo: put it in `source/` to rebuild) |
| `indian_museum_arcade.glb` | Walkthrough scene 1: the courtyard ringed by two-storey arcades | Lakshmi's `interior-source/` (courtyard.js) |
| `indian_museum_gallery.glb` | Walkthrough scene 2: the sculpture gallery and rear hall | Lakshmi's `interior-source/` (gallery.js) |

All three are compressed with meshopt and need `vendor/meshopt_decoder.js` (already wired into both pages).

## Exterior

`build/ext_slim.mjs` removes SketchUp's stand-in figure (Colin) and some zero-size leftovers from the flag,
merges duplicate materials, welds vertices and compresses the vertex data. Then `build/mo.mjs` adds meshopt
compression. Nothing else about the model changes. 18.9 MB → 6.2 MB.

    node build/ext_slim.mjs source/INDIAN_MUSEUM_OBJ.glb exterior.glb
    node build/mo.mjs exterior.glb ../../assets/locations/indian-museum/indian_museum_exterior.glb

## Interior

Lakshmi built the interior as a three.js page (`interior-source/index.html`, open it to see her original
version with its own controls). The exhibit's walkthrough needs GLB files, so the two scenes are exported:

1. `python3 -m http.server 8799` in this folder, then `python3 build/run_export.py` (needs Playwright and Chrome).
   This loads her scene code in a browser and exports the courtyard and the gallery. On the way it turns instanced
   meshes into plain ones, drops lights, sprites and her sky sphere (the walkthrough has its own sky), and adds
   four solid blocks at the outer corners where two corridors meet, so the corridors are dead ends.
2. The gallery's sculptures are built from many small spheres and rings (3 million triangles), so it is slimmed:
   `node build/slim.mjs in.glb in_s.glb 0.08 0.001 512` (to about 256k), then `build/quant.mjs`.
   The courtyard: `node build/slim.mjs out.glb out_s.glb 0.5 0.0005 512`, then `build/quant.mjs`.
3. Her gallery sits 300 m to the side of the courtyard: `node build/shift.mjs in_q.glb gallery.glb -300 0 0`.
4. `node build/mo.mjs` on each for meshopt compression.

`col.json` from step 1 is the list of plinth colliders in `js/locations.js`; `build/doors.py` prints the door list.

Running the build scripts needs Node.js with `@gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp`.
