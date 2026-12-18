// «رحلة الشرارة» — shared state, the stage, the narrator bubble, questions, cards, stars and drag helpers.
import {tween, ease, updateTweens} from './tween.js?v=20261218';
import {sfx, voice} from './audio.js?v=20261218';
import {SVGNS, CARDS, icon} from './art.js?v=20261218';

export const $ = id => document.getElementById(id);
export const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ------------------------------------------------------------------ state
export const S = {
  name: '', t0: 0,
  token: 0,             // bumps on every navigation; stale scripts stop at their next await
  station: -1,          // station being played, -1 on the map
  done: new Set(),
  teacher: false,
  stars: new Set(),     // keys of earned stars (max 12: 10 skill questions + build + match)
  skills: {},           // '1-1' … '5-2' → 'first' | 'retry'
  cards: new Set(),
  build: {misses: 0, done: false},
  match: {misses: 0, done: false},
  finished: false,
};
export const STAR_MAX = 12;

// never-resolving promise for scripts that belong to a scene the child already left
const HALT = new Promise(() => {});
export function live(promise) {
  const t = S.token;
  return Promise.resolve(promise).then(v => (t === S.token ? v : HALT));
}
export const W = ms => live(tween(ms, () => {}, ease.linear));
export const anim = (ms, fn, e = ease.outCubic, delay = 0) => live(tween(ms, fn, e, delay));
export {ease};

// ------------------------------------------------------------------ render loop (tweens + per-scene frame callbacks)
export const loops = new Set();
let lastT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
  updateTweens(now);
  for (const fn of loops) { try { fn(dt, now); } catch (error) { console.error(error); loops.delete(fn); } }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ------------------------------------------------------------------ stage: one SVG scene at a time (viewBox 1000×560)
export let svg = null;
export function setScene(inner, {theme = 'night', title = null, num = null} = {}) {
  S.token++;
  loops.clear();
  clearActions();
  closeQuiz();
  $('reward')?.remove();
  $('match')?.remove();
  const stage = $('stage');
  stage.dataset.theme = theme;
  stage.innerHTML = `<svg class="scene" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" xmlns="${SVGNS}">${inner}</svg>`;
  svg = stage.firstElementChild;
  svg.classList.add('enter');
  const st = $('sceneTitle');
  if (title) { $('stNum').textContent = num || ''; $('stName').textContent = title; st.classList.remove('hidden'); }
  else st.classList.add('hidden');
  return svg;
}
export const q = sel => svg.querySelector(sel);
export const qa = sel => [...svg.querySelectorAll(sel)];
export function place(node, x, y, s = 1, r = 0) {
  node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${s !== 1 ? ` scale(${s.toFixed(3)})` : ''}${r ? ` rotate(${r.toFixed(1)})` : ''}`);
  node._p = {x, y, s, r};
}
export function g(html, cls = '', parent = svg) {
  const n = document.createElementNS(SVGNS, 'g');
  if (cls) n.setAttribute('class', cls);
  n.innerHTML = html;
  parent.appendChild(n);
  return n;
}
export const setOn = (node, on) => node && node.classList.toggle('is-on', !!on);

// pointer → scene coordinates
export function toSvg(e, ref = svg) {
  const pt = ref.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const m = ref.getScreenCTM();
  return m ? pt.matrixTransform(m.inverse()) : {x: 0, y: 0};
}
// scene coordinates → screen pixels
export function toScreen(x, y, ref = svg) {
  const pt = ref.createSVGPoint(); pt.x = x; pt.y = y;
  const r = pt.matrixTransform(ref.getScreenCTM());
  return {x: r.x, y: r.y};
}

// path helper: length, point at length, nearest point
const measureSvg = () => $('defs');
export function pathTool(d) {
  const p = document.createElementNS(SVGNS, 'path');
  p.setAttribute('d', d); p.setAttribute('fill', 'none');
  measureSvg().appendChild(p);
  const L = p.getTotalLength();
  const N = Math.max(60, Math.round(L / 6));
  const pts = [];
  for (let i = 0; i <= N; i++) { const q2 = p.getPointAtLength((L * i) / N); pts.push({x: q2.x, y: q2.y, l: (L * i) / N}); }
  return {
    L, pts,
    at(l) { const q2 = p.getPointAtLength(clamp(l, 0, L)); return {x: q2.x, y: q2.y}; },
    nearest(x, y, from = 0, to = L) {
      let best = null, bd = Infinity;
      for (const s of pts) { if (s.l < from || s.l > to) continue; const d2 = (s.x - x) ** 2 + (s.y - y) ** 2; if (d2 < bd) { bd = d2; best = s; } }
      return best ? {...best, d: Math.sqrt(bd)} : null;
    },
    lengthNear(x, y) { return this.nearest(x, y).l; },
  };
}

// ------------------------------------------------------------------ narrator bubble
let sayTimer = 0;
export function say(text, {speak = true} = {}) {
  const p = $('sayText');
  p.innerHTML = text;
  const box = $('say');
  box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  clearTimeout(sayTimer);
  if (speak) voice.speak(text);
}
export async function line(text, {next = true, label = 'التالي', delay = 0} = {}) {
  say(text);
  if (next) await nextBtn(label, delay);
}
export function clearActions() { $('actions').innerHTML = ''; }
export function nextBtn(label = 'التالي', delay = 0) {
  clearActions();
  const b = el('button', 'btn btn-primary btn-next', `<span>${label}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`);
  b.type = 'button';
  if (delay) { b.disabled = true; setTimeout(() => { b.disabled = false; }, delay); }
  $('actions').append(b);
  return live(new Promise(resolve => b.addEventListener('click', () => { sfx.tap(); clearActions(); resolve(); }, {once: true})));
}
export function actionBtn(label, cls = 'btn-secondary') {
  const b = el('button', `btn ${cls}`, label); b.type = 'button';
  $('actions').append(b);
  return b;
}

// ------------------------------------------------------------------ hints: pulsing ring + pointing hand
export function ring(x, y, r = 70, {hand = true, parent = null} = {}) {
  const grp = g(`
    <circle r="${r}" fill="none" stroke="#fff3a0" stroke-width="5" opacity=".9">
      <animate attributeName="r" values="${r};${r * 1.18};${r}" dur="1.3s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values=".95;.25;.95" dur="1.3s" repeatCount="indefinite"/>
    </circle>
    ${hand ? `<g class="hand" transform="translate(${r * 0.55} ${r * 0.55})"><g>
      <animateTransform attributeName="transform" type="translate" values="0 0;10 10;0 0" dur="1.1s" repeatCount="indefinite"/>
      <path d="M0,0 L0,-6 Q0,-14 7,-14 Q14,-14 14,-6 V18 L22,12 Q30,8 34,16 L22,38 Q16,48 4,48 H-6 Q-20,48 -22,34 L-24,12 Q-24,4 -16,4 Q-10,4 -8,10 V-2" transform="rotate(-30) scale(1.15)" fill="#fff" stroke="#24163a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
    </g></g>` : ''}`, 'ring', parent || svg);
  place(grp, x, y);
  grp.style.pointerEvents = 'none';
  return grp;
}

// wait for a tap on a scene node (pointerup without dragging)
export function tapOn(node, {hint = null} = {}) {
  node.classList.add('tappable');
  let hintRing = null;
  if (hint) hintRing = ring(hint.x, hint.y, hint.r || 70, {hand: hint.hand !== false});
  return live(new Promise(resolve => {
    const done = e => { e.stopPropagation(); node.removeEventListener('click', done); node.classList.remove('tappable'); hintRing?.remove(); resolve(e); };
    node.addEventListener('click', done);
  }));
}

// ------------------------------------------------------------------ sparkles and floating words in the scene
export function sparkle(x, y, {n = 10, color = '#ffe066', spread = 70, parent = null} = {}) {
  const host = parent || svg; if (!host) return;
  for (let i = 0; i < n; i++) {
    const c = document.createElementNS(SVGNS, 'path');
    c.setAttribute('d', 'M0,-9 L2.5,-2.5 9,0 2.5,2.5 0,9 -2.5,2.5 -9,0 -2.5,-2.5 Z');
    c.setAttribute('fill', color);
    host.appendChild(c);
    const a = Math.random() * Math.PI * 2, r = spread * (0.5 + Math.random() * 0.7), s = 0.6 + Math.random() * 0.9;
    tween(700 + Math.random() * 300, k => {
      c.setAttribute('transform', `translate(${x + Math.cos(a) * r * k} ${y + Math.sin(a) * r * k}) scale(${s * (1 - k * 0.6)}) rotate(${k * 180})`);
      c.setAttribute('opacity', String(1 - k));
    }).then(() => c.remove());
  }
}
export function floatWord(x, y, text, {color = '#fff3a0', size = 34, parent = null} = {}) {
  const host = parent || svg; if (!host) return;
  const t = document.createElementNS(SVGNS, 'text');
  t.setAttribute('class', 'float-word'); t.setAttribute('x', '0'); t.setAttribute('y', '0');
  t.setAttribute('fill', color); t.setAttribute('font-size', size);
  t.textContent = text; host.appendChild(t);
  tween(1500, k => { t.setAttribute('transform', `translate(${x} ${y - 70 * k})`); t.setAttribute('opacity', String(k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3)); }).then(() => t.remove());
}
export function label(x, y, text, cls = '') {
  const grp = g(`<text class="scene-label ${cls}" x="0" y="0">${text}</text>`, 'lbl');
  place(grp, x, y);
  return grp;
}

// ------------------------------------------------------------------ stars, skills and toast
export function award(key) {
  if (S.stars.has(key)) return false;
  S.stars.add(key);
  updateStars(true);
  return true;
}
export function recordSkill(skill, firstTry) {
  if (!S.skills[skill] || (S.skills[skill] === 'retry' && firstTry)) S.skills[skill] = firstTry ? 'first' : 'retry';
  if (firstTry) award('q' + skill);
}
export function updateStars(bump = false) {
  const b = $('starCount');
  b.querySelector('b').textContent = AR(S.stars.size);
  if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); sfx.star(); }
}
let toastTimer = 0;
export function toast(text, kind = 'ok', ms = 2600) {
  const t = $('toast'); t.className = `toast ${kind}`; t.querySelector('p').innerHTML = text;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
}

// ------------------------------------------------------------------ question card (pictures, read aloud, hint after a mistake)
let quizResolve = null;
export function closeQuiz() { $('quiz').classList.add('hidden'); quizResolve = null; }
export function ask({q: text, opts, skill = null, kicker = 'سؤال شرارة'}) {
  const box = $('quiz'), list = $('qOpts'), fb = $('qFb'), next = $('qNext');
  $('qKicker').textContent = kicker;
  $('qText').textContent = text;
  list.innerHTML = ''; fb.className = 'q-fb hidden'; fb.textContent = ''; next.classList.add('hidden');
  // A fixed, mixed order for each question, so the recorded voice reads the options in the order shown.
  const mix = s => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const order = opts.map((o, i) => i).sort((a, b) => mix(text + opts[a].label) - mix(text + opts[b].label));
  let first = true;
  const spoken = `${text} ${order.map(i => opts[i].label).join('، أم ')}؟`;
  box.classList.remove('hidden');
  voice.speak(spoken);
  say(text, {speak: false});
  return live(new Promise(resolve => {
    quizResolve = resolve;
    for (const i of order) {
      const o = opts[i];
      const b = el('button', 'q-opt', `<span class="q-pic">${icon[o.icon] || ''}</span><b>${o.label}</b>`);
      b.type = 'button';
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (o.ok) {
          list.querySelectorAll('button').forEach(x => { x.disabled = true; });
          b.classList.add('ok'); sfx.good();
          fb.className = 'q-fb ok'; fb.innerHTML = `${first ? '<b>أحسنت!</b> ' : '<b>صحيح!</b> '}${o.why}`;
          voice.speak((first ? 'أحسنت! ' : 'صحيح! ') + o.why);
          if (skill) recordSkill(skill, first);
          const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
          next.classList.remove('hidden'); next.focus({preventScroll: true});
          next.onclick = () => { sfx.tap(); closeQuiz(); resolve(first); };
        } else {
          first = false;
          b.disabled = true; b.classList.add('bad'); sfx.bad();
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          fb.className = 'q-fb bad'; fb.innerHTML = `<b>حاول مرة أخرى.</b> ${o.why}`;
          voice.speak('حاول مرة أخرى. ' + o.why);
        }
      });
      list.append(b);
    }
  }));
}

// ------------------------------------------------------------------ tool cards (rewards)
export function renderCardCount() { $('cardCount').textContent = AR(S.cards.size); }
export function cardHTML(key, big = false) {
  const c = CARDS[key];
  return `<div class="tool-card ${big ? 'big' : ''}" data-key="${key}"><span class="tc-pic">${icon[c.icon]}</span><b>${c.name}</b><p>${c.fn}</p><small dir="ltr">${c.skill}</small></div>`;
}
export async function giveCard(key) {
  const c = CARDS[key];
  const fresh = !S.cards.has(key);
  const wrap = el('section', 'reward');
  wrap.id = 'reward';
  wrap.innerHTML = `<div class="reward-in"><p class="reward-kicker">${fresh ? 'بطاقة جديدة!' : 'بطاقتك'}</p>${cardHTML(key, true)}</div>`;
  $('game').append(wrap);
  sfx.card();
  say(`بطاقة ${c.name}: ${c.fn}`);
  const b = el('button', 'btn btn-primary btn-xl', `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="15" rx="2.5"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/></svg><span>${fresh ? 'أضفها إلى بطاقاتي' : 'تابع'}</span>`);
  b.type = 'button';
  wrap.querySelector('.reward-in').append(b);
  await live(new Promise(resolve => b.addEventListener('click', resolve, {once: true})));
  sfx.whoosh();
  const card = wrap.querySelector('.tool-card');
  const from = card.getBoundingClientRect(), to = $('cardsBtn').getBoundingClientRect();
  b.remove(); wrap.classList.add('flying');
  card.style.transition = 'transform .7s cubic-bezier(.5,0,.3,1), opacity .7s';
  card.style.transform = `translate(${to.left + to.width / 2 - (from.left + from.width / 2)}px, ${to.top + to.height / 2 - (from.top + from.height / 2)}px) scale(.12)`;
  card.style.opacity = '.3';
  await W(700);
  wrap.remove();
  S.cards.add(key); renderCardCount();
  const cb = $('cardsBtn'); cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump');
}

// ------------------------------------------------------------------ confetti bursts (screen space)
const confetti = {parts: [], running: false};
export function burst(x, y, n = 40) {
  const c = $('confetti'), cols = ['#ffd166', '#ff5d6c', '#4ff0ff', '#7cff8a', '#c38bff', '#ff9f1c'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 7;
    confetti.parts.push({x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, r: Math.random() * 6, w: (Math.random() - 0.5) * 0.4, s: 6 + Math.random() * 6, c: cols[i % cols.length], life: 1});
  }
  runConfetti(c);
}
export function rain(n = 160) {
  const c = $('confetti'), cols = ['#ffd166', '#ff5d6c', '#4ff0ff', '#7cff8a', '#c38bff', '#ff9f1c'];
  for (let i = 0; i < n; i++) confetti.parts.push({x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, w: Math.random() * 0.2, s: 6 + Math.random() * 6, c: cols[i % cols.length], life: 1.6, rain: true});
  runConfetti(c);
}
function runConfetti(c) {
  if (confetti.running) return;
  confetti.running = true;
  const ctx2 = c.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
  const step = () => {
    ctx2.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of confetti.parts) {
      p.x += p.vx; p.y += p.vy; p.r += p.w;
      if (!p.rain) { p.vy += 0.28; p.vx *= 0.985; }
      p.life -= p.rain ? 0.004 : 0.012;
      ctx2.save(); ctx2.translate(p.x, p.y); ctx2.rotate(p.r); ctx2.globalAlpha = clamp(p.life, 0, 1); ctx2.fillStyle = p.c; ctx2.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx2.restore();
    }
    confetti.parts = confetti.parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    if (confetti.parts.length) requestAnimationFrame(step);
    else { ctx2.clearRect(0, 0, innerWidth, innerHeight); confetti.running = false; }
  };
  requestAnimationFrame(step);
}

// ------------------------------------------------------------------ dragging scene items (with tap-then-tap as a fallback)
// item: {node, x, y, s, kind}; targets: [{x, y, r, accepts(item) → bool, ...}]
// onDrop(item, target|null, ok) decides what happens; returns a promise
export function makeDraggable(items, targets, {onDrop, onPick = null, liftScale = 1.12} = {}) {
  let held = null, sel = null;
  const pick = (item, e) => {
    held = {item, start: toSvg(e), moved: false, ox: item.x, oy: item.y};
    item.node.classList.add('lifted');
    svg.appendChild(item.node); // bring to front
    place(item.node, item.x, item.y, item.s * liftScale);
    sfx.pick(); onPick?.(item);
  };
  const findTarget = (item, x, y) => {
    let best = null, bd = Infinity, any = null, ad = Infinity;
    for (const t of targets) {
      if (t.filled) continue;
      const d = Math.hypot(t.x - x, t.y - y);
      if (d >= (t.r || 100)) continue;
      if (t.accepts(item) && d < bd) { bd = d; best = t; }
      if (d < ad) { ad = d; any = t; }
    }
    return best || any;
  };
  for (const item of items) {
    item.node.classList.add('draggable');
    item.node.addEventListener('pointerdown', e => {
      if (item.locked) return;
      e.preventDefault(); e.stopPropagation();
      try { svg.setPointerCapture(e.pointerId); } catch {}
      pick(item, e);
    });
  }
  const move = e => {
    if (!held) return;
    const p = toSvg(e);
    if (!held.moved && Math.hypot(p.x - held.start.x, p.y - held.start.y) > 8) held.moved = true;
    if (!held.moved) return;
    held.item.x = held.ox + (p.x - held.start.x);
    held.item.y = held.oy + (p.y - held.start.y);
    place(held.item.node, held.item.x, held.item.y, held.item.s * liftScale);
    for (const t of targets) t.hl?.classList.toggle('hot', !t.filled && Math.hypot(t.x - held.item.x, t.y - held.item.y) < (t.r || 100));
  };
  const up = () => {
    if (!held) return;
    const {item, moved} = held; held = null;
    item.node.classList.remove('lifted');
    targets.forEach(t => t.hl?.classList.remove('hot'));
    if (!moved) { // a tap: select this item, then tap a target
      qa('.draggable.selected').forEach(n => n.classList.remove('selected'));
      sel = item; item.node.classList.add('selected');
      place(item.node, item.x, item.y, item.s);
      return;
    }
    sel = null; qa('.draggable.selected').forEach(n => n.classList.remove('selected'));
    const t = findTarget(item, item.x, item.y);
    onDrop(item, t, !!t && t.accepts(item));
  };
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  // tap a target while an item is selected
  for (const t of targets) {
    if (!t.hl) continue;
    t.hl.addEventListener('click', () => {
      if (!sel || t.filled) return;
      const item = sel; sel = null; item.node.classList.remove('selected');
      item.x = t.x; item.y = t.y;
      onDrop(item, t, t.accepts(item));
    });
  }
}
export async function returnHome(item) {
  sfx.boing();
  const fx = item.x, fy = item.y;
  await anim(380, k => { item.x = lerp(fx, item.hx, k); item.y = lerp(fy, item.hy, k); place(item.node, item.x, item.y, item.s); }, ease.outBack);
}
export async function flyTo(item, x, y, s = item.s, ms = 320) {
  const fx = item.x, fy = item.y, fs = item.s;
  await anim(ms, k => { item.x = lerp(fx, x, k); item.y = lerp(fy, y, k); item.s = lerp(fs, s, k); place(item.node, item.x, item.y, item.s); });
}

// ------------------------------------------------------------------ moving spark "friends" along a path (the current)
export function currentFlow(tool, layer, {count = 12, speed = 110, art}) {
  const nodes = [];
  for (let i = 0; i < count; i++) { const n = g(art, 'flow-spark', layer); nodes.push({n, l: (tool.L * i) / count}); }
  const state = {running: true, visible: true, speed, nodes};
  const fn = dt => {
    for (const s of nodes) {
      if (state.running) s.l = (s.l + state.speed * dt) % tool.L;
      const p = tool.at(s.l); place(s.n, p.x, p.y);
    }
  };
  fn(0);
  loops.add(fn);
  state.setRunning = v => { state.running = v; layer.classList.toggle('paused', !v); };
  state.setVisible = v => { state.visible = v; layer.classList.toggle('invisible', !v); };
  return state;
}
