# College Street and the Indian Coffee House

| File (in `assets/locations/college-street/`) | What it is | Made from |
|---|---|---|
| `college_street_coffee_house.glb` | AR model: the corner building with the Coffee House entrance, book stalls, pavements and street | Nehal's `source/college_street_coffee_house.glb` (8.5 MB) |
| `indian_coffee_house_interior.glb` | Walkthrough: the Coffee House hall, tables and balcony | `indian_coffee_house_realistic_1_.glb` (68 MB, not in the repo: over GitHub's upload limit) |

Both use the scripts in `models/indian-museum/build/` (run from there):

Exterior: its 1,200 small parts are merged into about 90 (fewer draw calls), then meshopt-compressed. 8.5 MB → 2.6 MB.

    node slim.mjs college_street_coffee_house.glb cs_s.glb 1 0 1024
    node mo.mjs cs_s.glb college_street_coffee_house.glb

Interior: 830k triangles, mostly the window frames (34 windows of 7,500 triangles each). Its faces each carried their
own normals, so nothing could be simplified; `flat` drops the normals first (three.js shades those parts flat). It also
held 18 lights of its own, removed because the walkthrough lights the scene and 17 point lights are slow on phones.
830k → 210k triangles, 68 MB → 1.3 MB.

    node slim.mjs indian_coffee_house_realistic_1_.glb ich_s.glb 0.25 0.002 1024 flat
    node nolights.mjs ich_s.glb ich_nl.glb
    node mo.mjs ich_nl.glb indian_coffee_house_interior.glb

The Enter button is fixed at the Coffee House door (`ar.enterAt` in `js/locations.js`): the door is the middle of
`ICH_door_frame`, and the entrance faces 50 degrees round from +z, out towards the street.
