// Procedural canvas textures: nothing is downloaded, everything is drawn here.
import * as THREE from '../vendor/three/three.module.js';

const HEAD_FONT = '"Baloo Bhaijaan 2", "Tajawal", system-ui, sans-serif';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function asTexture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
function noise(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

export function woodTexture() {
  const [c, g] = canvas(1024, 1024);
  const rnd = noise(42);
  const base = g.createLinearGradient(0, 0, 1024, 1024);
  base.addColorStop(0, '#e9c79a'); base.addColorStop(0.5, '#ddb382'); base.addColorStop(1, '#d5a874');
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  // Grain: long wavy strokes running along x.
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 1024, amp = 4 + rnd() * 14, freq = 0.004 + rnd() * 0.01, phase = rnd() * 6.28;
    g.strokeStyle = `rgba(${120 + rnd() * 40 | 0},${70 + rnd() * 30 | 0},${30 + rnd() * 20 | 0},${0.05 + rnd() * 0.12})`;
    g.lineWidth = 0.6 + rnd() * 2.2;
    g.beginPath();
    for (let x = -10; x <= 1034; x += 12) {
      const yy = y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3.1 + phase) * amp * 0.25;
      x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
    }
    g.stroke();
  }
  // Two soft knots.
  for (const [x, y] of [[250, 700], [800, 260]]) {
    for (let r = 46; r > 4; r -= 5) {
      g.strokeStyle = `rgba(110,62,25,${0.05 + (46 - r) / 600})`; g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(x, y, r * 2.2, r, 0, 0, Math.PI * 2); g.stroke();
    }
  }
  // Faint pencil grid like a lab board.
  g.strokeStyle = 'rgba(70,45,20,0.10)'; g.lineWidth = 1.2;
  for (let p = 64; p < 1024; p += 64) {
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(1024, p); g.stroke();
  }
  return asTexture(c);
}

export function tableTexture() {
  const [c, g] = canvas(1024, 1024);
  const rnd = noise(7);
  g.fillStyle = '#3b2617'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 340; i++) {
    const y = rnd() * 1024, amp = 3 + rnd() * 10, freq = 0.003 + rnd() * 0.008, phase = rnd() * 6.28;
    g.strokeStyle = `rgba(${90 + rnd() * 50 | 0},${55 + rnd() * 30 | 0},${28 + rnd() * 16 | 0},${0.12 + rnd() * 0.2})`;
    g.lineWidth = 0.8 + rnd() * 2.6;
    g.beginPath();
    for (let x = -10; x <= 1034; x += 14) {
      const yy = y + Math.sin(x * freq + phase) * amp;
      x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
    }
    g.stroke();
  }
  // Planks.
  g.strokeStyle = 'rgba(15,8,3,0.55)'; g.lineWidth = 3;
  for (let y = 0; y < 1024; y += 205) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  const t = asTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

export function radialAlphaTexture(inner = 0.35, outer = 0.5) {
  const [c, g] = canvas(256, 256);
  const gr = g.createRadialGradient(128, 128, 256 * inner * 0.6, 128, 128, 256 * outer);
  gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return asTexture(c, false);
}

export function glowTexture(stops = [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,236,170,0.85)'], [0.6, 'rgba(255,170,60,0.22)'], [1, 'rgba(255,140,30,0)']]) {
  const [c, g] = canvas(256, 256);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) gr.addColorStop(o, col);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return asTexture(c);
}

export function dotTexture() {
  return glowTexture([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.9)'], [0.55, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]);
}

export function blobShadowTexture() {
  const [c, g] = canvas(256, 256);
  const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return asTexture(c);
}

// Battery wrap. Canvas x = around the cell, canvas y = along the cell (top row = positive end).
export function batteryTexture() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#16191d'; g.fillRect(0, 0, 512, 512);
  const copper = g.createLinearGradient(0, 0, 512, 0);
  copper.addColorStop(0, '#9a4f12'); copper.addColorStop(0.5, '#f2a03a'); copper.addColorStop(1, '#9a4f12');
  g.fillStyle = copper; g.fillRect(0, 0, 512, 170);
  g.fillStyle = '#f7c46b'; g.fillRect(0, 166, 512, 8);
  // Text runs along the cell: rotate it.
  for (const cx of [128, 384]) {
    g.save(); g.translate(cx, 330); g.rotate(-Math.PI / 2);
    g.fillStyle = '#ffffff'; g.font = `800 64px ${HEAD_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('1.5V', 0, 0);
    g.restore();
    g.save(); g.translate(cx, 85); g.fillStyle = '#ffffff'; g.font = `800 96px ${HEAD_FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', 0, 4); g.restore();
    g.save(); g.translate(cx, 462); g.rotate(-Math.PI / 2); g.fillStyle = '#cfd6de'; g.font = `800 96px ${HEAD_FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('−', 0, 0); g.restore();
  }
  return asTexture(c);
}

export function badgeTexture(symbol, color) {
  const [c, g] = canvas(256, 256);
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
  g.fillStyle = color; g.beginPath(); g.arc(128, 122, 100, 0, Math.PI * 2); g.fill();
  g.shadowColor = 'transparent';
  g.lineWidth = 12; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.stroke();
  g.fillStyle = '#fff'; g.font = `800 170px ${HEAD_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(symbol, 128, symbol === '+' ? 136 : 118);
  return asTexture(c);
}

// Arabic text label rendered right-to-left with a rounded pill.
export function labelTexture(text, {bg = 'rgba(9,22,40,0.88)', fg = '#ffffff', accent = null, size = 64} = {}) {
  const [probe, pg] = canvas(8, 8);
  void probe;
  const font = `800 ${size}px ${HEAD_FONT}`;
  pg.font = font;
  const width = Math.ceil(pg.measureText(text).width);
  const padX = size * 0.62, h = Math.round(size * 1.75);
  const w = width + padX * 2 + (accent ? size * 0.5 : 0);
  const [c, g] = canvas(Math.min(2048, Math.ceil(w) + 24), h + 24);
  g.translate(12, 12);
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
  g.fillStyle = bg;
  const r = h / 2;
  g.beginPath();
  g.moveTo(r, 0); g.lineTo(w - r, 0); g.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(r, h); g.arc(r, r, r, Math.PI / 2, Math.PI * 1.5);
  g.fill();
  g.shadowColor = 'transparent';
  if (accent) { g.fillStyle = accent; g.beginPath(); g.arc(w - r * 0.9, r, size * 0.2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.direction = 'rtl';
  g.fillText(text, (accent ? w - size * 0.5 : w) / 2 + (accent ? 0 : 0), h / 2 + size * 0.08);
  const tex = asTexture(c);
  return {texture: tex, aspect: c.width / c.height};
}

export function plateTexture(text) {
  const [c, g] = canvas(512, 160);
  const gr = g.createLinearGradient(0, 0, 0, 160);
  gr.addColorStop(0, '#f6d58a'); gr.addColorStop(0.5, '#d9a441'); gr.addColorStop(1, '#a8741d');
  g.fillStyle = gr;
  g.beginPath(); g.roundRect(6, 6, 500, 148, 26); g.fill();
  g.strokeStyle = 'rgba(80,50,10,0.6)'; g.lineWidth = 4; g.stroke();
  g.fillStyle = 'rgba(70,40,5,0.85)';
  for (const x of [30, 482]) { g.beginPath(); g.arc(x, 80, 9, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#4a2c06'; g.font = `800 58px ${HEAD_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.fillText(text, 256, 86);
  return asTexture(c);
}

// Soft studio environment for metal reflections (turned into PMREM by the stage).
export function environmentCanvasTexture() {
  const [c, g] = canvas(512, 256);
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#dfe9f5'); sky.addColorStop(0.45, '#a9bccf'); sky.addColorStop(0.55, '#5c5148'); sky.addColorStop(1, '#2a221c');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 256);
  // Soft boxes.
  for (const [x, y, w, h] of [[60, 40, 120, 50], [300, 30, 150, 40], [200, 90, 60, 20]]) {
    const gr = g.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 0.7);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - w, y - h, w * 3, h * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
