// «المهندس الصغير» — 3D world: renderer, night garden, camera rig (drag, pinch, gyro), picking, HTML labels.
import * as THREE from '../vendor/three/three.module.js';
import {updateTweens, tween, ease} from './tween.js';

export {THREE};

// ------------------------------------------------------------------ shared helpers
const matCache = new Map();
export const ENV = {tex: null};
export function M(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0,
    emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1,
    transparent: o.opacity !== undefined && o.opacity < 1, opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide, flatShading: !!o.flat, map: o.map || null,
    depthWrite: o.depthWrite ?? true,
  });
  if (ENV.tex && (o.metal ?? 0) >= 0.3) { m.envMap = ENV.tex; m.envMapIntensity = 0.85; }
  if (!o.unique) matCache.set(key, m);
  return m;
}
export const Mu = (color, o = {}) => M(color, {...o, unique: true});

export function mesh(geo, mat, parent, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.s) m.scale.setScalar(opts.s);
  if (opts.name) m.name = opts.name;
  if (parent) parent.add(m);
  return m;
}
export const box = (parent, w, h, d, mat, x, y, z, opts) => mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z, opts);
export const cyl = (parent, rt, rb, h, mat, x, y, z, opts = {}) => mesh(new THREE.CylinderGeometry(rt, rb, h, opts.seg || 24, 1, !!opts.open, 0, opts.theta || Math.PI * 2), mat, parent, x, y, z, opts);
export const sph = (parent, r, mat, x, y, z, opts = {}) => mesh(new THREE.SphereGeometry(r, opts.seg || 24, opts.seg2 || 16), mat, parent, x, y, z, opts);

export function roundedBox(w, h, d, r = 0.05, seg = 3) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const s = new THREE.Shape();
  const x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r;
  s.moveTo(x, y - r);
  s.lineTo(x + iw, y - r); s.quadraticCurveTo(x + iw + r, y - r, x + iw + r, y);
  s.lineTo(x + iw + r, y + ih); s.quadraticCurveTo(x + iw + r, y + ih + r, x + iw, y + ih + r);
  s.lineTo(x, y + ih + r); s.quadraticCurveTo(x - r, y + ih + r, x - r, y + ih);
  s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, {depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.999, bevelSegments: seg, curveSegments: seg});
  g.translate(0, 0, -(d - 2 * r) / 2);
  g.computeVertexNormals();
  return g;
}
export const rbox = (parent, w, h, d, r, mat, x, y, z, opts) => mesh(roundedBox(w, h, d, r), mat, parent, x, y, z, opts);

export function tube(points, radius, mat, parent, opts = {}) {
  const curve = opts.curve || new THREE.CatmullRomCurve3(points.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), false, 'catmullrom', opts.tension ?? 0.2);
  const g = new THREE.TubeGeometry(curve, opts.seg || Math.max(16, points.length * 10), radius, opts.radial || 8, false);
  const m = mesh(g, mat, parent);
  m.userData.curve = curve;
  return m;
}
// Polyline with rounded corners, good for wires that follow walls.
export function wirePath(points, r = 0.12) {
  const pts = points.map(p => p.isVector3 ? p : new THREE.Vector3(...p));
  const path = new THREE.CurvePath();
  let prev = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const cur = pts[i];
    if (i < pts.length - 1) {
      const next = pts[i + 1];
      const a = cur.clone().sub(prev), b = next.clone().sub(cur);
      const ra = Math.min(r, a.length() / 2), rb = Math.min(r, b.length() / 2);
      const p1 = cur.clone().sub(a.normalize().multiplyScalar(ra));
      const p2 = cur.clone().add(b.normalize().multiplyScalar(rb));
      if (p1.distanceTo(prev) > 1e-4) path.add(new THREE.LineCurve3(prev.clone(), p1));
      path.add(new THREE.QuadraticBezierCurve3(p1, cur.clone(), p2));
      prev = p2;
    } else path.add(new THREE.LineCurve3(prev.clone(), cur.clone()));
  }
  return path;
}

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.18, 'rgba(255,255,255,.75)');
  grd.addColorStop(0.45, 'rgba(255,255,255,.22)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
export function glow(parent, color, size, x = 0, y = 0, z = 0, opacity = 1) {
  const sm = new THREE.SpriteMaterial({map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false});
  const s = new THREE.Sprite(sm); s.scale.set(size, size, 1); s.position.set(x, y, z);
  s.renderOrder = 5;
  if (parent) parent.add(s);
  return s;
}
let blobTex = null;
export function blobShadow(parent, w, d, x = 0, y = 0.012, z = 0, opacity = 0.45) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    grd.addColorStop(0, 'rgba(0,0,0,.9)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({map: blobTex, transparent: true, opacity, depthWrite: false}));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = {canvas: c, ctx: g};
  return t;
}

// ------------------------------------------------------------------ world
export class World {
  constructor(canvas) {
    this.canvas = canvas;
    const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x081430, 34, 95);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260);
    this.clock = 0; this.last = performance.now();
    this.frameFns = new Set();
    this.pickables = [];
    this.labels = [];
    this.insets = {right: 0, bottom: 0, top: 0};
    this.onTap = null; this.onHover = null;
    this.dragHandler = null;
    this.raycaster = new THREE.Raycaster();
    this.pointers = new Map();
    // Camera rig
    this.view = {target: new THREE.Vector3(0, 3, -2.5), radius: 22, yaw: 0, pitch: 0.12};
    this.limits = {yaw: 0.6, pitchMin: -0.1, pitchMax: 0.55, zoomMin: 0.7, zoomMax: 1.25};
    this.user = {yaw: 0, pitch: 0, zoom: 1};
    this.userTarget = {yaw: 0, pitch: 0, zoom: 1};
    this.gyro = {on: false, yaw: 0, pitch: 0, base: null};
    this.idleSpin = 0;
    this.flying = false;
    this.buildEnv();
    this.buildSky();
    this.buildLights();
    this.bindInput();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());
    renderer.setAnimationLoop(() => this.tick());
  }

  // ---------------- environment
  buildSky() {
    const scene = this.scene;
    const skyGeo = new THREE.SphereGeometry(200, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {top: {value: new THREE.Color(0x050b1f)}, mid: {value: new THREE.Color(0x0e2350)}, bottom: {value: new THREE.Color(0x1c3d6e)}, warm: {value: 0}},
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform float warm; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.08 ? mix(mid, top, smoothstep(0.08, 0.6, h)) : mix(bottom, mid, smoothstep(-0.1, 0.08, h)); c += warm * vec3(0.10,0.06,0.12) * (1.0 - smoothstep(0.0, 0.4, h)); gl_FragColor = vec4(c, 1.0); }',
    });
    this.skyMat = skyMat;
    scene.add(new THREE.Mesh(skyGeo, skyMat));
    // stars
    const n = 900, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(1 - Math.random() * 0.95);
      const r = 170;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(ph) + 4; pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const w = 0.6 + Math.random() * 0.4, tint = Math.random();
      col[i * 3] = w * (tint > 0.85 ? 1 : 0.85); col[i * 3 + 1] = w * 0.9; col[i * 3 + 2] = w * (tint < 0.2 ? 0.8 : 1);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const starMat = new THREE.PointsMaterial({size: 1.4, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true});
    this.stars = new THREE.Points(sg, starMat);
    scene.add(this.stars);
    // moon
    const moon = new THREE.Group(); moon.position.set(-38, 42, -110);
    mesh(new THREE.CircleGeometry(5.2, 48), new THREE.MeshBasicMaterial({color: 0xfff4d6, fog: false}), moon);
    mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({color: 0xe8dcbc, fog: false}), moon, -1.6, 1.4, 0.01);
    mesh(new THREE.CircleGeometry(0.7, 24), new THREE.MeshBasicMaterial({color: 0xe8dcbc, fog: false}), moon, 1.8, -0.9, 0.01);
    mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({color: 0xe8dcbc, fog: false}), moon, 0.6, 2.2, 0.01);
    const mg = glow(moon, 0xbfd8ff, 34, 0, 0, -0.5, 0.55); mg.material.fog = false;
    moon.lookAt(0, 0, 0);
    scene.add(moon);
    // ground
    const groundTex = canvasTexture(512, 512, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
      grd.addColorStop(0, '#2f5a3c'); grd.addColorStop(0.45, '#20432f'); grd.addColorStop(1, '#0f2419');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = `rgba(${120 + Math.random() * 60},${170 + Math.random() * 60},${110 + Math.random() * 40},${Math.random() * 0.08})`;
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2 + Math.random() * 3);
      }
    });
    const ground = mesh(new THREE.CircleGeometry(90, 64), new THREE.MeshStandardMaterial({map: groundTex, roughness: 1}), scene, 0, -0.02, 0, {rx: -Math.PI / 2});
    ground.name = 'ground';
    // distant hills
    const hillMat = new THREE.MeshBasicMaterial({color: 0x0a1a33, fog: true});
    [[-60, -70, 34, 12], [-10, -85, 46, 16], [45, -72, 38, 11], [85, -40, 30, 9], [-90, -30, 30, 9]].forEach(([x, z, r, h]) => {
      const m = mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat, scene, x, -1, z);
      m.scale.y = h / r;
    });
  }

  // A small studio scene baked into a reflection map: metals (spoon, copper, steel) need something to reflect.
  buildEnv() {
    const s = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y * 0.5 + 0.5; vec3 c = mix(vec3(0.10,0.09,0.11), vec3(0.95,0.86,0.72), smoothstep(0.35, 0.95, h)); gl_FragColor = vec4(c, 1.0); }',
    }));
    s.add(sky);
    const panel = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(k, k * 0.95, k * 0.85), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    panel(6, 2, 0, 8, 2, 3); panel(3, 4, -8, 3, -3, 1.6); panel(3, 4, 8, 2, 4, 1.4);
    const pm = new THREE.PMREMGenerator(this.renderer);
    ENV.tex = pm.fromScene(s, 0.04).texture;
    pm.dispose();
  }
  applyEnv() {
    this.scene.traverse(o => {
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) if (m.isMeshStandardMaterial && m.metalness >= 0.3 && !m.envMap) { m.envMap = ENV.tex; m.envMapIntensity = 0.85; m.needsUpdate = true; }
    });
  }

  buildLights() {
    const s = this.scene;
    this.hemi = new THREE.HemisphereLight(0x6f8fd8, 0x1b2a1e, 0.34); s.add(this.hemi);
    this.moonLight = new THREE.DirectionalLight(0x9fb8ff, 0.5); this.moonLight.position.set(-20, 30, 25); s.add(this.moonLight);
    this.fill = new THREE.AmbientLight(0x2a3a66, 0.18); s.add(this.fill);
  }

  setNight(k) { // 0 = deep night, 1 = festive (finale)
    this.hemi.intensity = 0.34 + k * 0.3; this.fill.intensity = 0.18 + k * 0.12;
    this.skyMat.uniforms.warm.value = k;
  }

  // ---------------- camera rig
  setView(v, {duration = 1400, limits = null, easing = ease.inOutCubic} = {}) {
    if (limits) this.limits = {...this.limits, ...limits};
    const from = {t: this.view.target.clone(), r: this.view.radius, y: this.view.yaw + this.user.yaw, p: this.view.pitch + this.user.pitch, z: this.user.zoom};
    this.fitView = v.fit ? v : null;
    const fovFrom = this.baseFov || 42, fovTo = v.fov || 42;
    this.baseFov = fovTo; this.resize();
    const to = {t: v.target.clone ? v.target.clone() : new THREE.Vector3(...v.target), r: v.fit ? this.fitRadius(v.fit) : v.radius, y: v.yaw ?? 0, p: v.pitch ?? 0.15};
    this.userTarget = {yaw: 0, pitch: 0, zoom: 1};
    this.user.yaw = 0; this.user.pitch = 0; this.user.zoom = 1;
    if (duration <= 0) {
      this.view = {target: to.t, radius: to.r, yaw: to.y, pitch: to.p};
      return Promise.resolve();
    }
    this.flying = true;
    // fly in an arc: pull the radius out a little mid-way for a cinematic feel
    const dist = from.t.distanceTo(to.t);
    const lift = Math.min(6, dist * 0.25);
    this.baseFov = fovFrom;
    return tween(duration, k => {
      this.baseFov = fovFrom + (fovTo - fovFrom) * k;
      this.camera.fov = this.portraitBoost(this.baseFov); this.camera.updateProjectionMatrix();
      this.view.target.lerpVectors(from.t, to.t, k);
      this.view.radius = from.r * from.z + (to.r - from.r * from.z) * k + Math.sin(k * Math.PI) * lift;
      this.view.yaw = from.y + (to.y - from.y) * k;
      this.view.pitch = from.p + (to.p - from.p) * k;
    }, easing).then(() => { this.flying = false; });
  }

  applyCamera() {
    const u = this.user, ut = this.userTarget, L = this.limits;
    ut.yaw = THREE.MathUtils.clamp(ut.yaw, -L.yaw, L.yaw);
    ut.pitch = THREE.MathUtils.clamp(ut.pitch, L.pitchMin - this.view.pitch, L.pitchMax - this.view.pitch);
    ut.zoom = THREE.MathUtils.clamp(ut.zoom, L.zoomMin, L.zoomMax);
    u.yaw += (ut.yaw - u.yaw) * 0.12; u.pitch += (ut.pitch - u.pitch) * 0.12; u.zoom += (ut.zoom - u.zoom) * 0.12;
    const g = this.gyro;
    const yaw = this.view.yaw + u.yaw + (g.on ? g.yaw : 0) + this.idleSpin;
    const pitch = this.view.pitch + u.pitch + (g.on ? g.pitch : 0);
    const r = this.view.radius * u.zoom;
    const t = this.view.target;
    this.camera.position.set(t.x + r * Math.sin(yaw) * Math.cos(pitch), t.y + r * Math.sin(pitch), t.z + r * Math.cos(yaw) * Math.cos(pitch));
    this.camera.lookAt(t);
  }

  // On narrow portrait screens widen the field of view a little.
  portraitBoost(f) { return window.innerWidth / window.innerHeight < 0.9 ? f + 10 : f; }

  // Distance at which a box of fw × fh (metres) fills the screen area that the panels leave free.
  fitRadius([fw, fh]) {
    const W = window.innerWidth, Hh = window.innerHeight;
    const {right = 0, bottom = 0, top = 0} = this.insets;
    const visW = Math.max(200, W - right), visH = Math.max(200, Hh - bottom - top);
    const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    return Math.max((fh / 2) / (t * visH / Hh), (fw / 2) / (t * visW / Hh)) * 1.04;
  }

  setInsets(insets) { this.insets = {...this.insets, ...insets}; this.resize(); }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const {right = 0, bottom = 0, top = 0} = this.insets;
    // Shift the projection so the scene centres in the area that the panels leave free.
    if (right || bottom || top) this.camera.setViewOffset(w, h, right / 2, (bottom - top) / 2, w, h);
    else this.camera.clearViewOffset();
    this.camera.fov = this.portraitBoost(this.baseFov || 42);
    this.camera.updateProjectionMatrix();
    if (this.fitView && !this.flying) this.view.radius = this.fitRadius(this.fitView.fit);
  }

  // ---------------- input
  bindInput() {
    const c = this.canvas;
    c.addEventListener('pointerdown', e => this.down(e));
    c.addEventListener('pointermove', e => this.move(e));
    c.addEventListener('pointerup', e => this.up(e));
    c.addEventListener('pointercancel', e => this.up(e, true));
    c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') this.up(e, true); });
    c.addEventListener('wheel', e => { e.preventDefault(); this.userTarget.zoom *= e.deltaY > 0 ? 1.08 : 0.93; }, {passive: false});
    c.addEventListener('contextmenu', e => e.preventDefault());
  }
  ndc(e) {
    const r = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  raycast(e, objects = this.pickables) {
    this.raycaster.setFromCamera(this.ndc(e), this.camera);
    return this.raycaster.intersectObjects(objects.filter(o => o.visible), true);
  }
  pickAt(e) {
    const hits = this.raycast(e);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.pickId) o = o.parent;
      if (o && o.userData.pickEnabled !== false && o.visible) return {id: o.userData.pickId, obj: o, hit: h};
    }
    return null;
  }
  addPickable(obj, id) { obj.userData.pickId = id; this.pickables.push(obj); return obj; }
  down(e) {
    this.canvas.setPointerCapture?.(e.pointerId);
    const p = {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: 0, custom: false};
    this.pointers.set(e.pointerId, p);
    if (this.pointers.size === 1 && this.dragHandler) {
      p.custom = this.dragHandler.down?.(e, this) === true;
    }
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), z: this.userTarget.zoom};
    }
  }
  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') {
        if (this.dragHandler?.hover) this.dragHandler.hover(e, this);
        const hit = this.pickAt(e);
        this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
    if (this.pointers.size === 2 && this.pinch) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      this.userTarget.zoom = this.pinch.z * (this.pinch.d / Math.max(20, d));
      return;
    }
    if (p.custom) { this.dragHandler?.move?.(e, this, dx, dy); return; }
    if (this.dragHandler?.hover && e.pointerType !== 'mouse') this.dragHandler.hover(e, this);
    if (this.flying) return;
    this.userTarget.yaw -= dx * 0.0055;
    this.userTarget.pitch += dy * 0.004;
    this.idleSpinOn = false;
  }
  up(e, cancel = false) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (!p) return;
    if (p.custom) { this.dragHandler?.up?.(e, this); }
    const quick = performance.now() - p.t < 650 && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 14;
    if (!cancel && quick && !p.multi) {
      const hit = this.pickAt(e);
      this.onTap?.(hit, e);
    }
  }

  // ---------------- gyro "magic window"
  async enableGyro(on) {
    if (!on) { this.gyro.on = false; return false; }
    const D = window.DeviceOrientationEvent;
    if (!D) return false;
    try {
      if (typeof D.requestPermission === 'function') {
        const r = await D.requestPermission();
        if (r !== 'granted') return false;
      }
    } catch { return false; }
    if (!this.gyroBound) {
      this.gyroBound = true;
      window.addEventListener('deviceorientation', ev => {
        if (!this.gyro.on || ev.beta == null) return;
        const ang = (screen.orientation?.angle ?? window.orientation ?? 0) | 0;
        let yaw, pitch;
        // Landscape on tablets: tilting forwards/backwards is gamma, turning is alpha.
        if (ang === 90 || ang === -90 || ang === 270) { yaw = ev.alpha ?? 0; pitch = (ang === 90 ? -1 : 1) * (ev.gamma ?? 0); }
        else { yaw = ev.alpha ?? 0; pitch = ev.beta ?? 0; }
        if (!this.gyro.base) this.gyro.base = {yaw, pitch};
        let dy = yaw - this.gyro.base.yaw; dy = ((dy + 540) % 360) - 180;
        const dp = pitch - this.gyro.base.pitch;
        const ty = THREE.MathUtils.clamp(dy * Math.PI / 180, -0.7, 0.7);
        const tp = THREE.MathUtils.clamp(-dp * Math.PI / 180 * 0.7, -0.35, 0.35);
        this.gyro.yaw += (ty - this.gyro.yaw) * 0.25; this.gyro.pitch += (tp - this.gyro.pitch) * 0.25;
      });
    }
    this.gyro.base = null; this.gyro.yaw = 0; this.gyro.pitch = 0; this.gyro.on = true;
    return true;
  }
  recenter() { this.userTarget = {yaw: 0, pitch: 0, zoom: 1}; this.gyro.base = null; }

  // ---------------- labels (HTML overlay)
  addLabel(el, pos, opts = {}) {
    const l = {el, pos: pos.clone ? pos : new THREE.Vector3(...pos), visible: true, ...opts};
    this.labels.push(l);
    return l;
  }
  updateLabels() {
    const w = window.innerWidth, h = window.innerHeight;
    const v = new THREE.Vector3();
    for (const l of this.labels) {
      if (!l.visible) { l.el.style.display = 'none'; continue; }
      v.copy(l.pos);
      if (l.obj) l.obj.localToWorld(v.copy(l.pos));
      v.project(this.camera);
      const behind = v.z > 1;
      if (behind) { l.el.style.display = 'none'; continue; }
      l.el.style.display = '';
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }

  onFrame(fn) { this.frameFns.add(fn); return () => this.frameFns.delete(fn); }

  tick() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now; this.clock += dt;
    updateTweens(now);
    if (this.idleSpinOn) this.idleSpin = Math.sin(this.clock * 0.12) * 0.35;
    else this.idleSpin *= 0.95;
    for (const fn of this.frameFns) { try { fn(dt, this.clock); } catch (error) { console.error(error); } }
    this.applyCamera();
    this.updateLabels();
    this.renderer.render(this.scene, this.camera);
  }
}
