# Indian Museum 3D walkthrough

A first-person walkthrough of a colonial-era museum: a sunlit courtyard (outside) and a sculpture gallery (inside), with top and bottom navigation.

## Run it
Open `index.html` in a browser (needs internet for three.js r128 from cdnjs and the Google font).
To view the models, serve the folder (`python3 -m http.server`) and open `viewer.html`.

## Files
| Path | What it is |
|---|---|
| `index.html` | Page markup and script order |
| `css/style.css` | All styling (top bar, bottom bar, pad, hint, fade) |
| `js/core.js` | Renderer, scene, procedural textures, materials, arched-wall builder |
| `js/courtyard.js` | Outside scene: arcades, lawn, sky, clouds, plants, visitors |
| `js/gallery.js` | Inside scene: hall, windows, lights, all sculptures, labels, fans |
| `js/navigation.js` | Camera, tabs, stops, pad, keyboard, drag-to-look, render loop |
| `models/*.glb` | 14 sculpture models, textures embedded |
| `assets/textures/*.png` | The same textures and their normal maps as separate images |
| `tools/build_glb.py` | Regenerates `models/` and `assets/textures/` (needs numpy and Pillow) |
| `viewer.html` | Simple orbit viewer for the GLB files |

Scripts are classic (non-module) scripts and must load in the order `core, courtyard, gallery, navigation`.

## Models
Natural size in metres, Y up, origin at the base centre: saraswati_wood, goddess_bronze, goddess_bronze_four_arms_arch, seated_buddha_dark, seated_deity_crowned_dark, buddha_serpent_hood_dark, standing_buddha_red, stele_seated_buddha_dark, stele_dancing_saraswati, stele_shiva_on_elephant, stele_couple_red, boulder_stone, gateway_carved, railing_set.

## Notes
- The web scene builds its sculptures from code (`js/gallery.js`); the GLBs are exports of the same shapes made by `tools/build_glb.py`, which is a Python port of those builders. They match in shape and size, but the carved relief is a baked texture plus normal map rather than the canvas bump map used in the browser.
- The architecture (courtyard arcades, gallery hall) is generated in code and is not exported as GLB.
- Controls: drag to look, W A S D / arrows to walk, Q E to turn, wheel to move.
