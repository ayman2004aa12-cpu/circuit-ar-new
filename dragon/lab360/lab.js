// مختبر نُحاس ٣٦٠ — ست دوائر كهربائية حول الطفل: يحدّد موضع انقطاع المسار ويستنتج سبب الإضاءة أو الانطفاء
import * as THREE from '../../vendor/three/three.module.js';
import * as P3 from '../shared/parts3d.js';
import { loadGLB, makeDragon } from '../shared/glb.js';

const K = window.Kit;
const TEST = /[?&]test/.test(location.search);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeBack = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/* ======================= المحرّك ======================= */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight, false);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0826);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.03, 80);
const C0 = V(0, 1.6, 0);
camera.position.copy(C0);

const hemi = new THREE.HemisphereLight(0xc8dcff, 0x40307a, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(2, 7, 3); scene.add(sun);
const amb = new THREE.AmbientLight(0x7a68d8, 0.55); scene.add(amb);

/* ======================= الأحداث الزمنية ======================= */
const tweens = []; let NOW = 0;
function tween(dur, fn, done, delay) { tweens.push({ t0: NOW + (delay || 0), dur, fn, done }); }
function later(sec, fn) { tweens.push({ t0: NOW + sec, dur: 0, fn: () => {}, done: fn }); }
function runTweens() {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; if (NOW < w.t0) continue;
    const k = w.dur > 0 ? clamp((NOW - w.t0) / w.dur, 0, 1) : 1; w.fn(k);
    if (k >= 1) { tweens.splice(i, 1); if (w.done) w.done(); }
  }
}

/* ======================= الغرفة ======================= */
const ROOM_R = 8.5, ROOM_H = 6.2, BENCH_R = 4.3;
const benchAng = i => i * Math.PI / 3;           // الطاولة ١ أمام الطفل مباشرة
const wallCan = document.createElement('canvas'); wallCan.width = 4096; wallCan.height = 512;
const wallTex = P3.canvasTex(wallCan); wallTex.wrapS = THREE.RepeatWrapping;
const wall = new THREE.Mesh(new THREE.CylinderGeometry(ROOM_R, ROOM_R, ROOM_H, 96, 1, true), new THREE.MeshBasicMaterial({ map: wallTex, side: THREE.BackSide }));
wall.position.y = ROOM_H / 2; scene.add(wall);

function drawWall(sunny) {
  const W = wallCan.width, H = wallCan.height, x = wallCan.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sunny ? '#3a2c9a' : '#1a1150'); g.addColorStop(1, sunny ? '#5b47c9' : '#2b1b70');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // شبكة سداسية خافتة
  x.strokeStyle = sunny ? 'rgba(255,255,255,.07)' : 'rgba(160,140,255,.07)'; x.lineWidth = 2;
  for (let yy = 0; yy < H; yy += 44) for (let xx = (yy / 44 % 2) * 38; xx < W; xx += 76) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.lineTo(xx + Math.cos(a) * 22, yy + Math.sin(a) * 22); } x.closePath(); x.stroke(); }
  // مسارات دوائر مضيئة
  const cols = ['#5ce1ff', '#ff5fa2', '#ffe14d', '#7cff6b', '#b28cff'];
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let k = 0; k < 70; k++) {
    let px = rnd() * W, py = 40 + rnd() * 330; const c = cols[k % cols.length];
    x.strokeStyle = c; x.globalAlpha = sunny ? 0.55 : 0.35; x.lineWidth = 3; x.shadowColor = c; x.shadowBlur = 10; x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 4; s++) { if (s % 2) py += (rnd() - 0.5) * 120; else px += (rnd() - 0.5) * 260; x.lineTo(px, py); }
    x.stroke(); x.beginPath(); x.arc(px, py, 6, 0, 7); x.fillStyle = c; x.fill();
  }
  x.globalAlpha = 1; x.shadowBlur = 0;
  // نوافذ تطل على المدينة
  for (let k = 0; k < 6; k++) {
    const cx = ((k * 60 + 30) / 360) * W, wx = cx - 130, wy = 64, ww = 260, wh = 270;
    x.save(); x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + 110); x.arc(cx, wy + 110, 130, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.closePath(); x.clip();
    const sk = x.createLinearGradient(0, wy, 0, wy + wh);
    if (sunny) { sk.addColorStop(0, '#5fc8ff'); sk.addColorStop(1, '#d7f6ff'); } else { sk.addColorStop(0, '#0b1036'); sk.addColorStop(1, '#2a3577'); }
    x.fillStyle = sk; x.fillRect(wx, wy, ww, wh);
    if (sunny) {
      x.fillStyle = '#fff3a0'; x.shadowColor = '#ffd84a'; x.shadowBlur = 40; x.beginPath(); x.arc(cx + 60, wy + 70, 30, 0, 7); x.fill(); x.shadowBlur = 0;
      ['#ff5f6d', '#ffa43a', '#ffe14d', '#7cff6b', '#5ce1ff', '#b28cff'].forEach((c, i) => { x.strokeStyle = c; x.globalAlpha = 0.7; x.lineWidth = 7; x.beginPath(); x.arc(cx - 20, wy + 250, 150 - i * 7, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); });
      x.globalAlpha = 1;
    } else {
      x.fillStyle = 'rgba(60,70,130,.9)'; for (let c = 0; c < 4; c++) { x.beginPath(); x.ellipse(wx + 40 + c * 65, wy + 55 + (c % 2) * 18, 60, 26, 0, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(170,200,255,.45)'; x.lineWidth = 2; for (let r = 0; r < 40; r++) { const rx = wx + rnd() * ww, ry = wy + rnd() * wh; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 8, ry + 22); x.stroke(); }
      if (k % 2 === 0) { x.strokeStyle = '#dff8ff'; x.shadowColor = '#7fe8ff'; x.shadowBlur = 18; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + 20, wy + 70); x.lineTo(cx - 5, wy + 130); x.lineTo(cx + 15, wy + 135); x.lineTo(cx - 12, wy + 200); x.stroke(); x.shadowBlur = 0; }
    }
    // مبانٍ
    for (let b = 0; b < 7; b++) {
      const bw = 26 + (b * 37 % 22), bh = 60 + (b * 53 % 90), bx = wx + b * 38 - 4, by = wy + wh - bh;
      x.fillStyle = sunny ? ['#ff8a5c', '#7c6bff', '#3fc6a8', '#ffb340', '#ff5fa2', '#5ab0ff', '#9be15d'][b] : '#0a0c26'; x.fillRect(bx, by, bw, bh);
      for (let r = by + 10; r < wy + wh - 10; r += 16) for (let c = bx + 5; c < bx + bw - 6; c += 10) { x.fillStyle = sunny ? '#fff7b0' : (rnd() < 0.15 ? '#2f3560' : '#151938'); x.fillRect(c, r, 5, 8); }
    }
    x.restore();
    // الإطار النحاسي
    x.lineWidth = 16; x.strokeStyle = '#d98445'; x.shadowColor = sunny ? '#ffe14d' : '#5ce1ff'; x.shadowBlur = 22;
    x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + 110); x.arc(cx, wy + 110, 130, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.closePath(); x.stroke(); x.shadowBlur = 0;
    x.lineWidth = 6; x.strokeStyle = '#8a4a1e'; x.beginPath(); x.moveTo(cx, wy - 20); x.lineTo(cx, wy + wh); x.moveTo(wx, wy + 150); x.lineTo(wx + ww, wy + 150); x.stroke();
    x.fillStyle = '#ffd27a'; for (let a = 0; a < 9; a++) { const an = Math.PI + a * Math.PI / 8; x.beginPath(); x.arc(cx + Math.cos(an) * 130, wy + 110 + Math.sin(an) * 130, 5, 0, 7); x.fill(); }
  }
  // الشريط السفلي
  const bg = x.createLinearGradient(0, 400, 0, H); bg.addColorStop(0, '#3b2a8f'); bg.addColorStop(1, '#170f45');
  x.fillStyle = bg; x.fillRect(0, 400, W, H - 400);
  for (let s = 0; s < W; s += 64) { x.fillStyle = ['#ff5fa2', '#ffe14d', '#5ce1ff', '#7cff6b'][(s / 64) % 4]; x.globalAlpha = 0.5; x.fillRect(s, 430, 40, 10); }
  x.globalAlpha = 1; x.strokeStyle = sunny ? '#ffe14d' : '#5ce1ff'; x.shadowColor = x.strokeStyle; x.shadowBlur = 16; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 402); x.lineTo(W, 402); x.stroke(); x.shadowBlur = 0;
  wallTex.needsUpdate = true;
}

// الأرضية
const floorCan = document.createElement('canvas'); floorCan.width = floorCan.height = 1024;
const floorTex = P3.canvasTex(floorCan);
const floorMat = new THREE.MeshBasicMaterial({ map: floorTex, color: 0xdddddd });
const floor = new THREE.Mesh(new THREE.CircleGeometry(ROOM_R, 96), floorMat); floor.rotation.x = -Math.PI / 2; scene.add(floor);
function drawFloor(solved) {
  const x = floorCan.getContext('2d'), S = 1024, c = S / 2, m = S / 2 / ROOM_R;
  const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, '#2b1f78'); g.addColorStop(0.6, '#17104a'); g.addColorStop(1, '#0b0828');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.strokeStyle = 'rgba(92,225,255,.18)'; x.lineWidth = 2;
  for (let r = 1; r < ROOM_R; r += 1.1) { x.beginPath(); x.arc(c, c, r * m, 0, 7); x.stroke(); }
  for (let i = 0; i < 6; i++) {
    const a = benchAng(i), on = solved[i], ex = c + Math.sin(a) * BENCH_R * m, ey = c + Math.cos(a) * BENCH_R * m;
    x.strokeStyle = on ? '#ffe14d' : 'rgba(255,95,162,.45)'; x.lineWidth = on ? 10 : 6; x.shadowColor = on ? '#ffe14d' : '#ff5fa2'; x.shadowBlur = on ? 26 : 8;
    x.beginPath(); x.moveTo(c + Math.sin(a) * 1.1 * m, c + Math.cos(a) * 1.1 * m); x.lineTo(ex, ey); x.stroke();
    x.beginPath(); x.arc(ex, ey, 1.25 * m, 0, 7); x.lineWidth = on ? 8 : 4; x.stroke(); x.shadowBlur = 0;
    for (let d = 1.6; d < BENCH_R - 1.2; d += 0.55) { x.fillStyle = on ? '#fff3a0' : 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(c + Math.sin(a) * d * m, c + Math.cos(a) * d * m, on ? 6 : 4, 0, 7); x.fill(); }
  }
  // شعار البرق في المركز
  const all = solved.every(Boolean);
  x.fillStyle = all ? '#ffcf5a' : '#c9733a'; x.shadowColor = all ? '#ffe14d' : '#ff9a4a'; x.shadowBlur = all ? 50 : 18;
  x.beginPath(); x.arc(c, c, 0.95 * m, 0, 7); x.fill(); x.shadowBlur = 0;
  x.lineWidth = 8; x.strokeStyle = '#6b3414'; x.stroke();
  x.fillStyle = all ? '#fffbe0' : '#ffe14d'; x.beginPath();
  [[0.12, -0.62], [-0.3, 0.08], [-0.02, 0.08], [-0.14, 0.62], [0.3, -0.1], [0.02, -0.1]].forEach((p, i) => { const px = c + p[0] * m, py = c + p[1] * m; i ? x.lineTo(px, py) : x.moveTo(px, py); });
  x.closePath(); x.fill(); x.stroke();
  floorTex.needsUpdate = true;
}

// السقف
const ceilCan = document.createElement('canvas'); ceilCan.width = 1024; ceilCan.height = 256;
(function () {
  const x = ceilCan.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#05041a'); g.addColorStop(1, '#1d1458');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 260; i++) { x.fillStyle = ['#fff', '#ffe9a0', '#a8f0ff'][i % 3]; x.globalAlpha = 0.4 + Math.random() * 0.6; x.beginPath(); x.arc(Math.random() * 1024, Math.random() * 220, Math.random() * 1.8 + 0.4, 0, 7); x.fill(); }
  x.globalAlpha = 1; x.strokeStyle = 'rgba(178,140,255,.35)'; x.lineWidth = 3; for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(i * 1024 / 24, 0); x.lineTo(i * 1024 / 24, 256); x.stroke(); }
})();
const ceilTex = P3.canvasTex(ceilCan); ceilTex.wrapS = THREE.RepeatWrapping;
const dome = new THREE.Mesh(new THREE.SphereGeometry(ROOM_R, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: ceilTex, side: THREE.BackSide }));
dome.scale.y = 0.42; dome.position.y = ROOM_H; scene.add(dome);

// الحلقة الضوئية في السقف: ستة أقواس، يضيء كلٌّ منها عند إصلاح دائرة
const RING_R = 3.3, RING_Y = 5.15, ring = [];
const ringGroup = new THREE.Group(); ringGroup.position.y = RING_Y; scene.add(ringGroup);
for (let i = 0; i < 6; i++) {
  const m = P3.toon(0x3b2d7a, { emissive: 0x000000 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.12, 12, 40, Math.PI / 3 - 0.08), m);
  arc.rotation.x = Math.PI / 2; arc.rotation.z = -(benchAng(i) - Math.PI / 2) - (Math.PI / 6 - 0.04) + Math.PI;
  ringGroup.add(arc); P3.outline(arc, 1.0);
  const glows = [];
  for (let k = 0; k < 5; k++) { const a = benchAng(i) - Math.PI / 6 + 0.1 + k * (Math.PI / 3 - 0.2) / 4; const s = P3.glow(0xffe14d, 1.2, 0); s.position.set(Math.sin(a) * RING_R, 0, Math.cos(a) * RING_R); ringGroup.add(s); glows.push(s); }
  ring.push({ arc, m, glows, on: 0 });
}
function setRing(i, v) { const r = ring[i]; r.on = v; r.m.color.setHex(v > 0.5 ? 0xffd84a : 0x3b2d7a); r.m.emissive.setHex(0xffb020); r.m.emissiveIntensity = v * 0.9; r.glows.forEach(s => (s.material.opacity = v * 0.85)); }
// الثريّا المركزية
const chand = new THREE.Group(); chand.position.y = ROOM_H + 1.2; scene.add(chand);
const chandM = P3.toon(0x6a5acd, { emissive: 0xffd84a, ei: 0 });
const chandBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 2), chandM); chand.add(chandBall); P3.outline(chandBall, 1.06);
const chandGlow = P3.glow(0xffe68a, 4.5, 0); chand.add(chandGlow);
for (let i = 0; i < 6; i++) { const a = benchAng(i); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, RING_R, 6), P3.toon(0xd98445)); rod.position.set(Math.sin(a) * RING_R / 2, RING_Y - chand.position.y + 0.3, Math.cos(a) * RING_R / 2); rod.rotation.z = Math.PI / 2; rod.rotation.y = a + Math.PI / 2; rod.position.y = (RING_Y - (ROOM_H + 1.2)) / 2; rod.lookAt(Math.sin(a) * RING_R, RING_Y - chand.position.y, Math.cos(a) * RING_R); rod.rotateX(Math.PI / 2); chand.add(rod); }

// ذرّات غبار مضيئة في الهواء
const motes = (() => {
  const n = 140, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), cols = [0x5ce1ff, 0xff5fa2, 0xffe14d, 0xb28cff].map(h => new THREE.Color(h));
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 1.2 + Math.random() * 6.5; p[i * 3] = Math.sin(a) * r; p[i * 3 + 1] = Math.random() * 5.5; p[i * 3 + 2] = Math.cos(a) * r; const cc = cols[i % 4]; c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, map: P3.glowTex(), vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts); return { pts, p, n };
})();

const sparks = P3.makePool(700, 0.09, scene);
const bigSparks = P3.makePool(260, 0.32, scene);
const breath = P3.makeBolt(scene, 0x7fe8ff, 0.09);
const breath2 = P3.makeBolt(scene, 0xffe14d, 0.06);

/* ======================= الطاولات والدوائر ======================= */
// مواضع ثابتة على لوح الدائرة (المحور z+ نحو الطفل)
const PP = V(0.107, 0.105, -0.33), PN = V(-0.58, 0.105, -0.33);
const BULB_P = V(0.58, 0, 0), SW_P = V(0, 0, 0.34);
const W1 = [V(0.125, 0.105, -0.33), V(0.25, 0.05, -0.37), V(0.44, 0.04, -0.31), V(0.55, 0.07, -0.18), V(0.58, 0.10, -0.115)];
const W2 = [V(0.58, 0.10, 0.115), V(0.56, 0.05, 0.24), V(0.43, 0.035, 0.37), V(0.28, 0.05, 0.40), V(0.18, 0.105, 0.34)];
const W3 = [V(-0.18, 0.105, 0.34), V(-0.34, 0.04, 0.42), V(-0.62, 0.035, 0.33), V(-0.74, 0.04, 0.03), V(-0.71, 0.06, -0.22), V(-0.60, 0.105, -0.33)];
const GAP0 = 29, GAP1 = 42, BULB_S = 1.35;
const W3_LOOSE = [V(-0.18, 0.105, 0.34), V(-0.34, 0.04, 0.42), V(-0.62, 0.035, 0.33), V(-0.74, 0.04, 0.03), V(-0.80, 0.17, -0.19), V(-0.73, 0.31, -0.33)];
const W3_SAME = [V(-0.18, 0.105, 0.34), V(-0.34, 0.04, 0.42), V(-0.62, 0.035, 0.33), V(-0.76, 0.04, 0.0), V(-0.70, 0.04, -0.50), V(-0.30, 0.04, -0.56), V(0.03, 0.05, -0.50), V(0.15, 0.15, -0.37)];

const DEF = [
  { kind: 'trace', title: 'الدائرة المضيئة', color: 0x5ce1ff, bat: 0x2fd06b,
    intro: 'هذه الدائرة مصباحها <b>مضيء</b>! لنتتبّع طريق التيار. المس <b>القطب الموجب +</b> للبطارية أولًا.',
    q: { q: 'لماذا يضيء المصباح في هذه الدائرة؟', options: ['لأنّ المسار مغلق: يخرج التيار من القطب الموجب، ويمرّ بالمصباح، ويعود إلى القطب السالب', 'لأنّ المصباح قريب من البطارية', 'لأنّ الأسلاك ملوّنة'], why: 'المصباح يضيء عندما <b>يكتمل المسار</b> حول الدائرة كلها.' } },
  { kind: 'switch', title: 'الذراع المرفوعة', color: 0xff5fa2, bat: 0x3fa7ff, breaks: ['switch'], accept: { switch: 'switch' },
    intro: 'المصباح هنا <b>منطفئ</b>! ابحث عن <b>موضع انقطاع المسار</b> والمسه.',
    hint: 'تلميح: انظر إلى <b>المفتاح</b>… هل ذراعه تلامس الطرف الآخر؟',
    q: { q: 'لماذا أضاء المصباح بعد إغلاق المفتاح؟', options: ['لأنّ المفتاح المغلق وصل طرفي المسار فاكتملت الدائرة', 'لأنّ المفتاح يصنع الكهرباء', 'لأنّ المفتاح المغلق يوقف التيار'], why: 'المفتاح المغلق جسرٌ يعبر عليه التيار، والمفتوح <b>يقطع المسار</b>.' } },
  { kind: 'gap', title: 'السلك الحزين', color: 0xffe14d, bat: 0xff8a3d, breaks: ['gap'], accept: { gap: 'gap', w2: 'gap' },
    intro: 'وهذا المصباح <b>منطفئ</b> أيضًا… أين انقطع المسار؟ المس موضع الانقطاع.',
    hint: 'تلميح: تتبّع <b>السلك الأصفر</b> من المصباح إلى المفتاح.',
    q: { q: 'لماذا كان المصباح منطفئًا في هذه الدائرة؟', options: ['لأنّ السلك مقطوع، فالمسار مفتوح ولا يمرّ التيار', 'لأنّ البطارية صغيرة', 'لأنّ السلك الأصفر أطول من غيره'], why: 'التيار يحتاج <b>طريقًا متصلًا</b> بلا فراغات.' } },
  { kind: 'loose', title: 'السلك الهارب', color: 0x7cff6b, bat: 0xb28cff, breaks: ['loose'], accept: { minus: 'loose', w3: 'loose' },
    intro: 'انظر جيدًا يا صديقي… لماذا انطفأ هذا المصباح؟ المس <b>موضع المشكلة</b>.',
    hint: 'تلميح: انظر إلى <b>طرفي البطارية</b>… هل كل سلك موصول؟',
    q: { q: 'انفصل السلك عن البطارية… ماذا حدث للتيار؟', options: ['توقّف، لأنّ المسار انقطع عند القطب السالب', 'قفز في الهواء حتى وصل إلى البطارية', 'ازداد فأضاء المصباح أكثر'], why: 'يجب أن <b>يعود التيار إلى القطب السالب</b> ليكتمل المسار.' } },
  { kind: 'same', title: 'القطب المزدحم', color: 0xffa43a, bat: 0x2fd0c0, breaks: ['same'], accept: { minus: 'same', w3: 'same', plus: 'same' },
    intro: 'دائرة غريبة! كل الأسلاك موجودة لكنّ المصباح <b>منطفئ</b>… المس <b>موضع الخطأ</b>.',
    hint: 'تلميح: عُدّ الأسلاك عند <b>القطب الموجب +</b> وعند <b>القطب السالب −</b>.',
    q: { q: 'لماذا لم يضئ المصباح عندما وُصل السلكان بالقطب الموجب نفسه؟', options: ['لأنّ التيار يخرج من القطب الموجب ويجب أن يعود إلى القطب السالب', 'لأنّ السلك الأزرق قصير', 'لأنّ القطب الموجب لا يعمل'], why: 'الدائرة المغلقة تبدأ من <b>قطب</b> وتعود إلى <b>القطب الآخر</b>.' } },
  { kind: 'two', title: 'اللغز المزدوج', color: 0xb28cff, bat: 0xff5fa2, breaks: ['switch', 'bulb'], accept: { switch: 'switch', bulb: 'bulb' },
    intro: 'هذه أصعب دائرة! فيها <b>انقطاعان</b>. ابحث عنهما واحدًا تلو الآخر.',
    hint: 'تلميح: انظر إلى <b>المصباح</b> وإلى <b>المفتاح</b>.',
    mid: { q: 'أصلحتَ انقطاعًا، لكنّ المصباح ما زال منطفئًا! لماذا؟', options: ['لأنّ في المسار انقطاعًا آخر لم يُصلَح بعد', 'لأنّ الإصلاح يحتاج إلى يوم كامل', 'لأنّ المصباح يضيء في الليل فقط'], why: 'انقطاعٌ واحد يكفي ليوقف التيار. ابحث عن <b>الانقطاع الآخر</b>!' } }
];
const FOUND = {
  switch: 'وجدتَه! <b>المفتاح مفتوح</b>؛ ذراعه لا تلامس الطرف الآخر، فالمسار منقطع. سأغلقه…',
  gap: 'صحيح! <b>السلك الأصفر مقطوع</b>، والتيار لا يستطيع القفز فوق الفراغ. سأصل طرفيه…',
  loose: 'أحسنت! <b>السلك الأزرق منفصل عن القطب السالب</b>، فلا يعود التيار إلى البطارية. سأثبّته…',
  same: 'رائع! <b>السلكان على القطب الموجب نفسه</b> والقطب السالب فارغ، فلا يكتمل المسار. سأنقل السلك الأزرق إلى القطب السالب…',
  bulb: 'صحيح! <b>المصباح غير مثبّت في قاعدته</b>، فلا يلامس أطراف التوصيل. سأثبّته…'
};
const OK_TXT = { plus: 'القطب الموجب سليم', minus: 'القطب السالب سليم', battery: 'البطارية سليمة', bulb: 'المصباح سليم', switch: 'المفتاح مغلق وسليم', w1: 'السلك الأحمر سليم', w2: 'السلك الأصفر سليم', w3: 'السلك الأزرق سليم' };

const benches = [];
const tableM = P3.toon(0x6b4bd6), legM = P3.toon(0x2d2170);

function backboardCanvas(b, lit) {
  const iconLit = lit || b.def.kind === 'trace';
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const col = '#' + new THREE.Color(b.def.color).getHexString();
  x.fillStyle = '#17104a'; P3.roundRect(x, 8, 8, 1008, 496, 46); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 2; for (let i = 40; i < 1000; i += 40) { x.beginPath(); x.moveTo(i, 20); x.lineTo(i, 492); x.stroke(); } for (let j = 40; j < 500; j += 40) { x.beginPath(); x.moveTo(20, j); x.lineTo(1004, j); x.stroke(); }
  x.lineWidth = 14; x.strokeStyle = lit ? '#ffe14d' : col; x.shadowColor = x.strokeStyle; x.shadowBlur = 28; P3.roundRect(x, 18, 18, 988, 476, 40); x.stroke(); x.shadowBlur = 0;
  x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  // رقم الدائرة
  x.fillStyle = col; x.beginPath(); x.arc(870, 256, 105, 0, 7); x.fill(); x.lineWidth = 12; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = '#1b0f3d'; x.font = '800 150px "Baloo Bhaijaan 2", Tajawal, sans-serif'; x.fillText(AR[b.i + 1], 870, 270);
  x.fillStyle = '#fff'; x.font = '800 86px "Baloo Bhaijaan 2", Tajawal, sans-serif'; x.fillText(b.def.title, 520, 175);
  x.font = '800 66px "Baloo Bhaijaan 2", Tajawal, sans-serif'; x.fillStyle = lit ? '#7cff6b' : '#ff8fb8';
  x.fillText(lit ? '✓ المصباح يعمل' : (b.def.kind === 'trace' ? 'تتبّع طريق التيار' : 'لماذا انطفأ؟'), 520, 345);
  // أيقونة المصباح
  const bx = 165, by = 250;
  if (iconLit) { const gg = x.createRadialGradient(bx, by - 10, 10, bx, by - 10, 150); gg.addColorStop(0, 'rgba(255,240,150,.9)'); gg.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = gg; x.beginPath(); x.arc(bx, by - 10, 150, 0, 7); x.fill(); }
  x.fillStyle = iconLit ? '#fff07a' : '#4b437a'; x.strokeStyle = iconLit ? '#ffb020' : '#8f86c9'; x.lineWidth = 8;
  x.beginPath(); x.arc(bx, by - 30, 66, Math.PI * 0.8, Math.PI * 2.2); x.lineTo(bx + 30, by + 56); x.lineTo(bx - 30, by + 56); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#b9bfd6'; x.fillRect(bx - 32, by + 60, 64, 36);
  if (!iconLit) { x.strokeStyle = '#ff5f6d'; x.lineWidth = 12; x.beginPath(); x.moveTo(bx - 80, by + 90); x.lineTo(bx + 80, by - 110); x.stroke(); }
  return c;
}

function buildBench(i) {
  const def = DEF[i], a = benchAng(i), b = { i, def, ang: a, solved: false, misses: 0, hits: [], breaks: (def.breaks || []).slice(), fixed: [], traceStep: 0, lit: 0, flowLim: 0 };
  const g = new THREE.Group(); g.position.set(Math.sin(a) * BENCH_R, 0, Math.cos(a) * BENCH_R); g.rotation.y = a + Math.PI; scene.add(g); b.group = g;
  // الطاولة
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 1.35), tableM); top.position.y = 0.82; g.add(top); P3.outline(top, 1.02);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.035, 1.39), new THREE.MeshBasicMaterial({ color: def.color })); edge.position.y = 0.79; g.add(edge);
  [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].forEach(p => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.8, 10), legM); l.position.set(p[0], 0.4, p[1]); g.add(l); });
  const pad = P3.glow(def.color, 3.2, 0.25); pad.position.set(0, 0.03, 0); pad.material.rotation = 0; g.add(pad); b.pad = pad;
  // لوحة الحالة الخلفية
  const bbTex = P3.canvasTex(backboardCanvas(b, false));
  const bb = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshBasicMaterial({ map: bbTex, transparent: true })); bb.position.set(0, 1.42, -0.63); bb.rotation.x = -0.12; g.add(bb); b.bb = bb;
  const bbBack = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.99, 0.04), legM); bbBack.position.set(0, 1.42, -0.66); bbBack.rotation.x = -0.12; g.add(bbBack);
  // لوح الدائرة
  const board = new THREE.Group(); board.position.y = 0.897; g.add(board); b.board = board;
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.025, 1.22), P3.toon(0x1c8f74)); pcb.position.y = -0.0135; board.add(pcb);
  const pcbLine = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.012, 1.26), new THREE.MeshBasicMaterial({ color: 0x0d3b33 })); pcbLine.position.y = -0.02; board.add(pcbLine);
  // البطارية
  const bat = P3.makeBattery({ color: def.bat }); bat.position.set(-0.25, bat.userData.r, -0.33); board.add(bat); b.bat = bat;
  // المصباح
  const bulb = P3.makeBulb(); bulb.position.copy(BULB_P); bulb.userData.head.scale.setScalar(BULB_S); board.add(bulb); b.bulb = bulb;
  // المفتاح
  const sw = P3.makeSwitch(); sw.position.copy(SW_P); board.add(sw); b.sw = sw;
  // الأسلاك
  b.w1 = P3.makeWire(W1, 0xff3b4e); board.add(b.w1);
  const w3pts = def.kind === 'loose' ? W3_LOOSE : def.kind === 'same' ? W3_SAME : W3;
  b.w3 = P3.makeWire(w3pts, 0x3f7bff); board.add(b.w3);
  if (def.kind === 'gap') {
    const pts = P3.samplePts(W2, 60);
    b.w2a = P3.makeWire(pts.slice(0, GAP0 + 1), 0xffd23f); board.add(b.w2a);
    b.w2b = P3.makeWire(pts.slice(GAP1), 0xffd23f); board.add(b.w2b);
    b.gapP = pts[GAP0].clone().add(pts[GAP1]).multiplyScalar(0.5);
    b.fray = [P3.frayed(pts[GAP0], pts[GAP0].clone().sub(pts[GAP0 - 1]).normalize()), P3.frayed(pts[GAP1], pts[GAP1].clone().sub(pts[GAP1 + 1]).normalize())];
    b.fray.forEach(f => board.add(f));
    b.w2 = null;
  } else { b.w2 = P3.makeWire(W2, 0xffd23f); board.add(b.w2); }
  if (def.kind === 'switch' || def.kind === 'two') sw.userData.setOpen(true);
  if (def.kind === 'two') { bulb.userData.head.position.y = 0.2; bulb.userData.head.rotation.z = 0.42; }
  // مناطق اللمس
  const hit = (mesh, id, pri, pos) => { mesh.userData = { bench: b, id, pri }; if (pos) mesh.position.copy(pos); board.add(mesh); b.hits.push(mesh); return mesh; };
  hit(P3.hitSphere(0.085), 'plus', 3, PP.clone().add(V(0.03, 0, 0)));
  hit(P3.hitSphere(0.085), 'minus', 3, PN.clone().add(V(-0.03, 0, 0)));
  hit(P3.hitBox(0.52, 0.24, 0.26), 'battery', 2, V(-0.27, 0.11, -0.33));
  hit(P3.hitBox(0.34, 0.6, 0.38), 'bulb', 2, V(0.58, 0.27, 0));
  hit(P3.hitBox(0.48, 0.22, 0.22), 'switch', 2, V(0, 0.09, 0.34));
  b.wireHits = {};
  ['w1', 'w2', 'w3'].forEach(k => makeWireHit(b, k));
  if (b.gapP) hit(P3.hitSphere(0.1), 'gap', 4, b.gapP);
  hit(P3.hitBox(1.86, 0.02, 1.22), 'board', 0, V(0, 0.005, 0));
  // منطقة اختيار الطاولة من بعيد
  const pick = P3.hitBox(2.3, 2.6, 1.8); pick.position.set(0, 1.2, 0); pick.userData = { bench: b, id: 'pick', pri: 0 }; g.add(pick); b.pick = pick;
  // لافتة عائمة فوق الطاولة
  b.holo = P3.labelSprite([{ t: AR[i + 1], y: 128, font: '800 150px "Baloo Bhaijaan 2", Tajawal, sans-serif', color: '#fff', stroke: '#1b0f3d', sw: 14 }], { w: 256, h: 256, bg: 'rgba(27,15,61,.75)', border: '#' + new THREE.Color(def.color).getHexString(), r: 128 }, 0.62);
  b.holo.position.set(0, 2.45, -0.2); g.add(b.holo);
  // مؤشر التلميح
  b.hintGlow = P3.glow(0xffffff, 0.45, 0); board.add(b.hintGlow);
  b.okGlow = P3.glow(0x7cff6b, 0.5, 0); board.add(b.okGlow);
  // التيار
  b.flow = P3.makeFlow(board, 30, 0xfff07a, 0.095, 0.036);
  if (def.kind === 'trace') { b.lit = 1; bulb.userData.setLit(1, 0); }
  g.updateMatrixWorld(true);
  benches.push(b);
  return b;
}
function makeWireHit(b, k) {
  if (b.wireHits[k]) { b.board.remove(b.wireHits[k]); b.hits.splice(b.hits.indexOf(b.wireHits[k]), 1); }
  const list = k === 'w2' && !b.w2 ? [b.w2a, b.w2b] : [b[k]];
  const grp = new THREE.Group(); grp.userData = { bench: b, id: k, pri: 1 };
  list.forEach(w => { if (!w) return; const m = new THREE.Mesh(new THREE.TubeGeometry(w.userData.curve, 30, 0.055, 6), new THREE.MeshBasicMaterial({ visible: false })); m.userData = grp.userData; grp.add(m); });
  b.board.add(grp); b.hits.push(grp); b.wireHits[k] = grp;
}
function buildPath(b) {
  if (!b.w2) return null;
  const path = new THREE.CurvePath();
  path.add(b.w1.userData.curve);
  const A = V(0.58, 0.10, -0.115), F1 = V(0.58, 0.3, -0.06), F2 = V(0.58, 0.3, 0.06), B = V(0.58, 0.10, 0.115);
  path.add(new THREE.LineCurve3(A, F1)); path.add(new THREE.LineCurve3(F1, F2)); path.add(new THREE.LineCurve3(F2, B));
  path.add(b.w2.userData.curve);
  path.add(new THREE.LineCurve3(V(0.18, 0.105, 0.34), V(-0.18, 0.105, 0.34)));
  path.add(b.w3.userData.curve);
  path.add(new THREE.LineCurve3(V(-0.60, 0.105, -0.33), V(0.125, 0.105, -0.33)));
  const L = path.getCurveLengths(), T = L[L.length - 1];
  b.marks = { bulbIn: L[0] / T, switchIn: L[4] / T, minusIn: L[6] / T };
  b.path = path; b.flow.setPath(path);
  return path;
}

/* ======================= الكاميرا والتحكّم ======================= */
const cam = { mode: 'intro', yaw: 0, pitch: -0.12, vyaw: 0, pos: C0.clone(), look: V(0, 1.4, 4), busy: false, focus: null, gyro: false };
let fovV = 65;
function lookDir(yaw, pitch) { return V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); }
function applyFov() {
  const asp = innerWidth / innerHeight; fovV = asp < 0.8 ? 72 : asp < 1.2 ? 66 : 58;
  camera.fov = fovV; camera.aspect = asp; camera.updateProjectionMatrix();
}
function focusPose(b) {
  const asp = camera.aspect, hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fovV) / 2) * asp);
  const FP = window.__FP || {};
  const D = clamp((FP.fit || (asp < 0.8 ? 0.88 : 1.02)) / Math.tan(hf / 2), asp < 0.8 ? 1.75 : 2.35, 3.6), elev = FP.elev || (asp < 0.8 ? 0.85 : 0.8);
  const center = b.board.localToWorld(V(0, 0.08, 0.02));
  const f = V(Math.sin(b.ang), 0, Math.cos(b.ang));
  const pos = center.clone().addScaledVector(f, -D * Math.cos(elev)); pos.y += D * Math.sin(elev);
  const look = center.clone(); look.y += FP.ly != null ? FP.ly : (asp < 0.8 ? -0.1 : 0.12); look.addScaledVector(V(Math.sin(b.ang), 0, Math.cos(b.ang)), FP.lz != null ? FP.lz : (asp < 0.8 ? 0.45 : 0.1));
  return { pos, look };
}
function camTo(pos, look, dur, done) {
  const p0 = cam.pos.clone(), l0 = cam.look.clone(); cam.busy = true;
  tween(dur, k => { const e = ease(k); cam.pos.lerpVectors(p0, pos, e); cam.look.lerpVectors(l0, look, e); }, () => { cam.busy = false; if (done) done(); });
}
function lookPose() { return { pos: C0.clone(), look: C0.clone().add(lookDir(cam.yaw, cam.pitch).multiplyScalar(4)) }; }
function syncYawFromLook() { const d = cam.look.clone().sub(C0).normalize(); cam.yaw = Math.atan2(d.x, d.z); cam.pitch = Math.asin(clamp(d.y, -1, 1)); }

// الجيروسكوب
const gyro = { a: null, b: null, g: null, off: 0, q: new THREE.Quaternion() };
const _e = new THREE.Euler(), _q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), _z = V(0, 0, 1), _q0 = new THREE.Quaternion();
function devQ(q) {
  const D = Math.PI / 180, ori = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  _e.set(gyro.b * D, gyro.a * D, -gyro.g * D, 'YXZ'); q.setFromEuler(_e); q.multiply(_q1); q.multiply(_q0.setFromAxisAngle(_z, -ori * D)); return q;
}
function onOri(e) { if (e.alpha == null) return; gyro.a = e.alpha; gyro.b = e.beta; gyro.g = e.gamma; }
async function toggleGyro() {
  if (cam.gyro) { cam.gyro = false; syncYawFromLook(); gyroBtn.classList.remove('on'); K.toast('عُد إلى السحب بإصبعك 👆'); return; }
  try {
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') throw 0; }
    window.addEventListener('deviceorientation', onOri);
    setTimeout(() => {
      if (gyro.a == null) { K.toast('جهازك لا يدعم الحركة — اسحب بإصبعك 👆', 2400); return; }
      const q = devQ(new THREE.Quaternion()), f = V(0, 0, -1).applyQuaternion(q); gyro.off = cam.yaw - Math.atan2(f.x, f.z);
      cam.gyro = true; gyroBtn.classList.add('on'); K.toast('حرّك جهازك لتنظر حولك 📱');
    }, 350);
  } catch (err) { K.toast('لم يُسمح باستخدام الحركة — اسحب بإصبعك 👆', 2400); }
}

// اللمس والسحب
const ptr = { down: false, x: 0, y: 0, sx: 0, sy: 0, t: 0, moved: 0 };
canvas.addEventListener('pointerdown', e => { K.audio(); ptr.down = true; ptr.x = ptr.sx = e.clientX; ptr.y = ptr.sy = e.clientY; ptr.t = performance.now(); ptr.moved = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
canvas.addEventListener('pointermove', e => {
  if (!ptr.down) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY; ptr.moved += Math.abs(dx) + Math.abs(dy);
  if (cam.mode === 'look' && !cam.busy && !cam.turn && !cam.gyro) { const s = 3.2 / Math.max(innerWidth, innerHeight); cam.yaw += dx * s * 1.4; cam.pitch = clamp(cam.pitch + dy * s, -0.7, 0.95); cam.vyaw = dx * s * 1.4; if (dragHint) { dragHint.remove(); dragHint = null; } }
});
canvas.addEventListener('pointerup', e => {
  canvas.classList.remove('grab'); if (!ptr.down) return; ptr.down = false;
  if (ptr.moved < 12 && performance.now() - ptr.t < 600) onTap(e.clientX, e.clientY);
});
canvas.addEventListener('pointercancel', () => { ptr.down = false; canvas.classList.remove('grab'); });
addEventListener('keydown', e => { if (cam.mode !== 'look' || cam.busy || cam.turn || cam.gyro) return; if (e.key === 'ArrowLeft') cam.yaw += 0.25; if (e.key === 'ArrowRight') cam.yaw -= 0.25; if (e.key === 'ArrowUp') cam.pitch = clamp(cam.pitch + 0.15, -0.7, 0.95); if (e.key === 'ArrowDown') cam.pitch = clamp(cam.pitch - 0.15, -0.7, 0.95); });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickAt(x, y, objs) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(objs, true); if (!hits.length) return null;
  const d0 = hits[0].distance; let best = null;
  hits.forEach(h => { let o = h.object; while (o && !(o.userData && o.userData.id)) o = o.parent; if (!o) return; if (h.distance > d0 + 0.14) return; if (!best || o.userData.pri > best.userData.pri) best = o; });
  return best;
}
function onTap(x, y) {
  if (K.isOpen() || cam.busy || cam.turn || seqLock) return;
  if (cam.mode === 'look') { const o = pickAt(x, y, benches.map(b => b.pick)); if (o) focusBench(o.userData.bench); return; }
  if (cam.mode === 'focus' && cam.focus && !cam.focus.lock) {
    const b = cam.focus, o = pickAt(x, y, b.hits); if (!o) return;
    const hp = ray.intersectObjects([o], true)[0]; onPart(b, o.userData.id, hp ? hp.point : null);
  }
}

/* ======================= الواجهة ======================= */
K.bar('مختبر نُحاس ٣٦٠', 6);
const tools = K.el('div', 'k-tools'); document.body.appendChild(tools);
const backBtn = K.el('button', 'k-tool', '↩<small>عودة</small>'); backBtn.setAttribute('aria-label', 'العودة إلى وسط المختبر');
const gyroBtn = K.el('button', 'k-tool', '📱<small>حرّك</small>'); gyroBtn.setAttribute('aria-label', 'النظر بتحريك الجهاز');
const nextBtn = K.el('button', 'k-tool', '⟲<small>التالية</small>'); nextBtn.setAttribute('aria-label', 'التوجّه إلى الدائرة التالية');
[backBtn, gyroBtn, nextBtn].forEach(b => tools.appendChild(b));
backBtn.onclick = () => { K.sfx.click(); if (cam.mode === 'focus' && !cam.busy && !(cam.focus && cam.focus.lock)) leaveFocus(); };
gyroBtn.onclick = () => { K.sfx.click(); toggleGyro(); };
nextBtn.onclick = () => { K.sfx.click(); turnToNext(); };
function refreshTools() { backBtn.classList.toggle('k-hidden', cam.mode !== 'focus'); gyroBtn.classList.toggle('k-hidden', cam.mode !== 'look'); nextBtn.classList.toggle('k-hidden', cam.mode !== 'look'); }
tools.classList.add('k-hidden');
let dragHint = null;

/* ======================= التنين ======================= */
const DR = { obj: null, sprite: null, pos: V(0, 3.4, -9), vel: V(), mode: 'circle', target: V(), face: null, t: 0, h: 1.05, flap: 1, yaw: 0, scale: 1, s: 1, perch: false };
async function loadDragon() {
  try {
    const res = await loadGLB('../shared/nuhas.glb', THREE);
    const d = makeDragon(THREE, res, DR.h); d.position.copy(DR.pos); scene.add(d); DR.obj = d; document.body.classList.add('k-no-dr');
    d.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) { o.material.envMapIntensity = 1; } });
  } catch (err) {
    const tex = new THREE.TextureLoader().load('../shared/dragon-full.webp'); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); s.scale.set(0.95, 1.2, 1); s.center.set(0.5, 0);
    const g = new THREE.Group(); g.add(s); g.userData = { update() {}, play() { return 1; }, setFlap() {} }; scene.add(g); DR.obj = g; DR.sprite = s;
  }
}
function dragonTo(p, face, done, opt) { opt = opt || {}; DR.mode = 'go'; DR.target.copy(p); DR.face = face || null; DR.done = done || null; DR.scale = opt.scale || 1; DR.perch = !!opt.perch; K.sfx.whoosh(0.8); }
function dragonCircle() { DR.mode = 'circle'; DR.face = null; DR.scale = 1; DR.perch = false; }
function dragonMouth() {
  if (!DR.obj) return V(0, 3, 0);
  const f = V(Math.sin(DR.yaw), 0, Math.cos(DR.yaw)), h = DR.h * DR.s;
  return DR.obj.position.clone().add(V(0, h * 0.74, 0)).addScaledVector(f, h * 0.2);
}
function updateDragon(dt, t) {
  if (!DR.obj) return; const o = DR.obj;
  let goal;
  if (DR.mode === 'circle') { const a = t * 0.22; goal = V(Math.sin(a) * 2.7, 3.0 + Math.sin(t * 0.9) * 0.25, Math.cos(a) * 2.7); }
  else goal = DR.target;
  const prev = o.position.clone();
  if (DR.mode === 'circle') o.position.lerp(goal, 1 - Math.exp(-dt * 1.6));
  else { const d = goal.clone().sub(o.position), L = d.length(), st = Math.min(L, Math.max(L * 3, 1.6) * dt); if (L > 1e-5) o.position.addScaledVector(d, st / L); }
  if (DR.mode === 'hover' && !DR.perch) o.position.y += Math.sin(t * 2.2) * 0.0025;
  DR.s += (DR.scale - DR.s) * (1 - Math.exp(-dt * 3)); o.scale.setScalar(DR.s);
  const v = o.position.clone().sub(prev);
  let wantYaw = DR.yaw;
  if (DR.face) { const d = DR.face.clone().sub(o.position); wantYaw = Math.atan2(d.x, d.z); }
  else if (v.lengthSq() > 1e-7) wantYaw = Math.atan2(v.x, v.z);
  let dy = wantYaw - DR.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
  DR.yaw += dy * (1 - Math.exp(-dt * 4)); o.rotation.y = DR.yaw;
  const speed = v.length() / Math.max(dt, 1e-3);
  o.rotation.order = 'YXZ'; o.rotation.z = clamp(-dy * 0.5, -0.4, 0.4);
  const tiltGoal = DR.mode === 'hover' && DR.perch ? -0.28 : clamp(speed * 0.06, 0, 0.35); o.rotation.x += (tiltGoal - o.rotation.x) * (1 - Math.exp(-dt * 5));
  if (DR.mode === 'hold') return;
  if (o.userData.setFlap) o.userData.setFlap(DR.mode === 'hover' && DR.perch ? 0 : 1);
  if (o.userData.update) o.userData.update(dt, t);
  if (DR.mode === 'go' && o.position.distanceTo(DR.target) < 0.02) { DR.mode = 'hover'; const f = DR.done; DR.done = null; if (f) f(); }
}
function dragonSpot(b) { // يجلس فوق لوحة الطاولة من جهة اليسار
  return camera.aspect < 0.8 ? b.group.localToWorld(V(0.66, 1.9, -0.69)) : b.group.localToWorld(V(1.22, 1.15, 0.38));
}

/* ======================= منطق اللعبة ======================= */
const score = { miss: 0, wrongQ: 0 };
let seqLock = false;
let solvedCount = 0;
function solvedList() { return benches.map(b => b.solved); }

function focusBench(b) {
  if (b.solved) { K.say(`أصلحنا الدائرة ${AR[b.i + 1]} من قبل ✓ — المصباح يعمل. اختر طاولة أخرى!`); K.sfx.chime(); return; }
  cam.mode = 'focus'; cam.focus = b; refreshTools(); if (dragHint) { dragHint.remove(); dragHint = null; } if (cam.gyro) { cam.gyro = false; gyroBtn.classList.remove('on'); }
  const P = focusPose(b); K.sfx.whoosh(0.7);
  camTo(P.pos, P.look, 1.1, () => {
    K.say(b.def.intro);
    if (b.def.kind === 'trace' && b.traceStep === 0) pulseAt(b, PP);
  });
  dragonTo(dragonSpot(b), P.pos.clone(), null, camera.aspect < 0.8 ? { scale: 0.62, perch: true } : { scale: 0.6 });
}
function leaveFocus(done) {
  const b = cam.focus; cam.mode = 'look'; cam.focus = null; refreshTools();
  if (b) { cam.yaw = b.ang; cam.pitch = -0.12; }
  const P = lookPose(); camTo(P.pos, P.look, 1.0, done); dragonCircle();
}
function turnToNext() {
  const left = benches.filter(b => !b.solved); if (!left.length || cam.busy || cam.turn || seqLock) return;
  if (cam.gyro) { cam.gyro = false; gyroBtn.classList.remove('on'); syncYawFromLook(); }
  let best = left[0], bd = 9;
  left.forEach(b => { let d = b.ang - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const ad = d < 0.2 ? d + 2 * Math.PI : d; if (Math.abs(d) > 0.2 && ad < bd) { bd = ad; best = b; } });
  if (left.length === 1) best = left[0];
  let d = best.ang - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const y0 = cam.yaw, p0 = cam.pitch; cam.turn = true; cam.vyaw = 0;
  tween(0.9, k => { const e = ease(k); cam.yaw = y0 + d * e; cam.pitch = p0 + (-0.12 - p0) * e; }, () => { cam.turn = false; });
}

let hintPulse = null;
function pulseAt(b, p) { b.hintGlow.position.copy(p); hintPulse = b; }
function stopPulse() { if (hintPulse) hintPulse.hintGlow.material.opacity = 0; hintPulse = null; }

function showOk(b, id, p) {
  score.miss++; b.misses++;
  K.sfx.beep(false); K.vibrate(20);
  b.okGlow.position.copy(p ? b.board.worldToLocal(p.clone()) : V(0, 0.1, 0)); b.okGlow.material.opacity = 1;
  tween(0.8, k => { b.okGlow.material.opacity = 1 - k; b.okGlow.scale.setScalar(0.4 + k * 0.4); });
  K.toast('✓ ' + (OK_TXT[id] || 'هذا الجزء سليم'), 1400);
  if (b.misses === 2 && b.def.hint) { K.say(b.def.hint); breakHintPulse(b); }
  else if (b.misses > 2 && b.misses % 2 === 1) breakHintPulse(b);
}
function breakHintPulse(b) {
  const k = b.breaks[0]; if (!k) return;
  const where = { switch: V(0, 0.12, 0.34), gap: b.gapP, loose: V(-0.68, 0.2, -0.33), same: PN, bulb: V(0.58, 0.38, 0) }[k];
  if (where) pulseAt(b, where);
}

function onPart(b, id, p) {
  if (id === 'battery' && p) { const lp = b.board.worldToLocal(p.clone()); if (lp.x > -0.09) id = 'plus'; else if (lp.x < -0.38) id = 'minus'; }
  if (id === 'board') { K.toast('المس أحد أجزاء الدائرة 👆', 1200); return; }
  if (b.def.kind === 'trace') return onTrace(b, id, p);
  const brk = b.def.accept[id];
  if (brk && b.breaks.includes(brk)) return found(b, brk, p);
  showOk(b, id, p);
}

// ---- الدائرة ١: تتبّع مسار التيار ----
const TRACE = [
  { id: 'plus', lim: () => buildPath(cam.focus) && cam.focus.marks.bulbIn, say: 'ممتاز! من <b>القطب الموجب +</b> يخرج التيار ويسير في السلك الأحمر… إلى أي جزء يصل؟ المسه.' },
  { id: 'bulb', lim: () => cam.focus.marks.switchIn, say: 'نعم! يمرّ التيار في <b>المصباح</b> فيضيء، ثم يسير في السلك الأصفر… إلى أين؟' },
  { id: 'switch', lim: () => cam.focus.marks.minusIn, say: 'صحيح! يعبر <b>المفتاح المغلق</b>، ثم يسير في السلك الأزرق… وأين ينتهي؟' },
  { id: 'minus', lim: () => 1, say: 'رائع! يعود التيار إلى <b>القطب السالب −</b>. هذا <b>مسار مغلق</b> يدور ويدور!' }
];
function onTrace(b, id, p) {
  const step = TRACE[b.traceStep];
  if (!step) return;
  if (id !== step.id) {
    score.miss++; b.misses++; K.sfx.buzz(); K.vibrate(30);
    K.toast(b.traceStep === 0 ? 'ابدأ من القطب الموجب + 🔋' : 'تتبّع السلك المضيء… أين يصل التيار؟', 1600);
    if (b.misses >= 2) pulseAt(b, { plus: PP, bulb: V(0.58, 0.38, 0), switch: V(0, 0.12, 0.34), minus: PN }[step.id]);
    return;
  }
  stopPulse(); b.traceStep++; K.sfx.spark(); K.sfx.chime();
  const pp = p || b.board.localToWorld(PP.clone()); sparks.burst(pp, [0xffe14d, 0x5ce1ff, 0xffffff], 26, 1.1, 0.7, -2);
  const lim0 = b.flowLim, lim1 = step.lim(); b.flow.show(true);
  tween(1.1, k => { b.flowLim = lim0 + (lim1 - lim0) * easeOut(k); b.flow.setLimit(b.flowLim); });
  K.say(step.say);
  if (b.traceStep >= TRACE.length) { b.lock = true; later(2.4, () => askWhy(b, b.def.q, () => solveBench(b))); }
}

// ---- العثور على الانقطاع وإصلاحه ----
function found(b, brk, p) {
  b.lock = true; stopPulse(); b.breaks.splice(b.breaks.indexOf(brk), 1); b.fixed.push(brk);
  K.sfx.zap(); K.vibrate([30, 40, 30]);
  const wp = p || b.board.localToWorld(V(0, 0.15, 0));
  sparks.burst(wp, [0xff5fa2, 0xffe14d, 0x5ce1ff], 40, 1.4, 0.8, -2.5); bigSparks.burst(wp, 0xffffff, 6, 0.6, 0.4, 0);
  K.say(FOUND[brk]);
  if (DR.obj && DR.obj.userData.play) DR.obj.userData.play('celebrate', { once: true, then: 'idle' });
  later(1.3, () => fix(b, brk, () => {
    if (b.breaks.length) {
      K.sfx.buzz();
      later(0.6, () => askWhy(b, b.def.mid, () => { b.lock = false; b.misses = 0; K.say('هيا! ابحث عن <b>الانقطاع الآخر</b> والمسه.'); }));
    } else lightUp(b);
  }));
}
function fix(b, brk, done) {
  const sw = b.sw.userData;
  if (brk === 'switch') {
    tween(0.45, k => sw.setAngle(1 - easeOut(k)), () => { K.sfx.click(); const cp = b.board.localToWorld(V(-0.12, 0.1, 0.34)); sparks.burst(cp, [0x9ff3ff, 0xffffff], 22, 0.9, 0.5, -2); done(); });
  } else if (brk === 'bulb') {
    const h = b.bulb.userData.head, y0 = h.position.y, r0 = h.rotation.z;
    tween(0.9, k => { const e = easeOut(k); h.position.y = y0 + (0.07 - y0) * e; h.rotation.z = r0 * (1 - e); h.rotation.y = e * Math.PI * 4; }, () => { K.sfx.click(); done(); });
  } else if (brk === 'gap') {
    const pts = P3.samplePts(W2, 60), dir = pts[GAP1].clone().sub(pts[GAP0]), len = dir.length() + 0.05; dir.normalize();
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, len, 16), P3.toon(0x7cff6b, { emissive: 0x1a6a1a, ei: 0.5 })); P3.outline(sleeve, 1.12);
    sleeve.quaternion.setFromUnitVectors(V(0, 1, 0), dir); b.board.add(sleeve);
    const target = b.gapP.clone();
    tween(0.7, k => { sleeve.position.copy(target).add(V(0, 0.45 * (1 - easeOut(k)), 0)); }, () => {
      [b.w2a, b.w2b].concat(b.fray).forEach(o => b.board.remove(o));
      b.w2 = P3.makeWire(W2, 0xffd23f); b.board.add(b.w2); makeWireHit(b, 'w2');
      K.sfx.click(); sparks.burst(b.board.localToWorld(target.clone()), [0x7cff6b, 0xffffff], 26, 1, 0.5, -2); done();
    });
  } else if (brk === 'loose' || brk === 'same') {
    const from = P3.samplePts(brk === 'loose' ? W3_LOOSE : W3_SAME, 40), to = P3.samplePts(W3, 40), tmp = from.map(v => v.clone());
    tween(0.9, k => { const e = easeBack(k); for (let n = 0; n < 40; n++) tmp[n].lerpVectors(from[n], to[n], Math.min(1.08, e)); P3.setWirePoints(b.w3, tmp); }, () => {
      P3.setWirePoints(b.w3, W3); makeWireHit(b, 'w3'); K.sfx.click(); b.w3.userData.tips[1].scale.setScalar(1);
      sparks.burst(b.board.localToWorld(PN.clone()), [0x5ce1ff, 0xffffff], 26, 1, 0.5, -2); done();
    });
  }
}
function lightUp(b) {
  buildPath(b); b.flow.show(true); b.flowLim = 0; K.sfx.power();
  tween(1.3, k => { b.flowLim = easeOut(k); b.flow.setLimit(b.flowLim); });
  tween(0.6, k => { b.lit = k; }, () => {
    const bp = b.board.localToWorld(V(0.58, 0.34, 0));
    sparks.burst(bp, [0xffe14d, 0xfff3b0, 0xffa43a], 60, 1.6, 1, -1.5); bigSparks.burst(bp, [0xffe14d, 0xffffff], 10, 0.8, 0.6, 0);
    K.flash('#fff3a0', 0.35); K.say('⚡ اكتمل المسار فأضاء المصباح! انظر إلى التيار يدور من <b>+</b> إلى <b>−</b>.');
  }, 1.0);
  later(3.0, () => { if (b.def.q) askWhy(b, b.def.q, () => solveBench(b)); else solveBench(b); });
}
function askWhy(b, q, done) {
  K.ask({ title: 'فكّر واستنتج 🤔', q: q.q, options: q.options, answer: 0, why: q.why, hint: 'ليست هذه… فكّر في <b>المسار</b>: هل هو مغلق أم منقطع؟', next: 'متابعة ⬅',
    done: first => { if (!first) score.wrongQ++; done(); } });
}

function solveBench(b) {
  b.solved = true; b.lock = true; solvedCount++; K.progress(solvedCount);
  b.bb.material.map = P3.canvasTex(backboardCanvas(b, true)); b.bb.material.needsUpdate = true;
  drawFloor(solvedList());
  // عودة إلى الوسط ثم ينفث التنين البرق نحو قوس السقف
  cam.mode = 'look'; cam.focus = null; refreshTools(); cam.yaw = b.ang; cam.pitch = 0.62;
  const P = lookPose(); camTo(P.pos, P.look, 1.2);
  const segMid = V(Math.sin(b.ang) * RING_R, RING_Y, Math.cos(b.ang) * RING_R);
  const sa = b.ang + 0.42, spot = V(Math.sin(sa) * 2.55, RING_Y - 0.9, Math.cos(sa) * 2.55);
  seqLock = true; dragonTo(spot, segMid, null, { scale: 1 });
  later(1.8, () => {
    if (DR.obj && DR.obj.userData.play) DR.obj.userData.play('celebrate', { once: true, then: 'idle' });
    K.sfx.hum(0.6);
    tween(1.2, k => {
      const m = dragonMouth();
      breath.set(m, segMid, camera, 0.16, 0.07 + Math.sin(k * 40) * 0.02); breath2.set(m, segMid, camera, 0.24, 0.035);
      if (Math.random() < 0.5) sparks.emit(segMid, V((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2), 0xffe14d, 0.6, -3);
      setRing(b.i, easeOut(k));
    }, () => {
      breath.hide(); breath2.hide(); K.sfx.zap(); K.sfx.power(); setRing(b.i, 1);
      bigSparks.burst(segMid, [0xffe14d, 0xffffff, 0x5ce1ff], 30, 2.2, 1.1, -2);
      if (solvedCount >= 6) later(0.8, finale);
      else later(0.9, () => {
        cam.pitch = -0.12; const P2 = lookPose(); camTo(P2.pos, P2.look, 1.0, () => { seqLock = false; });
        dragonCircle();
        var LEFT = ['', '<b>دائرة واحدة</b> فقط!', '<b>دائرتان</b>.', '<b>ثلاث</b> دوائر.', '<b>أربع</b> دوائر.', '<b>خمس</b> دوائر.'];
        K.say(solvedCount === 1 ? 'أضاء جزء من حلقة السقف! بقيت ' + LEFT[5] + ' اسحب لتنظر حولك، أو اضغط <b>⟲ التالية</b>.' : 'رائع! بقيت ' + LEFT[6 - solvedCount] + ' أيّ طاولة تختار الآن؟');
      });
    });
  });
}

function finale() {
  K.say('⚡⚡ عادت الكهرباء إلى المختبر كله! أنت محقّق دوائر حقيقي!');
  K.sfx.boom(); K.flash('#ffffff', 0.7);
  drawWall(true);
  cam.pitch = 0.55; const P = lookPose(); camTo(P.pos, P.look, 1.0);
  tween(2.0, k => { chandM.emissiveIntensity = k * 1.4; chandGlow.material.opacity = k; hemi.intensity = 1.5 + k * 0.9; floorMat.color.setScalar(0.87 + k * 0.13); });
  let n = 0; const fire = () => { if (n++ > 9) return; const a = Math.random() * 6.28, r = 1 + Math.random() * 3.5; const p = V(Math.sin(a) * r, 3 + Math.random() * 2, Math.cos(a) * r); bigSparks.burst(p, [[0xff5fa2, 0xffe14d], [0x5ce1ff, 0x7cff6b], [0xb28cff, 0xffa43a]][n % 3], 34, 2.4, 1.3, -1.6); sparks.burst(p, 0xffffff, 30, 1.4, 0.9, -2); K.sfx.pop(); later(0.35, fire); };
  fire();
  if (DR.obj && DR.obj.userData.play) DR.obj.userData.play('celebrate', { once: true, then: 'idle' });
  dragonCircle();
  later(4.2, () => {
    cam.pitch = -0.12; const P2 = lookPose(); camTo(P2.pos, P2.look, 1.0);
    const total = score.miss + score.wrongQ * 2, stars = total <= 3 ? 3 : total <= 8 ? 2 : 1;
    K.finish({ stars, key: 'lab360', title: 'أعدتَ الضوء إلى المختبر! 🏆', html:
      '<p><b>ماذا اكتشفنا؟</b></p>' +
      '<p>💡 يضيء المصباح عندما يكون <b>المسار مغلقًا</b>: يخرج التيار من <b>القطب الموجب +</b>، ويمرّ في الأسلاك والمصباح والمفتاح المغلق، ثم يعود إلى <b>القطب السالب −</b>.</p>' +
      '<p>🚫 وينطفئ المصباح إذا <b>انقطع المسار</b> في أيّ موضع: مفتاح مفتوح، أو سلك مقطوع، أو سلك منفصل عن البطارية، أو مصباح غير مثبّت، أو سلكان على القطب نفسه.</p>' });
  });
}

/* ======================= الحلقة الرئيسية ======================= */
let raf = 0, lastT = 0;
function update(dt) {
  NOW += dt; runTweens();
  const t = NOW;
  // الكاميرا
  if (cam.mode === 'look' && !cam.busy) {
    if (cam.gyro && gyro.a != null) {
      devQ(gyro.q); const qo = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), gyro.off); camera.quaternion.copy(qo.multiply(gyro.q)); camera.position.copy(C0);
      const f = V(0, 0, -1).applyQuaternion(camera.quaternion); cam.look.copy(C0).addScaledVector(f, 4); cam.pos.copy(C0);
    } else {
      if (!ptr.down && !cam.turn) { cam.yaw += cam.vyaw; cam.vyaw *= 0.9; }
      const P = lookPose(); cam.pos.copy(P.pos); cam.look.copy(P.look);
    }
  }
  if (!(cam.mode === 'look' && cam.gyro && !cam.busy)) { camera.position.copy(cam.pos); camera.lookAt(cam.look); }
  // الدوائر
  benches.forEach(b => {
    b.bulb.userData.setLit(b.lit, t);
    b.flow.update(dt, 0.11);
    b.pad.material.opacity = b.solved ? 0.55 : 0.18 + Math.sin(t * 3 + b.i) * 0.08;
    b.holo.position.y = 2.45 + Math.sin(t * 1.6 + b.i) * 0.05;
    b.holo.material.opacity = cam.focus === b ? 0 : 1;
    if (b.def.kind === 'two' && b.breaks.includes('bulb')) { b.bulb.userData.head.rotation.x = Math.sin(t * 5) * 0.05; }
    if (b.def.kind === 'loose' && b.breaks.includes('loose')) { /* السلك يتأرجح قليلًا عبر وميض الطرف */ b.w3.userData.tips[1].scale.setScalar(1 + Math.sin(t * 6) * 0.15); }
  });
  if (hintPulse) { hintPulse.hintGlow.material.opacity = 0.55 + Math.sin(t * 7) * 0.45; hintPulse.hintGlow.scale.setScalar(0.35 + Math.sin(t * 7) * 0.08); }
  ring.forEach((r, i) => { if (r.on > 0.5) r.glows.forEach((s, k) => (s.material.opacity = 0.6 + Math.sin(t * 4 + k + i) * 0.25)); });
  chandBall.rotation.y += dt * 0.4;
  // غبار
  const mp = motes.p; for (let i = 0; i < motes.n; i++) { mp[i * 3 + 1] += dt * (0.05 + (i % 5) * 0.02); if (mp[i * 3 + 1] > 5.6) mp[i * 3 + 1] = 0.1; }
  motes.pts.geometry.attributes.position.needsUpdate = true;
  sparks.update(dt); bigSparks.update(dt);
  updateDragon(dt, t);
}
function frame() {
  raf = requestAnimationFrame(frame);
  const tn = performance.now(), dt = lastT ? Math.min(0.05, (tn - lastT) / 1000) : 1 / 60; lastT = tn;
  update(dt); renderer.render(scene, camera);
}
function onResize() { renderer.setSize(innerWidth, innerHeight, false); applyFov(); if (cam.mode === 'focus' && cam.focus && !cam.busy) { const P = focusPose(cam.focus); cam.pos.copy(P.pos); cam.look.copy(P.look); } }
addEventListener('resize', onResize);
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !TEST) { lastT = 0; frame(); } });

/* ======================= البدء ======================= */
async function boot() {
  applyFov();
  try { await Promise.race([Promise.all([document.fonts.load('800 80px "Baloo Bhaijaan 2"'), document.fonts.load('800 80px Tajawal')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  drawWall(false); drawFloor([0, 0, 0, 0, 0, 0].map(Boolean));
  for (let i = 0; i < 6; i++) buildBench(i);
  benches.forEach(buildPath);
  ring.forEach((r, i) => setRing(i, 0));
  cam.yaw = 0; cam.pitch = -0.12; const P = lookPose(); cam.pos.copy(P.pos); cam.look.copy(P.look);
  loadDragon();
  if (TEST) { window.__LAB = { ring, get seqLock() { return seqLock; }, THREE, scene, camera, renderer, benches, cam, DR, update, render: () => renderer.render(scene, camera), step(n, dt) { for (let i = 0; i < n; i++) update(dt || 1 / 30); renderer.render(scene, camera); }, focusBench, onPart, start, leaveFocus, solveBench, finale, turnToNext, score, DEF }; }
  else frame();
  K.intro({
    title: 'مختبر نُحاس ٣٦٠',
    text: 'انطفأت أضواء مختبر التنين <b>نُحاس</b> بسبب العاصفة! حولك <b>ستّ دوائر كهربائية</b>.<br>' +
      '🔍 <b>انظر حولك</b> واقترب من كل طاولة.<br>⚡ <b>المس موضع انقطاع المسار</b> لإصلاحه.<br>🤔 ثم <b>استنتج</b>: لماذا أضاء المصباح أو انطفأ؟',
    button: 'ادخل المختبر ⚡', start
  });
}
function start() {
  cam.mode = 'look'; tools.classList.remove('k-hidden'); refreshTools();
  dragHint = K.el('div', 'k-hint', '👆 اسحب لتنظر حولك'); document.body.appendChild(dragHint);
  setTimeout(() => { if (dragHint) { dragHint.remove(); dragHint = null; } }, 7000);
  later(0.6, () => { K.say('مرحبًا بك في مختبري! أطفأت العاصفة الأنوار… أصلِح الدوائر الستّ لتعود الكهرباء. ابدأ بالطاولة <b>١</b> أمامك: <b>المسها</b>!'); });
  K.sfx.whoosh(1.2);
}
boot();
