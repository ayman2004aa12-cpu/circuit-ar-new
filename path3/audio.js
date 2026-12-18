// «المهندس الصغير» — sound effects synthesised with Web Audio, night ambience, and Arabic narration.
let ctx = null, master = null, ambBus = null;
let muted = false;
const listeners = new Set();

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
      ambBus = ctx.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
    s.buffer = b; s.connect(master); s.start(0);
  } catch (error) { console.warn('audio', error); }
  voice.unlock();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
  if (muted) voice.stop();
  listeners.forEach(fn => fn(muted));
}
export const isMuted = () => muted;
export const onMuteChange = fn => listeners.add(fn);

function tone({freq = 440, to = null, type = 'sine', dur = 0.2, gain = 0.3, delay = 0, attack = 0.005, filter = null, out = null}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let node = o;
  if (filter) { const f = ctx.createBiquadFilter(); f.type = filter.type; f.frequency.value = filter.freq; node.connect(f); node = f; }
  node.connect(g); g.connect(out || master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise({dur = 0.2, gain = 0.25, delay = 0, freq = 3000, q = 1.2, type = 'bandpass', out = null, shape = 2}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, shape);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(out || master);
  src.start(t0);
}

export const sfx = {
  tap: () => tone({freq: 880, to: 660, type: 'triangle', dur: 0.08, gain: 0.12}),
  select: () => { tone({freq: 660, type: 'triangle', dur: 0.09, gain: 0.1}); tone({freq: 990, type: 'triangle', dur: 0.12, gain: 0.08, delay: 0.05}); },
  good: () => { [784, 988, 1319].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.32, gain: 0.18, delay: i * 0.085})); },
  near: () => { tone({freq: 660, type: 'sine', dur: 0.16, gain: 0.14}); tone({freq: 784, type: 'sine', dur: 0.2, gain: 0.12, delay: 0.1}); },
  bad: () => { tone({freq: 260, to: 170, type: 'sine', dur: 0.26, gain: 0.2}); },
  click: () => { noise({dur: 0.05, gain: 0.5, freq: 2400, q: 0.8}); tone({freq: 140, to: 70, type: 'sine', dur: 0.1, gain: 0.22}); },
  spark: () => { for (let i = 0; i < 5; i++) noise({dur: 0.05 + Math.random() * 0.05, gain: 0.25, freq: 2500 + Math.random() * 3000, q: 2, delay: i * 0.045 + Math.random() * 0.02}); },
  zap: () => {
    for (let i = 0; i < 9; i++) noise({dur: 0.04 + Math.random() * 0.05, gain: 0.32, freq: 1800 + Math.random() * 4000, q: 3, delay: i * 0.035});
    tone({freq: 120, to: 60, type: 'sawtooth', dur: 0.45, gain: 0.08, filter: {type: 'lowpass', freq: 900}});
  },
  whoosh: () => noise({dur: 0.6, gain: 0.2, freq: 800, q: 0.6, type: 'bandpass', shape: 1}),
  pop: () => tone({freq: 520, to: 900, type: 'sine', dur: 0.09, gain: 0.12}),
  plop: () => tone({freq: 300, to: 140, type: 'sine', dur: 0.12, gain: 0.16}),
  thunk: () => { tone({freq: 180, to: 90, type: 'sine', dur: 0.14, gain: 0.25}); noise({dur: 0.05, gain: 0.2, freq: 1200, q: 1}); },
  hum: () => { tone({freq: 110, type: 'sawtooth', dur: 0.9, gain: 0.05, attack: 0.15, filter: {type: 'lowpass', freq: 400}}); tone({freq: 220, type: 'sine', dur: 0.9, gain: 0.04, attack: 0.15}); },
  lampOn: () => {
    tone({freq: 90, to: 180, type: 'sine', dur: 0.7, gain: 0.25});
    tone({freq: 1200, type: 'sine', dur: 0.9, gain: 0.07, delay: 0.15, attack: 0.2});
    [1046, 1318, 1568, 2093].forEach((f, i) => tone({freq: f, type: 'sine', dur: 0.5, gain: 0.06, delay: 0.25 + i * 0.07}));
  },
  noLight: () => { tone({freq: 330, to: 220, type: 'triangle', dur: 0.3, gain: 0.12}); tone({freq: 247, to: 165, type: 'triangle', dur: 0.35, gain: 0.1, delay: 0.16}); },
  pulse: () => tone({freq: 300, to: 1400, type: 'sine', dur: 0.75, gain: 0.08, attack: 0.05}),
  rub: () => { noise({dur: 0.12, gain: 0.22, freq: 700 + Math.random() * 500, q: 4, type: 'bandpass', shape: 0.6}); tone({freq: 500 + Math.random() * 300, to: 900, type: 'sine', dur: 0.08, gain: 0.03}); },
  crackle: () => { for (let i = 0; i < 3; i++) noise({dur: 0.02, gain: 0.3, freq: 5000 + Math.random() * 3000, q: 1.5, delay: Math.random() * 0.12}); },
  stick: () => { tone({freq: 1400, to: 2200, type: 'sine', dur: 0.05, gain: 0.05}); },
  torch: () => { noise({dur: 0.03, gain: 0.4, freq: 3200, q: 1}); tone({freq: 2000, to: 1500, type: 'square', dur: 0.04, gain: 0.03}); },
  alarm: () => { [0, 0.18].forEach(d => tone({freq: 880, to: 660, type: 'square', dur: 0.15, gain: 0.05, delay: d, filter: {type: 'lowpass', freq: 2200}})); },
  found: () => { tone({freq: 523, type: 'triangle', dur: 0.12, gain: 0.14}); tone({freq: 784, type: 'triangle', dur: 0.22, gain: 0.14, delay: 0.09}); },
  milestone: () => { tone({freq: 1046, type: 'triangle', dur: 0.2, gain: 0.12}); tone({freq: 1568, type: 'triangle', dur: 0.3, gain: 0.1, delay: 0.08}); },
  star: () => tone({freq: 1318, to: 1760, type: 'triangle', dur: 0.18, gain: 0.12}),
  tick: () => tone({freq: 1000, type: 'square', dur: 0.05, gain: 0.05, filter: {type: 'lowpass', freq: 2500}}),
  lever: () => { tone({freq: 90, to: 50, type: 'sawtooth', dur: 0.35, gain: 0.12, filter: {type: 'lowpass', freq: 500}}); noise({dur: 0.15, gain: 0.35, freq: 900, q: 1}); },
  powerUp: () => {
    tone({freq: 60, to: 240, type: 'sawtooth', dur: 1.6, gain: 0.08, attack: 0.3, filter: {type: 'lowpass', freq: 700}});
    tone({freq: 200, to: 1600, type: 'sine', dur: 1.4, gain: 0.07, attack: 0.2});
  },
  firework: () => {
    tone({freq: 300, to: 1100, type: 'sine', dur: 0.5, gain: 0.04, attack: 0.05});
    noise({dur: 0.9, gain: 0.3, freq: 600, q: 0.5, type: 'lowpass', delay: 0.5, shape: 3});
    for (let i = 0; i < 8; i++) noise({dur: 0.03, gain: 0.12, freq: 4000 + Math.random() * 3000, q: 2, delay: 0.7 + Math.random() * 0.8});
  },
  win: () => {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318, 1568];
    notes.forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.38, gain: 0.16, delay: i * 0.12}));
    noise({dur: 1.2, gain: 0.05, freq: 6000, q: 0.5, type: 'highpass', delay: 0.7});
  },
  roomDone: () => {
    [659, 784, 988, 1319].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.4, gain: 0.14, delay: i * 0.1}));
  },
};

// ---------------- Night ambience: synthesised crickets and a soft pad ----------------
let ambTimer = null, ambOn = false;
function chirp(delay) {
  if (!ctx) return;
  const base = 4200 + Math.random() * 600;
  for (let k = 0; k < 3; k++) tone({freq: base, type: 'sine', dur: 0.035, gain: 0.05, delay: delay + k * 0.06, attack: 0.004, out: ambBus});
}
export function ambience(on) {
  if (!ctx) return;
  ambOn = on;
  const t = ctx.currentTime;
  ambBus.gain.cancelScheduledValues(t);
  ambBus.gain.setValueAtTime(ambBus.gain.value, t);
  ambBus.gain.linearRampToValueAtTime(on ? 0.7 : 0, t + (on ? 2 : 1.5));
  if (on && !ambTimer) {
    const loop = () => {
      if (!ambOn) { ambTimer = null; return; }
      if (!muted) { chirp(0); if (Math.random() < 0.5) chirp(0.45 + Math.random() * 0.3); }
      ambTimer = setTimeout(loop, 1300 + Math.random() * 1600);
    };
    loop();
  }
}

// ---------------- Narration ----------------
export const voice = {
  enabled: true,
  arabic: null,
  unlocked: false,
  unlock() {
    if (this.unlocked || !('speechSynthesis' in window)) return;
    this.unlocked = true;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch {}
    this.pickVoice();
    speechSynthesis.addEventListener?.('voiceschanged', () => this.pickVoice());
  },
  pickVoice() {
    const voices = speechSynthesis.getVoices?.() || [];
    const ar = voices.filter(v => /^ar/i.test(v.lang));
    this.arabic = ar.find(v => /ar-SA/i.test(v.lang) && /Maged|Majed|Tarik|Hamed|Zariyah/i.test(v.name)) ||
      ar.find(v => /ar-SA|ar-001/i.test(v.lang)) || ar[0] || null;
  },
  available() { return !!window.MunsitVoice || 'speechSynthesis' in window; },
  // Recorded Munsit (Arwa) clips first; the browser's Arabic voice only for a line without a clip.
  queue: [],
  playing: false,
  playNext() {
    const text = this.queue.shift();
    if (!text) { this.playing = false; return; }
    this.playing = true;
    if (!window.MunsitVoice.speak(text, {onend: () => this.playNext()})) { this.playing = false; this.tts(text, true); }
  },
  speak(text, {interrupt = true} = {}) {
    if (muted || !this.enabled || !text) return;
    const MV = window.MunsitVoice;
    if (MV && MV.canPlay(text)) {
      try { speechSynthesis.cancel(); } catch {}
      if (interrupt || !this.playing) { this.queue = [text]; MV.stop(); this.playNext(); }
      else this.queue.push(text);
      return;
    }
    if (interrupt) this.stop();
    this.tts(text, interrupt);
  },
  tts(text, interrupt) {
    if (!('speechSynthesis' in window)) return;
    try {
      if (interrupt) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[«»⚡✓✗•]/g, '').replace(/<[^>]+>/g, ''));
      u.lang = this.arabic?.lang || 'ar-SA';
      if (this.arabic) u.voice = this.arabic;
      u.rate = 0.95; u.pitch = 1.05;
      speechSynthesis.speak(u);
    } catch (error) { console.warn('speech', error); }
  },
  stop() { this.queue = []; this.playing = false; try { window.MunsitVoice?.stop(); } catch {} try { speechSynthesis.cancel(); } catch {} },
};
