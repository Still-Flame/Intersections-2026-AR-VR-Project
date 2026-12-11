# Howrah Bridge river scene

`assets/locations/howrah-bridge/howrah_bridge_river.glb` is built from the textured bridge plus:
- a river plane (river_color.jpg, river_normal.jpg)
- boats, a barge and buoys on the water
- about 70 vehicles on the road deck (taxis, autos, cars, buses, trucks, bikes), driving on the left

Everything is set in `scene.json`: river size, where each boat sits, the traffic lanes, how busy each lane is
(`gap`, in metres) and which vehicles each lane uses (`mix`). Change `traffic.seed` to shuffle the traffic.

To rebuild (needs Node.js):
    npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
    node compose.mjs "../../assets/locations/howrah-bridge/howrah bridge.glb" ../../assets/locations/howrah-bridge/howrah_bridge_river.glb scene.json

`prepped/` holds the slimmed-down models. `prep_assets.mjs` makes them from the original Sketchfab downloads.
`boats.json` is from an earlier version and is no longer used.

## Walkthrough version (busier)

The walkthrough loads `assets/locations/howrah-bridge/howrah_bridge_walk.glb`, built the same way from `scene_walk.json`.
It differs from the AR file in:
- **traffic**: gaps of 4 to 22 m instead of 20 to 85 m (about 210 vehicles instead of 70), and the two Kolkata buses
  (`bus_blue`, the blue-and-yellow route bus, and `bus_red`) in the four inner lanes
- **pedestrians**: a `crowd` section puts about 540 people on both footpaths, walking either way, some in small groups,
  some stopped at the railing (`spacing`, `groupChance`, `standChance`). Fewer people: raise `spacing`.
- lighter copies of the vehicles that appear many times: `ambassador_lod`, `auto_rickshaw_lod`, `bus_blue_lod`, `bus_red_lod`

About 810k triangles are drawn in total. If a phone struggles, raise `traffic.gap` and `crowd.spacing` and rebuild:

    node compose.mjs "../../assets/locations/howrah-bridge/howrah bridge.glb" walk.glb scene_walk.json
    node ../indian-museum/build/mo.mjs walk.glb ../../assets/locations/howrah-bridge/howrah_bridge_walk.glb

`prepped/people.glb` comes from `models/people/make_people.py`; the buses from `models/buses/`.
