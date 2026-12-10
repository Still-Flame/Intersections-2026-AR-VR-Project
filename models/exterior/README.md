# Exterior models

Built in code at real scale (1 unit = 1 metre, Y up, ground or river level at 0).

| File | What it is |
|---|---|
| victoria_memorial.dae / .glb | Victoria Memorial Hall, 104 × 71 m, 61 m to the top of the angel |
| howrah_bridge.dae / .glb | Howrah Bridge, 705 m long, towers 82 m high |
| kit.py, victoria_memorial.py, howrah_bridge.py | The scripts that build them. Run `python3 victoria_memorial.py` to rebuild. |

## Getting a .skp file
1. Open SketchUp (desktop version, not SketchUp Free on the web).
2. File → Import, choose the .dae, tick "Merge coplanar faces" in Options.
3. File → Save As → .skp.

Each part of the building comes in as its own group (wings, dome, chhatris, towers, trusses and so on) so you can hide or edit them separately. Materials are named (marble, dome, steel, concrete) so you can swap them for textures.

The .glb files are the ones the AR exhibit loads.
