/* المحقّق نُحاس — يمرّر الطفل «مسبار التيار» على سلك الدائرة ليحدّد موضع انقطاع المسار، ثم يستنتج السبب ويُصلحه */
(function () {
  'use strict';
  var K = window.Kit, NS = 'http://www.w3.org/2000/svg', TEST = /[?&]test/.test(location.search);
  var svg = document.getElementById('svg');
  function el(tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }
  function txt(parent, x, y, s, at) { var t = el('text', Object.assign({ x: x, y: y, 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, at || {}), parent); t.textContent = s; return t; }

  /* ---------- القضايا ---------- */
  var P = { x: 548, y: 680, k: 'P' }, N = { x: 258, y: 680, k: 'N' };
  function n(x, y, k) { return { x: x, y: y, k: k || '' }; }
  var CASES = [
    { title: 'غرفة سارة لا تضيء!', place: '🏠 حيّ البيوت', story: 'اتّصلت سارة: «مصباح غرفتي منطفئ!». مرّر <b>مسبار التيار</b> على السلك لتعرف أين انقطع المسار.',
      nodes: [P, n(720, 680), n(720, 545, 'sA0'), n(720, 415, 'sA1'), n(720, 205), n(460, 205, 'b0'), n(340, 205, 'b1'), n(80, 205), n(80, 680), N], brk: 'switch', open: 'sA' },
    { title: 'لغز فصل العلوم', place: '🏫 المدرسة', story: 'مصباح المختبر المدرسي منطفئ، وجزء من السلك مختبئ تحت <b>الغبار</b>! افحصه بالمسبار.',
      nodes: [P, n(720, 680), n(720, 575), n(440, 575), n(440, 512, 'g0'), n(440, 462, 'g1'), n(440, 410), n(720, 410), n(720, 205), n(460, 205, 'b0'), n(340, 205, 'b1'), n(80, 205), n(80, 300, 'sA0'), n(80, 430, 'sA1'), n(80, 680), N],
      brk: 'gap', fog: { x: 470, y: 490, r: 120 } },
    { title: 'مصباح غرفة المرضى', place: '🏥 المستشفى', story: 'الممرّضة تقول إنّ المصباح <b>مضيء</b>، لكنّ المدير يريد تقريرًا: هل المسار سليم؟ افحصه حتى النهاية.',
      nodes: [P, n(720, 680), n(720, 545, 'sA0'), n(720, 415, 'sA1'), n(720, 205), n(460, 205, 'b0'), n(340, 205, 'b1'), n(80, 205), n(80, 680), N], brk: 'none', fog: { x: 150, y: 210, r: 115 } },
    { title: 'ظلام في المخبز', place: '🛒 السوق', story: 'الخبّاز لا يرى عجينه! كل الأسلاك تبدو متصلة… فأين المشكلة؟',
      nodes: [P, n(720, 680), n(720, 462, 'b0'), n(720, 342, 'b1'), n(720, 205), n(480, 205, 'sA0'), n(340, 205, 'sA1'), n(80, 205), n(80, 680), N], brk: 'bulb' },
    { title: 'مفتاحان في الملعب', place: '⚽ الملعب', story: 'في هذه الدائرة <b>مفتاحان</b>! أحدهما سبب انطفاء أضواء الملعب. أيّهما؟',
      nodes: [P, n(720, 680), n(720, 575, 'sA0'), n(720, 445, 'sA1'), n(720, 205), n(460, 205, 'b0'), n(340, 205, 'b1'), n(80, 205), n(80, 300, 'sB0'), n(80, 430, 'sB1'), n(80, 680), N], brk: 'switch', open: 'sB' },
    { title: 'لغز برج الساعة', place: '🕰️ برج الساعة', story: 'مصباح البرج منطفئ مع أنّ المفتاح مغلق والأسلاك سليمة… تتبّع السلك جيدًا حتى نهايته!',
      nodes: [P, n(720, 680), n(720, 205), n(460, 205, 'b0'), n(340, 205, 'b1'), n(80, 205), n(80, 470), n(200, 470, 'sA0'), n(330, 470, 'sA1'), n(560, 470), n(560, 600), n(548, 662, 'E')], brk: 'same' }
  ];
  var REPORT = {
    switch: { ic: '🔓', t: 'المفتاح مفتوح، فانقطع المسار ولم يمرّ التيار' },
    gap: { ic: '✂️', t: 'السلك مقطوع، فانقطع المسار ولم يمرّ التيار' },
    bulb: { ic: '💡', t: 'المصباح غير مثبّت في قاعدته، فانقطع المسار' },
    same: { ic: '🔁', t: 'السلكان على القطب الموجب نفسه، فلم يعد التيار إلى القطب السالب' },
    none: { ic: '✅', t: 'المسار مغلق من القطب الموجب إلى القطب السالب، فمرّ التيار وأضاء المصباح' }
  };
  var STOP_SAY = {
    switch: 'توقّف المسبار عند <b>المفتاح</b>! ذراعه لا تلامس الطرف الآخر.',
    gap: 'توقّف المسبار! تحت الغبار <b>فراغ في السلك</b>.',
    bulb: 'توقّف المسبار عند <b>المصباح</b>! انظر إلى قاعدته…',
    same: 'وصل المسبار إلى نهاية السلك… لكنه <b>عاد إلى القطب الموجب +</b> نفسه! والقطب السالب − فارغ.',
    none: 'وصل المسبار إلى <b>القطب السالب −</b> دون أيّ انقطاع!'
  };
  var FIX_SAY = { switch: 'المس <b>المفتاح المفتوح</b> لإغلاقه 🔧', gap: 'المس <b>موضع القطع</b> لتصله بقطعة سلك 🔧', bulb: 'المس <b>المصباح</b> لتثبّته في قاعدته 🔧', same: 'المس <b>طرف السلك</b> عند القطب الموجب لتنقله إلى القطب السالب 🔧' };

  /* ---------- رسم المشهد ---------- */
  var defs = el('defs', {}, svg);
  defs.innerHTML = '<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="2"/></pattern>' +
    '<filter id="gw" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1000" height="1000"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<filter id="fog" filterUnits="userSpaceOnUse" x="-100" y="-100" width="1000" height="1000"><feGaussianBlur stdDeviation="16"/></filter>' +
    '<radialGradient id="glass" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".5" stop-color="#cfe8ff" stop-opacity=".55"/><stop offset="1" stop-color="#7fa6d8" stop-opacity=".5"/></radialGradient>' +
    '<radialGradient id="glassOn" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff3a0"/><stop offset="1" stop-color="#ffc83a"/></radialGradient>' +
    '<style>.flow{animation:dsh .55s linear infinite}@keyframes dsh{to{stroke-dashoffset:-26}}.pulse{animation:pls 1s ease-in-out infinite}@keyframes pls{50%{opacity:.25}}.spin{animation:spn 6s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes spn{to{transform:rotate(360deg)}}</style>';
  var layer = el('g', {}, svg);

  var C = null, LIdx = 0, score = { wrong: 0 }, phase = 'intro', st = {};
  function pts() { return C.nodes; }
  function buildPath() {
    var p = pts(), S = [0]; for (var i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
    st.S = S; st.total = S[S.length - 1];
    st.d = p.map(function (q, i) { return (i ? 'L' : 'M') + q.x + ' ' + q.y; }).join('');
  }
  function sOf(k) { var p = pts(); for (var i = 0; i < p.length; i++) if (p[i].k === k) return st.S[i]; return null; }
  function nodeOf(k) { var p = pts(); for (var i = 0; i < p.length; i++) if (p[i].k === k) return p[i]; return null; }
  function pointAt(s) {
    var p = pts(), S = st.S; s = Math.max(0, Math.min(st.total, s));
    for (var i = 1; i < p.length; i++) if (s <= S[i] + 1e-6) { var t = (s - S[i - 1]) / ((S[i] - S[i - 1]) || 1); return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * t, y: p[i - 1].y + (p[i].y - p[i - 1].y) * t }; }
    return { x: p[p.length - 1].x, y: p[p.length - 1].y };
  }
  function spanSkip(i) { // هل المقطع i→i+1 داخل قطعة (مفتاح/مصباح/فجوة)؟
    var a = pts()[i].k, b = pts()[i + 1].k;
    return (/^s[A-Z]0$/.test(a) && /^s[A-Z]1$/.test(b)) || (a === 'b0' && b === 'b1') || (a === 'g0' && b === 'g1');
  }
  function drawWires() {
    var g = el('g', { 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, layer), p = pts(), runs = [], cur = [p[0]];
    for (var i = 0; i < p.length - 1; i++) { if (spanSkip(i)) { runs.push(cur); cur = [p[i + 1]]; } else cur.push(p[i + 1]); }
    runs.push(cur);
    runs.forEach(function (r) {
      if (r.length < 2) return; var d = r.map(function (q, i) { return (i ? 'L' : 'M') + q.x + ' ' + q.y; }).join('');
      el('path', { d: d, stroke: '#4a1f05', 'stroke-width': 28 }, g); el('path', { d: d, stroke: '#e8954f', 'stroke-width': 17 }, g); el('path', { d: d, stroke: '#ffc58a', 'stroke-width': 5, opacity: .8 }, g);
    });
    st.wires = g;
  }
  function frayAt(q, dx, dy, parent) {
    var g = el('g', { stroke: '#ffb060', 'stroke-width': 4, 'stroke-linecap': 'round' }, parent);
    for (var k = -2; k <= 2; k++) { var a = Math.atan2(dy, dx) + k * 0.35; el('line', { x1: q.x, y1: q.y, x2: q.x + Math.cos(a) * 24, y2: q.y + Math.sin(a) * 24 }, g); }
    return g;
  }
  function battery() {
    var g = el('g', {}, layer);
    el('rect', { x: 266, y: 642, width: 270, height: 76, rx: 20, fill: '#14301f', transform: 'translate(4 6)' }, g);
    el('rect', { x: 268, y: 640, width: 176, height: 80, rx: 20, fill: '#2fd06b', stroke: '#0b3b1d', 'stroke-width': 6 }, g);
    el('rect', { x: 436, y: 640, width: 92, height: 80, rx: 16, fill: '#f2a33a', stroke: '#6b3a08', 'stroke-width': 6 }, g);
    el('rect', { x: 526, y: 662, width: 20, height: 36, rx: 6, fill: '#ffe27a', stroke: '#6b3a08', 'stroke-width': 5 }, g);
    el('rect', { x: 258, y: 652, width: 12, height: 56, rx: 4, fill: '#cfd6e6', stroke: '#2a2f45', 'stroke-width': 4 }, g);
    txt(g, 482, 684, '+', { fill: '#fff', 'font-size': 60, 'font-weight': 900, stroke: '#6b3a08', 'stroke-width': 3, 'paint-order': 'stroke' });
    txt(g, 320, 682, '−', { fill: '#fff', 'font-size': 64, 'font-weight': 900, stroke: '#0b3b1d', 'stroke-width': 3, 'paint-order': 'stroke' });
    txt(g, 382, 684, '⚡', { 'font-size': 34 });
    txt(g, 400, 752, 'البطارية', { fill: '#cfe8ff', 'font-size': 30, 'font-weight': 800, 'font-family': 'Baloo Bhaijaan 2, Tajawal' });
    st.bat = g;
  }
  function outward(c, d) { if (Math.abs(d.x) > Math.abs(d.y)) return { x: 0, y: -1 }; return { x: c.x > 400 ? -1 : 1, y: 0 }; }
  function bulb() {
    var a = nodeOf('b0'), b = nodeOf('b1'); if (!a) return;
    var c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, L = Math.hypot(b.x - a.x, b.y - a.y), d = { x: (b.x - a.x) / L, y: (b.y - a.y) / L }, o = outward(c, d);
    var ang = Math.atan2(o.y, o.x) * 180 / Math.PI + 90; // المحلي: −y نحو الخارج
    var g = el('g', { transform: 'translate(' + c.x + ' ' + c.y + ') rotate(' + ang + ')' }, layer);
    var hs = 1.3;
    el('rect', { x: -L / 2 - 6, y: -12, width: L + 12, height: 26, rx: 10, fill: '#8e5cff', stroke: '#2b1466', 'stroke-width': 5 }, g);
    [-L / 2, L / 2].forEach(function (x) { el('circle', { cx: x, cy: 0, r: 11, fill: '#ffd23f', stroke: '#6b3a08', 'stroke-width': 4 }, g); });
    var headWrap = el('g', { transform: 'scale(' + hs + ')' }, g); var head = el('g', {}, headWrap);
    var rays = el('g', { opacity: 0, class: 'spin' }, head);
    for (var k = 0; k < 12; k++) { var ra = k * Math.PI / 6; el('line', { x1: Math.cos(ra) * 70, y1: -92 + Math.sin(ra) * 70, x2: Math.cos(ra) * 104, y2: -92 + Math.sin(ra) * 104, stroke: '#ffe14d', 'stroke-width': 9, 'stroke-linecap': 'round' }, rays); }
    el('rect', { x: -26, y: -46, width: 52, height: 36, rx: 6, fill: '#d9dde8', stroke: '#4a4f66', 'stroke-width': 5 }, head);
    [-36, -26, -16].forEach(function (y) { el('line', { x1: -24, y1: y, x2: 24, y2: y, stroke: '#9aa2b8', 'stroke-width': 3 }, head); });
    var glass = el('circle', { cx: 0, cy: -92, r: 50, fill: 'url(#glass)', stroke: '#2a3a6a', 'stroke-width': 6 }, head);
    var fil = el('path', { d: 'M-14 -50 L-14 -88 q4 -14 8 0 t8 0 t8 0 t-0 0 L14 -88 L14 -50', fill: 'none', stroke: '#5a4a3a', 'stroke-width': 4, 'stroke-linejoin': 'round' }, head);
    st.bulb = { g: g, head: head, glass: glass, fil: fil, rays: rays, c: c, o: o };
    if (C.brk === 'bulb') head.setAttribute('transform', 'translate(16 -34) rotate(18)');
    if (C.brk === 'none') setLit(true);
  }
  function setLit(on) {
    var B = st.bulb; if (!B) return;
    B.glass.setAttribute('fill', on ? 'url(#glassOn)' : 'url(#glass)'); B.glass.setAttribute('filter', on ? 'url(#gw)' : '');
    B.fil.setAttribute('stroke', on ? '#ff8a00' : '#5a4a3a'); B.rays.setAttribute('opacity', on ? 1 : 0);
  }
  function switches() {
    st.sw = {};
    ['sA', 'sB'].forEach(function (id) {
      var a = nodeOf(id + '0'), b = nodeOf(id + '1'); if (!a) return;
      var L = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      var c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, o = outward(c, { x: (b.x - a.x) / L, y: (b.y - a.y) / L });
      var lyS = (-(b.y - a.y) * o.x + (b.x - a.x) * o.y) / L; // إشارة الاتجاه الخارجي في الإحداثي المحلي y
      var g = el('g', { transform: 'translate(' + a.x + ' ' + a.y + ') rotate(' + ang + ')' }, layer);
      el('rect', { x: -22, y: -26, width: L + 44, height: 52, rx: 16, fill: '#ff8a3d', stroke: '#6b2a08', 'stroke-width': 5 }, g);
      [0, L].forEach(function (x) { el('circle', { cx: x, cy: 0, r: 16, fill: '#ffd23f', stroke: '#6b3a08', 'stroke-width': 4 }, g); });
      var lev = el('g', {}, g);
      el('line', { x1: 0, y1: 0, x2: L, y2: 0, stroke: '#4a1f05', 'stroke-width': 20, 'stroke-linecap': 'round' }, lev);
      el('line', { x1: 0, y1: 0, x2: L, y2: 0, stroke: '#e39a5b', 'stroke-width': 12, 'stroke-linecap': 'round' }, lev);
      el('circle', { cx: L - 6, cy: 0, r: 19, fill: '#ff3d6e', stroke: '#5a0a22', 'stroke-width': 4 }, lev);
      var open = C.brk === 'switch' && C.open === id;
      var rot = open ? 38 * (lyS > 0 ? 1 : -1) : 0;
      lev.setAttribute('transform', 'rotate(' + rot + ')');
      st.sw[id] = { g: g, lev: lev, open: open, sign: lyS > 0 ? 1 : -1, c: c };
    });
  }
  function labelsFor() {
    var B = st.bulb; if (B) { var side = Math.abs(B.o.y) > 0.5 ? { x: -1, y: 0 } : { x: 0, y: 1 }; var lp = { x: B.c.x + B.o.x * 118 + side.x * 140, y: B.c.y + B.o.y * 118 + side.y * 120 }; txt(layer, lp.x, lp.y, 'المصباح', { fill: '#fff3a0', 'font-size': 28, 'font-weight': 800, 'font-family': 'Baloo Bhaijaan 2, Tajawal' }); }
  }
  function fog() {
    if (!C.fog) return; var f = C.fog, g = el('g', {}, layer);
    var cl = el('g', { filter: 'url(#fog)' }, g);
    for (var k = 0; k < 7; k++) { var a = k / 7 * Math.PI * 2; el('circle', { cx: f.x + Math.cos(a) * f.r * 0.45, cy: f.y + Math.sin(a) * f.r * 0.4, r: f.r * 0.62, fill: '#2b2350' }, cl); }
    el('circle', { cx: f.x, cy: f.y, r: f.r * 0.7, fill: '#3a3168' }, cl);
    txt(g, f.x - 30, f.y - 10, '؟', { fill: '#b9adff', 'font-size': 56, 'font-weight': 800 }); txt(g, f.x + 34, f.y + 22, '؟', { fill: '#b9adff', 'font-size': 40, 'font-weight': 800 });
    st.fog = g; st.fogOn = true;
  }
  function samePoleMarks() {
    if (C.brk !== 'same') return;
    st.emptyN = el('circle', { cx: 252, cy: 680, r: 30, fill: 'none', stroke: '#ff5fa2', 'stroke-width': 5, 'stroke-dasharray': '8 8', class: 'pulse' }, layer);
  }
  function gapMarks() {
    if (C.brk !== 'gap') return; var a = nodeOf('g0'), b = nodeOf('g1');
    st.fray = [frayAt(a, b.x - a.x, b.y - a.y, layer), frayAt(b, a.x - b.x, a.y - b.y, layer)];
  }
  function probeLayer() {
    st.trail = el('path', { d: st.d, fill: 'none', stroke: '#7cff6b', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: 'url(#gw)', 'stroke-dasharray': '0 99999' }, layer);
    st.flow = el('path', { d: st.d, fill: 'none', stroke: '#fff07a', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-dasharray': '6 20', opacity: 0, class: 'flow' }, layer);
    var g = el('g', {}, layer); st.probe = g;
    el('circle', { r: 44, fill: 'rgba(124,255,107,.18)', stroke: '#7cff6b', 'stroke-width': 3, class: 'pulse' }, g);
    el('rect', { x: -9, y: -74, width: 18, height: 56, rx: 8, fill: '#ff5fa2', stroke: '#5a0a22', 'stroke-width': 4 }, g);
    el('rect', { x: -6, y: -86, width: 12, height: 14, rx: 4, fill: '#ffe14d' }, g);
    st.tipLight = el('circle', { cx: 0, cy: -10, r: 12, fill: '#7cff6b', filter: 'url(#gw)' }, g);
    el('path', { d: 'M-6 -20 L0 -2 L6 -20 Z', fill: '#d0d6e6', stroke: '#4a4f66', 'stroke-width': 3 }, g);
    st.x = el('g', { opacity: 0 }, layer);
    el('circle', { r: 34, fill: 'rgba(255,59,78,.25)', stroke: '#ff3b4e', 'stroke-width': 5 }, st.x);
    txt(st.x, 0, 3, '✕', { fill: '#ff3b4e', 'font-size': 46, 'font-weight': 900 });
  }
  function drawCase() {
    layer.innerHTML = ''; st = {}; buildPath();
    el('rect', { x: 0, y: 0, width: 800, height: 800, fill: 'url(#grid)' }, layer);
    txt(layer, 400, 400, C.place.split(' ')[0], { 'font-size': 220, opacity: 0.08 });
    drawWires(); gapMarks(); battery(); switches(); bulb(); samePoleMarks(); labelsFor(); fog(); probeLayer();
    st.cur = 0; st.max = 0; setProbe(0);
  }
  function setProbe(s) {
    st.cur = s; var q = pointAt(s); st.probe.setAttribute('transform', 'translate(' + q.x + ' ' + q.y + ')');
    st.trail.setAttribute('stroke-dasharray', s.toFixed(1) + ' 99999');
  }

  /* ---------- تتابع القضية ---------- */
  var stepsEl = document.getElementById('steps'), tipEl = document.getElementById('tip');
  function steps(i) { stepsEl.innerHTML = ['🔍 افحص', '🤔 استنتج', '🔧 أصلح'].map(function (t, k) { return '<b class="' + (k < i ? 'done' : k === i ? 'on' : '') + '">' + t + '</b>'; }).join(''); }
  function stopS() {
    if (C.brk === 'switch') return sOf(C.open + '0');
    if (C.brk === 'gap') return sOf('g0');
    if (C.brk === 'bulb') return sOf('b0');
    return st.total;
  }
  function startCase(i) {
    LIdx = i; C = CASES[i]; phase = 'intro'; drawCase(); steps(0); K.progress(i);
    document.getElementById('caseNo').textContent = 'القضية ' + '١٢٣٤٥٦'[i];
    document.getElementById('caseTitle').textContent = C.title; tipEl.textContent = C.place;
    K.card({ title: '📁 ' + C.title, html: '<p>' + C.place + '</p><p>' + C.story + '</p>', buttons: [{ t: 'ابدأ التحقيق 🔍', cls: 'pr', fn: beginProbe }] });
  }
  function beginProbe() {
    phase = 'probe'; st.stop = stopS(); st.passed = {};
    K.say(LIdx === 0 ? 'هذا <b>مسبار التيار</b> 🔦 عند القطب الموجب +. <b>اسحبه بإصبعك على السلك</b>: يضيء أخضر ما دام المسار متصلًا، ويتوقّف عند الانقطاع.' : 'اسحب <b>المسبار</b> على السلك من القطب الموجب + … وراقب أين يتوقّف!');
    tipEl.textContent = '👆 اسحب المسبار على السلك';
  }
  function toSvg(e) { var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = svg.getScreenCTM(); return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 }; }
  function project(q, lo, hi) {
    var p = pts(), S = st.S, best = null;
    for (var i = 1; i < p.length; i++) {
      if (S[i] < lo || S[i - 1] > hi) continue;
      var ax = p[i - 1].x, ay = p[i - 1].y, bx = p[i].x, by = p[i].y, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
      var t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.y - ay) * dy) / L2)), s = S[i - 1] + t * Math.sqrt(L2);
      if (s < lo || s > hi) { s = Math.max(lo, Math.min(hi, s)); }
      var pp = pointAt(s), d = Math.hypot(q.x - pp.x, q.y - pp.y);
      if (!best || d < best.d) best = { s: s, d: d };
    }
    return best;
  }
  var drag = false, lastTick = 0;
  svg.addEventListener('pointerdown', function (e) {
    K.audio(); var q = toSvg(e);
    if (phase === 'probe') { var pp = pointAt(st.cur); if (Math.hypot(q.x - pp.x, q.y - pp.y) < 95) { drag = true; svg.setPointerCapture(e.pointerId); K.sfx.click(); } else K.toast('ابدأ من المسبار المضيء 👆', 1200); }
    else if (phase === 'fix') tryFix(q);
  });
  svg.addEventListener('pointermove', function (e) { if (!drag || phase !== 'probe') return; moveProbe(toSvg(e)); });
  ['pointerup', 'pointercancel'].forEach(function (ev) { svg.addEventListener(ev, function () { drag = false; }); });
  function moveProbe(q) {
    var r = project(q, st.cur - 70, st.cur + 110); if (!r || r.d > 80) return;
    var s = Math.max(0, r.s);
    if (s > st.stop) s = st.stop;
    setProbe(s);
    if (s > st.max) { if (s - lastTick > 42) { lastTick = s; K.sfx.tick(); } st.max = s; }
    evidence(s);
    if (C.fog && st.fogOn) { var pp = pointAt(s); if (Math.hypot(pp.x - C.fog.x, pp.y - C.fog.y) < C.fog.r * 0.95) { st.fogOn = false; st.fog.style.transition = 'opacity .8s'; st.fog.style.opacity = 0; K.sfx.whoosh(0.6); } }
    if (s >= st.stop - 0.5) reachStop();
  }
  function evidence(s) {
    ['sA', 'sB'].forEach(function (id) { var e = sOf(id + '1'); if (e != null && s >= e && !st.passed[id]) { st.passed[id] = 1; K.sfx.beep(true); K.toast('✓ المفتاح مغلق — المسار متصل', 1500); } });
    var b1 = sOf('b1'); if (b1 != null && s >= b1 && !st.passed.b) { st.passed.b = 1; K.sfx.beep(true); K.toast('✓ المصباح مثبّت — المسار متصل', 1500); }
    var g1 = sOf('g1'); if (g1 != null && s >= g1 && !st.passed.g) { st.passed.g = 1; }
  }
  function reachStop() {
    if (phase !== 'probe') return; phase = 'report'; drag = false;
    var q = pointAt(st.stop), brk = C.brk;
    if (brk === 'none') { K.sfx.chime(); st.tipLight.setAttribute('fill', '#ffe14d'); }
    else {
      K.sfx.buzz(); K.vibrate([40, 50, 40]); st.tipLight.setAttribute('fill', '#ff3b4e');
      var xq = brk === 'same' ? { x: 252, y: 680 } : brk === 'gap' ? { x: (nodeOf('g0').x + nodeOf('g1').x) / 2, y: (nodeOf('g0').y + nodeOf('g1').y) / 2 } : q;
      st.x.setAttribute('transform', 'translate(' + xq.x + ' ' + xq.y + ')'); st.x.setAttribute('opacity', 1); st.x.setAttribute('class', 'pulse'); st.brkPt = brk === 'same' ? { x: 560, y: 630 } : brk === 'bulb' ? st.bulb.c : brk === 'switch' ? st.sw[C.open].c : xq;
      if (st.fogOn) { st.fogOn = false; st.fog.style.transition = 'opacity .8s'; st.fog.style.opacity = 0; }
    }
    K.say(STOP_SAY[brk]); tipEl.textContent = brk === 'none' ? '✓ المسار مغلق' : '✕ موضع الانقطاع';
    setTimeout(report, TEST ? 0 : 1600);
  }
  function report() {
    steps(1);
    var keys = Object.keys(REPORT).filter(function (k) { return k !== C.brk; }).sort(function () { return Math.random() - 0.5; }).slice(0, 2);
    var opts = [C.brk].concat(keys).map(function (k) { return '<span class="cause"><span class="ic">' + REPORT[k].ic + '</span><span>' + REPORT[k].t + '</span></span>'; });
    K.ask({ title: '📝 تقرير المحقّق', q: C.brk === 'none' ? 'أكمل التقرير: المصباح <b>مضيء</b> لأنّ…' : 'أكمل التقرير: المصباح <b>منطفئ</b> لأنّ…', options: opts, answer: 0, why: 'استنتاج صحيح يا محقّق!', next: C.brk === 'none' ? 'أغلق القضية ✓' : 'لنُصلحه 🔧',
      hint: 'انظر إلى موضع توقّف المسبار… ماذا ترى هناك؟',
      done: function (first) { if (!first) score.wrong++; if (C.brk === 'none') closeCase(); else { phase = 'fix'; steps(2); K.say(FIX_SAY[C.brk]); tipEl.textContent = '🔧 المس موضع الانقطاع'; } } });
  }
  function tryFix(q) {
    var b = st.brkPt; if (!b) return;
    if (Math.hypot(q.x - b.x, q.y - b.y) > 110) { K.toast('المس موضع الانقطاع ✕', 1200); return; }
    phase = 'fixing'; K.sfx.click(); var brk = C.brk;
    var done = function () { st.x.setAttribute('opacity', 0); st.x.removeAttribute('class'); K.sfx.clunk(); setTimeout(lightUp, 350); };
    if (brk === 'switch') { var sw = st.sw[C.open]; animate(450, function (k) { sw.lev.setAttribute('transform', 'rotate(' + (38 * sw.sign * (1 - k)) + ')'); }, done); }
    else if (brk === 'bulb') animate(700, function (k) { st.bulb.head.setAttribute('transform', 'translate(' + (16 * (1 - k)) + ' ' + (-34 * (1 - k)) + ') rotate(' + (18 * (1 - k) + k * 720) + ')'); }, done);
    else if (brk === 'gap') {
      var a = nodeOf('g0'), c = nodeOf('g1'); st.fray.forEach(function (f) { f.remove(); });
      var g = el('g', {}, st.wires); var d = 'M' + a.x + ' ' + a.y + 'L' + c.x + ' ' + c.y;
      el('path', { d: d, stroke: '#4a1f05', 'stroke-width': 24 }, g); el('path', { d: d, stroke: '#e8954f', 'stroke-width': 14 }, g);
      var sl = el('rect', { x: a.x - 16, y: Math.min(a.y, c.y) - 10, width: 32, height: Math.abs(c.y - a.y) + 20, rx: 10, fill: '#7cff6b', stroke: '#145a2a', 'stroke-width': 5 }, layer);
      animate(500, function (k) { sl.setAttribute('transform', 'translate(0 ' + (-120 * (1 - k)) + ')'); sl.setAttribute('opacity', k); }, done);
    } else if (brk === 'same') {
      var p = C.nodes; p.pop(); p.push(n(225, 600), n(225, 680), { x: N.x, y: N.y, k: 'N' });
      var keep = st.wires; buildPath(); drawWires(); layer.insertBefore(st.wires, keep); keep.remove();
      var tail = el('path', { d: 'M560 600L225 600L225 680L258 680', fill: 'none', stroke: '#7cff6b', 'stroke-width': 11, 'stroke-linecap': 'round', filter: 'url(#gw)', 'stroke-dasharray': '0 9999' }, layer), TL = 335 + 80 + 33;
      animate(900, function (k) { tail.setAttribute('stroke-dasharray', (TL * k).toFixed(1) + ' 9999'); }, function () { tail.remove(); if (st.emptyN) st.emptyN.remove(); st.trail.setAttribute('d', st.d); st.flow.setAttribute('d', st.d); done(); });
    }
  }
  function lightUp() {
    setLit(true); K.sfx.power(); K.flash('#fff3a0', 0.3);
    st.trail.setAttribute('stroke-dasharray', '99999 0'); st.trail.setAttribute('stroke', '#ffe14d'); st.flow.setAttribute('opacity', 1);
    st.probe.setAttribute('opacity', 0);
    K.say('⚡ اكتمل المسار فأضاء المصباح! أحسنت يا محقّق.');
    setTimeout(closeCase, TEST ? 0 : 1600);
  }
  function closeCase() {
    phase = 'closed'; steps(3);
    if (C.brk === 'none') { st.flow.setAttribute('opacity', 1); st.trail.setAttribute('stroke', '#ffe14d'); st.trail.setAttribute('stroke-dasharray', '99999 0'); st.probe.setAttribute('opacity', 0); }
    var s = document.createElement('div'); s.className = 'stamp ok'; s.textContent = 'حُلّت القضية ✓'; document.getElementById('file').appendChild(s);
    K.sfx.fanfare(); K.confetti(50); K.progress(LIdx + 1);
    setTimeout(function () {
      s.remove();
      if (LIdx < CASES.length - 1) K.card({ title: 'أُغلقت القضية ' + '١٢٣٤٥٦'[LIdx] + ' 🗂️', html: '<p>عادت الكهرباء إلى <b>' + C.place + '</b>!</p>', buttons: [{ t: 'القضية التالية ⬅', cls: 'pr', fn: function () { startCase(LIdx + 1); } }] });
      else finish();
    }, TEST ? 0 : 1900);
  }
  function finish() {
    K.say('حللتَ القضايا الستّ كلها! أنت أمهر محقّق دوائر في مدينة نُحاس 🕵️');
    var stars = score.wrong <= 1 ? 3 : score.wrong <= 3 ? 2 : 1;
    K.finish({ stars: stars, key: 'detective', title: 'شارة المحقّق الذهبية! 🕵️⚡', html:
      '<p><b>طريقة المحقّق نُحاس:</b></p><p>🔦 تتبّع السلك من <b>القطب الموجب +</b>؛ ما دام المسار متصلًا يستمرّ التيار.</p>' +
      '<p>✕ حيث يتوقّف المسبار يكون <b>موضع انقطاع المسار</b>: مفتاح مفتوح، أو سلك مقطوع، أو مصباح غير مثبّت، أو سلك عاد إلى القطب نفسه.</p>' +
      '<p>💡 يضيء المصباح فقط عندما يصل المسار إلى <b>القطب السالب −</b> دون انقطاع.</p>' });
  }
  function animate(ms, fn, done) { if (TEST) { fn(1); if (done) done(); return; } var t0 = performance.now(); (function f(t) { var k = Math.min(1, (t - t0) / ms); fn(k); if (k < 1) requestAnimationFrame(f); else if (done) done(); })(t0); }

  /* ---------- تنين بقبعة محقّق ---------- */
  function detectiveDragon(cb) {
    var img = new Image(); img.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = img.width; c.height = img.height; var x = c.getContext('2d'); x.drawImage(img, 0, 0);
        var cx = img.width * 0.5, cy = img.height * 0.165, w = img.width * 0.36;
        x.save(); x.translate(cx, cy); x.rotate(-0.08);
        x.fillStyle = '#7a4a1e'; x.strokeStyle = '#3a1f08'; x.lineWidth = 6;
        x.beginPath(); x.ellipse(0, 10, w * 0.72, w * 0.16, 0, 0, Math.PI * 2); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(-w * 0.46, 10); x.bezierCurveTo(-w * 0.46, -w * 0.5, w * 0.46, -w * 0.5, w * 0.46, 10); x.closePath(); x.fill(); x.stroke();
        x.save(); x.clip(); x.strokeStyle = 'rgba(255,210,140,.45)'; x.lineWidth = 4; for (var k = -w; k < w; k += 18) { x.beginPath(); x.moveTo(k, -w); x.lineTo(k + w * 0.6, 20); x.stroke(); x.beginPath(); x.moveTo(k + w * 0.6, -w); x.lineTo(k, 20); x.stroke(); } x.restore();
        x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(0, -w * 0.36, 9, 0, 7); x.fill();
        x.restore();
        cb(c.toDataURL('image/png'));
      } catch (e) { cb(null); }
    }; img.onerror = function () { cb(null); }; img.src = K.base + 'dragon-full.webp';
  }

  /* ---------- البدء ---------- */
  K.bar('المحقّق نُحاس', CASES.length);
  if (TEST) window.__DET = { CASES: CASES, startCase: startCase, moveProbe: moveProbe, pointAt: pointAt, st: function () { return st; }, tryFix: tryFix, get phase() { return phase; }, score: score };
  var intro = K.intro({ title: 'المحقّق نُحاس 🕵️', text: 'انطفأت مصابيح في أنحاء المدينة، وجاءت <b>ستّ قضايا</b> إلى مكتب المحقّق!<br>🔦 مرّر <b>مسبار التيار</b> على السلك لتحدّد <b>موضع انقطاع المسار</b>.<br>📝 اكتب تقريرك: <b>لماذا</b> أضاء المصباح أو انطفأ؟<br>🔧 ثم أصلح الدائرة.', button: 'افتح ملف القضايا 📂', start: function () { startCase(0); } });
  detectiveDragon(function (url) {
    if (!url) return; var big = intro.querySelector('.k-big'); if (big) big.src = url;
    K._drUrl = url; var obs = setInterval(function () { var g = document.querySelector('.k-guide .k-dr'); if (g) { g.src = url; clearInterval(obs); } }, 300);
  });
})();
