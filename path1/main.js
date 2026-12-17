// «رحلة الشرارة» — intro, the journey map, the finale and the certificate.
import * as A from './art.js?v=20261218';
import {sfx, voice, unlockAudio, setMuted, isMuted, onMuteChange} from './audio.js?v=20261218';
import {QR_SVG} from './qr.js?v=20261218';
import {
  S, STAR_MAX, $, el, AR, W, anim, ease, setScene, q, qa, g, place, setOn, pathTool, say, line, nextBtn, clearActions,
  ring, sparkle, floatWord, toast, updateStars, renderCardCount, cardHTML, rain, burst, currentFlow, loops, lerp, closeQuiz,
} from './core.js?v=20261218';
import {stationBattery, stationWire, stationSwitch, stationBulb, stationBuild} from './stations.js?v=20261218';

const STATIONS = [
  {key: 'battery', name: 'البطارية', title: 'بيت الطاقة', run: stationBattery, pt: {x: 860, y: 212}, badge: {x: 950, y: 275}, lbl: {x: 768, y: 282}},
  {key: 'wire', name: 'السلك', title: 'طريق الكهرباء', run: stationWire, pt: {x: 690, y: 100}, badge: {x: 690, y: 40}, lbl: {x: 690, y: 152}},
  {key: 'switch', name: 'المفتاح', title: 'بوابة التشغيل', run: stationSwitch, pt: {x: 470, y: 100}, badge: {x: 548, y: 40}, lbl: {x: 470, y: 160}},
  {key: 'bulb', name: 'المصباح', title: 'خيمة سلمى', run: stationBulb, pt: {x: 140, y: 275}, badge: {x: 50, y: 275}, lbl: {x: 222, y: 282}},
  {key: 'build', name: 'التحدي', title: 'ورشة التحدي', run: stationBuild, pt: {x: 500, y: 450}, badge: {x: 500, y: 514}, lbl: {x: 500, y: 398}},
];
const LOOP = 'M860,212 L860,170 Q860,100 790,100 L210,100 Q140,100 140,170 L140,380 Q140,450 210,450 L790,450 Q860,450 860,380 L860,338';
let loopTool = null;
let mapL = 0; // where Shirara stands on the map loop

export async function init() {
  // hero art on the intro card
  $('heroBatt').innerHTML = A.battery();
  $('heroBulb').innerHTML = A.bulb('is-on');
  $('heroSwitch').innerHTML = A.switchArt();
  $('heroSwitch').querySelector('.lever').setAttribute('transform', 'rotate(0 72 2)');
  $('heroSpark').innerHTML = `<g><animateMotion dur="7s" repeatCount="indefinite" path="M312,110 V96 Q312,40 256,40 H104 Q48,40 48,96 V124 Q48,180 104,180 H256 Q312,180 312,124 Z"/><g transform="scale(.42)">${A.shirara()}</g></g>`;
  loopTool = pathTool(LOOP);
  STATIONS.forEach(s => { s.L = loopTool.lengthNear(s.pt.x, s.pt.y); });

  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
  if (!touch) { $('qrBox').innerHTML = QR_SVG; $('desktopQR').classList.remove('hidden'); }

  // intro
  const start = $('startBtn');
  start.disabled = false;
  $('loadStatus').textContent = '';
  $('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') start.click(); });
  start.addEventListener('click', () => { unlockAudio(); sfx.whoosh(); beginJourney(); });
  $('introHelp').addEventListener('click', () => openDialog('help'));
  $('introTeacher').addEventListener('click', () => openDialog('teacher'));
  $('introSound').addEventListener('click', () => { unlockAudio(); setMuted(!isMuted()); });
  onMuteChange(m => {
    $('introSound').textContent = m ? 'الصوت: متوقف' : 'الصوت: يعمل';
    const b = $('soundBtn'); b.setAttribute('aria-pressed', String(m)); b.setAttribute('aria-label', m ? 'تشغيل الصوت' : 'إيقاف الصوت');
  });

  // top bar
  $('soundBtn').addEventListener('click', () => { unlockAudio(); setMuted(!isMuted()); });
  $('sayAgain').addEventListener('click', () => { unlockAudio(); const t = $('quiz').classList.contains('hidden') ? $('sayText').textContent : voice.last; voice.speak(t || $('sayText').textContent); });
  $('cardsBtn').addEventListener('click', openCards);
  const menu = $('menu'), menuBtn = $('menuBtn');
  menuBtn.addEventListener('click', e => { e.stopPropagation(); const open = menu.classList.toggle('hidden') === false; menuBtn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('click', e => { if (!menu.contains(e.target) && e.target !== menuBtn) { menu.classList.add('hidden'); menuBtn.setAttribute('aria-expanded', 'false'); } });
  $('menuMap').addEventListener('click', () => { menu.classList.add('hidden'); showMap({intro: false}); });
  $('menuHelp').addEventListener('click', () => { menu.classList.add('hidden'); openDialog('help'); });
  $('menuTeacher').addEventListener('click', () => { menu.classList.add('hidden'); openDialog('teacher'); });
  $('menuRestart').addEventListener('click', () => { menu.classList.add('hidden'); restart(); });

  // dialogs
  document.querySelectorAll('.dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d) closeDialog(d); });
    d.querySelectorAll('.dialog-close').forEach(b => b.addEventListener('click', () => closeDialog(d)));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.dialog:not(.hidden)').forEach(closeDialog); });
  $('teacherUnlock').addEventListener('click', () => {
    S.teacher = true; closeDialog($('teacher'));
    if ($('game').classList.contains('hidden')) { $('nameInput').value ||= 'المعلّم'; beginJourney(); }
    else showMap({intro: false});
    toast('معاينة المعلّم: فُتحت كل المحطات. المس أي محطة.', 'info', 3600);
  });

  // certificate
  $('copyBtn').addEventListener('click', copyReport);
  $('mapBtn').addEventListener('click', () => { $('report').classList.add('hidden'); showMap({intro: false, lit: true}); });
  $('againBtn').addEventListener('click', () => { $('report').classList.add('hidden'); restart(); });

  document.addEventListener('visibilitychange', () => { if (document.hidden) voice.stop(); });
  window.__p1 = {S, STATIONS, go: i => goStation(i, {skipTravel: true}), showMap, finale, showReport};
}

function openDialog(id) { const d = $(id); d.classList.remove('hidden'); d.focus?.(); sfx.tap(); }
function closeDialog(d) { d.classList.add('hidden'); }

function openCards() {
  sfx.tap();
  const grid = $('cardGrid');
  const keys = ['battery', 'wire', 'current', 'switch', 'bulb'];
  grid.innerHTML = keys.map(k => S.cards.has(k) ? `<li>${cardHTML(k)}</li>` : `<li><div class="tool-card locked"><span class="tc-pic">?</span><b>بطاقة مخفيّة</b><p>اجمعها في محطتها.</p></div></li>`).join('');
  grid.querySelectorAll('.tool-card[data-key]').forEach(c => c.addEventListener('click', () => { unlockAudio(); const k = c.dataset.key; voice.speak(`${A.CARDS[k].name}: ${A.CARDS[k].fn}`); }));
  openDialog('cards');
}

// ------------------------------------------------------------------ starting, restarting
function beginJourney() {
  S.name = $('nameInput').value.trim().slice(0, 20);
  S.t0 = performance.now();
  $('intro').classList.add('leaving');
  setTimeout(() => $('intro').classList.add('hidden'), 600);
  $('game').classList.remove('hidden');
  updateStars(); renderCardCount();
  showMap({intro: true});
  setTimeout(() => {
    if (!voice.available() || window.MunsitVoice) return; // recorded voice needs no Arabic system voice
    const n = window.speechSynthesis?.getVoices?.().length || 0;
    if (n && !voice.hasArabic()) toast('لا يوجد صوت عربي في هذا المتصفح، فاقرأ النص على الشاشة. وفي Safari على iPad يعمل الصوت.', 'info', 6500);
  }, 1800);
}
function restart() {
  voice.stop();
  Object.assign(S, {done: new Set(), stars: new Set(), skills: {}, cards: new Set(), build: {misses: 0, done: false}, match: {misses: 0, done: false}, finished: false, t0: performance.now(), gapSpot: undefined});
  mapL = 0;
  updateStars(); renderCardCount(); updateProgress();
  showMap({intro: true});
}

function nextIndex() { for (let i = 0; i < STATIONS.length; i++) if (!S.done.has(i)) return i; return -1; }
function unlocked(i) { return S.teacher || S.done.has(i) || i === nextIndex(); }
function updateProgress(current = -1) {
  [...$('progress').children].forEach((li, i) => { li.classList.toggle('on', S.done.has(i)); li.classList.toggle('now', i === current); });
}

// ------------------------------------------------------------------ the journey map
function mapSVG() {
  const stars = Array.from({length: 40}, (_, i) => `<circle cx="${(i * 97) % 1000}" cy="${(i * 53) % 90 + 4}" r="${1 + (i % 3) * 0.6}" fill="#fff" class="tw${i % 3}"/>`).join('');
  const trees = [[300, 190], [706, 200], [262, 352], [748, 352]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-5" y="10" width="10" height="22" rx="3" fill="#5c3a16"/><circle r="26" fill="#2f8a6e"/><circle cx="-10" cy="-8" r="14" fill="#3fa582"/></g>`).join('');
  return `
    <rect width="1000" height="560" fill="url(#gNight)"/>${stars}
    <circle cx="80" cy="40" r="20" fill="#fff4d6" opacity=".9"/><circle cx="90" cy="34" r="18" fill="#1a1748"/>
    <rect x="60" y="60" width="880" height="470" rx="110" fill="#173e4a"/>
    <rect x="70" y="66" width="860" height="456" rx="104" fill="#1d5059"/>
    <rect x="196" y="146" width="608" height="258" rx="60" fill="#226069"/>
    ${trees}
    <g id="tent" transform="translate(500 262)">
      <circle class="tent-glow" r="150" fill="url(#gHalo)" opacity="0"/>
      <path d="M0,-82 L-108,56 H108 Z" fill="#ff8a5c" stroke="#5c2414" stroke-width="5" stroke-linejoin="round"/>
      <path d="M0,-82 L-34,56 H34 Z" fill="#2a1a3a" class="tent-door"/>
      <path class="tent-door-lit" d="M0,-82 L-34,56 H34 Z" fill="#ffe9a0" opacity="0"/>
      <path d="M0,-82 V-102" stroke="#5c2414" stroke-width="5"/><path d="M0,-102 l22,8 -22,8" fill="#ffd23f"/>
      <text class="scene-label small" x="0" y="88">مخيّم سلمى</text>
    </g>
    <path d="${LOOP}" class="road-shadow"/>
    <path d="${LOOP}" class="road"/>
    <path d="${LOOP}" class="road-line"/>
    <path id="roadLit" d="${LOOP}" class="road-lit"/>
    <g id="mapFlow" class="flow-layer"></g>
    <g id="landmarks"></g><g id="badges"></g><g id="mapActors"></g>`;
}

export async function showMap({intro = false, lit = false} = {}) {
  S.station = -1;
  setScene(mapSVG(), {theme: 'night'});
  updateProgress();
  const allDone = S.done.size === STATIONS.length;
  lit = lit || allDone;

  // landmarks on the road
  const lm = q('#landmarks');
  const batt = g(A.battery(lit ? 'is-on' : ''), 'lm', lm); place(batt, 860, 275, 0.62);
  const sw = g(A.switchArt(), 'lm', lm); place(sw, 470, 100, 0.5);
  if (S.done.has(2) || lit) sw.querySelector('.lever').setAttribute('transform', 'rotate(0 72 2)');
  const lamp = g(A.bulb(S.done.has(3) || lit ? 'is-on' : ''), 'lm', lm); place(lamp, 140, 292, 0.62);
  const shop = g(`<rect x="-62" y="-36" width="124" height="60" rx="14" fill="#a8692f" stroke="#5c3a16" stroke-width="5"/>
    <path d="M-30,-10 l20,20 M-10,-10 l-20,20" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/>
    <path d="M14,-16 a12,12 0 1 0 14,14 l18,18" fill="none" stroke="#eef1f8" stroke-width="7" stroke-linecap="round"/>`, 'lm', lm);
  place(shop, 500, 450, 0.85);

  // road progress
  const doneL = lit ? loopTool.L : S.done.size ? STATIONS[Math.max(...S.done)].L : 0;
  q('#roadLit').setAttribute('stroke-dasharray', `${doneL} ${loopTool.L + 10}`);

  // badges and labels
  const nx = nextIndex();
  STATIONS.forEach((st, i) => {
    const state = S.done.has(i) ? 'done' : unlocked(i) ? 'next' : 'locked';
    const b = g(`
      <circle r="32" class="badge-c"/>
      <text class="badge-n" y="11">${AR(i + 1)}</text>
      ${state === 'done' ? '<g class="badge-ok" transform="translate(22 -22)"><circle r="13" fill="#3ddc84" stroke="#0b3d22" stroke-width="3"/><path d="M-6,0 l4,5 8,-9" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>' : ''}
      ${state === 'locked' ? '<g transform="translate(22 -22)"><circle r="13" fill="#2a2f55" stroke="#6c7199" stroke-width="3"/><rect x="-6" y="-2" width="12" height="9" rx="2" fill="#a9b4d6"/><path d="M-3.5,-2 v-3 a3.5,3.5 0 0 1 7,0 v3" fill="none" stroke="#a9b4d6" stroke-width="2.5"/></g>' : ''}`,
    `badge ${state}`, q('#badges'));
    place(b, st.badge.x, st.badge.y);
    const t = g(`<text class="scene-label" x="0" y="0">${st.name}</text>`, `badge-lbl ${state}`, q('#badges'));
    place(t, st.lbl.x, st.lbl.y);
    if (i === nx && !S.teacher) {
      const flag = g(`<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="1.2s" repeatCount="indefinite"/>
        <rect x="-56" y="-70" width="112" height="34" rx="17" fill="#ffd23f" stroke="#7a4a00" stroke-width="3"/><text class="flag-t" x="0" y="-46">ابدأ هنا</text></g>`, 'flag', q('#badges'));
      place(flag, st.badge.x, st.badge.y + (st.badge.y > 480 ? -10 : st.badge.y < 60 ? 104 : 0));
      ring(st.badge.x, st.badge.y, 40, {hand: false, parent: q('#badges')});
    }
    // tap targets: badge, label and landmark area
    const hit = g(`<circle r="${i === 4 ? 70 : 78}" fill="#fff" fill-opacity="0"/>`, 'hit', q('#badges'));
    place(hit, (st.badge.x + st.pt.x) / 2, (st.badge.y + st.pt.y) / 2);
    [b, t, hit].forEach(n => { n.style.cursor = state === 'locked' ? 'not-allowed' : 'pointer'; n.addEventListener('click', () => onStationTap(i)); });
  });

  // Shirara
  const sh = g(A.shirara(), 'sh-map', q('#mapActors'));
  const p = loopTool.at(mapL); place(sh, p.x, p.y, 0.62);

  if (lit) {
    setOn(q('#tent'), true);
    const flow = currentFlow(loopTool, q('#mapFlow'), {count: 22, speed: 140, art: A.miniSpark()});
    flow.setRunning(true);
  }

  if (allDone && !lit) return;
  if (intro && S.done.size === 0) {
    sh.style.opacity = '0';
    await W(500);
    sfx.spark(); sparkle(860, 212, {n: 16});
    await anim(500, k => { sh.style.opacity = String(k); place(sh, 860, lerp(275, 212, k), 0.62 * k + 0.01); }, ease.outBack);
    await line(`مرحبًا${S.name ? ' يا ' + S.name : ''}! أنا شرارة، شرارة كهربائية صغيرة، وأعيش في البطارية.`);
    await line('حلّ الليل، وكشّاف سلمى في المخيّم لا يضيء! لنتعرّف معًا أدوات الكهرباء وكيف نوصّلها، ثم نركّب دائرة الكشّاف.');
    say('هذه خريطة رحلتنا: أربع محطات وتحدٍّ أخير. المس المحطة المضيئة لنبدأ.');
  } else if (lit) {
    say('خريطة الرحلة المضيئة: الكهرباء تسري في الدائرة كلها.');
  } else if (nx >= 0) {
    say(S.teacher ? 'معاينة المعلّم: المس أي محطة.' : `المحطة التالية: ${STATIONS[nx].name}. المسها لنسافر إليها.`);
  }
}

function onStationTap(i) {
  if (S.station !== -1) return;
  if (!unlocked(i)) { sfx.bad(); say(`هذه المحطة مغلقة الآن. ابدأ بمحطة ${STATIONS[nextIndex()].name}.`); return; }
  goStation(i);
}

async function goStation(i, {skipTravel = false} = {}) {
  closeQuiz();
  S.station = i;
  updateProgress(i);
  const st = STATIONS[i];
  if (!skipTravel && q('.sh-map')) {
    const sh = q('.sh-map');
    let from = mapL, to = st.L;
    sfx.whoosh();
    say(`إلى محطة ${st.name}!`);
    const dur = Math.max(900, Math.min(3000, Math.abs(to - from) / loopTool.L * 5200));
    let last = 0;
    await anim(dur, k => {
      const l = lerp(from, to, k), p = loopTool.at(l);
      place(sh, p.x, p.y, 0.62);
      if (k - last > 0.04) { last = k; sparkle(p.x, p.y, {n: 2, spread: 26}); }
    }, ease.inOutCubic);
    mapL = to;
    sfx.station();
    await W(250);
  }
  mapL = st.L;
  await st.run();
  // finished the station
  const firstTime = !S.done.has(i);
  S.done.add(i);
  updateProgress();
  S.station = -1;
  if (S.done.size === STATIONS.length && !S.finished) return finale();
  await showMap({intro: false});
  if (firstTime) {
    const nx = nextIndex();
    sfx.station();
    sparkle(st.badge.x, st.badge.y, {n: 18});
    say(nx >= 0 ? `أنهيتَ محطة ${st.name}! المحطة التالية: ${STATIONS[nx].name}.` : 'أنهيتَ كل المحطات!');
  }
}

// ------------------------------------------------------------------ finale: the whole loop lights up
export async function finale() {
  S.finished = true;
  S.station = -1;
  mapL = STATIONS[4].L;
  setScene(mapSVG(), {theme: 'night'});
  updateProgress();
  const lm = q('#landmarks');
  const batt = g(A.battery(), 'lm', lm); place(batt, 860, 275, 0.62);
  const sw = g(A.switchArt(), 'lm', lm); place(sw, 470, 100, 0.5); sw.querySelector('.lever').setAttribute('transform', 'rotate(0 72 2)');
  const lamp = g(A.bulb(), 'lm', lm); place(lamp, 140, 292, 0.62);
  const sh = g(A.shirara(), 'sh-map', q('#mapActors'));
  let p = loopTool.at(mapL); place(sh, p.x, p.y, 0.62);
  const lit = q('#roadLit');
  lit.setAttribute('stroke-dasharray', `0 ${loopTool.L + 10}`);
  say('آخر رحلة! تابعني من البطارية حتى أعود إليها.');
  await W(600);
  sfx.whoosh();
  // travel the whole loop once from the battery
  await anim(1200, k => { const l = lerp(mapL, loopTool.L, k); const q2 = loopTool.at(l); place(sh, q2.x, q2.y, 0.62); });
  let lastS = 0;
  await anim(5200, k => {
    const l = k * loopTool.L, q2 = loopTool.at(l);
    place(sh, q2.x, q2.y, 0.62);
    lit.setAttribute('stroke-dasharray', `${l} ${loopTool.L + 10}`);
    if (k - lastS > 0.03) { lastS = k; sparkle(q2.x, q2.y, {n: 2, spread: 22}); }
    if (k > 0.62 && !lamp.firstElementChild.classList.contains('is-on')) { setOn(lamp.firstElementChild, true); sfx.lampOn(); sparkle(140, 270, {n: 20}); }
  }, ease.inOutCubic);
  setOn(batt.firstElementChild, true);
  setOn(q('#tent'), true);
  const flow = currentFlow(loopTool, q('#mapFlow'), {count: 22, speed: 150, art: A.miniSpark()});
  flow.setRunning(true);
  sfx.win(); rain(180);
  setTimeout(() => sfx.firework(), 900);
  floatWord(500, 200, 'أضاء كشّاف سلمى!', {size: 40});
  await line('انظر! طريق رحلتي كان دائرة: خرجتُ من البطارية، وسرتُ في السلك، وعبرتُ المفتاح، وأضأتُ المصباح، ثم عدتُ إلى البطارية.');
  await line('هذا الطريق المكتمل اسمه: الدائرة الكهربائية. ستتعلّمه في الدرس!');
  await line('وجواب سؤال الرحلة: ليضيء الكشّاف نحتاج إلى بطارية، وأسلاك، ومفتاح، ومصباح.', {label: 'شهادتي'});
  showReport();
}

// ------------------------------------------------------------------ certificate
const SKILLS = [
  ['1-1', 'التيار الكهربائي', 'أعرف أنه سريان الكهرباء في الأسلاك، لا نراه ونرى أثره.'],
  ['1-2', 'وصول التيار إلى الجهاز', 'أعرف أن الجهاز يعمل عندما يصل إليه التيار من مصدر.'],
  ['2-1', 'البطارية', 'أعرف أنها مصدر الطاقة الكهربائية في الأجهزة الصغيرة.'],
  ['2-2', 'قطبا البطارية', 'أميّز الطرف الموجب (+) والسالب (−)، وأطابقهما مع العلامات.'],
  ['3-1', 'السلك الكهربائي', 'أعرف أنه ينقل الكهرباء من مكان إلى آخر.'],
  ['3-2', 'تتبّع السلك', 'أتتبّع السلك في الرسم، وأحدّد موضع انفصاله.'],
  ['4-1', 'المفتاح الكهربائي', 'أعرف أنه يشغّل الجهاز ويوقفه.'],
  ['4-2', 'وضعا المفتاح', 'أميّز وضع التشغيل (مغلق) ووضع الإيقاف (مفتوح).'],
  ['5-1', 'المصباح الكهربائي', 'أعرف أنه يُصدر الضوء عندما تصل إليه الكهرباء.'],
  ['5-2', 'نقطتا توصيل المصباح', 'أعرف أن للمصباح نقطتي توصيل: تدخل الكهرباء من إحداهما وتخرج من الأخرى.'],
];
const status = s => (s === 'first' ? ['first', 'أتقنتها من المحاولة الأولى ★'] : s === 'retry' ? ['retry', 'تعلّمتها بعد محاولة'] : ['none', 'لم تُنفَّذ بعد']);
function minutes() { return Math.max(1, Math.round((performance.now() - S.t0) / 60000)); }

export function showReport() {
  clearActions();
  voice.stop();
  $('rName').textContent = S.name || 'بطل الرحلة';
  $('rDate').textContent = new Date().toLocaleDateString('ar', {year: 'numeric', month: 'long', day: 'numeric'});
  $('rStars').textContent = AR(S.stars.size);
  $('rCards').textContent = AR(S.cards.size);
  $('rTime').textContent = `${AR(minutes())} د`;
  $('rCardList').innerHTML = ['battery', 'wire', 'current', 'switch', 'bulb'].filter(k => S.cards.has(k)).map(k => `<li>${cardHTML(k)}</li>`).join('');
  $('rSkills').innerHTML = SKILLS.map(([k, n, d]) => { const [c, t] = status(S.skills[k]); return `<li class="${c}"><span class="sk-k" dir="ltr">${k}</span><div><b>${n}</b><small>${d}</small></div><em>${t}</em></li>`; }).join('') +
    `<li class="${S.build.done ? (S.build.misses || S.build.tries ? 'retry' : 'first') : 'none'}"><span class="sk-k">★</span><div><b>تركيب الدائرة</b><small>ركّبتُ دائرة بسيطة يضيء فيها المصباح.</small></div><em>${!S.build.done ? 'لم تُنفَّذ بعد' : S.build.misses || S.build.tries ? 'أنجزتها بعد محاولة' : 'دون أخطاء ★'}</em></li>` +
    `<li class="${S.match.done ? (S.match.misses ? 'retry' : 'first') : 'none'}"><span class="sk-k">★</span><div><b>مطابقة الأدوات بوظائفها</b><small>طابقتُ كل أداة بوظيفتها.</small></div><em>${!S.match.done ? 'لم تُنفَّذ بعد' : S.match.misses ? 'أنجزتها بعد محاولة' : 'من المحاولة الأولى ★'}</em></li>`;
  $('copyStatus').textContent = '';
  $('report').classList.remove('hidden');
  $('report').scrollTop = 0;
  rain(120);
  voice.speak(`أحسنت${S.name ? ' يا ' + S.name : ''}! هذه شهادتك. والآن أجب عن أسئلة تقييم المسار الأول.`);
}

function reportText() {
  const lines = [
    'تقرير «رحلة الشرارة» – المسار الأول (المستوى المنخفض)',
    `الاسم: ${S.name || '—'}`,
    `التاريخ: ${new Date().toLocaleDateString('ar')}`,
    `النجوم: ${S.stars.size} من ${STAR_MAX}`,
    `بطاقات الأدوات: ${S.cards.size} من 5`,
    `زمن الرحلة: ${minutes()} دقيقة`,
    'المهارات:',
    ...SKILLS.map(([k, n]) => `- ${k} ${n}: ${status(S.skills[k])[1].replace(' ★', '')}`),
    `- تركيب الدائرة: ${!S.build.done ? 'لم يُنفَّذ' : S.build.misses || S.build.tries ? `أنجزه بعد محاولة (أخطاء الوضع: ${S.build.misses})` : 'دون أخطاء'}`,
    `- مطابقة الأدوات بوظائفها: ${!S.match.done ? 'لم تُنفَّذ' : S.match.misses ? `أنجزها بعد ${S.match.misses} محاولة خاطئة` : 'من المحاولة الأولى'}`,
    'الخطوة التالية: تقييم المسار الأول، ثم واجهة الهدف التعليمي.',
  ];
  return lines.join('\n');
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
