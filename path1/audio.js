// «رحلة الشرارة» — sound effects synthesised with Web Audio, and Arabic narration (Web Speech API).
let ctx = null, master = null;
let muted = false;
const listeners = new Set();

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
    s.buffer = b; s.connect(master); s.start(0);
  } catch (error) { console.warn('audio', error); }
  voice.unlock();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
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

function noise({dur = 0.2, gain = 0.25, delay = 0, freq = 3000, q = 1.2, type = 'bandpass', shape = 2}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, shape);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  tap: () => tone({freq: 880, to: 660, type: 'triangle', dur: 0.08, gain: 0.12}),
  pick: () => { tone({freq: 520, to: 780, type: 'triangle', dur: 0.1, gain: 0.12}); },
  snap: () => { tone({freq: 300, to: 620, type: 'triangle', dur: 0.09, gain: 0.18}); noise({dur: 0.04, gain: 0.3, freq: 2600, q: 1}); },
  boing: () => { tone({freq: 320, to: 180, type: 'sine', dur: 0.25, gain: 0.16}); tone({freq: 220, to: 330, type: 'sine', dur: 0.18, gain: 0.08, delay: 0.12}); },
  good: () => { [784, 988, 1319].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.32, gain: 0.18, delay: i * 0.085})); },
  bad: () => { tone({freq: 300, to: 200, type: 'sine', dur: 0.28, gain: 0.18}); },
  click: () => { noise({dur: 0.05, gain: 0.5, freq: 2400, q: 0.8}); tone({freq: 150, to: 80, type: 'sine', dur: 0.1, gain: 0.22}); },
  spark: () => { for (let i = 0; i < 5; i++) noise({dur: 0.05 + Math.random() * 0.05, gain: 0.22, freq: 2500 + Math.random() * 3000, q: 2, delay: i * 0.045 + Math.random() * 0.02}); },
  whoosh: () => { noise({dur: 0.7, gain: 0.18, freq: 900, q: 0.6, type: 'bandpass', shape: 1}); tone({freq: 400, to: 1200, type: 'sine', dur: 0.6, gain: 0.05}); },
  pop: () => tone({freq: 520, to: 980, type: 'sine', dur: 0.1, gain: 0.14}),
  vroom: () => { tone({freq: 70, to: 140, type: 'sawtooth', dur: 0.9, gain: 0.09, attack: 0.05, filter: {type: 'lowpass', freq: 600}}); tone({freq: 90, to: 60, type: 'sawtooth', dur: 0.5, gain: 0.05, delay: 0.8, filter: {type: 'lowpass', freq: 500}}); },
  tv: () => { tone({freq: 1200, type: 'square', dur: 0.06, gain: 0.04}); [523, 659, 784].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.2, gain: 0.1, delay: 0.1 + i * 0.09})); },
  lampOn: () => {
    tone({freq: 90, to: 180, type: 'sine', dur: 0.7, gain: 0.22});
    [1046, 1318, 1568, 2093].forEach((f, i) => tone({freq: f, type: 'sine', dur: 0.5, gain: 0.06, delay: 0.15 + i * 0.07}));
  },
  lampOff: () => { tone({freq: 500, to: 160, type: 'sine', dur: 0.35, gain: 0.12}); },
  hum: () => { tone({freq: 110, type: 'sawtooth', dur: 0.8, gain: 0.04, attack: 0.15, filter: {type: 'lowpass', freq: 400}}); },
  found: () => { tone({freq: 523, type: 'triangle', dur: 0.12, gain: 0.14}); tone({freq: 784, type: 'triangle', dur: 0.22, gain: 0.14, delay: 0.09}); tone({freq: 1046, type: 'triangle', dur: 0.3, gain: 0.1, delay: 0.18}); },
  star: () => { tone({freq: 1318, to: 1760, type: 'triangle', dur: 0.18, gain: 0.12}); tone({freq: 1760, to: 2349, type: 'triangle', dur: 0.22, gain: 0.08, delay: 0.1}); },
  card: () => { noise({dur: 0.25, gain: 0.12, freq: 1800, q: 0.7, shape: 1}); [659, 988].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.25, gain: 0.12, delay: 0.1 + i * 0.08})); },
  trace: () => tone({freq: 600 + Math.random() * 500, type: 'sine', dur: 0.06, gain: 0.04}),
  station: () => { [659, 784, 988, 1319].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.4, gain: 0.14, delay: i * 0.1})); },
  win: () => {
    [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => tone({freq: f, type: 'triangle', dur: 0.38, gain: 0.15, delay: i * 0.12}));
    noise({dur: 1.2, gain: 0.05, freq: 6000, q: 0.5, type: 'highpass', delay: 0.7});
  },
  firework: () => {
    tone({freq: 300, to: 1100, type: 'sine', dur: 0.5, gain: 0.04, attack: 0.05});
    noise({dur: 0.9, gain: 0.25, freq: 600, q: 0.5, type: 'lowpass', delay: 0.5, shape: 3});
  },
};

// ---------------- Narration ----------------
export const voice = {
  enabled: true,
  arabic: null,
  unlocked: false,
  last: '',
  unlock() {
    if (this.unlocked || !('speechSynthesis' in window)) return;
    this.unlocked = true;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch {}
    this.pickVoice();
    speechSynthesis.addEventListener?.('voiceschanged', () => this.pickVoice());
  },
  pickVoice() {
    const voices = (window.speechSynthesis && speechSynthesis.getVoices?.()) || [];
    const ar = voices.filter(v => /^ar/i.test(v.lang));
    const nice = v => /natural|online|premium|enhanced|neural/i.test(v.name);
    this.arabic = ar.find(v => nice(v) && /Laila|Zariyah|Amina|Salma|Mariam|Fatima|Hoda|Noura/i.test(v.name)) ||
      ar.find(nice) ||
      ar.find(v => /Laila|Majed|Maged|Tarik|Hamed|Zariyah|Hoda/i.test(v.name)) ||
      ar.find(v => /ar-SA|ar-001|ar-BH|ar-AE/i.test(v.lang)) || ar[0] || null;
  },
  available() { return 'speechSynthesis' in window || !!window.MunsitVoice; },
  hasArabic() { if (!this.arabic) this.pickVoice(); return !!this.arabic; },
  clean(text) {
    return String(text).replace(/<[^>]+>/g, '').replace(/[«»⚡✓✗•★]/g, '').replace(/\s+/g, ' ').trim();
  },
  speak(text, {interrupt = true} = {}) {
    this.last = text;
    if (muted || !this.enabled || !text) return;
    // Recorded Munsit voice first; the browser's Arabic voice reads any line that has no clip.
    if (window.MunsitVoice && window.MunsitVoice.speak(this.clean(text))) { try { speechSynthesis.cancel(); } catch {} return; }
    if (!('speechSynthesis' in window)) return;
    try {
      const go = () => {
        const u = new SpeechSynthesisUtterance(this.clean(text));
        u.lang = this.arabic?.lang || 'ar-SA';
        if (this.arabic) u.voice = this.arabic;
        u.rate = 0.9; u.pitch = 1.08;
        speechSynthesis.speak(u);
      };
      if (interrupt && (speechSynthesis.speaking || speechSynthesis.pending)) { speechSynthesis.cancel(); setTimeout(go, 70); }
      else go();
    } catch (error) { console.warn('speech', error); }
  },
  stop() { try { window.MunsitVoice?.stop(); speechSynthesis.cancel(); } catch {} },
};
