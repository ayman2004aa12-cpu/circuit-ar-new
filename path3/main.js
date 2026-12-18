// «المهندس الصغير» — app controller: intro, overview, the five room missions, finale and the engineer's certificate.
import {World, THREE} from './world.js';
import {House, ORDER, ROOMS as HR, UP} from './house.js';
import {buildRooms} from './rooms.js?v=20261218';
import * as C from './content.js?v=20261218';
import {sfx, voice, unlockAudio, setMuted, isMuted, ambience} from './audio.js?v=20261218';
import {tween, wait, ease} from './tween.js';
import {QR_SVG} from './qr.js';

const $ = id => document.getElementById(id);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
const shuffled = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const ICONS = {
  workshop: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L4 16.7 7.3 20l5.3-5.3a4 4 0 0 0 5.1-5.4l-2.4 2.4-2.3-.6-.6-2.3z"/></svg>',
  living: '<svg viewBox="0 0 24 24"><path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4H3z"/><path d="M5 17v2M19 17v2"/></svg>',
  bedroom: '<svg viewBox="0 0 24 24"><path d="M3 18V7M21 18v-5a3 3 0 0 0-3-3h-7v6"/><path d="M3 14h18"/><circle cx="7" cy="11" r="1.6"/></svg>',
  playroom: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="9" rx="5.5" ry="6.5"/><path d="M12 15.5l-1 1.5h2zM12 17c0 2-1.5 2.5-1 4"/></svg>',
  kitchen: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3.5v5c0 4.6-3.4 8.4-8 9.5-4.6-1.1-8-4.9-8-9.5v-5z"/><path d="M12.5 7.5l-3 5h3l-1 4 3-5h-3z"/></svg>',
};
const MAT_ICONS = {
  clip: '<svg viewBox="0 0 48 48"><path d="M30 14H14a6 6 0 0 0 0 12h22a4 4 0 0 0 0-8H18a2 2 0 0 0 0 4h14" fill="none" stroke="#c7d0da" stroke-width="3" stroke-linecap="round"/></svg>',
  spoon: '<svg viewBox="0 0 48 48"><ellipse cx="13" cy="24" rx="8" ry="5.5" fill="#c7d0da"/><rect x="19" y="22.5" width="24" height="3.5" rx="1.7" fill="#c7d0da"/></svg>',
  copper: '<svg viewBox="0 0 48 48"><path d="M4 24h6c2-8 4-8 6 0s4 8 6 0 4-8 6 0 4 8 6 0h8" fill="none" stroke="#e08a4f" stroke-width="3.2" stroke-linecap="round"/></svg>',
  eraser: '<svg viewBox="0 0 48 48"><rect x="6" y="16" width="20" height="16" rx="4" fill="#ff8fab"/><rect x="24" y="16" width="18" height="16" rx="4" fill="#5b8def"/></svg>',
  ruler: '<svg viewBox="0 0 48 48"><rect x="3" y="18" width="42" height="12" rx="2" fill="#8fd3ff"/><path d="M8 18v5M14 18v3M20 18v5M26 18v3M32 18v5M38 18v3" stroke="#1b4f7a" stroke-width="1.6"/></svg>',
  stick: '<svg viewBox="0 0 48 48"><rect x="4" y="20" width="40" height="8" rx="4" fill="#d9b27c"/><path d="M10 24h22" stroke="#b88a52" stroke-width="1.2"/></svg>',
};
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>';

const OVERVIEW = {target: V(0, 4.1, -2.4), fit: [21, 12.6], pitch: 0.17, yaw: 0};
const OVERVIEW_LIMITS = {yaw: 0.85, pitchMin: -0.02, pitchMax: 0.62, zoomMin: 0.55, zoomMax: 1.25};
const ROOM_LIMITS = {yaw: 0.45, pitchMin: 0.0, pitchMax: 0.3, zoomMin: 0.72, zoomMax: 1.15};

const app = {
  world: null, house: null, rooms: null,
  phase: 'intro', current: null, name: '', teacher: false,
  done: {}, stars: {}, records: [], predictions: {}, predOk: 0,
  startedAt: 0, finishedAt: 0, tapHandler: null, sayText: '', layout: 'side',
};
window.__p3 = Object.assign(window.__p3 || {}, {app});

// ------------------------------------------------------------------ init
export async function init() {
  const world = new World($('scene'));
  app.world = world;
  app.house = new House(world);
  app.rooms = buildRooms(world, app.house);
  app.house.showPlannedWires(true);
  world.applyEnv();
  world.onTap = (hit, e) => onTap(hit, e);
  window.__p3.world = world; window.__p3.house = app.house; window.__p3.rooms = app.rooms;
  // the intro shows the dark house from afar, slowly drifting
  world.setView({target: V(0, 3.6, -2.4), radius: 34, pitch: 0.2, yaw: -0.35}, {duration: 0, limits: OVERVIEW_LIMITS});
  world.idleSpinOn = true;
  app.house.mascot.base.set(-1.2, 7.6, 1.6);
  buildLabels();
  bindUI();
  layout();
  window.addEventListener('resize', () => layout());
  const touch = navigator.maxTouchPoints > 1 || matchMedia('(pointer:coarse)').matches;
  if (!touch) { $('qrBox').innerHTML = QR_SVG; $('desktopQR').classList.remove('hidden'); }
  if (touch && window.DeviceOrientationEvent) $('gyroBtn').classList.remove('hidden');
  $('startBtn').disabled = false;
  $('loadStatus').textContent = 'البيت جاهز. اكتب اسمك، ثم ادخل!';
}

// ------------------------------------------------------------------ layout & panel insets
function layout() {
  const w = innerWidth, h = innerHeight;
  app.layout = (w >= 760 && w >= h * 1.02) ? 'side' : 'bottom';
  document.body.classList.toggle('layout-side', app.layout === 'side');
  document.body.classList.toggle('layout-bottom', app.layout === 'bottom');
  applyInsets();
}
function applyInsets() {
  const panelOpen = !$('panel').classList.contains('hidden');
  const top = 70;
  if (!panelOpen) {
    if (app.phase === 'intro' && app.layout === 'side') app.world.setInsets({right: Math.min(600, innerWidth * 0.5), bottom: 0, top: 0});
    else app.world.setInsets({right: 0, bottom: app.phase === 'intro' ? 0 : 96, top});
    return;
  }
  if (app.layout === 'side') app.world.setInsets({right: $('panel').offsetWidth + 24, bottom: 0, top});
  else app.world.setInsets({right: 0, bottom: $('panel').offsetHeight + 12, top});
}

// ------------------------------------------------------------------ UI binding
function bindUI() {
  $('startBtn').addEventListener('click', start);
  $('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
  const toggleSound = () => { setMuted(!isMuted()); syncSound(); sfx.tap(); };
  $('introSound').addEventListener('click', toggleSound);
  $('soundBtn').addEventListener('click', toggleSound);
  $('speakBtn').addEventListener('click', () => { unlockAudio(); voice.speak(app.sayText); });
  $('bubbleSpeak').addEventListener('click', () => { unlockAudio(); voice.speak($('bubbleText').textContent); });
  $('menuBtn').addEventListener('click', e => { e.stopPropagation(); const m = $('menu'); m.classList.toggle('hidden'); $('menuBtn').setAttribute('aria-expanded', String(!m.classList.contains('hidden'))); });
  document.addEventListener('click', e => { if (!$('menu').contains(e.target) && e.target !== $('menuBtn')) $('menu').classList.add('hidden'); });
  $('menuHelp').addEventListener('click', () => openDialog('help'));
  $('menuTeacher').addEventListener('click', () => openDialog('teacher'));
  $('introHelp').addEventListener('click', () => openDialog('help'));
  $('introTeacher').addEventListener('click', () => openDialog('teacher'));
  $('menuView').addEventListener('click', () => { app.world.recenter(); $('menu').classList.add('hidden'); });
  $('menuWires').addEventListener('click', () => { app.wiresHidden = !app.wiresHidden; app.house.showPlannedWires(!app.wiresHidden); $('menu').classList.add('hidden'); });
  $('menuRestart').addEventListener('click', () => location.reload());
  $('teacherUnlock').addEventListener('click', () => {
    app.teacher = true; $('teacherUnlock').textContent = 'فُتحت كل الغرف ✓'; $('teacherUnlock').disabled = true;
    updateLabels(); closeDialogs();
  });
  document.querySelectorAll('.dialog-close').forEach(b => b.addEventListener('click', closeDialogs));
  document.querySelectorAll('.dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) closeDialogs(); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDialogs(); });
  $('gyroBtn').addEventListener('click', async () => {
    const on = !app.world.gyro.on;
    const ok = await app.world.enableGyro(on);
    $('gyroBtn').setAttribute('aria-pressed', String(on && ok));
    toast(on && ok ? 'info' : 'info', on ? (ok ? 'حرّك جهاز iPad لتنظر حولك في البيت.' : 'لم يُسمح باستخدام حسّاس الحركة. يمكنك السحب بإصبعك.') : 'أوقفت النظر بالحركة.');
  });
  $('copyBtn').addEventListener('click', copyReport);
  $('exploreBtn').addEventListener('click', () => { $('report').classList.add('hidden'); $('certBtn').classList.remove('hidden'); world().idleSpinOn = false; });
  $('certBtn').addEventListener('click', () => { $('report').classList.remove('hidden'); $('certBtn').classList.add('hidden'); });
  $('againBtn').addEventListener('click', () => location.reload());
  syncSound();
}
const world = () => app.world;
function syncSound() {
  const m = isMuted();
  $('soundBtn').setAttribute('aria-pressed', String(m));
  $('soundBtn').setAttribute('aria-label', m ? 'تشغيل الصوت' : 'إيقاف الصوت');
  $('introSound').textContent = m ? 'الصوت: متوقّف' : 'الصوت: يعمل';
}
let lastFocus = null;
function openDialog(id) {
  $('menu').classList.add('hidden');
  lastFocus = document.activeElement;
  $(id).classList.remove('hidden');
  $(id).focus();
}
function closeDialogs() { document.querySelectorAll('.dialog').forEach(d => d.classList.add('hidden')); lastFocus?.focus?.(); }

// ------------------------------------------------------------------ feedback helpers
let toastTimer = null;
function toast(type, text, ms = 3200) {
  const t = $('toast');
  t.className = 'toast ' + type;
  t.querySelector('p').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
}
function bubble(text, {speak = true} = {}) {
  $('bubble').classList.remove('hidden');
  $('bubbleText').textContent = text;
  $('bubble').classList.remove('pop'); void $('bubble').offsetWidth; $('bubble').classList.add('pop');
  if (speak) voice.speak(text);
}
function hideBubble() { $('bubble').classList.add('hidden'); }
function say(text, {speak = true} = {}) {
  app.sayText = text;
  const p = $('pSay');
  p.textContent = text;
  const box = $('pSayBox');
  box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  if (speak) voice.speak(text);
}
function setSteps(labels, active) {
  const ol = $('pSteps'); ol.innerHTML = '';
  labels.forEach((l, i) => {
    const li = el('li', i < active ? 'done' : i === active ? 'active' : '', `<i>${i < active ? '✓' : AR(i + 1)}</i><span>${l}</span>`);
    ol.append(li);
  });
}
function body(node) { const b = $('pBody'); b.innerHTML = ''; if (typeof node === 'string') b.innerHTML = node; else if (node) b.append(node); b.scrollTop = 0; }
function actions(list = []) {
  const a = $('pActions'); a.innerHTML = '';
  for (const it of list) {
    const b = el('button', 'btn ' + (it.cls || (it.primary ? 'btn-primary' : 'btn-secondary')), it.label);
    b.type = 'button';
    if (it.disabled) b.disabled = true;
    b.addEventListener('click', () => { if (b.disabled) return; unlockAudio(); sfx.tap(); it.onClick?.(b); });
    a.append(b);
    it.el = b;
  }
  return list;
}
const next = (label = 'التالي') => new Promise(res => actions([{label: label + ' <span aria-hidden="true">←</span>', primary: true, onClick: res}]));

function record(room, skill, kind, ok) { app.records.push({room, skill, kind, ok}); }

// Multiple choice that waits for the correct answer; wrong answers give targeted feedback.
function choice(def, room, {shuffle = true, extra = null} = {}) {
  return new Promise(resolve => {
    const opts = shuffle ? shuffled(def.options) : def.options;
    const wrap = el('div', 'q');
    if (def.kind === 'reason') wrap.append(el('span', 'why-chip', 'لماذا؟ · أبرّر قراري'));
    wrap.append(el('p', 'q-prompt', def.prompt));
    if (extra) wrap.append(extra);
    const list = el('div', 'q-opts');
    const fb = el('p', 'fb hidden');
    fb.setAttribute('role', 'status');
    let attempts = 0;
    opts.forEach(o => {
      const b = el('button', 'opt', `<span class="opt-mark" aria-hidden="true"></span><span class="opt-t">${o.t}</span>`);
      b.type = 'button';
      b.addEventListener('click', () => {
        if (b.disabled || wrap.dataset.done) return;
        unlockAudio();
        attempts++;
        if (o.ok) {
          wrap.dataset.done = '1';
          b.classList.add('ok');
          list.querySelectorAll('button').forEach(x => { x.disabled = true; });
          sfx.good();
          fb.className = 'fb ok'; fb.textContent = o.fb; voice.speak(o.fb);
          record(room, def.skill, def.kind, attempts === 1);
          if (attempts === 1) app.house.mascot.happy();
          next().then(() => resolve({firstTry: attempts === 1, attempts, option: o}));
        } else {
          b.classList.add('bad'); b.disabled = true;
          sfx.bad();
          fb.className = 'fb bad'; fb.textContent = o.fb; voice.speak(o.fb);
        }
      });
      list.append(b);
    });
    wrap.append(list, fb);
    body(wrap);
    actions([]);
    voice.speak(def.prompt);
  });
}

// ------------------------------------------------------------------ labels over the rooms (overview)
function buildLabels() {
  const layer = $('labels');
  app.labels = {};
  for (const id of ORDER) {
    const r = HR[id], meta = C.ROOMS[id];
    const b = el('button', 'room-label', `<span class="rl-ico" aria-hidden="true">${ICONS[id]}</span><b>${meta.name}</b><span class="rl-stars"></span><span class="rl-go">ابدأ هنا</span>`);
    b.type = 'button';
    b.dataset.room = id;
    b.style.setProperty('--rc', meta.color);
    b.addEventListener('click', () => { unlockAudio(); tryEnter(id); });
    layer.append(b);
    const l = app.world.addLabel(b, V((r.x0 + r.x1) / 2, r.y0 + 2.55, 0.1));
    l.visible = false;
    app.labels[id] = {el: b, label: l};
  }
}
function nextRoom() { return ORDER.find(id => !app.done[id]) || null; }
function unlocked(id) { return app.teacher || id === nextRoom() || app.done[id]; }
function updateLabels(show = app.phase === 'overview') {
  const nx = nextRoom();
  for (const id of ORDER) {
    const {el: b, label} = app.labels[id];
    label.visible = show;
    b.classList.toggle('is-done', !!app.done[id]);
    b.classList.toggle('is-next', id === nx);
    b.classList.toggle('is-locked', !unlocked(id));
    b.querySelector('.rl-stars').innerHTML = app.done[id] ? '★'.repeat(app.stars[id]) + '<i>' + '★'.repeat(3 - app.stars[id]) + '</i>' : '';
    b.setAttribute('aria-label', C.ROOMS[id].name + (app.done[id] ? '، مكتملة' : id === nx ? '، ابدأ هنا' : unlocked(id) ? '' : '، مقفلة'));
  }
  const bulbs = $('progress').children;
  ORDER.forEach((id, i) => { bulbs[i].classList.toggle('on', !!app.done[id]); bulbs[i].classList.toggle('now', id === app.current); });
  const total = Object.values(app.stars).reduce((a, b) => a + b, 0);
  $('starCount').querySelector('b').textContent = AR(total);
}
function tryEnter(id) {
  if (app.phase !== 'overview') return;
  if (!unlocked(id)) {
    sfx.bad();
    bubble(`هذه الغرفة ما زالت مقفلة. ابدأ أولًا بـ«${C.ROOMS[nextRoom()].name}».`);
    return;
  }
  if (app.done[id] && !app.teacher) { toast('info', `أنهيت «${C.ROOMS[id].name}». المس الغرفة التالية.`); return; }
  enterRoom(id);
}

// ------------------------------------------------------------------ tap routing
function onTap(hit, e) {
  if (app.tapHandler) { app.tapHandler(hit, e); return; }
  if (app.phase === 'overview') {
    // which room was touched?
    const hits = app.world.raycast(e, [app.house.root]);
    if (!hits.length) return;
    const p = hits[0].point;
    const id = ORDER.find(k => { const r = HR[k]; return p.x >= r.x0 - 0.1 && p.x <= r.x1 + 0.1 && p.y >= r.y0 - 0.2 && p.y <= r.y0 + 3.2; });
    if (id) tryEnter(id);
  } else if (app.phase === 'finale-ready' && hit?.id === 'mainPanel') app.finaleGo?.();
}
function waitTap(filter) {
  return new Promise(res => { app.tapHandler = (hit, e) => { if (hit && filter(hit.id)) { app.tapHandler = null; res(hit); } }; });
}

// ------------------------------------------------------------------ start
async function start() {
  if (app.phase !== 'intro') return;
  unlockAudio();
  app.name = $('nameInput').value.trim().slice(0, 20);
  app.phase = 'entering';
  app.startedAt = Date.now();
  sfx.whoosh();
  ambience(true);
  $('intro').classList.add('leaving');
  setTimeout(() => $('intro').classList.add('hidden'), 600);
  $('hud').classList.remove('hidden');
  const w = app.world;
  w.idleSpinOn = false;
  applyInsets();
  await w.setView(OVERVIEW, {duration: 2200, limits: OVERVIEW_LIMITS});
  goOverview({first: true});
}

async function goOverview({first = false} = {}) {
  app.phase = 'overview'; app.current = null; app.tapHandler = null; app.world.dragHandler = null;
  $('panel').classList.add('hidden');
  applyInsets();
  app.house.showPlannedWires(!app.wiresHidden);
  app.house.focusRoom(null);
  const nx = nextRoom();
  if (!first) await app.world.setView(OVERVIEW, {duration: 1500, limits: OVERVIEW_LIMITS});
  updateLabels(true);
  const m = app.house.mascot;
  m.setLight(3);
  if (nx) {
    const r = HR[nx];
    m.moveTo(V((r.x0 + r.x1) / 2 + 1.2, r.y0 + 2.2, 0.9), 1600);
    if (first) {
      bubble(`أهلًا يا ${app.name || 'مهندسنا الصغير'}! أنا «ومضة»، شرارة صغيرة أساعد المهندسين. هذا البيت الجديد مظلم، لأنّ الكهرباء لم تصل إلى غرفه بعد. الخطوط الزرقاء مخطط الأسلاك. أضئ الغرف الخمس واحدة بعد الأخرى. ابدأ بالورشة!`);
    } else {
      const n = ORDER.filter(id => app.done[id]).length;
      bubble(`${AR(n)} من ٥ غرف مضيئة! التالي: «${C.ROOMS[nx].name}». المس الغرفة لتدخلها.`);
    }
  } else {
    hideBubble();
    startFinale();
  }
}

// ------------------------------------------------------------------ rooms
async function enterRoom(id) {
  app.phase = 'room'; app.current = id;
  hideBubble();
  updateLabels(false);
  const meta = C.ROOMS[id], room = app.rooms[id];
  $('pIcon').innerHTML = ICONS[id];
  $('pIcon').style.setProperty('--rc', meta.color);
  $('pRoom').textContent = meta.name;
  $('pTitle').textContent = meta.title;
  $('pTag').textContent = meta.tag;
  $('panel').classList.remove('hidden');
  $('panel').classList.remove('enter'); void $('panel').offsetWidth; $('panel').classList.add('enter');
  setSteps(meta.steps, -1);
  body(''); actions([]);
  applyInsets();
  app.house.showPlannedWires(false);
  app.house.focusRoom(id);
  sfx.whoosh();
  const m = app.house.mascot;
  m.moveTo(V(...meta.mascot), 1500);
  m.setLight(id === 'kitchen' ? 0.8 : 3.6);
  await app.world.setView(room.view, {duration: 1600, limits: ROOM_LIMITS});
  try {
    await SCRIPTS[id](room, meta);
  } catch (error) { console.error(error); }
  await completeRoom(id);
}

function intro(text, label = 'لنبدأ!') {
  say(text);
  body(el('div', 'story-art', ''));
  return next(label);
}

function starsFor(id) {
  const recs = app.records.filter(r => r.room === id && r.kind !== 'predict');
  if (!recs.length) return 3;
  const k = recs.filter(r => r.ok).length / recs.length;
  return k >= 0.85 ? 3 : k >= 0.5 ? 2 : 1;
}

async function completeRoom(id) {
  const meta = C.ROOMS[id];
  app.tapHandler = null; app.world.dragHandler = null;
  const stars = starsFor(id);
  app.done[id] = true; app.stars[id] = stars;
  setSteps(meta.steps, meta.steps.length);
  const done = {workshop: C.WORKSHOP.done, living: C.LIVING.done, bedroom: C.BEDROOM.done, playroom: C.PLAYROOM.done, kitchen: C.KITCHEN.done}[id];
  const card = el('div', 'done-card', `<div class="done-stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="--d:${i * 0.18}s">${STAR}</span>`).join('')}</div><p>${done}</p>`);
  body(card); actions([]);
  say(['رائع! انظر كيف أضاءت الغرفة!', 'أحسنت! وصلت الكهرباء إلى الغرفة.', 'مدهش! غرفة أخرى مضيئة.'][ORDER.indexOf(id) % 3] + ' ' + done);
  const lamp = app.house.lamps[id];
  if (!app.house.wires[id].powered) { sfx.pulse(); await app.house.powerWire(id, 1300); }
  if (!lamp.on) { sfx.lampOn(); await lamp.set(true); }
  sfx.roomDone();
  app.house.mascot.happy();
  for (let i = 0; i < stars; i++) setTimeout(() => sfx.star(), 250 + i * 180);
  updateLabels(false);
  const nx = nextRoom();
  await next(nx ? `التالي: ${C.ROOMS[nx].name}` : 'إلى المفتاح الرئيسي');
  await goOverview();
  // after a short look at the house, go straight into the next room
  if (nextRoom() && !app.teacher) {
    await wait(1300);
    if (app.phase === 'overview') enterRoom(nextRoom());
  }
}

// ================================================================== room scripts
const SCRIPTS = {
  // ---------------- 1. workshop: predict → test → conclude → justify
  async workshop(R, meta) {
    const W = C.WORKSHOP;
    await intro(W.intro);
    // predict
    setSteps(meta.steps, 0);
    say(W.predict);
    const grid = el('div', 'pred-grid');
    const pred = {};
    const go = actions([{label: 'سجّلت توقّعاتي <span aria-hidden="true">←</span>', primary: true, disabled: true}])[0];
    for (const id of C.MAT_ORDER) {
      const mat = C.MATERIALS[id];
      const card = el('div', 'pred-card', `<span class="mi">${MAT_ICONS[id]}</span><b>${mat.name}</b><div class="pred-btns"><button type="button" data-v="1">يوصل <i>⚡</i></button><button type="button" data-v="0">لا يوصل</button></div>`);
      card.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        unlockAudio(); sfx.select();
        pred[id] = b.dataset.v === '1';
        card.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
        card.classList.add('answered');
        if (Object.keys(pred).length === C.MAT_ORDER.length) go.el.disabled = false;
      }));
      grid.append(card);
    }
    body(grid);
    await new Promise(res => { go.onClick = res; });
    app.predictions = pred;
    // test
    setSteps(meta.steps, 1);
    say(W.test);
    const list = el('div', 'test-list');
    const rows = {};
    for (const id of C.MAT_ORDER) {
      const mat = C.MATERIALS[id];
      const row = el('button', 'test-row', `<span class="mi">${MAT_ICONS[id]}</span><span class="tr-name"><b>${mat.name}</b><small>${mat.made}</small></span><span class="tr-pred">توقّعي: ${pred[id] ? 'يوصل' : 'لا يوصل'}</span><span class="tr-res">جرّبه</span>`);
      row.type = 'button';
      rows[id] = row; list.append(row);
    }
    const sum = el('p', 'test-sum', 'جرّب المواد الستّ كلها.');
    body(el('div', '', '')); $('pBody').append(list, sum);
    actions([]);
    const tested = new Set();
    let busy = false;
    const runTest = async id => {
      if (busy || tested.has(id)) return;
      busy = true; tested.add(id);
      Object.values(rows).forEach(r => { r.disabled = true; });
      rows[id].classList.add('testing');
      R.showRings([], false);
      const res = await R.test(id);
      const mat = C.MATERIALS[id];
      const match = res === pred[id];
      if (match) app.predOk++;
      record('workshop', 'P', 'predict', match);
      rows[id].classList.remove('testing'); rows[id].classList.add(res ? 'is-yes' : 'is-no', match ? 'match' : 'miss');
      rows[id].querySelector('.tr-res').innerHTML = (res ? 'موصل ⚡' : 'عازل') + `<i>${match ? '✓ توقّعك صحيح' : 'مفاجأة!'}</i>`;
      say(mat.say + (match ? ' توقّعك صحيح.' : ' كان توقّعك مختلفًا، وهكذا يتعلّم العلماء من التجربة.'));
      busy = false;
      Object.entries(rows).forEach(([k, r]) => { r.disabled = tested.has(k); });
      R.showRings(C.MAT_ORDER.filter(k => !tested.has(k)));
      sum.textContent = tested.size < 6 ? `جرّبت ${AR(tested.size)} من ٦ مواد.` : `انتهت التجربة! توقّعت ${AR(app.predOk)} من ٦ توقّعات صحيحة.`;
    };
    Object.entries(rows).forEach(([id, r]) => r.addEventListener('click', () => { unlockAudio(); runTest(id); }));
    R.showRings(C.MAT_ORDER);
    app.tapHandler = hit => { if (hit?.id?.startsWith('mat:')) runTest(hit.id.slice(4)); };
    await new Promise(res => { const t = setInterval(() => { if (tested.size === 6 && !busy) { clearInterval(t); res(); } }, 200); });
    app.tapHandler = null;
    R.showRings([], false);
    // results table: conductors vs insulators
    const table = el('div', 'sort-table', `<div class="col yes"><h4>موادّ موصلة ⚡</h4>${C.MAT_ORDER.filter(k => C.MATERIALS[k].conductor).map(k => `<span>${MAT_ICONS[k]}${C.MATERIALS[k].name}</span>`).join('')}</div><div class="col no"><h4>موادّ عازلة</h4>${C.MAT_ORDER.filter(k => !C.MATERIALS[k].conductor).map(k => `<span>${MAT_ICONS[k]}${C.MATERIALS[k].name}</span>`).join('')}</div>`);
    body(table);
    say(`صنّفت المواد إلى موصلة وعازلة. توقّعت ${AR(app.predOk)} من ٦ توقّعات صحيحة. الآن، ما القاعدة؟`);
    await next('أستنتج القاعدة');
    setSteps(meta.steps, 2);
    await choice(W.rule, 'workshop');
    setSteps(meta.steps, 3);
    await choice(W.apply, 'workshop');
    await choice(W.apply.why, 'workshop');
  },

  // ---------------- 2. living room: design → test → justify (the challenge question)
  async living(R, meta) {
    const L = C.LIVING;
    await intro(L.intro);
    setSteps(meta.steps, 0);
    R.showHolo(true);
    let core = null, cover = null, firstTest = true, coreFirstOk = false, coverFirstOk = false;
    while (true) {
      setSteps(meta.steps, 0);
      say('اختر مادة اللبّ ومادة الغلاف. انظر إلى نموذج السلك فوق الطاولة يتغيّر مع اختيارك.', {speak: !firstTest ? false : true});
      const ui = el('div', 'design');
      const mkGroup = (title, list, part, cur, onPick) => {
        const g = el('div', 'seg-group', `<h4>${title}</h4>`);
        const row = el('div', 'seg');
        list.forEach(o => {
          const b = el('button', 'seg-btn' + (o.id === cur ? ' sel' : ''), `<i class="sw" style="${o.sw === 'none' ? 'background:repeating-linear-gradient(45deg,#33415a 0 4px,#1a2438 4px 8px)' : 'background:' + o.sw}"></i>${o.t}`);
          b.type = 'button';
          b.addEventListener('click', () => { unlockAudio(); sfx.select(); row.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); onPick(o.id); R.highlight(part); });
          row.append(b);
        });
        g.append(row);
        return g;
      };
      ui.append(mkGroup('١ · اللبّ (داخل السلك)', L.cores, 'core', core, v => { core = v; R.setDesign(core || 'copper', cover || 'plastic'); check(); }));
      ui.append(mkGroup('٢ · الغلاف (خارج السلك)', L.covers, 'cover', cover, v => { cover = v; R.setDesign(core || 'copper', cover || 'plastic'); check(); }));
      body(ui);
      const [go] = actions([{label: 'اختبر تصميمي <span aria-hidden="true">⚡</span>', primary: true, disabled: !(core && cover)}]);
      function check() { go.el.disabled = !(core && cover); }
      await new Promise(res => { go.onClick = res; });
      R.highlight(null);
      setSteps(meta.steps, 1);
      body(el('div', 'testing-card', '<span class="spinner" aria-hidden="true"></span><p>يُركَّب السلك ويُختبَر…</p>'));
      actions([]);
      say('نركّب السلك، ثم نختبره: هل يضيء المصباح؟ وهل لمسه آمن؟', {speak: true});
      const res = await R.test(core, cover);
      const verdict = L.result(core, cover);
      if (firstTest) { coreFirstOk = core === 'copper'; coverFirstOk = cover === 'plastic'; firstTest = false; }
      body(el('div', 'checks', `<div class="check ${res.lights ? 'ok' : 'bad'}"><i>${res.lights ? '✓' : '✗'}</i><span>هل يضيء المصباح؟</span></div><div class="check ${res.lights ? (res.safe ? 'ok' : 'bad') : 'na'}"><i>${res.lights ? (res.safe ? '✓' : '✗') : '–'}</i><span>هل لمس السلك آمن؟</span></div><p class="fb ${verdict.ok ? 'ok' : 'bad'}">${verdict.text}</p>`));
      say(verdict.text);
      if (verdict.ok) { sfx.good(); app.house.mascot.happy(); await next('أبرّر تصميمي'); break; }
      await next('أعدّل التصميم');
      await R.reset();
    }
    record('living', 'S1', 'concept', coreFirstOk);
    record('living', 'S3', 'concept', coverFirstOk);
    setSteps(meta.steps, 2);
    await choice(L.why, 'living');
    R.finish();
  },

  // ---------------- 3. bedroom: analyse where the switch goes → test → justify → switch materials
  async bedroom(R, meta) {
    const B = C.BEDROOM;
    await intro(B.intro, 'أحلّل المسار');
    let firstPick = null, powered = false;
    R.showLoop(true);
    const schematic = slot => `
      <svg class="schem" viewBox="0 0 300 150" role="img" aria-label="مخطط دائرة غرفة النوم: مسار مغلق فيه المصباح والموضعان أ و ب، وسلك منفصل فيه الموضع ج">
        <path class="s-loop" d="M40 30 H240 V110 H40 Z"/>
        <path class="s-stub" d="M268 130 H215"/>
        <g class="s-lamp"><circle cx="240" cy="70" r="16"/><path d="M230 60 L250 80 M250 60 L230 80"/></g>
        <text x="240" y="102" class="s-t c">المصباح</text>
        <g class="s-src"><rect x="12" y="56" width="56" height="28" rx="6"/><text x="40" y="74" class="s-t c">الكهرباء</text></g>
        ${['A', 'B', 'C'].map(k => { const p = {A: [110, 110], B: [140, 30], C: [205, 130]}[k]; return `<g class="s-slot ${slot === k ? 'sel' : ''}"><circle cx="${p[0]}" cy="${p[1]}" r="13"/><text x="${p[0]}" y="${p[1] + 5}" class="s-t c">${{A: 'أ', B: 'ب', C: 'ج'}[k]}</text></g>`; }).join('')}
      </svg>`;
    while (true) {
      setSteps(meta.steps, 0);
      R.showSlots(true);
      const wrap = el('div', 'slot-ui');
      wrap.innerHTML = `<p class="q-prompt">أين تضع المفتاح ليتحكّم في المصباح؟</p>${schematic(null)}`;
      const opts = el('div', 'q-opts');
      const pick = new Promise(res => {
        for (const k of ['A', 'B', 'C']) {
          const b = el('button', 'opt', `<span class="slot-k">${{A: 'أ', B: 'ب', C: 'ج'}[k]}</span><span class="opt-t">${B.slots[k].t}</span>`);
          b.type = 'button';
          b.addEventListener('click', () => { unlockAudio(); sfx.select(); res(k); });
          opts.append(b);
        }
        app.tapHandler = hit => { if (hit?.id?.startsWith('slot:')) { sfx.select(); res(hit.id.slice(5)); } };
      });
      wrap.append(opts);
      body(wrap); actions([]);
      const slot = await pick;
      app.tapHandler = null;
      if (!firstPick) firstPick = slot;
      R.showSlots(false);
      body(`<div class="slot-ui">${schematic(slot)}<p class="fb info">ركّبتَ المفتاح في الموضع «${{A: 'أ', B: 'ب', C: 'ج'}[slot]}»: ${B.slots[slot].t}.</p></div>`);
      await R.place(slot);
      setSteps(meta.steps, 1);
      if (!powered) { sfx.pulse(); await app.house.powerWire('bedroom', 1300); powered = true; }
      await R.powerOn();
      say(B.tryIt);
      // wait for the learner to use the switch
      let toggles = 0, resolveDone;
      const doneP = new Promise(r => { resolveDone = r; });
      const onToggle = async () => {
        const on = await R.toggle();
        toggles++;
        if (slot === 'A') {
          if (toggles === 1) say(on ? 'أضاء المصباح! الآن افتح المفتاح لتطفئه.' : 'المس المفتاح مرة أخرى.');
          else if (!on) resolveDone();
        } else resolveDone();
      };
      const [btn] = actions([{label: 'اضغط المفتاح', cls: 'btn-secondary', onClick: onToggle}]);
      app.tapHandler = hit => { if (hit?.id === 'switch') onToggle(); };
      await doneP;
      app.tapHandler = null;
      say(B.fb[slot]);
      const fbBox = el('p', 'fb ' + (slot === 'A' ? 'ok' : 'bad'), B.fb[slot]);
      $('pBody').querySelector('.fb')?.replaceWith(fbBox);
      if (slot === 'A') { sfx.good(); app.house.mascot.happy(); await next('أبرّر'); break; }
      slot === 'B' ? sfx.near() : sfx.bad();
      await next('أختار مكانًا آخر');
      await R.unpower();
      R.hidePlaced();
    }
    record('bedroom', 'A', 'concept', firstPick === 'A');
    setSteps(meta.steps, 2);
    await choice(B.why, 'bedroom');
    setSteps(meta.steps, 3);
    const r1 = await choiceWithLook(B.cover, 'bedroom', o => R.setSwitchLook(o.id, null));
    R.setSwitchLook('plastic', null);
    R.showContact(true);
    await choiceWithLook(B.contact, 'bedroom', o => R.setSwitchLook('plastic', o.id));
    R.showContact(false);
    R.setSwitchLook('plastic', 'copper');
    // the learner lights the room
    say(B.final);
    body(el('div', 'big-hint', '<span class="tap-ico" aria-hidden="true"></span><p>المس المفتاح في الغرفة</p>'));
    await new Promise(res => {
      const go = async () => { const on = await R.toggle(); if (on) { app.tapHandler = null; res(); } };
      actions([{label: 'اضغط المفتاح', primary: true, onClick: go}]);
      app.tapHandler = hit => { if (hit?.id === 'switch') go(); };
    });
  },

  // ---------------- 4. playroom: rub the balloon → observe → conclude → classify
  async playroom(R, meta) {
    const P = C.PLAYROOM;
    await intro(P.intro);
    setSteps(meta.steps, 0);
    await R.moveBalloonToHair();
    say(P.rub);
    const meter = el('div', 'charge', '<div class="charge-top"><b>شحنة البالون</b><span>٠٪</span></div><div class="bar"><i></i></div><p class="charge-tip">ضع إصبعك على البالون، وحرّكه يمينًا ويسارًا.</p>');
    body(meter);
    const setMeter = c => { meter.querySelector('i').style.width = Math.round(c * 100) + '%'; meter.querySelector('span').textContent = AR(Math.round(c * 100)) + '٪'; };
    actions([{label: 'ادلكه لي', cls: 'btn-ghost', onClick: b => { b.disabled = true; app.world.dragHandler = null; R.autoRub(); }}]);
    R.showBalloonHint(true);
    app.world.dragHandler = R.rubHandler(c => { setMeter(c); R.showBalloonHint(false); });
    const poll = setInterval(() => setMeter(R.charge), 150);
    await R.waitCharged();
    clearInterval(poll); setMeter(1);
    app.world.dragHandler = null;
    R.showBalloonHint(false);
    sfx.milestone();
    say(P.charged);
    await next();
    setSteps(meta.steps, 1);
    say(P.paper);
    body(el('div', 'big-hint', '<span class="tap-ico" aria-hidden="true"></span><p>المس الطاولة الصفراء</p>'));
    R.showPaperHint(true);
    await new Promise(res => {
      actions([{label: 'قرّب البالون من الورق', cls: 'btn-secondary', onClick: res}]);
      app.tapHandler = hit => { if (hit?.id === 'paper' || hit?.id === 'balloon') res(); };
    });
    app.tapHandler = null; actions([]);
    R.showPaperHint(false);
    await R.balloonToPaper();
    say(P.attracted);
    body(`<div class="obs"><div><b>كهرباء ساكنة</b><p>تتجمّع على سطح البالون وتبقى في مكانها.</p></div><div><b>كهرباء متحركة (تيار)</b><p>تسري في مسار مغلق من الأسلاك.</p></div></div>`);
    await next('أستنتج');
    setSteps(meta.steps, 2);
    await choice(P.decide, 'playroom', {shuffle: false});
    await choice(P.decide.why, 'playroom');
    setSteps(meta.steps, 3);
    say(P.classify.prompt);
    const box = el('div', 'classify');
    let left = P.classify.cards.length;
    const all = new Promise(res => {
      shuffled(P.classify.cards).forEach(c => {
        const card = el('div', 'cls-card', `<p>${c.t}</p><div class="cls-btns"><button type="button" data-a="static">ساكنة</button><button type="button" data-a="current">متحركة</button></div><small class="fb hidden"></small>`);
        let tries = 0;
        card.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
          if (card.dataset.done) return;
          unlockAudio(); tries++;
          const fb = card.querySelector('small');
          if (b.dataset.a === c.a) {
            card.dataset.done = '1'; card.classList.add('ok'); b.classList.add('ok');
            card.querySelectorAll('button').forEach(x => { x.disabled = true; });
            fb.className = 'fb ok'; fb.textContent = c.fb; sfx.good(); voice.speak(c.fb);
            record('playroom', 'S2', 'concept', tries === 1);
            if (--left === 0) setTimeout(res, 900);
          } else {
            b.classList.add('bad'); b.disabled = true; sfx.bad();
            fb.className = 'fb bad'; fb.textContent = 'فكّر مرة أخرى: هل تتجمّع الكهرباء في مكانها، أم تسري في مسار مغلق؟'; voice.speak(fb.textContent);
          }
        }));
        box.append(card);
      });
    });
    body(box); actions([]);
    await all;
    await next();
  },

  // ---------------- 5. kitchen: search with the flashlight → explain each hazard → decide
  async kitchen(R, meta) {
    const K = C.KITCHEN;
    await intro(K.intro, 'أشعل المصباح اليدوي');
    R.setTorch(true);
    app.world.dragHandler = R.torchHandler();
    setSteps(meta.steps, 0);
    const found = new Set();
    const rules = [];
    const board = () => {
      const w = el('div', 'hz-board');
      w.innerHTML = `<p class="q-prompt">ابحث عن الأخطار الأربعة، والمس كل خطر تجده.</p><div class="hz-slots">${K.hazardOrder.map(k => `<span class="hz ${found.has(k) ? 'on' : ''}">${found.has(k) ? '⚠ ' + K.hazards[k].name : '؟'}</span>`).join('')}</div>${rules.length ? `<h4>قواعد السلامة التي جمعتها</h4><ol class="rules">${rules.map(r => `<li>${r}</li>`).join('')}</ol>` : ''}`;
      body(w);
      actions([{label: 'تلميح', cls: 'btn-ghost', onClick: hint}]);
    };
    const hint = () => {
      const k = K.hazardOrder.find(x => !found.has(x));
      if (!k) return;
      const it = R.items[k];
      R.aimAt(it.group.getWorldPosition(new THREE.Vector3()));
      it.halo.visible = true;
      setTimeout(() => { if (!found.has(k)) it.halo.visible = false; }, 1600);
      say('وجّهتُ الضوء إلى مكان فيه خطر. المسه!');
    };
    say('حرّك إصبعك لتوجّه ضوء المصباح، والمس الخطر عندما تراه.', {speak: false});
    board();
    while (found.size < K.hazardOrder.length) {
      const hit = await waitTap(id => id.startsWith('hz:'));
      const key = hit.id.slice(3);
      const it = R.items[key];
      R.aimAt(it.group.getWorldPosition(new THREE.Vector3()));
      if (it.kind === 'safe') {
        if (!it.found) R.mark(key);
        sfx.near();
        toast('ok', K.safe[key]); say(K.safe[key]);
        continue;
      }
      if (found.has(key)) { toast('info', 'وجدت هذا الخطر من قبل. ابحث عن غيره!'); continue; }
      found.add(key);
      R.mark(key);
      sfx.alarm(); sfx.found();
      setSteps(meta.steps, 1);
      const hz = K.hazards[key];
      say(`وجدت خطرًا: ${hz.name}!`, {speak: false});
      await choice(hz, 'kitchen');
      rules.push(hz.rule);
      toast('ok', 'قاعدة سلامة: ' + hz.rule, 4200);
      voice.speak('قاعدة السلامة: ' + hz.rule);
      setSteps(meta.steps, 0);
      board();
      if (found.size < K.hazardOrder.length) say(`بقي ${AR(K.hazardOrder.length - found.size)} ${K.hazardOrder.length - found.size > 2 ? 'أخطار' : found.size === 3 ? 'خطر واحد' : 'خطران'}. تابع البحث!`);
    }
    app.world.dragHandler = null;
    setSteps(meta.steps, 2);
    await choice(K.best, 'kitchen');
    R.setTorch(false);
    R.clearMarks();
    say('أحسنت يا مفتّش السلامة! هذه قواعدك الذهبية.');
    body(`<div class="hz-board"><h4>قواعد السلامة الكهربائية</h4><ol class="rules">${rules.map(r => `<li>${r}</li>`).join('')}<li>نستخدم في التجارب بطاريات تعليمية منخفضة الجهد فقط.</li></ol></div>`);
    await next('أضئ المطبخ');
  },
};

// choice() that previews each picked option on the 3D model first
async function choiceWithLook(def, room, look) {
  const p = choice(def, room);
  // decorate option buttons to update the 3D look on press
  const opts = [...$('pBody').querySelectorAll('.opt')];
  opts.forEach(b => b.addEventListener('click', () => {
    const t = b.querySelector('.opt-t').textContent;
    const o = def.options.find(x => x.t === t);
    if (o) look(o);
  }, {capture: true}));
  return p;
}

// ------------------------------------------------------------------ finale
async function startFinale() {
  app.phase = 'finale';
  updateLabels(false);
  const w = app.world, h = app.house;
  $('bubble').classList.add('top');
  bubble(C.FINALE.ready);
  h.mascot.moveTo(V(9.0, 3.1, -0.6), 1800);
  await w.setView({target: V(6.6, 2.6, -2.0), fit: [9.5, 6.4], yaw: 0.8, pitch: 0.14}, {duration: 2000, limits: {yaw: 0.35, pitchMin: 0, pitchMax: 0.5, zoomMin: 0.7, zoomMax: 1.2}});
  $('finaleUI').classList.remove('hidden');
  app.phase = 'finale-ready';
  await new Promise(res => { app.finaleGo = res; $('finaleBtn').onclick = () => { unlockAudio(); res(); }; });
  app.finaleGo = null;
  app.phase = 'finale-run';
  $('finaleUI').classList.add('hidden');
  hideBubble();
  // countdown
  const cd = $('countdown');
  cd.classList.remove('hidden');
  for (const n of ['٣', '٢', '١']) {
    cd.textContent = n; cd.classList.remove('beat'); void cd.offsetWidth; cd.classList.add('beat');
    sfx.tick(); voice.speak({'٣': 'ثلاثة', '٢': 'اثنان', '١': 'واحد'}[n]);
    await wait(900);
  }
  cd.classList.add('hidden');
  sfx.lever(); sfx.powerUp();
  ambience(false);
  h.fireworks.onBurst = () => sfx.firework();
  const fly = w.setView({target: V(0, 5.6, -2.4), fit: [25, 17], yaw: 0.2, pitch: 0.16}, {duration: 3200, limits: OVERVIEW_LIMITS});
  await h.finale(step => { if (step === 'room') sfx.lampOn(); if (step === 'outside') sfx.win(); });
  await fly;
  h.mascot.moveTo(V(0, 9.6, 1.5), 1800);
  h.mascot.happy();
  app.finishedAt = Date.now();
  bubble(C.FINALE.lit(app.name));
  confetti();
  w.idleSpinOn = true;
  await wait(4200);
  hideBubble();
  showReport();
}

// ------------------------------------------------------------------ report (the engineer's certificate)
function skillStats() {
  const out = {};
  for (const k of Object.keys(C.SKILLS)) {
    const recs = app.records.filter(r => r.skill === k);
    const ok = recs.filter(r => r.ok).length;
    out[k] = {ok, n: recs.length, pct: recs.length ? Math.round(ok / recs.length * 100) : 0};
  }
  return out;
}
const level = pct => pct >= 80 ? ['متقن', 'lv-3'] : pct >= 50 ? ['جيد', 'lv-2'] : ['يحتاج مراجعة', 'lv-1'];
function fmtTime(ms) { const s = Math.max(0, Math.round(ms / 1000)); return `${AR(Math.floor(s / 60))}:${AR(String(s % 60).padStart(2, '0'))}`; }

function showReport() {
  const total = Object.values(app.stars).reduce((a, b) => a + b, 0);
  $('rName').textContent = app.name || 'المهندس الصغير';
  $('rDate').textContent = AR(new Date().toLocaleDateString('ar-u-ca-gregory', {year: 'numeric', month: 'long', day: 'numeric'}));
  $('rStars').textContent = AR(total);
  $('rTime').textContent = fmtTime((app.finishedAt || Date.now()) - app.startedAt);
  $('rPred').textContent = `${AR(app.predOk)} من ٦`;
  $('rRooms').innerHTML = ORDER.map(id => `<li style="--rc:${C.ROOMS[id].color}"><span class="ri">${ICONS[id]}</span><b>${C.ROOMS[id].name}</b><small>${C.ROOMS[id].title}</small><span class="rs">${'★'.repeat(app.stars[id] || 0)}<i>${'★'.repeat(3 - (app.stars[id] || 0))}</i></span></li>`).join('');
  const st = skillStats();
  $('rSkills').innerHTML = Object.entries(C.SKILLS).map(([k, s]) => {
    const v = st[k]; const [lv, cls] = level(v.pct);
    return `<li class="${cls}"><span class="sk-code">${s.code}</span><span class="sk-name">${s.name}</span><span class="sk-bar"><i style="width:${Math.max(6, v.pct)}%"></i></span><span class="sk-lv">${lv}</span></li>`;
  }).join('');
  $('rGolden').innerHTML = C.GOLDEN.map(g => `<li>${g}</li>`).join('');
  const weak = Object.entries(st).filter(([, v]) => v.n && v.pct < 50).map(([k]) => C.SKILLS[k].name);
  $('rNext').textContent = (weak.length ? `راجع مع معلّمك: ${weak.join('، ')}. ` : 'أداء رائع في كل المهارات! ') + 'التالي: أجب عن أسئلة «تقييم المسار الثالث» في الكتاب، ثم انتقل إلى واجهة الهدف التعليمي.';
  $('report').classList.remove('hidden');
  $('report').scrollTop = 0;
  sfx.win();
}

function reportText() {
  const st = skillStats();
  const total = Object.values(app.stars).reduce((a, b) => a + b, 0);
  return [
    'تقرير «المهندس الصغير» – المسار الثالث (المستوى المرتفع)',
    `الاسم: ${app.name || '—'}`,
    `التاريخ: ${new Date().toLocaleDateString('ar')}`,
    `النجوم: ${total} من 15 · الزمن: ${fmtTime((app.finishedAt || Date.now()) - app.startedAt)}`,
    `التوقّعات الصحيحة في مختبر المواد: ${app.predOk} من 6`,
    'الغرف: ' + ORDER.map(id => `${C.ROOMS[id].name} ${'★'.repeat(app.stars[id] || 0)}`).join(' | '),
    'المهارات (صحيحة من المحاولة الأولى):',
    ...Object.entries(C.SKILLS).map(([k, s]) => `• ${s.code} ${s.name}: ${st[k].ok}/${st[k].n} (${level(st[k].pct)[0]})`),
  ].join('\n');
}
async function copyReport() {
  const text = reportText();
  try { await navigator.clipboard.writeText(text); $('copyStatus').textContent = 'نُسخ التقرير. الصقه في رسالة إلى معلّمك.'; }
  catch {
    const ta = el('textarea'); ta.value = text; document.body.append(ta); ta.select();
    try { document.execCommand('copy'); $('copyStatus').textContent = 'نُسخ التقرير.'; } catch { $('copyStatus').textContent = 'تعذّر النسخ. التقط صورة للشاشة.'; }
    ta.remove();
  }
}

// ------------------------------------------------------------------ confetti on the certificate
function confetti() {
  const c = $('confetti'), g = c.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; g.scale(dpr, dpr);
  const cols = ['#ffd166', '#ff5d6c', '#4ff0ff', '#7cff8a', '#c38bff', '#ff9f1c'];
  const parts = Array.from({length: 160}, () => ({x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, r: Math.random() * 6, s: 5 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)], w: Math.random() * 0.2}));
  let t0 = performance.now();
  const frame = now => {
    const t = (now - t0) / 1000;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.r += p.w;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - t / 6); g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
    }
    if (t < 6) requestAnimationFrame(frame); else g.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(frame);
}

// debug/test hooks
Object.assign(window.__p3, {enterRoom, goOverview, startFinale, showReport, tapId: id => app.tapHandler?.({id}, {}), get phase() { return app.phase; }});
