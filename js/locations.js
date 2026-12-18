/*
  EXHIBIT CONFIG
  --------------
  This is the only file you need to edit to add a location.

  1. Put the location's files in assets/locations/<id>/
       model.glb   the building (Tripo export), shown in AR on the floor target
       walk.glb    the walkable slice, shown on walk.html
     Either file can be missing: a placeholder is drawn in its place.

  2. Compile ALL target images together with tools/compile-targets.html
     (or the MindAR compiler: https://hiukim.github.io/mind-ar-js-doc/tools/compile)
     and save the result as assets/targets/targets.mind.
     The position of a location in that compile list is its targetIndex, counted from 0.
     Current order: 0 Victoria Memorial, 1 Indian Museum, 2 College Street, 3 Howrah Bridge.

  3. Add an entry below.
*/

window.EXHIBIT = {
  // Compiled MindAR file holding every floor target.
  targetsFile: "assets/targets/targets.mind",

  // Printed width of each floor target, in metres. Must match the paper, or the models come out the wrong size.
  // The page picks the size from its address: index.html?print=a4 for testing on A4,
  // plain index.html for the exhibit on A3. ?print=0.25 sets any other width in metres.
  // These widths match the PDFs in assets/targets/print/:
  //   floor_targets_A1.pdf: the exhibit. The four Kolkata maps printed edge to edge on one A1 sheet, then cut
  //     into four A3 pieces (297 x 420 mm, no margins), one per pedestal. ?print=a3 (the default).
  //   floor_targets_A4_test.pdf: one map per A4 page, 198 x 280 mm with a 6 mm margin. ?print=a4.
  // A location with a different page layout sets its own printSizes (see the Eiffel Tower).
  printSizes: { a4: 0.198, a3: 0.297 },
  defaultPrint: "a3",

  // Targets side by side: only one is tracked at a time, which keeps tracking stable.
  maxTrack: 1,

  locations: [
    {
      id: "eiffel",
      // Not in the exhibit: no targetIndex, so the AR page skips it and doesn't download its model.
      // Its walkthrough still opens at walk.html?loc=eiffel.
      printSizes: { a4: 0.198, a3: 0.284 },   // not on the A1 sheet: still its own page with a margin and a name band
      name: "Tour Eiffel",
      subtitle: "Paris · proof of concept",

      ar: {
        model: "assets/locations/eiffel/Eifel%20Tower.glb", // spaces in file names are written as %20
        placeholder: "eiffel",      // used until model.glb exists
        heightMeters: 0.9,          // real height of the model above the floor. ~0.9 m keeps it near hip height
        maxFootprintMeters: 0.38,   // caps the width of the base so it doesn't sprawl over the next map. Wins over heightMeters
        yawDeg: 45,                 // spin the model to line up with the map. 45 puts the legs on the north, east, south and west points, as in the IGN photo
        offsetMeters: [0, 0, 0],    // nudge on the target: [right, up, towards the top edge of the image]
        enterLabel: "Enter"
      },

      walk: {
        scene: "assets/locations/eiffel/eiffel%20tower%20ground%20floor%203d%20model.glb",
        placeholder: "eiffel-esplanade",
        scaleToMeters: 125,         // real width of the slice in metres. Tripo exports are 1 unit wide; 125 m puts the arch's deck at ~56 m, like the real first floor
        spawn: [0, 0, 46],          // metres, [x, height, z]. Starts at the front edge among the crowd, facing the arch. Height is found automatically
        spawnYawDeg: 0,
        eyeHeight: 1.6,
        walkSpeed: 3.2,             // metres per second at full stick
        boundsRadius: 80,           // used only for placeholders. With a real model, visitors stop 2 m before its edges
        sky: "#c9d3d6",
        fog: { color: "#c9d3d6", near: 60, far: 220 }
      }
    },

    {
      id: "victoria-memorial",
      targetIndex: 0,
      name: "Victoria Memorial Hall",
      subtitle: "Kolkata",
      ar: {
        // Nehal's model, textured, standing in its gardens: an aerial-photo garden plane 190 m across,
        // with low-poly trees where the photo shows tree crowns and clipped hedges along the paths
        model: "assets/locations/victoria-memorial/victoria_memorial_garden.glb",
        placeholder: "generic",
        heightMeters: 0.9,
        maxFootprintMeters: 0.74,   // the 190 m garden sets the size; the hall itself stays about 50 cm long and 22 cm tall
        yawDeg: 80.7,               // the model's long axis runs along z; this turns it east-west, as on the aerial map
        offsetTarget: [0.0067, 0, 0.037], // building centre on the map, as fractions of the map width (297 m): 2 m east, 11 m north of centre
        enterLabel: "Enter"
      },
      walk: {
        // Lakshmi's interior: the round hall under the main dome, with the statue of Queen Victoria in the centre,
        // 16 columns, the balcony and the dome paintings. 29.6 m across, 40 m to the top of the dome, floor at y = 0,
        // statue at the centre. Positions below are in the model's own metres.
        scene: "assets/locations/victoria-memorial/queens_hall_interior.glb",
        placeholder: "generic-ground",
        keepOrigin: true,
        spawn: [0, 0, 10.5],        // inside the south arch, facing the statue
        spawnYawDeg: 0,
        eyeHeight: 1.6,
        walkSpeed: 2.2,
        boundsRadius: 20,
        sky: "#2a241d",
        lights: { sun: 0.8, hemi: 1.6 },
        fog: null,
        stepUp: 0.4,                // can't climb onto the statue's base
        checkHeights: [1.3, 0.7],   // stops at the rope barriers as well as walls and people
        bodyRadius: 0.35,
        edge: 0.4
      }
    },
    {
      id: "howrah-bridge",
      targetIndex: 3,
      name: "Howrah Bridge",
      subtitle: "Kolkata",
      ar: {
        model: "assets/locations/howrah-bridge/howrah_bridge_river.glb",
        placeholder: "generic",
        heightMeters: 0.9,
        maxFootprintMeters: 0.75,   // 705 m long and only 85 m high: at 75 cm long it stands about 9 cm tall
        yawDeg: 74,                 // runs along the bridge on the aerial map. That map is turned a quarter turn
                                    // anticlockwise to fit its portrait A3 piece (east at the top), so -16 + 90
        offsetMeters: [0, 0, 0],
        enterLabel: "Enter"
      },
      walk: {
        // The bridge at real scale (road surface at y = 9 m) with busier traffic than the AR view (about 210 vehicles,
        // including the two Kolkata buses) and about 540 pedestrians on the footpaths. Built by
        // models/howrah-river/compose.mjs from scene_walk.json; the AR view keeps the lighter howrah_bridge_river.glb.
        scene: "assets/locations/howrah-bridge/howrah_bridge_walk.glb",
        placeholder: "generic-ground",
        scaleToMeters: null,
        spawn: [150, 11, 0],        // on the road, in the cantilever arm on one side
        spawnYawDeg: 90,            // looking along the bridge towards the middle
        eyeHeight: 1.6,
        walkSpeed: 3.5,
        boundsRadius: 400,
        sky: "#b9cde6",
        // Equirectangular sky photo (Poly Haven, CC0). Leave it out to get a plain colour sky.
        skyImage: "assets/locations/howrah-bridge/sky_partly_cloudy.jpg",
        skyYawDeg: 0,
        fog: { color: "#c9d6e6", near: 120, far: 900 }
      }
    },
    {
      id: "indian-museum",
      targetIndex: 1,
      name: "Indian Museum",
      subtitle: "Kolkata",
      ar: {
        // Khadeera's exterior: the museum with its courtyard, the grounds and the two streets beside it
        model: "assets/locations/indian-museum/indian_museum_exterior.glb",
        placeholder: "generic",
        heightMeters: 0.9,
        maxFootprintMeters: 0.6,    // the whole 138 x 220 m plot, streets included, at 60 cm long; the museum block is about 19 x 26 cm and 9 cm tall
        yawDeg: 0,                  // the model already has north along -z (Chowringhee Road on the west, Sudder Street on the north), as on the aerial map
        offsetMeters: [-0.026, 0, 0.007], // the plot is centred on the map; this moves it so the museum block, not the plot, sits over the museum on the map
        enterLabel: "Enter"
      },
      walk: {
        // Lakshmi's interior, in two scenes joined by doors. All positions are in the models' own metres.
        //   arcade:  the courtyard, ringed by two-storey arcades. Visitors walk under the arches into the
        //            corridors behind them; each brown door on a corridor's back wall leads into the gallery.
        //   gallery: the sculpture hall and the rear hall. Its side door leads back out, to the door used to come in.
        placeholder: "generic-ground",
        keepOrigin: true,
        eyeHeight: 1.6,
        boundsRadius: 60,
        scenes: [
          {
            id: "arcade",
            name: "The courtyard",
            subtitle: "Kolkata · courtyard",
            scene: "assets/locations/indian-museum/indian_museum_arcade.glb",
            spawn: [0, 0, 16],          // on the lawn's south edge, looking north across it
            spawnYawDeg: 0,
            walkSpeed: 3.5,
            sky: "#9cc3ea",
            skyImage: "assets/locations/howrah-bridge/sky_partly_cloudy.jpg",
            fog: { color: "#cfdcea", near: 60, far: 400 },
            // One door per brown door in the corridors (18 in all). "returnAt" is where a visitor stands on returning, "yaw" the way they face.
            doors: [
              { at: [-15.75, -25.9], returnAt: [-15.75, -24.0], yaw: 180, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-6.75, -25.9], returnAt: [-6.75, -24.0], yaw: 180, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [2.25, -25.9], returnAt: [2.25, -24.0], yaw: 180, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [11.25, -25.9], returnAt: [11.25, -24.0], yaw: 180, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [15.75, 25.9], returnAt: [15.75, 24.0], yaw: 0, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [6.75, 25.9], returnAt: [6.75, 24.0], yaw: 0, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-2.25, 25.9], returnAt: [-2.25, 24.0], yaw: 0, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-11.25, 25.9], returnAt: [-11.25, 24.0], yaw: 0, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [21.9, -19.8], returnAt: [20.0, -19.8], yaw: 90, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [21.9, -11.0], returnAt: [20.0, -11.0], yaw: 90, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [21.9, -2.2], returnAt: [20.0, -2.2], yaw: 90, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [21.9, 6.6], returnAt: [20.0, 6.6], yaw: 90, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [21.9, 15.4], returnAt: [20.0, 15.4], yaw: 90, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-21.9, 19.8], returnAt: [-20.0, 19.8], yaw: 270, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-21.9, 11.0], returnAt: [-20.0, 11.0], yaw: 270, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-21.9, 2.2], returnAt: [-20.0, 2.2], yaw: 270, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-21.9, -6.6], returnAt: [-20.0, -6.6], yaw: 270, radius: 1, to: "gallery", label: "The sculpture gallery" },
              { at: [-21.9, -15.4], returnAt: [-20.0, -15.4], yaw: 270, radius: 1, to: "gallery", label: "The sculpture gallery" }
            ]
          },
          {
            id: "gallery",
            name: "The sculpture gallery",
            subtitle: "Kolkata · sculpture gallery",
            scene: "assets/locations/indian-museum/indian_museum_gallery.glb",
            spawn: [5.2, 0, 10.75],     // just inside the side door, facing into the hall
            spawnYawDeg: 90,
            walkSpeed: 2.6,
            sky: "#1a1410",
            lights: { sun: 0.6, hemi: 1.6 },  // indoors: less sun, more even light
            fog: null,
            doors: [
              { at: [6.4, 10.75], radius: 0.9, to: "arcade", back: true, label: "The courtyard" }
            ],
            // Plinths and sculptures, so visitors walk round them
            colliders: [[-2, 9.5, 0.95], [2.3, 7.2, 0.9], [-1.5, 1.2, 1.2], [2.4, -2.3, 1.1], [-2.3, -6.8, 1.2], [0.9, -9.8, 0.8], [2.5, -9.8, 0.8], [0, -13.5, 0.7], [-0.1, -3.6, 0.8], [2.4, 3.2, 0.9], [-2.6, -3.8, 0.8], [1, -6.3, 0.9], [-2.8, 12.4, 0.72], [2.8, 12.4, 0.72], [-2.6, 5.6, 0.9], [1.3, -12.2, 0.72], [-2.8, -10.8, 0.9], [-1.9, -15.2, 0.72], [-3.4, -21, 0.72], [3.4, -21, 0.72], [-3.4, -26, 0.9], [3.4, -26, 0.9], [0, -23.5, 0.72], [2.7, 12.8, 0.8], [-2.7, 12.8, 0.9], [-2.4, -11.2, 0.8], [3.2, -13.8, 0.9], [0, -22.5, 0.9], [-2.3, -27, 0.8], [2.3, -27, 0.8]]
          }
        ]
      }
    },

    // Example of the next location:
    // {
    //   id: "victoria-memorial",
    //   targetIndex: 0,
    //   name: "Victoria Memorial",
    //   subtitle: "Kolkata",
    //   ar:   { model: "assets/locations/victoria-memorial/model.glb", placeholder: "generic", heightMeters: 0.6, yawDeg: 0, offsetMeters: [0,0,0], enterLabel: "Enter" },
    //   walk: { scene: "assets/locations/victoria-memorial/walk.glb", placeholder: "generic-ground", spawn: [0,0,20], spawnYawDeg: 0, eyeHeight: 1.6, walkSpeed: 3, boundsRadius: 40, sky: "#d8d2c4", fog: { color: "#d8d2c4", near: 40, far: 160 } }
    // },
    {
      id: "college-street",
      targetIndex: 2,
      name: "Indian Coffee House",
      subtitle: "College Street, Kolkata",
      ar: {
        // Nehal's College Street: the corner building with the Indian Coffee House entrance, the book stalls,
        // the pavements and the street. About 72 x 45 m; the building is 14 m tall.
        model: "assets/locations/college-street/college_street_coffee_house.glb",
        placeholder: "generic",
        heightMeters: 0.9,
        maxFootprintMeters: 0.5,    // the whole street corner at 50 cm across; the building stands about 10 cm tall
        yawDeg: 37,                 // turns the model so College Street runs about 22 degrees east of north, as on the aerial map
        offsetMeters: [0, 0, 0],
        enterLabel: "Enter",
        // The Enter button stands at the Coffee House entrance instead of the upper right of the screen:
        // out over the pavement in front of the door, angled the way the entrance faces, with a thin line to the door.
        // Points in the model file's own metres. The entrance faces 50 degrees round from +z (out towards the street).
        enterAt: {
          door: [15.4, 1.2, -3.45],       // middle of the doorway (ICH_door_frame)
          button: [19.9, 2.2, 0.4],       // 6 m out from the door, 2.2 m up, over the pavement and street
          facingDeg: 50,
          tiltDeg: 30,
          heightMeters: 1.6,
          turnToPhone: 0.6            // 0 keeps it square to the entrance, 1 turns it fully to the phone
        }
      },
      walk: {
        // Inside the Indian Coffee House: the ground-floor hall with its tables and the balcony above.
        // Positions are in the model's own metres (the ground-floor tiles are at y = -4.85).
        scene: "assets/locations/college-street/indian_coffee_house_interior.glb",
        placeholder: "generic-ground",
        keepOrigin: true,
        spawn: [0, -4.85, 1.6],     // in the open space at the front of the hall, looking down the aisles
        spawnYawDeg: 0,
        eyeHeight: 1.6,
        walkSpeed: 1.8,
        boundsRadius: 30,
        sky: "#2a2018",
        lights: { sun: 0.7, hemi: 1.7 },
        fog: null,
        stepUp: 0.4,                // low enough that visitors can't step onto the tables
        checkHeights: [1.3, 0.55],  // stops at walls and at tables and chairs
        bodyRadius: 0.3,            // the aisles between tables are narrow
        edge: 0.4                   // keep this close to the model's edges (the default 2 m would cut off the front of the hall)
      }
    }
  ]
};

window.EXHIBIT.byId = (id) => window.EXHIBIT.locations.find((l) => l.id === id);

// Work out the printed width from ?print= (a4, a3 or a number in metres), falling back to defaultPrint.
// A location can override the widths with its own printSizes (for a different page layout).
(function () {
  const cfg = window.EXHIBIT;
  const asked = (new URLSearchParams(location.search).get("print") || "").toLowerCase();
  cfg.printKey = cfg.printSizes[asked] ? asked : (parseFloat(asked) ? null : cfg.defaultPrint);
  cfg.targetWidthFor = (loc) => {
    if (!cfg.printKey) return parseFloat(asked);
    return ((loc && loc.printSizes) || cfg.printSizes)[cfg.printKey];
  };
  cfg.targetWidthMeters = cfg.targetWidthFor(null);
})();
