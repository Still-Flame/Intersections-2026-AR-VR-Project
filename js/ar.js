/*
  AR page: builds one MindAR image target per location from js/locations.js.
  Each target shows the location's model standing on the floor map, plus an
  "Enter" button that lives in the 3D scene, always faces the camera, and keeps
  itself in the upper-right quadrant of the screen so it never covers the model.
  A location can instead fix its button at an entrance of the model (ar.enterAt in js/locations.js).
*/
(function () {
  const THREE = AFRAME.THREE;
  const CFG = window.EXHIBIT;
  const UNITS_PER_METRE = 1 / CFG.targetWidthMeters; // MindAR: target width = 1 unit
  const BUTTON_ASPECT = 2.6; // width / height of the Enter button

  /* ------------------------------------------------------------------ */
  /* ModelQueue: downloads the models one at a time instead of all at once */
  /* ------------------------------------------------------------------ */
  // All at once, the models (about 18 MB together) share the connection and each one takes as long as the whole
  // lot. One at a time, the first is ready quickly and the rest follow in order. When a map is found whose model
  // hasn't started yet, that model goes to the front of the queue.
  const ModelQueue = {
    waiting: [], busy: null,
    add(m) { this.waiting.push(m); this.next(); },
    first(m) {
      const i = this.waiting.indexOf(m);
      if (i > 0) { this.waiting.splice(i, 1); this.waiting.unshift(m); }
    },
    done(m) { if (this.busy === m) { this.busy = null; this.next(); } },
    next() {
      if (this.busy || !this.waiting.length) return;
      this.busy = this.waiting.shift();
      this.busy.load();
    }
  };

  /* ------------------------------------------------------------------ */
  /* exhibit-model: loads a .glb (or a placeholder) and sizes it          */
  /* ------------------------------------------------------------------ */
  AFRAME.registerComponent("exhibit-model", {
    schema: {
      src: { type: "string" },
      placeholder: { type: "string", default: "generic" },
      height: { type: "number", default: 1 },      // in target units
      maxFootprint: { type: "number", default: 0.9 } // widest the base may get, in target units
    },

    init() {
      this.el.addEventListener("model-loaded", () => { this.fit(this.el.getObject3D("mesh")); ModelQueue.done(this); });
      this.el.addEventListener("model-error", () => { this.usePlaceholder(); ModelQueue.done(this); });
      ModelQueue.add(this);
    },

    // Called by ModelQueue when it's this model's turn to download.
    load() {
      fileExists(this.data.src).then((ok) => {
        if (ok) this.el.setAttribute("gltf-model", this.data.src);
        else { this.usePlaceholder(); ModelQueue.done(this); }
      });
    },

    usePlaceholder() {
      const build = window.EXHIBIT_PLACEHOLDERS[this.data.placeholder] || window.EXHIBIT_PLACEHOLDERS.generic;
      const obj = build();
      this.el.setObject3D("mesh", obj);
      this.fit(obj);
    },

    // Scale to the requested height, stand it on the floor, centre it on the target.
    fit(obj) {
      const box = localBox(obj);
      const size = box.getSize(new THREE.Vector3());
      // Tall as asked, unless that makes the base spill far past the printed map.
      const s = Math.min(this.data.height / (size.y || 1), this.data.maxFootprint / (Math.max(size.x, size.z) || 1));
      obj.scale.multiplyScalar(s);
      box.copy(localBox(obj));
      const centre = box.getCenter(new THREE.Vector3());
      obj.position.x -= centre.x;
      obj.position.z -= centre.z;
      obj.position.y -= box.min.y;
      obj.traverse((o) => {
        if (o.isMesh) o.frustumCulled = false; // tall models leave the frustum while still partly visible
      });
      this.el.modelHeight = size.y * s;
      this.el.emit("exhibit-model-ready");
    }
  });

  /* ------------------------------------------------------------------ */
  /* billboard-button: canvas-drawn incut button that faces the camera     */
  /* ------------------------------------------------------------------ */
  AFRAME.registerComponent("billboard-button", {
    schema: {
      label: { type: "string", default: "Enter" },
      href: { type: "string" },
      model: { type: "selector" },
      // Where the button settles on screen, in normalised device coords (-1..1, y up).
      // Upper-right quadrant, slightly off its centre towards the middle of the screen.
      screenX: { type: "number", default: 0.42 },
      screenY: { type: "number", default: 0.36 },
      // Button height as a fraction of the screen height.
      screenHeight: { type: "number", default: 0.062 },
      follow: { type: "number", default: 0.14 }, // 0..1, how quickly it catches up
      // Anchored mode (ar.enterAt in locations.js): the button stands at a fixed point of the model, e.g. in front
      // of an entrance, angled the way the entrance faces, with a thin line down to the door. Points are in the
      // model file's own metres; facing is the yaw of the entrance's outward direction in the model.
      anchored: { type: "boolean", default: false },
      anchor: { type: "vec3" },
      door: { type: "vec3" },
      facing: { type: "number", default: 0 },
      tilt: { type: "number", default: 30 },          // degrees the button leans back, so it reads from above
      turn: { type: "number", default: 0.35 },        // 0..1, how far it turns from the entrance's angle towards the phone
      anchorHeight: { type: "number", default: 1 },   // button height in the model's metres
      minScreenHeight: { type: "number", default: 0.042 } // never smaller than this fraction of the screen, so it stays tappable
    },

    init() {
      this.camera = null;
      this.ready = false;
      this.v = {
        target: new THREE.Vector3(),
        cam: new THREE.Vector3(),
        fwd: new THREE.Vector3(),
        ray: new THREE.Vector3(),
        want: new THREE.Vector3(),
        local: new THREE.Vector3(),
        q: new THREE.Quaternion(),
        pq: new THREE.Quaternion()
      };
      this.buildMesh();
      this.el.classList.add("clickable");
      this.el.addEventListener("click", () => this.activate());
    },

    async buildMesh() {
      const aspect = BUTTON_ASPECT;
      const tex = await drawIncutButton(this.data.label, 1024, Math.round(1024 / aspect));
      const material = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthTest: false,   // always drawn over the model
        depthWrite: false,
        toneMapped: false
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(aspect, 1), material);
      mesh.renderOrder = 999;
      this.el.setObject3D("mesh", mesh);
      this.ready = true;
    },

    activate() {
      // Only react while the target is in view.
      const placed = this.el.closest("[world-hold]");
      if (placed && !placed.object3D.visible) return;
      const sys = this.el.sceneEl.systems["mindar-image-system"];
      try { sys && sys.stop(); } catch (e) { /* camera already released */ }
      window.location.href = this.data.href;
    },

    tick() {
      if (!this.ready) return;
      const placedEl = this.el.closest("[world-hold]");
      const shown = !placedEl || placedEl.object3D.visible;
      // three.js raycasts hidden objects too, so a hidden button would swallow taps meant for the visible one:
      // only the button of the model on screen is clickable.
      if (shown !== this.el.classList.contains("clickable")) {
        this.el.classList.toggle("clickable", shown);
        const rc = this.el.sceneEl.querySelector("[raycaster]");
        if (rc) rc.components.raycaster.refreshObjects();
      }
      if (!shown) { this.placed = false; return; }
      const camEl = this.el.sceneEl.camera && this.el.sceneEl.camera.el;
      if (!camEl) return;
      const cam = this.el.sceneEl.camera;
      const v = this.v;
      const obj = this.el.object3D;
      if (this.data.anchored) { this.tickAnchored(cam, v, obj); return; }

      // 1. Natural spot: beside the upper part of the model, on the camera's right.
      const model = this.data.model;
      model.object3D.getWorldPosition(v.target);
      const h = (model.modelHeight || 1) * worldScaleOf(model.object3D);
      cam.getWorldPosition(v.cam);
      cam.getWorldDirection(v.fwd);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.getWorldQuaternion(v.q));
      const right = new THREE.Vector3().crossVectors(v.fwd, up).normalize();
      v.want.copy(v.target).addScaledVector(up, h * 0.7).addScaledVector(right, h * 0.45);

      // 2. Keep it inside the upper-right quadrant: project, clamp, unproject at the same depth.
      const ndc = v.want.clone().project(cam);
      const depth = Math.max(0.05, v.ray.subVectors(v.want, v.cam).dot(v.fwd));
      // Keep the whole button on screen: half its width in NDC, plus a small margin.
      const halfW = (this.data.screenHeight * BUTTON_ASPECT) / cam.aspect + 0.04;
      const nx = clamp(lerp(ndc.x, this.data.screenX, 0.6), Math.min(0.12 + halfW, 0.6), 0.98 - halfW);
      const ny = clamp(lerp(ndc.y, this.data.screenY, 0.6), 0.14, 0.7);
      v.ray.set(nx, ny, 0.5).unproject(cam).sub(v.cam).normalize();
      v.want.copy(v.cam).addScaledVector(v.ray, depth / Math.max(0.2, v.ray.dot(v.fwd)));

      // 3. Smooth follow, then convert world position to the parent's space.
      const parent = obj.parent;
      parent.updateMatrixWorld();
      v.local.copy(v.want);
      parent.worldToLocal(v.local);
      if (!isFinite(v.local.x + v.local.y + v.local.z)) return;
      if (!this.placed || obj.position.distanceTo(v.local) > 50) obj.position.copy(v.local);
      else obj.position.lerp(v.local, this.data.follow);
      this.placed = true;

      // 4. Face the camera.
      parent.getWorldQuaternion(v.pq).invert();
      obj.quaternion.copy(v.pq.multiply(cam.getWorldQuaternion(v.q)));

      // 5. Constant on-screen size.
      const worldH = 2 * depth * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * this.data.screenHeight;
      obj.scale.setScalar(worldH / worldScaleOf(parent));
    },

    tickAnchored(cam, v, obj) {
      const mesh = this.data.model.getObject3D("mesh");
      if (!mesh) return;
      const d = this.data, parent = obj.parent;
      mesh.updateMatrixWorld();
      parent.updateMatrixWorld();
      if (!v.door) { v.door = new THREE.Vector3(); v.n = new THREE.Vector3(); v.qf = new THREE.Quaternion(); v.qc = new THREE.Quaternion(); v.e = new THREE.Euler(0, 0, 0, "YXZ"); v.bottom = new THREE.Vector3(); }
      // 1. The anchor point and the door, from the model's own metres to the world.
      v.want.set(d.anchor.x, d.anchor.y, d.anchor.z); mesh.localToWorld(v.want);
      v.door.set(d.door.x, d.door.y, d.door.z); mesh.localToWorld(v.door);
      cam.getWorldPosition(v.cam); cam.getWorldDirection(v.fwd);
      const depth = Math.max(0.05, v.ray.subVectors(v.want, v.cam).dot(v.fwd));
      // 2. Angled the way the entrance faces, leaning back a little; turned partway towards the phone so it stays
      //    readable from the side. Seen from behind the building, it turns round so the label isn't mirrored.
      v.e.set(-THREE.MathUtils.degToRad(d.tilt), THREE.MathUtils.degToRad(d.facing), 0);
      mesh.getWorldQuaternion(v.qf).multiply(v.q.setFromEuler(v.e));
      v.n.set(0, 0, 1).applyQuaternion(v.qf);
      if (v.ray.subVectors(v.cam, v.want).dot(v.n) < 0) v.qf.multiply(v.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      cam.getWorldQuaternion(v.qc);
      v.qf.slerp(v.qc, d.turn);
      // 3. Size: its real size on the model, but never so small it can't be tapped.
      const minH = 2 * depth * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * d.minScreenHeight;
      const worldH = Math.max(d.anchorHeight * worldScaleOf(mesh), minH);
      // 4. Place it.
      v.local.copy(v.want); parent.worldToLocal(v.local);
      if (!isFinite(v.local.x + v.local.y + v.local.z)) return;
      obj.position.copy(v.local);
      parent.getWorldQuaternion(v.pq).invert();
      obj.quaternion.copy(v.pq.multiply(v.qf));
      obj.scale.setScalar(worldH / worldScaleOf(parent));
      // 5. A thin line from the bottom of the button down to the door.
      if (!this.line) {
        const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        this.line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false, toneMapped: false }));
        this.line.renderOrder = 998; this.line.frustumCulled = false;
        parent.add(this.line);
      }
      v.bottom.set(0, -0.5, 0).applyQuaternion(v.qf).multiplyScalar(worldH).add(v.want);
      parent.worldToLocal(v.bottom); v.door2 = v.door2 || new THREE.Vector3(); v.door2.copy(v.door); parent.worldToLocal(v.door2);
      const pos = this.line.geometry.attributes.position;
      pos.setXYZ(0, v.bottom.x, v.bottom.y, v.bottom.z); pos.setXYZ(1, v.door2.x, v.door2.y, v.door2.z); pos.needsUpdate = true;
      this.placed = true;
    }
  });

  /* ------------------------------------------------------------------ */
  /* world-hold: keeps a model standing where its map is while the visitor */
  /* walks round it, even when the camera loses sight of the map           */
  /* ------------------------------------------------------------------ */
  // MindAR keeps the camera still and moves the target instead, so a model parented to the target vanishes the
  // moment the map leaves the frame. The model lives in this "held" entity instead. While the map is tracked it
  // follows the target smoothly. When tracking drops, it stays put and the phone's gyroscope turns it back
  // against the phone's own rotation, so it keeps standing on the same spot as the visitor turns. As soon as the
  // map is seen again it glides back onto it. The gyroscope can't measure walking, so a long walk with the map
  // out of view drifts until the map comes back into view.
  const Gyro = { q: null };
  (function () {
    const zee = new THREE.Vector3(0, 0, 1), euler = new THREE.Euler(), qs = new THREE.Quaternion();
    const back = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // camera looks out of the back
    const d = THREE.MathUtils.degToRad;
    const screenAngle = () => d((screen.orientation && screen.orientation.angle) || window.orientation || 0);
    window.addEventListener("deviceorientation", (e) => {
      if (e.alpha == null) return;
      euler.set(d(e.beta), d(e.alpha), -d(e.gamma), "YXZ");
      const q = new THREE.Quaternion().setFromEuler(euler).multiply(back).multiply(qs.setFromAxisAngle(zee, -screenAngle()));
      Gyro.q = q;
    });
    // iPhones only send orientation after a tap that asks for it.
    const ask = () => {
      const D = window.DeviceOrientationEvent;
      if (D && typeof D.requestPermission === "function") D.requestPermission().catch(() => {});
    };
    document.addEventListener("touchend", ask, { once: true });
    document.addEventListener("click", ask, { once: true });
  })();

  AFRAME.registerComponent("world-hold", {
    schema: {
      anchor: { type: "selector" },
      holdSeconds: { type: "number", default: 4 },  // give up holding after this long without seeing the map, so the next map takes over quickly
      follow: { type: "number", default: 0.5 }      // smoothing while tracked (1 = no smoothing)
    },
    init() {
      const o = this.el.object3D;
      o.visible = false;
      this.tracked = false; this.held = false; this.fresh = true;
      this.tp = new THREE.Vector3(); this.tq = new THREE.Quaternion(); this.ts = new THREE.Vector3();
      const a = this.data.anchor;
      a.addEventListener("targetFound", () => {
        // only one map at a time: let go of any other model still being held
        document.querySelectorAll("[world-hold]").forEach((other) => {
          if (other !== this.el) other.components["world-hold"].release();
        });
        this.fresh = !o.visible;
        this.tracked = true; this.held = false;
        o.visible = true;
        document.body.classList.remove("holding");
      });
      a.addEventListener("targetLost", () => {
        if (!o.visible) return;
        this.tracked = false; this.held = true;
        this.lostAt = performance.now();
        this.g0 = Gyro.q ? Gyro.q.clone() : null;
        this.p0 = o.position.clone(); this.q0 = o.quaternion.clone();
        document.body.classList.add("holding");
      });
    },
    release() {
      if (!this.el.object3D.visible) return;
      this.tracked = false; this.held = false;
      this.el.object3D.visible = false;
      document.body.classList.remove("holding");
      this.el.emit("hold-released");
    },
    tick() {
      const o = this.el.object3D;
      if (this.tracked) {
        const a = this.data.anchor.object3D;
        a.updateMatrixWorld();
        a.matrixWorld.decompose(this.tp, this.tq, this.ts);
        if (!isFinite(this.tp.x + this.tp.y + this.tp.z) || this.ts.x < 1e-6) return;
        if (this.fresh) {
          o.position.copy(this.tp); o.quaternion.copy(this.tq); o.scale.copy(this.ts);
          this.fresh = false;
        } else {
          const k = this.data.follow;
          o.position.lerp(this.tp, k); o.quaternion.slerp(this.tq, k); o.scale.lerp(this.ts, k);
        }
      } else if (this.held) {
        if (performance.now() - this.lostAt > this.data.holdSeconds * 1000) { this.release(); return; }
        if (this.g0 && Gyro.q) {
          // the phone turned from g0 to Gyro.q: turn the model the other way round the camera
          const r = Gyro.q.clone().invert().multiply(this.g0);
          o.position.copy(this.p0).applyQuaternion(r);
          o.quaternion.copy(r).multiply(this.q0);
        }
      }
    }
  });

  /* ------------------------------------------------------------------ */
  /* contact-shadow: soft dark disc under the model to ground it           */
  /* ------------------------------------------------------------------ */
  AFRAME.registerComponent("contact-shadow", {
    schema: { size: { type: "number", default: 1 }, opacity: { type: "number", default: 0.45 } },
    init() {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      grd.addColorStop(0, "rgba(0,0,0,1)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(this.data.size, this.data.size),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: this.data.opacity, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.002;
      this.el.setObject3D("mesh", m);
    }
  });

  /* ------------------------------------------------------------------ */
  /* helpers                                                               */
  /* ------------------------------------------------------------------ */
  // Bounding box in the object's parent space, ignoring whatever the target anchor is doing.
  function localBox(obj) {
    const parent = obj.parent;
    if (parent) parent.remove(obj);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (parent) parent.add(obj);
    return box;
  }
  window.EXHIBIT_localBox = localBox;

  // ar.enterAt in locations.js -> billboard-button settings for a button fixed at an entrance
  function anchoredParams(at) {
    if (!at) return "";
    const v3 = (a) => a.join(" ");
    return `; anchored: true; anchor: ${v3(at.button)}; door: ${v3(at.door)}; facing: ${at.facingDeg || 0}` +
      (at.tiltDeg != null ? `; tilt: ${at.tiltDeg}` : "") + (at.heightMeters ? `; anchorHeight: ${at.heightMeters}` : "") +
      (at.turnToPhone != null ? `; turn: ${at.turnToPhone}` : "");
  }
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function worldScaleOf(o) { const s = new THREE.Vector3(); o.getWorldScale(s); return s.y || 1; }

  async function fileExists(url) {
    if (!url) return false;
    try {
      const r = await fetch(url, { method: "HEAD", cache: "no-store" });
      return r.ok && !/text\/html/.test(r.headers.get("content-type") || "");
    } catch (e) { return false; }
  }

  // Draws the incut button (thin white stroke, soot fill, serif label) to a texture.
  async function drawIncutButton(label, w, h) {
    try { await document.fonts.load(`500 ${Math.round(h * 0.5)}px "Cormorant Garamond"`); } catch (e) {}
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    const cut = h * 0.26;
    const lw = Math.max(3, h * 0.022);
    const inset = lw / 2 + 2;
    const path = () => {
      const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset;
      g.beginPath();
      g.moveTo(x0 + cut, y0);
      g.lineTo(x1 - cut, y0);
      g.lineTo(x1, y0 + cut);
      g.lineTo(x1, y1 - cut);
      g.lineTo(x1 - cut, y1);
      g.lineTo(x0 + cut, y1);
      g.lineTo(x0, y1 - cut);
      g.lineTo(x0, y0 + cut);
      g.closePath();
    };
    path();
    g.fillStyle = "rgba(18,17,16,0.94)";
    g.fill();
    g.lineWidth = lw;
    g.strokeStyle = "#f4f1ea";
    g.stroke();
    g.fillStyle = "#f4f1ea";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `500 ${Math.round(h * 0.5)}px "Cormorant Garamond", Georgia, serif`;
    if ("letterSpacing" in g) g.letterSpacing = `${Math.round(h * 0.02)}px`;
    g.fillText(label, w / 2, h / 2 + h * 0.03);
    const tex = new THREE.CanvasTexture(c);
    if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  /* ------------------------------------------------------------------ */
  /* build the scene from the config                                       */
  /* ------------------------------------------------------------------ */
  function buildScene() {
    const scene = document.createElement("a-scene");
    scene.setAttribute(
      "mindar-image",
      `imageTargetSrc: ${CFG.targetsFile}; maxTrack: ${CFG.maxTrack}; uiScanning: #scanning; uiLoading: #loading; uiError: #ar-error; filterMinCF: 0.0001; filterBeta: 0.001; missTolerance: 12; warmupTolerance: 3`
    );
    scene.setAttribute("renderer", "colorManagement: true; physicallyCorrectLights: true; antialias: true");
    scene.setAttribute("vr-mode-ui", "enabled: false");
    scene.setAttribute("device-orientation-permission-ui", "enabled: false");
    // meshopt: the Indian Museum and walkthrough models are stored with EXT_meshopt_compression (decoder in vendor/)
    scene.setAttribute("gltf-model", "dracoDecoderPath: https://www.gstatic.com/draco/versioned/decoders/1.5.6/; meshoptDecoderPath: vendor/meshopt_decoder.js");

    scene.innerHTML = `
      <a-camera position="0 0 0" look-controls="enabled: false"
                cursor="rayOrigin: mouse; fuse: false" raycaster="objects: .clickable; far: 10000"></a-camera>
      <a-entity light="type: hemisphere; color: #fff6e8; groundColor: #3a3530; intensity: 1.6"></a-entity>
      <a-entity light="type: directional; color: #ffffff; intensity: 2.2" position="0.6 1 0.8"></a-entity>`;

    // Keep ?print= when moving between pages, so testing on A4 stays on A4.
    const print = new URLSearchParams(location.search).get("print");
    const printParam = print ? `&print=${encodeURIComponent(print)}` : "";

    for (const loc of CFG.locations) {
      if (loc.targetIndex == null) continue; // not in the exhibit (e.g. the Eiffel test)
      const ar = loc.ar;
      const upm = 1 / CFG.targetWidthFor(loc);   // MindAR: this map's printed width = 1 unit
      const hUnits = ar.heightMeters * upm;
      const footUnits = (ar.maxFootprintMeters || CFG.targetWidthFor(loc) * 0.9) * upm;
      // offsetTarget: fractions of the map width (same on every paper size); offsetMeters: metres on the print
      const [ox, oy, oTop] = ar.offsetTarget ? ar.offsetTarget : (ar.offsetMeters || [0, 0, 0]).map((m) => m * upm);

      const anchor = document.createElement("a-entity");
      anchor.id = `anchor-${loc.id}`;
      anchor.setAttribute("mindar-image-target", `targetIndex: ${loc.targetIndex}`);
      anchor.dataset.loc = loc.id;
      scene.appendChild(anchor);

      // The model is not inside the anchor: world-hold copies the anchor's pose while the map is tracked and
      // keeps the model in place when it isn't, so visitors can walk round it.
      const held = document.createElement("a-entity");
      held.setAttribute("world-hold", `anchor: #anchor-${loc.id}`);
      // rotation 90 on X turns the image plane into a floor: inside the rig, +Y points up from the floor
      held.innerHTML = `
        <a-entity class="floor-rig" rotation="90 0 0">
          <a-entity contact-shadow="size: 1.1; opacity: 0.4"></a-entity>
          <a-entity id="model-${loc.id}" position="${ox} ${oy} ${-oTop}" rotation="0 ${ar.yawDeg || 0} 0"
                    exhibit-model="src: ${ar.model}; placeholder: ${ar.placeholder}; height: ${hUnits}; maxFootprint: ${footUnits}"></a-entity>
          <a-entity billboard-button="label: ${ar.enterLabel || "Enter"}; href: walk.html?loc=${encodeURIComponent(loc.id)}${printParam}; model: #model-${loc.id}${anchoredParams(ar.enterAt)}"></a-entity>
        </a-entity>`;
      anchor.addEventListener("targetFound", () => {
        showCaption(loc);
        const m = held.querySelector("[exhibit-model]");
        if (m && m.components["exhibit-model"]) ModelQueue.first(m.components["exhibit-model"]);
      });
      held.addEventListener("hold-released", () => hideCaption(loc));
      scene.appendChild(held);
    }
    document.body.appendChild(scene);

    // Taps and clicks on the Enter button. A-Frame's cursor misses a mouse click that isn't preceded by a mouse
    // move (laptop testing), so the button is also hit-tested here, against visible buttons only.
    scene.addEventListener("loaded", () => {
      const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
      scene.canvas.addEventListener("pointerup", (e) => {
        const r = scene.canvas.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, scene.camera);
        for (const el of scene.querySelectorAll("[billboard-button].clickable")) {
          const mesh = el.getObject3D("mesh");
          if (mesh && ray.intersectObject(mesh, true).length) { el.components["billboard-button"].activate(); return; }
        }
      });
    });
  }

  const caption = () => document.getElementById("caption");
  let captionFor = null;
  function showCaption(loc) {
    captionFor = loc.id;
    caption().innerHTML = `${loc.name}<small>${loc.subtitle || ""}</small>`;
    caption().classList.add("show");
  }
  // Only hide the caption if it still belongs to the model being let go: when the visitor moves to the next map,
  // the old model is released just after the new caption is shown.
  function hideCaption(loc) {
    if (captionFor !== loc.id) return;
    captionFor = null;
    caption().classList.remove("show");
  }

  /* ------------------------------------------------------------------ */
  /* start-up checks: say what went wrong instead of hanging on "Opening" */
  /* ------------------------------------------------------------------ */
  function fail(message) {
    const box = document.getElementById("ar-error");
    box.querySelector(".incut").textContent = message;
    box.classList.remove("hidden");
    document.getElementById("loading").classList.add("hidden");
  }

  async function start() {
    if (location.protocol === "file:") {
      return fail("This page was opened as a file, so the browser blocks the camera. Run a local server in the project folder (for example: npx serve .) and open the localhost address it prints.");
    }
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return fail("The camera only works over HTTPS or on localhost. Open the GitHub Pages address, or a localhost address on this computer.");
    }
    try {
      const r = await fetch(CFG.targetsFile, { method: "HEAD", cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
    } catch (e) {
      return fail(`Couldn't load the target file (${CFG.targetsFile}). Check it exists and the page is served from the project folder.`);
    }
    buildScene();
    const scene = document.querySelector("a-scene");
    scene.addEventListener("arError", () =>
      fail("The camera could not start. Allow camera access for this site (the camera icon in the address bar), and close any other app using the camera."));
    // Still on "Opening the camera" after 20 s: usually a permission prompt that was dismissed.
    setTimeout(() => {
      if (!document.getElementById("loading").classList.contains("hidden")) {
        fail("The camera is taking too long to start. Check that camera access is allowed for this site and that no other app (Zoom, Teams, the Camera app) is using it, then reload.");
      }
    }, 20000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
