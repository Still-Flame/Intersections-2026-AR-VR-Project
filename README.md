# Sensory City: AR floor exhibit

Visitors scan a top-down map stuck to the floor. A 3D model of that place stands up on the map. An **Enter** button floats beside the model, always facing the phone. Tapping it opens a walkable slice of the place.

The Eiffel Tower is the working test case. Every location runs off the same code, and you add one by editing `js/locations.js`.

```
index.html                 AR scanner (MindAR + A-Frame)
walk.html                  walkthrough (?loc=<id>)
js/locations.js            the only file you edit per location
js/ar.js                   model loading/sizing, the Enter billboard, scene builder
js/walk.js                 joystick, gyro look, walk scene loader
js/placeholders.js         stand-in geometry until the Tripo models exist
css/exhibit.css            the incut / soot / serif look
assets/targets/            targets.mind (compiled) + source/ (print and compile images)
assets/locations/<id>/     model.glb (AR) and walk.glb (walkthrough)
reference-images/<id>/     photos for Tripo, credits, Street View shot list
tools/compile-targets.html builds targets.mind from your target images
vendor/, fonts/            local copies of A-Frame 1.8.0, MindAR 1.2.5 and Cormorant Garamond
```

Everything loads from this folder, so the exhibit keeps working on poor venue wifi.

## Running it

The camera only opens over HTTPS (or on `localhost`).

- **On your laptop:** in this folder run `npx serve .` (or `python -m http.server`) and open `http://localhost:3000`. Use the walkthrough page to check models with WASD and the mouse.
- **On phones:** push the folder to a GitHub repo and turn on GitHub Pages (Settings → Pages → Deploy from branch). The `https://still-flame.github.io/<repo>/` address works on any phone.

## Eiffel Tower: what's ready

- `assets/targets/targets.mind`: already compiled from `assets/targets/source/00_eiffel_target_compile.jpg`. Scanning works now.
- `assets/targets/print/floor_targets_A1.pdf`: **the exhibit print.** All four Kolkata maps on one A1 sheet (594 x 841 mm), edge to edge with no margins or white space, to be cut along the centre lines into four A3 pieces (297 x 420 mm), one per pedestal: Victoria Memorial top left, Indian Museum top right, College Street bottom left, Howrah Bridge bottom right. Howrah Bridge runs east-west, so its map is turned a quarter turn anticlockwise to fit its piece (east at the top). Print at 100% / actual size on matte paper, full bleed. The sheet has no room for credits, so put the imagery credit (Esri, Maxar, Earthstar Geographics) on the exhibit's label or wall text.
- `assets/targets/print/floor_targets_A4_test.pdf`: one map per A4 page (198 x 280 mm, 6 mm margin) for testing, the Eiffel Tower included.
- `assets/targets/make_targets_a1.py` builds both PDFs and the print and compile images from the top-down photos in `reference-images/`. The older `floor_targets_A3.pdf` and `floor_targets_A4.pdf` no longer match `targets.mind` and can be deleted.
- **Print size:** the AR page must know how big the maps are, or the models come out the wrong size. Plain `index.html` assumes the A3 pieces cut from the A1 sheet (each map 297 mm wide). Open `index.html?print=a4` when testing with the A4 test pages. The sizes are `printSizes` in `js/locations.js`; the Eiffel Tower, which isn't on the A1 sheet, keeps its own.
- Placeholder tower and esplanade: drawn until you drop in `assets/locations/eiffel/model.glb` and `walk.glb`.

## Making the models in Tripo

### The building (AR model)

Tripo's multi-view mode takes four photos of the same object from the front, left, back and right. In the IGN map the tower's legs point north, east, south and west, and its faces look NE, SE, SW and NW.

| Slot | Photo | Face |
|---|---|---|
| Front | `B02_Paris_Eiffelturm_frontal_vom_Marsfeld.jpg` | SE, from the Champ de Mars |
| Back | `B06_Eiffel_Tower_from_northwest_August_2010.jpg` | NW, from the Trocadéro side |
| Left | `B11_Eiffel_Tower_and_Pont_de_Bir_Hakeim_Paris_17_August_2013.jpg` | SW |
| Right | `B07_Eiffel_Tower_from_the_northeast_353.jpg` | NE |

Crop each one to the tower with a little sky around it before uploading. If multi-view gives a messy result, try single-image mode with `B01` or `B02` and compare.

The third input tab ("Upload — up to 10") is **Batch**. Each image becomes its own separate model, so it does not combine 10 views into one tower. Use it to make several single-image candidates at once and keep the best one. It is also the quickest way to generate the walk-slice props in one go. Both Multi-view and Batch are marked members-only in Studio.

Tripo's own tips: images above 2048 × 2048, a plain or cleaned-up background, the same lighting across a multi-view set, and PNG over JPG. The other building photos (`B12` to `B20`) are there for checking detail, and for the texture or refine step.

A lattice tower is the hardest kind of shape for image-to-3D. Expect the open ironwork to come out partly solid. That is fine at exhibit scale.

Export as **GLB**. Aim for under 10 MB: reduce the face count if Tripo offers it and keep textures at 2K. The code rescales and recentres any model itself, so units and pivot don't matter.

Save it as `assets/locations/eiffel/model.glb`, then reload. If the model faces the wrong way on the map, change `yawDeg` in `js/locations.js` in steps of 90.

### The walkable slice

Generate the props one at a time from the `ground/` photos and the Street View shots: a leg base (`G01`, `G07`, `G09`), the arch (`G02`, `G04`), ticket booths (`G11`, `G12`), the bust of Gustave Eiffel (`G08`), lamp posts, benches, trees. Lay them out in Blender (or any editor that exports glTF):

- 1 unit = 1 metre, ground at height 0, the centre of the esplanade at the origin.
- The four leg bases sit about 62 m from the centre, on the diagonals of a 125 m square.
- Export the whole layout as one file: `assets/locations/eiffel/walk.glb`.

A single Tripo diorama of the whole slice also works, and that's what the current test model is. Tripo exports everything 1 unit wide, so set `scaleToMeters` to the slice's real width. The test model uses 125, which puts its arch at the real first-floor height.

Once the model loads, the walkthrough:
- stands the visitor on its surface, so floors don't have to sit at height 0
- keeps them 2 m inside its edges
- stops them at anything taller than chest height, such as kiosks and legs, while letting them step over low lumps
- draws both sides of every face, so arches and decks show from below

Set `spawn` (where visitors start, in metres) in `js/locations.js`. Model file names can contain spaces if you write each one as `%20`.

### Street View

`reference-images/eiffel/STREETVIEW_SHOTS.md` lists 33 exact viewpoints: eight close views and eight far views round the tower, plus ground-level views for the walk slice. The browser can't save Street View frames, so open each link and screenshot it yourself.

## Adding a Kolkata location

1. **Reference photos.** Same structure as `reference-images/eiffel/`. Get 4 clean side views for Tripo's slots, plus detail and ground-level shots.
2. **Target image.** A top-down of the site, north up, square, with plenty of texture. Plain roofs, water and empty lawns track badly. Busy streets, trees and road markings track well. Save it as `assets/targets/source/01_<id>_target.jpg` (the number sets the order).
3. **Compile.** Open `tools/compile-targets.html` through your local server. Pick **all** target images at once (Eiffel included) and save the result over `assets/targets/targets.mind`.
4. **Config.** Copy the commented example in `js/locations.js`. Set `targetIndex` to the image's number.
5. **Models.** Put `model.glb` and `walk.glb` in `assets/locations/<id>/`.

### Sizing on the floor

- `heightMeters` is how tall the model stands. At 0.8 to 0.9 m it rises to around hip height, so a standing visitor sees it from above and only needs to lean in for detail.
- `maxFootprintMeters` caps the width of the base so it doesn't spread onto the next map. When the two conflict, the cap wins. A wide, low building like the Victoria Memorial will be limited by footprint, not height.
- Each map stands on its own pedestal. Only one target is tracked at a time (`maxTrack: 1`), which keeps the model steady. The models are larger than their A3 piece and overhang its edges.

## Walkthroughs with more than one scene

A walkthrough can be several scenes joined by doors, as the Indian Museum is: the courtyard, then the
sculpture gallery through any of the brown doors in the corridors. In `js/locations.js`, give `walk` a
`scenes` list instead of one `scene` file. Each scene can set its own file, spawn point, sky, fog and lights,
and lists its `doors`:

- `at: [x, z]` and `radius`: walking into this circle (metres, in the model's own coordinates) goes through the door
- `to`: the id of the scene it leads to; `label`: the line shown while the screen fades
- `back: true`: returns the visitor to the door they came in through (stored with `returnAt` and `yaw` on that door)

Set `keepOrigin: true` when spawn points and doors are given in the model's own metres, so the model isn't
re-centred. Interiors can also set `stepUp` (lower, so visitors can't climb onto tables), `checkHeights`
(`[1.3, 0.55]` also stops them at tables and chairs), `bodyRadius` (narrow aisles) and `edge` (how far in from the
model's edges they stay; default 2 m). `colliders` (`[x, z, radius]`) keep visitors off plinths and statues.

The Indian Museum and walkthrough models are stored with meshopt compression (`EXT_meshopt_compression`),
decoded in the browser by `vendor/meshopt_decoder.js` (MIT). Both pages load it through A-Frame's `gltf-model` setting.

## Enter button at an entrance

By default the Enter button floats in the upper right of the screen. A location can instead fix it at an entrance of
its model with `ar.enterAt` (College Street does, at the Indian Coffee House door):

- `door`: the middle of the doorway, and `button`: where the button stands, both in the model file's own metres
  (read them off the model in Blender or SketchUp, or from the node names in the GLB)
- `facingDeg`: which way the entrance faces, as a turn from the model's +z axis
- `tiltDeg`: how far the button leans back so it reads from above; `heightMeters`: its height on the model
- `turnToPhone`: 0 keeps it square to the entrance, 1 turns it fully to face the phone

A thin line runs from the button down to the door. The button never gets smaller than about 4% of the screen height,
so it stays tappable when the model is small on screen.

## The Enter button

It lives in the AR scene, not as a screen overlay. Each frame it:

1. starts at a point to the upper right of the model, from the phone's point of view
2. is pulled into the upper-right quadrant of the screen, slightly in from its centre, and kept clear of the edges
3. turns to face the camera, and holds a constant on-screen size

Tune it with `screenX`, `screenY` and `screenHeight` in `js/ar.js`. The button is drawn into a texture, so the stroke and font match the HTML buttons exactly.

## Checked so far

I tested this in a headless browser with a simulated phone camera filming the printed map from standing height. Tracking locked on, the tower stood upright on the map, and the button sat in the upper right without covering it. Tapping the button opened the walkthrough, and the joystick moved the visitor. Still untested on a real phone: gyro look on iOS (the **Begin** tap asks for motion access), and tracking under the venue's lighting. Try both before the show.

## Credits

The photos are from Wikimedia Commons under the licences in `reference-images/eiffel/CREDITS.csv`. Most are CC BY or CC BY-SA, which require a credit line if any of them appear in the exhibit. The aerial photo is IGN BD ORTHO under the Licence Ouverte (credit "IGN"). Cormorant Garamond is under the SIL Open Font License.
