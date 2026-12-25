// فريقين: team trivia. One state object (S), one view per screen, one click handler.
import { GROUPS, CATS } from './categories.js?v=f3af3823';
import qrcode from './qrcode.js';

const BOATS = {
  red: ['الأحمر', '#D23A3E', '#96222A'], purple: ['البنفسجي', '#6B2FA0', '#431A6B'], green: ['الأخضر', '#1C7F46', '#0E5229'],
  orange: ['البرتقالي', '#C4560C', '#863705'], blue: ['الأزرق', '#2350B8', '#143277'], pink: ['الوردي', '#C2246F', '#821347']
};
// WEB: the copy on the game's own site: pictures and sounds are plain files there, and YouTube's player may load
const WEB = 'web' in document.documentElement.dataset;
// clip categories stay closed (2) until their clips are approved; the page clips/ opens them for a trial
const TRY = 'trial' in document.documentElement.dataset, ALLCLIPS = 99, isOpen = c => CATS[c][3] === 1 || (TRY && CATS[c][3] === 2);
// LOCK: on the site, the questions and the family's pictures are encrypted. The key comes from the code in the family link (#family=...).
const LOCK = 'lock' in document.documentElement.dataset, CODE = 'fariqain-family';
const LEVELS = [200, 400, 600], KEY = 'fariqain-game' + (TRY ? '-trial' : ''), USED = 'fariqain-used' + (TRY ? '-trial' : '');
const LIFE = { x2: ['chest', 'ضاعف النقاط'], two: ['bubbles', 'جوابان'], swap: ['swap', 'بدّل السؤال'] };
const app = document.getElementById('app'), dlg = document.getElementById('dlg'), toastEl = document.getElementById('toast');

/* ---------- state ---------- */
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be off: the game still runs */ } }
};
const newTeam = (name, boat) => ({ name, boat, score: 0, life: { x2: 1, two: 1, swap: 1 } });
const fresh = (teams) => ({
  v: 2, screen: 'start', sound: true, group: 2, find: '',
  teams: teams ? teams.map(t => newTeam(t.name, t.boat)) : [newTeam('الشباب', 'red'), newTeam('الكبار', 'purple')],
  picks: [], cells: [], turn: 0, cur: -1, armed: false, two: false, left: 60, edit: false
});
let S = fresh();
// extras of a question: k kind (1 act, 2 draw), p question picture, r answer picture, b colours, f caption, t seconds, y career, s sound clip, v YouTube clip
const O = x => x?.q[5] || {}, secs = (x = S.cells[S.cur]) => O(x).t || 60;
let used = new Set(store.get(USED) || []);
const save = () => store.set(KEY, S);

/* ---------- small helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const col = i => `--c:${BOATS[S.teams[i].boat][1]};--d:${BOATS[S.teams[i].boat][2]}`;
const boat = b => `<img class="pic" src="img/ui/${b}.webp" alt="">`;
const act = (a, v = '') => `data-act="${a}" data-v="${v}"`;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = s => s.toLowerCase().replace(/\u064D/g, 'ي').replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const icon = i => { const [, g, k] = CATS[i], rows = Math.ceil(CATS.filter(c => c[1] === g).length / 6); return `<i style="background-image:url(img/g/${g}.webp);background-position:${(k % 6) * 20}% ${rows > 1 ? Math.floor(k / 6) / (rows - 1) * 100 : 0}%"></i>`; };
const MENU = `<button class="menu" ${act('menu')} aria-label="القائمة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>`;
const brand = () => `<div class="brand">${MENU}<button class="logo" ${act('menu')} aria-label="فريقين، القائمة">فريقين</button></div>`;
let toastT;
function toast(t) { toastEl.textContent = t; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600); }

// Question text: verses, emoji puzzles and dotless words each need their own lettering.
function rich(q) {
  let m = q.match(/^(.*?):\s*([^:]*[\u0670\u0671\u06D6-\u06ED][^:]*?)؟?$/);
  if (m) return `${esc(m[1])}؟<span class="aya">${esc(m[2])}</span>`;
  m = q.match(/^(.*?)\s*(\p{Extended_Pictographic}.*|\p{Regional_Indicator}.*)$/u);
  if (m && m[1]) return `${esc(m[1])}<span class="emo">${esc(m[2])}</span>`;
  m = q.match(/^(.*?):\s*([^:]*[\u066E\u066F\u06A1][^:]*)$/);
  if (m) return `${esc(m[1])}<span class="emo naked">${esc(m[2])}</span>`;
  return esc(q);
}

/* ---------- the family lock ---------- */
let key = null, code = '';
const get = async p => { const r = await fetch(p); if (!r.ok) throw new Error(r.status); return r; };
// a sealed file: 12 bytes to start the cipher, then the content (AES-GCM)
const sealed = async p => { const b = new Uint8Array(await (await get(p + '.bin')).arrayBuffer()); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12)); };
const json = async n => LOCK ? JSON.parse(new TextDecoder().decode(await sealed('data/' + n))) : (await get(`data/${n}.json`)).json();
async function unlock(text) {
  const c = text.toLowerCase().replace(/[^a-z0-9]/g, ''), hex = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16));
  if (c.length < 8) return false;
  const l = await (await get('data/lock.json')).json(), raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveKey']);
  key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: hex(l.salt), iterations: l.rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hex(l.iv) }, key, hex(l.test)); } catch { key = null; return false; }
  code = c; store.set(CODE, c); return true;
}
// the family's pictures: number -> address, opened when a question needs them
const FAM = new Map();
const famPic = async n => { if (!FAM.has(n)) FAM.set(n, URL.createObjectURL(new Blob([await sealed('media/fam/' + n)], { type: 'image/webp' }))); return FAM.get(n); };
const fam = x => { const h = O(x).h; return LOCK && h ? { src: FAM.get(h[0]), n: h[0], name: h[1] } : null; };

/* ---------- questions ---------- */
const files = {};
function loadGroup(g) {
  return files[g] ||= json(`g${g}`).catch(e => { delete files[g]; throw e; });
}
// pictures and sounds come in files of their own: data/p12.json pictures, data/fl.json the flags, data/s12.json sounds; {name: file}
const packs = {}, PICS = {};
const file = pic => WEB ? `media/${pic}.${/^s\d/.test(pic) ? 'mp3' : 'webp'}` : PICS[pic];
function loadPack(d) {
  if (WEB) return Promise.resolve();
  return packs[d] ||= fetch(`data/${d}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { for (const k in j) PICS[`${d}/${k}`] = `data:${/^s\d/.test(d) ? 'audio/mpeg' : 'image/webp'};base64,` + j[k]; }).catch(e => { delete packs[d]; throw e; });
}
const src = pic => file(pic) ? `src="${file(pic)}"` : `data-pic="${pic}"`;
const need = x => { const o = O(x); return [o.p, o.r, o.s, o.y && 'fl/'].filter(Boolean).map(p => p.split('/')[0]); };

// pictures of the players' own, chosen from this device. Each file's name starts with its number in the picture guide (2001.jpg).
// They are kept in this browser only and are never sent anywhere. MINE: number -> address, WHO: question -> [number, what it shows]
const MINE = new Map(), WHO = {}, GUIDE = {};
let dbase;
const done = q => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const pics = async mode => (await (dbase ||= (() => { const q = indexedDB.open('fariqain-pics', 1); q.onupgradeneeded = () => q.result.createObjectStore('pics'); return done(q); })().catch(e => { dbase = null; throw e; }))).transaction('pics', mode).objectStore('pics');
const guide = async () => {
  if (Object.keys(GUIDE).length) return;
  Object.assign(GUIDE, await json('mine')); for (const n in GUIDE) GUIDE[n][1].forEach(q => { WHO[q] = [n, GUIDE[n][0]]; });
};
async function loadMine() {
  const s = await pics('readonly'), [keys, blobs] = await Promise.all([done(s.getAllKeys()), done(s.getAll())]);
  keys.forEach((k, i) => MINE.set(k, URL.createObjectURL(blobs[i]))); if (keys.length) await guide();
}
const mine = x => { const w = WHO[x.q[0]]; return w && MINE.has(w[0]) && !O(x).v ? { src: MINE.get(w[0]), name: w[1] } : null; };
const nPics = n => n === 1 ? 'صورة واحدة' : n === 2 ? 'صورتين' : n % 100 > 2 && n % 100 < 11 ? n + ' صور' : n + ' صورة';
const TYPE = { png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif' };
// the pictures inside a zip file: [name, file]
async function unzip(f) {
  const b = new Uint8Array(await f.arrayBuffer()), d = new DataView(b.buffer), out = [];
  let e = b.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) return out;
  for (let n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true); n-- && d.getUint32(p, true) === 0x02014b50;) {
    const how = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), len = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + len)), ext = name.match(/\.(jpe?g|png|webp|gif|avif)$/i)?.[1].toLowerCase();
    p += 46 + len + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); if (!ext) continue;
    const from = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), raw = new Blob([b.subarray(from, from + size)]), type = TYPE[ext] || 'image/jpeg';
    out.push([name, new Blob([how ? await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : raw], { type })]);
  }
  return out;
}
// opens the picture, so a broken file never enters the game, and makes a very large one smaller
async function fit(f) {
  const i = await createImageBitmap(f);
  try { // a phone runs out of memory if hundreds of opened pictures are left open
    const k = Math.min(1, 1200 / Math.max(i.width, i.height)); if (k === 1 && f.size < 6e5) return f;
    const c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', .86));
  } finally { i.close(); }
}
async function addPics(list, say) {
  await guide(); const all = []; let ok = 0, other = 0, kept = true;
  for (const f of list) { if (/\.zip$/i.test(f.name)) all.push(...await unzip(f)); else all.push([f.name, f]); }
  for (const [name, f] of all) {
    const n = name.split(/[\\/]/).pop().match(/^\s*(\d{4})(?!\d)/)?.[1];
    if (!GUIDE[n]) { other++; continue; }
    let b; try { b = await fit(f); } catch { other++; continue; }
    if (MINE.has(n)) URL.revokeObjectURL(MINE.get(n)); MINE.set(n, URL.createObjectURL(b)); ok++;
    if (kept) try { await done((await pics('readwrite')).put(b, n)); } catch { kept = false; } // they still show until the page is closed
    if (!(ok % 20)) say(ok, all.length);
  }
  if (ok) navigator.storage?.persist?.().catch(() => {});
  return [ok, other, kept];
}

const wait = ms => new Promise(r => setTimeout(r, ms));
const fillPics = () => { fillFam(); fillPacks(); };
// if a family picture does not arrive, the question's other picture takes its place
const fillFam = () => app.querySelectorAll('img[data-fam]').forEach(i => famPic(i.dataset.fam).then(u => { i.src = u; }).catch(() => { delete O(S.cells[S.cur]).h; if (S.screen === 'a') show(); }));
const fillPacks = () => app.querySelectorAll('img[data-pic]').forEach(i => loadPack(i.dataset.pic.split('/')[0]).then(() => { i.src = PICS[i.dataset.pic]; }).catch(() => toast('لم تصل الصورة. تأكدوا من الإنترنت.')));
// row: [number, category, level, question, answer, extras]
async function deal(cat, level, n, skip = []) {
  const all = (await loadGroup(CATS[cat][1])).filter(r => r[1] === cat && r[2] === level);
  let free = all.filter(r => !used.has(r[0]) && !skip.includes(r[0]));
  if (free.length < n) { // every question of this level was played: start the level over
    all.forEach(r => used.delete(r[0]));
    free = all.filter(r => !skip.includes(r[0]));
  }
  return shuffle(free).slice(0, n);
}
const markUsed = n => { used.add(n); store.set(USED, [...used]); };

// the pictures of the round come down while the teams play, so each is ready when its answer opens
const fetchAhead = cells => { if (WEB) cells.forEach(x => { [O(x).p, !fam(x) && O(x).r].forEach(p => { if (p) new Image().src = file(p); }); if (fam(x)) famPic(fam(x).n).catch(() => {}); }); };
// a round kept on this device from before an update takes the questions as they are now, pictures included
async function renew(cells) {
  await Promise.all(cells.map(async x => { const row = (await loadGroup(CATS[x.c][1])).find(q => q[0] === x.q[0] && q[1] === x.c); if (row) x.q = row; }));
  fetchAhead(cells.filter(x => x.win === null));
}

async function startBoard() {
  app.innerHTML = `<div class="load"><div role="status">نحضّر الأسئلة…</div></div>`;
  try {
    const cells = [];
    for (const p of S.picks) for (const l of LEVELS) (await deal(p.c, l, 2)).forEach(q => cells.push({ c: p.c, l, q, win: null, pts: 0, by: null, x2: false }));
    // pictures that are late still arrive during play
    fetchAhead(cells);
    await Promise.race([Promise.allSettled([...new Set(cells.flatMap(need))].map(loadPack)), wait(9000)]);
    Object.assign(S, { cells, turn: Math.random() < .5 ? 0 : 1, cur: -1, armed: false, screen: 'board' });
    S.teams.forEach(t => Object.assign(t, { score: 0, life: { x2: 1, two: 1, swap: 1 } }));
    show();
    toast(`البداية مع ${S.teams[S.turn].name}`);
  } catch {
    app.innerHTML = `<div class="load"><div role="alert">لم تصل الأسئلة. تأكدوا من الإنترنت.<button class="btn y" ${act('go')}>حاولوا مرة أخرى</button></div></div>`;
  }
}

/* ---------- sound ---------- */
let ctx;
function tone(f, at = 0, len = .16, type = 'triangle', vol = .22) {
  if (!S.sound || !ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
}
const sfx = {
  tap: () => tone(520, 0, .07, 'sine', .12), open: () => { tone(392); tone(587, .09); }, tick: () => tone(980, 0, .06, 'square', .05),
  over: () => { tone(330, 0, .3, 'sawtooth', .14); tone(247, .28, .5, 'sawtooth', .14); }, good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .22)),
  bell: () => [0, .28, .56].forEach(t => { tone(1175, t, .5, 'sine', .4); tone(1760, t, .4, 'sine', .22); }), none: () => tone(262, 0, .25, 'sine', .16), win: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .14, .3))
};
addEventListener('pointerdown', () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* no sound on this device */ } }, true);

// a question's sound clip: an audio element, or the sound engine where the page may not play one
let clip = null;
function hush() { const c = clip; clip = null; if (c) { c.stop(); app.querySelector('.hear')?.classList.remove('on'); } }
async function hear(done) {
  hush();
  const id = O(S.cells[S.cur]).s, b = app.querySelector('.hear'), me = clip = { stop() {} };
  const end = () => { if (clip !== me) return; hush(); if (b) b.lastElementChild.textContent = 'أعيدوا المقطع'; done?.(); };
  b?.classList.add('on');
  try {
    if (!file(id)) await loadPack(id.split('/')[0]);
    if (clip !== me) return;
    const a = new Audio(file(id)); a.onended = end; me.stop = () => a.pause();
    try { await a.play(); } catch (e) {
      if (e.name === 'NotAllowedError' || !ctx || WEB) throw e;
      const buf = await ctx.decodeAudioData(Uint8Array.from(atob(PICS[id].split(',')[1]), c => c.charCodeAt(0)).buffer);
      if (clip !== me) return;
      const n = ctx.createBufferSource(); n.buffer = buf; n.connect(ctx.destination); n.onended = end; me.stop = () => { n.onended = null; n.stop(); }; n.start();
    }
  } catch (e) {
    if (clip !== me) return;
    hush(); if (e.name !== 'NotAllowedError') toast('لم يصل المقطع. تأكدوا من الإنترنت ثم اضغطوا الزر.');
  }
}
const hearBtn = (t = 'اسمعوا المقطع') => `<button class="hear" ${act('hear')}><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/><g class="w"><rect x="3" y="9" width="3" height="6" rx="1.5"/><rect x="8" y="5" width="3" height="14" rx="1.5"/><rect x="13" y="8" width="3" height="8" rx="1.5"/><rect x="18" y="4" width="3" height="16" rx="1.5"/></g></svg><span>${t}</span></button>`;

/* ---------- the question's own video ---------- */
// m: [file, 1 = it has sound]. It plays inside the question, with nothing written over it.
async function film(done) {
  hush();
  const v = app.querySelector('.film'), b = app.querySelector('.hear'), me = clip = { stop() { v.pause(); } };
  const end = () => { if (clip !== me) return; hush(); b.lastElementChild.textContent = 'أعيدوا المقطع'; done?.(); };
  b.classList.add('on'); v.muted = !S.sound; v.onended = end; if (v.currentTime) v.currentTime = 0;
  try { await v.play(); } catch (e) { if (clip !== me) return; hush(); if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') toast('لم يصل المقطع. تأكدوا من الإنترنت ثم اضغطوا الزر.'); }
}

/* ---------- YouTube clips ---------- */
// v: [video, start second, 1 = the picture is part of the question]. YouTube shows the title for the first seconds,
// so both teams close their eyes: until the bell after EYES seconds, or until the clip ends where the picture gives the answer away.
const EYES = 6, CLIP = 15;
let ytApi;
const loadYT = () => ytApi ||= new Promise((ok, no) => {
  window.onYouTubeIframeAPIReady = ok;
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; document.head.append(s); setTimeout(no, 15000);
}).catch(() => { ytApi = null; throw new Error('no player'); });
const sayEyes = see => see ? 'غمّضوا عيونكم قبل التشغيل، وافتحوها عند الجرس' : 'غمّضوا عيونكم واسمعوا، وافتحوها عند الجرس';
async function watch(done) {
  hush();
  const [id, at, see] = O(S.cells[S.cur]).v, from = see ? Math.max(0, at - EYES) : at, len = see ? EYES + CLIP : CLIP;
  const panel = app.querySelector('.panel'), b = panel.querySelector('.hear'), say = panel.querySelector('.eyes'), tv = panel.querySelector('.tv');
  let poll, hint, player, open = false;
  const me = clip = { stop() { clearInterval(poll); clearTimeout(hint); try { player?.destroy(); } catch { /* the player is gone already */ } tv.innerHTML = ''; panel.classList.remove('run'); say.textContent = ''; } };
  const end = () => { if (clip !== me) return; hush(); toast(see ? 'انتهى المقطع. ما الجواب؟' : 'افتحوا عيونكم! ما الجواب؟'); if (!open) sfx.bell(); fitAll(); done?.(); };
  const fail = () => { if (clip !== me) return; hush(); say.innerHTML = `<span>هذا المقطع لا يعمل الآن.</span><button class="btn y" ${act('other')}>هاتوا سؤالًا آخر</button>`; say.classList.add('bad'); fitAll(); };
  b.classList.add('on'); b.lastElementChild.textContent = 'أوقفوا المقطع'; say.classList.remove('bad'); say.textContent = sayEyes(see); panel.classList.add('run'); tv.innerHTML = '<div></div>';
  try { await loadYT(); } catch { return fail(); }
  if (clip !== me) return;
  const tick = () => {
    const t = (player.getCurrentTime?.() || 0) - from;
    if (see && !open && t >= EYES) { open = true; sfx.bell(); say.textContent = 'افتحوا عيونكم وشاهدوا!'; }
    if (t >= len) end();
  };
  player = new YT.Player(tv.firstElementChild, {
    width: '100%', height: '100%', videoId: id, host: 'https://www.youtube-nocookie.com',
    playerVars: { autoplay: 1, start: Math.floor(from), controls: 0, playsinline: 1, rel: 0, fs: 0, disablekb: 1, iv_load_policy: 3 },
    events: {
      onReady: e => { if (clip === me) { e.target.playVideo(); hint = setTimeout(() => { if (clip === me && !poll) say.textContent = 'عيونكم مغمضة. واحد منكم يتخطى الإعلان، أو يضغط زر التشغيل'; }, 3500); } },
      onStateChange: e => { if (clip !== me) return; if (e.data === 1 && !poll) { clearTimeout(hint); say.textContent = sayEyes(see); poll = setInterval(tick, 200); } if (e.data === 0) end(); },
      onError: fail
    }
  });
}

/* ---------- clock ---------- */
let ticking = null, endAt = 0;
function clock(run) {
  clearInterval(ticking); ticking = null;
  if (run && S.left > 0) {
    endAt = performance.now() + S.left * 1000;
    ticking = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt - performance.now()) / 1000));
      if (left === S.left) return;
      S.left = left;
      if (left && left <= 10) sfx.tick();
      if (!left) { clock(false); sfx.over(); toast('انتهى الوقت'); }
      if (left % 5 === 0) save();
      paintClock();
    }, 150);
  }
  paintClock();
}
function paintClock() {
  const sun = app.querySelector('.sun'); if (!sun) return;
  sun.querySelector('output').textContent = S.left;
  sun.classList.toggle('low', S.left <= 10);
  const full = secs(), lit = Math.ceil(S.left / (full / 12));
  sun.querySelectorAll('.ray').forEach((r, i) => r.style.opacity = i >= 12 - lit ? 1 : .22);
  const b = app.querySelector('[data-act=time]');
  if (b) { b.textContent = ticking ? 'أوقف الوقت' : S.left === full ? 'ابدأ الوقت' : S.left ? 'أكمل الوقت' : 'أعد الوقت'; }
}

/* ---------- views ---------- */
const view = {
  start() {
    const card = i => `<div class="tcard" style="${col(i)}">${boat(S.teams[i].boat)}<div>
      <input id="name${i}" type="text" maxlength="14" autocomplete="off" value="${esc(S.teams[i].name)}" aria-label="اسم الفريق ${i ? 'الثاني' : 'الأول'}">
      <div class="sails">${Object.keys(BOATS).map(b => `<button class="sail" ${act('boat', i + b)} aria-label="القارب ${BOATS[b][0]}" aria-pressed="${S.teams[i].boat === b}" ${S.teams[1 - i].boat === b ? 'disabled' : ''}>${boat(b)}</button>`).join('')}</div></div></div>`;
    return `<main class="start"><div class="head"><img class="pic" src="img/ui/start.webp" alt=""><h1 class="logo big">فريقين</h1></div>
      <div class="teams">${card(0)}${card(1)}</div>
      <div class="row"><button class="btn y" ${act('toPick')}>اختاروا الفئات</button><button class="btn" ${act('rules')}>كيف نلعب؟</button>${WEB && !LOCK ? `<button class="btn" ${act('mine')}>صور من جهازكم</button>` : ''}</div></main>`;
  },
  pick() {
    return `<main class="pick"><div class="top"><h1>كل فريق يختار ثلاث فئات</h1><input id="find" class="search" type="search" placeholder="ابحثوا عن فئة" aria-label="ابحثوا عن فئة" value="${esc(S.find)}">${brand()}</div>
      <div class="chips">${WEB ? `<button class="chip" ${act('group', ALLCLIPS)} aria-pressed="${!S.find && S.group === ALLCLIPS}">فئات المقاطع</button>` : ''}${GROUPS.map((g, i) => `<button class="chip" ${act('group', i)} aria-pressed="${!S.find && S.group === i}">${esc(g)}</button>`).join('')}</div>
      <div class="tiles">${tiles()}</div><div class="tray">${tray()}</div></main>`;
  },
  board() {
    const plate = i => `<button class="plate ${i ? 'b' : ''} ${S.turn === i ? 'on' : ''}" style="${col(i)}" ${act('team', i)} aria-label="${esc(S.teams[i].name)}، ${S.teams[i].score} نقطة${S.turn === i ? '، دورهم الآن' : ''}">${boat(S.teams[i].boat)}<span class="n">${esc(S.teams[i].name)}</span><span class="s">${S.teams[i].score}</span>${S.turn === i ? '<span class="turn">دورهم الآن</span>' : ''}</button>`;
    const cell = (x, k) => x.win === null
      ? `<button class="val v${x.l}" ${act('open', k)} aria-label="${esc(CATS[x.c][0])}، ${x.l}">${x.l}</button>`
      : `<button class="val done" ${act('review', k)} aria-label="${esc(CATS[x.c][0])}، ${x.l}، ${x.win < 0 ? 'لم يجب أحد' : 'أجاب ' + esc(S.teams[x.win].name)}، راجعوا السؤال">${x.win < 0 ? '' : boat(S.teams[x.win].boat)}</button>`;
    const set = i => `<div class="set ${i ? 'b' : ''} ${S.turn === i ? '' : 'rest'}" style="${col(i)}">${Object.keys(LIFE).map(k => lifeBtn(i, k)).join('')}</div>`;
    const cats = S.picks.map((p, c) => {
      const at = c * 6, side = o => `<div class="col">${[0, 2, 4].map(r => cell(S.cells[at + r + o], at + r + o)).join('')}</div>`;
      return `<section class="cat">${side(0)}<div class="mid"><img src="img/c/${p.c}.webp" alt=""><b>${esc(CATS[p.c][0])}</b></div>${side(1)}</section>`;
    }).join('');
    const left = S.cells.filter(x => x.win === null).length;
    return `<main class="board"><div class="scores">${plate(0)}${brand()}${plate(1)}</div><div class="grid">${cats}</div>
      ${left ? `<div class="lifes">${set(0)}<div class="left">${left > 10 ? `بقي ${left} سؤالًا` : left === 1 ? 'بقي سؤال واحد' : left === 2 ? 'بقي سؤالان' : `بقيت ${left} أسئلة`}</div>${set(1)}</div>` : `<div class="finish"><button class="btn y" ${act('end')}>أعلنوا الفائز</button></div>`}</main>`;
  },
  q() {
    const x = S.cells[S.cur], [, , , q] = x.q, o = O(x), side = o.y || o.p || o.m;
    const text = !o.k ? rich(q) : taboo(x) ? 'اشرح الكلمة لفريقك دون الكلمات الممنوعة' : esc(q);
    return `<main class="play" style="${col(S.turn)}">${top()}
      <section class="panel ${side ? 'withpic' : ''} ${o.m ? 'withfilm' : ''}"><img class="isle pic" src="img/c/${x.c}.webp" alt="">${sun()}${tag(x)}
      ${o.m ? `<video class="shot film" src="media/m/${o.m[0]}.mp4" poster="media/m/${o.m[0]}.jpg" playsinline preload="auto"></video>` : o.y ? career(o.y) : o.p ? `<img class="shot ${/^fl/.test(o.p) ? 'flag' : 'photo'}" ${src(o.p)} alt="صورة السؤال">` : ''}
      <h1 class="ask fit" data-max="${side ? 44 : o.v ? 46 : o.k || o.s ? 56 : 76}" data-tall="${side ? 24 : o.k ? 28 : o.v ? 30 : o.s ? 36 : 40}"><span>${text}</span></h1>
      ${o.k ? secret(x) : ''}${o.v ? clipBox(o.v) + hearBtn('شغّلوا المقطع') : ''}${o.s ? hearBtn() : ''}${o.m ? hearBtn('شغّلوا المقطع') : ''}
      ${S.two ? '<p class="note">لهم جوابان على هذا السؤال</p>' : ''}</section>
      <div class="foot"><div class="set">${lifeBtn(S.turn, 'two')}${lifeBtn(S.turn, 'swap')}</div>
      <div class="go"><button class="btn" ${act('time')}>ابدأ الوقت</button><button class="btn y" ${act('answer')}>أظهر الإجابة</button></div></div></main>`;
  },
  a() {
    const x = S.cells[S.cur], [, , , q, a] = x.q, o = O(x), g = CATS[x.c][1];
    const give = i => { const p = x.l * (x.x2 && x.by === i ? 2 : 1); return `<button class="btn t" style="${col(i)}" ${act('award', i)} ${S.edit ? `aria-pressed="${x.win === i}"` : ''}>${boat(S.teams[i].boat)}<span class="nm">${esc(S.teams[i].name)}</span><span dir="ltr">+${p}</span></button>`; };
    const own = mine(x) || fam(x), fig = o.m ? `<figure class="fig"><video class="real" src="media/m/${o.m[0]}.mp4" poster="media/m/${o.m[0]}.jpg" autoplay muted loop playsinline></video></figure>` : own ? `<figure class="fig own"><img class="real" ${own.src ? `src="${own.src}"` : `data-fam="${own.n}"`} alt="">${own.name === String(a) ? '' : `<figcaption>${esc(own.name)}</figcaption>`}</figure>` : o.v ? `<div class="fig tv"><iframe src="https://www.youtube-nocookie.com/embed/${o.v[0]}?start=${o.v[1]}&rel=0&playsinline=1" title="المقطع" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : o.b ? `<div class="fig dots">${o.b.split(' ').map(c => `<i style="background:${c}"></i>`).join('')}</div>`
      : o.r ? `<figure class="fig ${/^fl/.test(o.r) ? 'flag' : ''}"><img class="real" ${src(o.r)} alt="">${o.f ? `<figcaption>${esc(o.f)}</figcaption>` : ''}</figure>` : '';
    return `<main class="play ans" style="${col(x.by ?? S.turn)}">${top(S.edit)}
      <section class="panel ${fig ? 'two' : ''}">${fig || `<img class="isle pic pop" src="img/c/${x.c}.webp" alt="">`}
      <p class="small">${rich(q)}</p><h1 class="fit" data-max="${fig ? 92 : 112}" data-tall="${fig ? 48 : 76}"><span>${esc(a)}</span></h1><p class="ask2">من أجاب؟</p></section>
      <div class="awards">${give(0)}${give(1)}<button class="btn" ${act('award', -1)} ${S.edit ? `aria-pressed="${x.win === -1}"` : ''}>لا أحد</button></div></main>`;
  },
  win() {
    const [a, b] = S.teams, d = a.score - b.score, w = d > 0 ? a : b;
    const f = i => `<div class="final" style="${col(i)}">${boat(S.teams[i].boat)}<span>${esc(S.teams[i].name)}</span><b>${S.teams[i].score}</b></div>`;
    const conf = [[4, 8, 21, 0], [75, 6, 21, 140], [23, 1, 14, 60], [63, 2, 14, -50], [1, 50, 15, 200], [83, 50, 15, 30]].map(([x, y, s, r]) => `<img class="conf" src="img/ui/conf.webp" alt="" style="left:${x}%;top:${y}%;width:max(${s}vw,130px);transform:rotate(${r}deg);--r2:${r + 14}deg">`).join('');
    return `<main class="win">${conf}<div class="head"><img class="pic pop" src="img/ui/win.webp" alt=""><h1 class="logo big">${d ? 'فاز ' + esc(w.name) : 'تعادل الفريقان'}</h1></div>
      <div class="finals">${f(0)}${f(1)}</div>
      <div class="row"><button class="btn y" ${act('again')}>جولة ثانية بفئات جديدة</button><button class="btn" ${act('teams')}>غيّروا الفرق</button><button class="btn" ${act('back')}>راجعوا اللوحة</button></div></main>`;
  }
};
// a player's career: [years, club, flag, matches, goals, 1 = on loan]
const career = y => `<div class="career" style="--n:${y.length + 1}"><div class="hd"><span>السنوات</span><span></span><span>النادي</span><span>مباريات</span><span>أهداف</span></div>${y.map(r => `<div><span dir="auto">${esc(r[0])}</span><img ${src('fl/' + r[2])} alt=""><span>${esc(r[1])}${r[5] ? '<small>إعارة</small>' : ''}</span><b>${r[3]}</b><b>${r[4]}</b></div>`).join('')}</div>`;
// acting and drawing: the word travels to one player's phone as a QR code
const taboo = x => CATS[x.c][0] === 'الكلمة الممنوعة';
const banned = x => taboo(x) ? x.q[3].split(':').slice(1).join(':').trim() : '';
qrcode.stringToBytes = t => [...new TextEncoder().encode(t)];
function qr(t, label = 'رمز QR فيه الكلمة السرية') {
  const c = qrcode(0, 'M'); c.addData(t); c.make();
  const n = c.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (c.isDark(r, k)) d += `M${k} ${r}h1v1h-1z`;
  return `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
const secret = x => `<div class="secret">${qr(x.q[4] + (banned(x) ? '\nممنوع: ' + banned(x) : ''))}<div><p>يوجّه ${O(x).k === 2 ? 'الرسّام' : 'لاعب واحد'} كاميرا هاتفه إلى الرمز، فتظهر له الكلمة وحده.</p><button class="btn" ${act('peek')}>بلا هاتف؟ أظهر الكلمة هنا</button></div></div>`;
// a clip plays on the host's phone, so its title never reaches the game's screen; with one device only, it can play here
const clipBox = v => `<div class="secret clipq">${qr(new URL('play/#' + v.join('~'), document.baseURI).href, 'رمز QR يفتح المقطع')}<div><p>يمسح المقدّم الرمز، فيعمل المقطع على هاتفه وحده. وحين ينتهي اضغطوا ابدأ الوقت.</p><button class="btn" ${act('here')}>بلا هاتف ثانٍ؟ شغّلوه هنا</button></div></div><p class="eyes" role="status"></p><div class="tv"></div>`;
const top = back => `<div class="bar"><div class="who">${boat(S.teams[S.cells[S.cur].by ?? S.turn].boat)}<span>دور ${esc(S.teams[S.cells[S.cur].by ?? S.turn].name)}</span></div><div class="brand">${back ? `<button class="btn" ${act('back')}>ارجعوا إلى اللوحة</button>` : ''}${brand()}</div></div>`;
const tag = x => `<div class="tagc"><b>${x.l}</b><span>${esc(CATS[x.c][0])}</span>${x.x2 ? '<em>مضاعف</em>' : ''}</div>`;
const sun = () => `<div class="sun">${Array.from({ length: 12 }, (_, i) => `<div class="ray" style="transform:rotate(${i * 30 + 15}deg)"><img src="img/ui/ray.webp" alt=""></div>`).join('')}<img class="disc" src="img/ui/sun.webp" alt=""><output role="timer" aria-label="الثواني الباقية">${S.left}</output></div>`;
function lifeBtn(i, k) {
  const have = S.teams[i].life[k], on = k === 'x2' && S.armed && S.turn === i && S.screen === 'board';
  return `<button class="life ${have || on ? '' : 'off'} ${have && S.screen === 'board' && (S.turn !== i || k !== 'x2') ? 'idle' : ''}" ${act('life', i + k)} ${k === 'x2' ? `aria-pressed="${on}"` : ''} ${have || on ? '' : 'disabled'}>${boat(LIFE[k][0])}${LIFE[k][1]}</button>`;
}
function tiles() {
  const f = plain(S.find.trim()), list = CATS.map((c, i) => i).filter(i => f ? plain(CATS[i][0]).includes(f) || plain(GROUPS[CATS[i][1]]).includes(f) : S.group === ALLCLIPS ? HASCLIP.has(i) : CATS[i][1] === S.group);
  if (!list.length) return `<div class="none">لا توجد فئة بهذا الاسم. جرّبوا كلمة أقصر.</div>`;
  return list.map(i => { const p = S.picks.find(x => x.c === i), ok = isOpen(i); return `<button class="tile ${ok ? '' : 'soon'}" ${act('cat', i)} ${p ? `style="${col(p.t)}"` : ''} aria-pressed="${!!p}">${icon(i)}<b>${esc(CATS[i][0])}</b>${ok ? '' : '<span class="tag">قريبًا</span>'}</button>`; }).join('');
}
function tray() {
  const side = t => { const l = S.picks.filter(p => p.t === t); return `<div class="side ${t ? 'b' : ''}" style="${col(t)}">${boat(S.teams[t].boat)}${[0, 1, 2].map(k => l[k] ? `<button class="slot full" ${act('cat', l[k].c)} aria-label="احذفوا ${esc(CATS[l[k].c][0])}">${icon(l[k].c)}</button>` : '<span class="slot"></span>').join('')}</div>`; };
  const n = 6 - S.picks.length;
  return `${side(0)}<div class="row"><button class="btn" ${act('dice')}><img class="pic" src="img/ui/dice.webp" alt="">اختر لنا</button>${n ? `<div class="btn wait" role="status">${['', 'بقيت فئة واحدة', 'بقيت فئتان', 'بقيت ثلاث فئات', 'بقيت أربع فئات', 'بقيت خمس فئات', 'اختاروا ست فئات'][n]}</div>` : `<button class="btn y" ${act('go')}>ابدؤوا اللعب</button>`}</div>${side(1)}`;
}

/* ---------- drawing ---------- */
function show() {
  clock(false); hush(); toastEl.classList.remove('show');
  app.innerHTML = view[S.screen](); fillPics();
  if (S.screen === 'q') paintClock();
  fitAll(); save();
}
function paintPick() {
  const t = app.querySelector('.tiles'), y = t.scrollTop; t.innerHTML = tiles(); t.scrollTop = y;
  app.querySelector('.tray').innerHTML = tray();
  app.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', !S.find && S.group === +c.dataset.v));
  save();
}
function fitAll() {
  const tall = innerWidth <= innerHeight, u = tall ? Math.min(innerWidth / 390, innerHeight / 740) : Math.min(innerWidth / 1440, innerHeight / 810);
  app.querySelectorAll('.fit').forEach(el => {
    const s = el.firstElementChild; let lo = 12, hi = (tall ? el.dataset.tall : el.dataset.max) * u;
    const ok = px => { el.style.fontSize = px + 'px'; return s.offsetHeight <= el.clientHeight && s.scrollWidth <= el.clientWidth + 1; };
    if (ok(hi)) return;
    for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; ok(m) ? lo = m : hi = m; }
    ok(lo);
  });
}
addEventListener('resize', fitAll);
document.fonts?.ready.then(fitAll);

/* ---------- rules of play ---------- */
const HASCLIP = new Set(CATS.flatMap((c, i) => c[5] ? [i] : [])); // in a trial, the dice picks clip categories only
const side = () => { const a = S.picks.filter(p => p.t === 0).length, b = S.picks.length - a; return a <= b && a < 3 ? 0 : 1; };
function begin() {
  const x = S.cells[S.cur], img = app.querySelector('.shot'), at = S.cur, n = x.q[0];
  if (O(x).k) return;
  if (O(x).v) return; // the clip plays on the host's phone, and the teams start the clock after it
  const run = () => { if (S.screen === 'q' && S.cur === at && S.cells[at].q[0] === n && !ticking && S.left === secs()) clock(true); };
  if (O(x).m) return film(run);
  if (O(x).s) return S.sound ? hear(run) : undefined; // the time starts when the clip ends
  if (!img || (img.src && img.complete)) return run();
  img.addEventListener('load', run); img.addEventListener('error', run); setTimeout(run, 5000);
}
function award(w) {
  const x = S.cells[S.cur];
  if (x.win !== null && x.win >= 0) S.teams[x.win].score -= x.pts;
  x.pts = w < 0 ? 0 : x.l * (x.x2 && x.by === w ? 2 : 1);
  if (w >= 0) S.teams[w].score += x.pts;
  x.win = w;
  w < 0 ? sfx.none() : sfx.good();
  if (!S.edit) S.turn = 1 - x.by;
  const over = S.cells.every(c => c.win !== null);
  const wasEdit = S.edit;
  Object.assign(S, { edit: false, cur: -1, two: false, left: 60, screen: over && !wasEdit ? 'win' : 'board' });
  show();
  if (S.screen === 'win') setTimeout(sfx.win, 300);
}
async function swap(free) {
  const x = S.cells[S.cur], mates = S.cells.map(c => c.q[0]);
  const [q] = await deal(x.c, x.l, 1, mates);
  if (!q) return toast('لا يوجد سؤال بديل في هذه الفئة');
  if (!free) S.teams[S.turn].life.swap = 0;
  x.q = q; markUsed(q[0]); Object.assign(S, { left: secs(x), two: false }); show(); begin(); sfx.open();
}

const go = {
  toPick() { S.screen = 'pick'; show(); },
  boat(v) { S.teams[+v[0]].boat = v.slice(1); show(); },
  group(v) { S.group = +v; S.find = ''; app.querySelector('#find').value = ''; app.querySelector('.tiles').scrollTop = 0; paintPick(); },
  cat(v) {
    const c = +v, at = S.picks.findIndex(p => p.c === c);
    if (!isOpen(c)) return toast('هذه الفئة تنتظر مقاطعها، وستُفتح قريبًا');
    if (at >= 0) S.picks.splice(at, 1); else if (S.picks.length < 6) { S.picks.push({ c, t: side() }); loadGroup(CATS[c][1]).catch(() => {}); if (CATS[c][4]) loadPack(CATS[c][4]).catch(() => {}); new Image().src = `img/c/${c}.webp`; } else return toast('اخترتم ست فئات. احذفوا واحدة لتبدلوها.');
    sfx.tap(); paintPick();
  },
  dice() {
    if (S.picks.length === 6) S.picks = [];
    while (S.picks.length < 6) { const c = Math.floor(Math.random() * CATS.length); if (isOpen(c) && (!TRY || HASCLIP.has(c)) && !S.picks.some(p => p.c === c)) S.picks.push({ c, t: side() }); }
    S.picks.forEach(p => { loadGroup(CATS[p.c][1]).catch(() => {}); if (CATS[p.c][4]) loadPack(CATS[p.c][4]).catch(() => {}); }); sfx.open(); paintPick();
  },
  go() { S.picks.sort((a, b) => a.t - b.t); startBoard(); },
  open(v) {
    const x = S.cells[+v]; x.by = S.turn; x.x2 = S.armed;
    if (S.armed) S.teams[S.turn].life.x2 = 0;
    markUsed(x.q[0]); Object.assign(S, { cur: +v, armed: false, two: false, left: secs(x), edit: false, screen: 'q' });
    show(); sfx.open(); begin();
  },
  review(v) { Object.assign(S, { cur: +v, edit: true, screen: 'a' }); show(); },
  back() { Object.assign(S, { edit: false, cur: -1, screen: 'board' }); show(); },
  time() { if (!S.left) S.left = secs(); clock(!ticking); save(); },
  here() { box(`<h2>غمّضوا عيونكم أولًا</h2><p>يعرض يوتيوب عنوان المقطع في بدايته، وقد يكشف الجواب. افتحوا عيونكم عند الجرس.</p><button class="btn y" ${act('hereGo')}>شغّلوا المقطع</button><button class="btn" ${act('close')}>ارجعوا</button>`); },
  hereGo() { dlg.close(); go.hear(); },
  other() { swap(true).catch(() => toast('لم يصل السؤال البديل. تأكدوا من الإنترنت.')); },
  hear() { clip ? hush() : (O(S.cells[S.cur]).v ? watch : O(S.cells[S.cur]).m ? film : hear)(() => { if (S.screen === 'q' && !ticking && S.left === secs()) clock(true); }); },
  answer() { S.screen = 'a'; show(); },
  award(v) { award(+v); },
  life(v) {
    const i = +v[0], k = v.slice(1);
    if (S.screen === 'board') {
      if (k !== 'x2') return toast(k === 'two' ? 'جوابان: تُستعمل بعد فتح السؤال' : 'بدّل السؤال: تُستعمل بعد فتح السؤال');
      if (i !== S.turn) return toast(`الدور الآن مع ${S.teams[S.turn].name}`);
      S.armed = !S.armed; sfx.tap(); show(); if (S.armed) toast('اختاروا السؤال الذي ستتضاعف نقاطه'); return;
    }
    if (k === 'two') { S.teams[i].life.two = 0; S.two = true; const run = !!ticking; show(); clock(run); sfx.tap(); }
    if (k === 'swap') swap().catch(() => toast('لم يصل السؤال البديل. تأكدوا من الإنترنت.'));
  },
  again() { const t = S.teams, s = S.sound; S = fresh(t); S.sound = s; S.screen = 'pick'; show(); },
  teams() { const t = S.teams, s = S.sound; S = fresh(t); S.sound = s; show(); },
  end() { dlg.close(); S.screen = 'win'; show(); sfx.win(); },

  /* dialogs */
  close() { dlg.close(); },
  menu() {
    const play = S.cells.length && ['board', 'q', 'a'].includes(S.screen), full = document.fullscreenEnabled;
    box(`<h2>القائمة</h2><button class="btn y" ${act('close')}>أكملوا اللعب</button>
      <button class="btn" ${act('sound')}>${S.sound ? 'أطفئوا الأصوات' : 'شغّلوا الأصوات'}</button>
      ${full ? `<button class="btn" ${act('full')}>${document.fullscreenElement ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}</button>` : ''}
      <button class="btn" ${act('rules')}>كيف نلعب؟</button>${WEB ? `<button class="btn" ${act('mine')}>صور من جهازكم</button>` : ''}${LOCK ? `<button class="btn" ${act('link')}>رابط العائلة لجهاز آخر</button>` : ''}
      ${play ? `<button class="btn" ${act('end')}>أنهوا الجولة وأعلنوا الفائز</button><button class="btn" ${act('askNew')}>لعبة جديدة</button>` : S.screen === 'pick' ? `<button class="btn" ${act('teams')}>غيّروا الفرق</button>` : ''}`);
  },
  link() {
    const u = location.origin + location.pathname + '#family=' + code;
    box(`<h2>رابط العائلة</h2><p>امسحوا الرمز من الجهاز الآخر، فتفتح اللعبة ومعها الصور. لا تنشروا الرابط، فكل من يملكه يدخل.</p>${qr(u, 'رمز QR يفتح لعبة العائلة')}<button class="btn y" ${act('copyLink')}>انسخوا الرابط</button><button class="btn" ${act('close')}>ارجعوا إلى اللعبة</button>`);
  },
  copyLink() { const u = location.origin + location.pathname + '#family=' + code, b = dlg.querySelector('[data-act=copyLink]'); navigator.clipboard.writeText(u).then(() => { b.textContent = 'نُسخ الرابط'; }, () => { b.textContent = 'لم يُنسخ. امسحوا الرمز بدلًا منه'; }); },
  // pictures from this device
  mine(note = '') {
    const n = MINE.size, q = [...MINE.keys()].reduce((s, k) => s + (GUIDE[k]?.[1].length || 0), 0), dir = matchMedia('(pointer:fine)').matches && 'webkitdirectory' in document.createElement('input');
    box(`<h2>صور من جهازكم</h2><p>${LOCK ? 'صور العائلة تظهر وحدها، ولا تحتاج إلى أي ملف. ومن هنا تضيفون صورًا أخرى تبقى على هذا الجهاز وحده.' : 'تظهر صوركم مع الإجابات بدل الصور القريبة منها. تبقى على هذا الجهاز وحده، ولا تُرفع إلى الإنترنت.'}</p>
      <p role="status" id="mineN"><b>${note ? note + '<br>' : ''}${n ? `${LOCK ? 'أضفتم من هذا الجهاز' : 'في اللعبة الآن'} ${nPics(n).replace('صورتين', 'صورتان')}، وتظهر في هذا العدد من الأسئلة: ${q}` : LOCK ? 'لم تضيفوا صورًا من هذا الجهاز.' : 'لم تختاروا أي صورة بعد.'}</b></p>
      ${dir ? `<button class="btn y" ${act('pickPics', 'dir')}>اختاروا مجلد الصور</button>` : ''}<button class="btn ${dir ? '' : 'y'}" ${act('pickPics', 'zip')}>اختاروا ملف zip</button>${dir ? '' : `<button class="btn" ${act('pickPics', 'photos')}>اختاروا الصور نفسها</button>`}
      <p>يبدأ اسم كل صورة برقمها في الدليل، مثل <span dir="ltr">2001.jpg</span>${dir ? '' : '. افتحوا اللعبة كل مرة من المتصفح نفسه، فلكل متصفح صوره.'}</p>
      ${n ? `<button class="btn" ${act('dropPics')}>احذفوا الصور من اللعبة</button>` : ''}<button class="btn" ${act('close')}>ارجعوا إلى اللعبة</button>`);
  },
  pickPics(how) {
    document.getElementById('picker')?.remove();
    const i = Object.assign(document.createElement('input'), { type: 'file', id: 'picker', multiple: true, hidden: true });
    if (how === 'dir') i.webkitdirectory = true; else if (how === 'photos') i.accept = 'image/*'; // no filter for zip: some phones grey the file out
    i.addEventListener('change', async () => {
      if (!i.files.length) return;
      const say = (k, all) => { const p = document.getElementById('mineN'); if (p) p.textContent = `نضيف الصور: ${k} من ${all}`; }; say(0, i.files.length);
      try { const [ok, other, kept] = await addPics([...i.files], say); if (S.screen === 'a') show(); go.mine((ok ? `أضفنا ${nPics(ok)}.` : 'لم نضف أي صورة.') + (other ? ` ملفات لم نستعملها: ${other}، لأن اسمها لا يبدأ برقم من الدليل أو لأنها لا تفتح.` : '') + (ok && !kept ? ' هذا المتصفح لا يحفظ الصور، فستختفي عند إغلاق الصفحة. افتحوا الرابط في كروم أو سفاري مباشرة، لا في التصفح الخاص ولا من داخل تطبيق آخر.' : '')); }
      catch { go.mine('لم نستطع فتح الصور. تأكدوا من الإنترنت ثم حاولوا مرة ثانية.'); }
      i.remove();
    });
    document.body.append(i); i.click();
  },
  async dropPics() {
    try { await done((await pics('readwrite')).clear()); MINE.forEach(u => URL.revokeObjectURL(u)); MINE.clear(); if (S.screen === 'a') show(); go.mine('حذفنا الصور من اللعبة. ملفاتكم الأصلية باقية في مكانها.'); } catch { toast('لم نستطع الحذف. حاولوا مرة ثانية.'); }
  },
  askNew() { box(`<h2>نبدأ لعبة جديدة؟</h2><p>ستُحذف نقاط هذه الجولة.</p><button class="btn y" ${act('again')}>ابدؤوا لعبة جديدة</button><button class="btn" ${act('close')}>أكملوا هذه الجولة</button>`); },
  sound() { S.sound = !S.sound; save(); go.menu(); },
  full() { const d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).then(() => dlg.close()).catch(() => toast('هذا المتصفح لا يسمح بملء الشاشة')); },
  rules() {
    box(`<h2>كيف نلعب؟</h2><ul><li>انقسموا فريقين، واختاروا لكل فريق ثلاث فئات.</li><li>يختار الفريق صاحب الدور سؤالًا من أي فئة: 200 سهل، و400 متوسط، و600 صعب.</li><li>لكل سؤال وقته: دقيقة لمعظم الأسئلة، وأقل للسريعة، وأكثر للألغاز الصعبة. وفي التمثيل والرسم يقل الوقت كلما زادت النقاط. ثم أظهروا الإجابة، واختاروا من أجاب.</li><li>في التمثيل والرسم يمسح لاعب واحد رمز QR بهاتفه ليرى الكلمة.</li><li>في أسئلة الصوت يعمل المقطع عند فتح السؤال، ويبدأ الوقت بعد أن ينتهي. ويمكنكم إعادته.</li>${WEB ? '<li>في أسئلة المقاطع يمسح المقدّم رمز QR بهاتفه، فيعمل المقطع عنده ولا يظهر عنوانه للفريقين.</li>' : ''}<li>إذا أخطأ الفريق، يمكن للفريق الآخر أن يجيب ويأخذ النقاط.</li><li>ينتقل الدور بعد كل سؤال. ومن جمع نقاطًا أكثر يفوز.</li></ul>
      <ul><li>ضاعف النقاط: اضغطوها قبل اختيار السؤال.</li><li>جوابان: يحق للفريق أن يجيب مرتين.</li><li>بدّل السؤال: سؤال آخر من الفئة والدرجة نفسها.</li></ul>
      <p>السطر الذي تحت صورة الإجابة يقول ما فيها، فقد تكون لمكان أو شيء مرتبط بالجواب.</p><p>كل وسيلة تُستعمل مرة واحدة. ولتصحيح خطأ، اضغطوا السؤال المنتهي أو نقاط الفريق.</p><button class="btn y" ${act('close')}>فهمنا</button><button class="btn" ${act('credits')}>مصادر الصور والأصوات</button>`);
  },
  credits() {
    toast('نجلب القائمة…'); fetch('data/credits.json').then(r => r.json()).then(l => box(`<h2>مصادر الصور والأصوات</h2><p>صور الأسئلة والإجابات من ويكيميديا كومنز برخص حرة، مصغّرة، وقُصّت صور فئة الصورة المقرّبة. المقاطع الصوتية تسجيلات حقيقية من ويكيميديا كومنز وFreesound برخص حرة، وقد قُصّت وضُبط علوّها.${WEB ? ' مقاطع الفيديو تعمل بمشغّل يوتيوب الرسمي، وحقوقها لأصحابها.' : ''} أعلام الدول من مجموعة flag-icons برخصة MIT. أرقام مسيرة اللاعبين من ويكيبيديا، وهي للدوري المحلي. ولا تعبّر الخرائط عن موقف من أي حدود.</p><ul class="cred" dir="ltr">${l.map(c => `<li><a href="${esc(c[3])}" target="_blank" rel="noopener">${esc(c[0])}</a><br>${esc(c[1])}، ${esc(c[2])}</li>`).join('')}</ul><button class="btn y" ${act('close')}>تم</button>`)).catch(() => toast('لم تصل القائمة. تأكدوا من الإنترنت.'));
  },
  team(v) {
    const i = +v, t = S.teams[i];
    box(`<h2>${esc(t.name)}</h2><div class="step"><button class="btn" ${act('pts', i + '-100')} aria-label="انقصوا 100">−100</button><b role="status">${t.score}</b><button class="btn" ${act('pts', i + '+100')} aria-label="زيدوا 100"><span dir="ltr">+100</span></button></div>
      ${S.turn === i ? '' : `<button class="btn" ${act('give', i)}>أعطوهم الدور</button>`}<button class="btn y" ${act('closeTeam')}>تم</button>`);
  },
  pts(v) { const i = +v[0]; S.teams[i].score = Math.max(0, S.teams[i].score + +v.slice(1)); save(); go.team(i); },
  give(v) { S.turn = +v; S.armed = false; dlg.close(); show(); },
  closeTeam() { dlg.close(); show(); },
  peek() {
    const x = S.cells[S.cur], ban = banned(x);
    box(`<h2>للاعب واحد فقط</h2><p>ليلتفت الباقون، ثم اضغط مطولًا لترى الكلمة.</p><button class="peek" id="peek"><span>اضغط هنا مطولًا</span></button><button class="btn y" ${act('ready')}>جاهز، ابدأ الوقت</button>`);
    const p = document.getElementById('peek'), hide = () => { p.innerHTML = '<span>اضغط هنا مطولًا</span>'; }, see = () => { p.innerHTML = `<span><strong>${esc(x.q[4])}</strong>${ban ? `<small>ممنوع: ${esc(ban)}</small>` : ''}</span>`; };
    p.addEventListener('pointerdown', e => { p.setPointerCapture(e.pointerId); see(); }); ['pointerup', 'pointercancel'].forEach(n => p.addEventListener(n, hide));
    p.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); see(); } }); p.addEventListener('keyup', hide); p.addEventListener('blur', hide); p.addEventListener('contextmenu', e => e.preventDefault());
  },
  ready() { dlg.close(); if (!ticking) clock(true); }
};
function box(html) { dlg.innerHTML = `<div class="box">${html}</div>`; if (!dlg.open) dlg.showModal(); }

/* ---------- input ---------- */
addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (e.target === dlg) return dlg.close();
  if (!b || b.disabled) return;
  if (dlg.open && dlg.contains(b) && ['again', 'teams'].includes(b.dataset.act)) dlg.close();
  go[b.dataset.act](b.dataset.v);
});
dlg.addEventListener('close', () => { if (S.screen === 'board' && dlg.querySelector('.step')) show(); });
app.addEventListener('input', e => {
  if (e.target.id === 'find') { S.find = e.target.value; paintPick(); }
  if (/^name\d$/.test(e.target.id)) { const i = +e.target.id.slice(4); S.teams[i].name = e.target.value.trim() || (i ? 'الفريق الثاني' : 'الفريق الأول'); save(); }
});

/* ---------- begin, or carry on with the saved game ---------- */
function boot(kept) {
  const old = kept?.S || store.get(KEY);
  if (old && old.v === 2 && view[old.screen] && (old.screen === 'start' || old.screen === 'pick' || old.cells?.length === 36)) S = Object.assign(fresh(), old);
  if (TRY && S.screen !== 'board') S.group = ALLCLIPS;
  if (LOCK && S.cells?.length === 36 && S.screen !== 'win') {
    app.innerHTML = `<div class="load"><div role="status">نفتح جولتكم…</div></div>`;
    renew(S.cells).catch(() => { /* the round goes on as it was kept */ }).then(ready);
  } else ready();
}
function ready() {
  show();
  if (WEB) loadMine().then(() => { if (S.screen === 'a') show(); }).catch(() => { /* no pictures kept on this device, or none can be */ });
}
// without the family's code there is nothing to show but this door
function gate(note = '') {
  app.innerHTML = `<main class="gate"><img class="pic" src="img/ui/start.webp" alt=""><form class="box" id="gate"><h1>فريقين، لعبة عائلية خاصة</h1><p>افتحوها من رابط العائلة الذي وصلكم، أو اكتبوا رمز العائلة.</p>
    <input id="code" class="search" type="text" dir="ltr" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="رمز العائلة"><button class="btn y">افتحوا اللعبة</button><p role="alert">${note}</p></form></main>`;
  document.getElementById('gate').addEventListener('submit', e => { e.preventDefault(); const c = document.getElementById('code').value; app.querySelector('[role=alert]').textContent = 'نتحقق من الرمز…'; enter(c); });
}
async function enter(c = decodeURIComponent(location.hash.match(/family=([^&]+)/)?.[1] || '') || store.get(CODE) || '') {
  if (!c) return gate();
  if (!crypto.subtle) return gate('هذا المتصفح لا يفتح اللعبة. افتحوا الرابط في كروم أو سفاري.');
  try { if (await unlock(c)) return boot(); gate('الرمز غير صحيح. اطلبوا الرابط من صاحب اللعبة.'); } catch { gate('لم تصل اللعبة. تأكدوا من الإنترنت ثم حاولوا مرة ثانية.'); }
}
addEventListener('hashchange', () => { if (LOCK && /family=/.test(location.hash) && !key) enter(); });
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
LOCK ? enter() : hot?.ready ? hot.ready(boot) : boot(hot?.data);
