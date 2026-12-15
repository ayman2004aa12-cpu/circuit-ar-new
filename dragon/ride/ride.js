// قطار التيار — يركب الطفل عربة الفحص على سلك دائرة عملاقة، يكتشف موضع الانقطاع، يصلحه، ثم يشغّل التيار
import * as THREE from '../../vendor/three/three.module.js';
import * as P3 from '../shared/parts3d.js';
import { loadGLB, makeDragon } from '../shared/glb.js';

const K = window.Kit;
const TEST = /[?&]test/.test(location.search);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

/* ======================= المحرّك ======================= */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight, false);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120a38);
scene.fog = new THREE.FogExp2(0x1a1052, 0.0085);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.08, 400);
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x3a2a80, 1.45); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(20, 40, 10); scene.add(sun);
scene.add(new THREE.AmbientLight(0x7a68d8, 0.5));

const tweens = []; let NOW = 0;
function tween(dur, fn, done, delay) { tweens.push({ t0: NOW + (delay || 0), dur, fn, done }); }
function later(sec, fn) { tweens.push({ t0: NOW + sec, dur: 0, fn: () => {}, done: fn }); }
function runTweens() { for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; if (NOW < w.t0) continue; const k = w.dur > 0 ? clamp((NOW - w.t0) / w.dur, 0, 1) : 1; w.fn(k); if (k >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } } }

/* ======================= العالم: سماء وأرض لوحة دوائر ======================= */
(function sky() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#05031a'); g.addColorStop(0.45, '#1b0f55'); g.addColorStop(0.5, '#3b1f86'); g.addColorStop(0.56, '#1a1052'); g.addColorStop(1, '#0b0828');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 500; i++) { x.fillStyle = ['#fff', '#ffe9a0', '#a8f0ff', '#ffb3d9'][i % 4]; x.globalAlpha = 0.3 + Math.random() * 0.7; x.beginPath(); x.arc(Math.random() * 1024, Math.random() * 230, Math.random() * 1.6 + 0.3, 0, 7); x.fill(); }
  x.globalAlpha = 0.22; ['#5ce1ff', '#ff5fa2', '#7cff6b'].forEach((col, k) => { x.strokeStyle = col; x.lineWidth = 26; x.beginPath(); for (let px = 0; px <= 1024; px += 16) x.lineTo(px, 120 + k * 40 + Math.sin(px / 90 + k) * 30); x.stroke(); });
  x.globalAlpha = 1;
  const t = P3.canvasTex(c);
  const m = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }));
  scene.add(m);
})();
const groundTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#16104a'; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = 'rgba(92,225,255,.10)'; x.lineWidth = 2; for (let i = 0; i <= 1024; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); }
  const cols = ['#5ce1ff', '#ff5fa2', '#ffe14d', '#7cff6b', '#b28cff']; let seed = 3; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let k = 0; k < 90; k++) { let px = Math.round(r() * 16) * 64, py = Math.round(r() * 16) * 64; const c2 = cols[k % 5]; x.strokeStyle = c2; x.globalAlpha = 0.45; x.lineWidth = 5; x.shadowColor = c2; x.shadowBlur = 10; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 3; s++) { if (s % 2) py += (Math.round(r() * 4) - 2) * 64; else px += (Math.round(r() * 4) - 2) * 64; x.lineTo(px, py); } x.stroke(); x.beginPath(); x.arc(px, py, 9, 0, 7); x.fillStyle = c2; x.fill(); }
  x.globalAlpha = 1; x.shadowBlur = 0;
  const t = P3.canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); return t;
})();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshBasicMaterial({ map: groundTex, color: 0xcccccc })); ground.rotation.x = -Math.PI / 2; scene.add(ground);

// قطع إلكترونية عملاقة للزينة
(function decor() {
  let seed = 11; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2, d = 34 + r() * 60, p = V(Math.sin(a) * d, 0, Math.cos(a) * d), kind = i % 3, g = new THREE.Group(); g.position.copy(p); g.rotation.y = r() * 6;
    if (kind === 0) { const h = 5 + r() * 7; const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, h, 20), P3.toon([0x3fa7ff, 0x7cff6b, 0xff5fa2][i % 3])); c.position.y = h / 2; g.add(c); P3.outline(c, 1.04); const top = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.4, 20), P3.toon(0xd0d6e6)); top.position.y = h; g.add(top); }
    else if (kind === 1) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(1.4, 6, 6, 16), P3.toon(0xf2d3a0)); c.rotation.z = Math.PI / 2; c.position.y = 1.6; g.add(c); P3.outline(c, 1.05); [0xff3b4e, 0xffd23f, 0x3f7bff, 0x2b2b2b].forEach((col, k) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.5, 16), P3.toon(col)); b.rotation.z = Math.PI / 2; b.position.set(-1.8 + k * 1.2, 1.6, 0); g.add(b); }); }
    else { const c = new THREE.Mesh(new THREE.BoxGeometry(7, 1.6, 5), P3.toon(0x231a4a)); c.position.y = 1.4; g.add(c); P3.outline(c, 1.02); for (let k = 0; k < 6; k++) [-1, 1].forEach(sd => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 0.6), P3.toon(0xd0d6e6)); l.position.set(-3 + k * 1.2, 0.6, sd * 2.8); g.add(l); }); const dot = P3.glow(0x5ce1ff, 1.6, 0.8); dot.position.set(-2.5, 2.4, -1.5); g.add(dot); }
    scene.add(g);
  }
})();

// أحياء المدينة على الأفق: تضيء بعد كل مرحلة
const DISTRICTS = [{ n: 'البيوت', i: '🏠', a: 0.6 }, { n: 'المدرسة', i: '🏫', a: 2.2 }, { n: 'المستشفى', i: '🏥', a: 3.7 }, { n: 'السوق', i: '🛒', a: 5.1 }];
function districtCanvas(d, lit) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  let seed = d.n.length * 7; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let b = 0; b < 12; b++) {
    const bw = 60 + r() * 50, bh = 120 + r() * 230, bx = b * 84 + r() * 10, by = 512 - bh;
    x.fillStyle = lit ? ['#ff8a5c', '#7c6bff', '#3fc6a8', '#ffb340', '#ff5fa2', '#5ab0ff'][b % 6] : '#0d0b2c'; x.fillRect(bx, by, bw, bh);
    for (let yy = by + 14; yy < 500; yy += 26) for (let xx = bx + 8; xx < bx + bw - 12; xx += 18) { x.fillStyle = lit ? '#fff3a0' : (r() < 0.1 ? '#3a3570' : '#1b1840'); x.fillRect(xx, yy, 9, 13); }
  }
  x.font = '120px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalAlpha = lit ? 1 : 0.45; x.fillText(d.i, 512, 110);
  x.globalAlpha = 1; x.direction = 'rtl'; x.font = '800 70px "Baloo Bhaijaan 2", Tajawal, sans-serif'; x.fillStyle = lit ? '#ffe14d' : '#8f86c9';
  if (lit) { x.shadowColor = '#ffe14d'; x.shadowBlur = 24; } x.fillText(d.n, 512, 210);
  return c;
}
function buildDistricts() {
  DISTRICTS.forEach(d => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 32), new THREE.MeshBasicMaterial({ map: P3.canvasTex(districtCanvas(d, false)), transparent: true, fog: false }));
    m.position.set(Math.sin(d.a) * 150, 15.5, Math.cos(d.a) * 150); m.lookAt(0, 15.5, 0); scene.add(m); d.mesh = m;
    d.glow = P3.glow(0xffd84a, 70, 0); d.glow.material.fog = false; d.glow.position.copy(m.position).multiplyScalar(1.02); d.glow.position.y = 14; scene.add(d.glow);
  });
}
function lightDistrict(i) { const d = DISTRICTS[i]; d.mesh.material.map = P3.canvasTex(districtCanvas(d, true)); d.mesh.material.needsUpdate = true; tween(1.5, k => (d.glow.material.opacity = k * 0.55)); }

/* ======================= الدائرة العملاقة ======================= */
const MAIN_PTS = [
  V(9.7, 3.2, -14), V(13, 3.2, -14.2), V(17.5, 3.1, -11.5), V(20, 3.4, -6), V(20, 5.2, -1), V(20, 7.5, 3.6), V(20, 7.5, 8), V(20, 7.5, 12.4),
  V(19.5, 5.4, 16.5), V(16, 3.4, 20), V(11, 3.0, 21.3), V(7, 3.0, 21.5), V(3.5, 3.0, 21.5), V(0, 3.0, 21.5), V(-4, 3.0, 21.3), V(-10, 3.0, 19.5),
  V(-15.5, 3.0, 15), V(-19, 3.0, 8), V(-20, 3.0, 1), V(-19.5, 3.0, -5), V(-16.5, 3.1, -11.5), V(-12.5, 3.2, -14.2), V(-9.5, 3.2, -14)
];
const WRONG_PTS = MAIN_PTS.slice(0, 20).concat([V(-17.5, 4.6, -11.5), V(-11, 7.6, -19.5), V(0, 8.6, -22), V(9, 7.4, -22.5), V(15, 5.4, -20), V(13.2, 4.0, -16.4), V(10.3, 3.4, -14.7)]);
const MAIN = new THREE.CatmullRomCurve3(MAIN_PTS, false, 'catmullrom', 0.5);
const WRONG = new THREE.CatmullRomCurve3(WRONG_PTS, false, 'catmullrom', 0.5);
const LEN = MAIN.getLength(), WLEN = WRONG.getLength();
function uNear(curve, p) { let best = 0, bd = 1e9; for (let i = 0; i <= 2000; i++) { const u = i / 2000, d = curve.getPointAt(u).distanceToSquared(p); if (d < bd) { bd = d; best = u; } } return best; }
const U = {
  bulb: uNear(MAIN, V(20, 7.5, 8)), b0: uNear(MAIN, V(7, 3, 21.5)), b1: uNear(MAIN, V(0, 3, 21.5)),
  g0: uNear(MAIN, V(-16.6, 3, 13.7)), g1: uNear(MAIN, V(-19.4, 3, 5.6)), f0: uNear(MAIN, V(-19.5, 3, -5)), f1: uNear(MAIN, V(-18.2, 3, -9.2))
};
U.wf0 = uNear(WRONG, V(-19.5, 3, -5)); U.wf1 = uNear(WRONG, V(-18.6, 3.6, -8.8));

const trackMat = P3.toon(0xe0874a, { emissive: 0x000000 });
const outM = new THREE.MeshBasicMaterial({ color: 0x140a30, side: THREE.BackSide });
const TR = 0.42;
function tubeRange(curve, u0, u1, r) {
  const n = Math.max(8, Math.round((u1 - u0) * curve.getLength() * 2.5)), pts = [];
  for (let i = 0; i <= n; i++) pts.push(curve.getPointAt(u0 + (u1 - u0) * i / n));
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, n * 2, r || TR, 12), trackMat); g.add(m);
  const o = new THREE.Mesh(new THREE.TubeGeometry(c, n * 2, (r || TR) * 1.3, 10), outM); g.add(o);
  scene.add(g); return g;
}
function pylons(curve, u0, u1, every, parent) {
  const L = curve.getLength(), n = Math.floor((u1 - u0) * L / every), g = new THREE.Group();
  const pm = P3.toon(0x5a43c8), im = P3.toon(0x9ff3ff, { emissive: 0x2aa0c0, ei: 0.5 });
  for (let i = 1; i < n; i++) {
    const p = curve.getPointAt(u0 + (u1 - u0) * i / n); if (Math.abs(p.x) < 9.5 && Math.abs(p.z + 14) < 4) continue;
    const h = p.y - TR - 0.1; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, h, 8), pm); c.position.set(p.x, h / 2, p.z); g.add(c);
    const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10), im); ins.position.set(p.x, h, p.z); g.add(ins);
  }
  (parent || scene).add(g); return g;
}
// صفّا مصابيح صغيرة على جانبي السكة تضيء عند سريان التيار
function ledRows(curve, u0, u1) {
  const L = curve.getLength(), n = Math.floor((u1 - u0) * L / 1.2), pos = new Float32Array(n * 2 * 3), up = V(0, 1, 0);
  for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * i / n, p = curve.getPointAt(u), t = curve.getTangentAt(u), s = t.clone().cross(up).normalize().multiplyScalar(TR + 0.12); [1, -1].forEach((sd, k) => { const q = p.clone().addScaledVector(s, sd); q.y += 0.12; pos.set([q.x, q.y, q.z], (i * 2 + k) * 3); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: 0.38, map: P3.glowTex(), color: 0xff5fa2, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, m); scene.add(pts); return pts;
}

const W = {}; // كل قطع العالم
function buildCircuit() {
  W.mainA = tubeRange(MAIN, 0, U.b0);
  W.mainB = tubeRange(MAIN, U.b1, U.g0);
  W.gapPiece = tubeRange(MAIN, U.g0, U.g1);
  W.mainC = tubeRange(MAIN, U.g1, U.f0);
  W.mainJ = tubeRange(MAIN, U.f0, U.f1);
  W.mainD = tubeRange(MAIN, U.f1, 1);
  W.wrongJ = tubeRange(WRONG, U.wf0, U.wf1);
  W.wrongRest = tubeRange(WRONG, U.wf1, 1);
  pylons(MAIN, 0, 1, 5.5); W.wrongPyl = pylons(WRONG, U.wf1, 1, 6);
  W.leds = ledRows(MAIN, 0, 1);
  // الجسر (المفتاح) يدور حول نقطة بدايته
  const pA = MAIN.getPointAt(U.b0), pB = MAIN.getPointAt(U.b1), L = pA.distanceTo(pB);
  W.bridgePivot = new THREE.Group(); W.bridgePivot.position.copy(pA); scene.add(W.bridgePivot);
  W.bridgePivot.lookAt(pB);
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, L, 14), trackMat); blade.rotation.x = Math.PI / 2; blade.position.z = L / 2; W.bridgePivot.add(blade);
  const bo = new THREE.Mesh(new THREE.CylinderGeometry(TR * 1.3, TR * 1.3, L, 12), outM); bo.rotation.x = Math.PI / 2; bo.position.z = L / 2; W.bridgePivot.add(bo);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.25), P3.toon(0xd0d6e6)); arm.position.set(1.0, 0, L - 0.8); W.bridgePivot.add(arm);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1.2, 6, 14), P3.toon(0xff3d6e)); handle.rotation.z = Math.PI / 2; handle.position.set(2.2, 0, L - 0.8); W.bridgePivot.add(handle); P3.outline(handle, 1.08);
  W.bridgeHandle = handle; W.bridgeLen = L;
  [pA, pB].forEach((p, k) => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, p.y + 0.6, 14), P3.toon(0xffd23f)); post.position.set(p.x, (p.y + 0.6) / 2 - 0.3, p.z); scene.add(post); P3.outline(post, 1.04); });
  const base = new THREE.Mesh(new THREE.BoxGeometry(L + 4, 0.8, 4), P3.toon(0xff8a3d)); base.position.set((pA.x + pB.x) / 2, 0.4, (pA.z + pB.z) / 2); scene.add(base); P3.outline(base, 1.02);
  W.bridgeHit = P3.hitSphere(2.6); W.bridgeHit.position.copy(pA.clone().lerp(pB, 0.7)).add(V(0, 0.8, 0)); W.bridgeHit.userData.id = 'bridge'; scene.add(W.bridgeHit);
  const swLbl = P3.labelSprite([{ t: 'المفتاح', y: 70, font: '800 70px "Baloo Bhaijaan 2", Tajawal, sans-serif', color: '#fff' }], { w: 400, h: 140, bg: 'rgba(27,15,61,.8)', border: '#ff5fa2', r: 60 }, 1.6);
  swLbl.position.copy(pA.clone().lerp(pB, 0.5)).add(V(0, 4.2, 0)); scene.add(swLbl);
  // البطارية العملاقة
  const bat = new THREE.Group(); bat.position.set(0, 3.2, -14); scene.add(bat);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 11.8, 36), P3.toon(0x2fd06b)); body.rotation.z = Math.PI / 2; body.position.x = -2.4; bat.add(body); P3.outline(body, 1.03);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 4.8, 36), P3.toon(0xf2a33a)); cap.rotation.z = Math.PI / 2; cap.position.x = 5.9; bat.add(cap); P3.outline(cap, 1.03);
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.9, 24), P3.toon(0xffe27a, { emissive: 0x553300, ei: 0.4 })); nub.rotation.z = Math.PI / 2; nub.position.x = 8.75; bat.add(nub);
  const neg = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.2, 30), P3.toon(0xb8c2d6)); neg.rotation.z = Math.PI / 2; neg.position.x = -8.4; bat.add(neg);
  const plus = P3.labelSprite([{ t: '+ القطب الموجب', y: 80, font: '800 74px "Baloo Bhaijaan 2", Tajawal, sans-serif', color: '#fff', stroke: '#7a2a00', sw: 12 }], { w: 640, h: 160, bg: 'rgba(242,163,58,.9)', r: 70 }, 1.5);
  plus.position.set(8.5, 8.4, -14); scene.add(plus);
  const minus = P3.labelSprite([{ t: '− القطب السالب', y: 80, font: '800 74px "Baloo Bhaijaan 2", Tajawal, sans-serif', color: '#fff', stroke: '#063b1d', sw: 12 }], { w: 640, h: 160, bg: 'rgba(47,208,107,.9)', r: 70 }, 1.5);
  minus.position.set(-8.5, 8.4, -14); scene.add(minus);
  const bl = P3.labelSprite([{ t: 'البطارية', y: 80, font: '800 90px "Baloo Bhaijaan 2", Tajawal, sans-serif', color: '#fff', stroke: '#1b0f3d', sw: 14 }], { w: 520, h: 160 }, 2.4);
  bl.position.set(0, 7.6, -14); scene.add(bl);
  // محطتا البداية والنهاية
  [[11.5, 0xff8a3d], [-11.5, 0x3fa7ff]].forEach(([x, col]) => { const pl = new THREE.Mesh(new THREE.BoxGeometry(5, 2.2, 5), P3.toon(col)); pl.position.set(x, 1.1, -14); scene.add(pl); P3.outline(pl, 1.03); });
  // المصباح العملاق
  const bulb = new THREE.Group(); bulb.position.set(20, 0, 8); scene.add(bulb); W.bulb = bulb;
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 2.4, 30), P3.toon(0x8e5cff)); sock.position.y = 1.2; bulb.add(sock); P3.outline(sock, 1.03);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.0, 1.6, 30), P3.toon(0xd9dde8)); screw.position.y = 3.2; bulb.add(screw); P3.outline(screw, 1.03);
  W.glassM = new THREE.MeshToonMaterial({ color: 0xcfe8ff, gradientMap: P3.gradMap(), transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color(0xffe066), emissiveIntensity: 0 });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(4.3, 40, 28), W.glassM); glass.position.y = 7.5; glass.scale.y = 1.08; bulb.add(glass);
  const coil = []; for (let i = 0; i <= 260; i++) { const a = i / 260; coil.push(V(Math.cos(a * Math.PI * 14) * 2.5, 7.6 + Math.sin(a * Math.PI * 14) * 2.5, -2.4 + a * 4.8)); }
  W.coilM = new THREE.MeshBasicMaterial({ color: 0x8a6a4a });
  bulb.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 700, 0.17, 6), W.coilM));
  W.bulbHalo = P3.glow(0xffd84a, 30, 0); W.bulbHalo.position.y = 7.5; W.bulbHalo.material.fog = false; bulb.add(W.bulbHalo);
  W.bulbHalo2 = P3.glow(0xffffff, 9, 0); W.bulbHalo2.position.y = 7.5; bulb.add(W.bulbHalo2);
  const blb = P3.labelSprite([{ t: 'المصباح', y: 80, font: '800 90px "Baloo Bhaijaan 2", Tajawal, sans-serif', color: '#fff', stroke: '#1b0f3d', sw: 14 }], { w: 520, h: 160 }, 2.4);
  blb.position.set(20, 13.6, 8); scene.add(blb);
  // التحويلة (المرحلة ٤)
  const fp = MAIN.getPointAt(U.f0); W.junction = new THREE.Group(); W.junction.position.set(fp.x - 3.2, 0, fp.z - 0.5); scene.add(W.junction);
  const jb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), P3.toon(0x6b4bd6)); jb.position.y = 0.6; W.junction.add(jb); P3.outline(jb, 1.05);
  W.jLever = new THREE.Group(); W.jLever.position.y = 1.2; W.junction.add(W.jLever);
  const jl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 8), P3.toon(0xd0d6e6)); jl.position.y = 1.2; W.jLever.add(jl);
  const jk = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), P3.toon(0xff3d6e)); jk.position.y = 2.4; W.jLever.add(jk); P3.outline(jk, 1.1);
  W.jLever.rotation.z = 0.6;
  W.jHit = P3.hitSphere(2.2); W.jHit.position.set(0, 2.2, 0); W.jHit.userData.id = 'junction'; W.junction.add(W.jHit);
  W.signPlus = P3.labelSprite([{ t: '⬆ +', y: 128, font: '800 150px Tajawal, sans-serif', color: '#ff8a3d', stroke: '#1b0f3d', sw: 14 }], { w: 256, h: 256, bg: 'rgba(27,15,61,.85)', r: 128 }, 1.6);
  W.signPlus.position.set(fp.x + 1.5, 6.2, fp.z - 3.5); scene.add(W.signPlus);
  // علامة الفجوة
  W.gapHit = P3.hitSphere(2.4); W.gapHit.position.copy(MAIN.getPointAt((U.g0 + U.g1) / 2)); W.gapHit.userData.id = 'gap'; scene.add(W.gapHit);
  W.gapSign = P3.labelSprite([{ t: '⚠', y: 140, font: '170px sans-serif', color: '#ffe14d' }], { w: 256, h: 256 }, 2.2); W.gapSign.position.copy(W.gapHit.position).add(V(0, 2.6, 0)); scene.add(W.gapSign);
  W.gapWarn = [U.g0, U.g1].map(u => { const s = P3.glow(0xff3b4e, 2.6, 0); s.position.copy(MAIN.getPointAt(u)); s.position.y += 0.4; scene.add(s); return s; });
  W.gapFray = [[U.g0, -1], [U.g1, 1]].map(([u, sd]) => { const p = MAIN.getPointAt(u), t = MAIN.getTangentAt(u).multiplyScalar(sd); const f = P3.frayed(p, t); f.scale.setScalar(9); scene.add(f); return f; });
  // تيار يجري على كامل السكة
  W.flow = P3.makeFlow(scene, 140, 0xfff07a, 0.55, TR + 0.25); W.flow.setPath(MAIN);
  W.head = P3.glow(0xffffff, 5, 0); W.head.material.fog = false; scene.add(W.head);
  W.head2 = P3.glow(0xffe14d, 11, 0); W.head2.material.fog = false; scene.add(W.head2);
}

/* ======================= العربة والكاميرا ======================= */
const rig = new THREE.Group(); scene.add(rig);
rig.add(camera); camera.position.set(0, 1.25, 0);
const hood = new THREE.Group(); rig.add(hood); hood.position.set(0, 0.42, -2.1); hood.scale.setScalar(0.62);
(function car() {
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 6, 16), P3.toon(0xffb21f)); body.rotation.x = Math.PI / 2; body.scale.set(1.45, 1, 0.75); hood.add(body); P3.outline(body, 1.06);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1.4), new THREE.MeshBasicMaterial({ color: 0xff3d6e })); stripe.position.set(0, 0.33, 0); hood.add(stripe);
  [-0.42, 0.42].forEach(x => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff7c0 })); l.position.set(x, 0.08, -0.72); hood.add(l); const g = P3.glow(0xfff3a0, 1.2, 0.9); g.position.set(x, 0.08, -0.85); hood.add(g); });
  const emb = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.TextureLoader().load('../shared/dragon-head.webp', t => (t.colorSpace = THREE.SRGBColorSpace)), transparent: true })); emb.scale.setScalar(0.3); emb.position.set(0, 0.36, -0.55); hood.add(emb);
})();
const look = { yaw: 0, pitch: 0, vy: 0, hold: false };
function aim(p, dur) {
  rig.updateMatrixWorld(true); const d = rig.worldToLocal(p.clone()).sub(camera.position);
  let y = Math.atan2(-d.x, -d.z); const pt = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)) + 0.08, -0.8, 0.8);
  const y0 = look.yaw, p0 = look.pitch; let dy = y - y0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
  look.hold = true; tween(dur || 0.9, k => { const e = ease(k); look.yaw = y0 + dy * e; look.pitch = p0 + (pt - p0) * e; });
}
function release() { look.hold = false; }
const car = { curve: MAIN, len: LEN, s: 0, v: 0, target: null, boost: false, state: 'idle', onStop: null, roll: 0 };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = V(0, 1, 0);
function placeRig(dt) {
  const u = clamp(car.s / car.len, 0, 1), p = car.curve.getPointAt(u);
  const ahead = car.curve.getPointAt(clamp(u + 3 / car.len, 0, 1)), behind = car.curve.getPointAt(clamp(u - 3 / car.len, 0, 1));
  if (u > 0.995) ahead.copy(p).add(car.curve.getTangentAt(u));
  rig.position.copy(p); rig.position.y += TR;
  _m.lookAt(rig.position, ahead.clone().add(V(0, TR, 0)), UP); _q.setFromRotationMatrix(_m);
  // ميلان في المنعطفات
  const d1 = p.clone().sub(behind).setY(0).normalize(), d2 = ahead.clone().sub(p).setY(0).normalize();
  const turn = d1.x * d2.z - d1.z * d2.x; car.roll += (clamp(turn * 1.1 * Math.min(1, car.v / 6), -0.13, 0.13) - car.roll) * Math.min(1, dt * 2.5);
  rig.quaternion.copy(_q); rig.rotateZ(car.roll);
  camera.rotation.set(look.pitch - 0.08, look.yaw, 0, 'YXZ');
}
function rideTo(sStop, cb, cruise) { car.target = sStop; car.onStop = cb; car.state = 'ride'; car.cruise = cruise || 7.5; }
function updateCar(dt) {
  if (car.state !== 'ride') { car.v = Math.max(0, car.v - dt * 8); if (engine) engine.set(car.v); return; }
  const rem = car.target - car.s, vmax = car.boost ? car.cruise * 1.8 : car.cruise;
  const want = Math.min(vmax, Math.sqrt(Math.max(0, 2 * 5.5 * rem)));
  car.v += clamp(want - car.v, -dt * 9, dt * 4.5);
  car.s = Math.min(car.target, car.s + car.v * dt);
  if (engine) engine.set(car.v);
  speedFx.classList.toggle('on', car.v > 10);
  if (rem < 0.03 || (car.v < 0.05 && rem < 0.5)) { car.s = car.target; car.v = 0; car.state = 'stopped'; speedFx.classList.remove('on'); const f = car.onStop; car.onStop = null; if (f) f(); }
}

/* ======================= التنين المرافق ======================= */
const DR = { obj: null, yaw: 0, off: V(1.05, 0.95, -4.8), face: false };
async function loadDragon() {
  try {
    const res = await loadGLB('../shared/nuhas.glb', THREE);
    const d = makeDragon(THREE, res, 1.25); scene.add(d); DR.obj = d; document.body.classList.add('k-no-dr');
    d.position.copy(rig.localToWorld(DR.off.clone()));
  } catch (e) { /* يبقى التنين المرسوم في فقاعة الحديث */ }
}
function updateDragon(dt, t) {
  const o = DR.obj; if (!o) return;
  const goal = DR.face ? camera.localToWorld(V(camera.aspect < 0.8 ? -0.95 : -2.2, -0.55, -4.2)) : rig.localToWorld(DR.off.clone()); goal.y += Math.sin(t * 2.1) * 0.18;
  const prev = o.position.clone(); o.position.lerp(goal, 1 - Math.exp(-dt * 4));
  const v = o.position.clone().sub(prev);
  let want = DR.yaw;
  if (DR.face) { const d = camera.getWorldPosition(new THREE.Vector3()).sub(o.position); want = Math.atan2(d.x, d.z); }
  else if (v.lengthSq() > 1e-6) want = Math.atan2(v.x, v.z);
  let dy = want - DR.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; DR.yaw += dy * (1 - Math.exp(-dt * 4));
  o.rotation.order = 'YXZ'; o.rotation.y = DR.yaw; o.rotation.x = DR.face ? -0.1 : clamp(v.length() / dt * 0.03, 0, 0.3);
  o.userData.setFlap(1); o.userData.update(dt, t);
}

/* ======================= الخريطة المصغّرة ======================= */
const mapBox = K.el('div', 'map'); document.body.appendChild(mapBox);
function pathD(curve, u0, u1) { let d = ''; const n = Math.max(4, Math.round((u1 - u0) * 120)); for (let i = 0; i <= n; i++) { const p = curve.getPointAt(u0 + (u1 - u0) * i / n); d += (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.z.toFixed(1); } return d; }
function mapSVG(lv, opt) {
  opt = opt || {}; const pw = opt.powered, f = lv.fixed;
  const wire = pw ? '#ffe14d' : '#e0874a', sw = 1.6;
  let s = `<svg viewBox="-28 -27 56 55" xmlns="http://www.w3.org/2000/svg" font-family="Tajawal,sans-serif" text-anchor="middle" font-weight="800">`;
  s += `<defs><filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="0.7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  const seg = (d, col, dash) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" ${dash ? 'stroke-dasharray="1.5 1.5"' : ''} ${pw ? 'filter="url(#gl)"' : ''}/>`;
  s += seg(pathD(MAIN, 0, U.b0), wire);
  // المفتاح
  const a = MAIN.getPointAt(U.b0), b = MAIN.getPointAt(U.b1);
  if (lv.key === 'bridge' && !f) s += `<line x1="${a.x}" y1="${a.z}" x2="${a.x - 4.6}" y2="${a.z - 4.2}" stroke="#ff3d6e" stroke-width="${sw}" stroke-linecap="round"/>`;
  else s += `<line x1="${a.x}" y1="${a.z}" x2="${b.x}" y2="${b.z}" stroke="${wire}" stroke-width="${sw}"/>`;
  s += `<circle cx="${a.x}" cy="${a.z}" r="1.1" fill="#ffd23f"/><circle cx="${b.x}" cy="${b.z}" r="1.1" fill="#ffd23f"/>`;
  s += seg(pathD(MAIN, U.b1, U.g0), wire);
  if (!(lv.key === 'gap' && !f)) s += seg(pathD(MAIN, U.g0, U.g1), wire);
  else { const g = MAIN.getPointAt((U.g0 + U.g1) / 2); s += `<text x="${g.x - 3}" y="${g.z + 1.5}" font-size="5" fill="#ff3b4e" font-weight="800">✕</text>`; }
  s += seg(pathD(MAIN, U.g1, U.f0), wire);
  if (lv.key === 'pole' && !f) { s += seg(pathD(WRONG, U.wf0, 1), '#ff8a3d'); s += seg(pathD(MAIN, U.f1, 1), '#5a4a8a', true); }
  else s += seg(pathD(MAIN, U.f0, 1), wire);
  // البطارية والمصباح
  s += `<rect x="-8.4" y="-17.2" width="17.2" height="6.4" rx="2" fill="#2fd06b" stroke="#fff" stroke-width=".5"/><rect x="3.6" y="-17.2" width="5.2" height="6.4" rx="1" fill="#f2a33a"/>`;
  s += `<circle cx="12.6" cy="-19.6" r="3" fill="#f2a33a" stroke="#fff" stroke-width=".5"/><text x="12.6" y="-17.6" font-size="6" fill="#fff">+</text>`;
  s += `<circle cx="-12.4" cy="-19.6" r="3" fill="#2fd06b" stroke="#fff" stroke-width=".5"/><text x="-12.4" y="-17.6" font-size="6" fill="#fff">−</text>`;
  s += `<text x="0" y="-12.6" font-size="3.4" fill="#0b2a18">البطارية</text>`;
  s += `<circle cx="20" cy="8" r="4.3" fill="${pw ? '#fff07a' : '#3a3570'}" stroke="${pw ? '#ffb020' : '#8f86c9'}" stroke-width=".7" ${pw ? 'filter="url(#gl)"' : ''}/>`;
  s += `<path d="M18.3 8 q.6-1.4 1.1 0 t1.1 0 t1.1 0" fill="none" stroke="${pw ? '#ff8a00' : '#8f86c9'}" stroke-width=".5"/>`;
  s += `<text x="20" y="16.6" font-size="3.6" fill="${pw ? '#ffe14d' : '#bdb5e6'}">المصباح</text><text x="3.5" y="27" font-size="3.6" fill="#bdb5e6">المفتاح</text>`;
  if (opt.car) s += `<circle id="car" cx="0" cy="0" r="1.5" fill="#fff" stroke="#ff3d6e" stroke-width=".7"/>`;
  return s + '</svg>';
}
function drawMap(opt) { const lv = LEVELS[LI]; mapBox.innerHTML = mapSVG(lv, Object.assign({ car: true }, opt || {})) + `<div class="cap">${lv.name}</div>`; mapCar = mapBox.querySelector('#car'); }
let mapCar = null;
function updateMapCar() { if (!mapCar) return; const p = car.curve.getPointAt(clamp(car.s / car.len, 0, 1)); mapCar.setAttribute('cx', p.x.toFixed(1)); mapCar.setAttribute('cy', p.z.toFixed(1)); }

/* ======================= المراحل ======================= */
const LEVELS = [
  { key: 'full', name: 'المرحلة ١: جولة التعرّف',
    intro: 'هذه <b>خريطة الدائرة</b>. سنركب عربة الفحص من <b>القطب الموجب +</b> ونسير على السلك حتى <b>القطب السالب −</b>.',
    predict: { q: 'انظر إلى الخريطة: هل سيضيء المصباح في هذه الدائرة؟', options: ['نعم، لأنّ المسار مغلق من + إلى −', 'لا، لأنّ في المسار انقطاعًا'], answer: 0, why: 'لا يوجد أيّ انقطاع: السلك يصل القطب الموجب بالمصباح والمفتاح المغلق، ثم يعود إلى القطب السالب.' },
    end: { q: 'لماذا أضاء المصباح؟', options: ['لأنّ التيار وجد مسارًا مغلقًا: خرج من القطب الموجب، ومرّ بالمصباح، وعاد إلى القطب السالب', 'لأنّ عربة الفحص مرّت بجانبه', 'لأنّ المصباح كبير جدًا'], why: 'عندما <b>يكتمل المسار</b> يسري التيار في الدائرة كلها فيضيء المصباح.' } },
  { key: 'bridge', name: 'المرحلة ٢: الجسر المرفوع',
    intro: 'دائرة جديدة! انظر إلى <b>الخريطة</b> جيدًا قبل أن ننطلق.',
    predict: { q: 'انظر إلى الخريطة: هل سيضيء المصباح في هذه الدائرة؟', options: ['نعم، لأنّ المسار مغلق من + إلى −', 'لا، لأنّ في المسار انقطاعًا'], answer: 1, why: 'في الخريطة <b>المفتاح مفتوح</b>، فالمسار منقطع. لنتأكّد بعربة الفحص!' },
    stop: { q: 'توقّفت العربة! لماذا لا يستطيع التيار المرور هنا؟', options: ['لأنّ المفتاح مفتوح، فالمسار منقطع', 'لأنّ السلك طويل جدًا', 'لأنّ البطارية بعيدة'], why: 'المفتاح المفتوح يقطع المسار مثل جسرٍ مرفوع.' },
    fix: 'المس <b>ذراع المفتاح</b> الوردية لإغلاقه!' },
  { key: 'gap', name: 'المرحلة ٣: الفجوة',
    intro: 'دائرة ثالثة… انظر إلى <b>الخريطة</b>: هل تلاحظ شيئًا؟',
    predict: { q: 'انظر إلى الخريطة: هل سيضيء المصباح في هذه الدائرة؟', options: ['نعم، لأنّ المسار مغلق من + إلى −', 'لا، لأنّ في المسار انقطاعًا'], answer: 1, why: 'في الخريطة علامة ✕: <b>السلك مقطوع</b> هناك.' },
    stop: { q: 'السلك مقطوع! ما الذي يُصلح هذا الانقطاع؟', options: ['قطعة سلك تصل الطرفين', 'مصباح جديد', 'بطارية أكبر'], why: 'التيار يحتاج <b>سلكًا متصلًا</b> بلا فراغات.' },
    fix: 'المس <b>الفجوة</b> ليضع نُحاس قطعة السلك!' },
  { key: 'pole', name: 'المرحلة ٤: العودة الخاطئة',
    intro: 'آخر دائرة! تتبّع السلك في <b>الخريطة</b> حتى نهايته… إلى أين يعود؟',
    predict: { q: 'انظر إلى الخريطة: هل سيضيء المصباح في هذه الدائرة؟', options: ['نعم، لأنّ المسار مغلق من + إلى −', 'لا، لأنّ في المسار انقطاعًا'], answer: 1, why: 'السلك البرتقالي <b>يعود إلى القطب الموجب +</b> نفسه، لا إلى القطب السالب −.' },
    stop: { q: 'عادت العربة إلى القطب الموجب! لماذا لن يسري التيار؟', options: ['لأنّ السلك يجب أن يعود إلى القطب السالب ليكتمل المسار', 'لأنّ القطب الموجب ممتلئ بالعربات', 'لأنّ العربة سريعة جدًا'], why: 'المسار المغلق يبدأ من <b>قطب</b> وينتهي عند <b>القطب الآخر</b>.' },
    fix: 'المس <b>ذراع التحويلة</b> لتوجيه السلك إلى القطب السالب!' }
];
let LI = 0;
const score = { wrong: 0 };
let engine = null, powered = false, phase = 'intro';

function setLevelWorld(lv) {
  const bridgeOpen = lv.key === 'bridge', gap = lv.key === 'gap', pole = lv.key === 'pole';
  W.bridgePivot.rotation.set(0, 0, 0); W.bridgePivot.lookAt(MAIN.getPointAt(U.b1)); if (bridgeOpen) W.bridgePivot.rotateX(-0.95);
  W.gapPiece.visible = !gap; W.gapWarn.forEach(s => (s.visible = gap)); W.gapFray.forEach(f => (f.visible = gap)); W.gapHit.visible = gap; W.gapSign.visible = gap;
  W.mainJ.visible = !pole; W.wrongJ.visible = pole; W.wrongRest.visible = pole; W.wrongPyl.visible = pole; W.junction.visible = pole; W.signPlus.visible = pole;
  W.jLever.rotation.z = 0.6; W.wrongJ.rotation.set(0, 0, 0); W.wrongJ.position.set(0, 0, 0);
  setPower(0); W.flow.show(false);
  car.curve = pole ? WRONG : MAIN; car.len = pole ? WLEN : LEN; car.s = 0; car.v = 0; car.state = 'idle'; look.yaw = 0; look.pitch = 0; look.hold = false;
}
function setPower(k) {
  powered = k > 0.5;
  trackMat.color.setHex(k > 0.5 ? 0xffc04a : 0xe0874a); trackMat.emissive.setHex(0xff9a1a); trackMat.emissiveIntensity = k * 0.55;
  W.glassM.emissiveIntensity = k * 1.3; W.glassM.opacity = 0.22 + k * 0.4; W.coilM.color.setHex(k > 0.3 ? 0xfff2a0 : 0x8a6a4a);
  W.bulbHalo.material.opacity = k * 0.9; W.bulbHalo2.material.opacity = k;
  W.leds.material.color.setHex(k > 0.5 ? 0xffe14d : 0xff5fa2); W.leds.material.opacity = 0.55 + k * 0.4;
  hemi.intensity = 1.45 + k * 0.5;
}

/* ======================= تسلسل اللعب ======================= */
const fx = P3.makePool(600, 0.35, scene), big = P3.makePool(200, 1.1, scene);
const goBtn = K.el('button', 'k-btn pr go k-hidden', '⚡ شغّل التيار'); document.body.appendChild(goBtn);
const boostBtn = K.el('button', 'k-tool k-hidden', '🚀<small>أسرع</small>'); boostBtn.setAttribute('aria-label', 'زيادة السرعة');
const tools = K.el('div', 'k-tools'); tools.appendChild(boostBtn); document.body.appendChild(tools);
const speedFx = K.el('div', 'speed'); document.body.appendChild(speedFx);
const fade = K.el('div', 'fade'); document.body.appendChild(fade);
['pointerdown', 'pointerup', 'pointerleave', 'pointercancel'].forEach(ev => boostBtn.addEventListener(ev, e => { car.boost = ev === 'pointerdown'; if (car.boost) K.sfx.whoosh(0.5); }));

function startLevel(i) {
  LI = i; const lv = LEVELS[i]; lv.fixed = false; phase = 'predict';
  setLevelWorld(lv); drawMap(); K.progress(i);
  K.say(lv.intro);
  later(1.2, () => {
    K.ask({ title: 'توقَّع قبل الانطلاق 🔮', html: `<div style="background:#120c3a;border:2px solid #5ce1ff;border-radius:14px;padding:6px;margin:4px 0 8px">${mapSVG(lv, {})}</div>`, q: lv.predict.q, options: lv.predict.options, answer: lv.predict.answer, shuffle: false, why: lv.predict.why,
      hint: 'تتبّع السلك في الخريطة بإصبعك من + حتى −… هل ينقطع في أيّ مكان؟', next: 'انطلق بعربة الفحص 🚃',
      done: first => { if (!first) score.wrong++; go(lv); } });
  });
}
function go(lv) {
  phase = 'ride'; engine = engine || K.engine(); boostBtn.classList.remove('k-hidden'); K.sfx.whoosh(1);
  K.say(lv.key === 'full' ? 'انطلقنا! السلك مطفأ الآن؛ عربة الفحص تتأكّد أنّ الطريق متصل. اضغط <b>🚀 أسرع</b> إن أردت!' : 'انطلقنا! راقب السكة جيدًا… أين سنتوقّف؟');
  if (lv.key === 'full') rideTo(LEN - 6, arriveMinus);
  else if (lv.key === 'bridge') rideTo(U.b0 * LEN - 5, () => atBreak(lv));
  else if (lv.key === 'gap') rideTo(U.g0 * LEN - 4.5, () => atBreak(lv));
  else rideTo(WLEN - 10, () => atBreak(lv));
  later(4, () => { if (phase === 'ride' && LI === 0) K.say('نحن الآن نصعد نحو <b>المصباح</b>… لاحظ أنه <b>منطفئ</b> لأنّ التيار لم يسرِ بعد.'); });
}
function atBreak(lv) {
  phase = 'stop'; boostBtn.classList.add('k-hidden'); car.boost = false; K.sfx.brake(); later(0.5, () => K.sfx.alarm()); DR.face = true;
  const where = lv.key === 'bridge' ? W.bridgeHandle.getWorldPosition(new THREE.Vector3()) : lv.key === 'gap' ? W.gapHit.position.clone() : V(8, 6.2, -14);
  fx.burst(where, [0xff3b4e, 0xffe14d], 50, 3, 1, -4); aim(where, 1.1);
  K.say(lv.key === 'pole' ? 'أوه! عدنا إلى <b>القطب الموجب +</b> نفسه!' : 'توقّفي يا عربة! انظر أمامك…');
  later(2.2, () => K.ask({ title: 'ماذا وجدنا؟ 🔍', q: lv.stop.q, options: lv.stop.options, answer: 0, why: lv.stop.why, next: 'لنُصلحه 🔧',
    done: first => { if (!first) score.wrong++; askFix(lv); } }));
}
function askFix(lv) {
  phase = 'fix';
  if (lv.key === 'pole') {
    fade.style.opacity = 1;
    later(0.5, () => {
      car.curve = MAIN; car.len = LEN; car.s = U.f0 * LEN - 7; car.state = 'idle'; placeRig(0.016); look.yaw = 0.35;
      if (DR.obj) DR.obj.position.copy(rig.localToWorld(DR.off.clone()));
      look.yaw = 0; look.pitch = 0; aim(W.jHit.getWorldPosition(new THREE.Vector3()), 0.01); fade.style.opacity = 0; K.say(lv.fix); pulse = W.jHit;
    });
  } else { K.say(lv.fix); pulse = lv.key === 'bridge' ? W.bridgeHit : W.gapHit; }
}
let pulse = null;
function onTarget(id) {
  const lv = LEVELS[LI]; if (phase !== 'fix') return;
  if ((lv.key === 'bridge' && id === 'bridge') || (lv.key === 'gap' && id === 'gap') || (lv.key === 'pole' && id === 'junction')) doFix(lv);
}
function doFix(lv) {
  phase = 'fixing'; pulse = null; K.sfx.click();
  const done = () => { lv.fixed = true; drawMap(); K.sfx.clunk(); K.sfx.chime(); DR.face = true; later(0.5, () => { K.say('أُصلح الانقطاع! المسار الآن مغلق من + إلى −. اضغط <b>⚡ شغّل التيار</b>!'); goBtn.classList.remove('k-hidden'); phase = 'power'; }); };
  if (lv.key === 'bridge') {
    const q0 = W.bridgePivot.quaternion.clone(); W.bridgePivot.lookAt(MAIN.getPointAt(U.b1)); const q1 = W.bridgePivot.quaternion.clone(); W.bridgePivot.quaternion.copy(q0);
    tween(0.9, k => W.bridgePivot.quaternion.slerpQuaternions(q0, q1, easeOut(k)), () => { fx.burst(MAIN.getPointAt(U.b1).add(V(0, 0.6, 0)), [0x9ff3ff, 0xffffff], 60, 4, 0.8, -5); done(); });
  } else if (lv.key === 'gap') {
    const piece = W.gapPiece; piece.visible = true; W.gapSign.visible = false; W.gapWarn.forEach(s => (s.visible = false)); W.gapFray.forEach(f => (f.visible = false));
    const start = DR.obj ? DR.obj.position.clone() : W.gapHit.position.clone().add(V(0, 6, 0)), mid = W.gapHit.position.clone();
    tween(1.3, k => { const e = easeOut(k); piece.position.copy(start.clone().sub(mid).multiplyScalar(1 - e)); piece.rotation.y = (1 - e) * 1.2; }, () => { piece.position.set(0, 0, 0); piece.rotation.set(0, 0, 0); fx.burst(mid, [0x7cff6b, 0xffe14d, 0xffffff], 70, 4, 0.9, -5); done(); });
    if (DR.obj && DR.obj.userData.play) DR.obj.userData.play('celebrate', { once: true, then: 'idle' });
  } else {
    tween(0.6, k => { W.jLever.rotation.z = 0.6 - 1.2 * easeOut(k); }, null);
    tween(1.0, k => { const e = easeOut(k); W.wrongJ.position.set(0, -e * 1.2, 0); W.wrongJ.rotation.y = 0; }, () => { W.wrongJ.visible = false; W.mainJ.visible = true; W.mainJ.position.y = 1.5; tween(0.5, k => (W.mainJ.position.y = 1.5 * (1 - easeOut(k))), () => { W.signPlus.visible = false; fx.burst(MAIN.getPointAt(U.f0).add(V(0, 0.6, 0)), [0x7cff6b, 0xffffff], 60, 4, 0.9, -5); done(); }); }, 0.3);
  }
}
goBtn.onclick = () => { if (phase !== 'power' && phase !== 'arrived') return; goBtn.classList.add('k-hidden'); powerOn(); };
function powerOn() {
  const lv = LEVELS[LI]; phase = 'surge'; K.sfx.surge(); K.flash('#fff3a0', 0.5); K.vibrate([40, 60, 40]);
  W.flow.show(true); W.flow.setLimit(0); W.head.material.opacity = 1; W.head2.material.opacity = 0.9;
  aim(W.bulb.position.clone().add(V(0, 7.5, 0)), 1.2);
  let lit = false;
  tween(2.4, k => {
    const u = easeOut(k), p = MAIN.getPointAt(Math.min(1, u)); p.y += TR + 0.3; W.head.position.copy(p); W.head2.position.copy(p);
    W.flow.setLimit(u); if (Math.random() < 0.8) fx.emit(p, V((Math.random() - 0.5) * 4, Math.random() * 4, (Math.random() - 0.5) * 4), [0xffe14d, 0xffffff, 0x5ce1ff][Math.floor(Math.random() * 3)], 0.8, -6);
    setPower(Math.min(1, u * 3) > 0.5 ? 1 : 0); if (!lit && u > U.bulb) { lit = true; bulbBurst(); }
  }, () => {
    W.head.material.opacity = 0; W.head2.material.opacity = 0; W.flow.setLimit(1); setPower(1); if (!lit) bulbBurst();
    later(1.6, release);
    if (lv.key === 'full') later(1.2, () => endQuestion(lv));
    else { K.say('⚡ سرى التيار في المسار كله وأضاء المصباح! لنكمل الرحلة إلى <b>القطب السالب −</b>.'); DR.face = false; later(1.4, () => { release(); phase = 'victory'; boostBtn.classList.remove('k-hidden'); rideTo(LEN - 6, arriveMinus, 10); }); }
  });
}
function bulbBurst() {
  const c = W.bulb.position.clone().add(V(0, 7.5, 0)); K.sfx.power(); big.burst(c, [0xffe14d, 0xffffff, 0xffa43a], 60, 9, 1.4, -3); fx.burst(c, [0xfff3a0, 0xffe14d], 120, 12, 1.4, -4);
  tween(0.5, k => (W.glassM.emissiveIntensity = 1.3 + Math.sin(k * Math.PI) * 2));
}
function arriveMinus() {
  const lv = LEVELS[LI]; boostBtn.classList.add('k-hidden'); car.boost = false; DR.face = true; aim(V(-8.4, 6.6, -14), 1);
  if (lv.key === 'full' && !powered) { phase = 'arrived'; K.sfx.chime(); K.say('وصلنا إلى <b>القطب السالب −</b> دون أيّ انقطاع! المسار <b>مغلق</b>. اضغط <b>⚡ شغّل التيار</b>!'); goBtn.classList.remove('k-hidden'); return; }
  phase = 'done'; K.sfx.fanfare(); K.confetti(60);
  if (lv.end) return endQuestion(lv);
  levelComplete(lv);
}
function endQuestion(lv) {
  K.ask({ title: 'فكّر واستنتج 🤔', q: lv.end.q, options: lv.end.options, answer: 0, why: lv.end.why, next: 'متابعة ⬅',
    done: first => { if (!first) score.wrong++; levelComplete(lv); } });
}
function levelComplete(lv) {
  phase = 'complete'; lightDistrict(LI); K.progress(LI + 1);
  const d = DISTRICTS[LI];
  if (LI < LEVELS.length - 1) {
    K.card({ title: `أضاء حيّ ${d.n}! ${d.i}`, html: `<p>أحسنت! أكملتَ <b>${lv.name}</b>، فعادت الكهرباء إلى حيّ <b>${d.n}</b> في مدينة نُحاس.</p>`,
      buttons: [{ t: 'المرحلة التالية ⬅', cls: 'pr', fn: () => { fade.style.opacity = 1; later(0.5, () => { startLevel(LI + 1); fade.style.opacity = 0; }); } }] });
  } else finishAll();
}
function finishAll() {
  K.say('⚡⚡ عادت الكهرباء إلى الأحياء الأربعة! أنت سائق تيار ماهر!');
  const stars = score.wrong <= 1 ? 3 : score.wrong <= 3 ? 2 : 1;
  later(1.2, () => K.finish({ stars, key: 'ride', title: 'رحلة مكتملة! 🚃⚡', html:
    '<p><b>ماذا اكتشفنا في الرحلة؟</b></p>' +
    '<p>🔁 يسري التيار فقط في <b>مسار مغلق</b>: من <b>القطب الموجب +</b>، عبر الأسلاك والمصباح والمفتاح المغلق، إلى <b>القطب السالب −</b>.</p>' +
    '<p>🚧 <b>المفتاح المفتوح</b> و<b>السلك المقطوع</b> و<b>العودة إلى القطب نفسه</b> كلها تقطع المسار، فلا يضيء المصباح.</p>' }));
}

/* ======================= اللمس والنظر ======================= */
const ptr = { down: false, x: 0, y: 0, sx: 0, sy: 0, t: 0, moved: 0 };
canvas.addEventListener('pointerdown', e => { K.audio(); ptr.down = true; ptr.x = ptr.sx = e.clientX; ptr.y = ptr.sy = e.clientY; ptr.t = performance.now(); ptr.moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!ptr.down) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY; ptr.moved += Math.abs(dx) + Math.abs(dy); const s = 3 / Math.max(innerWidth, innerHeight); look.yaw = look.hold ? look.yaw + dx * s : clamp(look.yaw + dx * s, -1.4, 1.4); look.pitch = clamp(look.pitch + dy * s, -0.7, 0.7); });
canvas.addEventListener('pointerup', e => { if (!ptr.down) return; ptr.down = false; if (ptr.moved < 12 && performance.now() - ptr.t < 600) tapAt(e.clientX, e.clientY); });
canvas.addEventListener('pointercancel', () => { ptr.down = false; });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function tapAt(x, y) {
  if (K.isOpen() || phase !== 'fix') return;
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects([W.bridgeHit, W.gapHit, W.jHit].filter(o => o.visible !== false && (o.parent ? o.parent.visible !== false : true)), false);
  if (hits.length) onTarget(hits[0].object.userData.id); else K.toast('المس الجزء الذي يومض 👆', 1300);
}

/* ======================= الحلقة ======================= */
let raf = 0, lastT = 0;
function update(dt) {
  NOW += dt; runTweens(); const t = NOW;
  updateCar(dt);
  if (!ptr.down && !look.hold) { let y = look.yaw; while (y > Math.PI) y -= 2 * Math.PI; while (y < -Math.PI) y += 2 * Math.PI; look.yaw = y * Math.pow(0.35, dt); look.pitch *= Math.pow(0.35, dt); }
  placeRig(dt); updateMapCar();
  updateDragon(dt, t);
  W.flow.update(dt, 0.06);
  if (W.gapWarn) W.gapWarn.forEach((s, i) => (s.material.opacity = 0.5 + Math.sin(t * 8 + i) * 0.5));
  if (pulse) { pulse.material.visible = false; pulseGlow.visible = true; pulseGlow.position.copy(pulse.getWorldPosition(new THREE.Vector3())); pulseGlow.material.opacity = 0.55 + Math.sin(t * 7) * 0.4; pulseGlow.scale.setScalar(4 + Math.sin(t * 7) * 0.8); } else pulseGlow.visible = false;
  if (powered) { W.bulbHalo.material.opacity = 0.8 + Math.sin(t * 13) * 0.06; }
  fx.update(dt); big.update(dt);
}
const pulseGlow = P3.glow(0xffffff, 4, 0); pulseGlow.material.fog = false; scene.add(pulseGlow);
function frame() { raf = requestAnimationFrame(frame); const tn = performance.now(), dt = lastT ? Math.min(0.05, (tn - lastT) / 1000) : 1 / 60; lastT = tn; update(dt); renderer.render(scene, camera); }
function onResize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 78 : 68; camera.updateProjectionMatrix(); }
addEventListener('resize', onResize);
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; if (engine) engine.set(0); } else if (!raf && !TEST) { lastT = 0; frame(); } });

async function boot() {
  onResize();
  try { await Promise.race([Promise.all([document.fonts.load('800 80px "Baloo Bhaijaan 2"'), document.fonts.load('800 80px Tajawal')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  buildCircuit(); buildDistricts();
  K.bar('قطار التيار', 4);
  LI = 0; setLevelWorld(LEVELS[0]); placeRig(0.016); drawMap();
  loadDragon();
  if (TEST) window.__RIDE = { THREE, scene, camera, rig, car, W, U, LEVELS, DR, score, update, render: () => renderer.render(scene, camera), step(n, dt) { for (let i = 0; i < n; i++) update(dt || 1 / 30); renderer.render(scene, camera); }, startLevel, onTarget, powerOn, get phase() { return phase; }, goBtn };
  else frame();
  K.intro({ title: 'قطار التيار 🚃', text: 'صغُرنا حتى صرنا بحجم شرارة! سنركب <b>عربة الفحص</b> ونسير <b>على سلك</b> دائرة كهربائية عملاقة.<br>🔮 <b>توقّع</b> من الخريطة: هل سيضيء المصباح؟<br>🔍 <b>اكتشف</b> موضع انقطاع المسار وأصلحه.<br>⚡ ثم <b>شغّل التيار</b> وشاهد المصباح يضيء!', button: 'اركب العربة 🚃', start: () => startLevel(0) });
}
boot();
