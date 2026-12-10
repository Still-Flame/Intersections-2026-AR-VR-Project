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
     The position of a location in that compile list is its targetIndex.

  3. Add an entry below.
*/

window.EXHIBIT = {
  // Compiled MindAR file holding every floor target.
  targetsFile: "assets/targets/targets.mind",

  // Printed width of each floor target, in metres. Must match the paper, or the models come out the wrong size.
  // The page picks the size from its address: index.html?print=a4 for testing on A4,
  // plain index.html for the exhibit on A3. ?print=0.25 sets any other width in metres.
  // These widths match the PDFs in assets/targets/print/: each map fills its page apart from a 6 mm margin and a
  // band of 10% of the page height for its name and credits. Buildings are portrait maps (198 x 255 mm on A4,
  // 284 x 366 mm on A3). A location with a different page layout sets its own printSizes (see Howrah Bridge).
  printSizes: { a4: 0.198, a3: 0.284 },
  defaultPrint: "a3",

  // Targets side by side: only one is tracked at a time, which keeps tracking stable.
  maxTrack: 1,

  locations: [
    {
      id: "eiffel",
      targetIndex: 0,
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
      targetIndex: 1,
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
        offsetTarget: [0.006, 0, 0.034], // building centre on the map, as fractions of the map width: 2 m east, 11 m north of centre
        enterLabel: "Enter"
      },
      walk: {
        // The Queen's Hall interior is being modelled separately. Until its file is saved at this path,
        // the walkthrough shows the plain placeholder ground; once the file is there it loads on its own.
        scene: "assets/locations/victoria-memorial/queens_hall_interior.glb",
        placeholder: "generic-ground",
        scaleToMeters: null,        // set this if the interior isn't exported in metres
        spawn: [0, 0, 40],          // placeholder start; move it to the hall entrance once the interior arrives
        spawnYawDeg: 0,
        eyeHeight: 1.6,
        walkSpeed: 3,
        boundsRadius: 60,
        sky: "#cfd8dc",
        fog: { color: "#cfd8dc", near: 80, far: 300 }
      }
    },
    {
      id: "howrah-bridge",
      targetIndex: 4,
      printSizes: { a4: 0.283, a3: 0.408 },   // landscape page: 283 x 177 mm on A4, 408 x 255 mm on A3
      name: "Howrah Bridge",
      subtitle: "Kolkata",
      ar: {
        model: "assets/locations/howrah-bridge/howrah_bridge_river.glb",
        placeholder: "generic",
        heightMeters: 0.9,
        maxFootprintMeters: 0.75,   // 705 m long and only 85 m high: at 75 cm long it stands about 9 cm tall
        yawDeg: -16,                // runs along the bridge on the aerial map
        offsetMeters: [0, 0, 0],
        enterLabel: "Enter"
      },
      walk: {
        // The same textured model as the AR view, walked on its road deck at real scale (road surface at y = 9 m).
        scene: "assets/locations/howrah-bridge/howrah_bridge_river.glb",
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
    }

    // Example of the next location:
    // {
    //   id: "victoria-memorial",
    //   targetIndex: 1,
    //   name: "Victoria Memorial",
    //   subtitle: "Kolkata",
    //   ar:   { model: "assets/locations/victoria-memorial/model.glb", placeholder: "generic", heightMeters: 0.6, yawDeg: 0, offsetMeters: [0,0,0], enterLabel: "Enter" },
    //   walk: { scene: "assets/locations/victoria-memorial/walk.glb", placeholder: "generic-ground", spawn: [0,0,20], spawnYawDeg: 0, eyeHeight: 1.6, walkSpeed: 3, boundsRadius: 40, sky: "#d8d2c4", fog: { color: "#d8d2c4", near: 40, far: 160 } }
    // }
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
