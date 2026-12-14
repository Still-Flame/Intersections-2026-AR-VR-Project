/*
  Walkthrough page: walk.html?loc=<id>
  Left thumb: octagonal joystick to walk. Look around by turning the phone (gyro);
  dragging on the screen also turns, which helps on desktops and phones without a gyro.
  Desktop testing: WASD / arrow keys walk, mouse drag looks.
*/
(function () {
  const THREE = AFRAME.THREE;
  const params = new URLSearchParams(location.search);
  const loc = window.EXHIBIT.byId(params.get("loc")) || window.EXHIBIT.locations[0];
  // A walkthrough is one scene, or several joined by doors (walk.scenes). Each scene entry can override
  // any walk setting (scene file, spawn, sky, fog...). Walking into a door loads the scene it leads to.
  const SCENES = loc.walk.scenes ? loc.walk.scenes.map((s) => Object.assign({}, loc.walk, s)) : [loc.walk];
  let W = SCENES[0];
  const sceneById = (id) => SCENES.find((s) => s.id === id) || SCENES[0];

  /* ---------- joystick input (shared state) ---------- */
  const input = { x: 0, y: 0 }; // x right, y forward, each -1..1

  function setupJoystick() {
    const pad = document.getElementById("joystick");
    const knob = pad.querySelector(".knob");
    const R = 46; // max knob travel in px
    let id = null, cx = 0, cy = 0;

    const move = (px, py) => {
      let dx = px - cx, dy = py - cy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const m = Math.min(1, d / R);
      const dead = 0.12;
      const k = m < dead ? 0 : (m - dead) / (1 - dead) / (m || 1);
      input.x = (dx / R) * k;
      input.y = (-dy / R) * k;
    };
    const end = () => { id = null; input.x = input.y = 0; knob.style.transform = ""; };

    pad.addEventListener("pointerdown", (e) => {
      id = e.pointerId;
      pad.setPointerCapture(id);
      const r = pad.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
      move(e.clientX, e.clientY);
      e.preventDefault();
      e.stopPropagation();
    });
    pad.addEventListener("pointermove", (e) => { if (e.pointerId === id) move(e.clientX, e.clientY); });
    pad.addEventListener("pointerup", end);
    pad.addEventListener("pointercancel", end);
  }

  const keys = new Set();
  window.addEventListener("keydown", (e) => keys.add(e.code));
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  /* ---------- movement on the rig ---------- */
  AFRAME.registerComponent("stick-move", {
    schema: { speed: { default: 3 }, radius: { default: 80 } },
    init() {
      this.dir = new THREE.Vector3();
      this.fwd = new THREE.Vector3();
      this.right = new THREE.Vector3();
    },
    tick(t, dt) {
      if (!dt) return;
      let x = input.x, y = input.y;
      if (keys.has("KeyW") || keys.has("ArrowUp")) y = 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) y = -1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) x = -1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) x = 1;
      if (!x && !y) return;

      // Walk along the ground in the direction the camera faces (yaw only).
      const cam = this.el.sceneEl.camera;
      cam.getWorldDirection(this.fwd);
      this.fwd.y = 0;
      if (this.fwd.lengthSq() < 1e-6) return;
      this.fwd.normalize();
      this.right.set(-this.fwd.z, 0, this.fwd.x);
      this.dir.copy(this.fwd).multiplyScalar(y).addScaledVector(this.right, x);
      if (this.dir.lengthSq() > 1) this.dir.normalize();

      const p = this.el.object3D.position;
      const step = this.data.speed * Math.min(dt, 50) / 1000;
      const nx = p.x + this.dir.x * step;
      const nz = p.z + this.dir.z * step;
      tryMoveTo(p, nx, nz, this.data.radius);
      checkDoors(p);
    }
  });

  /* ---------- ground following and edges ---------- */
  // Set once the walk model has loaded and been fitted.
  const ground = { mesh: null, box: null };
  const ray = new THREE.Raycaster();
  const DOWN = new THREE.Vector3(0, -1, 0);
  const STEP_UP = 1.2;   // highest kerb or step a visitor can walk up, in metres
  const STEP_DOWN = 1.5; // deepest step a visitor can walk down; anything deeper is an edge
  const EDGE = 2;        // keep this far in from the edge of the model, in metres

  // Height of the walkable surface under (x, z), looking down from just above the feet,
  // so the arches and decks overhead are never mistaken for the floor.
  function groundAt(x, y, z) {
    if (!ground.mesh) return 0;
    const up = W.stepUp || STEP_UP;   // a scene can lower this, so visitors can't climb onto tables
    ray.set(new THREE.Vector3(x, y + up, z), DOWN);
    ray.far = up + 50;
    const hit = ray.intersectObject(ground.mesh, true)[0];
    return hit ? hit.point.y : null;
  }

  // Anything taller than a step in the way (kiosks, legs, walls) stops the visitor.
  // The check runs at chest height, so low lumps such as the crowd shapes can be walked over. A scene can add
  // more heights (checkHeights: [1.3, 0.5] also stops visitors at tables and chairs) and a smaller bodyRadius
  // for narrow aisles.
  const WALL_HEIGHT = 1.3;
  const BODY = 0.45; // how close a visitor can get to a wall, in metres
  const tmpO = new THREE.Vector3();
  const tmpD = new THREE.Vector3();
  function blocked(p, x, z) {
    if (!ground.mesh) return false;
    tmpD.set(x - p.x, 0, z - p.z);
    const len = tmpD.length();
    if (len < 1e-6) return false;
    tmpD.divideScalar(len);
    for (const h of W.checkHeights || [WALL_HEIGHT]) {
      ray.set(tmpO.set(p.x, p.y + h, p.z), tmpD);
      ray.far = len + (W.bodyRadius || BODY);
      if (ray.intersectObject(ground.mesh, true).length > 0) return true;
    }
    return false;
  }

  function tryMoveTo(p, x, z, radius) {
    if (ground.box) {
      const edge = W.edge != null ? W.edge : EDGE;   // interiors with their own walls can set a smaller edge
      x = Math.min(ground.box.max.x - edge, Math.max(ground.box.min.x + edge, x));
      z = Math.min(ground.box.max.z - edge, Math.max(ground.box.min.z + edge, z));
    } else {
      const r = Math.hypot(x, z);
      if (r > radius) { x *= radius / r; z *= radius / r; }
    }
    if (blocked(p, x, z)) return;
    // Round no-go areas around plinths and sculptures: [x, z, radius] in the scene's metres.
    for (const c of W.colliders || []) {
      const dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz);
      if (d < c[2] && d > 1e-4) { x = c[0] + dx / d * c[2]; z = c[1] + dz / d * c[2]; }
    }
    const gy = groundAt(x, p.y, z);
    if (gy === null) return; // no floor there (a hole or the model's edge): stay put
    if (gy < p.y - STEP_DOWN) return; // a drop (the edge of a deck or bridge, water below): stay put
    p.x = x;
    p.z = z;
    p.y += (gy - p.y) * 0.35; // ease over bumps instead of snapping
  }

  /* ---------- doors between scenes ---------- */
  // A door fires when the visitor walks within its radius. It only arms once they have stepped
  // away from every door, so arriving next to one doesn't bounce them straight back.
  let doorsArmed = false, switching = false, cameFrom = null;
  function checkDoors(p) {
    const doors = W.doors || [];
    if (!doors.length || switching) return;
    let near = null;
    for (const d of doors) if (Math.hypot(p.x - d.at[0], p.z - d.at[1]) < (d.radius || 1)) near = d;
    if (!near) { doorsArmed = true; return; }
    if (doorsArmed) goTo(near);
  }
  function goTo(door) {
    switching = true; doorsArmed = false;
    const fade = document.getElementById("fade");
    const next = sceneById(door.to);
    const toast = document.getElementById("door-toast");
    toast.textContent = door.label || next.name || "";
    fade.classList.add("on");
    setTimeout(() => {
      // Where to stand in the next scene: the door's own arrival point, or for a door marked
      // "back", in front of the door the visitor came in through.
      let spawn = door.spawn || next.spawn, yaw = door.spawnYawDeg != null ? door.spawnYawDeg : next.spawnYawDeg;
      if (door.back === true && cameFrom && cameFrom.returnAt) { spawn = [cameFrom.returnAt[0], 0, cameFrom.returnAt[1]]; yaw = cameFrom.yaw; }
      if (door.back !== true) cameFrom = door;
      loadScene(next, spawn, yaw);
    }, 450);
  }
  function applySceneLook(sc) {
    const s = document.querySelector("a-scene");
    s.setAttribute("background", `color: ${sc.sky}`);
    if (sc.fog) s.setAttribute("fog", `type: linear; color: ${sc.fog.color}; near: ${sc.fog.near}; far: ${sc.fog.far}`);
    else s.removeAttribute("fog");
    const sky = document.getElementById("sky");
    if (sc.skyImage) { sky.setAttribute("src", sc.skyImage); sky.setAttribute("rotation", `0 ${sc.skyYawDeg || 0} 0`); sky.setAttribute("visible", true); }
    else sky.setAttribute("visible", false);
    const lights = sc.lights || {};
    document.getElementById("sun").setAttribute("light", "intensity", lights.sun != null ? lights.sun : 2);
    document.getElementById("hemi").setAttribute("light", "intensity", lights.hemi != null ? lights.hemi : 1.3);
    document.getElementById("hud-title").innerHTML = `${loc.name}<small>${sc.subtitle || loc.subtitle || ""}</small>`;
  }
  function loadScene(sc, spawn, yaw) {
    W = sc;
    ground.mesh = null; ground.box = null;
    const rig = document.getElementById("rig");
    const sp = spawn || sc.spawn;
    rig.object3D.position.set(sp[0], sp[1] || 0, sp[2]);
    rig.object3D.rotation.set(0, THREE.MathUtils.degToRad(yaw != null ? yaw : (sc.spawnYawDeg || 0)), 0);
    // look-controls keeps its own yaw on the camera; reset it so the new heading is the one used
    const cam = rig.querySelector("[camera]");
    const lc = cam.components["look-controls"];
    if (lc) { lc.yawObject.rotation.y = 0; lc.pitchObject.rotation.x = 0; }
    cam.setAttribute("position", `0 ${sc.eyeHeight} 0`);
    rig.setAttribute("stick-move", `speed: ${sc.walkSpeed}; radius: ${sc.boundsRadius}`);
    applySceneLook(sc);
    const ws = document.querySelector("[walk-scene]");
    ws.removeAttribute("gltf-model");
    ws.removeObject3D("mesh");
    ws.components["walk-scene"].load();
  }

  /* ---------- scene content ---------- */
  AFRAME.registerComponent("walk-scene", {
    init() {
      const el = this.el;
      el.addEventListener("model-loaded", () => this.fit(el.getObject3D("mesh")));
      el.addEventListener("model-error", () => this.placeholder());
      this.load();
    },
    load() {
      const el = this.el;
      fetch(W.scene, { method: "HEAD", cache: "no-store" })
        .then((r) => (r.ok && !/text\/html/.test(r.headers.get("content-type") || "") ? el.setAttribute("gltf-model", W.scene) : this.placeholder()))
        .catch(() => this.placeholder());
    },
    placeholder() {
      const build = window.EXHIBIT_PLACEHOLDERS[W.placeholder] || window.EXHIBIT_PLACEHOLDERS["generic-ground"];
      this.el.setObject3D("mesh", build());
      done();
    },
    // Optional: rescale a Tripo export to real metres, then centre it with its floor at y = 0.
    fit(obj) {
      // Generated meshes often have faces pointing only one way, so the underside of an
      // arch or deck disappears when seen from below. Draw both sides.
      obj.traverse((o) => {
        if (!o.isMesh) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.side = THREE.DoubleSide; });
      });
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      if (W.scaleToMeters) obj.scale.multiplyScalar(W.scaleToMeters / Math.max(size.x, size.z));
      obj.updateMatrixWorld(true);
      box.setFromObject(obj);
      // Scenes whose spawn points, doors and colliders are given in the model's own metres
      // set keepOrigin, so the model isn't moved.
      if (!W.keepOrigin) {
        const c = box.getCenter(new THREE.Vector3());
        obj.position.x -= c.x;
        obj.position.z -= c.z;
        obj.position.y -= box.min.y;
      }
      obj.updateMatrixWorld(true);
      ground.mesh = obj;
      ground.box = new THREE.Box3().setFromObject(obj);
      // Put the visitor on the surface at the spawn point.
      const rig = document.getElementById("rig").object3D.position;
      const gy = groundAt(rig.x, rig.y + 3, rig.z);
      if (gy !== null) rig.y = gy;
      done();
    }
  });

  function done() {
    if (switching) {
      switching = false;
      setTimeout(() => document.getElementById("fade").classList.remove("on"), 150);
    }
    document.getElementById("start-btn").disabled = false;
    document.getElementById("start-btn").textContent = "Begin";
  }

  /* ---------- build page ---------- */
  function build() {
    document.title = `${loc.name}: walkthrough`;
    document.getElementById("hud-title").innerHTML = `${loc.name}<small>${loc.subtitle || ""}</small>`;
    document.getElementById("start-title").textContent = loc.name;

    const fog = W.fog ? `fog="type: linear; color: ${W.fog.color}; near: ${W.fog.near}; far: ${W.fog.far}"` : "";
    const [sx, sy, sz] = W.spawn;
    const scene = document.createElement("a-scene");
    scene.setAttribute("renderer", "antialias: true; colorManagement: true");
    scene.setAttribute("vr-mode-ui", "enabled: false");
    scene.setAttribute("device-orientation-permission-ui", "enabled: false");
    scene.setAttribute("loading-screen", "enabled: false");
    scene.setAttribute("background", `color: ${W.sky}`);
    // meshopt: the Indian Museum and walkthrough models are stored with EXT_meshopt_compression (decoder in vendor/)
    scene.setAttribute("gltf-model", "dracoDecoderPath: https://www.gstatic.com/draco/versioned/decoders/1.5.6/; meshoptDecoderPath: vendor/meshopt_decoder.js");
    if (fog) scene.setAttribute("fog", fog.slice(5, -1));
    scene.innerHTML = `
      <a-entity id="rig" position="${sx} ${sy} ${sz}" rotation="0 ${W.spawnYawDeg || 0} 0"
                stick-move="speed: ${W.walkSpeed}; radius: ${W.boundsRadius}">
        <a-entity camera="fov: 70; near: 0.1; far: 2000" position="0 ${W.eyeHeight} 0"
                  look-controls="magicWindowTrackingEnabled: true; touchEnabled: true; pointerLockEnabled: false; reverseTouchDrag: false"></a-entity>
      </a-entity>
      <a-entity id="hemi" light="type: hemisphere; color: #fff4e0; groundColor: #6b6153; intensity: 1.3"></a-entity>
      <a-entity id="sun" light="type: directional; color: #fff2dc; intensity: 2" position="-60 120 40"></a-entity>
      <a-entity walk-scene></a-entity>
      <a-sky id="sky" radius="1800" visible="false" material="shader: flat; fog: false"></a-sky>`;
    document.body.appendChild(scene);
    const fade = document.createElement("div"); fade.id = "fade";
    fade.innerHTML = '<div id="door-toast"></div>';
    document.body.appendChild(fade);
    scene.addEventListener("loaded", () => applySceneLook(W));

    setupJoystick();

    // One tap to start. iOS only grants gyro access inside a tap.
    document.getElementById("start-btn").addEventListener("click", async () => {
      try {
        if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
          await DeviceOrientationEvent.requestPermission();
        }
      } catch (e) { /* denied: dragging still turns the view */ }
      document.getElementById("start").classList.add("hidden");
    });

    document.getElementById("hud-back").addEventListener("click", () => {
      const print = params.get("print");
      location.href = print ? `index.html?print=${encodeURIComponent(print)}` : "index.html";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
