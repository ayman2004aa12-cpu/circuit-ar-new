// Tiny promise-based tween engine driven by the active render loop.
const active = new Set();
let clock = 0;

export const ease = {
  linear: k => k,
  outCubic: k => 1 - Math.pow(1 - k, 3),
  inCubic: k => k * k * k,
  inOutCubic: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  outBack: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  outElastic: k => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
  outBounce: k => {
    const n1 = 7.5625, d1 = 2.75;
    if (k < 1 / d1) return n1 * k * k;
    if (k < 2 / d1) return n1 * (k -= 1.5 / d1) * k + 0.75;
    if (k < 2.5 / d1) return n1 * (k -= 2.25 / d1) * k + 0.9375;
    return n1 * (k -= 2.625 / d1) * k + 0.984375;
  },
};

export function tween(duration, update, easing = ease.outCubic, delay = 0) {
  return new Promise(resolve => {
    active.add({start: clock + delay, duration: Math.max(1, duration), update, easing, resolve});
  });
}

export const wait = ms => tween(ms, () => {}, ease.linear);

export function updateTweens(now) {
  clock = now;
  for (const t of active) {
    if (now < t.start) continue;
    const k = Math.min(1, (now - t.start) / t.duration);
    try { t.update(t.easing(k), k); } catch (error) { console.error(error); }
    if (k >= 1) { active.delete(t); t.resolve(); }
  }
}

export const nowMs = () => clock;
