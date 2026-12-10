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
