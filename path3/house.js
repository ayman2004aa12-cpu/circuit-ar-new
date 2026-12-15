// «المهندس الصغير» — the cut-away dollhouse, its garden, the wiring X-ray, the mascot «ومضة» and the finale props.
import {THREE, M, Mu, mesh, box, cyl, sph, rbox, tube, wirePath, glow, blobShadow, canvasTexture} from './world.js';
import {tween, ease, wait} from './tween.js';

export const H = 3, D = 5, UP = 3.25;
export const ROOMS = {
  workshop: {x0: 2.6, x1: 7.8, y0: 0, wall: 0x7d9a9a, wall2: 0x6e8b8c, ceil: 0xc8d2d2, floor: 'concrete'},
  living: {x0: -2.6, x1: 2.6, y0: 0, wall: 0xe7c9a0, wall2: 0xdcb98c, ceil: 0xf3e6d2, floor: 'wood'},
  bedroom: {x0: 0, x1: 7.8, y0: UP, wall: 0xb9a6dc, wall2: 0xa894d0, ceil: 0xece6f7, floor: 'woodLight'},
  playroom: {x0: -7.8, x1: 0, y0: UP, wall: 0x9fdcc6, wall2: 0x8fcfb8, ceil: 0xeefaf4, floor: 'foam'},
  kitchen: {x0: -7.8, x1: -2.6, y0: 0, wall: 0xf3dc8f, wall2: 0xeacd78, ceil: 0xfbf3dc, floor: 'tiles'},
};
export const ORDER = ['workshop', 'living', 'bedroom', 'playroom', 'kitchen'];
export const center = id => { const r = ROOMS[id]; return new THREE.Vector3((r.x0 + r.x1) / 2, r.y0, -D / 2); };

// ------------------------------------------------------------------ floor textures
function floorTexture(kind) {
  return canvasTexture(512, 512, (g, w, h) => {
    if (kind === 'wood' || kind === 'woodLight') {
      const base = kind === 'wood' ? [150, 98, 58] : [196, 150, 104];
      for (let i = 0; i < 8; i++) {
        const v = (Math.random() - 0.5) * 26;
        g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`;
        g.fillRect(0, i * 64, w, 64);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, i * 64, w, 2);
        const off = Math.random() * w;
        g.fillRect(off, i * 64, 2, 64);
        for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(60,30,10,${0.05 + Math.random() * 0.07})`; g.beginPath(); const y = i * 64 + 6 + Math.random() * 52; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 4, w, y + 2); g.stroke(); }
      }
    } else if (kind === 'concrete') {
      g.fillStyle = '#7c8586'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const c = 100 + Math.random() * 60; g.fillStyle = `rgba(${c},${c + 5},${c + 6},.18)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 3; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2);
    } else if (kind === 'tiles') {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#e9eef2' : '#5c7a99'; g.fillRect(x * 64, y * 64, 64, 64); }
      g.strokeStyle = 'rgba(0,0,0,.15)'; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    } else if (kind === 'foam') {
      const cols = ['#ff8fa3', '#ffd166', '#7bdff2', '#b8f2a6', '#c3a6ff', '#ffb38a'];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cols[(x * 3 + y * 2) % cols.length]; g.fillRect(x * 128, y * 128, 128, 128); }
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
    }
  });
}

function nightWindowTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#071331'); grd.addColorStop(1, '#1b3a6a');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; const s = Math.random() < 0.15 ? 2 : 1; g.fillRect(Math.random() * w, Math.random() * h * 0.8, s, s); }
    g.fillStyle = '#0c1f3c'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.3, h * 0.72, w * 0.6, h * 0.86); g.quadraticCurveTo(w * 0.8, h * 0.78, w, h * 0.84); g.lineTo(w, h); g.fill();
  });
}

// ------------------------------------------------------------------ House
export class House {
  constructor(world) {
    this.world = world;
    this.scene = world.scene;
    this.root = new THREE.Group(); this.root.name = 'house';
    this.scene.add(this.root);
    this.groups = {};
    this.lamps = {};
    this.windows = {};
    this.wires = {};
    this.nightTex = nightWindowTexture();
    this.buildShell();
    this.buildGarden();
    this.buildPanel();
    this.buildFairyLights();
    this.mascot = new Mascot(world);
    this.fireworks = new Fireworks(world);
    world.onFrame((dt, t) => this.frame(dt, t));
  }

  group(id) { return this.groups[id]; }

  buildShell() {
    const root = this.root;
    const trim = M(0xf6efe2, {rough: 0.6});
    const siding = M(0xd9c7a6, {rough: 0.9});
    const sidingDark = M(0xbfa985, {rough: 0.9});
    for (const [id, r] of Object.entries(ROOMS)) {
      const g = new THREE.Group(); g.name = id; root.add(g); this.groups[id] = g;
      const w = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2, y0 = r.y0;
      const ft = floorTexture(r.floor); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(w / 3.2, D / 3.2);
      box(g, w - 0.02, 0.14, D, Mu(0xffffff, {map: ft, rough: r.floor === 'tiles' ? 0.45 : 0.75}), cx, y0 - 0.055, -D / 2).name = 'floor';
      const wallM = M(r.wall, {rough: 0.92});
      box(g, w, H, 0.2, wallM, cx, y0 + H / 2, -D - 0.1).name = 'backWall';
      box(g, 0.1, H, D, M(r.wall2, {rough: 0.92}), r.x0 + 0.05, y0 + H / 2, -D / 2);
      box(g, 0.1, H, D, M(r.wall2, {rough: 0.92}), r.x1 - 0.05, y0 + H / 2, -D / 2);
      box(g, w, 0.06, D, M(r.ceil, {rough: 0.95}), cx, y0 + H - 0.03, -D / 2).name = 'ceiling';
      // skirting
      box(g, w - 0.2, 0.12, 0.04, M(0xf8f2e8), cx, y0 + 0.06, -D + 0.02);
      // back-wall window with night view
      if (id !== 'workshop') {
        const wx = id === 'living' ? cx - 1.1 : id === 'kitchen' ? cx + 0.9 : id === 'bedroom' ? cx + 1.8 : cx - 2.2;
        this.backWindow(g, wx, y0 + 1.75, -D + 0.01, id === 'kitchen' ? 1.3 : 1.5, 1.2, id);
      }
    }
    // slabs + front trims (the cut-away edges of the dollhouse)
    box(root, 16, 0.25, D + 0.2, M(0xe9dfcf), 0, H + 0.125, -D / 2 - 0.1);
    box(root, 16.2, 0.32, 0.14, trim, 0, H + 0.12, 0.07);
    box(root, 16.4, 0.3, 0.18, trim, 0, -0.1, 0.05);
    box(root, 16, 0.2, D + 0.2, M(0xe9dfcf), 0, UP + H + 0.1, -D / 2 - 0.1);
    box(root, 16.2, 0.28, 0.14, trim, 0, UP + H + 0.1, 0.07);
    // dividing-wall front edges
    [[2.6, 0], [-2.6, 0], [0, UP]].forEach(([x, y]) => box(root, 0.24, H, 0.1, trim, x, y + H / 2, 0.03));
    // outer walls with siding outside
    for (const sx of [-1, 1]) {
      box(root, 0.22, UP + H + 0.2, D + 0.2, siding, sx * 7.91, (UP + H) / 2, -D / 2 - 0.1);
      for (let i = 0; i < 18; i++) box(root, 0.03, 0.05, D + 0.2, sidingDark, sx * 8.03, 0.2 + i * 0.36, -D / 2 - 0.1);
      box(root, 0.3, UP + H + 0.4, 0.16, trim, sx * 7.92, (UP + H) / 2, 0.06);
    }
    // foundation
    box(root, 16.6, 0.35, D + 0.6, M(0x6d6a72, {rough: 1}), 0, -0.2, -D / 2 - 0.1);
    // side windows (glow when the room is lit)
    this.sideWindow('kitchen', -8.04, 1.7, -2.4, -1);
    this.sideWindow('workshop', 8.04, 1.7, -2.6, 1);
    this.sideWindow('playroom', -8.04, UP + 1.7, -2.4, -1);
    this.sideWindow('bedroom', 8.04, UP + 1.7, -2.6, 1);
    // roof (gable, ridge along x)
    const roofY = UP + H + 0.2, ridgeY = roofY + 2.6, zf = 0.7, zb = -D - 0.7, zr = -D / 2;
    const roofMat = Mu(0xa34b3c, {rough: 0.8, side: THREE.DoubleSide});
    const shingle = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#9a4536'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) {
        const off = (y % 2) * 16; g.fillStyle = `rgb(${140 + Math.random() * 30},${60 + Math.random() * 15},${48 + Math.random() * 10})`;
        g.beginPath(); g.roundRect?.(x * 32 - off + 1, y * 32 + 1, 30, 30, [0, 0, 12, 12]); g.fill();
      }
    });
    shingle.wrapS = shingle.wrapT = THREE.RepeatWrapping; shingle.repeat.set(6, 1.4);
    roofMat.map = shingle;
    const slopeF = Math.hypot(zf - zr, ridgeY - roofY);
    const front = mesh(new THREE.PlaneGeometry(17.2, slopeF + 0.2), roofMat, root, 0, (roofY + ridgeY) / 2, (zf + zr) / 2);
    front.lookAt(0, (roofY + ridgeY) / 2 + (zf - zr), (zf + zr) / 2 + (ridgeY - roofY));
    const back = mesh(new THREE.PlaneGeometry(17.2, slopeF + 0.2), roofMat, root, 0, (roofY + ridgeY) / 2, (zb + zr) / 2);
    back.lookAt(0, (roofY + ridgeY) / 2 + (zr - zb), (zb + zr) / 2 - (ridgeY - roofY));
    // gable ends
    const gShape = new THREE.Shape(); gShape.moveTo(zb + 0.6, 0); gShape.lineTo(zf - 0.6, 0); gShape.lineTo(zr, ridgeY - roofY - 0.15); gShape.closePath();
    for (const sx of [-1, 1]) {
      const gm = mesh(new THREE.ShapeGeometry(gShape), Mu(0xe2d3b6, {side: THREE.DoubleSide}), root, sx * 7.98, roofY, 0);
      gm.rotation.y = -Math.PI / 2;
      // round attic window
      const aw = cyl(root, 0.42, 0.42, 0.1, M(0xf6efe2), sx * 8.02, roofY + 0.95, zr, {rz: Math.PI / 2});
      const glass = cyl(root, 0.32, 0.32, 0.12, Mu(0x1a2c55, {emissive: 0x000000, rough: 0.3}), sx * 8.03, roofY + 0.95, zr, {rz: Math.PI / 2});
      (this.windows.attic ||= []).push(glass.material);
    }
    // chimney
    box(root, 0.9, 2.2, 0.9, M(0x8c4a3a), -5, ridgeY - 0.2, -1.4);
    box(root, 1.05, 0.2, 1.05, M(0x6b3a2f), -5, ridgeY + 0.9, -1.4);
    // eave trim
    const eave = box(root, 17.4, 0.12, 0.18, trim, 0, roofY - 0.02, zf);
    this.roofLine = {y: roofY, ridgeY, zf, zr};
  }

  backWindow(g, x, y, z, w, h, id) {
    const frame = M(0xf8f4ec, {rough: 0.5});
    box(g, w + 0.16, 0.1, 0.08, frame, x, y + h / 2, z + 0.03);
    box(g, w + 0.16, 0.12, 0.14, frame, x, y - h / 2, z + 0.06);
    box(g, 0.08, h, 0.08, frame, x - w / 2, y, z + 0.03);
    box(g, 0.08, h, 0.08, frame, x + w / 2, y, z + 0.03);
    box(g, 0.05, h, 0.06, frame, x, y, z + 0.03);
    box(g, w, 0.05, 0.06, frame, x, y + 0.1, z + 0.03);
    mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: this.nightTex}), g, x, y, z + 0.005);
    // curtains
    const cur = {living: 0xb8574a, bedroom: 0x6b5aa8, playroom: 0xf28c38, kitchen: 0x5aa1c9}[id] || 0x999999;
    const cm = M(cur, {rough: 1});
    for (const s of [-1, 1]) {
      const c = mesh(new THREE.CylinderGeometry(0.16, 0.24, h + 0.35, 10, 1, false, 0, Math.PI), cm, g, x + s * (w / 2 + 0.12), y - 0.1, z + 0.12);
      c.scale.z = 0.4;
    }
    box(g, w + 0.8, 0.04, 0.04, M(0x8a6a4a), x, y + h / 2 + 0.12, z + 0.14);
  }

  sideWindow(id, x, y, z, s) {
    const frame = M(0xf6efe2);
    box(this.root, 0.08, 1.2, 1.5, frame, x, y, z);
    const glass = box(this.root, 0.1, 1.0, 1.3, Mu(0x14254a, {emissive: 0x000000, rough: 0.25}), x + s * 0.01, y, z);
    box(this.root, 0.12, 0.05, 1.3, frame, x + s * 0.02, y, z);
    box(this.root, 0.12, 1.0, 0.05, frame, x + s * 0.02, y, z);
    box(this.root, 0.2, 0.08, 1.7, frame, x + s * 0.04, y - 0.62, z);
    (this.windows[id] ||= []).push(glass.material);
  }

  buildGarden() {
    const s = this.scene;
    // path stones
    const stone = M(0x8d8f99, {rough: 1});
    for (let i = 0; i < 9; i++) { const m = cyl(s, 0.5, 0.55, 0.08, stone, (i % 2 ? 0.25 : -0.25), 0.01, 1.4 + i * 1.1, {seg: 9}); m.scale.z = 0.7; }
    // porch light posts / garden lanterns
    this.lanterns = [];
    for (const x of [-3.2, 3.2]) {
      cyl(s, 0.05, 0.06, 0.9, M(0x2c3442, {metal: 0.5, rough: 0.5}), x, 0.45, 2.1);
      const head = sph(s, 0.14, Mu(0x3a3a3a, {emissive: 0xffc46b, ei: 0}), x, 0.98, 2.1);
      const gl = glow(s, 0xffc46b, 1.3, x, 0.98, 2.1, 0);
      this.lanterns.push({head, gl});
    }
    // bushes
    const bush = [M(0x2d6b45, {rough: 1, flat: true}), M(0x3a7d50, {rough: 1, flat: true})];
    [[-6.5, 0.9], [-4.8, 1.1], [4.9, 1.0], [6.6, 0.9], [-9.4, -1], [9.5, -1.6], [-10.2, -4.5]].forEach(([x, z], i) => {
      sph(s, 0.55 + (i % 3) * 0.12, bush[i % 2], x, 0.35, z, {seg: 7, seg2: 5});
      sph(s, 0.4, bush[(i + 1) % 2], x + 0.45, 0.28, z + 0.15, {seg: 7, seg2: 5});
    });
    // trees
    const trunk = M(0x5b3d2a, {rough: 1});
    const leaves = [M(0x1f5a3a, {rough: 1, flat: true}), M(0x2a6e47, {rough: 1, flat: true}), M(0x184a31, {rough: 1, flat: true})];
    const pine = (x, z, k = 1) => {
      cyl(s, 0.18 * k, 0.24 * k, 1.4 * k, trunk, x, 0.7 * k, z, {seg: 8});
      for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry((1.6 - i * 0.35) * k, 1.9 * k, 8), leaves[i], s, x, (1.7 + i * 1.05) * k, z);
    };
    const round = (x, z, k = 1) => {
      cyl(s, 0.2 * k, 0.28 * k, 2.2 * k, trunk, x, 1.1 * k, z, {seg: 8});
      sph(s, 1.5 * k, leaves[1], x, 3.0 * k, z, {seg: 9, seg2: 7});
      sph(s, 1.1 * k, leaves[0], x + 0.9 * k, 2.6 * k, z + 0.3, {seg: 8, seg2: 6});
      sph(s, 1.0 * k, leaves[2], x - 0.8 * k, 2.7 * k, z - 0.2, {seg: 8, seg2: 6});
    };
    pine(-12, -3, 1.2); pine(-15, -9, 1.4); round(-11.5, 3, 0.95); pine(14.5, -8, 1.3); round(16, 1, 1.05); pine(-19, 0, 1.1); round(-17, -14, 1.2); pine(20, -4, 1.2);
    // fence
    const wood = M(0xd8cbb0, {rough: 0.9});
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 9; i++) box(s, 0.12, 0.8 + (i % 2) * 0.1, 0.06, wood, sx * (9.2 + i * 0.6), 0.42, 3.6);
      box(s, 5.6, 0.08, 0.05, wood, sx * 11.6, 0.55, 3.58); box(s, 5.6, 0.08, 0.05, wood, sx * 11.6, 0.25, 3.58);
    }
    // street lamp (unlit until the finale)
    const sl = new THREE.Group(); sl.position.set(-10.5, 0, 5.2); s.add(sl);
    cyl(sl, 0.08, 0.12, 4.2, M(0x2b3340, {metal: 0.6, rough: 0.4}), 0, 2.1, 0);
    box(sl, 0.9, 0.08, 0.08, M(0x2b3340, {metal: 0.6, rough: 0.4}), 0.4, 4.15, 0);
    this.streetBulb = sph(sl, 0.2, Mu(0x444444, {emissive: 0xfff0c0, ei: 0}), 0.8, 3.95, 0);
    this.streetGlow = glow(sl, 0xfff0c0, 3.2, 0.8, 3.95, 0, 0);
    // power pole on the right with cables to the house
    const pole = new THREE.Group(); pole.position.set(12.5, 0, -3.5); s.add(pole);
    cyl(pole, 0.14, 0.2, 8, M(0x6b4a33, {rough: 1}), 0, 4, 0, {seg: 10});
    box(pole, 0.14, 0.14, 2.2, M(0x6b4a33), 0, 7.4, 0);
    for (const z of [-0.9, 0, 0.9]) cyl(pole, 0.07, 0.09, 0.28, M(0x7fb6c9, {rough: 0.3}), 0, 7.62, z, {seg: 8});
    const cable = M(0x1a1d24, {rough: 0.6});
    for (const z of [-0.9, 0.9]) {
      const a = new THREE.Vector3(12.5, 7.7, -3.5 + z), b = new THREE.Vector3(8.15, 5.4, -2 + z * 0.3);
      const mid = a.clone().lerp(b, 0.5); mid.y -= 0.8;
      tube([a, mid, b], 0.025, cable, s, {tension: 0.5});
    }
    // conduit down the right wall to the panel
    tube([[8.15, 5.4, -2], [8.15, 2.1, -2]], 0.05, M(0x9aa3ad, {metal: 0.3, rough: 0.5}), s);
    // fireflies
    const n = 40; const pos = new Float32Array(n * 3);
    this.flies = Array.from({length: n}, () => ({x: (Math.random() - 0.5) * 34, y: 0.4 + Math.random() * 2.4, z: 1 + Math.random() * 10 - (Math.random() < 0.4 ? 14 : 0), p: Math.random() * 10, s: 0.3 + Math.random() * 0.5}));
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.flyPoints = new THREE.Points(fg, new THREE.PointsMaterial({size: 0.22, color: 0xd9ff8a, map: (glow(null, 0xffffff, 1)).material.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    s.add(this.flyPoints);
  }

  buildPanel() {
    const p = new THREE.Group(); p.position.set(8.06, 1.35, -2); p.rotation.y = Math.PI / 2; this.scene.add(p);
    this.panel = p;
    rbox(p, 1.1, 1.4, 0.22, 0.05, M(0x8c99a6, {metal: 0.5, rough: 0.45}), 0, 0, 0.11);
    rbox(p, 0.95, 1.25, 0.06, 0.03, M(0xa9b6c2, {metal: 0.4, rough: 0.4}), 0, 0, 0.24);
    // warning sign
    const sign = canvasTexture(128, 128, (g) => {
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(64, 10); g.lineTo(120, 112); g.lineTo(8, 112); g.closePath(); g.fill();
      g.lineWidth = 8; g.strokeStyle = '#1a1a1a'; g.stroke();
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(70, 36); g.lineTo(48, 74); g.lineTo(64, 74); g.lineTo(56, 100); g.lineTo(82, 62); g.lineTo(66, 62); g.lineTo(74, 36); g.closePath(); g.fill();
    });
    mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({map: sign, transparent: true}), p, 0, 0.42, 0.28);
    // meter dial
    cyl(p, 0.17, 0.17, 0.05, M(0xeeeeee, {rough: 0.3}), 0, 0.05, 0.28, {rx: Math.PI / 2});
    this.meterNeedle = box(p, 0.02, 0.13, 0.01, M(0xd83a2e), 0, 0.1, 0.31);
    this.meterNeedle.geometry.translate(0, 0.06, 0); this.meterNeedle.position.y = 0.05; this.meterNeedle.rotation.z = 1.1;
    // big lever
    const lever = new THREE.Group(); lever.position.set(0, -0.35, 0.3); p.add(lever);
    box(lever, 0.5, 0.18, 0.06, M(0x2c3440, {metal: 0.5}), 0, 0, 0);
    const arm = new THREE.Group(); lever.add(arm);
    box(arm, 0.06, 0.34, 0.06, M(0xc8ccd2, {metal: 0.8, rough: 0.25}), 0, 0.17, 0.04);
    rbox(arm, 0.22, 0.12, 0.12, 0.05, M(0xe63946, {rough: 0.4}), 0, 0.36, 0.06);
    arm.rotation.x = 0.0; arm.rotation.z = Math.PI * 0.75;
    this.leverArm = arm;
    this.panelLed = sph(p, 0.05, Mu(0x330000, {emissive: 0xff3b30, ei: 1}), 0.36, 0.5, 0.29);
    this.panelGlow = glow(p, 0xffd166, 2.6, 0, 0, 0.5, 0);
    this.world.addPickable(p, 'mainPanel');
  }

  buildFairyLights() {
    const cols = [0xff5d6c, 0xffd166, 0x4ff0ff, 0x7cff8a, 0xc38bff, 0xff9f1c];
    const {y, ridgeY, zf, zr} = this.roofLine;
    this.fairy = [];
    const pts = [];
    for (let i = 0; i <= 30; i++) pts.push(new THREE.Vector3(-8.6 + i * 17.2 / 30, y - 0.12 - Math.sin((i % 6) / 6 * Math.PI) * 0.12, zf + 0.02));
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(8.1, y + (ridgeY - y) * i / 8, zf - (zf - zr) * i / 8));
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(-8.1, y + (ridgeY - y) * i / 8, zf - (zf - zr) * i / 8));
    pts.forEach((p, i) => {
      const c = cols[i % cols.length];
      const b = sph(this.scene, 0.07, Mu(0x333333, {emissive: c, ei: 0}), p.x, p.y, p.z, {seg: 8, seg2: 6});
      const g = glow(this.scene, c, 0.7, p.x, p.y, p.z + 0.05, 0);
      b.visible = false;
      this.fairy.push({b, g, phase: i * 0.4});
    });
    this.fairyOn = 0;
  }

  // ---------------- lamps registered by rooms
  registerLamp(id, {pos, lightPos = null, color = 0xffd9a0, intensity = 22, distance = 5.4, bulb, glowSize = 1.6, extraGlow = []}) {
    const parent = this.groups[id];
    const light = new THREE.PointLight(color, 0, distance, 1.25);
    light.position.copy(lightPos || pos); parent.add(light);
    const g = glow(parent, color, glowSize, pos.x, pos.y, pos.z, 0);
    const lamp = {id, light, glow: g, bulb, intensity, on: false, level: 0, extraGlow,
      set: (v, {flicker = true} = {}) => this.setLamp(lamp, v, flicker)};
    this.lamps[id] = lamp;
    return lamp;
  }
  async setLamp(lamp, on, flicker) {
    lamp.on = on;
    const apply = k => {
      lamp.level = k;
      lamp.light.intensity = lamp.intensity * k;
      lamp.glow.material.opacity = k * 0.95;
      if (lamp.bulb) { lamp.bulb.material.emissiveIntensity = 0.05 + k * 2.2; }
      lamp.extraGlow.forEach(g => { g.material.opacity = k * (g.userData.maxOpacity ?? 0.8); });
      (this.windows[lamp.id] || []).forEach(m => { m.emissive.setHex(0xffc870); m.emissiveIntensity = k * 1.4; });
    };
    if (!on) { apply(0); return; }
    if (flicker) {
      for (const v of [0.6, 0.05, 0.9, 0.2, 1]) { apply(v); await wait(70 + Math.random() * 60); }
    }
    await tween(500, k => apply(0.5 + 0.5 * k));
  }

  focusRoom(id) {
    for (const l of Object.values(this.lamps)) {
      const target = !l.on ? 0 : (!id || l.id === id) ? l.intensity : 0;
      const from = l.light.intensity;
      if (Math.abs(from - target) > 0.01) tween(700, k => { l.light.intensity = from + (target - from) * k; });
    }
    const hemi = id === 'kitchen' ? 0.16 : 0.34, f = this.world.hemi.intensity;
    tween(800, k => { this.world.hemi.intensity = f + (hemi - f) * k; });
  }

  // ---------------- wiring X-ray: from the main panel to each room's lamp
  buildWire(id, lampPos) {
    const r = ROOMS[id];
    const idx = ORDER.indexOf(id);
    const zBack = -D + 0.06 + idx * 0.012;
    const yRun = r.y0 + H - 0.18 - idx * 0.06 * (r.y0 ? 1 : 1);
    const trunkX = 7.62 - idx * 0.07;
    const lampWorld = lampPos.clone();
    const pts = [
      [8.06, 1.35, -2], [7.9, 1.35, -2], [7.9, 1.35, zBack], [trunkX, 1.35, zBack],
      [trunkX, yRun, zBack], [lampWorld.x, yRun, zBack], [lampWorld.x, r.y0 + H - 0.08, zBack + 0.01],
      [lampWorld.x, r.y0 + H - 0.08, lampWorld.z], [lampWorld.x, lampWorld.y + 0.15, lampWorld.z],
    ];
    const path = wirePath(pts, 0.1);
    const g = new THREE.TubeGeometry(path, 220, 0.028, 6, false);
    const mat = new THREE.MeshBasicMaterial({color: 0x4ff0ff, transparent: true, opacity: 0.0, depthWrite: false});
    const m = new THREE.Mesh(g, mat); m.renderOrder = 4;
    this.scene.add(m);
    const spark = glow(this.scene, 0x9ffcff, 0.9, 0, -50, 0, 0);
    this.wires[id] = {mesh: m, path, spark, powered: false};
  }
  showPlannedWires(v) {
    for (const w of Object.values(this.wires)) if (!w.powered) tween(600, k => { w.mesh.material.opacity = (v ? k : 1 - k) * 0.38; });
  }
  async powerWire(id, ms = 1600) {
    const w = this.wires[id]; if (!w) return;
    w.mesh.material.opacity = 0.5;
    w.spark.material.opacity = 1;
    await tween(ms, k => {
      const p = w.path.getPointAt(Math.min(1, k));
      w.spark.position.copy(p);
      w.spark.scale.setScalar(0.7 + Math.sin(k * 40) * 0.15);
    }, ease.inOutCubic);
    w.spark.material.opacity = 0;
    w.powered = true;
    w.mesh.material.color.setHex(0xffc94d);
    tween(500, k => { w.mesh.material.opacity = 0.5 + k * 0.35; });
  }

  // ---------------- finale
  async finale(onStep) {
    const lev = this.leverArm;
    await tween(500, k => { lev.rotation.z = Math.PI * 0.75 - k * Math.PI * 0.5; }, ease.outBack);
    this.panelLed.material.emissive.setHex(0x3dff7a);
    tween(1200, k => { this.meterNeedle.rotation.z = 1.1 - k * 2.2; }, ease.outElastic);
    onStep?.('lever');
    await wait(300);
    tween(800, k => { this.panelGlow.material.opacity = Math.sin(k * Math.PI) * 0.9; });
    for (const id of ORDER) {
      onStep?.('room', id);
      this.powerWire(id, 900);
      await wait(380);
    }
    await wait(700);
    for (const id of ORDER) if (!this.lamps[id].on) this.lamps[id].set(true, {flicker: false});
    for (const id of ORDER) { const l = this.lamps[id]; tween(800, k => { l.light.intensity = l.intensity * (1 + 0.25 * k); }); }
    (this.windows.attic || []).forEach(m => { m.emissive.setHex(0xffc870); tween(800, k => { m.emissiveIntensity = k * 1.2; }); });
    onStep?.('outside');
    this.lanterns.forEach(l => tween(700, k => { l.head.material.emissiveIntensity = k * 2; l.gl.material.opacity = k * 0.9; }));
    tween(900, k => { this.streetBulb.material.emissiveIntensity = k * 2.4; this.streetGlow.material.opacity = k; });
    this.fairy.forEach(f => { f.b.visible = true; });
    await tween(1600, k => { this.fairyOn = k; });
    this.world.setNight(1);
    this.fireworks.show(14);
    onStep?.('fireworks');
  }

  frame(dt, t) {
    // fireflies
    const arr = this.flyPoints.geometry.attributes.position.array;
    this.flies.forEach((f, i) => {
      arr[i * 3] = f.x + Math.sin(t * f.s + f.p) * 1.2;
      arr[i * 3 + 1] = f.y + Math.sin(t * f.s * 1.7 + f.p * 2) * 0.4;
      arr[i * 3 + 2] = f.z + Math.cos(t * f.s * 0.8 + f.p) * 1.2;
    });
    this.flyPoints.geometry.attributes.position.needsUpdate = true;
    this.flyPoints.material.opacity = 0.55 + Math.sin(t * 2.3) * 0.3;
    // fairy lights twinkle
    if (this.fairyOn > 0) for (const f of this.fairy) {
      const v = this.fairyOn * (0.65 + 0.35 * Math.sin(t * 3 + f.phase));
      f.b.material.emissiveIntensity = v * 2.2; f.g.material.opacity = v * 0.8;
    }
    if (this.panelLed) this.panelLed.material.emissiveIntensity = 0.6 + Math.sin(t * 5) * 0.4;
  }
}

// ------------------------------------------------------------------ «ومضة» the spark mascot
export class Mascot {
  constructor(world) {
    this.world = world;
    const g = new THREE.Group(); g.name = 'mascot';
    this.group = g;
    this.body = new THREE.Group(); g.add(this.body);
    const core = sph(this.body, 0.22, Mu(0xffe27a, {emissive: 0xffc23d, ei: 1.1, rough: 0.35}), 0, 0, 0, {seg: 28, seg2: 20});
    this.core = core;
    // eyes
    const eyeM = M(0x1b1430, {rough: 0.3}), hiM = new THREE.MeshBasicMaterial({color: 0xffffff});
    this.eyes = [];
    for (const s of [-1, 1]) {
      const e = sph(this.body, 0.045, eyeM, s * 0.075, 0.03, 0.19, {seg: 12, seg2: 10});
      e.scale.set(0.85, 1.15, 0.6);
      sph(e, 0.016, hiM, 0.012, 0.018, 0.03, {seg: 8, seg2: 6});
      this.eyes.push(e);
    }
    // cheeks + smile
    for (const s of [-1, 1]) { const c = sph(this.body, 0.03, new THREE.MeshBasicMaterial({color: 0xff8f6b, transparent: true, opacity: 0.7}), s * 0.13, -0.035, 0.165, {seg: 8, seg2: 6}); c.scale.z = 0.3; }
    const smile = mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 16, Math.PI), eyeM, this.body, 0, -0.045, 0.2);
    smile.rotation.z = Math.PI;
    this.smile = smile;
    // lightning antenna
    const bolt = new THREE.Shape();
    bolt.moveTo(0.02, 0.16); bolt.lineTo(-0.05, 0.03); bolt.lineTo(0.0, 0.03); bolt.lineTo(-0.03, -0.08); bolt.lineTo(0.06, 0.07); bolt.lineTo(0.01, 0.07); bolt.lineTo(0.05, 0.16); bolt.closePath();
    const bm = mesh(new THREE.ExtrudeGeometry(bolt, {depth: 0.03, bevelEnabled: false}), Mu(0xfff3b0, {emissive: 0xffd23f, ei: 1.4}), this.body, -0.01, 0.27, -0.015);
    bm.rotation.z = -0.25;
    // little orbiting sparks
    this.sparks = [0, 1, 2].map(i => glow(g, i === 1 ? 0x9ffcff : 0xfff0a0, 0.16, 0, 0, 0, 0.95));
    this.halo = glow(g, 0xffd66b, 1.5, 0, 0, 0, 0.75);
    this.light = new THREE.PointLight(0xffd9a0, 4, 5.5, 1.3);
    g.add(this.light);
    world.scene.add(g);
    this.base = new THREE.Vector3(0, 8, 2);
    g.position.copy(this.base);
    this.lightLevel = 5; this.spin = 0; this.blinkT = 2;
    world.onFrame((dt, t) => this.frame(dt, t));
  }
  async moveTo(p, ms = 1500) {
    const from = this.base.clone(), to = p.clone ? p.clone() : new THREE.Vector3(...p);
    const lift = Math.min(2.5, from.distanceTo(to) * 0.3);
    await tween(ms, k => {
      this.base.lerpVectors(from, to, k);
      this.base.y += Math.sin(k * Math.PI) * lift;
    }, ease.inOutCubic);
  }
  setLight(v, ms = 500) { const from = this.light.intensity; return tween(ms, k => { this.light.intensity = from + (v - from) * k; }); }
  happy() { this.spin = 1; this.jump = 1; }
  frame(dt, t) {
    const g = this.group;
    g.position.copy(this.base);
    g.position.y += Math.sin(t * 2.2) * 0.07;
    if (this.jump > 0) { this.jump = Math.max(0, this.jump - dt * 1.4); g.position.y += Math.sin((1 - this.jump) * Math.PI) * 0.45; }
    // face the camera
    const cam = this.world.camera.position;
    const yaw = Math.atan2(cam.x - g.position.x, cam.z - g.position.z);
    if (this.spin > 0) { this.spin = Math.max(0, this.spin - dt * 1.1); this.body.rotation.y = yaw + (1 - this.spin) * Math.PI * 4; }
    else this.body.rotation.y += (yaw - this.body.rotation.y) * 0.12;
    this.body.rotation.z = Math.sin(t * 1.3) * 0.08;
    // blink
    this.blinkT -= dt;
    const blink = this.blinkT < 0.12 && this.blinkT > 0 ? 0.15 : 1;
    if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3;
    this.eyes.forEach(e => { e.scale.y = 1.15 * blink; });
    this.sparks.forEach((s, i) => {
      const a = t * (2 + i * 0.6) + i * 2.1;
      s.position.set(Math.cos(a) * 0.34, Math.sin(a * 1.3) * 0.16, Math.sin(a) * 0.34);
    });
    this.halo.material.opacity = 0.6 + Math.sin(t * 3) * 0.12;
    this.core.material.emissiveIntensity = 1 + Math.sin(t * 3) * 0.15;
  }
}

// ------------------------------------------------------------------ fireworks
class Fireworks {
  constructor(world) {
    this.world = world;
    this.max = 1400;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.max * 3); this.col = new Float32Array(this.max * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({size: 0.35, vertexColors: true, map: (glow(null, 0xffffff, 1)).material.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    this.points.frustumCulled = false;
    world.scene.add(this.points);
    this.parts = [];
    for (let i = 0; i < this.max; i++) this.pos[i * 3 + 1] = -100;
    world.onFrame(dt => this.frame(dt));
    this.onBurst = null;
  }
  burst(x, y, z, color) {
    const c = new THREE.Color(color);
    const n = 90;
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 3.5 + Math.random() * 1.5;
      this.parts.push({x, y, z, vx: sp * Math.sin(ph) * Math.cos(th), vy: sp * Math.cos(ph), vz: sp * Math.sin(ph) * Math.sin(th) * 0.6, life: 1.6 + Math.random() * 0.6, max: 2.2, c});
    }
    if (this.parts.length > this.max) this.parts.splice(0, this.parts.length - this.max);
    this.onBurst?.();
  }
  async show(count) {
    const cols = [0xff5d6c, 0xffd166, 0x4ff0ff, 0x7cff8a, 0xc38bff, 0xff9f1c, 0xffffff];
    for (let i = 0; i < count; i++) {
      this.burst(-11 + Math.random() * 22, 9.5 + Math.random() * 3.5, -9 - Math.random() * 5, cols[i % cols.length]);
      await wait(380 + Math.random() * 420);
    }
  }
  frame(dt) {
    const P = this.pos, C = this.col;
    let i = 0;
    for (let k = this.parts.length - 1; k >= 0; k--) {
      const p = this.parts[k];
      p.life -= dt;
      if (p.life <= 0) { this.parts.splice(k, 1); continue; }
      p.vy -= 2.2 * dt; p.vx *= 0.985; p.vy *= 0.985; p.vz *= 0.985;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (const p of this.parts) {
      if (i >= this.max) break;
      const a = Math.min(1, p.life / 0.8);
      P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z;
      C[i * 3] = p.c.r * a; C[i * 3 + 1] = p.c.g * a; C[i * 3 + 2] = p.c.b * a;
      i++;
    }
    for (let j = i; j < (this.lastCount || 0); j++) P[j * 3 + 1] = -100;
    this.lastCount = i;
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
