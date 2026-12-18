// «المهندس الصغير» — the five rooms: furniture, the interactive props of each challenge, and their animations.
import {THREE, M, Mu, mesh, box, cyl, sph, rbox, tube, wirePath, glow, blobShadow, canvasTexture} from './world.js';
import {ROOMS, H, D, center} from './house.js';
import {tween, ease, wait} from './tween.js';
import {sfx} from './audio.js?v=20261218';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MAT = {
  wood: M(0xb07a4a, {rough: 0.8}), woodDark: M(0x7a5233, {rough: 0.85}), woodLight: M(0xd9b27c, {rough: 0.8}),
  steel: M(0xd3d8df, {metal: 0.9, rough: 0.25}), copper: M(0xe08a4f, {metal: 0.85, rough: 0.28}), alu: M(0xc9ced6, {metal: 0.9, rough: 0.3}),
  white: M(0xf7f5f0, {rough: 0.55}), black: M(0x1d1f24, {rough: 0.5}), red: M(0xd9443b, {rough: 0.5}),
  plasticBlue: M(0x4f8fe0, {rough: 0.35}), plasticYellow: M(0xf2c14e, {rough: 0.35}), rubber: M(0xff8fab, {rough: 0.9}),
  glass: Mu(0xeaf6ff, {opacity: 0.35, rough: 0.05, metal: 0.1, depthWrite: false}),
};

// ------------------------------------------------------------------ small helpers: badges, rings, hit proxies, dots
const badgeCache = new Map();
function badgeTexture(kind) {
  if (badgeCache.has(kind)) return badgeCache.get(kind);
  const t = canvasTexture(128, 128, (g) => {
    const col = {yes: '#ffc93d', no: '#5b6b85', ok: '#2fbf71', bad: '#ff4d5e', warn: '#ff4d5e', q: '#2fb8d6', A: '#2fb8d6', B: '#2fb8d6', C: '#2fb8d6', minus: '#4f7cff'}[kind] || '#888';
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(64, 68, 52, 0, Math.PI * 2); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(64, 62, 52, 0, Math.PI * 2); g.fill();
    g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'yes') { g.fillStyle = '#3a2600'; g.beginPath(); g.moveTo(72, 24); g.lineTo(44, 70); g.lineTo(62, 70); g.lineTo(54, 102); g.lineTo(86, 52); g.lineTo(68, 52); g.lineTo(78, 24); g.closePath(); g.fill(); }
    else if (kind === 'no' || kind === 'bad') { g.lineWidth = 14; g.beginPath(); g.moveTo(42, 40); g.lineTo(86, 84); g.moveTo(86, 40); g.lineTo(42, 84); g.stroke(); }
    else if (kind === 'ok') { g.lineWidth = 14; g.beginPath(); g.moveTo(38, 64); g.lineTo(56, 82); g.lineTo(90, 44); g.stroke(); }
    else if (kind === 'warn') { g.fillRect(56, 26, 16, 46); g.beginPath(); g.arc(64, 90, 9, 0, Math.PI * 2); g.fill(); }
    else if (kind === 'minus') { g.lineWidth = 16; g.beginPath(); g.moveTo(38, 62); g.lineTo(90, 62); g.stroke(); }
    else { g.font = '800 64px "Baloo Bhaijaan 2", Tajawal, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind === 'q' ? '؟' : {A: 'أ', B: 'ب', C: 'ج'}[kind], 64, 66); }
  });
  badgeCache.set(kind, t);
  return t;
}
export function badge(parent, kind, x, y, z, size = 0.32) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: badgeTexture(kind), transparent: true, depthWrite: false}));
  s.renderOrder = 20; s.position.set(x, y, z); s.scale.set(size, size, 1);
  parent.add(s);
  return s;
}
let ringTex = null;
const rings = new Set();
export function ring(parent, x, y, z, size = 0.6, color = 0x4ff0ff) {
  if (!ringTex) ringTex = canvasTexture(128, 128, g => { g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke(); g.lineWidth = 3; g.globalAlpha = 0.5; g.beginPath(); g.arc(64, 64, 38, 0, Math.PI * 2); g.stroke(); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: ringTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  s.renderOrder = 19; s.position.set(x, y, z); s.userData.base = size; s.scale.set(size, size, 1);
  parent.add(s); rings.add(s);
  return s;
}
export function animateRings(t) {
  for (const r of rings) {
    if (!r.visible) continue;
    const k = (t * 1.2 + r.id * 0.37) % 1;
    const b = r.userData.base;
    r.scale.set(b * (0.8 + k * 0.5), b * (0.8 + k * 0.5), 1);
    r.material.opacity = (1 - k) * 0.95;
  }
}
function hitProxy(parent, w, h, d, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false, colorWrite: false}));
  m.position.set(x, y, z); parent.add(m);
  return m;
}
// Glowing dots that travel along a path to show the electric current.
class Flow {
  constructor(parent, path, {n = 8, color = 0x9ffcff, size = 0.12} = {}) {
    this.path = path; this.n = n; this.stop = 1; this.on = false; this.u = 0;
    this.dots = Array.from({length: n}, () => { const g = glow(parent, color, size, 0, -99, 0, 0); g.renderOrder = 21; return g; });
  }
  start(stop = 1) { this.on = true; this.stop = stop; this.u = 0; this.dots.forEach(d => { d.material.opacity = 1; }); }
  end() { this.on = false; this.dots.forEach(d => { d.material.opacity = 0; }); }
  frame(dt) {
    if (!this.on) return;
    this.u += dt * 0.35;
    this.dots.forEach((d, i) => {
      let u = this.u - i / this.n;
      if (this.stop < 1) {
        // the current piles up at the break
        u = Math.min(u, this.stop - i * 0.012);
        if (u < 0) { d.material.opacity = 0; return; }
      } else u = ((u % 1) + 1) % 1;
      d.material.opacity = 1;
      d.position.copy(this.path.getPointAt(Math.max(0, Math.min(1, u))));
    });
  }
}

function pendantLamp(g, x, y, z, {shade = 0x3d4652, cord = 0.4, style = 'cone'} = {}) {
  cyl(g, 0.012, 0.012, cord, MAT.black, x, y + cord / 2 + 0.18, z, {seg: 6});
  if (style === 'cone') {
    cyl(g, 0.08, 0.38, 0.3, Mu(shade, {metal: 0.5, rough: 0.45, side: THREE.DoubleSide}), x, y + 0.1, z, {open: true});
    cyl(g, 0.08, 0.08, 0.06, M(shade, {metal: 0.5}), x, y + 0.27, z);
  } else if (style === 'lantern') {
    const l = sph(g, 0.36, Mu(0xfff6e6, {emissive: 0xffd9a0, ei: 0.05, rough: 0.9}), x, y, z, {seg: 20, seg2: 14});
    l.scale.y = 0.85;
    return l;
  } else if (style === 'star') {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.16 : 0.36; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    s.closePath();
    const sm = mesh(new THREE.ExtrudeGeometry(s, {depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2}), Mu(0xfff2b0, {emissive: 0xffd23f, ei: 0.05, rough: 0.6}), g, x, y, z - 0.06);
    return sm;
  }
  return sph(g, 0.1, Mu(0xfff7e0, {emissive: 0xffd9a0, ei: 0.05}), x, y + 0.04, z, {seg: 16, seg2: 12});
}

function frame(g, x, y, z, w, h, colors) {
  const tex = canvasTexture(128, 96, (c, W, Hh) => {
    const grd = c.createLinearGradient(0, 0, W, Hh); grd.addColorStop(0, colors[0]); grd.addColorStop(1, colors[1]);
    c.fillStyle = grd; c.fillRect(0, 0, W, Hh);
    c.fillStyle = colors[2]; c.beginPath(); c.arc(W * 0.7, Hh * 0.35, 14, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(0, Hh); c.lineTo(W * 0.35, Hh * 0.45); c.lineTo(W * 0.6, Hh * 0.8); c.lineTo(W * 0.8, Hh * 0.55); c.lineTo(W, Hh); c.fill();
  });
  box(g, w + 0.08, h + 0.08, 0.04, MAT.woodDark, x, y, z);
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: tex, roughness: 0.7}), g, x, y, z + 0.022);
}

function socket(g, x, y, z, {rotY = 0, cover = false} = {}) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = rotY; g.add(s);
  rbox(s, 0.2, 0.2, 0.04, 0.02, MAT.white, 0, 0, 0.02);
  for (const dx of [-0.035, 0.035]) cyl(s, 0.014, 0.014, 0.02, MAT.black, dx, 0, 0.045, {rx: Math.PI / 2, seg: 8});
  if (cover) { rbox(s, 0.16, 0.13, 0.04, 0.02, M(0xffe08a, {rough: 0.4}), 0, 0, 0.065); cyl(s, 0.03, 0.03, 0.04, M(0xffb703), 0, 0, 0.09, {rx: Math.PI / 2, seg: 10}); }
  return s;
}

// ================================================================== WORKSHOP — the materials lab (إ-1)
function buildWorkshop(world, house) {
  const id = 'workshop', r = ROOMS[id], g = house.group(id), cx = (r.x0 + r.x1) / 2;
  const top = 0.95;
  // pegboard + tools
  const peg = canvasTexture(256, 128, (c, W, Hh) => { c.fillStyle = '#c9a77a'; c.fillRect(0, 0, W, Hh); c.fillStyle = 'rgba(70,45,20,.55)'; for (let y = 8; y < Hh; y += 16) for (let x = 8; x < W; x += 16) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } });
  mesh(new THREE.PlaneGeometry(3.6, 1.4), new THREE.MeshStandardMaterial({map: peg, roughness: 0.9}), g, cx, 2.0, -D + 0.02);
  const toolM = M(0x37414f, {metal: 0.6, rough: 0.4}), handle = M(0xd9443b, {rough: 0.6});
  box(g, 0.06, 0.55, 0.04, M(0x8a5a33), cx - 1.3, 1.95, -D + 0.08); box(g, 0.28, 0.1, 0.06, toolM, cx - 1.3, 2.2, -D + 0.08);
  box(g, 0.07, 0.5, 0.03, toolM, cx - 0.75, 1.95, -D + 0.07); mesh(new THREE.TorusGeometry(0.09, 0.035, 8, 16, Math.PI * 1.6), toolM, g, cx - 0.75, 2.25, -D + 0.07);
  cyl(g, 0.045, 0.045, 0.22, handle, cx + 1.25, 1.75, -D + 0.08, {seg: 10}); cyl(g, 0.012, 0.012, 0.3, toolM, cx + 1.25, 2.0, -D + 0.08, {seg: 6});
  box(g, 0.5, 0.2, 0.02, M(0xb9c2cc, {metal: 0.7, rough: 0.3}), cx + 0.6, 2.05, -D + 0.06, {rz: 0.1});
  // hard hat on a hook — the engineer's helmet
  const hat = new THREE.Group(); hat.position.set(cx + 1.65, 2.5, -D + 0.25); g.add(hat);
  mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffc61a, {rough: 0.35}), hat);
  cyl(hat, 0.26, 0.26, 0.025, M(0xffc61a, {rough: 0.35}), 0, 0.01, 0.04);
  // workbench
  box(g, 4.4, 0.12, 1.5, MAT.wood, cx, top - 0.06, -3.95);
  for (const [dx, dz] of [[-2.05, -0.6], [2.05, -0.6], [-2.05, 0.6], [2.05, 0.6]]) box(g, 0.1, top - 0.12, 0.1, MAT.woodDark, cx + dx, (top - 0.12) / 2, -3.95 + dz);
  box(g, 4.2, 0.06, 1.3, MAT.woodDark, cx, 0.3, -3.95);
  rbox(g, 0.7, 0.35, 0.4, 0.04, M(0xd9443b, {rough: 0.5}), cx + 1.3, 0.5, -4.0); box(g, 0.3, 0.05, 0.06, MAT.black, cx + 1.3, 0.7, -4.0);
  blobShadow(g, 4.8, 2.0, cx, 0.01, -3.95, 0.4);
  // shelf with paint cans
  box(g, 0.5, 0.05, 1.4, MAT.woodDark, r.x1 - 0.35, 1.3, -2.2);
  [[0xff6b6b, -0.45], [0x4dabf7, 0], [0x69db7c, 0.45]].forEach(([c, dz]) => { cyl(g, 0.13, 0.13, 0.26, M(c, {rough: 0.5}), r.x1 - 0.35, 1.46, -2.2 + dz, {seg: 16}); cyl(g, 0.135, 0.135, 0.03, MAT.steel, r.x1 - 0.35, 1.6, -2.2 + dz, {seg: 16}); });
  // boxes on the floor
  rbox(g, 0.6, 0.45, 0.5, 0.02, M(0xc9a26b, {rough: 1}), r.x1 - 0.55, 0.23, -0.9);
  rbox(g, 0.45, 0.35, 0.4, 0.02, M(0xb8925c, {rough: 1}), r.x1 - 0.6, 0.63, -0.95, {ry: 0.3});

  // ---- the tester: battery, bulb, wires and the gap
  const tg = new THREE.Group(); g.add(tg);
  const bx = 3.45, bz = -4.35;
  cyl(tg, 0.15, 0.15, 0.32, MAT.black, bx, top + 0.16, bz, {seg: 24});
  cyl(tg, 0.152, 0.152, 0.14, M(0xe08a4f, {metal: 0.6, rough: 0.35}), bx, top + 0.39, bz, {seg: 24});
  cyl(tg, 0.05, 0.05, 0.05, MAT.steel, bx, top + 0.485, bz, {seg: 12});
  const plusTex = canvasTexture(64, 64, c => { c.fillStyle = '#fff'; c.font = '800 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', 32, 34); });
  mesh(new THREE.PlaneGeometry(0.12, 0.12), new THREE.MeshBasicMaterial({map: plusTex, transparent: true}), tg, bx, top + 0.39, bz + 0.155);
  // bulb holder
  const hx = 4.55;
  rbox(tg, 0.36, 0.08, 0.24, 0.02, M(0x2b6cb0, {rough: 0.5}), hx, top + 0.04, bz);
  cyl(tg, 0.07, 0.08, 0.12, MAT.steel, hx, top + 0.14, bz, {seg: 16});
  const bulbGlass = sph(tg, 0.15, MAT.glass, hx, top + 0.32, bz, {seg: 24, seg2: 18});
  const filament = mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 12, Math.PI), Mu(0x5a4a3a, {emissive: 0xffb347, ei: 0.0}), tg, hx, top + 0.31, bz);
  const testerGlow = glow(tg, 0xffd27a, 1.6, hx, top + 0.32, bz, 0);
  // gap plates
  const slot = V(4.0, top + 0.06, -3.5);
  const plateM = M(0xb9c2cc, {metal: 0.85, rough: 0.3});
  box(tg, 0.16, 0.03, 0.2, plateM, slot.x - 0.24, top + 0.015, slot.z);
  box(tg, 0.16, 0.03, 0.2, plateM, slot.x + 0.24, top + 0.015, slot.z);
  const stripe = canvasTexture(128, 64, c => { for (let i = -2; i < 10; i++) { c.fillStyle = i % 2 ? '#1d1f24' : '#ffc61a'; c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16 + 16, 0); c.lineTo(i * 16, 64); c.lineTo(i * 16 - 16, 64); c.fill(); } });
  mesh(new THREE.PlaneGeometry(0.8, 0.34), new THREE.MeshStandardMaterial({map: stripe, roughness: 0.8}), tg, slot.x, top + 0.002, slot.z, {rx: -Math.PI / 2});
  const slotRing = ring(tg, slot.x, top + 0.25, slot.z, 0.7, 0xffd166); slotRing.visible = false;
  // wires (red from +, black back to −)
  const redM = M(0xe03131, {rough: 0.45}), blackM = M(0x222831, {rough: 0.45});
  const w1 = wirePath([[bx, top + 0.51, bz], [bx, top + 0.62, bz], [bx + 0.5, top + 0.62, bz], [hx - 0.15, top + 0.08, bz]], 0.12);
  const w2 = wirePath([[hx + 0.15, top + 0.08, bz], [hx + 0.3, top + 0.03, bz + 0.2], [hx + 0.1, top + 0.03, slot.z], [slot.x + 0.24, top + 0.035, slot.z]], 0.12);
  const w3 = wirePath([[slot.x - 0.24, top + 0.035, slot.z], [bx + 0.1, top + 0.03, slot.z], [bx + 0.22, top + 0.03, bz + 0.1], [bx + 0.15, top + 0.03, bz]], 0.12);
  mesh(new THREE.TubeGeometry(w1, 60, 0.018, 8), redM, tg);
  mesh(new THREE.TubeGeometry(w2, 60, 0.018, 8), blackM, tg);
  mesh(new THREE.TubeGeometry(w3, 60, 0.018, 8), blackM, tg);
  const full = new THREE.CurvePath();
  w1.curves.forEach(c => full.add(c)); w2.curves.forEach(c => full.add(c));
  full.add(new THREE.LineCurve3(V(slot.x + 0.24, top + 0.035, slot.z), V(slot.x - 0.24, top + 0.035, slot.z)));
  w3.curves.forEach(c => full.add(c));
  const lens = full.getCurveLengths(), total = full.getLength();
  const stopU = (lens[w1.curves.length + w2.curves.length - 1]) / total;
  const flow = new Flow(tg, full, {n: 9, size: 0.13});

  // ---- the six materials
  const objs = {};
  const mk = (oid, conductor, x, z, build) => {
    const o = new THREE.Group(); o.position.set(x, top + 0.04, z); g.add(o);
    build(o);
    hitProxy(o, 0.6, 0.35, 0.4, 0, 0.1, 0);
    world.addPickable(o, 'mat:' + oid);
    const rr = ring(g, x, top + 0.3, z, 0.55); rr.visible = false;
    objs[oid] = {id: oid, conductor, group: o, rest: o.position.clone(), ring: rr, badge: null};
  };
  mk('clip', true, 5.2, -4.25, o => {
    const p = wirePath([[0.16, 0, 0.055], [-0.2, 0, 0.055], [-0.2, 0, -0.055], [0.2, 0, -0.055], [0.2, 0, 0.03], [-0.14, 0, 0.03], [-0.14, 0, -0.03], [0.1, 0, -0.03]], 0.03);
    mesh(new THREE.TubeGeometry(p, 120, 0.014, 8), MAT.steel, o, 0, 0.02, 0);
  });
  mk('spoon', true, 5.55, -3.55, o => {
    const bowl = sph(o, 0.09, MAT.steel, -0.17, 0.03, 0, {seg: 20, seg2: 12}); bowl.scale.set(1.35, 0.35, 1);
    box(o, 0.34, 0.025, 0.05, MAT.steel, 0.1, 0.035, 0, {rz: 0.08});
  });
  mk('copper', true, 6.6, -4.25, o => {
    const pts = []; for (let i = 0; i <= 120; i++) { const k = i / 120, a = k * Math.PI * 10; pts.push(V(-0.18 + k * 0.36, 0.07 + Math.sin(a) * 0.055, Math.cos(a) * 0.055)); }
    pts.unshift(V(-0.26, 0.07, 0.055)); pts.push(V(0.26, 0.07, 0.055));
    tube(pts, 0.013, MAT.copper, o, {seg: 240, tension: 0.5});
  });
  mk('eraser', false, 5.9, -4.25, o => {
    rbox(o, 0.16, 0.09, 0.12, 0.025, MAT.rubber, -0.07, 0.045, 0);
    rbox(o, 0.12, 0.09, 0.12, 0.025, M(0x5b8def, {rough: 0.9}), 0.08, 0.045, 0);
  });
  mk('ruler', false, 6.27, -3.55, o => {
    const ticks = canvasTexture(256, 48, c => { c.fillStyle = '#8fd3ff'; c.fillRect(0, 0, 256, 48); c.fillStyle = '#1b4f7a'; for (let i = 0; i < 31; i++) c.fillRect(8 + i * 8, 0, 2, i % 5 ? 10 : 20); c.font = '700 12px sans-serif'; for (let i = 0; i < 7; i++) c.fillText(String(i * 5), 6 + i * 40, 36); });
    box(o, 0.56, 0.02, 0.11, Mu(0xffffff, {map: ticks, opacity: 0.88, rough: 0.2}), 0, 0.01, 0);
  });
  mk('stick', false, 6.98, -3.55, o => { rbox(o, 0.5, 0.025, 0.075, 0.012, MAT.woodLight, 0, 0.015, 0); });

  const api = {
    id, objs, slot,
    lampPos: V(cx, 2.42, -2.5),
    view: {target: V(cx - 0.1, 1.05, -3.75), fit: [4.1, 2.1], pitch: 0.2, yaw: 0, fov: 54},
    overview: {target: V(cx, 1.4, -2.6), fit: [5.6, 3.4], pitch: 0.18},
    showRings(ids, on = true) { Object.values(objs).forEach(o => { o.ring.visible = on && ids.includes(o.id); }); },
    async test(oid) {
      const o = objs[oid];
      o.ring.visible = false;
      if (o.badge) { o.badge.removeFromParent(); o.badge = null; }
      sfx.whoosh();
      const from = o.group.position.clone(), to = slot.clone();
      await tween(650, k => {
        o.group.position.lerpVectors(from, to, k); o.group.position.y += Math.sin(k * Math.PI) * 0.45;
        o.group.rotation.y = Math.sin(k * Math.PI) * 0.6;
      }, ease.inOutCubic);
      sfx.thunk();
      await wait(250);
      if (o.conductor) {
        flow.start(1);
        sfx.hum();
        await wait(500);
        sfx.lampOn();
        filament.material.emissiveIntensity = 3; testerGlow.material.opacity = 1;
        tween(300, k => { bulbGlass.material.emissive?.setHex(0xffe3a0); }, ease.linear);
        await wait(1500);
        filament.material.emissiveIntensity = 0; testerGlow.material.opacity = 0;
      } else {
        flow.start(stopU);
        sfx.hum();
        await wait(900);
        sfx.noLight();
        await wait(1100);
      }
      flow.end();
      await tween(600, k => {
        o.group.position.lerpVectors(to, from, k); o.group.position.y += Math.sin(k * Math.PI) * 0.35;
        o.group.rotation.y = 0;
      }, ease.inOutCubic);
      o.badge = badge(g, o.conductor ? 'yes' : 'no', from.x, top + (from.z < -4 ? 0.5 : 0.3), from.z + 0.05, 0.26);
      sfx.pop();
      return o.conductor;
    },
    frame(dt, t) { flow.frame(dt); },
  };
  api.lampMesh = pendantLamp(g, cx, api.lampPos.y, api.lampPos.z, {shade: 0x3d4652});
  house.registerLamp(id, {pos: api.lampPos, bulb: api.lampMesh, intensity: 30});
  return api;
}

// ================================================================== LIVING ROOM — design the wire (إ-1، إ-3)
function buildLiving(world, house) {
  const id = 'living', r = ROOMS[id], g = house.group(id), cx = 0;
  // rug
  const rugTex = canvasTexture(256, 256, c => { const cols = ['#c0504d', '#f0c27b', '#4b8f8c', '#f7f1e3']; for (let i = 0; i < 7; i++) { c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(128, 128, 126 - i * 17, 0, 7); c.fill(); } });
  mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshStandardMaterial({map: rugTex, roughness: 1}), g, cx, 0.012, -2.7, {rx: -Math.PI / 2}).scale.x = 1.35;
  // sofa against the back wall
  const sofaM = M(0x2f8f83, {rough: 0.9}), sofaD = M(0x267569, {rough: 0.9});
  rbox(g, 2.6, 0.42, 0.95, 0.08, sofaD, cx, 0.26, -4.4);
  rbox(g, 2.6, 0.75, 0.28, 0.1, sofaM, cx, 0.75, -4.78);
  for (const s of [-1, 1]) rbox(g, 0.3, 0.62, 0.95, 0.1, sofaM, cx + s * 1.3, 0.4, -4.4);
  for (const s of [-1, 1]) rbox(g, 1.15, 0.18, 0.8, 0.08, sofaM, cx + s * 0.59, 0.53, -4.32);
  rbox(g, 0.45, 0.4, 0.14, 0.06, M(0xf2c14e, {rough: 1}), cx - 0.8, 0.82, -4.55, {rz: 0.15});
  rbox(g, 0.45, 0.4, 0.14, 0.06, M(0xe76f51, {rough: 1}), cx + 0.8, 0.82, -4.55, {rz: -0.12});
  blobShadow(g, 3.2, 1.4, cx, 0.015, -4.35, 0.5);
  // coffee table
  rbox(g, 1.3, 0.08, 0.7, 0.03, MAT.wood, cx, 0.42, -2.55);
  for (const [dx, dz] of [[-0.55, -0.27], [0.55, -0.27], [-0.55, 0.27], [0.55, 0.27]]) cyl(g, 0.03, 0.03, 0.38, MAT.woodDark, cx + dx, 0.2, -2.55 + dz, {seg: 8});
  blobShadow(g, 1.6, 1.0, cx, 0.016, -2.55, 0.45);
  // side cabinet with plant on the left
  rbox(g, 0.55, 0.75, 1.2, 0.03, M(0xf4efe6), r.x0 + 0.38, 0.38, -3.0);
  cyl(g, 0.16, 0.12, 0.3, M(0xd9734e), r.x0 + 0.38, 0.9, -2.7, {seg: 14});
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const l = sph(g, 0.14, M(0x3f8f4f, {rough: 1, flat: true}), r.x0 + 0.38 + Math.cos(a) * 0.14, 1.18 + (i % 3) * 0.08, -2.7 + Math.sin(a) * 0.14, {seg: 7, seg2: 5}); l.scale.y = 1.4; }
  frame(g, cx - 1.45, 2.05, -D + 0.04, 0.7, 0.5, ['#ffb86b', '#ff6b6b', '#fff3b0']);
  frame(g, cx + 0.95, 2.0, -D + 0.04, 0.9, 0.6, ['#7bdff2', '#2b59c3', '#ffffff']);
  // the floor lamp (target lamp)
  const lx = 1.95, lz = -3.9;
  cyl(g, 0.22, 0.25, 0.05, M(0x30343c, {metal: 0.5}), lx, 0.025, lz, {seg: 20});
  cyl(g, 0.025, 0.025, 1.55, M(0x30343c, {metal: 0.6, rough: 0.3}), lx, 0.8, lz, {seg: 8});
  cyl(g, 0.2, 0.34, 0.38, Mu(0xfff1d6, {rough: 0.9, side: THREE.DoubleSide, emissive: 0xffd9a0, ei: 0}), lx, 1.72, lz, {open: true, seg: 24});
  const lampBulb = sph(g, 0.08, Mu(0xfff7e0, {emissive: 0xffd9a0, ei: 0.05}), lx, 1.62, lz, {seg: 14, seg2: 10});
  // wall socket and the wire route
  const sock = socket(g, -1.9, 0.38, -D + 0.01);
  const route = wirePath([[-1.9, 0.38, -D + 0.08], [-1.9, 0.06, -D + 0.25], [-1.75, 0.06, -3.45], [-0.6, 0.06, -3.25], [0.9, 0.06, -3.3], [1.6, 0.06, -3.45], [lx - 0.05, 0.06, lz + 0.2], [lx, 0.06, lz]], 0.35);
  const planned = mesh(new THREE.TubeGeometry(route, 200, 0.03, 6), new THREE.MeshBasicMaterial({color: 0x4ff0ff, transparent: true, opacity: 0.5, depthWrite: false}), g);
  const coreGeo = new THREE.TubeGeometry(route, 260, 0.03, 10), coverGeo = new THREE.TubeGeometry(route, 260, 0.06, 14);
  const wireCore = new THREE.Mesh(coreGeo, MAT.copper); wireCore.visible = false; g.add(wireCore);
  const wireCover = new THREE.Mesh(coverGeo, Mu(0xf2c14e, {rough: 0.35, opacity: 0.55, depthWrite: false})); wireCover.visible = false; g.add(wireCover);
  const flow = new Flow(g, route, {n: 10, size: 0.14});
  // holographic wire model above the coffee table
  const holo = new THREE.Group(); holo.position.set(cx, 1.25, -2.55); g.add(holo);
  cyl(g, 0.3, 0.34, 0.05, M(0x1e2a3a, {metal: 0.6, rough: 0.3}), cx, 0.485, -2.55, {seg: 24});
  const beam = cyl(g, 0.5, 0.3, 0.55, Mu(0x4ff0ff, {opacity: 0.12, emissive: 0x4ff0ff, ei: 0.6, side: THREE.DoubleSide, depthWrite: false}), cx, 0.78, -2.55, {open: true, seg: 24});
  const holoGlow = glow(g, 0x4ff0ff, 1.8, cx, 0.6, -2.55, 0.5);
  const spin = new THREE.Group(); holo.add(spin);
  const coreM = {copper: MAT.copper, wood: M(0x9b6b3d, {rough: 0.9}), plastic: M(0x6fa8ff, {rough: 0.35})};
  const coverM = {plastic: Mu(0xf2c14e, {rough: 0.35, side: THREE.DoubleSide}), alu: Mu(0xc9ced6, {metal: 0.9, rough: 0.25, side: THREE.DoubleSide}), none: null};
  const hCore = cyl(spin, 0.1, 0.1, 1.2, coreM.copper, 0, 0, 0, {rz: Math.PI / 2, seg: 24});
  const hCover = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.95, 32, 1, true, 0, Math.PI * 1.5), coverM.plastic, spin, 0, 0, 0, {rz: Math.PI / 2});
  const hCoverEnd = mesh(new THREE.RingGeometry(0.1, 0.2, 32, 1, 0, Math.PI * 1.5), coverM.plastic, spin, 0.475, 0, 0, {ry: Math.PI / 2});
  [hCore, hCover, hCoverEnd].forEach(m => { m.userData.holo = true; });
  const coreRing = ring(holo, -0.55, 0, 0.25, 0.4, 0xffd166); coreRing.visible = false;
  const coverRing = ring(holo, 0.3, 0.25, 0.2, 0.45, 0xffd166); coverRing.visible = false;
  holo.visible = false; beam.visible = false; holoGlow.visible = false;
  // robotic test hand
  const hand = new THREE.Group(); g.add(hand);
  const handM = M(0xe9eef5, {metal: 0.3, rough: 0.35}), jointM = Mu(0x4ff0ff, {emissive: 0x4ff0ff, ei: 0.8});
  cyl(hand, 0.06, 0.07, 0.7, handM, 0, 0.45, 0, {seg: 12});
  sph(hand, 0.07, jointM, 0, 0.1, 0, {seg: 12, seg2: 8});
  rbox(hand, 0.22, 0.1, 0.24, 0.04, handM, 0, 0.0, 0);
  for (const dx of [-0.07, 0, 0.07]) cyl(hand, 0.025, 0.022, 0.16, handM, dx, -0.1, 0.06, {rx: 0.5, seg: 8});
  const handHome = V(0.1, 1.6, -3.1);
  hand.position.copy(handHome); hand.visible = false;
  const shield = badge(g, 'ok', 0.1, 0.9, -3.0, 0.45); shield.visible = false;
  const zap = badge(g, 'warn', 0.1, 0.9, -3.0, 0.45); zap.visible = false;
  const zapGlow = glow(g, 0xff4d5e, 1.6, 0.1, 0.2, -3.25, 0);

  const api = {
    id,
    lampPos: V(lx, 1.62, lz),
    view: {target: V(cx + 0.1, 0.9, -3.2), fit: [4.9, 2.6], pitch: 0.2, yaw: 0, fov: 54},
    core: 'copper', cover: 'plastic',
    showHolo(on) {
      holo.visible = on; beam.visible = on; holoGlow.visible = on;
      if (on) { holo.scale.setScalar(0.01); tween(600, k => holo.scale.setScalar(Math.max(0.01, k)), ease.outBack); }
    },
    setDesign(core, cover) {
      this.core = core; this.cover = cover;
      hCore.material = coreM[core] || coreM.copper;
      const cm = coverM[cover];
      hCover.visible = hCoverEnd.visible = !!cm;
      if (cm) { hCover.material = cm; hCoverEnd.material = cm; }
      spin.scale.setScalar(1.12); tween(300, k => spin.scale.setScalar(1.12 - 0.12 * k), ease.outBack);
    },
    highlight(part) { coreRing.visible = part === 'core'; coverRing.visible = part === 'cover'; },
    async test(core, cover) {
      planned.visible = false;
      shield.visible = zap.visible = false;
      // build the wire along the floor
      wireCore.material = coreM[core];
      wireCore.visible = true;
      wireCover.visible = cover !== 'none';
      wireCover.material = cover === 'alu' ? Mu(0xc9ced6, {metal: 0.9, rough: 0.25}) : Mu(0xf2c14e, {rough: 0.35, opacity: 0.55, depthWrite: false});
      const count = coreGeo.index.count, countC = coverGeo.index.count;
      sfx.whoosh();
      await tween(900, k => { coreGeo.setDrawRange(0, Math.floor(count * k / 6) * 6); coverGeo.setDrawRange(0, Math.floor(countC * k / 6) * 6); });
      coreGeo.setDrawRange(0, Infinity); coverGeo.setDrawRange(0, Infinity);
      const lights = core === 'copper';
      flow.start(lights ? 1 : 0.06);
      sfx.hum();
      await wait(700);
      if (lights) { await house.lamps.living.set(true); } else { sfx.noLight(); await wait(700); }
      // the robotic hand touches the wire
      hand.visible = true;
      const touch = V(0.1, 0.2, -3.27);
      await tween(800, k => hand.position.lerpVectors(handHome, touch, k), ease.inOutCubic);
      const safe = cover === 'plastic';
      if (lights && !safe) {
        sfx.zap(); zap.visible = true;
        await tween(900, k => { zapGlow.material.opacity = (1 - k) * (0.6 + Math.random() * 0.4); hand.position.x = touch.x + Math.sin(k * 60) * 0.03 * (1 - k); });
        sfx.alarm();
      } else {
        sfx.good(); shield.visible = true;
        await wait(800);
      }
      await tween(600, k => hand.position.lerpVectors(touch, handHome, k), ease.inOutCubic);
      hand.visible = false;
      flow.end();
      return {lights, safe};
    },
    async reset() {
      shield.visible = zap.visible = false;
      await house.lamps.living.set(false);
      wireCore.visible = wireCover.visible = false; planned.visible = true;
    },
    finish() { shield.visible = zap.visible = false; holo.visible = beam.visible = holoGlow.visible = false; flow.end(); },
    frame(dt, t) {
      flow.frame(dt);
      if (holo.visible) { spin.rotation.x = t * 0.6; holo.position.y = 1.25 + Math.sin(t * 1.5) * 0.04; beam.material.opacity = 0.1 + Math.sin(t * 4) * 0.03; }
      if (planned.visible) planned.material.opacity = 0.35 + Math.sin(t * 3) * 0.2;
    },
  };
  house.registerLamp(id, {pos: api.lampPos, lightPos: V(0.9, 1.9, -3.0), bulb: lampBulb, intensity: 30});
  return api;
}

// ================================================================== BEDROOM — the smart switch (إ-1 + analysing the path)
function buildBedroom(world, house) {
  const id = 'bedroom', r = ROOMS[id], g = house.group(id), y0 = r.y0, cx = (r.x0 + r.x1) / 2;
  // star decals
  const starTex = canvasTexture(64, 64, c => { c.fillStyle = '#fff6c2'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 12 : 28; c[i ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } c.fill(); });
  for (let i = 0; i < 9; i++) { const s = mesh(new THREE.PlaneGeometry(0.18, 0.18), new THREE.MeshBasicMaterial({map: starTex, transparent: true, opacity: 0.55}), g, 2.2 + i * 0.6, y0 + 2.4 + Math.sin(i * 1.7) * 0.25, -D + 0.015); s.rotation.z = i; }
  // bed
  const bx = 5.6;
  box(g, 2.0, 0.35, 2.4, MAT.woodDark, bx, y0 + 0.2, -3.8);
  box(g, 2.1, 1.1, 0.12, MAT.woodDark, bx, y0 + 0.6, -4.95);
  rbox(g, 1.9, 0.22, 2.3, 0.08, MAT.white, bx, y0 + 0.48, -3.8);
  rbox(g, 1.95, 0.12, 1.6, 0.06, M(0x6b5aa8, {rough: 1}), bx, y0 + 0.62, -3.45);
  rbox(g, 1.95, 0.05, 0.3, 0.02, M(0xf4efe6, {rough: 1}), bx, y0 + 0.67, -4.2);
  rbox(g, 0.75, 0.18, 0.4, 0.08, M(0xfff3e0, {rough: 1}), bx - 0.45, y0 + 0.68, -4.55);
  rbox(g, 0.75, 0.18, 0.4, 0.08, M(0xfff3e0, {rough: 1}), bx + 0.45, y0 + 0.68, -4.55);
  blobShadow(g, 2.6, 3.0, bx, y0 + 0.015, -3.8, 0.5);
  // nightstand + small book
  rbox(g, 0.55, 0.55, 0.45, 0.03, MAT.woodLight, 4.2, y0 + 0.28, -4.6);
  box(g, 0.3, 0.06, 0.22, M(0x3b82c4), 4.2, y0 + 0.59, -4.6, {ry: 0.3});
  // rug
  rbox(g, 2.4, 0.02, 1.6, 0.01, M(0xd8c8f0, {rough: 1}), 3.2, y0 + 0.012, -2.4);
  // wardrobe on the right wall front
  rbox(g, 0.7, 2.2, 1.3, 0.03, M(0xf2ede4), r.x1 - 0.45, y0 + 1.1, -1.2);
  box(g, 0.02, 2.0, 0.02, MAT.woodDark, r.x1 - 0.79, y0 + 1.1, -1.2);
  // door on the back wall
  const dx = 0.95;
  box(g, 1.0, 2.15, 0.06, M(0x9c6b43, {rough: 0.7}), dx, y0 + 1.075, -D + 0.04);
  box(g, 1.14, 0.08, 0.08, MAT.white, dx, y0 + 2.19, -D + 0.05);
  for (const s of [-1, 1]) box(g, 0.07, 2.2, 0.08, MAT.white, dx + s * 0.54, y0 + 1.1, -D + 0.05);
  sph(g, 0.04, M(0xe0b04f, {metal: 0.8, rough: 0.3}), dx + 0.35, y0 + 1.05, -D + 0.1, {seg: 10, seg2: 8});
  // ceiling lantern (target lamp)
  const lampPos = V(3.4, y0 + 2.35, -2.6);
  const lantern = pendantLamp(g, lampPos.x, lampPos.y, lampPos.z, {style: 'lantern', cord: 0.25});

  // the room circuit (X-ray), with the three candidate places
  const zW = -D + 0.07;
  const slots = {A: V(1.75, y0 + 1.15, zW), B: V(2.9, y0 + 2.62, zW), C: V(2.55, y0 + 0.08, -4.25)};
  const loop = wirePath([[lampPos.x, y0 + H - 0.05, lampPos.z], [lampPos.x, y0 + H - 0.05, zW], [2.9, y0 + H - 0.05, zW], [2.9, y0 + 1.15, zW], [1.75, y0 + 1.15, zW], [1.75, y0 + H - 0.12, zW], [1.75, y0 + H - 0.12, lampPos.z + 0.15], [lampPos.x - 0.1, y0 + H - 0.12, lampPos.z + 0.15]], 0.12);
  const loopMat = new THREE.MeshBasicMaterial({color: 0x4ff0ff, transparent: true, opacity: 0.75, depthWrite: false});
  const loopMesh = mesh(new THREE.TubeGeometry(loop, 300, 0.028, 6), loopMat, g); loopMesh.renderOrder = 4;
  const stubPath = wirePath([[2.25, y0 + 0.45, zW], [2.25, y0 + 0.05, -D + 0.25], [2.4, y0 + 0.05, -4.35], [2.55, y0 + 0.05, -4.25]], 0.1);
  const stubMesh = mesh(new THREE.TubeGeometry(stubPath, 60, 0.028, 6), new THREE.MeshBasicMaterial({color: 0xa9b8cc, transparent: true, opacity: 0.85}), g);
  const flow = new Flow(g, loop, {n: 12, size: 0.13, color: 0xffe08a});
  const slotRings = {}, slotBadges = {}, slotHits = {};
  for (const [k, p] of Object.entries(slots)) {
    slotRings[k] = ring(g, p.x, p.y, p.z + 0.05, 0.5, 0xffd166);
    slotBadges[k] = badge(g, k, p.x + 0.28, p.y + 0.28, p.z + 0.06, 0.3);
    const holder = new THREE.Group(); holder.position.copy(p); g.add(holder);
    hitProxy(holder, 0.6, 0.6, 0.3);
    world.addPickable(holder, 'slot:' + k);
    slotHits[k] = holder;
  }
  // the switch (appears where it is installed)
  const sw = new THREE.Group(); sw.visible = false; g.add(sw);
  const plate = rbox(sw, 0.24, 0.32, 0.05, 0.03, Mu(0xf7f5f0, {rough: 0.45}), 0, 0, 0.025);
  const rocker = new THREE.Group(); rocker.position.z = 0.06; sw.add(rocker);
  const rockerMesh = rbox(rocker, 0.1, 0.16, 0.05, 0.02, Mu(0xe9ecef, {rough: 0.4}), 0, 0, 0);
  const contact = box(sw, 0.16, 0.03, 0.02, MAT.copper, 0, -0.2, 0.04); contact.visible = false;
  hitProxy(sw, 0.5, 0.6, 0.3);
  world.addPickable(sw, 'switch');
  const state = {slot: null, on: false, powered: false};

  const api = {
    id, slots, lampPos, state,
    view: {target: V(3.0, y0 + 1.3, -3.4), fit: [5.2, 2.9], pitch: 0.12, yaw: 0.06, fov: 54},
    showSlots(on) { for (const k of 'ABC') { slotRings[k].visible = on; slotBadges[k].visible = on; slotHits[k].userData.pickEnabled = on; } },
    async place(slot) {
      state.slot = slot; state.on = false;
      const p = slots[slot];
      sw.position.copy(p);
      sw.rotation.set(slot === 'C' ? -Math.PI / 2 : 0, 0, 0);
      if (slot === 'C') sw.position.y = y0 + 0.04;
      sw.visible = true; sw.scale.setScalar(0.01);
      sfx.pop();
      await tween(450, k => sw.scale.setScalar(Math.max(0.01, k)), ease.outBack);
      rocker.rotation.x = 0.35;
      loopMat.color.setHex(0x4ff0ff);
    },
    hidePlaced() { sw.visible = false; state.slot = null; },
    async powerOn() {
      state.powered = true;
      // with the switch outside the loop, the loop is already closed: the lamp lights at once
      if (state.slot === 'C') { flow.start(1); await house.lamps.bedroom.set(true); }
    },
    async toggle() {
      state.on = !state.on;
      sfx.click();
      await tween(160, k => { rocker.rotation.x = state.on ? 0.35 - 0.7 * k : -0.35 + 0.7 * k; });
      if (!state.powered) return state.on;
      if (state.slot === 'C') { sfx.near(); return state.on; }
      if (state.on) { flow.start(1); house.lamps.bedroom.set(true, {flicker: false}); }
      else { flow.end(); house.lamps.bedroom.set(false); }
      return state.on;
    },
    async unpower() { state.powered = false; state.on = false; flow.end(); await house.lamps.bedroom.set(false); rocker.rotation.x = 0.35; },
    setSwitchLook(cover, contactMat) {
      plate.material = cover === 'plastic' ? Mu(0xf7f5f0, {rough: 0.45}) : cover === 'iron' ? Mu(0x8a939e, {metal: 0.8, rough: 0.35}) : Mu(0xe08a4f, {metal: 0.8, rough: 0.3});
      rockerMesh.material = plate.material;
      contact.visible = !!contactMat;
      if (contactMat) contact.material = contactMat === 'copper' ? MAT.copper : contactMat === 'rubber' ? M(0x333333, {rough: 0.9}) : MAT.woodLight;
    },
    showContact(on) {
      contact.visible = on;
      if (on) { plate.material.transparent = true; plate.material.opacity = 0.35; plate.material.depthWrite = false; }
      else { plate.material.opacity = 1; plate.material.transparent = false; plate.material.depthWrite = true; }
    },
    frame(dt) { flow.frame(dt); },
  };
  api.showLoop = on => { loopMesh.visible = on; stubMesh.visible = on; };
  api.showSlots(false); api.showLoop(false);
  house.registerLamp(id, {pos: lampPos, lightPos: V(3.9, y0 + 2.2, -2.6), bulb: lantern, intensity: 32, glowSize: 2.2, distance: 6});
  return api;
}

// ================================================================== PLAYROOM — the balloon mystery (إ-2)
function buildPlayroom(world, house) {
  const id = 'playroom', r = ROOMS[id], g = house.group(id), y0 = r.y0, cx = (r.x0 + r.x1) / 2;
  // toy shelf + toys
  const sx = -6.75;
  rbox(g, 1.5, 1.5, 0.45, 0.03, M(0xffffff), sx, y0 + 0.75, -4.7);
  for (const yy of [0.5, 1.0]) box(g, 1.4, 0.04, 0.42, M(0xe9e4da), sx, y0 + yy, -4.66);
  const toyCols = [0xff6b6b, 0xffd166, 0x4dabf7, 0x69db7c, 0xc38bff];
  for (let i = 0; i < 5; i++) rbox(g, 0.2, 0.2, 0.2, 0.03, M(toyCols[i], {rough: 0.6}), sx - 0.5 + i * 0.25, y0 + 0.62, -4.6);
  sph(g, 0.18, M(0xff6b6b, {rough: 0.5}), sx - 0.35, y0 + 1.2, -4.6);
  // teddy bear
  const tb = new THREE.Group(); tb.position.set(-6.9, y0, -2.6); tb.rotation.y = 0.6; g.add(tb);
  const fur = M(0xb07a4a, {rough: 1}), snout = M(0xe8c39e, {rough: 1});
  sph(tb, 0.32, fur, 0, 0.32, 0, {seg: 16, seg2: 12}); sph(tb, 0.24, fur, 0, 0.78, 0, {seg: 16, seg2: 12});
  for (const s of [-1, 1]) { sph(tb, 0.09, fur, s * 0.17, 0.98, 0, {seg: 10, seg2: 8}); sph(tb, 0.11, fur, s * 0.28, 0.38, 0.12, {seg: 10, seg2: 8}); sph(tb, 0.12, fur, s * 0.17, 0.08, 0.2, {seg: 10, seg2: 8}); sph(tb, 0.03, MAT.black, s * 0.08, 0.84, 0.21, {seg: 8, seg2: 6}); }
  sph(tb, 0.09, snout, 0, 0.74, 0.2, {seg: 10, seg2: 8}); sph(tb, 0.03, MAT.black, 0, 0.77, 0.28, {seg: 8, seg2: 6});
  blobShadow(g, 0.9, 0.9, -6.9, y0 + 0.015, -2.6);
  // blocks spelling out a word-free pile
  [[-1.2, -1.4, 0xff6b6b], [-0.85, -1.5, 0x4dabf7], [-1.05, -1.45, 0xffd166, 1]].forEach(([x, z, c, up]) => rbox(g, 0.28, 0.28, 0.28, 0.03, M(c, {rough: 0.6}), x, y0 + 0.14 + (up ? 0.28 : 0), z, {ry: x}));
  // toy rocket
  const rk = new THREE.Group(); rk.position.set(-0.75, y0, -4.4); g.add(rk);
  cyl(rk, 0.16, 0.16, 0.7, M(0xf1f3f5, {rough: 0.4}), 0, 0.55, 0, {seg: 16}); mesh(new THREE.ConeGeometry(0.16, 0.3, 16), M(0xff6b6b), rk, 0, 1.05, 0);
  for (let i = 0; i < 3; i++) { const f = box(rk, 0.02, 0.3, 0.2, M(0xff6b6b), Math.cos(i * 2.1) * 0.16, 0.3, Math.sin(i * 2.1) * 0.16); f.rotation.y = -i * 2.1; }
  sph(rk, 0.06, Mu(0x7bdff2, {rough: 0.2, metal: 0.3}), 0, 0.72, 0.15, {seg: 10, seg2: 8});

  // doll on a little stool, with soft hair that rises near the charged balloon
  const doll = new THREE.Group(); doll.position.set(-4.75, y0, -3.7); g.add(doll);
  rbox(doll, 0.6, 0.4, 0.5, 0.06, M(0x4dabf7, {rough: 0.7}), 0, 0.2, 0);
  const shirt = M(0xff8fab, {rough: 0.9}), skin = M(0xf2c9a0, {rough: 0.8});
  mesh(new THREE.CapsuleGeometry(0.2, 0.25, 6, 14), shirt, doll, 0, 0.72, 0);
  for (const s of [-1, 1]) { const a = mesh(new THREE.CapsuleGeometry(0.06, 0.25, 4, 8), shirt, doll, s * 0.25, 0.72, 0.05); a.rotation.z = s * 0.4; mesh(new THREE.CapsuleGeometry(0.07, 0.25, 4, 8), M(0x3b5b92, {rough: 0.9}), doll, s * 0.1, 0.45, 0.2, {rx: Math.PI / 2}); }
  const head = new THREE.Group(); head.position.set(0, 1.18, 0); doll.add(head);
  sph(head, 0.26, skin, 0, 0, 0, {seg: 24, seg2: 18});
  for (const s of [-1, 1]) { sph(head, 0.035, MAT.black, s * 0.09, 0.02, 0.235, {seg: 10, seg2: 8}); const ck = sph(head, 0.04, new THREE.MeshBasicMaterial({color: 0xff9aa2, transparent: true, opacity: 0.6}), s * 0.15, -0.06, 0.21, {seg: 8, seg2: 6}); ck.scale.z = 0.3; }
  const mouth = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI), M(0x9b3a3a), head, 0, -0.08, 0.24); mouth.rotation.z = Math.PI;
  const hairM = M(0x5a3825, {rough: 0.95});
  const strands = [];
  for (let i = 0; i < 46; i++) {
    const u = (i * 0.618) % 1, v = i / 46;
    const theta = u * Math.PI * 2, phi = 0.15 + v * 1.25; // around the top and the back
    if (Math.cos(theta) > 0.55 && phi > 0.9) continue; // keep the face clear
    const n = V(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta));
    if (n.z > 0.62) continue;
    const pivot = new THREE.Group(); pivot.position.copy(n.clone().multiplyScalar(0.24)); head.add(pivot);
    const s = mesh(new THREE.CapsuleGeometry(0.035, 0.2, 3, 6), hairM, pivot, 0, 0.12, 0);
    // rest: lying down along the head; standing: pointing out
    const out = n.clone();
    const down = n.clone().add(V(0, -1.6, -0.3)).normalize();
    const lie = new THREE.Vector3().crossVectors(n, new THREE.Vector3().crossVectors(down, n)).normalize();
    const qRest = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), lie.lengthSq() > 0.01 ? lie : down);
    const qUp = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out);
    pivot.quaternion.copy(qRest);
    strands.push({pivot, qRest, qUp, jitter: Math.random() * 6});
  }
  // a thick hair cap so the head never looks bald
  const cap = mesh(new THREE.SphereGeometry(0.27, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM, head, 0, 0.0, -0.02);
  cap.rotation.x = -0.45;
  blobShadow(g, 1.0, 0.8, -4.75, y0 + 0.015, -3.7);
  // balloon
  const balloon = new THREE.Group(); g.add(balloon);
  const bMat = Mu(0xff3b5c, {rough: 0.22, metal: 0.05});
  const bBody = sph(balloon, 0.3, bMat, 0, 0, 0, {seg: 28, seg2: 20}); bBody.scale.y = 1.18;
  mesh(new THREE.ConeGeometry(0.05, 0.08, 10), bMat, balloon, 0, -0.38, 0, {rx: Math.PI});
  const shine = sph(balloon, 0.07, new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.6}), -0.1, 0.14, 0.24, {seg: 10, seg2: 8}); shine.scale.set(0.6, 1, 0.4);
  const strPts = [V(0, -0.42, 0), V(0.05, -0.7, 0.02), V(-0.04, -0.95, 0), V(0.02, -1.15, 0.02)];
  const stringMesh = tube(strPts, 0.006, M(0xf8f9fa), balloon, {seg: 30});
  hitProxy(balloon, 0.9, 1.0, 0.8, 0, 0, 0);
  world.addPickable(balloon, 'balloon');
  const bRest = V(-4.1, y0 + 1.55, -3.45);
  const rubCenter = V(-4.75, y0 + 1.62, -3.62);
  balloon.position.copy(bRest);
  const minus = [];
  for (let i = 0; i < 16; i++) {
    const th = i * 2.4, ph = 0.5 + (i % 5) * 0.4;
    const s = badge(balloon, 'minus', Math.sin(ph) * Math.cos(th) * 0.32, Math.cos(ph) * 0.34, Math.sin(ph) * Math.sin(th) * 0.32 + 0.06, 0.13);
    s.visible = false; minus.push(s);
  }
  const balloonRing = ring(g, bRest.x, bRest.y, bRest.z + 0.3, 0.9, 0xffd166); balloonRing.visible = false;
  // little table with paper bits
  const tx = -2.5, tz = -3.0, ty = y0 + 0.55;
  rbox(g, 1.0, 0.06, 0.7, 0.03, M(0xffd166, {rough: 0.6}), tx, ty, tz);
  for (const [dx, dz] of [[-0.42, -0.28], [0.42, -0.28], [-0.42, 0.28], [0.42, 0.28]]) cyl(g, 0.035, 0.035, 0.52, M(0x4dabf7), tx + dx, y0 + 0.26, tz + dz, {seg: 8});
  const bits = [];
  const bitCols = [0xffffff, 0xfff3b0, 0xb8f2e6, 0xffd6e0, 0xcfe8ff];
  for (let i = 0; i < 16; i++) {
    const b = box(g, 0.11, 0.006, 0.075, M(bitCols[i % 5], {rough: 0.9, side: THREE.DoubleSide}), tx - 0.3 + (i % 4) * 0.2 + Math.random() * 0.06, ty + 0.035, tz - 0.2 + Math.floor(i / 4) * 0.13 + Math.random() * 0.05, {ry: Math.random() * 3});
    bits.push({m: b, rest: b.position.clone(), restRot: b.rotation.clone()});
  }
  const paperHit = new THREE.Group(); paperHit.position.set(tx, ty + 0.1, tz); g.add(paperHit); hitProxy(paperHit, 1.0, 0.4, 0.7);
  world.addPickable(paperHit, 'paper');
  const paperRing = ring(g, tx, ty + 0.3, tz, 0.8, 0xffd166); paperRing.visible = false;
  // star lamp (target)
  const lampPos = V(cx, y0 + 2.35, -2.5);
  const star = pendantLamp(g, lampPos.x, lampPos.y, lampPos.z, {style: 'star', cord: 0.3});

  let charge = 0, frizz = 0, frizzTarget = 0, rubbing = null, onCharge = null, chargeResolve = null;
  const setCharge = c => {
    charge = Math.min(1, c);
    const n = Math.round(charge * minus.length);
    minus.forEach((m, i) => { m.visible = i < n; });
    onCharge?.(charge);
    if (charge >= 1 && chargeResolve) { const r = chargeResolve; chargeResolve = null; r(); }
  };
  const api = {
    id, lampPos,
    view: {target: V(cx + 0.3, y0 + 1.0, -3.4), fit: [5.4, 2.6], pitch: 0.14, yaw: -0.05, fov: 54},
    get charge() { return charge; },
    showBalloonHint(on) { balloonRing.visible = on; },
    showPaperHint(on) { paperRing.visible = on; },
    async moveBalloonToHair() {
      const from = balloon.position.clone();
      await tween(700, k => balloon.position.lerpVectors(from, rubCenter.clone().add(V(0.25, -0.05, 0.12)), k), ease.inOutCubic);
    },
    // returns a drag handler that rubs the balloon on the doll's hair
    rubHandler(onProgress) {
      onCharge = onProgress;
      const base = rubCenter.clone().add(V(0.25, -0.05, 0.12));
      let last = 0;
      return {
        down: (e, w) => { const hit = w.pickAt(e); if (hit?.id === 'balloon') { rubbing = {acc: 0}; return true; } return false; },
        move: (e, w, dx, dy) => {
          if (!rubbing) return;
          rubbing.acc += Math.abs(dx) + Math.abs(dy) * 0.6;
          const off = Math.max(-0.32, Math.min(0.32, (balloon.position.x - base.x) - dx * 0.004));
          balloon.position.set(base.x + off, base.y + Math.abs(off) * 0.25, base.z);
          if (rubbing.acc > 26) {
            rubbing.acc = 0;
            setCharge(charge + 0.055);
            frizzTarget = Math.min(0.85, charge * 0.9);
            const now = performance.now();
            if (now - last > 90) { sfx.rub(); if (Math.random() < 0.5) sfx.crackle(); last = now; }
          }
        },
        up: () => { rubbing = null; },
      };
    },
    waitCharged() { return charge >= 1 ? Promise.resolve() : new Promise(r => { chargeResolve = r; }); },
    async autoRub() {
      const base = rubCenter.clone().add(V(0.25, -0.05, 0.12));
      while (charge < 1) {
        for (const k of [0.3, -0.3]) {
          const from = balloon.position.x;
          await tween(170, t => { balloon.position.x = from + (base.x + k - from) * t; });
          sfx.rub();
        }
        setCharge(charge + 0.12);
        frizzTarget = Math.min(0.85, charge * 0.9);
        if (Math.random() < 0.6) sfx.crackle();
      }
      await tween(250, t => { balloon.position.x += (base.x - balloon.position.x) * t; });
    },
    async balloonToPaper() {
      const from = balloon.position.clone();
      const to = V(tx, ty + 0.75, tz);
      frizzTarget = 0.9; // the hair reaches towards the balloon as it passes
      await tween(1100, k => { balloon.position.lerpVectors(from, to, k); balloon.position.y += Math.sin(k * Math.PI) * 0.25; }, ease.inOutCubic);
      frizzTarget = 0.5;
      await wait(250);
      // paper bits jump up and stick to the balloon
      const jobs = bits.map((b, i) => {
        const th = i * 2.39996, ph = 0.25 + (i % 5) * 0.17;
        const n = V(Math.sin(ph) * Math.cos(th), -Math.cos(ph), Math.sin(ph) * Math.sin(th));
        const target = V(to.x + n.x * 0.315, to.y + n.y * 0.37, to.z + n.z * 0.315);
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().negate());
        const q0 = b.m.quaternion.clone();
        return tween(520, k => {
          b.m.position.lerpVectors(b.rest, target, k);
          b.m.quaternion.slerpQuaternions(q0, q, Math.min(1, k));
        }, ease.outBack, 60 * i).then(() => { balloon.attach(b.m); if (i % 3 === 0) sfx.stick(); });
      });
      sfx.crackle();
      await Promise.all(jobs);
      return to;
    },
    async lift() {
      // carry the stuck bits a little to show the pull
      const y = balloon.position.y;
      await tween(800, k => {
        const d = Math.sin(k * Math.PI) * 0.12;
        balloon.position.y = y + d;
        bits.forEach(b => { b.m.position.y += 0; });
      });
    },
    hairStand(v) { frizzTarget = v; },
    frame(dt, t) {
      frizz += (frizzTarget - frizz) * Math.min(1, dt * 4);
      for (const s of strands) {
        s.pivot.quaternion.slerpQuaternions(s.qRest, s.qUp, Math.min(1, frizz + Math.sin(t * 6 + s.jitter) * 0.03 * frizz));
      }
      if (!rubbing) balloon.rotation.z = Math.sin(t * 1.3) * 0.06;

    },
  };
  house.registerLamp(id, {pos: lampPos, bulb: star, intensity: 32, color: 0xffe3a0, distance: 6});
  return api;
}

// ================================================================== KITCHEN — the safety inspector (إ-3)
function buildKitchen(world, house) {
  const id = 'kitchen', r = ROOMS[id], g = house.group(id), cx = (r.x0 + r.x1) / 2;
  // backsplash tiles
  const tiles = canvasTexture(256, 128, c => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#cfd8e3'; c.lineWidth = 2; for (let y = 0; y <= 128; y += 21) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } for (let y = 0; y < 6; y++) for (let x = 0; x <= 8; x++) { c.beginPath(); c.moveTo(x * 32 + (y % 2) * 16, y * 21); c.lineTo(x * 32 + (y % 2) * 16, y * 21 + 21); c.stroke(); } });
  tiles.wrapS = THREE.RepeatWrapping; tiles.repeat.set(2, 1);
  mesh(new THREE.PlaneGeometry(4.0, 0.75), new THREE.MeshStandardMaterial({map: tiles, roughness: 0.4}), g, -5.6, 1.3, -D + 0.015);
  // counter along the back wall (from x -7.6 to -3.6)
  const cabM = M(0x5aa1c9, {rough: 0.6}), topM = M(0xf1efe9, {rough: 0.35});
  rbox(g, 4.0, 0.86, 0.66, 0.02, cabM, -5.6, 0.43, -4.65);
  box(g, 4.1, 0.06, 0.72, topM, -5.6, 0.89, -4.64);
  for (let i = 0; i < 5; i++) { box(g, 0.02, 0.7, 0.01, M(0x3f7fa5), -7.4 + i * 0.8, 0.45, -4.31); box(g, 0.16, 0.03, 0.03, MAT.steel, -7.25 + i * 0.8, 0.72, -4.3); }
  rbox(g, 4.0, 0.7, 0.4, 0.02, cabM, -5.6, 2.35, -4.78);
  // sink + tap
  box(g, 0.7, 0.03, 0.45, M(0xaab4bf, {metal: 0.8, rough: 0.3}), -6.9, 0.915, -4.62);
  const tap = tube([[-6.9, 0.92, -4.9], [-6.9, 1.2, -4.9], [-6.9, 1.25, -4.7], [-6.9, 1.12, -4.62]], 0.025, MAT.steel, g, {tension: 0.4});
  // stove
  box(g, 0.8, 0.03, 0.55, MAT.black, -3.95, 0.92, -4.62);
  for (const [dx, dz] of [[-0.18, -0.12], [0.18, -0.12], [-0.18, 0.12], [0.18, 0.12]]) mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 18), M(0x555b66), g, -3.95 + dx, 0.94, -4.62 + dz, {rx: Math.PI / 2});
  // fridge on the left wall
  rbox(g, 0.85, 2.15, 0.8, 0.06, M(0xe9eef3, {rough: 0.3, metal: 0.2}), -7.3, 1.08, -2.95);
  box(g, 0.03, 0.5, 0.05, MAT.steel, -6.86, 1.4, -2.65); box(g, 0.02, 0.02, 0.8, M(0xb9c2cc), -6.87, 1.55, -2.95);
  // dining table and stools in the front
  const dtx = -4.2, dtz = -2.0;
  rbox(g, 1.3, 0.07, 0.8, 0.03, MAT.woodLight, dtx, 0.76, dtz);
  for (const [dx, dz] of [[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]]) cyl(g, 0.035, 0.035, 0.74, MAT.woodDark, dtx + dx, 0.37, dtz + dz, {seg: 8});
  for (const s of [-1, 1]) { cyl(g, 0.2, 0.2, 0.06, M(0xff8c42), dtx + s * 0.95, 0.5, dtz, {seg: 16}); cyl(g, 0.03, 0.03, 0.47, MAT.woodDark, dtx + s * 0.95, 0.24, dtz, {seg: 8}); }
  blobShadow(g, 1.8, 1.2, dtx, 0.015, dtz);

  // ---- hazards and safe decoys
  const items = {};
  const add = (key, kind, pos, build, size = [0.6, 0.5, 0.5]) => {
    const h = new THREE.Group(); h.position.copy(pos); g.add(h);
    build(h);
    hitProxy(h, ...size);
    world.addPickable(h, 'hz:' + key);
    items[key] = {key, kind, group: h, found: false, pos};
  };
  // H1 damaged cord of the mixer on the table
  add('cord', 'hazard', V(dtx + 0.2, 0.8, dtz), h => {
    rbox(h, 0.22, 0.32, 0.22, 0.05, M(0xd9443b, {rough: 0.4}), 0, 0.16, 0);
    cyl(h, 0.1, 0.12, 0.24, Mu(0xd7f0ff, {opacity: 0.6, rough: 0.1}), 0, 0.44, 0, {seg: 16});
    const cordM = M(0x222831, {rough: 0.5});
    const p = wirePath([[0.1, 0.05, 0.05], [0.45, 0.0, 0.25], [0.62, -0.01, 0.1]], 0.12);
    mesh(new THREE.TubeGeometry(p, 30, 0.025, 8), cordM, h);
    const bare = tube([[0.62, -0.01, 0.1], [0.68, 0.0, 0.08], [0.72, -0.01, 0.06]], 0.016, MAT.copper, h, {seg: 12});
    for (let i = 0; i < 3; i++) tube([[0.68, 0, 0.08], [0.72 + i * 0.02, 0.03, 0.12 - i * 0.03]], 0.004, MAT.copper, h, {seg: 4});
    const p2 = wirePath([[0.72, -0.01, 0.06], [0.95, -0.02, 0.0], [1.0, -0.4, 0.0], [1.0, -0.78, 0.1]], 0.1);
    mesh(new THREE.TubeGeometry(p2, 30, 0.025, 8), cordM, h);
  }, [1.2, 0.6, 0.6]);
  // H2 spilt water next to the kettle socket
  socket(g, -6.1, 1.2, -D + 0.01);
  add('water', 'hazard', V(-6.05, 0.92, -4.5), h => {
    const k = new THREE.Group(); k.position.set(0.35, 0, -0.05); h.add(k);
    cyl(k, 0.13, 0.16, 0.3, M(0xdde3ea, {metal: 0.6, rough: 0.25}), 0, 0.15, 0, {seg: 18});
    box(k, 0.05, 0.18, 0.04, MAT.black, 0.16, 0.18, 0);
    mesh(new THREE.ConeGeometry(0.04, 0.12, 8), M(0xdde3ea, {metal: 0.6, rough: 0.25}), k, -0.17, 0.22, 0, {rz: 1.2});
    tube([[0.08, 0.04, -0.12], [0, 0.04, -0.28], [-0.05, 0.28, -0.42]], 0.015, MAT.black, h, {seg: 20});
    const puddle = mesh(new THREE.CircleGeometry(0.26, 24), Mu(0x8fd3ff, {opacity: 0.7, rough: 0.05, metal: 0.2}), h, -0.08, 0.004, 0.02, {rx: -Math.PI / 2});
    puddle.scale.set(1.4, 1, 1);
    const cup = new THREE.Group(); cup.position.set(-0.28, 0.06, 0.05); cup.rotation.z = Math.PI / 2; h.add(cup);
    cyl(cup, 0.06, 0.05, 0.14, M(0xffd166, {rough: 0.4}), 0, 0, 0, {seg: 14, open: true});
  }, [0.9, 0.5, 0.5]);
  // H3 fork in the toaster
  socket(g, -4.55, 1.2, -D + 0.01);
  add('fork', 'hazard', V(-4.7, 0.92, -4.6), h => {
    rbox(h, 0.36, 0.24, 0.22, 0.05, M(0xc9ced6, {metal: 0.7, rough: 0.3}), 0, 0.12, 0);
    for (const dz of [-0.05, 0.05]) box(h, 0.24, 0.01, 0.03, MAT.black, 0, 0.245, dz);
    const f = new THREE.Group(); f.position.set(0.04, 0.25, -0.05); f.rotation.z = -0.25; h.add(f);
    box(f, 0.025, 0.3, 0.012, MAT.steel, 0, 0.18, 0);
    for (const dx of [-0.02, 0, 0.02]) box(f, 0.006, 0.1, 0.008, MAT.steel, dx, 0.0, 0);
    tube([[-0.18, 0.05, -0.08], [-0.15, 0.1, -0.25], [0.15, 0.28, -0.38]], 0.014, MAT.black, h, {seg: 20});
  }, [0.6, 0.7, 0.5]);
  // H4 overloaded power strip on the floor
  add('strip', 'hazard', V(-6.5, 0.03, -1.4), h => {
    rbox(h, 0.7, 0.07, 0.16, 0.02, MAT.white, 0, 0.035, 0);
    const cols = [0x222831, 0xd9443b, 0x2b6cb0, 0x2f9e44, 0xf08c00];
    for (let i = 0; i < 5; i++) {
      rbox(h, 0.09, 0.09, 0.09, 0.015, M(cols[i], {rough: 0.5}), -0.26 + i * 0.13, 0.11, 0);
      const ang = -1 + i * 0.5;
      tube([[-0.26 + i * 0.13, 0.12, 0], [-0.26 + i * 0.13 + Math.sin(ang) * 0.3, 0.02, Math.cos(ang) * 0.4], [-0.26 + i * 0.13 + Math.sin(ang) * 0.6, 0.02, Math.cos(ang) * 0.3 - 0.2]], 0.015, M(cols[i]), h, {seg: 16});
    }
    for (let i = 0; i < 3; i++) glow(h, 0xff7a3d, 0.25, -0.2 + i * 0.2, 0.12, 0, 0.5).userData.heat = true;
    tube([[0.35, 0.03, 0], [0.7, 0.02, -0.2], [0.85, 0.3, -0.9], [0.9, 0.35, -1.4]], 0.018, MAT.black, h, {seg: 20});
  }, [1.2, 0.4, 0.9]);
  // safe decoy 1: a socket with a child-safety cover
  const sc = new THREE.Group(); sc.position.set(-3.1, 0.35, -D + 0.01); g.add(sc);
  socket(sc, 0, 0, 0, {cover: true});
  hitProxy(sc, 0.5, 0.5, 0.3);
  world.addPickable(sc, 'hz:cover');
  items.cover = {key: 'cover', kind: 'safe', group: sc, found: false, pos: sc.position};
  // safe decoy 2: a small educational battery on the table
  add('battery', 'safe', V(dtx - 0.35, 0.8, dtz + 0.15), h => {
    cyl(h, 0.045, 0.045, 0.2, MAT.black, 0, 0.045, 0, {rz: Math.PI / 2, seg: 14});
    cyl(h, 0.046, 0.046, 0.06, MAT.copper, 0.08, 0.045, 0, {rz: Math.PI / 2, seg: 14});
  }, [0.4, 0.3, 0.3]);
  for (const it of Object.values(items)) {
    const p = it.group.getWorldPosition(new THREE.Vector3());
    it.mark = badge(g, it.kind === 'hazard' ? 'warn' : 'ok', p.x, p.y + 0.55, p.z + 0.1, 0.34); it.mark.visible = false;
    it.halo = ring(g, p.x, p.y + 0.15, p.z + 0.1, 0.8, it.kind === 'hazard' ? 0xff4d5e : 0x2fbf71); it.halo.visible = false;
  }
  // ceiling lamp (target)
  const lampPos = V(cx, 2.45, -2.6);
  const bulb = pendantLamp(g, lampPos.x, lampPos.y, lampPos.z, {shade: 0xf2f2f2});
  // the flashlight: a spot light that follows the finger
  const torch = new THREE.SpotLight(0xfff1d0, 0, 14, 0.36, 0.55, 1.2);
  torch.position.set(cx, 2.2, 1.5);
  const torchTarget = new THREE.Object3D(); torchTarget.position.set(cx, 0.8, -4); g.add(torchTarget);
  torch.target = torchTarget;
  g.add(torch);
  const aim = V(cx, 0.8, -3.5), aimGoal = aim.clone();
  const spot = glow(g, 0xfff1d0, 0.9, 0, -9, 0, 0); spot.renderOrder = 3;
  const aimFrom = e => {
    const hits = world.raycast(e, [g]);
    const h = hits.find(x => x.object.visible && x.object.material?.colorWrite !== false && !(x.object.isSprite));
    if (h) aimGoal.copy(h.point);
  };
  const api = {
    id, items, lampPos,
    view: {target: V(cx + 0.1, 0.9, -3.2), fit: [5.0, 2.6], pitch: 0.18, yaw: 0, fov: 54},
    torchOn: false,
    setTorch(on) {
      this.torchOn = on;
      sfx.torch();
      tween(300, k => { torch.intensity = (on ? k : 1 - k) * 55; spot.material.opacity = (on ? k : 1 - k) * 0.25; });
    },
    torchHandler() {
      return {
        down: (e) => { aimFrom(e); return false; },
        move: (e) => { aimFrom(e); },
        hover: (e) => { aimFrom(e); },
      };
    },
    aimAt(v) { aimGoal.copy(v); },
    clearMarks() { for (const it of Object.values(items)) { it.halo.visible = false; it.mark.visible = false; } },
    mark(key) {
      const it = items[key]; it.found = true;
      it.mark.visible = true; it.halo.visible = true;
      it.mark.scale.setScalar(0.01);
      tween(400, k => it.mark.scale.setScalar(Math.max(0.01, k * 0.34)), ease.outBack);
    },
    frame(dt, t) {
      aim.lerp(aimGoal, Math.min(1, dt * 8));
      torchTarget.position.copy(aim);
      const cam = world.camera.position;
      torch.position.set(cam.x * 0.6 + aim.x * 0.4, Math.max(1.4, cam.y * 0.7), Math.min(0.5, cam.z));
      spot.position.copy(aim).add(V(0, 0.02, 0.05));
      for (const it of Object.values(items)) if (it.kind === 'hazard' && !it.found) it.group.traverse(o => { if (o.userData.heat) o.material.opacity = 0.35 + Math.sin(t * 6) * 0.25; });
    },
  };
  house.registerLamp(id, {pos: lampPos, bulb, intensity: 30});
  return api;
}

export function buildRooms(world, house) {
  const rooms = {
    workshop: buildWorkshop(world, house),
    living: buildLiving(world, house),
    bedroom: buildBedroom(world, house),
    playroom: buildPlayroom(world, house),
    kitchen: buildKitchen(world, house),
  };
  for (const r of Object.values(rooms)) house.buildWire(r.id, r.lampPos);
  world.onFrame((dt, t) => { animateRings(t); for (const r of Object.values(rooms)) r.frame?.(dt, t); });
  return rooms;
}
