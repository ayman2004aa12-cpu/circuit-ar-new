// Sound effects synthesised with Web Audio, and Arabic narration with speech synthesis.
let ctx = null, master = null;
let muted = false;
const listeners = new Set();

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    // iOS needs a sound started inside the gesture.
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

function tone({freq = 440, to = null, type = 'sine', dur = 0.2, gain = 0.3, delay = 0, attack = 0.005, filter = null}) {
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
  node.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise({dur = 0.2, gain = 0.25, delay = 0, freq = 3000, q = 1.2, type = 'bandpass'}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  tap: () => tone({freq: 880, to: 660, type: 'triangle', dur: 0.08, gain: 0.12}),
  good: () => { [784, 988, 1319].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.32, gain: 0.18, delay: i * 0.085})); },
  near: () => { tone({freq: 660, type: 'sine', dur: 0.16, gain: 0.14}); tone({freq: 784, type: 'sine', dur: 0.2, gain: 0.12, delay: 0.1}); },
  bad: () => { tone({freq: 260, to: 170, type: 'sine', dur: 0.24, gain: 0.2}); },
  click: () => { noise({dur: 0.05, gain: 0.5, freq: 2400, q: 0.8}); tone({freq: 140, to: 70, type: 'sine', dur: 0.1, gain: 0.22}); },
  spark: () => { for (let i = 0; i < 5; i++) noise({dur: 0.05 + Math.random() * 0.05, gain: 0.25, freq: 2500 + Math.random() * 3000, q: 2, delay: i * 0.045 + Math.random() * 0.02}); },
  whoosh: () => noise({dur: 0.5, gain: 0.22, freq: 900, q: 0.7, type: 'bandpass'}),
  pop: () => tone({freq: 520, to: 900, type: 'sine', dur: 0.09, gain: 0.12}),
  scan: () => { tone({freq: 300, to: 1200, type: 'sawtooth', dur: 0.9, gain: 0.04, filter: {type: 'lowpass', freq: 1800}}); },
  lampOn: () => {
    tone({freq: 90, to: 180, type: 'sine', dur: 0.7, gain: 0.25});
    tone({freq: 1200, type: 'sine', dur: 0.9, gain: 0.07, delay: 0.15, attack: 0.2});
    [1046, 1318, 1568, 2093].forEach((f, i) => tone({freq: f, type: 'sine', dur: 0.5, gain: 0.06, delay: 0.25 + i * 0.07}));
  },
  probe: () => { tone({freq: 420, to: 900, type: 'square', dur: 0.5, gain: 0.04, filter: {type: 'lowpass', freq: 1500}}); },
  stop: () => { noise({dur: 0.3, gain: 0.35, freq: 1800, q: 1.5}); tone({freq: 200, to: 120, type: 'square', dur: 0.25, gain: 0.05, filter: {type: 'lowpass', freq: 600}}); },
  trace: progress => tone({freq: 400 + 500 * progress, type: 'sine', dur: 0.07, gain: 0.05}),
  milestone: () => { tone({freq: 1046, type: 'triangle', dur: 0.2, gain: 0.12}); tone({freq: 1568, type: 'triangle', dur: 0.3, gain: 0.1, delay: 0.08}); },
  win: () => {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    notes.forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.35, gain: 0.16, delay: i * 0.11}));
    noise({dur: 1.2, gain: 0.05, freq: 6000, q: 0.5, type: 'highpass', delay: 0.6});
  },
  star: () => tone({freq: 1318, to: 1760, type: 'triangle', dur: 0.18, gain: 0.12}),
};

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
      const u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, ''));
      u.lang = this.arabic?.lang || 'ar-SA';
      if (this.arabic) u.voice = this.arabic;
      u.rate = 0.95; u.pitch = 1.05;
      speechSynthesis.speak(u);
    } catch (error) { console.warn('speech', error); }
  },
  stop() { this.queue = []; this.playing = false; try { window.MunsitVoice?.stop(); } catch {} try { speechSynthesis.cancel(); } catch {} },
};
