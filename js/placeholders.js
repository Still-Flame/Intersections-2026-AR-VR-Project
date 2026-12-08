/*
  Stand-in geometry, drawn while a location has no Tripo .glb yet.
  Each builder returns a THREE.Group in metres, with y = up and the ground at y = 0.
  Add a builder here for a new placeholder name, or use "generic" / "generic-ground".
*/
(function () {
  const THREE = AFRAME.THREE;

  const mat = (color, opts = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.1, ...opts });

  // A box stretched between two points: used for legs and girders.
  function beam(a, b, thickness, material) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.BoxGeometry(thickness, len, thickness), material);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  }

  // Half-square footprint of the tower at height y (in metres).
  function eiffelHalfWidth(y) {
    const pts = [[0, 62.5], [57, 37], [115, 20], [180, 11], [276, 5], [300, 2.4], [324, 0.6]];
    for (let i = 1; i < pts.length; i++) {
      if (y <= pts[i][0]) {
        const t = (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
        return pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1]);
      }
    }
    return 0.6;
  }

  function eiffelTower() {
    const g = new THREE.Group();
    const iron = mat("#5b4a3c");
    const deck = mat("#3f342b");
    const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    const legW = 15;

    // Four legs, built as stacked tapering segments up to the second floor,
    // then a single tapering shaft.
    const levels = [0, 20, 40, 57, 85, 115];
    for (const [sx, sz] of corners) {
      for (let i = 1; i < levels.length; i++) {
        const y0 = levels[i - 1], y1 = levels[i];
        const h0 = eiffelHalfWidth(y0) - legW * 0.5 * (1 - y0 / 140);
        const h1 = eiffelHalfWidth(y1) - legW * 0.5 * (1 - y1 / 140);
        const a = new THREE.Vector3(sx * h0, y0, sz * h0);
        const b = new THREE.Vector3(sx * h1, y1, sz * h1);
        g.add(beam(a, b, legW * (1 - y0 / 160), iron));
      }
    }

    // Lattice bracing on each face: crossed beams between levels.
    const brace = [0, 57, 115, 180, 240, 276];
    for (let i = 1; i < brace.length; i++) {
      const y0 = brace[i - 1], y1 = brace[i];
      const h0 = eiffelHalfWidth(y0), h1 = eiffelHalfWidth(y1);
      const t = Math.max(0.8, 2.6 * (1 - y0 / 300));
      for (let f = 0; f < 4; f++) {
        const rot = (f * Math.PI) / 2;
        const p = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
        if (y0 >= 57) {
          g.add(beam(p(-h0, y0, h0), p(h1, y1, h1), t, iron));
          g.add(beam(p(h0, y0, h0), p(-h1, y1, h1), t, iron));
        }
        g.add(beam(p(-h1, y1, h1), p(h1, y1, h1), t, iron));
      }
    }

    // Upper shaft: four corner posts from the second floor to the top.
    for (const [sx, sz] of corners) {
      const pts = [115, 180, 240, 276, 300];
      for (let i = 1; i < pts.length; i++) {
        const h0 = eiffelHalfWidth(pts[i - 1]), h1 = eiffelHalfWidth(pts[i]);
        g.add(beam(new THREE.Vector3(sx * h0, pts[i - 1], sz * h0), new THREE.Vector3(sx * h1, pts[i], sz * h1), Math.max(1.2, 6 * (1 - pts[i - 1] / 300)), iron));
      }
    }

    // The large arches on each face of the base.
    for (let f = 0; f < 4; f++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(37, 1.6, 6, 40, Math.PI), iron);
      arch.position.set(0, 21, 0);
      arch.rotation.y = (f * Math.PI) / 2;
      arch.translateZ(eiffelHalfWidth(30) + 2);
      g.add(arch);
    }

    // Floors.
    const floor = (y, half, thick) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 6, thick, half * 2 + 6), deck);
      m.position.y = y;
      g.add(m);
    };
    floor(57, eiffelHalfWidth(57), 5);
    floor(115, eiffelHalfWidth(115), 4);
    floor(276, eiffelHalfWidth(276) + 1, 4);

    // Top and antenna.
    const top = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4, 18, 8), deck);
    top.position.y = 287;
    g.add(top);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1, 30, 6), iron);
    mast.position.y = 311;
    g.add(mast);
    return g;
  }

  // Ground-level slice: the esplanade between the four legs.
  function eiffelEsplanade() {
    const g = new THREE.Group();
    const iron = mat("#5b4a3c");
    const stone = mat("#b9ad97");
    const gravel = mat("#cbbf9f", { roughness: 1 });
    const grass = mat("#5f7a45", { roughness: 1 });
    const dark = mat("#2b2724");

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), gravel);
    ground.rotation.x = -Math.PI / 2;
    g.add(ground);

    // Lawns to either side of the axis.
    for (const sx of [-1, 1]) {
      const lawn = new THREE.Mesh(new THREE.PlaneGeometry(70, 160), grass);
      lawn.rotation.x = -Math.PI / 2;
      lawn.position.set(sx * 115, 0.02, 60);
      g.add(lawn);
    }

    // Masonry leg bases and the legs rising out of them.
    const half = 62.5;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(26, 5, 26), stone);
      base.position.set(sx * (half - 7), 2.5, sz * (half - 7));
      g.add(base);
      g.add(beam(new THREE.Vector3(sx * (half - 7), 4, sz * (half - 7)), new THREE.Vector3(sx * 37, 57, sz * 37), 15, iron));
      // A ticket booth tucked against each leg.
      const booth = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 5), dark);
      booth.position.set(sx * (half - 24), 1.6, sz * (half - 7));
      g.add(booth);
    }

    // First floor overhead, so the scale reads when you look up.
    const deck = new THREE.Mesh(new THREE.BoxGeometry(82, 5, 82), mat("#3f342b"));
    deck.position.y = 57;
    g.add(deck);
    for (let f = 0; f < 4; f++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(37, 1.6, 6, 40, Math.PI), iron);
      arch.position.set(0, 21, 0);
      arch.rotation.y = (f * Math.PI) / 2;
      arch.translateZ(eiffelHalfWidth(30) + 2);
      g.add(arch);
    }

    // Glass security wall around the esplanade.
    const glass = new THREE.MeshStandardMaterial({ color: "#a8c4cc", transparent: true, opacity: 0.25, roughness: 0.1 });
    const wallR = 90;
    for (let f = 0; f < 4; f++) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(wallR * 2, 3, 0.2), glass);
      wall.position.y = 1.5;
      wall.rotation.y = (f * Math.PI) / 2;
      wall.translateZ(wallR);
      g.add(wall);
    }

    // Lamp posts along the central axis.
    for (let z = -80; z <= 80; z += 20) {
      for (const sx of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 4.5, 6), dark);
        post.position.set(sx * 14, 2.25, z);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), mat("#f3e7c4", { emissive: "#6b5c33" }));
        lamp.position.set(sx * 14, 4.7, z);
        g.add(post, lamp);
      }
    }

    // Rows of trees towards the edges.
    const trunk = mat("#4a3b2e");
    const leaves = mat("#4c6a3a");
    for (let z = -120; z <= 140; z += 12) {
      for (const x of [-100, -88, 88, 100]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 4, 6), trunk);
        t.position.set(x, 2, z);
        const c = new THREE.Mesh(new THREE.SphereGeometry(3.5, 8, 6), leaves);
        c.position.set(x, 6.5, z);
        g.add(t, c);
      }
    }
    return g;
  }

  function generic() {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(40, 30, 30), mat("#8d8478"));
    b.position.y = 15;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(26, 14, 4), mat("#5b4a3c"));
    roof.position.y = 37;
    roof.rotation.y = Math.PI / 4;
    g.add(b, roof);
    return g;
  }

  function genericGround() {
    const g = new THREE.Group();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat("#b8ae9c", { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    const block = generic();
    block.position.z = -20;
    g.add(ground, block);
    return g;
  }

  window.EXHIBIT_PLACEHOLDERS = {
    eiffel: eiffelTower,
    "eiffel-esplanade": eiffelEsplanade,
    generic: generic,
    "generic-ground": genericGround
  };
})();
