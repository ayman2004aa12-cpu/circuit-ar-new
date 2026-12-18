// «أين الخلل؟» — app controller: flow, input, feedback, report.
import * as THREE from '../vendor/three/three.module.js';
import {Circuit, BOARD_W, BOARD_D, BOARD_T} from './circuit.js';
import {ViewerStage, ARStage} from './stage.js';
import * as C from './cases.js?v=20261218';
import {sfx, voice, unlockAudio, setMuted, isMuted} from './audio.js?v=20261218';
import {updateTweens, tween, wait, ease} from './tween.js';
import {QR_SVG} from './qr.js';

const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const SKILL = Object.fromEntries(C.SKILLS.map(s => [s.id, s]));
const KIND_ICON = {switch: 'المفتاح', gap: 'السلك', lamp: 'المصباح', pole: 'البطارية', source: 'المصدر', double: 'خللان'};

const app = {
  circuit: null, stage: null, mode: null, loadXR: null, xrReady: false, canAR: false,
  names: ['', ''],
  phase: 'intro', step: null,
  queue: [], index: -1, current: null, remaining: [], fixing: null,
  record: null, records: [], stars: 0, startedAt: 0, warmDone: false,
  rng: C.makeRng(Date.now() % 100000),
  busy: false, selection: null, markers: {}, hintTimer: null, practiceAdded: false,
  pointers: new Map(), tracing: false, lastTraceSound: 0,
  instrSpeech: '',
};
window.__p2 = Object.assign(window.__p2 || {}, {app});

// ------------------------------------------------------------------ init
export async function init({loadXR}) {
  app.loadXR = loadXR;
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const touch = navigator.maxTouchPoints > 1 || matchMedia('(pointer:coarse)').matches;
  app.canAR = (iOS || android) && touch && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
  if (new URLSearchParams(location.search).has('forceAR')) app.canAR = true;

  // Like CircuitAR: listening early lets the browser start its motion sensors before the engine asks for them.
  window.addEventListener('deviceorientation', () => {}, {passive: true});
  window.addEventListener('devicemotion', () => {}, {passive: true});
  app.circuit = new Circuit();
  app.circuit.setState(C.healthyState());

  $('qrBox').innerHTML = QR_SVG;
  $('start3D').disabled = false;
  $('start3D').addEventListener('click', () => start3D());
  if (app.canAR) {
    $('startAR').disabled = true;
    $('loadStatus').textContent = 'جارٍ تحميل محرك الواقع المعزّز…';
    $('start3D').classList.replace('btn-secondary', 'btn-secondary');
    loadXR().then(() => {
      app.xrReady = true;
      $('startAR').disabled = false;
      $('loadStatus').textContent = 'جاهز! ستطلب الصفحة إذن الكاميرا والحركة.';
    }).catch(error => {
      $('loadStatus').textContent = (error?.message || 'تعذّر تحميل محرك الواقع المعزّز.') + ' يمكنك اللعب بالعرض ثلاثي الأبعاد.';
    });
    $('startAR').addEventListener('click', () => startAR());
  } else {
    $('startAR').disabled = true;
    $('startAR').querySelector('span').textContent = 'الواقع المعزّز على iPad';
    $('desktopAR').classList.remove('hidden');
    $('start3D').classList.replace('btn-secondary', 'btn-primary');
    $('startAR').classList.replace('btn-primary', 'btn-secondary');
    $('loadStatus').textContent = 'جاهز للعرض ثلاثي الأبعاد على هذا الجهاز.';
  }
  bindUi();
}

function bindUi() {
  const toggleSound = () => {
    setMuted(!isMuted());
    const m = isMuted();
    $('soundBtn').setAttribute('aria-pressed', String(m));
    $('soundBtn').setAttribute('aria-label', m ? 'تشغيل الصوت' : 'إيقاف الصوت');
    $('introSound').textContent = m ? 'الصوت: متوقّف' : 'الصوت: يعمل';
    $('introSound').setAttribute('aria-pressed', String(m));
  };
  $('soundBtn').addEventListener('click', toggleSound);
  $('introSound').addEventListener('click', toggleSound);
  $('speakBtn').addEventListener('click', () => { unlockAudio(); voice.speak(app.instrSpeech || $('cardInstr').textContent); });
  $('menuBtn').addEventListener('click', e => { e.stopPropagation(); toggleMenu(); });
  document.addEventListener('click', e => { if (!$('menu').contains(e.target) && e.target !== $('menuBtn')) toggleMenu(false); });
  $('menuHelp').addEventListener('click', () => { toggleMenu(false); openDialog('help'); });
  $('introHelpBtn').addEventListener('click', () => openDialog('help'));
  $('teacherBtn').addEventListener('click', () => openDialog('teacher'));
  $('menuTeacher').addEventListener('click', () => { toggleMenu(false); openDialog('teacher'); });
  $('menuRestart').addEventListener('click', () => location.reload());
  $('menuView').addEventListener('click', () => { toggleMenu(false); app.stage?.resetView?.(); });
  $('menuReplace').addEventListener('click', () => { toggleMenu(false); replaceBoard(); });
  $('menu3D').addEventListener('click', () => { toggleMenu(false); switchTo3D(); });
  document.querySelectorAll('.dialog').forEach(d => {
    d.querySelector('.dialog-close').addEventListener('click', () => closeDialog(d));
    d.addEventListener('click', e => { if (e.target === d) closeDialog(d); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.dialog:not(.hidden)').forEach(closeDialog); });
  $('placeBtn').addEventListener('click', () => placeBoard());
  $('copyBtn').addEventListener('click', copyReport);
  $('againBtn').addEventListener('click', () => location.reload());
  $('practiceBtn').addEventListener('click', startExtraPractice);
  document.addEventListener('visibilitychange', () => { if (document.hidden) voice.stop(); });
  window.addEventListener('resize', updateInsets);
}

function toggleMenu(force) {
  const open = force ?? $('menu').classList.contains('hidden');
  $('menu').classList.toggle('hidden', !open);
  $('menuBtn').setAttribute('aria-expanded', String(open));
}
let lastFocus = null;
function openDialog(id) { lastFocus = document.activeElement; const d = $(id); d.classList.remove('hidden'); d.focus(); }
function closeDialog(d) { d.classList.add('hidden'); lastFocus?.focus?.(); }

function readNames() {
  app.names = [$('name1').value.trim(), $('name2').value.trim()];
}

// ------------------------------------------------------------------ stages
function onFrame(dt, now) {
  updateTweens(now);
  app.circuit.update(dt);
}

function enterHud(mode) {
  app.mode = mode;
  document.body.classList.toggle('mode-ar', mode === 'ar');
  $('intro').classList.add('hidden');
  $('hud').classList.remove('hidden');
  bindCanvas(mode === 'ar' ? $('arCanvas') : $('viewCanvas'));
}

function start3D() {
  unlockAudio(); readNames();
  if (app.stage?.mode === 'ar') app.stage.stop();
  app.stage = new ViewerStage($('viewCanvas'), app.circuit, {onFrame});
  enterHud('3d');
  updateInsets();
  app.stage.start();
  begin();
}

function startAR() {
  if (!app.xrReady) return;
  unlockAudio(); readNames();
  $('startAR').disabled = true;
  $('loadStatus').textContent = 'اسمح بالكاميرا والحركة عندما يطلب Safari ذلك…';
  const stage = new ARStage($('arCanvas'), app.circuit, {
    onFrame,
    onReady: () => {
      enterHud('ar');
      showPlacement(true);
    },
    onSurface: found => {
      if (app.phase !== 'placing') return;
      $('placeBtn').disabled = !found;
      $('placeBtn').classList.toggle('btn-glow', found);
      $('placeText').textContent = found ? 'رائع! ظهر إطار اللوحة على الطاولة. اضغط الزر لوضعها.' : 'حرّك جهاز iPad ببطء فوق الطاولة حتى يتعرّف إليها.';
    },
    onTracking: (status) => {
      if (app.stage?.placed && status === 'LIMITED') showToast('info', 'التتبّع ضعيف: حرّك الجهاز ببطء ووجّهه نحو اللوحة.', {speak: false, ms: 2500});
    },
    onError: message => {
      stage.stop();
      app.stage = null;
      document.body.classList.remove('mode-ar');
      if (app.phase === 'intro' || app.phase === 'placing') {
        $('hud').classList.add('hidden'); $('intro').classList.remove('hidden');
        app.phase = 'intro';
        $('loadStatus').textContent = message + ' يمكنك المتابعة بالعرض ثلاثي الأبعاد.';
        $('startAR').disabled = false;
        $('start3D').classList.add('btn-glow');
      } else {
        showToast('bad', message + ' سننتقل إلى العرض ثلاثي الأبعاد.');
        switchTo3D(true);
      }
    },
  });
  app.stage = stage;
  app.phase = 'placing';
  stage.start(); // synchronous inside the tap (iOS permissions)
}

function showPlacement(on) {
  app.phase = on ? 'placing' : app.phase;
  $('placeUI').classList.toggle('hidden', !on);
  $('card').classList.toggle('hidden', on);
  if (on) { $('placeBtn').disabled = true; voice.speak('حرّك جهاز آي باد ببطء فوق الطاولة، ثم ضع لوحة المحقّق.'); }
}

function placeBoard() {
  if (!app.stage?.place()) return;
  sfx.whoosh();
  $('placeUI').classList.add('hidden');
  if (app.resumeAfterPlace) { app.phase = app.resumeAfterPlace; app.resumeAfterPlace = null; $('card').classList.remove('hidden'); return; }
  begin();
}

function replaceBoard() {
  if (app.mode !== 'ar' || !app.stage) return;
  app.resumeAfterPlace = app.phase;
  app.stage.unplace();
  showPlacement(true);
}

function switchTo3D(silent = false) {
  if (app.stage?.mode === 'ar') { try { app.stage.stop(); } catch {} }
  const resume = app.phase === 'placing' ? null : app.phase;
  app.stage = new ViewerStage($('viewCanvas'), app.circuit, {onFrame});
  app.circuit.root.visible = true;
  app.circuit.root.scale.setScalar(1);
  enterHud('3d');
  $('placeUI').classList.add('hidden');
  updateInsets();
  app.stage.start();
  if (!resume || resume === 'intro') begin();
  else { app.phase = resume; $('card').classList.remove('hidden'); }
  if (!silent) showToast('info', 'انتقلنا إلى العرض ثلاثي الأبعاد. اسحب لتدوير اللوحة.', {speak: false});
}

function updateInsets() {
  if (app.stage?.mode !== '3d') return;
  const w = innerWidth, h = innerHeight;
  const side = w >= 900 && h <= 900 && w > h;
  if (side) app.stage.setInset({right: Math.min(420, w * 0.38) + 32, bottom: 0, top: 64});
  else app.stage.setInset({right: 0, bottom: Math.min(h * 0.44, 430), top: 70});
}

// ------------------------------------------------------------------ input
function bindCanvas(canvas) {
  if (canvas.dataset.bound) return;
  canvas.dataset.bound = '1';
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture?.(e.pointerId);
    app.pointers.set(e.pointerId, {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false});
    if (app.pointers.size === 1 && app.phase === 'warmup' && app.circuit.trace) {
      if (traceHit(e.clientX, e.clientY, true)) app.tracing = true;
    }
    if (app.pointers.size === 2) { app.tracing = false; app.pinch = pinchDistance(); }
  });
  canvas.addEventListener('pointermove', e => {
    const p = app.pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 9) p.moved = true;
    if (app.pointers.size === 2) {
      const d = pinchDistance();
      if (app.pinch && d) {
        const f = d / app.pinch;
        if (app.stage?.mode === '3d') app.stage.zoomBy(f); else app.stage?.scaleBy?.(f);
      }
      app.pinch = d; return;
    }
    if (app.tracing) { traceHit(e.clientX, e.clientY, false); return; }
    if (p.moved && app.stage?.mode === '3d') app.stage.orbitBy(dx, dy);
  });
  const end = e => {
    const p = app.pointers.get(e.pointerId);
    app.pointers.delete(e.pointerId);
    if (app.pointers.size < 2) app.pinch = null;
    const wasTracing = app.tracing;
    if (app.pointers.size === 0) app.tracing = false;
    if (!p || e.type === 'pointercancel') return;
    if (!p.moved && !wasTracing && performance.now() - p.t < 800) handleTap(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (app.stage?.mode === '3d') app.stage.zoomBy(e.deltaY < 0 ? 1.08 : 1 / 1.08); }, {passive: false});
  canvas.addEventListener('dblclick', () => app.stage?.resetView?.());
}
function pinchDistance() {
  const [a, b] = [...app.pointers.values()];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : null;
}

const tmp = new THREE.Vector3();
function projector() {
  const cam = app.stage?.camera; if (!cam) return null;
  cam.updateMatrixWorld(true);
  app.circuit.content.updateMatrixWorld(true);
  const rect = (app.mode === 'ar' ? $('arCanvas') : $('viewCanvas')).getBoundingClientRect();
  const m = app.circuit.content.matrixWorld;
  const camPos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  const focal = cam.projectionMatrix.elements[5] * rect.height / 2;
  const scale = new THREE.Vector3().setFromMatrixScale(m).x;
  return local => {
    tmp.copy(local).applyMatrix4(m);
    const depth = tmp.distanceTo(camPos);
    tmp.project(cam);
    return {x: rect.left + (tmp.x + 1) / 2 * rect.width, y: rect.top + (1 - tmp.y) / 2 * rect.height, ok: tmp.z < 1 && tmp.z > -1, ppm: focal * scale / Math.max(depth, 0.01)};
  };
}
function segDist(px, py, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y, len = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - a.x) * vx + (py - a.y) * vy) / len));
  return Math.hypot(px - (a.x + t * vx), py - (a.y + t * vy));
}

function pick(x, y) {
  const project = projector(); if (!project) return null;
  const extra = app.step === 'fix' && app.fixing && ['lamp', 'pole'].includes(app.fixing.kind)
    ? {endId: `end:${app.fixing.wire}:${app.fixing.end}`} : {};
  const targets = app.circuit.targets(app.step, extra);
  let best = null;
  for (const t of targets) {
    const pts = t.pts.map(project);
    if (!pts.some(p => p.ok)) continue;
    let d = Infinity, rpx = 0;
    if (t.polyline) {
      for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(x, y, pts[i - 1], pts[i]));
      rpx = t.radius * pts[0].ppm;
    } else {
      for (const p of pts) d = Math.min(d, Math.hypot(x - p.x, y - p.y));
      rpx = t.radius * pts[0].ppm;
    }
    const eff = Math.max(0, d - rpx) - t.prio;
    if (eff < 30 && (!best || eff < best.eff)) best = {id: t.id, eff, local: t.pts[0].clone()};
  }
  if (best) return best;
  // Inside the board but not on a part.
  const cam = app.stage.camera;
  const rect = (app.mode === 'ar' ? $('arCanvas') : $('viewCanvas')).getBoundingClientRect();
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2), cam);
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  plane.applyMatrix4(app.circuit.content.matrixWorld);
  const hit = ray.ray.intersectPlane(plane, new THREE.Vector3());
  if (hit) {
    const local = app.circuit.content.worldToLocal(hit.clone());
    if (Math.abs(local.x) < BOARD_W / 2 && Math.abs(local.z) < BOARD_D / 2) return {id: 'board', local};
  }
  return null;
}
window.__p2.pick = pick;

// Screen position of a target (used by automated tests and the auto-tracer).
window.__p2.targetScreen = id => {
  const project = projector();
  const extra = app.fixing && ['lamp', 'pole'].includes(app.fixing.kind) ? {endId: `end:${app.fixing.wire}:${app.fixing.end}`} : {};
  const t = app.circuit.targets('fix', extra).find(tt => tt.id === id);
  if (!t) return null;
  const pts = t.pts.map(project);
  const p = t.polyline ? pts[Math.floor(pts.length / 2)] : pts[0];
  return {x: p.x, y: p.y};
};

function handleTap(x, y) {
  if (app.busy || !$('menu').classList.contains('hidden')) return;
  if (app.phase !== 'case') return;
  const hit = pick(x, y);
  if (app.step === 'locate') onLocateTap(hit);
  else if (app.step === 'fix') onFixTap(hit);
  else if (app.step === 'think') skipThink();
}

// ------------------------------------------------------------------ UI helpers
let toastTimer = null;
function showToast(kind, text, {speak = true, ms = 4200} = {}) {
  const t = $('toast');
  t.className = 'toast ' + kind;
  t.querySelector('p').textContent = text;
  t.classList.remove('hidden');
  void t.offsetWidth; t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), ms + text.length * 25);
  if (speak) voice.speak(text);
}
function hideToast() { clearTimeout(toastTimer); $('toast').classList.add('hidden'); }

function setTps(html) {
  const el = $('tps');
  if (!html) { el.classList.add('hidden'); return; }
  el.innerHTML = html; el.classList.remove('hidden');
}

function setSteps(active, done = []) {
  document.querySelectorAll('#steps li').forEach(li => {
    const s = li.dataset.step;
    li.classList.toggle('active', s === active);
    li.classList.toggle('done', done.includes(s));
  });
}

function setInstr(text, speech = text) {
  $('cardInstr').innerHTML = text;
  app.instrSpeech = speech.replace(/<[^>]+>/g, '');
}

function setActions(buttons) {
  const box = $('cardActions'); box.innerHTML = '';
  for (const b of buttons) {
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'btn ' + (b.cls || 'btn-secondary');
    el.innerHTML = b.html || b.label; el.id = b.id || '';
    el.addEventListener('click', () => { unlockAudio(); b.onClick(el); });
    box.appendChild(el);
  }
}

function renderDots() {
  const ol = $('caseDots'); ol.innerHTML = '';
  const warm = document.createElement('li'); warm.className = 'warm' + (app.warmDone ? ' done' : app.phase === 'warmup' ? ' current' : '');
  warm.textContent = 'تدريب'; ol.appendChild(warm);
  app.queue.forEach((q, i) => {
    const li = document.createElement('li');
    li.textContent = q.practice ? '+' : AR(i + 1);
    if (q.practice) li.classList.add('practice');
    if (i < app.index || (i === app.index && app.step === 'solved')) li.classList.add('done');
    else if (i === app.index && app.phase === 'case') li.classList.add('current');
    li.setAttribute('aria-label', `القضية ${i + 1}`);
    ol.appendChild(li);
  });
}

function updateStars(add = 0) {
  app.stars += add;
  const el = $('starCount');
  el.querySelector('b').textContent = AR(app.stars);
  if (add) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}

function flyStars(n) {
  const from = $('card').getBoundingClientRect(), to = $('starCount').getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.textContent = '★';
    s.style.cssText = `position:fixed;z-index:95;font-size:34px;color:#ffc94d;left:${from.left + from.width / 2 - 17 + (i - 1) * 40}px;top:${from.top + 30}px;transition:transform .9s cubic-bezier(.5,-0.3,.3,1),opacity .9s;pointer-events:none;text-shadow:0 0 14px rgba(255,201,77,.8)`;
    document.body.appendChild(s);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2 + (i - 1) * 40), dy = to.top - from.top - 30;
    setTimeout(() => { s.style.transform = `translate(${dx}px,${dy}px) scale(.5)`; s.style.opacity = '0.2'; }, 60 + i * 160);
    setTimeout(() => { s.remove(); updateStars(1); sfx.star(); }, 980 + i * 160);
  }
}

function setLampStatus() {
  const lit = C.evaluate(app.circuit.state).lit;
  $('lampStatus').textContent = lit ? 'المصباح مضيء' : 'المصباح مطفأ';
  return lit;
}

// ------------------------------------------------------------------ flow
function begin() {
  if (app.startedAt) return;
  app.startedAt = performance.now();
  app.queue = C.MAIN_SEQUENCE.map(kind => ({kind, practice: false}));
  app.circuit.setState(C.healthyState());
  app.circuit.setLit(true, false);
  startWarmup();
}

async function startWarmup() {
  app.phase = 'warmup'; app.step = 'trace';
  renderDots();
  const card = $('card');
  card.classList.remove('hidden'); card.classList.remove('enter'); void card.offsetWidth; card.classList.add('enter');
  $('cardTag').textContent = 'تدريب المحقّق'; $('cardTag').className = 'card-tag practice';
  $('cardSkill').textContent = 'مهارة: تتبّع طريق الكهرباء';
  $('cardTitle').textContent = 'أتتبّع طريق الكهرباء';
  $('cardStory').textContent = 'قبل التحقيق، تعلّم مهارة المحقّق الأولى. هذه دائرة سليمة مصباحها مضيء. تتبّع الطريق الذي تسلكه الكهرباء.';
  $('cardStory').classList.remove('hidden');
  $('steps').classList.add('hidden');
  $('choices').innerHTML = '';
  setInstr('ضع إصبعك على الطرف <span class="hl">الموجب (+)</span> للبطارية، واسحب على الأسلاك حتى تعود إلى الطرف <span class="hl">السالب (−)</span>.');
  setActions([
    {label: 'أرني الطريق', onClick: el => { el.disabled = true; autoTrace(); }},
    {label: 'تخطَّ التدريب', cls: 'btn-ghost', onClick: () => finishWarmup(true)},
  ]);
  await app.circuit.assemble(true);
  sfx.lampOn();
  app.circuit.setLit(true);
  app.circuit.setPartLabels(true);
  app.circuit.setupTrace();
  app.traceMilestones = new Set();
  setLampStatus();
  voice.speak('تدريب المحقّق. ' + $('cardStory').textContent + ' ' + app.instrSpeech);
}

function traceHit(x, y, starting) {
  const t = app.circuit.trace; if (!t) return false;
  const project = projector(); if (!project) return false;
  const pts = t.pts;
  const cur = t.cum.findIndex(c => c >= t.progress);
  const from = Math.max(0, cur - 12), to = Math.min(pts.length - 1, cur + (starting ? 12 : 45));
  let bestI = -1, bestD = starting ? 70 : 64;
  for (let i = from; i <= to; i++) {
    const p = project(pts[i]);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; bestI = i; }
  }
  if (bestI < 0) return false;
  advanceTrace(t.cum[bestI]);
  return true;
}

function advanceTrace(distance) {
  const t = app.circuit.trace; if (!t) return;
  app.circuit.setTraceProgress(distance);
  const now = performance.now();
  if (now - app.lastTraceSound > 70) { app.lastTraceSound = now; sfx.trace(t.progress / t.total); }
  const m = t.marks;
  const hit = (key, text) => {
    if (t.progress >= m[key] && !app.traceMilestones.has(key)) { app.traceMilestones.add(key); sfx.milestone(); showToast('info', text, {ms: 2600}); }
  };
  if (t.progress > 0.01) hit('start', 'يخرج التيار من الطرف الموجب (+) للبطارية، ويسري في السلك الأحمر.');
  hit('switch', 'المفتاح مغلق: قطعته المعدنية تلمس الطرفين، فتعبره الكهرباء.');
  hit('lampIn', 'تدخل الكهرباء المصباح من نقطة التوصيل الأولى، فتتوهّج الفتيلة…');
  hit('lampOut', '…وتخرج من نقطة التوصيل الثانية.');
  if (t.progress >= t.total - 0.004 && !app.traceMilestones.has('end')) {
    app.traceMilestones.add('end');
    app.circuit.setTraceProgress(t.total);
    finishWarmup(false);
  }
}

async function autoTrace() {
  const t = app.circuit.trace; if (!t) return;
  const start = t.progress;
  await tween(6500, k => advanceTrace(start + (t.total - start) * k), ease.linear);
}

async function finishWarmup(skipped) {
  if (app.warmDone) return;
  app.warmDone = true;
  app.tracing = false;
  if (!skipped) {
    sfx.good();
    app.circuit.burst(new THREE.Vector3(-0.097, 0.02, 0.105), 30, 0x9ff7ff);
  }
  hideToast();
  renderDots();
  const msg = 'وصلت إلى الطرف السالب (−). هذا مسار مغلق كامل، لذلك يضيء المصباح!';
  $('cardTitle').textContent = skipped ? 'جاهز للتحقيق؟' : 'أحسنت أيها المحقّق!';
  $('cardStory').classList.add('hidden');
  setInstr(skipped ? 'تذكّر: يضيء المصباح عندما يكون المسار مغلقًا كاملًا.' : msg);
  $('choices').innerHTML = `<p class="rule"><b>تذكّر:</b> يخرج التيار من الطرف الموجب (+)، ويمرّ في الأسلاك والمفتاح المغلق، ويدخل المصباح من نقطة ويخرج من الأخرى، ثم يعود إلى الطرف السالب (−).</p>`;
  setActions([{label: 'ابدأ التحقيق: القضية ١', cls: 'btn-primary', id: 'beginCases', onClick: () => { app.circuit.endTrace(); app.circuit.setPartLabels(false); nextCase(); }}]);
  voice.speak((skipped ? '' : msg + ' ') + 'تذكّر: يخرج التيار من الطرف الموجب، ويمر في الأسلاك والمفتاح المغلق، ويدخل المصباح من نقطة ويخرج من الأخرى، ثم يعود إلى الطرف السالب.');
}

function nextCase() {
  app.index++;
  if (app.index >= app.queue.length) {
    if (!app.practiceAdded) {
      app.practiceAdded = true;
      const plan = C.practicePlan(app.records);
      if (plan.length) {
        plan.forEach(kind => app.queue.push({kind, practice: true}));
        showToast('info', 'أضفنا قضية تدريبية لمهارة تحتاج تدريبًا. هيا نتدرّب!');
        loadCase();
        return;
      }
    }
    showReport();
    return;
  }
  loadCase();
}

async function loadCase() {
  const q = app.queue[app.index];
  app.phase = 'case';
  app.current = C.buildCase(q.kind, {rng: app.rng, practice: q.practice});
  app.remaining = [...app.current.faults];
  app.fixing = null; app.selection = null; app.markers = {};
  app.record = {kind: q.kind, title: app.current.title, skills: app.current.skills, wrong: 0, near: 0, whyWrong: 0, hints: 0, practice: q.practice};
  app.busy = true;
  hideToast();
  renderDots();
  const card = $('card');
  card.classList.remove('enter'); void card.offsetWidth; card.classList.add('enter');
  const mainCount = app.queue.filter(x => !x.practice).length;
  $('cardTag').textContent = q.practice ? 'قضية تدريبية' : `القضية ${AR(app.index + 1)} من ${AR(mainCount)}`;
  $('cardTag').className = 'card-tag' + (q.practice ? ' practice' : '');
  $('cardSkill').textContent = 'مهارة: ' + app.current.skills.map(s => SKILL[s].name).join(' + ');
  $('cardTitle').textContent = app.current.title;
  $('cardStory').textContent = app.current.story;
  $('cardStory').classList.remove('hidden');
  $('steps').classList.remove('hidden');
  $('choices').innerHTML = '';
  setActions([]);
  setSteps('think');
  setInstr('هل يضيء المصباح؟ انظر إلى الدائرة جيدًا: <span class="hl">أين تظن الخلل؟</span>');
  app.circuit.setLit(false);
  sfx.scan();
  await app.circuit.scanSwap(() => app.circuit.setState(app.current.state));
  setLampStatus();
  app.busy = false;
  voice.speak(`${$('cardTag').textContent}. ${app.current.title}. ${app.current.story}`);
  startThink();
}

function roleLine() {
  const [a, b] = app.names;
  if (a && b) {
    const toucher = app.index % 2 === 0 ? a : b, helper = app.index % 2 === 0 ? b : a;
    return `<span>يلمس: <b class="who">${escapeHtml(toucher)}</b></span><span class="sep">|</span><span>يقترح: <b class="who">${escapeHtml(helper)}</b></span>`;
  }
  return '<span>بدّلا الأدوار: واحد يلمس، والآخر يقترح</span>';
}
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

let thinkTimer = null;
function startThink() {
  app.step = 'think';
  let left = 6;
  const chip = () => setTps(`<span>١ فكّر وحدك</span><span class="count" aria-hidden="true">${AR(Math.max(0, left))}</span>`);
  chip();
  setActions([{label: 'فكّرت، أنا جاهز', cls: 'btn-primary think-bar', id: 'readyBtn', onClick: skipThink}]);
  clearInterval(thinkTimer);
  thinkTimer = setInterval(() => {
    left--;
    chip();
    if (left <= 0) skipThink();
  }, 1000);
}
function skipThink() {
  if (app.step !== 'think') return;
  clearInterval(thinkTimer);
  startLocate();
}

function startLocate(again = false) {
  app.step = 'locate';
  $('cardStory').classList.add('hidden');
  setSteps('locate', again ? ['think'] : ['think']);
  setTps('<span>٢ ناقشا واتفقا</span><span class="sep">·</span>' + roleLine());
  const text = again ? 'ما زال المصباح مطفأ! تتبّع المسار من جديد، و<span class="hl">المس موضع الخلل الآخر</span>.'
    : '<span class="hl">المس موضع الخلل</span> في الدائرة.';
  setInstr(text);
  setActions([{label: 'مسبار التيار (تلميح)', id: 'probeBtn', onClick: el => runProbe(el)}]);
  if (!again) voice.speak('ناقشا معًا، ثم المسا موضع الخلل في الدائرة.', {interrupt: false});
  clearTimeout(app.hintTimer);
  app.hintTimer = setTimeout(() => $('probeBtn')?.classList.add('btn-glow'), 25000);
}

async function runProbe(button) {
  if (app.busy) return;
  button.disabled = true;
  app.record.hints++;
  const stop = app.circuit.probeStop();
  sfx.probe();
  showToast('info', 'أرسلنا التيار من الطرف الموجب (+)… راقب أين يتوقّف!', {ms: 2400});
  app.circuit.runProbe({...stop, onStop: () => {
    sfx.stop();
    const copy = C.faultCopy(stop.kind);
    if (copy) showToast('near', copy.probe + ' المس هذا الموضع.');
  }});
  setTimeout(() => { if (button.isConnected) button.disabled = false; }, 4500);
}

function wrongFlash(local) {
  if (!local) return;
  const m = app.circuit.addMarker(local.clone().setY(Math.max(local.y, 0.004)), {color: 0xff5d6c, radius: 0.014, name: 'wrong'});
  setTimeout(() => app.circuit.removeMarker(m), 800);
}

function onLocateTap(hit) {
  const target = hit?.id || null;
  if (!target) return;
  sfx.tap();
  const res = C.judgeLocate(app.circuit.state, app.remaining, target);
  if (res.result === 'none') { showToast('info', res.message, {ms: 2200}); return; }
  if (res.result === 'near') { app.record.near++; sfx.near(); showToast('near', res.message); return; }
  if (res.result === 'wrong') {
    app.record.wrong++; sfx.bad(); wrongFlash(hit.local); showToast('bad', res.message);
    if (app.record.wrong >= 2) { const b = $('probeBtn'); if (b) { b.classList.add('btn-glow'); } }
    return;
  }
  // Correct.
  const fault = res.fault;
  sfx.good();
  clearTimeout(app.hintTimer);
  app.remaining = app.remaining.filter(f => f !== fault);
  const copy = C.faultCopy(fault.kind);
  app.markers[fault.id] = app.circuit.addMarker(app.circuit.faultPosition(fault),
    {radius: fault.kind === 'switch' ? 0.05 : fault.kind === 'source' ? 0.06 : 0.022, label: 'الخلل هنا: ' + copy.label});
  showToast('good', res.message);
  if (app.current.kind === 'double') { startFix(fault); return; }
  startWhy();
}

function startWhy() {
  app.step = 'why';
  setSteps('why', ['think', 'locate'].concat(app.current.kind === 'double' ? ['fix'] : []));
  setTps('<span>٢ ناقشا السبب</span><span class="sep">·</span>' + roleLine());
  setInstr(app.current.why.q);
  setActions([]);
  const box = $('choices'); box.innerHTML = '';
  const letters = ['أ', 'ب', 'ج', 'د'];
  app.current.why.options.forEach((opt, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'choice';
    b.innerHTML = `<b>${letters[i]}</b><span>${opt.t}</span>`;
    b.addEventListener('click', () => {
      unlockAudio();
      if (opt.ok) {
        sfx.good();
        b.classList.add('right');
        box.querySelectorAll('button').forEach(x => { x.disabled = true; });
        showToast('good', 'إجابة صحيحة! ' + opt.t);
        setTimeout(() => {
          box.innerHTML = '';
          if (app.current.kind === 'double') solveCase();
          else startFix(app.current.faults[0]);
        }, 1500);
      } else {
        sfx.bad();
        app.record.whyWrong++;
        b.classList.add('wrong'); b.disabled = true;
        showToast('bad', opt.fb);
      }
    });
    box.appendChild(b);
  });
  voice.speak(app.current.why.q + ' ' + app.current.why.options.map((o, i) => letters[i] + '، ' + o.t).join(' '), {interrupt: false});
}

function startFix(fault) {
  app.step = 'fix';
  app.fixing = fault;
  app.selection = null;
  const done = app.current.kind === 'double' ? ['think', 'locate'] : ['think', 'locate', 'why'];
  setSteps('fix', done);
  setTps('<span>أصلحا الخلل</span><span class="sep">·</span>' + roleLine());
  const copy = C.faultCopy(fault.kind);
  setInstr(copy.fix);
  setActions([]);
  if (fault.kind === 'lamp' || fault.kind === 'pole') {
    app.circuit.setSelection({wire: fault.wire, end: fault.end, lifted: false});
  }
  voice.speak(copy.fix, {interrupt: false});
}

async function onFixTap(hit) {
  const fault = app.fixing; if (!fault) return;
  const target = hit?.id || null;
  if (!target) return;
  const res = C.judgeFix(app.circuit.state, fault, target, app.selection);
  if (res.result === 'none') { if (res.message) showToast('info', res.message, {ms: 2200}); return; }
  if (res.result === 'wrong') { sfx.bad(); showToast('near', res.message); return; }
  if (res.result === 'select') {
    sfx.pop();
    app.selection = res.selection;
    app.circuit.setSelection({wire: fault.wire, end: fault.end, lifted: true, targetPort: fault.empty});
    setInstr(res.message);
    showToast('info', res.message, {ms: 2400});
    return;
  }
  // Fixed!
  app.busy = true;
  hideToast();
  if (fault.kind === 'switch') { sfx.click(); await app.circuit.animateSwitch(true); }
  if (fault.kind === 'gap') { sfx.spark(); await app.circuit.animateGapFix(fault.wire); }
  if (fault.kind === 'lamp' || fault.kind === 'pole') { app.circuit.setSelection(null); sfx.whoosh(); await app.circuit.animateRewire(fault.wire, fault.end, fault.right); sfx.click(); }
  if (fault.kind === 'source') { sfx.whoosh(); await app.circuit.animateBatteryIn(); sfx.click(); }
  app.circuit.setMarkerFixed(app.markers[fault.id]);
  app.fixing = null; app.selection = null;
  app.step = 'wait';
  const lit = setLampStatus();
  app.busy = false;
  if (lit) {
    sfx.lampOn();
    app.circuit.setLit(true);
    if (app.current.kind === 'double') {
      await wait(900);
      showToast('good', 'اكتمل المسار أخيرًا، فأضاء المصباح!');
      startWhy();
    } else {
      solveCase();
    }
  } else {
    sfx.near();
    showToast('near', 'أصلحت خللًا… لكن المصباح ما زال مطفأ! هل انتهى التحقيق؟');
    await wait(1200);
    startLocate(true);
  }
}

function solveCase() {
  app.step = 'solved';
  clearTimeout(app.hintTimer);
  const stars = C.caseStars(app.record);
  app.record.stars = stars;
  app.records.push(app.record);
  setSteps(null, ['think', 'locate', 'why', 'fix']);
  setTps(null);
  renderDots();
  const skill = SKILL[app.current.skills[app.current.skills.length - 1]];
  const starHtml = [1, 2, 3].map(i => `<span class="${i <= stars ? '' : 'off'}">★</span>`).join('');
  const praise = stars === 3 ? 'تحقيق ممتاز من المحاولة الأولى!' : stars === 2 ? 'أحسنت! كشفت الخلل وأصلحته.' : 'أحسنت! تعلّمت من محاولاتك وكشفت الخلل.';
  $('choices').innerHTML = `<div class="solved"><div class="stars" aria-label="${stars} من 3 نجوم">${starHtml}</div><p><b>${praise}</b><br>اكتمل المسار المغلق، فسرى التيار وأضاء المصباح.</p></div>` +
    `<p class="rule"><b>ما تعلّمته (<bdi dir="ltr">${skill.id}</bdi>):</b> ${skill.rule}</p>`;
  setInstr('حُلّت القضية!', 'حُلّت القضية! اكتمل المسار المغلق، فسرى التيار وأضاء المصباح.');
  const last = app.index >= app.queue.length - 1;
  setActions([{label: last ? 'التالي' : 'القضية التالية', cls: 'btn-primary', id: 'nextBtn', onClick: () => nextCase()}]);
  flyStars(stars);
  if (app.mode === '3d') app.stage.unfocus?.();
  voice.speak(praise + ' ما تعلّمته: ' + skill.rule, {interrupt: false});
}

// ------------------------------------------------------------------ report
function badgeSvg(tier) {
  const c = {gold: ['#ffe08a', '#ffb020', '#9a5b00'], silver: ['#f1f6fb', '#b8c7d6', '#5d7287'], bronze: ['#ffd1a6', '#d98a4a', '#7a3f12']}[tier];
  return `<svg viewBox="0 0 160 160"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>
    <path d="M50 108 L36 152 L58 142 L70 160 L80 116Z M110 108 L124 152 L102 142 L90 160 L80 116Z" fill="#e5383b"/>
    <circle cx="80" cy="72" r="62" fill="url(#bg1)" stroke="${c[2]}" stroke-width="5"/>
    <circle cx="80" cy="72" r="48" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-dasharray="4 7"/>
    <circle cx="72" cy="64" r="22" fill="#e9fbff" fill-opacity=".55" stroke="${c[2]}" stroke-width="6"/>
    <path d="M88 80 L106 98" stroke="${c[2]}" stroke-width="9" stroke-linecap="round"/>
    <path d="M66 54 l4 10 l10 1 l-8 7 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -7 l10 -1z" fill="#ffb020" stroke="${c[2]}" stroke-width="1.5"/></svg>`;
}

function showReport() {
  app.phase = 'report'; app.step = null;
  hideToast(); setTps(null);
  const maxStars = app.records.length * 3;
  const ratio = maxStars ? app.stars / maxStars : 0;
  const tier = ratio >= 0.85 ? 'gold' : ratio >= 0.6 ? 'silver' : 'bronze';
  $('badge').innerHTML = badgeSvg(tier);
  $('reportTitle').textContent = {gold: 'محقّق ذهبي!', silver: 'محقّق فضّي!', bronze: 'محقّق برونزي!'}[tier];
  const [a, b] = app.names;
  $('reportNames').textContent = a && b ? `المحقّقان: ${a} و${b}` : a || b ? `المحقّق: ${a || b}` : 'أحسنتم أيها المحقّقون!';
  $('rStars').textContent = AR(app.stars);
  $('rStarsMax').textContent = AR(maxStars);
  $('rCases').textContent = AR(app.records.length);
  const secs = Math.round((performance.now() - app.startedAt) / 1000);
  $('rTime').textContent = `${AR(Math.floor(secs / 60))}:${AR(String(secs % 60).padStart(2, '0'))}`;
  $('rCaseList').innerHTML = app.records.map(r => `<li><span>${escapeHtml(r.title)}<small>${r.practice ? 'قضية تدريبية · ' : ''}${KIND_ICON[r.kind]}</small></span><span class="stars">${[1, 2, 3].map(i => `<span class="${i <= r.stars ? '' : 'off'}">★</span>`).join('')}</span></li>`).join('');
  const m = C.mastery(app.records);
  const label = {mastered: 'متقن', developing: 'يحتاج تدريبًا قليلًا', review: 'يحتاج مراجعة', none: 'لم يُقَس'};
  $('rSkills').innerHTML = C.SKILLS.map(s => {
    const lvl = C.masteryLevel(m[s.id]);
    return `<li><div class="row"><span><bdi dir="ltr">${s.id}</bdi> ${s.name}</span><span class="lvl ${lvl}">${label[lvl]}</span></div><div class="bar"><i data-w="${Math.round((m[s.id] ?? 0) * 100)}"></i></div></li>`;
  }).join('');
  const weak = C.practicePlan(app.records);
  $('practiceBtn').classList.toggle('hidden', !weak.length);
  $('rNext').textContent = weak.length
    ? 'راجع في كتابك صفوف جدول «ما سأتعلّمه» للمهارات التي تحتاج مراجعة، ثم تدرّب عليها هنا، ثم أجب عن «تقييم المسار الثاني».'
    : 'أنت جاهز! ارجع إلى كتابك وأجب عن «تقييم المسار الثاني»، ثم انتقل إلى واجهة الهدف التعليمي لتنفّذ نشاط الواقع المعزّز مع مجموعتك.';
  $('hud').classList.add('hidden');
  $('report').classList.remove('hidden');
  $('report').scrollTop = 0;
  requestAnimationFrame(() => document.querySelectorAll('#rSkills .bar i').forEach(i => { i.style.width = i.dataset.w + '%'; }));
  sfx.win();
  confetti();
  voice.speak(`${$('reportTitle').textContent} انظروا إلى نجومكم ومهاراتكم في التقرير. ${$('rNext').textContent}`);
}

function startExtraPractice() {
  const plan = C.practicePlan(app.records);
  if (!plan.length) return;
  plan.forEach(kind => app.queue.push({kind, practice: true}));
  $('report').classList.add('hidden');
  $('hud').classList.remove('hidden');
  app.index = app.queue.length - plan.length - 1;
  nextCase();
}

function reportText() {
  const m = C.mastery(app.records);
  const label = {mastered: 'متقن', developing: 'يحتاج تدريبًا قليلًا', review: 'يحتاج مراجعة', none: 'لم يُقَس'};
  const lines = [
    'تقرير المحقّق — نشاط «أين الخلل؟» (المسار الثاني، درس الدائرة الكهربائية)',
    `المحقّقان: ${app.names.filter(Boolean).join(' و') || '—'}`,
    `التاريخ: ${new Date().toLocaleString('ar-BH')}`,
    `النجوم: ${app.stars} من ${app.records.length * 3} · الزمن: ${$('rTime').textContent}`,
    '', 'القضايا:',
    ...app.records.map((r, i) => `${i + 1}. ${r.title}${r.practice ? ' (تدريبية)' : ''}: ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)} — محاولات خاطئة ${r.wrong + r.whyWrong}، تلميحات ${r.hints}`),
    '', 'المهارات:',
    ...C.SKILLS.map(s => `\u2066${s.id}\u2069 ${s.name}: ${label[C.masteryLevel(m[s.id])]}`),
  ];
  return lines.join('\n');
}

async function copyReport() {
  const text = reportText();
  try { await navigator.clipboard.writeText(text); $('copyStatus').textContent = 'نُسخ التقرير. الصقه في رسالة إلى معلّمك.'; }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); $('copyStatus').textContent = 'نُسخ التقرير.'; } catch { $('copyStatus').textContent = 'تعذّر النسخ تلقائيًا.'; }
    ta.remove();
  }
}

function confetti() {
  const cv = $('confetti'), g = cv.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const colors = ['#ffc94d', '#4ff0ff', '#3ddc84', '#ff5d6c', '#ffffff', '#2f7de1'];
  const parts = Array.from({length: 170}, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 16, vy: -6 - Math.random() * 12, r: 4 + Math.random() * 6,
    c: colors[Math.floor(Math.random() * colors.length)], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4,
  }));
  const t0 = performance.now();
  const step = now => {
    const k = (now - t0) / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = Math.max(0, 1 - k / 4);
      g.fillStyle = p.c; g.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); g.restore();
    }
    if (k < 4.2) requestAnimationFrame(step); else g.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(step);
}

// Debug/test helpers (no effect on normal use).
Object.assign(window.__p2, {
  state: () => ({phase: app.phase, step: app.step, index: app.index, kind: app.current?.kind, faults: app.current?.faults,
    remaining: app.remaining?.map(f => f.id), stars: app.stars, lit: C.evaluate(app.circuit.state).lit, selection: app.selection,
    fixing: app.fixing?.id || null, busy: app.busy, records: app.records.length, queue: app.queue.length}),
  tap: (x, y) => handleTap(x, y),
  finishTrace: () => { const t = app.circuit.trace; if (t) advanceTrace(t.total); },
});
