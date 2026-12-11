# Buses for the Howrah Bridge walkthrough

| File (in `models/howrah-river/prepped/`) | Source | What was done |
|---|---|---|
| `bus_blue.glb`, `bus_blue_lod.glb` | `source/bus_untextured_20261210163926.glb` | Repaired and painted as a Kolkata route bus (sky blue, yellow band, dark glass) after the team's photo of route 44 buses |
| `bus_red.glb`, `bus_red_lod.glb` | `20261210165503_ab49392c.glb` (79 MB, not in the repo: over GitHub's upload limit) | Simplified from 2 million to 24k (8k for the lod) triangles; its photo texture baked onto the new shape |

`bus_livery.py`: the untextured bus came out in two halves with a gap between them and four axles. The script moves the
rear half forward, removes the two middle axles and the walls where the halves met, adds a short sleeve of bodywork
over the joint, scales it to 10.7 x 2.6 x 3 m, unwraps it and paints the livery.

    python3 bus_livery.py source/bus_untextured_20261210163926.glb bus_blue.glb          # full
    python3 bus_livery.py source/bus_untextured_20261210163926.glb bus_blue_lod.glb 6000  # traffic copy

`bus_red_bake.py`: simplify, unwrap, then for each texel cast a short ray onto the original to read its colour.
Also used for `auto_rickshaw_lod.glb` (`... auto_rickshaw.glb auto_rickshaw_lod.glb 1400 keep`).

    python3 bus_red_bake.py 20261210165503_ab49392c.glb bus_red.glb
    python3 bus_red_bake.py 20261210165503_ab49392c.glb bus_red_lod.glb 8000

Needs `numpy trimesh xatlas embreex fast_simplification scipy pillow`.
