// The detective's circuit board: models, wires, light, current and effects.
// All sizes are in metres, so the board is a real 50 × 34 cm board in AR.
import * as THREE from '../vendor/three/three.module.js';
import {tween, ease, wait} from './tween.js';
import * as TX from './textures.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const BOARD_W = 0.5, BOARD_D = 0.34, BOARD_T = 0.018;
const WIRE_R = 0.0032, WIRE_Y = 0.0042;
const GAP_HALF = 0.017;

export const PORT_POS = {
  'bat+': v3(0.097, 0.012, 0.105),
  'bat-': v3(-0.097, 0.012, 0.105),
  sw1: v3(0.19, 0.012, 0.052),
  sw2: v3(0.19, 0.012, -0.052),
  lampA: v3(0.05, 0.016, -0.105),
  lampB: v3(-0.05, 0.016, -0.105),
};

// Waypoints (x, z) between the two ends of each possible wire placement.
const ROUTES = {
  'w1:bat+>sw1': [[0.118, 0.113], [0.158, 0.12], [0.2, 0.1], [0.212, 0.068]],
  'w1:bat->sw1': [[-0.118, 0.116], [-0.122, 0.142], [-0.06, 0.153], [0.06, 0.153], [0.15, 0.146], [0.204, 0.112], [0.212, 0.068]],
  'w2:sw2>lampA': [[0.212, -0.066], [0.212, -0.104], [0.176, -0.137], [0.112, -0.143], [0.078, -0.122]],
  'w2:sw2>lampB': [[0.212, -0.066], [0.212, -0.104], [0.176, -0.14], [0.08, -0.152], [0.0, -0.154], [-0.062, -0.143], [-0.078, -0.122]],
  'w3:lampB>bat-': [[-0.078, -0.122], [-0.13, -0.142], [-0.188, -0.108], [-0.208, -0.03], [-0.198, 0.062], [-0.158, 0.108], [-0.12, 0.112]],
  'w3:lampA>bat-': [[0.07, -0.082], [0.032, -0.068], [-0.04, -0.068], [-0.1, -0.084], [-0.172, -0.075], [-0.205, -0.02], [-0.198, 0.062], [-0.158, 0.108], [-0.12, 0.112]],
  'w3:lampB>bat+': [[-0.078, -0.122], [-0.13, -0.142], [-0.188, -0.108], [-0.208, -0.03], [-0.202, 0.072], [-0.172, 0.142], [-0.08, 0.153], [0.06, 0.153], [0.116, 0.138], [0.118, 0.116]],
};
const WIRE_COLORS = {w1: 0xe5383b, w2: 0xf2b705, w3: 0x2f7de1};

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({color, roughness: 0.5, metalness: 0.05, ...extra});
}
const MAT = {};
function materials() {
  if (MAT.ready) return MAT;
  Object.assign(MAT, {
    ready: true,
    brass: std(0xd9a441, {metalness: 0.9, roughness: 0.28}),
    copper: std(0xd17b3f, {metalness: 0.9, roughness: 0.3}),
    steel: std(0xc8d0d8, {metalness: 0.9, roughness: 0.22}),
    plastic: std(0x23303f, {roughness: 0.55}),
    plasticLight: std(0x34475c, {roughness: 0.5}),
    red: std(0xe5383b, {roughness: 0.4}),
    edge: std(0x8a5a2b, {roughness: 0.7}),
  });
  return MAT;
}

function shadowAll(object, cast = true, receive = true) {
  object.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return object;
}

function roundedRect(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function sprite(texture, w, h, {additive = false, depthTest = true, opacity = 1} = {}) {
  const m = new THREE.SpriteMaterial({map: texture, transparent: true, depthWrite: false, depthTest, opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending});
  const s = new THREE.Sprite(m);
  s.scale.set(w, h, 1);
  return s;
}

function labelSprite(text, height = 0.022, opts = {}) {
  const {texture, aspect} = TX.labelTexture(text, opts);
  const s = sprite(texture, height * aspect, height, {depthTest: false});
  s.renderOrder = 20;
  s.center.set(0.5, 0);
  return s;
}

// Polyline helpers ---------------------------------------------------------
function polyLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += points[i].distanceTo(points[i - 1]);
  return total;
}
function resample(points, step = 0.004) {
  const out = [points[0].clone()];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], len = a.distanceTo(b);
    let d = step - carry;
    while (d <= len) { out.push(a.clone().lerp(b, d / len)); d += step; }
    carry = len - (d - step);
  }
  const last = points[points.length - 1];
  if (out[out.length - 1].distanceTo(last) > 1e-5) out.push(last.clone());
  return out;
}
function pointAtDistance(points, cumulative, distance) {
  if (distance <= 0) return points[0].clone();
  const total = cumulative[cumulative.length - 1];
  if (distance >= total) return points[points.length - 1].clone();
  let lo = 0, hi = cumulative.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cumulative[mid] < distance) lo = mid; else hi = mid; }
  const seg = cumulative[hi] - cumulative[lo] || 1;
  return points[lo].clone().lerp(points[hi], (distance - cumulative[lo]) / seg);
}
function cumulativeOf(points) {
  const c = [0];
  for (let i = 1; i < points.length; i++) c.push(c[i - 1] + points[i].distanceTo(points[i - 1]));
  return c;
}

export class Circuit {
  constructor() {
    materials();
    this.root = new THREE.Group(); this.root.name = 'detective-root';
    this.content = new THREE.Group(); this.content.position.y = BOARD_T; this.root.add(this.content);
    this.wires = {};
    this.state = null;
    this.lit = 0; this.litTarget = 0;
    this.markers = [];
    this.fxSparks = [];
    this.time = 0;
    this.selection = null;
    this.buildLights();
    this.buildBoard();
    this.buildBattery();
    this.buildSwitch();
    this.buildLamp();
    this.buildFx();
    this.buildPartLabels();
  }

  // ---------------------------------------------------------------- build
  buildLights() {
    const hemi = new THREE.HemisphereLight(0xf4f8ff, 0x5a4636, 1.25);
    this.root.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4e6, 2.1);
    sun.position.set(0.22, 0.75, 0.42);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const cam = sun.shadow.camera;
    cam.left = -0.36; cam.right = 0.36; cam.top = 0.36; cam.bottom = -0.36; cam.near = 0.1; cam.far = 1.6;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.0015; sun.shadow.radius = 3;
    this.root.add(sun); this.root.add(sun.target);
    this.sun = sun;
  }

  buildBoard() {
    const M = MAT;
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRect(BOARD_W, BOARD_D, 0.022), {depth: BOARD_T - 0.003, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 10}),
      M.edge);
    body.rotation.x = -Math.PI / 2; body.position.y = -BOARD_T + 0.0015;
    body.receiveShadow = true; body.castShadow = true;
    this.content.add(body);
    const topGeo = new THREE.ShapeGeometry(roundedRect(BOARD_W - 0.006, BOARD_D - 0.006, 0.02), 10);
    const pos = topGeo.attributes.position, uv = topGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + BOARD_W / 2) / BOARD_W, (pos.getY(i) + BOARD_D / 2) / BOARD_D);
    const top = new THREE.Mesh(topGeo, std(0xffffff, {map: TX.woodTexture(), roughness: 0.62}));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.0002; top.receiveShadow = true;
    this.content.add(top);
    this.boardTop = top;
    // Brass name plate and corner screws.
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.034), std(0xffffff, {map: TX.plateTexture('مختبر المحقّق'), metalness: 0.5, roughness: 0.35}));
    plate.rotation.x = -Math.PI / 2; plate.position.set(-0.17, 0.0009, 0.145);
    plate.receiveShadow = true;
    this.content.add(plate);
    for (const x of [-0.228, 0.228]) for (const z of [-0.148, 0.148]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.002, 16), M.steel);
      screw.position.set(x, 0.001, z); this.content.add(screw);
    }
    // Soft contact shadow so the board sits on a real table in AR.
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W * 1.35, BOARD_D * 1.5),
      new THREE.MeshBasicMaterial({map: TX.blobShadowTexture(), transparent: true, depthWrite: false}));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.0008; blob.renderOrder = -1;
    this.root.add(blob);
    this.blob = blob;
    // Light pool cast by the lamp on the board.
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.3),
      new THREE.MeshBasicMaterial({map: TX.glowTexture([[0, 'rgba(255,214,130,0.9)'], [0.45, 'rgba(255,180,80,0.35)'], [1, 'rgba(255,150,40,0)']]),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0}));
    pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.0012, -0.095);
    this.content.add(pool);
    this.pool = pool;
  }

  buildBattery() {
    const M = MAT;
    const holder = new THREE.Group(); holder.position.set(0, 0, 0.105);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.006, 0.05), M.plastic); base.position.y = 0.003; holder.add(base);
    const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.15, 32, 1, true, Math.PI * 0.62, Math.PI * 0.76), M.plasticLight);
    cradle.rotation.z = Math.PI / 2; cradle.position.y = 0.027; holder.add(cradle);
    for (const sx of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.034), M.brass); plate.position.set(sx * 0.078, 0.028, 0); holder.add(plate);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.014, 18), M.brass);
      screw.rotation.z = Math.PI / 2; screw.position.set(sx * 0.088, 0.012, 0); holder.add(screw);
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 6), M.steel);
      nut.rotation.z = Math.PI / 2; nut.position.set(sx * 0.094, 0.012, 0); holder.add(nut);
    }
    shadowAll(holder);
    this.content.add(holder);
    this.holder = holder;

    const battery = new THREE.Group();
    const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.13, 40), std(0xffffff, {map: TX.batteryTexture(), roughness: 0.35, metalness: 0.2}));
    cell.rotation.z = -Math.PI / 2; // +y (positive end) now points to +x
    battery.add(cell);
    const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.007, 24), M.steel);
    nub.rotation.z = -Math.PI / 2; nub.position.x = 0.0685; battery.add(nub);
    const negCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.002, 32), M.steel);
    negCap.rotation.z = -Math.PI / 2; negCap.position.x = -0.0655; battery.add(negCap);
    shadowAll(battery);
    this.battery = battery;
    this.batteryHome = {position: v3(0, 0.027 + BOARD_T, 0.105), rotation: new THREE.Euler(0, 0, 0)};
    this.batteryLoose = {position: v3(0.315, 0.021, 0.07), rotation: new THREE.Euler(0, 0.55, 0)};
    this.root.add(battery);
    battery.position.copy(this.batteryHome.position);

    const plus = sprite(TX.badgeTexture('+', '#e5383b'), 0.03, 0.03, {depthTest: false});
    plus.position.set(0.075, 0.08, 0.105); plus.renderOrder = 15;
    const minus = sprite(TX.badgeTexture('−', '#2f7de1'), 0.03, 0.03, {depthTest: false});
    minus.position.set(-0.075, 0.08, 0.105); minus.renderOrder = 15;
    this.content.add(plus, minus);
    this.badges = {plus, minus};
  }

  buildSwitch() {
    const M = MAT;
    const sw = new THREE.Group(); sw.position.set(0.172, 0, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.01, 0.142), M.plastic); base.position.y = 0.005; sw.add(base);
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.002, 0.11), M.plasticLight); inset.position.y = 0.011; sw.add(inset);
    for (const z of [0.052, -0.052]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.018, 20), M.brass); post.position.set(0, 0.019, z); sw.add(post);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.012, 16), M.brass);
      screw.rotation.z = Math.PI / 2; screw.position.set(0.012, 0.012, z); sw.add(screw);
    }
    // Contact clip (two jaws) at the far post.
    for (const x of [-0.0045, 0.0045]) {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.016, 0.014), M.brass); jaw.position.set(x, 0.033, -0.052); sw.add(jaw);
    }
    const pivot = new THREE.Group(); pivot.position.set(0, 0.03, 0.052); sw.add(pivot);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0035, 0.108), M.copper); blade.position.set(0, 0, -0.054); pivot.add(blade);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.016, 16), M.steel); hinge.rotation.z = Math.PI / 2; pivot.add(hinge);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.02, 12), M.steel); stem.position.set(0, 0.01, -0.1); pivot.add(stem);
    const knob = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.012, 6, 16), M.red); knob.position.set(0, 0.026, -0.1); pivot.add(knob);
    shadowAll(sw);
    this.content.add(sw);
    this.switchGroup = sw;
    this.switchPivot = pivot;
    this.switchAngle = 0;
  }

  buildLamp() {
    const M = MAT;
    const lamp = new THREE.Group(); lamp.position.set(0, 0, -0.105);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.013, 0.05), M.plastic); base.position.y = 0.0065; lamp.add(base);
    for (const x of [0.05, -0.05]) {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.004, 20), M.brass); head.position.set(x, 0.0148, 0); lamp.add(head);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.0008, 0.0014), std(0x5c4210)); slot.position.set(x, 0.0172, 0); lamp.add(slot);
    }
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.018, 0.02, 32), M.steel); socket.position.y = 0.023; lamp.add(socket);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0168, 0.0012, 8, 32), M.steel);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.018 + i * 0.0045; lamp.add(ring);
    }
    // Bulb glass via lathe.
    const profile = [[0.0128, 0], [0.0136, 0.006], [0.0142, 0.012], [0.019, 0.02], [0.0262, 0.03], [0.0298, 0.041], [0.029, 0.052], [0.0245, 0.061], [0.0155, 0.0675], [0.0, 0.0705]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const glassMat = new THREE.MeshStandardMaterial({color: 0xeef7ff, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.32,
      emissive: 0xffc35a, emissiveIntensity: 0, depthWrite: false, side: THREE.DoubleSide});
    const glass = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), glassMat);
    glass.position.y = 0.032; glass.renderOrder = 5; lamp.add(glass);
    this.glassMat = glassMat;
    // Filament: two supports and a coil.
    const filMat = new THREE.MeshStandardMaterial({color: 0x6b5a4a, emissive: 0xffb02e, emissiveIntensity: 0, metalness: 0.6, roughness: 0.4});
    this.filMat = filMat;
    const tube = (pts, r) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 6), filMat);
    lamp.add(tube([v3(0.005, 0.033, 0), v3(0.007, 0.05, 0), v3(0.0095, 0.068, 0)], 0.0006));
    lamp.add(tube([v3(-0.005, 0.033, 0), v3(-0.007, 0.05, 0), v3(-0.0095, 0.068, 0)], 0.0006));
    const coil = [];
    for (let i = 0; i <= 120; i++) { const u = i / 120; coil.push(v3(-0.0095 + 0.019 * u, 0.0695 + 0.0017 * Math.cos(u * Math.PI * 16), 0.0017 * Math.sin(u * Math.PI * 16))); }
    lamp.add(tube(coil, 0.0007));
    shadowAll(lamp);
    glass.castShadow = false;
    this.content.add(lamp);
    this.lampGroup = lamp;
    // Glow sprites and the bulb's light.
    const center = v3(0, 0.07, -0.105);
    this.glowCore = sprite(TX.glowTexture(), 0.12, 0.12, {additive: true}); this.glowCore.position.copy(center);
    this.glowHalo = sprite(TX.glowTexture([[0, 'rgba(255,230,160,0.55)'], [0.35, 'rgba(255,190,90,0.22)'], [1, 'rgba(255,160,60,0)']]), 0.5, 0.5, {additive: true});
    this.glowHalo.position.copy(center);
    this.glowCore.material.opacity = 0; this.glowHalo.material.opacity = 0;
    this.glowCore.renderOrder = 6; this.glowHalo.renderOrder = 6;
    this.content.add(this.glowCore, this.glowHalo);
    this.bulbLight = new THREE.PointLight(0xffb85c, 0, 0.9, 2);
    this.bulbLight.position.copy(center);
    this.content.add(this.bulbLight);
  }

  buildFx() {
    this.dotTex = TX.dotTexture();
    // Current particles (closed circuit).
    this.current = [];
    const curMat = new THREE.SpriteMaterial({map: this.dotTex, color: 0x7ff5ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending});
    for (let i = 0; i < 46; i++) {
      const s = new THREE.Sprite(curMat); s.scale.setScalar(0.011); s.visible = false; s.renderOrder = 8;
      this.content.add(s); this.current.push(s);
    }
    this.currentMat = curMat;
    // Probe particles.
    this.probe = [];
    const probeMat = new THREE.SpriteMaterial({map: this.dotTex, color: 0x0a9bff, transparent: true, depthWrite: false, depthTest: false});
    const probeCore = new THREE.SpriteMaterial({map: this.dotTex, color: 0xffffff, transparent: true, depthWrite: false, depthTest: false});
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(probeMat); s.scale.setScalar(0.02); s.visible = false; s.renderOrder = 18;
      const core = new THREE.Sprite(probeCore); core.scale.setScalar(0.45); core.renderOrder = 19; s.add(core);
      this.content.add(s); this.probe.push(s);
    }
    this.probeState = null;
    // Spark pool.
    const sparkMat = new THREE.SpriteMaterial({map: this.dotTex, color: 0xffe08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, depthTest: false});
    this.sparks = [];
    for (let i = 0; i < 70; i++) {
      const s = new THREE.Sprite(sparkMat.clone()); s.visible = false; s.renderOrder = 19;
      this.content.add(s); this.sparks.push({sprite: s, life: 0, vel: v3(0, 0, 0)});
    }
    // Scanner sweep used when a new case arrives.
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W * 1.08, 0.06),
      new THREE.MeshBasicMaterial({map: TX.glowTexture([[0, 'rgba(120,255,240,0.95)'], [0.5, 'rgba(60,220,255,0.35)'], [1, 'rgba(60,200,255,0)']]),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0}));
    scan.rotation.x = -Math.PI / 2; scan.position.y = 0.03; scan.renderOrder = 9;
    this.content.add(scan);
    this.scan = scan;
    // Trace tube (warm-up).
    this.traceMesh = null;
    this.traceHead = sprite(TX.glowTexture([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(120,255,240,0.9)'], [1, 'rgba(60,220,255,0)']]), 0.04, 0.04, {additive: true, depthTest: false});
    this.traceHead.visible = false; this.traceHead.renderOrder = 21;
    this.content.add(this.traceHead);
  }

  buildPartLabels() {
    const mk = (text, x, y, z) => { const s = labelSprite(text, 0.019); s.position.set(x, y, z); s.material.opacity = 0; s.visible = false; this.content.add(s); return s; };
    this.partLabels = [
      mk('البطارية', 0, 0.004, 0.152),
      mk('المفتاح', 0.172, 0.064, -0.03),
      mk('المصباح', 0, 0.118, -0.105),
      mk('السلك', -0.212, 0.03, 0.0),
    ];
  }

  setPartLabels(visible) {
    for (const [i, s] of this.partLabels.entries()) {
      const from = s.material.opacity, to = visible ? 1 : 0;
      if (visible) s.visible = true;
      tween(350, k => { s.material.opacity = from + (to - from) * k; }, ease.outCubic, visible ? i * 90 : 0)
        .then(() => { if (!visible) s.visible = false; });
    }
  }

  // ----------------------------------------------------------- wires
  portPoint(port, wireId, state) {
    const p = PORT_POS[port].clone();
    // When two wire ends share one port, offset the later one so both are visible.
    const owners = Object.entries(state.wires).filter(([, w]) => w.a === port || w.b === port).map(([id]) => id).sort();
    if (owners.length > 1 && owners.indexOf(wireId) > 0) { p.y += 0.005; p.z += port.startsWith('bat') ? -0.008 : 0.008; }
    return p;
  }

  routePoints(id, wire, state) {
    const key = `${id}:${wire.a}>${wire.b}`;
    const route = ROUTES[key];
    if (!route) throw new Error('No route for ' + key);
    const a = this.portPoint(wire.a, id, state), b = this.portPoint(wire.b, id, state);
    return [a, ...route.map(([x, z]) => v3(x, WIRE_Y, z)), b];
  }

  // Sample the smooth wire into evenly spaced points (board-local).
  wireSamples(controlPoints) {
    const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'centripetal');
    const len = curve.getLength();
    return curve.getSpacedPoints(Math.max(24, Math.round(len / 0.003)));
  }

  buildWireMeshes(id, samples, gapT, gapScale = 1) {
    const group = new THREE.Group(); group.name = 'wire-' + id;
    const color = WIRE_COLORS[id];
    const insMat = std(color, {roughness: 0.38, emissive: color, emissiveIntensity: 0});
    const tipMat = MAT.copper;
    const cumulative = cumulativeOf(samples), total = cumulative[cumulative.length - 1];
    const slice = (d0, d1) => {
      const pts = [];
      const n = Math.max(2, Math.ceil((d1 - d0) / 0.003));
      for (let i = 0; i <= n; i++) pts.push(pointAtDistance(samples, cumulative, d0 + (d1 - d0) * i / n));
      return pts;
    };
    const tube = (pts, radius, mat) => {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(4, pts.length), radius, 10, false), mat);
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      return m;
    };
    const TIP = 0.007;
    const pieces = [];
    if (gapT == null) {
      pieces.push([0, total]);
    } else {
      const c = gapT * total, h = GAP_HALF * gapScale;
      pieces.push([0, c - h], [c + h, total]);
    }
    const insulation = [];
    for (const [d0, d1] of pieces) {
      const pts = slice(d0 + TIP, d1 - TIP);
      if (gapT != null) {
        // Curl the cut ends upward a little, like a real snapped wire.
        const lift = 0.006 * gapScale;
        const atGapEnd = d1 < total - 1e-6, atGapStart = d0 > 1e-6;
        const n = pts.length;
        for (let i = 0; i < n; i++) {
          const fromEnd = (n - 1 - i) / Math.max(1, n - 1), fromStart = i / Math.max(1, n - 1);
          if (atGapEnd) pts[i].y += lift * Math.pow(Math.max(0, 1 - fromEnd * 6), 2);
          if (atGapStart) pts[i].y += lift * Math.pow(Math.max(0, 1 - fromStart * 6), 2);
        }
      }
      insulation.push(tube(pts, WIRE_R, insMat));
      const startTip = slice(d0, d0 + TIP + 0.0005), endTip = slice(d1 - TIP - 0.0005, d1);
      if (gapT != null && d0 > 1e-6) startTip.forEach(p => { p.y += 0.006 * gapScale; });
      if (gapT != null && d1 < total - 1e-6) endTip.forEach(p => { p.y += 0.006 * gapScale; });
      tube(startTip, WIRE_R * 0.62, tipMat);
      tube(endTip, WIRE_R * 0.62, tipMat);
    }
    return {group, insMat, insulation, samples, cumulative, total};
  }

  disposeGroup(group) {
    group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    group.removeFromParent();
  }

  buildWire(id, state, override = null) {
    const wire = state.wires[id];
    const control = override || this.routePoints(id, wire, state);
    const samples = this.wireSamples(control);
    const old = this.wires[id];
    if (old) this.disposeGroup(old.group);
    const built = this.buildWireMeshes(id, samples, wire.gap);
    built.control = control;
    built.id = id;
    if (old?.sleeve) { built.sleeve = old.sleeve; built.group.add(old.sleeve); }
    this.content.add(built.group);
    this.wires[id] = built;
    return built;
  }

  // ----------------------------------------------------------- state
  setState(state) {
    this.state = JSON.parse(JSON.stringify(state));
    for (const id of Object.keys(this.wires)) { if (this.wires[id].sleeve) this.wires[id].sleeve = null; }
    for (const id of ['w1', 'w2', 'w3']) this.buildWire(id, this.state);
    this.switchAngle = state.switchClosed ? 0 : 1.0;
    this.switchPivot.rotation.x = this.switchAngle;
    const home = state.battery ? this.batteryHome : this.batteryLoose;
    this.battery.position.copy(home.position); this.battery.rotation.copy(home.rotation);
    this.clearMarkers();
    this.setSelection(null);
  }

  setLit(on, instant = false) {
    this.litTarget = on ? 1 : 0;
    if (instant) this.lit = this.litTarget;
    if (on) this.buildCurrentPath();
  }

  // Full loop for the current animation, board-local, from + around to −.
  loopSegments(state = this.state) {
    const segs = [];
    const w = id => this.wires[id].samples;
    const sw = this.switchGroup.position;
    segs.push({name: 'w1', pts: w('w1')});
    segs.push({name: 'switch', pts: resample([PORT_POS.sw1.clone(), v3(sw.x, 0.031, 0.052), v3(sw.x, 0.031, -0.052), PORT_POS.sw2.clone()])});
    segs.push({name: 'w2', pts: w('w2')});
    const L = this.lampGroup.position;
    const lampPath = [PORT_POS.lampA.clone(), v3(0.03, 0.016, L.z), v3(0.005, 0.034 , L.z), v3(0.0095, 0.068, L.z), v3(-0.0095, 0.068, L.z), v3(-0.005, 0.034, L.z), v3(-0.03, 0.016, L.z), PORT_POS.lampB.clone()];
    segs.push({name: 'lamp', pts: resample(lampPath)});
    segs.push({name: 'w3', pts: w('w3')});
    void state;
    return segs;
  }

  buildCurrentPath() {
    const segs = this.loopSegments();
    const pts = [];
    for (const s of segs) for (const p of s.pts) { if (!pts.length || pts[pts.length - 1].distanceTo(p) > 1e-4) pts.push(p); }
    this.currentPath = {pts, cum: cumulativeOf(pts)};
  }

  // ----------------------------------------------------------- targets for picking
  targets(phase = 'locate', extra = {}) {
    const list = [];
    const add = (id, pts, radius, prio = 0, polyline = false) => list.push({id, pts, radius, prio, polyline});
    const s = this.state;
    const sw = this.switchGroup.position;
    add('switch', [v3(sw.x, 0.03, 0.03), v3(sw.x, 0.03, -0.02), v3(sw.x, 0.03, -0.05), this.switchKnobPos()], 0.018, 3);
    if (s.battery) add('battery', [v3(0, 0.027, 0.105), v3(0.045, 0.027, 0.105), v3(-0.045, 0.027, 0.105)], 0.022, 2);
    else {
      add('holder', [v3(0, 0.02, 0.105), v3(0.04, 0.02, 0.105), v3(-0.04, 0.02, 0.105)], 0.025, 3);
      add('looseBattery', [this.content.worldToLocal(this.battery.getWorldPosition(v3(0, 0, 0)))], 0.03, 4);
    }
    for (const port of ['bat+', 'bat-', 'lampA', 'lampB']) add(port, [PORT_POS[port].clone()], 0.012, 6);
    add('lamp', [v3(0, 0.072, -0.105), v3(0, 0.05, -0.105), v3(0, 0.024, -0.105)], 0.03, 2);
    for (const id of ['w1', 'w2', 'w3']) {
      const wire = this.wires[id];
      const pts = wire.samples.filter((_, i) => i % 3 === 0);
      add(`wire:${id}`, pts, 0.005, 0, true);
      if (s.wires[id].gap != null) {
        add(`gap:${id}`, [pointAtDistance(wire.samples, wire.cumulative, s.wires[id].gap * wire.total)], 0.02, 9);
      }
    }
    if (phase === 'fix' && extra.endId) {
      const [, wid, end] = extra.endId.split(':');
      add(extra.endId, [this.portPoint(s.wires[wid][end], wid, s)], 0.014, 12);
    }
    return list;
  }

  switchKnobPos() {
    const p = v3(0, 0.026, -0.1);
    p.applyEuler(new THREE.Euler(this.switchAngle, 0, 0));
    return p.add(v3(this.switchGroup.position.x, 0.03, 0.052));
  }

  // Board-local position used for markers.
  faultPosition(fault) {
    const s = this.state;
    if (fault.kind === 'switch') return v3(this.switchGroup.position.x, 0.012, 0);
    if (fault.kind === 'gap') {
      const w = this.wires[fault.wire];
      return pointAtDistance(w.samples, w.cumulative, s.wires[fault.wire].gap * w.total);
    }
    if (fault.kind === 'lamp' || fault.kind === 'pole') return PORT_POS[fault.empty].clone();
    if (fault.kind === 'source') return v3(0, 0.012, 0.105);
    return v3(0, 0, 0);
  }

  // ----------------------------------------------------------- markers
  addMarker(position, {color = 0xff4d5e, radius = 0.024, label = null, labelColor = '#ff4d5e', name = 'marker'} = {}) {
    const g = new THREE.Group(); g.position.copy(position); g.name = name;
    const ringMat = new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false});
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.0022, 10, 48), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.renderOrder = 16; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.0012, 8, 48), ringMat.clone());
    ring2.rotation.x = -Math.PI / 2; ring2.renderOrder = 16; g.add(ring2);
    let text = null;
    if (label) {
      text = labelSprite(label, 0.02, {bg: 'rgba(255,255,255,0.95)', fg: '#16202c', accent: labelColor});
      text.position.y = Math.max(0.05, radius + 0.03); g.add(text);
    }
    this.content.add(g);
    const marker = {group: g, ring, ring2, text, born: this.time, color};
    this.markers.push(marker);
    g.scale.setScalar(0.01);
    tween(420, k => g.scale.setScalar(Math.max(0.01, k)), ease.outBack);
    return marker;
  }

  async setMarkerFixed(marker, label = 'تم الإصلاح') {
    if (!marker) return;
    marker.ring.material.color.set(0x3ddc84); marker.ring2.material.color.set(0x3ddc84);
    if (marker.text) { marker.group.remove(marker.text); marker.text.material.map.dispose(); }
    marker.text = labelSprite(label, 0.02, {bg: 'rgba(255,255,255,0.95)', fg: '#16202c', accent: '#3ddc84'});
    marker.text.position.y = 0.05; marker.group.add(marker.text);
    await wait(1400);
    await tween(400, k => { marker.group.scale.setScalar(Math.max(0.01, 1 - k)); }, ease.inCubic);
    this.removeMarker(marker);
  }

  removeMarker(marker) {
    marker.group.traverse(o => { o.geometry?.dispose(); if (o.material?.map) o.material.map.dispose(); });
    marker.group.removeFromParent();
    this.markers = this.markers.filter(m => m !== marker);
  }

  clearMarkers() { for (const m of [...this.markers]) this.removeMarker(m); }

  // Highlight a movable wire end (fix step for lamp/pole faults).
  setSelection(sel) {
    if (this.selectionMarker) { this.removeMarker(this.selectionMarker); this.selectionMarker = null; }
    if (this.targetMarker) { this.removeMarker(this.targetMarker); this.targetMarker = null; }
    for (const w of Object.values(this.wires)) w.insMat.emissiveIntensity = 0;
    this.selection = sel;
    if (!sel) return;
    const wire = this.wires[sel.wire];
    if (wire) wire.insMat.emissiveIntensity = 0.001; // pulsed in update()
    const endPort = this.state.wires[sel.wire][sel.end];
    this.selectionMarker = this.addMarker(this.portPoint(endPort, sel.wire, this.state), {color: 0x4ff0ff, radius: 0.014, name: 'selection'});
    if (sel.lifted && sel.targetPort) {
      this.targetMarker = this.addMarker(PORT_POS[sel.targetPort].clone(), {color: 0x3ddc84, radius: 0.016, label: 'هنا؟', labelColor: '#3ddc84', name: 'target'});
    }
  }

  // ----------------------------------------------------------- animations
  async assemble(first = true) {
    const parts = [this.holder, this.switchGroup, this.lampGroup];
    if (first) {
      this.content.scale.set(1, 0.001, 1);
      parts.forEach(p => { p.userData.y0 ??= p.position.y; p.position.y = p.userData.y0 + 0.2; p.scale.setScalar(0.001); });
      this.battery.visible = false;
      Object.values(this.wires).forEach(w => w.group.scale.setScalar(0.001));
      await tween(380, k => this.content.scale.set(1, Math.max(0.001, k), 1), ease.outBack);
      const drops = parts.map((p, i) => tween(520, k => {
        p.position.y = p.userData.y0 + 0.2 * (1 - k); p.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.4)));
      }, ease.outBounce, i * 130));
      await Promise.all(drops);
      this.battery.visible = true;
      const bp = this.battery.position.clone();
      await tween(420, k => { this.battery.position.set(bp.x, bp.y + 0.15 * (1 - k), bp.z); }, ease.outBounce);
      await Promise.all(Object.values(this.wires).map((w, i) => tween(320, k => w.group.scale.setScalar(Math.max(0.001, k)), ease.outBack, i * 110)));
    }
  }

  async scanSwap(applyState) {
    const s = this.scan;
    s.material.opacity = 0.9;
    let swapped = false;
    await tween(1100, k => {
      s.position.z = 0.2 - 0.4 * k;
      s.material.opacity = 0.9 * Math.sin(Math.PI * k);
      if (!swapped && k > 0.5) { swapped = true; applyState(); }
    }, ease.inOutCubic);
    s.material.opacity = 0;
  }

  async animateSwitch(closed) {
    const from = this.switchAngle, to = closed ? 0 : 1.0;
    await tween(closed ? 380 : 300, k => { this.switchAngle = from + (to - from) * k; this.switchPivot.rotation.x = this.switchAngle; },
      closed ? ease.outBounce : ease.outCubic);
    this.state.switchClosed = closed;
    if (closed) this.burst(v3(this.switchGroup.position.x, 0.032, -0.052), 18, 0xfff1a8);
  }

  async animateGapFix(wireId) {
    const w = this.state.wires[wireId];
    const gapT = w.gap;
    const wire = this.wires[wireId];
    const center = pointAtDistance(wire.samples, wire.cumulative, gapT * wire.total);
    const samples = wire.samples;
    await tween(520, k => {
      const scale = 1 - k;
      const rebuilt = this.buildWireMeshes(wireId, samples, scale > 0.02 ? gapT : null, scale);
      this.disposeGroup(this.wires[wireId].group);
      rebuilt.control = wire.control; rebuilt.id = wireId;
      this.content.add(rebuilt.group);
      this.wires[wireId] = rebuilt;
    }, ease.inOutCubic);
    w.gap = null;
    this.buildWire(wireId, this.state, wire.control);
    // Repair sleeve (heat-shrink connector) left at the joint.
    const built = this.wires[wireId];
    const idx = Math.round(gapT * (built.samples.length - 1));
    const a = built.samples[Math.max(0, idx - 2)], b = built.samples[Math.min(built.samples.length - 1, idx + 2)];
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(WIRE_R * 1.75, WIRE_R * 1.75, 0.022, 18), std(0x2b2b2b, {roughness: 0.6}));
    sleeve.position.copy(center); sleeve.position.y = WIRE_Y + 0.0005;
    sleeve.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize());
    sleeve.castShadow = true;
    built.group.add(sleeve); built.sleeve = sleeve;
    sleeve.scale.setScalar(0.01);
    this.burst(center.clone().setY(0.012), 26, 0xffe08a);
    await tween(300, k => sleeve.scale.setScalar(Math.max(0.01, k)), ease.outBack);
  }

  async animateRewire(wireId, end, toPort) {
    const oldControl = this.wires[wireId].control;
    const newState = JSON.parse(JSON.stringify(this.state));
    newState.wires[wireId][end] = toPort;
    const newControl = this.routePoints(wireId, newState.wires[wireId], newState);
    const N = 48;
    const sampleCurve = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(N - 1);
    const A = sampleCurve(oldControl), B = sampleCurve(newControl);
    const movingAtEnd = end === 'b';
    this.state = newState;
    await tween(820, k => {
      const pts = [];
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const weight = movingAtEnd ? Math.pow(u, 1.6) : Math.pow(1 - u, 1.6);
        const p = A[i].clone().lerp(B[i], k);
        p.y += 0.06 * Math.sin(Math.PI * k) * weight;
        pts.push(p);
      }
      const old = this.wires[wireId];
      const rebuilt = this.buildWireMeshes(wireId, this.wireSamples(pts), null);
      rebuilt.insMat.emissive.set(WIRE_COLORS[wireId]); rebuilt.insMat.emissiveIntensity = 0.25 * Math.sin(Math.PI * k);
      this.disposeGroup(old.group);
      rebuilt.control = pts; rebuilt.id = wireId;
      this.content.add(rebuilt.group);
      this.wires[wireId] = rebuilt;
    }, ease.inOutCubic);
    // Other wires may have shifted offsets now that the port is no longer shared.
    for (const id of ['w1', 'w2', 'w3']) this.buildWire(id, this.state);
    this.burst(PORT_POS[toPort].clone().setY(0.02), 22, 0xb5fffb);
  }

  async animateBatteryIn() {
    const from = this.battery.position.clone(), to = this.batteryHome.position.clone();
    const r0 = this.battery.rotation.y;
    await tween(900, k => {
      this.battery.position.lerpVectors(from, to, k);
      this.battery.position.y += 0.12 * Math.sin(Math.PI * k);
      this.battery.rotation.y = r0 * (1 - k);
      this.battery.rotation.x = Math.sin(Math.PI * k) * 0.6;
    }, ease.inOutCubic);
    this.battery.rotation.set(0, 0, 0);
    this.state.battery = true;
    this.burst(v3(0, 0.03, 0.105), 24, 0xfff1a8);
  }

  burst(localPos, count = 20, color = 0xffe08a) {
    let made = 0;
    for (const sp of this.sparks) {
      if (sp.life > 0) continue;
      sp.life = 0.45 + Math.random() * 0.45; sp.max = sp.life;
      sp.sprite.position.copy(localPos);
      sp.vel.set((Math.random() - 0.5) * 0.5, 0.15 + Math.random() * 0.45, (Math.random() - 0.5) * 0.5);
      sp.sprite.material.color.set(color);
      sp.sprite.visible = true;
      if (++made >= count) break;
    }
  }

  // Current probe: particles run from + and stop where the path breaks.
  runProbe(stop) {
    this.probeState = {t: 0, ...stop};
  }

  probeStop() {
    // Walk the loop in order and return where the current is blocked.
    const s = this.state;
    const marker = (kind, pos) => ({kind, marker: pos});
    if (!s.battery) return {pts: [], ...marker('source', v3(0, 0.012, 0.105))};
    const segs = this.loopSegments();
    const path = [];
    const push = pts => pts.forEach(p => path.push(p));
    const gapCut = id => {
      const w = this.wires[id], gap = s.wires[id].gap;
      if (gap == null) return null;
      const cut = gap * w.total - GAP_HALF;
      return {pts: w.samples.filter((_, i) => w.cumulative[i] <= cut), at: pointAtDistance(w.samples, w.cumulative, gap * w.total)};
    };
    if (s.wires.w1.a !== 'bat+') return {pts: [], ...marker('pole', PORT_POS['bat+'].clone())};
    let g = gapCut('w1'); if (g) { push(g.pts); return {pts: path, ...marker('gap', g.at)}; }
    push(segs[0].pts);
    if (!s.switchClosed) return {pts: path, ...marker('switch', v3(this.switchGroup.position.x, 0.012, 0))};
    push(segs[1].pts);
    g = gapCut('w2'); if (g) { push(g.pts); return {pts: path, ...marker('gap', g.at)}; }
    push(segs[2].pts);
    const arrived = s.wires.w2.b;
    const other = arrived === 'lampA' ? 'lampB' : 'lampA';
    if (s.wires.w3.a === arrived) return {pts: path, ...marker('lamp', PORT_POS[other].clone())};
    push(segs[3].pts);
    g = gapCut('w3'); if (g) { push(g.pts); return {pts: path, ...marker('gap', g.at)}; }
    push(segs[4].pts);
    if (s.wires.w3.b !== 'bat-') return {pts: path, ...marker('pole', PORT_POS['bat-'].clone())};
    return {pts: path, kind: 'none', marker: null};
  }

  // ----------------------------------------------------------- tracing (warm-up)
  setupTrace() {
    const segs = this.loopSegments();
    const raw = [];
    const marks = {};
    for (const s of segs) {
      if (s.name === 'switch') marks.switch = raw.length;
      if (s.name === 'lamp') marks.lampIn = raw.length;
      for (const p of s.pts) raw.push(p.clone().add(v3(0, 0.002, 0)));
      if (s.name === 'lamp') marks.lampOut = raw.length - 1;
    }
    const pts = raw;
    const cum = cumulativeOf(pts);
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.0);
    const segments = Math.min(900, pts.length * 2);
    const geo = new THREE.TubeGeometry(curve, segments, 0.0062, 8, false);
    const mat = new THREE.MeshBasicMaterial({color: 0x19d3f0, transparent: true, opacity: 0.82, depthWrite: false});
    if (this.traceMesh) this.disposeGroup(this.traceMesh);
    this.traceMesh = new THREE.Mesh(geo, mat); this.traceMesh.renderOrder = 12;
    geo.setDrawRange(0, 0);
    this.content.add(this.traceMesh);
    this.trace = {pts, cum, total: cum[cum.length - 1], segments, radial: 8, progress: 0,
      marks: {start: 0, switch: cum[marks.switch], lampIn: cum[marks.lampIn], lampOut: cum[marks.lampOut], end: cum[cum.length - 1]}};
    this.traceHead.visible = true;
    this.traceHead.position.copy(pts[0]);
    return this.trace;
  }

  setTraceProgress(distance) {
    const t = this.trace; if (!t) return;
    t.progress = Math.max(t.progress, Math.min(t.total, distance));
    const frac = t.progress / t.total;
    const count = Math.floor(frac * t.segments) * t.radial * 6;
    this.traceMesh.geometry.setDrawRange(0, count);
    this.traceHead.position.copy(pointAtDistance(t.pts, t.cum, t.progress));
  }

  endTrace() {
    if (this.traceMesh) {
      const m = this.traceMesh;
      tween(600, k => { m.material.opacity = 0.82 * (1 - k); }).then(() => { this.disposeGroup(m); });
      this.traceMesh = null;
    }
    this.traceHead.visible = false;
    this.trace = null;
  }

  // ----------------------------------------------------------- per frame
  update(dt) {
    this.time += dt;
    const t = this.time;
    // Lamp brightness eases toward the target with a small ignition flicker.
    const speed = this.litTarget > this.lit ? 3.2 : 5;
    this.lit += Math.sign(this.litTarget - this.lit) * Math.min(Math.abs(this.litTarget - this.lit), dt * speed);
    const flicker = this.lit > 0 && this.lit < 1 ? 0.75 + 0.25 * Math.sin(t * 60) : 1 + 0.025 * Math.sin(t * 13) + 0.015 * Math.sin(t * 31);
    const L = this.lit * flicker;
    this.filMat.emissiveIntensity = 5 * L;
    this.glassMat.emissiveIntensity = 0.9 * L;
    this.glassMat.opacity = 0.32 + 0.4 * L;
    this.glowCore.material.opacity = Math.min(0.92, 0.95 * L);
    this.glowHalo.material.opacity = 0.62 * L;
    const gs = 0.075 + 0.02 * L;
    this.glowCore.scale.set(gs, gs, 1);
    this.glowHalo.scale.set(0.34 + 0.18 * L, 0.34 + 0.18 * L, 1);
    this.bulbLight.intensity = 0.09 * L;
    this.pool.material.opacity = 0.75 * L;

    // Current particles.
    const showCurrent = this.lit > 0.6 && this.currentPath;
    if (showCurrent) {
      const {pts, cum} = this.currentPath; const total = cum[cum.length - 1];
      const n = this.current.length;
      for (let i = 0; i < n; i++) {
        const d = ((t * 0.075 + (i / n)) % 1) * total;
        const s = this.current[i];
        s.visible = true;
        s.position.copy(pointAtDistance(pts, cum, d));
        s.position.y += 0.0045;
        const pulse = 0.9 + 0.2 * Math.sin(t * 8 + i);
        s.scale.setScalar(0.0105 * pulse);
      }
      this.currentMat.opacity = Math.min(1, (this.lit - 0.6) * 2.5);
    } else {
      for (const s of this.current) s.visible = false;
    }

    // Probe animation.
    const p = this.probeState;
    if (p) {
      p.t += dt;
      const pts = p.pts;
      const cum = pts.length > 1 ? cumulativeOf(pts) : [0];
      const total = cum[cum.length - 1] || 0;
      const travel = Math.min(1.8, 0.4 + total * 4.5);
      for (let i = 0; i < this.probe.length; i++) {
        const s = this.probe[i];
        const start = i * 0.11;
        const local = (p.t - start) / travel;
        if (local < 0 || !pts.length || p.t > travel + 2.6) { s.visible = false; continue; }
        s.visible = true;
        const k = Math.min(1, local);
        s.position.copy(pointAtDistance(pts, cum, total * (1 - Math.pow(1 - k, 2)) - i * 0.0012 * k));
        s.position.y += 0.006;
        if (k >= 1) { s.position.x += (Math.random() - 0.5) * 0.004; s.position.z += (Math.random() - 0.5) * 0.004; }
        s.scale.setScalar(0.02 * (0.85 + 0.25 * Math.sin(p.t * 20 + i)));
      }
      if (p.marker && p.t > travel && !p.sparked) {
        p.sparked = true;
        this.burst(p.marker.clone().setY(0.015), 30, 0xff7a6b);
        p.onStop?.();
      }
      if (p.marker && p.t > travel && p.t < travel + 2.4 && Math.random() < dt * 10) this.burst(p.marker.clone().setY(0.012), 3, 0xffb36b);
      if (p.t > travel + 2.8) { this.probeState = null; for (const s of this.probe) s.visible = false; }
    }

    // Sparks.
    for (const sp of this.sparks) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      sp.vel.y -= 1.2 * dt;
      sp.sprite.position.addScaledVector(sp.vel, dt * 0.35);
      const k = Math.max(0, sp.life / sp.max);
      sp.sprite.material.opacity = k;
      sp.sprite.scale.setScalar(0.006 + 0.008 * k);
      if (sp.life <= 0) sp.sprite.visible = false;
    }

    // Markers pulse.
    for (const m of this.markers) {
      const k = (t - m.born) * 1.6;
      const s2 = 1 + (k % 1) * 0.9;
      m.ring2.scale.setScalar(s2);
      m.ring2.material.opacity = 0.8 * (1 - (k % 1));
      m.ring.material.opacity = 0.75 + 0.25 * Math.sin(t * 6);
    }
    if (this.selection) {
      const w = this.wires[this.selection.wire];
      if (w) { w.insMat.emissive.set(0x6ff7ff); w.insMat.emissiveIntensity = 0.35 + 0.3 * Math.sin(t * 7); }
    }
    if (this.traceHead.visible) {
      const s = 0.034 + 0.008 * Math.sin(t * 9);
      this.traceHead.scale.set(s, s, 1);
    }
  }
}

export {BOARD_W, BOARD_D, BOARD_T, pointAtDistance, cumulativeOf};
