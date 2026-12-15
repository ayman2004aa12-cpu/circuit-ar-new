// قطع الدائرة الكهربائية ثلاثية الأبعاد بأسلوب كرتوني: بطارية، مصباح، مفتاح، أسلاك، شرر، برق
import * as THREE from '../../vendor/three/three.module.js';

// ---------- أدوات عامة ----------
let _grad = null;
export function gradMap() {
  if (_grad) return _grad;
  const d = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  _grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); _grad.minFilter = _grad.magFilter = THREE.NearestFilter; _grad.needsUpdate = true;
  return _grad;
}
export function toon(color, o) {
  o = o || {};
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradMap() });
  if (o.emissive != null) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei == null ? 1 : o.ei; }
  if (o.transparent) { m.transparent = true; m.opacity = o.opacity == null ? 0.5 : o.opacity; m.depthWrite = false; }
  if (o.side) m.side = o.side;
  return m;
}
const OUTM = new THREE.MeshBasicMaterial({ color: 0x140a30, side: THREE.BackSide });
export function outline(mesh, s) {
  const o = new THREE.Mesh(mesh.geometry, OUTM); o.scale.setScalar(s || 1.06); o.raycast = () => {}; mesh.add(o); return o;
}
let _glow = null;
export function glowTex() {
  if (_glow) return _glow;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.85)'); g.addColorStop(0.45, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); _glow = new THREE.CanvasTexture(c); _glow.colorSpace = THREE.SRGBColorSpace; return _glow;
}
export function glow(color, size, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: opacity == null ? 1 : opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size || 1); s.raycast = () => {}; return s;
}
// لافتة نصية (Sprite أو مستوى)
export function textCanvas(lines, o) {
  o = o || {};
  const w = o.w || 512, h = o.h || 256, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (o.bg) { x.fillStyle = o.bg; roundRect(x, 6, 6, w - 12, h - 12, o.r || 40); x.fill(); }
  if (o.border) { x.lineWidth = o.bw || 10; x.strokeStyle = o.border; x.shadowColor = o.border; x.shadowBlur = 24; roundRect(x, 10, 10, w - 20, h - 20, o.r || 36); x.stroke(); x.shadowBlur = 0; }
  lines.forEach(L => {
    x.font = L.font || '800 90px "Baloo Bhaijaan 2", Tajawal, sans-serif'; x.fillStyle = L.color || '#fff';
    if (L.glow) { x.shadowColor = L.glow; x.shadowBlur = 22; }
    if (L.stroke) { x.lineWidth = L.sw || 10; x.strokeStyle = L.stroke; x.lineJoin = 'round'; x.strokeText(L.t, L.x == null ? w / 2 : L.x, L.y); }
    x.fillText(L.t, L.x == null ? w / 2 : L.x, L.y); x.shadowBlur = 0;
  });
  return c;
}
export function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function labelSprite(lines, o, scale) {
  const t = canvasTex(textCanvas(lines, o));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  const c = t.image; s.scale.set(scale * c.width / c.height, scale, 1); s.raycast = () => {}; return s;
}
export function labelPlane(lines, o, scale) {
  const t = canvasTex(textCanvas(lines, o)); const c = t.image;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(scale * c.width / c.height, scale), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.raycast = () => {}; return m;
}
// منطقة لمس غير مرئية أكبر من القطعة لتسهيل اللمس على الهاتف
const HITM = new THREE.MeshBasicMaterial({ visible: false });
export function hitSphere(r) { return new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), HITM); }
export function hitBox(w, h, d) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), HITM); }

// ---------- البطارية ----------
export function makeBattery(o) {
  o = o || {}; const L = o.len || 0.62, r = o.r || 0.105, g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 0.62, 28), toon(o.color || 0x2fd06b)); body.rotation.z = Math.PI / 2; body.position.x = -L * 0.19; g.add(body); outline(body, 1.05);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 0.38, 28), toon(0xf2a33a)); cap.rotation.z = Math.PI / 2; cap.position.x = L * 0.31; g.add(cap); outline(cap, 1.05);
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.38, r * 0.42, L * 0.07, 20), toon(0xffe27a, { emissive: 0x553300, ei: 0.4 })); nub.rotation.z = Math.PI / 2; nub.position.x = L * 0.535; g.add(nub); outline(nub, 1.08);
  const neg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.012, 24), toon(0xb8c2d6)); neg.rotation.z = Math.PI / 2; neg.position.x = -L * 0.5 - 0.006; g.add(neg);
  // رموز القطبين
  const plus = labelPlane([{ t: '+', y: 140, font: '900 230px Tajawal, sans-serif', color: '#fff', stroke: '#7a2a00', sw: 18 }], { w: 256, h: 256 }, 0.2);
  plus.rotation.x = -Math.PI / 2; plus.position.set(L * 0.31, r + 0.004, 0); g.add(plus);
  const minus = labelPlane([{ t: '−', y: 128, font: '900 230px Tajawal, sans-serif', color: '#fff', stroke: '#063b1d', sw: 18 }], { w: 256, h: 256 }, 0.2);
  minus.rotation.x = -Math.PI / 2; minus.position.set(-L * 0.36, r + 0.004, 0); g.add(minus);
  // برق صغير مرسوم
  const zap = labelPlane([{ t: '⚡', y: 135, font: '120px sans-serif', color: '#fff27a' }], { w: 256, h: 256 }, 0.16);
  zap.rotation.x = -Math.PI / 2; zap.rotation.z = Math.PI / 2; zap.position.set(-L * 0.12, r + 0.004, 0); g.add(zap);
  // مهدان
  [-L * 0.28, L * 0.25].forEach(x => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, r * 0.9, r * 1.7), toon(0x6b4bd6)); c.position.set(x, -r * 0.55, 0); g.add(c); });
  g.position.y = r;
  g.userData = { plus: new THREE.Vector3(L * 0.575, r, 0), minus: new THREE.Vector3(-L * 0.5 - 0.02, r, 0), r, L, body, cap };
  return g;
}

// ---------- المصباح ----------
export function makeBulb(o) {
  o = o || {}; const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 28), toon(0x8e5cff)); base.position.y = 0.035; g.add(base); outline(base, 1.05);
  // طرفا التوصيل
  const tA = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 14), toon(0xffc95a)); tA.position.set(0, 0.075, -0.115); g.add(tA);
  const tB = tA.clone(); tB.position.z = 0.115; g.add(tB);
  const head = new THREE.Group(); head.position.y = 0.07; g.add(head);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.09, 22), toon(0xd9dde8)); screw.position.y = 0.045; head.add(screw); outline(screw, 1.06);
  for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 6, 22), toon(0xaab0c0)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.015 + i * 0.028; head.add(ring); }
  const glassM = new THREE.MeshToonMaterial({ color: 0xcfe8ff, gradientMap: gradMap(), transparent: true, opacity: 0.42, depthWrite: false, emissive: new THREE.Color(0xffe066), emissiveIntensity: 0 });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.12, 28, 20), glassM); glass.position.y = 0.2; glass.scale.y = 1.12; head.add(glass);
  const glassOut = outline(glass, 1.04); glassOut.material = new THREE.MeshBasicMaterial({ color: 0x18124a, side: THREE.BackSide, transparent: true, opacity: 0.7 });
  const filM = new THREE.MeshBasicMaterial({ color: 0x5a4a3a });
  const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40; pts.push(new THREE.Vector3(Math.sin(a * Math.PI * 10) * 0.018, 0.17 + Math.cos(a * Math.PI * 10) * 0.018 * 0.4, (a - 0.5) * 0.09)); }
  const fil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0045, 6), filM); head.add(fil);
  [-0.045, 0.045].forEach(z => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), filM); leg.position.set(0, 0.125, z); head.add(leg); });
  const halo = glow(0xffd84a, 0.9, 0); halo.position.y = 0.2; head.add(halo);
  const halo2 = glow(0xfff3b0, 0.35, 0); halo2.position.y = 0.2; head.add(halo2);
  g.userData = {
    head, glass, lit: 0,
    A: new THREE.Vector3(0, 0.075, -0.115), B: new THREE.Vector3(0, 0.075, 0.115),
    center: new THREE.Vector3(0, 0.27, 0),
    setLit(v, t) {
      g.userData.lit = v; const fl = v > 0 ? 0.9 + Math.sin((t || 0) * 23) * 0.04 + Math.sin((t || 0) * 7) * 0.03 : 0;
      glassM.emissiveIntensity = v * 1.6 * fl; glassM.opacity = 0.42 + v * 0.4; filM.color.setHex(v > 0.05 ? 0xfff2a0 : 0x5a4a3a);
      halo.material.opacity = v * 0.95 * fl; halo.scale.setScalar(0.7 + v * 0.5); halo2.material.opacity = v * fl;
    }
  };
  return g;
}

// ---------- المفتاح (مفتاح سكّيني) ----------
export function makeSwitch(o) {
  o = o || {}; const g = new THREE.Group(), w = 0.36;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.035, 0.16), toon(0xff8a3d)); plate.position.y = 0.0175; g.add(plate); outline(plate, 1.04);
  const postM = toon(0xffd23f);
  const left = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.07, 14), postM); left.position.set(-w / 2, 0.07, 0); g.add(left);
  const right = left.clone(); right.position.x = w / 2; g.add(right);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.05), toon(0xd0d6e6)); clip.position.set(-w / 2 + 0.06, 0.065, 0); g.add(clip);
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.05), toon(0xd0d6e6)); hinge.position.set(w / 2 - 0.06, 0.07, 0); g.add(hinge);
  const pivot = new THREE.Group(); pivot.position.set(w / 2 - 0.06, 0.095, 0); g.add(pivot);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.016, 0.032), toon(0xe39a5b, { emissive: 0x401800, ei: 0.3 })); blade.position.x = -(w - 0.06) / 2; pivot.add(blade); outline(blade, 1.12);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.06, 6, 12), toon(0xff3d6e)); handle.rotation.z = Math.PI / 2; handle.position.x = -(w - 0.06) - 0.03; pivot.add(handle); outline(handle, 1.1);
  const spark = glow(0x9ff3ff, 0.25, 0); spark.position.set(-w / 2 + 0.06, 0.1, 0); g.add(spark);
  g.userData = {
    pivot, open: false, a: 0, spark,
    L: new THREE.Vector3(-w / 2, 0.08, 0), R: new THREE.Vector3(w / 2, 0.08, 0),
    setOpen(v) { g.userData.open = v; g.userData.a = v ? 1 : 0; pivot.rotation.z = -g.userData.a * 1.05; },
    setAngle(a) { g.userData.a = a; pivot.rotation.z = -a * 1.05; }
  };
  return g;
}

// ---------- الأسلاك ----------
export function wireMat(color) { return toon(color); }
export function makeWire(points, color, r) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => p.clone()), false, 'catmullrom', 0.4);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), r || 0.02, 10), wireMat(color));
  const out = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), (r || 0.02) * 1.5, 8), OUTM); out.raycast = () => {}; mesh.add(out);
  const tips = [];
  [0, 1].forEach(e => { const t = new THREE.Mesh(new THREE.SphereGeometry((r || 0.02) * 1.35, 12, 10), toon(0xffb24a, { emissive: 0x442200, ei: 0.3 })); t.position.copy(curve.getPoint(e)); mesh.add(t); tips.push(t); });
  mesh.userData = { curve, color, r: r || 0.02, tips, out, points: points.map(p => p.clone()) };
  return mesh;
}
export function setWirePoints(mesh, points) {
  const u = mesh.userData, curve = new THREE.CatmullRomCurve3(points.map(p => p.clone()), false, 'catmullrom', 0.4);
  mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), u.r, 10);
  u.curve = curve; u.points = points.map(p => p.clone()); u.tips[0].position.copy(curve.getPoint(0)); u.tips[1].position.copy(curve.getPoint(1));
  u.out.geometry.dispose(); u.out.geometry = new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), u.r * 1.5, 8);
}
export function samplePts(points, n) {
  const c = new THREE.CatmullRomCurve3(points.map(p => p.clone()), false, 'catmullrom', 0.4), out = [];
  for (let i = 0; i < n; i++) out.push(c.getPoint(i / (n - 1))); return out;
}
// خيوط نحاسية متشعّثة عند طرف سلك مقطوع
export function frayed(pos, dir) {
  const g = new THREE.Group(), m = toon(0xffa24a, { emissive: 0x552200, ei: 0.5 });
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 5), m);
    const d = dir.clone().add(new THREE.Vector3((i - 2) * 0.28, (i % 2 ? 0.35 : -0.1), (i % 3 - 1) * 0.3)).normalize();
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); s.position.copy(d).multiplyScalar(0.03); g.add(s);
  }
  g.position.copy(pos); return g;
}

// ---------- جسيمات (شرر، تيار) ----------
export function makePool(n, size, scene) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const P = []; for (let i = 0; i < n; i++) { P.push({ life: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, c: new THREE.Color(), g: -3 }); pos[i * 3 + 1] = -99; }
  let k = 0;
  return {
    pts,
    emit(p, v, c, life, gr) { const q = P[k]; k = (k + 1) % n; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v.x; q.vy = v.y; q.vz = v.z; q.c.set(c); q.life = q.max = life; q.g = gr == null ? -3 : gr; },
    burst(p, c, cnt, spd, life, gr) { for (let i = 0; i < cnt; i++) { const a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), s = spd * (0.4 + Math.random() * 0.6); this.emit(p, { x: Math.sin(b) * Math.cos(a) * s, y: Math.abs(Math.cos(b)) * s * 0.9 + spd * 0.2, z: Math.sin(b) * Math.sin(a) * s }, Array.isArray(c) ? c[i % c.length] : c, life * (0.6 + Math.random() * 0.6), gr); } },
    update(dt) {
      for (let i = 0; i < n; i++) {
        const q = P[i];
        if (q.life <= 0) { pos[i * 3 + 1] = -99; continue; }
        q.life -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= 0.985; q.vz *= 0.985;
        const f = Math.max(0, q.life / q.max);
        pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; col[i * 3] = q.c.r * f; col[i * 3 + 1] = q.c.g * f; col[i * 3 + 2] = q.c.b * f;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    }
  };
}

// ---------- البرق (شريط متعرّج مواجه للكاميرا) ----------
export function makeBolt(scene, color, width) {
  const N = 14, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mk = (c, o) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const core = mk(0xffffff, 1), outer = mk(color, 0.75); outer.scale.set(1, 1, 1);
  const grp = new THREE.Group(); grp.add(outer); grp.add(core); grp.visible = false; scene.add(grp);
  const geo2 = geo.clone(); outer.geometry = geo2;
  const pts = []; for (let i = 0; i < N; i++) pts.push(new THREE.Vector3());
  const tmp = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3();
  function fill(g, w, cam) {
    const p = g.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)]; dir.subVectors(b, a).normalize();
      tmp.subVectors(cam.position, pts[i]).normalize(); side.crossVectors(dir, tmp).normalize().multiplyScalar(w * (1 - Math.abs(i / (N - 1) - 0.5) * 0.8));
      p[i * 6] = pts[i].x + side.x; p[i * 6 + 1] = pts[i].y + side.y; p[i * 6 + 2] = pts[i].z + side.z;
      p[i * 6 + 3] = pts[i].x - side.x; p[i * 6 + 4] = pts[i].y - side.y; p[i * 6 + 5] = pts[i].z - side.z;
    }
    g.attributes.position.needsUpdate = true; g.computeBoundingSphere();
  }
  return {
    grp,
    set(a, b, cam, jit, w) {
      jit = jit == null ? 0.12 : jit; w = w || width || 0.03; const L = a.distanceTo(b);
      for (let i = 0; i < N; i++) { const t = i / (N - 1); pts[i].lerpVectors(a, b, t); if (i > 0 && i < N - 1) pts[i].add(tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(jit * L * Math.sin(t * Math.PI))); }
      fill(geo, w * 0.35, cam); fill(geo2, w, cam); grp.visible = true; outer.material.color.set(color);
    },
    hide() { grp.visible = false; },
    setColor(c) { color = c; }
  };
}

// ---------- تيار يجري على مسار ----------
export function makeFlow(scene, n, color, size, yOff) {
  yOff = yOff || 0;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: size || 0.09, map: glowTex(), color: color || 0xffe14d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
  let path = null, off = 0, lim = 1;
  return {
    pts,
    setPath(p) { path = p; },
    setLimit(l) { lim = l; },
    show(v) { pts.visible = v; },
    update(dt, speed) {
      if (!path || !pts.visible) return; off = (off + dt * (speed || 0.12)) % 1;
      for (let i = 0; i < n; i++) {
        let u = (off + i / n) % 1; if (u > lim) { pos[i * 3 + 1] = -99; continue; }
        const v = path.getPointAt(u); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y + yOff; pos[i * 3 + 2] = v.z;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}
