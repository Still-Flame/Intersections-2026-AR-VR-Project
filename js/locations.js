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

  // Printed width of each floor target, in metres (A4 is 0.297, A3 is 0.42).
  targetWidthMeters: 0.35,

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
