// «رحلة الشرارة» — the five stations. Each one is a short script: show, tell, let the child act, check, reward.
import * as A from './art.js';
import {sfx, voice} from './audio.js';
import {
  S, $, el, AR, W, anim, live, ease, setScene, q, qa, g, place, setOn, toSvg, pathTool, say, line, nextBtn, actionBtn, clearActions,
  ring, tapOn, sparkle, floatWord, label, ask, giveCard, award, recordSkill, burst, makeDraggable, returnHome, flyTo,
  currentFlow, loops, lerp, clamp, dist, toast,
} from './core.js';

const hi = () => (S.name ? `يا ${S.name}` : '');

// ================================================================== 1. البطارية — بيت الطاقة (2-1)
export async function stationBattery() {
  setScene(`
    <rect width="1000" height="560" fill="url(#gRoom)"/>
    <g opacity=".9"><rect x="70" y="40" width="210" height="150" rx="14" fill="#0e1238" stroke="#c9b48a" stroke-width="8"/>
      <circle cx="220" cy="90" r="24" fill="#fff4d6"/><circle cx="231" cy="83" r="22" fill="#0e1238"/>
      <circle cx="110" cy="80" r="2.5" fill="#fff"/><circle cx="150" cy="140" r="2" fill="#fff"/><circle cx="250" cy="160" r="2" fill="#fff"/>
      <path d="M175,40 V190 M70,115 H280" stroke="#c9b48a" stroke-width="6"/></g>
    <rect x="0" y="452" width="1000" height="108" fill="#5b3b22"/>
    <path d="M0,480 H1000 M0,512 H1000 M0,540 H1000" stroke="#4a2f1a" stroke-width="3"/>
    <rect x="30" y="430" width="770" height="26" rx="8" fill="url(#gWood)" stroke="#6b4320" stroke-width="4"/>
    <g id="clockG"></g><g id="tvG"></g><g id="carG"></g>
    <g id="bin"><rect x="826" y="400" width="148" height="100" rx="16" fill="#ff9f1c" stroke="#5c2a00" stroke-width="5"/>
      <rect x="826" y="400" width="148" height="28" rx="12" fill="#ffc15e" stroke="#5c2a00" stroke-width="5"/>
      <text class="scene-label small dark" x="900" y="474">بطاريات</text></g>
  `, {theme: 'room', title: 'بيت الطاقة: البطارية', num: '١'});

  // devices
  const clock = g(`<g class="clock">
      <circle r="78" fill="#fff8ea" stroke="#3a2a6e" stroke-width="9"/>
      ${Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${(Math.sin(a) * 60).toFixed(1)}" cy="${(-Math.cos(a) * 60).toFixed(1)}" r="${i % 3 ? 3.5 : 6}" fill="#3a2a6e"/>`; }).join('')}
      <line class="h-hour" x1="0" y1="0" x2="0" y2="-34" stroke="#24163a" stroke-width="8" stroke-linecap="round"/>
      <line class="h-min" x1="0" y1="0" x2="0" y2="-52" stroke="#ff5d6c" stroke-width="5" stroke-linecap="round"/>
      <circle r="7" fill="#24163a"/>
      <rect class="slot-box" x="-34" y="92" width="68" height="34" rx="9" fill="#000" opacity=".25" stroke="#fff" stroke-dasharray="6 6" stroke-width="2.5"/>
      <g class="slot-batt on-only" transform="translate(0 109) scale(.72)">${A.batteryMini()}</g>
    </g>`, '', q('#clockG'));
  place(clock, 690, 160);
  const tv = g(A.tvRemote(), '', q('#tvG')); place(tv, 430, 315, 0.86);
  const car = g(A.toyCar(), '', q('#carG')); place(car, 150, 392, 0.9);

  // the battery the child drags (a new one pops up after each drop)
  const devices = [
    {key: 'clock', node: clock.firstElementChild, x: 690, y: 170, r: 140, say: 'الساعة تعمل! عقاربها تتحرك. البطارية أعطتها الطاقة.'},
    {key: 'tv', node: tv.firstElementChild, x: 520, y: 330, r: 150, say: 'جهاز التحكم يعمل! شغّلنا التلفاز. البطارية أعطته الطاقة.'},
    {key: 'car', node: car.firstElementChild, x: 160, y: 360, r: 150, say: 'السيارة تتحرك! البطارية أعطتها الطاقة.'},
  ];
  const sh = g(A.shirara(), 'sh-scene'); place(sh, 900, 250, 0.9); sh.style.opacity = '0';

  // animate powered devices
  let tAcc = 0;
  loops.add(dt => {
    tAcc += dt;
    if (clock.firstElementChild.classList.contains('is-on')) {
      clock.querySelector('.h-min').setAttribute('transform', `rotate(${(tAcc * 90) % 360})`);
      clock.querySelector('.h-hour').setAttribute('transform', `rotate(${(tAcc * 8) % 360})`);
    }
    if (car.firstElementChild.classList.contains('is-on')) car.querySelectorAll('.spin').forEach(w => w.setAttribute('transform', `rotate(${(-tAcc * 360) % 360})`));
  });

  const bigBatt = g(A.battery(), 'hero-batt'); place(bigBatt, 900, 300, 0.62);
  label(900, 128, 'البطارية', 'big');
  await anim(500, k => { sh.style.opacity = String(k); place(sh, 900, lerp(330, 210, k), 0.9); }, ease.outBack);
  sfx.spark(); sparkle(900, 210);
  await line(`${hi() ? hi() + '، ' : ''}هذه هي البطارية، بيتي! في داخلها طاقة كهربائية.`);
  await line('انظر: الساعة، وجهاز التحكم، والسيارة لا تعمل، لأنه لا بطارية فيها.');
  bigBatt.remove(); qa('.lbl').forEach(n => n.remove());
  await anim(300, k => place(sh, lerp(900, 930, k), lerp(210, 120, k), lerp(0.9, 0.7, k)));

  say('اسحب البطارية إلى كل جهاز لتعمل.');
  const remaining = new Set(devices.map(d => d.key));
  const targets = devices.map(d => ({...d, accepts: () => true, hl: null}));
  for (const t of targets) {
    t.hl = g(`<circle r="${t.r * 0.8}" fill="#fff" fill-opacity="0" stroke="#fff3a0" stroke-width="4" stroke-dasharray="10 10" class="drop-hl"/>`, 'drop-zone'); place(t.hl, t.x, t.y);
  }
  let hint = ring(900, 330, 80);
  const spawn = () => {
    const n = g(A.battery(), 'drag-batt');
    const item = {node: n, x: 900, y: 330, hx: 900, hy: 330, s: 0.5};
    place(n, item.x, item.y, 0.01);
    anim(350, k => place(n, item.x, item.y, 0.5 * k), ease.outBack);
    return item;
  };
  await new Promise(resolve => {
    let item = spawn();
    const setup = it => makeDraggable([it], targets, {
      onPick: () => { hint?.remove(); hint = null; },
      onDrop: async (it2, t, ok) => {
        if (!t || !ok || !remaining.has(t.key)) { await returnHome(it2); return; }
        t.filled = true; remaining.delete(t.key); t.hl.remove();
        it2.locked = true;
        await flyTo(it2, t.x, t.y, 0.12, 300);
        it2.node.remove();
        sfx.snap(); setOn(t.node, true); sparkle(t.x, t.y, {n: 14});
        if (t.key === 'car') sfx.vroom(); else if (t.key === 'tv') sfx.tv(); else sfx.click();
        say(t.say);
        if (remaining.size) { item = spawn(); setup(item); }
        else resolve();
      },
    });
    setup(item);
  });
  await W(2200);
  qa('.drop-zone').forEach(n => n.remove());
  await line('أحسنت! البطارية مصدر الطاقة الكهربائية في الأجهزة الصغيرة: في الساعة، وجهاز التحكم عن بُعد، والألعاب، والكشّاف.');

  await ask({
    q: 'ماذا نضع في جهاز التحكم عن بُعد ليعمل؟', skill: '2-1',
    opts: [
      {label: 'البطارية', icon: 'battery', ok: true, why: 'البطارية مصدر الطاقة الكهربائية في جهاز التحكم والألعاب.'},
      {label: 'المصباح', icon: 'bulb', why: 'المصباح يُصدر الضوء، لكنه لا يعطي الطاقة. تذكّر: ماذا سحبتَ إلى جهاز التحكم؟'},
      {label: 'المفتاح', icon: 'switch', why: 'المفتاح يشغّل ويوقف، لكنه لا يعطي الطاقة. تذكّر: ماذا سحبتَ إلى جهاز التحكم؟'},
    ],
  });
  await giveCard('battery');
}

// ================================================================== 2. السلك — طريق الكهرباء (3-1) والتيار (1-1)
const GO = 'M880,300 V252 Q880,218 846,218 H640 Q604,218 594,252 Q580,300 530,300 H372 Q330,300 312,262 Q296,226 258,226 Q232,226 232,252 V380 Q232,405 207,405 H186';
const BACK = 'M120,404 V478 Q120,510 152,510 H848 Q880,510 880,478 V446';
const LOOP2 = GO + ' L120,405 ' + BACK.replace('M120,404', '');

export async function stationWire() {
  setScene(`
    <rect width="1000" height="560" fill="url(#gPark)"/>
    <circle cx="80" cy="40" r="2" fill="#fff"/><circle cx="420" cy="26" r="2.4" fill="#fff"/><circle cx="760" cy="34" r="2" fill="#fff"/>
    <rect x="0" y="62" width="1000" height="94" fill="#2b2f55"/>
    <rect x="0" y="62" width="1000" height="8" fill="#6c7199"/><rect x="0" y="148" width="1000" height="8" fill="#6c7199"/>
    <path d="M20,109 H980" stroke="#fff" stroke-width="6" stroke-dasharray="34 26"/>
    <g id="carLane"></g>
    <rect x="0" y="170" width="1000" height="390" fill="#1f5b57"/>
    <path d="M0,170 Q250,150 500,172 T1000,166 V180 H0 Z" fill="#2a7a6c"/>
    <g id="wires"></g><g id="flowLayer" class="flow-layer"></g><g id="parts"></g><g id="actors"></g>
  `, {theme: 'park', title: 'طريق الكهرباء: السلك', num: '٢'});

  g(A.wire(GO, {color: 'red', id: 'wGo'}) + A.wire(BACK, {color: 'black', id: 'wBack'}), '', q('#wires'));
  const batt = g(A.battery(), '', q('#parts')); place(batt, 880, 380, 0.62);
  const lamp = g(A.lampHolder(), '', q('#parts')); place(lamp, 152, 360, 0.8);
  const car = g(A.toyCar('is-on'), '', q('#carLane')); place(car, 910, 100, 0.42);
  label(152, 250, 'مصباح'); label(940, 250, 'بطارية');
  const tool = pathTool(LOOP2);
  const lampL = tool.lengthNear(152, 404);
  const sh = g(A.shirara(), 'sh-scene', q('#actors')); place(sh, 880, 300, 0.72);
  sparkle(880, 300);

  await line('هذا السلك الكهربائي. إنه طريقي! أسير فيه من مكان إلى آخر، كما تسير السيارة في الطريق.');

  // trace: the child moves Shirara along the wire with a finger
  say('حرّكني بإصبعك على السلك. ابدأ من البطارية، ومُرّ بالمصباح، ثم عُد إلى البطارية.');
  const trail = g(`<path d="${LOOP2}" fill="none" stroke="#fff3a0" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 ${tool.L}" class="trail"/>`, '', q('#wires'));
  const trailPath = trail.firstElementChild;
  let prog = 0, dragging = false, lampOn = false, lastSfx = 0;
  let hint = ring(880, 300, 56);
  const moveTo = l => {
    prog = l;
    const p = tool.at(prog); place(sh, p.x, p.y, 0.72);
    trailPath.setAttribute('stroke-dasharray', `${prog} ${tool.L}`);
    place(car, lerp(910, 90, prog / tool.L), 100, 0.42);
    if (!lampOn && prog > lampL - 20) { lampOn = true; setOn(lamp.firstElementChild, true); sfx.lampOn(); sparkle(152, 300, {n: 16}); floatWord(152, 210, 'أضاء!'); say('أضاء المصباح! أكمل الطريق إلى البطارية.'); }
  };
  await new Promise(resolve => {
    const svgEl = sh.ownerSVGElement;
    const tryMove = e => {
      const p = toSvg(e);
      const near = tool.nearest(p.x, p.y, prog - 10, prog + 140);
      if (near && near.d < 75 && near.l > prog) {
        moveTo(near.l);
        if (performance.now() - lastSfx > 90) { sfx.trace(); lastSfx = performance.now(); }
        if (prog >= tool.L - 6) { dragging = false; resolve(); }
      }
    };
    svgEl.addEventListener('pointerdown', e => {
      const p = toSvg(e);
      if (dist(p, tool.at(prog)) < 90) { dragging = true; hint?.remove(); hint = null; try { svgEl.setPointerCapture(e.pointerId); } catch {} tryMove(e); }
    });
    svgEl.addEventListener('pointermove', e => { if (dragging) tryMove(e); });
    const stop = () => { if (!dragging) return; dragging = false; if (prog < tool.L - 6) { const p = tool.at(prog); hint = ring(p.x, p.y, 56); } };
    svgEl.addEventListener('pointerup', stop); svgEl.addEventListener('pointercancel', stop);
  });
  moveTo(tool.L); sfx.station(); sparkle(880, 458, {n: 18});
  await line('عدتُ إلى البطارية! السيارة تسير في الطريق، والكهرباء تسري في السلك. السلك ينقل الكهرباء من مكان إلى آخر.');

  await ask({
    q: 'السلك الكهربائي يشبه…', skill: '3-1',
    opts: [
      {label: 'طريق السيارات', icon: 'road', ok: true, why: 'تسري الكهرباء في السلك كما تسير السيارات في الطريق.'},
      {label: 'الغيمة', icon: 'cloud', why: 'الغيمة لا تنقل شيئًا من مكان إلى آخر. انظر: أين تسير السيارة؟'},
      {label: 'الكرة', icon: 'ball', why: 'الكرة لا تنقل الكهرباء. انظر: أين تسير السيارة، وأين تسري الكهرباء؟'},
    ],
  });
  await giveCard('wire');

  // the current: many sparks moving together
  trail.remove();
  await anim(400, k => { sh.style.opacity = String(1 - k); });
  const flow = currentFlow(tool, q('#flowLayer'), {count: 16, speed: 120, art: A.miniSpark()});
  sfx.spark();
  await line('سأنادي أصدقائي الشرارات! عندما نسير معًا في السلك نُسمّى: التيار الكهربائي.');
  await line('لكن في الحقيقة لا نرى التيار بأعيننا! نحن نراه الآن لأننا نلبس «نظارة شرارة».');

  // glasses toggle
  const wiresG = q('#wires');
  wiresG.classList.add('xray');
  say('المس زرّ النظارة لتخلعها، وانظر: هل ترى التيار؟');
  let glasses = true;
  const b = actionBtn(`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.5" cy="14" r="3.8"/><circle cx="17.5" cy="14" r="3.8"/><path d="M10.3 14h3.4M2.7 13l1.5-5h2M21.3 13l-1.5-5h-2"/></svg><span>اخلع النظارة</span>`, 'btn-primary btn-xl glasses-btn');
  await new Promise(resolve => {
    let toggles = 0;
    b.addEventListener('click', () => {
      glasses = !glasses; toggles++;
      sfx.click();
      flow.setVisible(glasses); wiresG.classList.toggle('xray', glasses);
      b.querySelector('span').textContent = glasses ? 'اخلع النظارة' : 'البس النظارة';
      if (!glasses) say('بلا نظارة لا نرى التيار، لكننا نرى أثره: المصباح ما زال يضيء!');
      else say('بالنظارة نرى التيار يسري في الأسلاك.');
      if (toggles === 2) resolve();
    });
  });
  await W(1200);
  clearActions();
  flow.setVisible(true); wiresG.classList.add('xray');
  await line('التيار الكهربائي هو سريان الكهرباء في الأسلاك. لا نراه، لكن نرى أثره عندما يضيء المصباح أو تتحرك اللعبة.');
  await ask({
    q: 'ما التيار الكهربائي؟', skill: '1-1',
    opts: [
      {label: 'سريان الكهرباء في الأسلاك', icon: 'current', ok: true, why: 'التيار حركة الكهرباء في الأسلاك. لا نراه، لكن نرى أثره.'},
      {label: 'ضوء المصباح', icon: 'bulbLit', why: 'ضوء المصباح أثرٌ للتيار، وليس التيار نفسه. أين كانت الشرارات تتحرك؟'},
      {label: 'لون السلك', icon: 'wireColors', why: 'لون السلك غطاء خارجي فقط. أين كانت الشرارات تتحرك؟'},
    ],
  });
  await giveCard('current');
}

// ================================================================== 3. المفتاح — بوابة التشغيل (4-1)
const SW_A = 'M840,264 V226 Q840,202 816,202 H566';
const SW_B = 'M434,202 H262 Q238,202 238,226 V322 Q238,346 214,346 H202';
const SW_C = 'M138,346 V418 Q138,440 160,440 H818 Q840,440 840,418 V390';
const SW_LOOP = SW_A + ' L434,202 ' + SW_B.replace('M434,202 ', '') + ' L138,346 ' + SW_C.replace('M138,346 ', '');

export async function stationSwitch() {
  setScene(`
    <rect width="1000" height="560" fill="url(#gBed)"/>
    <rect x="60" y="30" width="150" height="110" rx="10" fill="#120c33" stroke="#c9b48a" stroke-width="7"/><circle cx="160" cy="70" r="16" fill="#fff4d6"/>
    <path d="M800,40 q40,-20 80,0 q-40,20 -80,0" fill="#ff9fb2" opacity=".35"/>
    <rect x="0" y="372" width="1000" height="188" fill="url(#gWood)"/>
    <rect x="0" y="366" width="1000" height="14" rx="4" fill="#e2ad74"/>
    <g id="wires"></g><g id="flowLayer" class="flow-layer"></g><g id="parts"></g><g id="actors"></g>
  `, {theme: 'bed', title: 'بوابة التشغيل: المفتاح', num: '٣'});

  g(A.wire(SW_A) + A.wire(SW_B) + A.wire(SW_C, {color: 'black'}), '', q('#wires'));
  const batt = g(A.battery(), '', q('#parts')); place(batt, 840, 328, 0.62);
  const lamp = g(A.lampHolder(), '', q('#parts')); place(lamp, 170, 300, 0.8);
  const sw = g(A.switchArt(), '', q('#parts')); place(sw, 500, 200, 0.9);
  const lever = sw.querySelector('.lever');
  const tool = pathTool(SW_LOOP);
  const flow = currentFlow(tool, q('#flowLayer'), {count: 16, speed: 120, art: A.miniSpark()});
  flow.setRunning(false); flow.setVisible(false);
  const sh = g(A.shirara(), 'sh-scene', q('#actors')); place(sh, 640, 130, 0.72);
  label(500, 290, 'المفتاح', 'big');
  let on = false, angle = 38;
  const setSwitch = async v => {
    on = v; sfx.click();
    const from = angle, to = v ? 0 : 38;
    await anim(260, k => { angle = lerp(from, to, k); lever.setAttribute('transform', `rotate(${angle.toFixed(1)} 72 2)`); }, ease.outBack);
    setOn(lamp.firstElementChild, v); setOn(sw.firstElementChild, v);
    flow.setVisible(true); flow.setRunning(v);
    if (v) { sfx.lampOn(); sparkle(170, 250, {n: 12}); } else sfx.lampOff();
  };

  await line('هذا المفتاح الكهربائي. إنه مثل جسر على طريق الكهرباء.');
  say('المس المفتاح لتشغيله.');
  await tapOn(sw, {hint: {x: 455, y: 170, r: 90}});
  await setSwitch(true);
  await line('اتصل الطريق! عبرنا الجسر، فأضاء المصباح.');
  say('الآن المس المفتاح لإيقافه.');
  await tapOn(sw, {hint: {x: 455, y: 170, r: 90}});
  await setSwitch(false);
  await line('انقطع الطريق! توقّفنا كلنا، فانطفأ المصباح. والبطارية ما زالت في مكانها.');
  say('شغّل المصباح مرة أخرى.');
  await tapOn(sw);
  await setSwitch(true);
  floatWord(500, 140, 'تشغيل!');
  await line('رائع! المفتاح يشغّل الجهاز ويوقفه، من دون أن ننزع البطارية.');

  // the flashlight has a switch too
  const fl = g(A.flashlight(), '', q('#actors')); place(fl, 760, 500, 0.7); fl.style.opacity = '0';
  await anim(400, k => { fl.style.opacity = String(k); });
  say('وفي الكشّاف مفتاح أيضًا! اضغط زرّ الكشّاف الأحمر لتشغيله.');
  const btn = fl.querySelector('.fl-btn');
  await tapOn(btn, {hint: {x: 779, y: 474, r: 40}});
  sfx.click(); setOn(fl.firstElementChild, true); sparkle(673, 500, {n: 10});
  await line('أضاء الكشّاف! ولنطفئه نضغط الزرّ نفسه، ولا ننزع البطارية.');

  await ask({
    q: 'كيف نطفئ الكشّاف من دون أن ننزع البطارية؟', skill: '4-1',
    opts: [
      {label: 'نضغط المفتاح', icon: 'press', ok: true, why: 'المفتاح يشغّل الكشّاف ويوقفه، والبطارية في مكانها.'},
      {label: 'نقطع السلك', icon: 'cut', why: 'قطع السلك يُتلف الكشّاف! ما الأداة التي تشغّل وتوقف؟'},
      {label: 'نكسر المصباح', icon: 'broken', why: 'كسر المصباح خطر ويُتلفه! ما الأداة التي تشغّل وتوقف؟'},
    ],
  });
  await giveCard('switch');
}

// ================================================================== 4. المصباح — خيمة سلمى المظلمة (5-1)
export async function stationBulb() {
  setScene(`
    <defs><mask id="mDark" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="560">
      <rect width="1000" height="560" fill="#fff"/><circle id="hole" cx="500" cy="200" r="0" fill="url(#gHole)"/></mask></defs>
    <rect width="1000" height="560" fill="url(#gTent)"/>
    <path d="M500,0 L0,470 H1000 Z" fill="#6a4ea0"/><path d="M500,0 L170,470 H830 Z" fill="#7d60b6"/>
    <path d="M500,0 V470" stroke="#3b2766" stroke-width="10"/>
    <path d="M500,0 L80,470 M500,0 L920,470" stroke="#4f3784" stroke-width="5"/>
    <rect x="0" y="440" width="1000" height="120" fill="#3a2a5c"/>
    <ellipse cx="500" cy="490" rx="380" ry="50" fill="#e0607e"/><ellipse cx="500" cy="490" rx="320" ry="38" fill="#f08aa0"/>
    <g id="things"></g>
    <rect id="dark" width="1000" height="560" fill="#05030f" opacity=".95" mask="url(#mDark)"/>
    <g id="labelsTop"></g><g id="actors"></g>
  `, {theme: 'tent', title: 'خيمة سلمى: المصباح', num: '٤'});

  const things = [
    {key: 'book', name: 'القصة', art: A.storyBook(), x: 210, y: 410, s: 0.9},
    {key: 'teddy', name: 'الدبّ', art: A.teddy(), x: 820, y: 380, s: 0.85},
    {key: 'ball', name: 'الكرة', art: A.ball(), x: 560, y: 470, s: 0.8},
  ];
  for (const t of things) { t.node = g(t.art, 'hidden-thing', q('#things')); place(t.node, t.x, t.y, t.s); }
  const lan = g(A.lantern(), 'lantern-g', q('#actors')); place(lan, 500, 190, 1);
  const hole = q('#hole');
  const sh = g(A.shirara(), 'sh-scene', q('#actors')); place(sh, 880, 170, 0.7);

  await line('الخيمة مظلمة جدًا! سلمى لا ترى قصتها ولا ألعابها.');
  await line('هذا فانوس، وفي داخله مصباح كهربائي. انظر إلى السلك الرفيع في داخل المصباح.');
  say('المس الفانوس لأدخل إلى مصباحه.');
  await tapOn(lan, {hint: {x: 500, y: 190, r: 90}});
  sfx.whoosh();
  await anim(700, k => place(sh, lerp(880, 500, k), lerp(170, 184, k) - Math.sin(k * Math.PI) * 90, lerp(0.7, 0.2, k)), ease.inOutCubic);
  sh.style.opacity = '0';
  setOn(lan.firstElementChild, true); sfx.lampOn(); sparkle(500, 184, {n: 18});
  await anim(600, k => hole.setAttribute('r', String(170 * k)));
  await line('وصلتُ إلى المصباح، فأضاء! الآن نرى ما حولنا.');

  // search the tent with the lantern
  say('اسحب الفانوس في الخيمة، وابحث عن ثلاثة أشياء: القصة، والدبّ، والكرة.');
  const found = new Set();
  const chips = el('div', 'find-chips', things.map(t => `<span data-k="${t.key}">${t.name}</span>`).join(''));
  $('actions').append(chips);
  let lx = 500, ly = 190, dragging = false, off = {x: 0, y: 0};
  let hint = ring(500, 190, 80);
  const svgEl = lan.ownerSVGElement;
  await new Promise(resolve => {
    const check = () => {
      for (const t of things) {
        if (found.has(t.key)) continue;
        if (Math.hypot(t.x - lx, t.y - ly) < 125) {
          found.add(t.key); sfx.found(); sparkle(t.x, t.y, {n: 14}); floatWord(t.x, t.y - 50, t.name);
          t.node.classList.add('found');
          chips.querySelector(`[data-k="${t.key}"]`).classList.add('got');
          say(found.size < 3 ? `وجدتَ ${t.name}! ابحث عن الباقي.` : `وجدتَ ${t.name}! وجدتَ الأشياء كلها.`);
          if (found.size === 3) { dragging = false; resolve(); }
        }
      }
    };
    lan.addEventListener('pointerdown', e => {
      e.preventDefault(); dragging = true; hint?.remove(); hint = null;
      const p = toSvg(e); off = {x: lx - p.x, y: ly - p.y};
      try { svgEl.setPointerCapture(e.pointerId); } catch {}
      sfx.pick();
    });
    svgEl.addEventListener('pointermove', e => {
      if (!dragging) return;
      const p = toSvg(e);
      lx = clamp(p.x + off.x, 60, 940); ly = clamp(p.y + off.y, 90, 500);
      place(lan, lx, ly, 1); hole.setAttribute('cx', lx); hole.setAttribute('cy', ly - 6);
      check();
    });
    const stop = () => { dragging = false; };
    svgEl.addEventListener('pointerup', stop); svgEl.addEventListener('pointercancel', stop);
  });
  chips.remove();
  const dark = q('#dark');
  await anim(900, k => dark.setAttribute('opacity', String(0.95 * (1 - k))));
  sfx.station();
  await line('أحسنت! المصباح يُصدر الضوء عندما تصل إليه الكهرباء، فنرى في الظلام.');

  // energy change: electric → light
  const diag = g(`
    <rect x="250" y="34" width="500" height="166" rx="26" fill="#120b2c" fill-opacity=".86" stroke="#ffe066" stroke-width="3"/>
    <g class="e1"><path d="M684,56 L654,112 H678 L666,160 L706,98 H682 L696,56 Z" fill="#ffe066" stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"/>
      <text class="scene-label small" x="678" y="190">طاقة كهربائية</text></g>
    <path class="e2" d="M620,112 H570 m14,-12 l-14,12 14,12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="e3" transform="translate(500 128) scale(.62)">${A.bulb('is-on')}</g>
    <path class="e4" d="M430,112 H380 m14,-12 l-14,12 14,12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="e5"><circle cx="322" cy="108" r="24" fill="#ffd23f"/><g stroke="#ffd23f" stroke-width="6" stroke-linecap="round">${Array.from({length: 8}, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<line x1="${(322 + Math.cos(a) * 33).toFixed(1)}" y1="${(108 + Math.sin(a) * 33).toFixed(1)}" x2="${(322 + Math.cos(a) * 45).toFixed(1)}" y2="${(108 + Math.sin(a) * 45).toFixed(1)}"/>`; }).join('')}</g>
      <text class="scene-label small" x="322" y="190">طاقة ضوئية</text></g>
  `, 'energy', q('#labelsTop'));
  const parts = ['.e1', '.e2', '.e3', '.e4', '.e5'].map(s => diag.querySelector(s));
  parts.forEach(p => { p.style.opacity = '0'; });
  say('المصباح يحوّل الطاقة الكهربائية إلى طاقة ضوئية.');
  for (const p of parts) { sfx.pop(); await anim(380, k => { p.style.opacity = String(k); }); }
  await nextBtn();

  await ask({
    q: 'أيّ أداة تُصدر الضوء عندما تصل إليها الكهرباء؟', skill: '5-1',
    opts: [
      {label: 'المصباح', icon: 'bulbLit', ok: true, why: 'المصباح يحوّل الطاقة الكهربائية إلى ضوء، فنرى في الظلام.'},
      {label: 'البطارية', icon: 'battery', why: 'البطارية تعطي الطاقة، لكنها لا تضيء. ما الأداة التي أضاءت الخيمة؟'},
      {label: 'السلك', icon: 'wire', why: 'السلك ينقل الكهرباء، لكنه لا يضيء. ما الأداة التي أضاءت الخيمة؟'},
    ],
  });
  await giveCard('bulb');
}

// ================================================================== 5. ورشة التحدي — ركّب الدائرة ثم طابِق
const B_W1 = 'M560,206 V152 Q560,131 539,131 H386';
const B_W0 = 'M294,131 H222 Q202,131 202,151 V282 Q202,301 183,301 H175';
const B_W2 = 'M125,300 V398 Q125,420 147,420 H538 Q560,420 560,398 V330';
const B_LOOP = B_W1 + ' L294,131 ' + B_W0.replace('M294,131 ', '') + ' L125,301 ' + B_W2.replace('M125,300 ', '');

export async function stationBuild() {
  setScene(`
    <rect width="1000" height="560" fill="url(#gShop)"/>
    <g fill="#38568c">${Array.from({length: 120}, (_, i) => `<circle cx="${20 + (i % 20) * 50}" cy="${20 + Math.floor(i / 20) * 46}" r="4"/>`).join('')}</g>
    <rect x="0" y="470" width="1000" height="90" fill="url(#gWood)"/><rect x="0" y="464" width="1000" height="12" rx="4" fill="#e2ad74"/>
    <rect x="48" y="58" width="618" height="400" rx="26" fill="#e6f7ee" stroke="#4d8f6e" stroke-width="6"/>
    <text class="scene-label" x="357" y="44">لوحة كشّاف سلمى</text>
    <rect x="692" y="58" width="282" height="400" rx="26" fill="#a8692f" stroke="#5c3a16" stroke-width="6"/>
    <rect x="706" y="72" width="254" height="372" rx="18" fill="#c98a4b"/>
    <g id="slots"></g><g id="wiresB"></g><g id="flowLayer" class="flow-layer"></g><g id="placed"></g><g id="actors"></g>
  `, {theme: 'shop', title: 'ورشة التحدي: ركّب الدائرة', num: '٥'});

  // slots (ghost outlines)
  const slots = q('#slots');
  const ghost = (html, x, y, s) => { const n = g(html, 'ghost', slots); place(n, x, y, s); return n; };
  const gB = ghost(A.battery(), 560, 268, 0.62);
  const gS = ghost(A.switchArt(), 340, 130, 0.62);
  const gL = ghost(A.lampHolder(), 150, 266, 0.62);
  const w1 = g(`<path d="${B_W1}" class="wire-ghost"/>`, '', slots);
  const w2 = g(`<path d="${B_W2}" class="wire-ghost"/>`, '', slots);
  g(A.wire(B_W0), '', q('#wiresB'));

  const targets = [
    {kind: 'battery', x: 560, y: 268, r: 110, s: 0.62, ghost: gB},
    {kind: 'switch', x: 340, y: 130, r: 110, s: 0.62, ghost: gS},
    {kind: 'lamp', x: 150, y: 266, r: 110, s: 0.62, ghost: gL},
    {kind: 'wire', x: 470, y: 150, r: 95, path: B_W1, ghost: w1},
    {kind: 'wire', x: 330, y: 420, r: 110, path: B_W2, ghost: w2},
  ];
  for (const t of targets) { t.accepts = item => item.kind === t.kind; t.hl = g(`<circle r="${t.r * 0.75}" class="drop-hl" fill="#fff" fill-opacity="0"/>`, 'drop-zone'); place(t.hl, t.x, t.y); }

  const coil = `<g class="coil"><path d="M-50,20 C-40,-30 -10,40 0,-6 S40,-34 50,16" fill="none" stroke="#c8322a" stroke-width="15" stroke-linecap="round"/><path d="M-50,20 C-40,-30 -10,40 0,-6 S40,-34 50,16" fill="none" stroke="#ff6b5c" stroke-width="5" stroke-linecap="round"/><circle cx="-50" cy="20" r="7" fill="#e8a25a"/><circle cx="50" cy="16" r="7" fill="#e8a25a"/></g>`;
  const spots = [{x: 900, y: 160}, {x: 770, y: 160}, {x: 900, y: 320}, {x: 770, y: 300}, {x: 835, y: 410}].sort(() => Math.random() - 0.5);
  const defs = [
    {kind: 'battery', art: A.battery(), s: 0.42, name: 'البطارية', say: 'البطارية: تعطي الطاقة.'},
    {kind: 'switch', art: A.switchArt(), s: 0.42, name: 'المفتاح', say: 'المفتاح: يشغّل ويوقف.'},
    {kind: 'lamp', art: A.lampHolder(), s: 0.48, name: 'المصباح', say: 'المصباح: يُصدر الضوء.'},
    {kind: 'wire', art: coil, s: 0.8, name: 'سلك', say: 'السلك: ينقل الكهرباء.'},
    {kind: 'wire', art: coil, s: 0.8, name: 'سلك', say: 'السلك: ينقل الكهرباء.'},
  ];
  const items = defs.map((d, i) => {
    const n = g(d.art, 'tray-item', q('#placed'));
    n.dataset.kind = d.kind;
    const it = {...d, node: n, x: spots[i].x, y: spots[i].y, hx: spots[i].x, hy: spots[i].y};
    place(n, it.x, it.y, it.s);
    return it;
  });
  const sh = g(A.shirara(), 'sh-scene', q('#actors')); place(sh, 620, 40, 0.55);

  await line('هذه لوحة كشّاف سلمى، وأدواتها متفرّقة في الصندوق! ركّب الدائرة لنضيء المصباح.');
  say('اسحب كل أداة إلى شكلها على اللوحة.');
  let misses = 0, left = items.length;
  let lampNode = null, swNode = null, battNode = null;
  await new Promise(resolve => {
    makeDraggable(items, targets, {
      onDrop: async (it, t, ok) => {
        if (!t) { await returnHome(it); return; }
        if (!ok) {
          misses++;
          const want = {battery: 'البطارية', switch: 'المفتاح', lamp: 'المصباح', wire: 'سلك'}[t.kind];
          say(`هذا مكان ${want}. ابحث عن الشكل المناسب لـ${it.name}.`);
          await returnHome(it); return;
        }
        t.filled = true; it.locked = true; t.hl.remove();
        sfx.snap();
        if (t.kind === 'wire') {
          await flyTo(it, t.x, t.y, 0.3, 250);
          it.node.remove(); t.ghost.remove();
          const wNode = g(A.wire(t.path), 'wire-new', q('#wiresB'));
          const p = wNode.querySelector('.w-out'); const L = p.getTotalLength();
          wNode.querySelectorAll('path').forEach(x => { x.style.strokeDasharray = `${L} ${L}`; x.style.strokeDashoffset = String(L); });
          await anim(420, k => wNode.querySelectorAll('path').forEach(x => { x.style.strokeDashoffset = String(L * (1 - k)); }));
          wNode.querySelectorAll('path').forEach(x => { x.style.strokeDasharray = ''; x.style.strokeDashoffset = ''; });
        } else {
          await flyTo(it, t.x, t.y, t.s, 260);
          t.ghost.remove();
          if (t.kind === 'lamp') lampNode = it.node; if (t.kind === 'switch') swNode = it.node; if (t.kind === 'battery') battNode = it.node;
        }
        sparkle(t.x, t.y, {n: 10});
        say(`أحسنت! ${it.say}`);
        if (--left === 0) resolve();
      },
    });
  });
  qa('.drop-zone').forEach(n => n.remove());
  S.build.misses = misses;
  await W(1400);

  // everything is in place, but the switch is off
  const tool = pathTool(B_LOOP);
  const flow = currentFlow(tool, q('#flowLayer'), {count: 14, speed: 115, art: A.miniSpark()});
  flow.setRunning(false); flow.setVisible(false);
  say('اكتملت اللوحة! لكن المصباح لا يضيء بعد… ما الأداة التي تشغّله؟ المسها.');
  let tries = 0;
  const wrongTap = (node, text) => node.addEventListener('click', () => { if (S.build.done) return; tries++; sfx.bad(); say(text); });
  wrongTap(battNode, 'هذه البطارية، وهي تعطي الطاقة. ابحث عن الأداة التي تشغّل وتوقف.');
  wrongTap(lampNode, 'هذا المصباح، وهو يُصدر الضوء. ابحث عن الأداة التي تشغّل وتوقف.');
  const hintTimer = setTimeout(() => { if (!S.build.done) ring(340, 112, 70); }, 7000);
  await tapOn(swNode);
  clearTimeout(hintTimer); qa('.ring').forEach(n => n.remove());
  S.build.done = true;
  const lever = swNode.querySelector('.lever');
  sfx.click();
  await anim(260, k => lever.setAttribute('transform', `rotate(${lerp(38, 0, k).toFixed(1)} 72 2)`), ease.outBack);
  setOn(lampNode.firstElementChild, true); setOn(swNode.firstElementChild, true);
  flow.setVisible(true); flow.setRunning(true);
  sfx.lampOn(); sparkle(150, 230, {n: 24}); floatWord(150, 150, 'أضاء!', {size: 44});
  const r = $('stage').getBoundingClientRect(); burst(r.left + r.width * 0.2, r.top + r.height * 0.4, 60);
  if (misses === 0 && tries === 0) award('build');
  S.build.tries = tries;
  await line(`أضاء المصباح! ركّبتَ الدائرة الكهربائية بنفسك${misses === 0 ? ' دون أي خطأ' : ''}!`);

  await matchGame();
}

// ------------------------------------------------------------------ match each tool with its job (HTML drag and drop)
async function matchGame() {
  const fns = [
    {k: 'battery', t: 'تعطي الطاقة', i: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'},
    {k: 'wire', t: 'ينقل الكهرباء', i: '<path d="M3 17c4 0 4-10 9-10s5 10 9 10"/><path d="M17 4l3 3-3 3"/>'},
    {k: 'switch', t: 'يشغّل ويوقف', i: '<path d="M12 3v8"/><path d="M6.6 6.6a8 8 0 1 0 10.8 0"/>'},
    {k: 'bulb', t: 'يُصدر الضوء', i: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'},
  ];
  const tools = [
    {k: 'battery', n: 'البطارية', icon: 'battery'}, {k: 'wire', n: 'السلك', icon: 'wire'},
    {k: 'switch', n: 'المفتاح', icon: 'switch'}, {k: 'bulb', n: 'المصباح', icon: 'bulb'},
  ].sort(() => Math.random() - 0.5);
  const wrap = el('section', 'match');
  wrap.id = 'match';
  wrap.innerHTML = `<div class="match-in">
    <h2>طابِق كل أداة بوظيفتها</h2>
    <div class="m-jobs">${fns.map(f => `<div class="m-job" data-k="${f.k}"><span class="m-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${f.i}</svg></span><b>${f.t}</b><div class="m-drop" aria-label="ضع الأداة هنا"></div></div>`).join('')}</div>
    <div class="m-tools">${tools.map(t => `<button type="button" class="m-tool" data-k="${t.k}"><span class="q-pic">${A.icon[t.icon]}</span><b>${t.n}</b></button>`).join('')}</div>
  </div>`;
  document.querySelector('.stage-wrap').append(wrap);
  say('آخر تحدٍّ: اسحب كل أداة إلى وظيفتها.');
  let misses = 0, left = 4, sel = null;
  await live(new Promise(resolve => {
    const jobs = [...wrap.querySelectorAll('.m-job')];
    const drop = (btn, job) => {
      if (!job || job.classList.contains('filled')) { btn.style.transform = ''; return; }
      if (job.dataset.k === btn.dataset.k) {
        job.classList.add('filled'); job.querySelector('.m-drop').append(btn);
        btn.style.transform = ''; btn.disabled = true; btn.classList.add('placed');
        sfx.snap(); const rr = job.getBoundingClientRect(); burst(rr.left + rr.width / 2, rr.top + rr.height / 2, 24);
        const f = fns.find(x => x.k === job.dataset.k);
        say(`صحيح! ${btn.querySelector('b').textContent} ${f.t}.`);
        if (--left === 0) resolve();
      } else {
        misses++; sfx.boing(); btn.style.transform = '';
        job.classList.remove('shake'); void job.offsetWidth; job.classList.add('shake');
        say(`ليست هذه وظيفة ${btn.querySelector('b').textContent}. حاول مرة أخرى.`);
      }
    };
    wrap.querySelectorAll('.m-tool').forEach(btn => {
      let start = null, moved = false;
      btn.addEventListener('pointerdown', e => {
        if (btn.disabled) return;
        start = {x: e.clientX, y: e.clientY}; moved = false;
        try { btn.setPointerCapture(e.pointerId); } catch {}
        btn.classList.add('lifted'); sfx.pick();
      });
      btn.addEventListener('pointermove', e => {
        if (!start) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) > 8) moved = true;
        if (moved) {
          btn.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
          const over = jobAt(e.clientX, e.clientY);
          jobs.forEach(j => j.classList.toggle('hot', j === over));
        }
      });
      const end = e => {
        if (!start) return;
        start = null; btn.classList.remove('lifted'); jobs.forEach(j => j.classList.remove('hot'));
        if (!moved) { wrap.querySelectorAll('.m-tool.selected').forEach(b => b.classList.remove('selected')); sel = btn; btn.classList.add('selected'); return; }
        drop(btn, jobAt(e.clientX, e.clientY));
      };
      btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', () => { start = null; btn.style.transform = ''; btn.classList.remove('lifted'); });
    });
    const jobAt = (x, y) => jobs.find(j => { const r = j.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
    jobs.forEach(j => j.addEventListener('click', () => { if (sel) { const b = sel; sel = null; b.classList.remove('selected'); drop(b, j); } }));
  }));
  S.match = {misses, done: true};
  if (misses === 0) award('match');
  await W(700);
  say(misses === 0 ? 'ممتاز! طابقتَ الأدوات كلها من المحاولة الأولى.' : 'أحسنت! طابقتَ الأدوات كلها.');
  await nextBtn();
  wrap.remove();
}
