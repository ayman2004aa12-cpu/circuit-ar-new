/* ورشة نُحاس — يبني الطفل الدائرة بقطع حقيقية الشكل، يتوقّع، يختبر، ويفسّر */
(function () {
  'use strict';
  var K = window.Kit, NS = 'http://www.w3.org/2000/svg', TEST = /[?&]test/.test(location.search);
  var CELL = 150, HC = 75;
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // ش، ق، ج، غ  (N,E,S,W)
  var BASE = { S: [1, 3], C: [0, 1], BAT: [1, 3], BULB: [1, 3], SW: [1, 3], BRK: [1, 3], SHORT: [1, 3] };
  function sidesOf(t) { if (!t || !BASE[t.type]) return []; return BASE[t.type].map(function (s) { return (s + t.r) % 4; }); }
  function conducts(t) { return t.type !== 'BRK' && t.type !== 'SHORT' && !(t.type === 'SW' && t.open); }
  function el(tag, at, parent) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }
  function T(type, r, o) { var t = { type: type, r: r || 0 }; for (var k in (o || {})) t[k] = o[k]; return t; }
  var NAMES = { S: 'سلك مستقيم', C: 'سلك منحنٍ', SW: 'مفتاح', BRK: 'سلك', SHORT: 'سلك', BULB: 'مصباح' };

  /* ---------- التحديات ---------- */
  function ring() { // دائرة 4×3 كاملة: البطارية أسفل، المصباح أعلى
    return [
      [T('C', 1), T('S', 0), T('BULB', 0), T('C', 2)],
      [T('S', 1), T('DEC', 0, { d: 0 }), T('DEC', 0, { d: 1 }), T('S', 1)],
      [T('C', 0), T('BAT', 0), T('S', 0), T('C', 3)]
    ];
  }
  var LEVELS = [
    { title: 'أكمل المسار', goal: 'في الدائرة <b>فراغان</b>. اسحب القطع المناسبة إلى الفراغين ليكتمل المسار من <b>+</b> إلى <b>−</b>، ثم اضغط <b>اختبر</b>.',
      make: function () { var g = ring(); g[1][3] = null; g[0][0] = null; return g; }, tray: [T('S'), T('C'), T('S')],
      say: 'مرحبًا في ورشتي! اسحب قطعة من الأسفل وضعها في <b>الفراغ الأصفر</b>. يمكنك لمس القطعة لتدويرها.',
      q: { q: 'لماذا أضاء المصباح؟', options: ['لأنّ القطع أكملت المسار من القطب الموجب إلى القطب السالب', 'لأنّ القطع جديدة ولامعة', 'لأنّ المصباح في أعلى اللوحة'], why: 'بإضافة القطعتين <b>اتصل المسار</b> فسرى التيار.' } },
    { title: 'لغز الأسلاك', goal: 'كل القطع موجودة لكنّ بعضها <b>مقلوب</b>! المس القطعة لتدويرها حتى تتصل الأسلاك، ثم اختبر.',
      make: function () { var g = ring(); g[0][1].r = 1; g[0][3].r = 1; g[1][0].r = 0; g[2][3].r = 0; g.forEach(function (row) { row.forEach(function (t) { if (t && (t.type === 'S' || t.type === 'C')) t.rot = true; }); }); return g; }, tray: [],
      say: 'بعض القطع لا تتصل بجاراتها. انظر إلى <b>الدوائر الذهبية</b> عند أطراف كل قطعة: يجب أن تتلامس!',
      q: { q: 'ما سرّ نجاحك في لغز الأسلاك؟', options: ['كل قطعة اتصلت بالقطعة التي بجانبها، فصار المسار متصلًا', 'غيّرتُ لون الأسلاك', 'أضفتُ بطارية أخرى'], why: 'المسار المغلق سلسلة متصلة لا تنقطع.' } },
    { title: 'مفتاح التحكّم', goal: 'ضع <b>المفتاح</b> في الفراغ، ثم اختبر. بعد ذلك <b>المس المفتاح</b> لتفتحه وتغلقه، وراقب المصباح.',
      make: function () { var g = ring(); g[1][3] = null; return g; }, tray: [T('SW', 0, { open: true })],
      say: 'هذا <b>مفتاح</b>! ضعه في الفراغ… لاحظ أنّ ذراعه <b>مرفوعة</b> الآن.',
      predict: { q: 'ذراع المفتاح مرفوعة (مفتوح). هل سيضيء المصباح عند الاختبار؟', options: ['لا، لأنّ المفتاح المفتوح يقطع المسار', 'نعم، لأنّ كل القطع موجودة'], answer: 0, why: 'المفتاح المفتوح يترك <b>فراغًا</b> في المسار.' },
      q: { q: 'ماذا يفعل المفتاح في الدائرة؟', options: ['يغلق المسار فيضيء المصباح، ويفتحه فينطفئ', 'يزيد قوة البطارية', 'يغيّر لون الضوء'], why: 'المفتاح <b>يتحكّم</b> في المسار: مغلق = يمرّ التيار، مفتوح = يتوقّف.' } },
    { title: 'قطعة واحدة فقط', goal: 'في المسار <b>فراغ واحد</b>، وأمامك ثلاث قطع تبدو متشابهة. <b>انظر جيدًا</b> واختر القطعة التي تُكمل المسار.',
      make: function () { var g = ring(); g[1][0] = null; return g; }, tray: [T('BRK'), T('SHORT'), T('S')], single: true,
      say: 'انتبه! قطعة واحدة فقط تُكمل المسار. دقّق في <b>طرفي</b> كل قطعة ووسطها.',
      q: { q: 'لماذا لم تنجح القطعتان الأخريان؟', options: ['لأنّ إحداهما مقطوعة في وسطها، والأخرى قصيرة لا تصل طرفي الفراغ', 'لأنّ لونهما مختلف', 'لأنّهما ثقيلتان'], why: 'القطعة يجب أن <b>تصل الطرفين</b> دون انقطاع.' } },
    { title: 'توقّع ثم اختبر', goal: 'أمامك <b>ثلاث دوائر</b>. حلّلها وتوقّع: أيّها يضيء مصباحها؟ اختر لكل دائرة، ثم اضغط <b>اختبر</b>.', mini: true,
      say: 'أنت الآن مهندس الورشة! انظر إلى كل دائرة: هل <b>المسار مغلق</b> من + إلى −؟',
      boards: [
        { tag: 'أ', grid: function () { return [[T('C', 1), T('BULB', 0), T('SW', 0, { open: false }), T('C', 2)], [T('C', 0), T('BAT', 0), T('S', 0), T('C', 3)]]; }, ans: 1, why: 'الدائرة أ: المسار مغلق والمفتاح مغلق ✓' },
        { tag: 'ب', grid: function () { return [[T('C', 1), T('BULB', 0), T('SW', 0, { open: true }), T('C', 2)], [T('C', 0), T('BAT', 0), T('S', 0), T('C', 3)]]; }, ans: 0, why: 'الدائرة ب: المفتاح مفتوح ✗' },
        { tag: 'ج', grid: function () { return [[T('C', 1), T('BULB', 0), T('SW', 0, { open: false }), T('C', 2)], [T('C', 0), T('BAT', 0), T('BRK', 0), T('C', 3)]]; }, ans: 0, why: 'الدائرة ج: سلك مقطوع ✗' }
      ] }
  ];

  /* ---------- رسم القطع ---------- */
  var defsDone = false;
  function defs(svg) {
    var d = el('defs', {}, svg);
    d.innerHTML = '<filter id="wg" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1200" height="1000"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<radialGradient id="wgl" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#cfe8ff" stop-opacity=".6"/><stop offset="1" stop-color="#7fa6d8" stop-opacity=".55"/></radialGradient>' +
      '<radialGradient id="wglOn" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff3a0"/><stop offset="1" stop-color="#ffc83a"/></radialGradient>' +
      '<style>.fl{animation:wd .5s linear infinite}@keyframes wd{to{stroke-dashoffset:-30}}.slot{animation:sl 1.1s ease-in-out infinite}@keyframes sl{50%{opacity:.35}}.rays{animation:rr 5s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes rr{to{transform:rotate(360deg)}}</style>';
  }
  function wire(g, d) { el('path', { d: d, fill: 'none', stroke: '#4a1f05', 'stroke-width': 30, 'stroke-linecap': 'round' }, g); el('path', { d: d, fill: 'none', stroke: '#e8954f', 'stroke-width': 18, 'stroke-linecap': 'round' }, g); el('path', { d: d, fill: 'none', stroke: '#ffc58a', 'stroke-width': 5, opacity: .8, 'stroke-linecap': 'round' }, g); }
  function pad(g, s) { var p = [[HC, 4], [146, HC], [HC, 146], [4, HC]][s]; el('circle', { cx: p[0], cy: p[1], r: 13, fill: '#ffd23f', stroke: '#6b3a08', 'stroke-width': 4 }, g); }
  function drawTile(g, t) {
    g.innerHTML = '';
    el('rect', { x: 4, y: 4, width: 142, height: 142, rx: 20, fill: t ? '#137360' : 'none', stroke: t ? '#0a3a30' : 'none', 'stroke-width': 3 }, g);
    if (!t) { el('rect', { x: 12, y: 12, width: 126, height: 126, rx: 18, fill: 'rgba(255,225,77,.12)', stroke: '#ffe14d', 'stroke-width': 5, 'stroke-dasharray': '14 10', class: 'slot' }, g); el('text', { x: HC, y: HC + 4, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 60, fill: '#ffe14d', opacity: .7, 'font-weight': 800 }, g).textContent = '+'; return; }
    if (t.type === 'DEC') { decor(g, t.d); return; }
    var r = el('g', { transform: 'rotate(' + (t.r * 90) + ' ' + HC + ' ' + HC + ')' }, g);
    if (t.type === 'S') { wire(r, 'M0 75L150 75'); [1, 3].forEach(function (s) { pad(r, s); }); }
    else if (t.type === 'C') { wire(r, 'M75 0A75 75 0 0 0 150 75'); [0, 1].forEach(function (s) { pad(r, s); }); }
    else if (t.type === 'BRK') { wire(r, 'M0 75L58 75'); wire(r, 'M92 75L150 75'); [[58, 1], [92, -1]].forEach(function (q) { for (var k = -2; k <= 2; k++) { var a = (q[1] > 0 ? 0 : Math.PI) + k * 0.4; el('line', { x1: q[0], y1: 75, x2: q[0] + Math.cos(a) * 18, y2: 75 + Math.sin(a) * 18, stroke: '#ffb060', 'stroke-width': 4, 'stroke-linecap': 'round' }, r); } }); [1, 3].forEach(function (s) { pad(r, s); }); }
    else if (t.type === 'SHORT') { wire(r, 'M42 75L108 75'); el('circle', { cx: 42, cy: 75, r: 11, fill: '#ffd23f', stroke: '#6b3a08', 'stroke-width': 4 }, r); el('circle', { cx: 108, cy: 75, r: 11, fill: '#ffd23f', stroke: '#6b3a08', 'stroke-width': 4 }, r); }
    else if (t.type === 'BAT') {
      wire(r, 'M0 75L22 75'); wire(r, 'M128 75L150 75');
      el('rect', { x: 18, y: 46, width: 76, height: 58, rx: 14, fill: '#2fd06b', stroke: '#0b3b1d', 'stroke-width': 5 }, r);
      el('rect', { x: 88, y: 46, width: 36, height: 58, rx: 10, fill: '#f2a33a', stroke: '#6b3a08', 'stroke-width': 5 }, r);
      el('rect', { x: 122, y: 62, width: 10, height: 26, rx: 4, fill: '#ffe27a', stroke: '#6b3a08', 'stroke-width': 3 }, r);
      tx(r, 106, 78, '+', 40, '#fff'); tx(r, 44, 76, '−', 44, '#fff'); tx(r, 72, 78, '⚡', 22);
      [1, 3].forEach(function (s) { pad(r, s); });
    } else if (t.type === 'BULB') {
      wire(r, 'M0 75L150 75');
      var on = !!t.lit;
      if (on) { var rays = el('g', { class: 'rays' }, r); for (var k = 0; k < 10; k++) { var a = k * Math.PI / 5; el('line', { x1: 75 + Math.cos(a) * 38, y1: 40 + Math.sin(a) * 38, x2: 75 + Math.cos(a) * 56, y2: 40 + Math.sin(a) * 56, stroke: '#ffe14d', 'stroke-width': 6, 'stroke-linecap': 'round' }, rays); } }
      el('rect', { x: 50, y: 62, width: 50, height: 26, rx: 8, fill: '#8e5cff', stroke: '#2b1466', 'stroke-width': 4 }, r);
      el('rect', { x: 61, y: 50, width: 28, height: 16, rx: 4, fill: '#d9dde8', stroke: '#4a4f66', 'stroke-width': 3 }, r);
      el('circle', { cx: 75, cy: 32, r: 26, fill: on ? 'url(#wglOn)' : 'url(#wgl)', stroke: '#2a3a6a', 'stroke-width': 4, filter: on ? 'url(#wg)' : '' }, r);
      el('path', { d: 'M68 52L68 34q3-8 5 0t5 0L82 52', fill: 'none', stroke: on ? '#ff8a00' : '#5a4a3a', 'stroke-width': 3 }, r);
      [1, 3].forEach(function (s) { pad(r, s); });
    } else if (t.type === 'SW') {
      wire(r, 'M0 75L40 75'); wire(r, 'M110 75L150 75');
      el('rect', { x: 26, y: 58, width: 98, height: 34, rx: 12, fill: '#ff8a3d', stroke: '#6b2a08', 'stroke-width': 4 }, r);
      [40, 110].forEach(function (x) { el('circle', { cx: x, cy: 75, r: 11, fill: '#ffd23f', stroke: '#6b3a08', 'stroke-width': 4 }, r); });
      var lev = el('g', { transform: 'rotate(' + (t.open ? -40 : 0) + ' 40 75)' }, r);
      el('line', { x1: 40, y1: 75, x2: 112, y2: 75, stroke: '#4a1f05', 'stroke-width': 13, 'stroke-linecap': 'round' }, lev);
      el('line', { x1: 40, y1: 75, x2: 112, y2: 75, stroke: '#e39a5b', 'stroke-width': 7, 'stroke-linecap': 'round' }, lev);
      el('circle', { cx: 112, cy: 75, r: 12, fill: '#ff3d6e', stroke: '#5a0a22', 'stroke-width': 3 }, lev);
      [1, 3].forEach(function (s) { pad(r, s); });
    }
    if (t.user) { var x = el('g', { class: 'rm' }, g); el('circle', { cx: 24, cy: 24, r: 16, fill: '#ff3b4e', stroke: '#fff', 'stroke-width': 3 }, x); tx(x, 24, 26, '✕', 18, '#fff'); }
    if (t.rot || (t.user && t.type !== 'SW')) { var ro = el('g', {}, g); el('circle', { cx: 126, cy: 24, r: 15, fill: '#5ce1ff', stroke: '#fff', 'stroke-width': 3 }, ro); tx(ro, 126, 26, '↻', 20, '#0b2654'); }
  }
  function tx(g, x, y, s, size, fill) { var t = el('text', { x: x, y: y, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': size, 'font-weight': 900, fill: fill || '#fff', 'font-family': 'Tajawal,sans-serif' }, g); t.textContent = s; return t; }
  function decor(g, d) {
    if (d === 0) { el('rect', { x: 35, y: 45, width: 80, height: 60, rx: 8, fill: '#231a4a', stroke: '#0a3a30', 'stroke-width': 4 }, g); for (var k = 0; k < 4; k++) { el('rect', { x: 42 + k * 19, y: 34, width: 8, height: 12, fill: '#d0d6e6' }, g); el('rect', { x: 42 + k * 19, y: 104, width: 8, height: 12, fill: '#d0d6e6' }, g); } el('circle', { cx: 52, cy: 60, r: 6, fill: '#5ce1ff' }, g); }
    else { el('rect', { x: 30, y: 60, width: 90, height: 30, rx: 15, fill: '#f2d3a0', stroke: '#6b4a1e', 'stroke-width': 4 }, g); ['#ff3b4e', '#ffd23f', '#3f7bff', '#2b2b2b'].forEach(function (c, k) { el('rect', { x: 48 + k * 16, y: 60, width: 8, height: 30, fill: c }, g); }); }
  }

  /* ---------- اللوحة ---------- */
  function Board(container, grid, opt) {
    var B = this; opt = opt || {}; B.grid = grid; B.rows = grid.length; B.cols = grid[0].length; B.slots = {};
    grid.forEach(function (row, y) { row.forEach(function (t, x) { if (t === null) B.slots[x + ',' + y] = 1; }); });
    B.wrap = document.createElement('div'); B.wrap.className = 'board'; container.appendChild(B.wrap);
    if (opt.tag) { var tg = document.createElement('div'); tg.className = 'tag'; tg.textContent = opt.tag; B.wrap.appendChild(tg); }
    B.svg = el('svg', { viewBox: '-10 -10 ' + (B.cols * CELL + 20) + ' ' + (B.rows * CELL + 20) }, null); B.wrap.appendChild(B.svg); defs(B.svg);
    B.cellsG = el('g', {}, B.svg); B.g = []; for (var y = 0; y < B.rows; y++) { B.g.push([]); for (var x = 0; x < B.cols; x++) { var cg = el('g', { transform: 'translate(' + x * CELL + ' ' + y * CELL + ')' }, B.cellsG); cg.dataset.x = x; cg.dataset.y = y; B.g[y].push(cg); } }
    B.fx = el('g', {}, B.svg);
    B.redraw();
  }
  Board.prototype.redraw = function () { for (var y = 0; y < this.rows; y++) for (var x = 0; x < this.cols; x++) drawTile(this.g[y][x], this.grid[y][x]); };
  Board.prototype.at = function (x, y) { if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return undefined; return this.grid[y][x]; };
  Board.prototype.cellFromEvent = function (e) { var pt = this.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var m = this.svg.getScreenCTM(); if (!m) return null; var q = pt.matrixTransform(m.inverse()); var x = Math.floor(q.x / CELL), y = Math.floor(q.y / CELL); if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return null; return { x: x, y: y, lx: q.x - x * CELL, ly: q.y - y * CELL }; };
  Board.prototype.bestRot = function (x, y, t) {
    var need = []; for (var s = 0; s < 4; s++) { var nb = this.at(x + DX[s], y + DY[s]); if (nb && sidesOf(nb).indexOf((s + 2) % 4) >= 0) need.push(s); }
    var best = 0, bs = -1; for (var r = 0; r < 4; r++) { var sd = sidesOf({ type: t.type, r: r }), sc = 0; need.forEach(function (n) { if (sd.indexOf(n) >= 0) sc++; }); if (sc > bs) { bs = sc; best = r; } } return best;
  };
  Board.prototype.trace = function () {
    var bx = -1, by = -1, bt = null;
    for (var y = 0; y < this.rows; y++) for (var x = 0; x < this.cols; x++) if (this.grid[y][x] && this.grid[y][x].type === 'BAT') { bx = x; by = y; bt = this.grid[y][x]; }
    var plus = (1 + bt.r) % 4, minus = (3 + bt.r) % 4, pts = [], bulbs = [];
    var mid = function (x, y, s) { return { x: x * CELL + HC + DX[s] * HC, y: y * CELL + HC + DY[s] * HC }; };
    var cen = function (x, y) { return { x: x * CELL + HC, y: y * CELL + HC }; };
    pts.push(cen(bx, by)); pts.push(mid(bx, by, plus));
    var cx = bx + DX[plus], cy = by + DY[plus], enter = (plus + 2) % 4;
    for (var i = 0; i < 60; i++) {
      var t = this.at(cx, cy);
      if (!t || t.type === 'DEC') return { closed: false, pts: pts, brk: pts[pts.length - 1], reason: 'gap', cell: { x: cx, y: cy } };
      var sd = sidesOf(t);
      if (sd.indexOf(enter) < 0) return { closed: false, pts: pts, brk: pts[pts.length - 1], reason: 'mismatch', cell: { x: cx, y: cy } };
      if (t.type === 'BAT') { if (enter === minus) { pts.push(cen(cx, cy)); return { closed: true, pts: pts, bulbs: bulbs }; } return { closed: false, pts: pts, brk: pts[pts.length - 1], reason: 'same' }; }
      if (!conducts(t)) { var c = cen(cx, cy); if (t.type === 'SHORT') { pts.push({ x: (pts[pts.length - 1].x + c.x) / 2, y: (pts[pts.length - 1].y + c.y) / 2 }); } else pts.push({ x: (pts[pts.length - 1].x * 0.55 + c.x * 0.45), y: (pts[pts.length - 1].y * 0.55 + c.y * 0.45) }); return { closed: false, pts: pts, brk: c, reason: t.type === 'SW' ? 'switch' : t.type === 'SHORT' ? 'short' : 'broken', cell: { x: cx, y: cy } }; }
      if (t.type === 'BULB') bulbs.push(t);
      var out = sd[0] === enter ? sd[1] : sd[0];
      pts.push(cen(cx, cy)); pts.push(mid(cx, cy, out));
      cx += DX[out]; cy += DY[out]; enter = (out + 2) % 4;
    }
    return { closed: false, pts: pts, brk: pts[pts.length - 1], reason: 'gap' };
  };
  Board.prototype.clearFx = function () { this.fx.innerHTML = ''; var self = this; this.grid.forEach(function (row) { row.forEach(function (t) { if (t && t.type === 'BULB') t.lit = false; }); }); };
  Board.prototype.showResult = function (res, instant, cb) {
    var B = this; B.clearFx(); B.redraw();
    var d = res.pts.map(function (p, i) { return (i ? 'L' : 'M') + p.x + ' ' + p.y; }).join('');
    var L = 0; for (var i = 1; i < res.pts.length; i++) L += Math.hypot(res.pts[i].x - res.pts[i - 1].x, res.pts[i].y - res.pts[i - 1].y);
    var probe = el('path', { d: d, fill: 'none', stroke: '#7cff6b', 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: 'url(#wg)', 'stroke-dasharray': '0 99999' }, B.fx);
    var dot = el('circle', { r: 16, fill: '#fff', filter: 'url(#wg)' }, B.fx);
    var fin = function () {
      dot.remove();
      if (res.closed) {
        probe.setAttribute('stroke', '#ffe14d'); probe.setAttribute('stroke-dasharray', '99999 0');
        el('path', { d: d, fill: 'none', stroke: '#fff7b0', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-dasharray': '8 22', class: 'fl' }, B.fx);
        res.bulbs.forEach(function (b) { b.lit = true; }); B.redraw();
      } else {
        probe.setAttribute('stroke', '#ff5f6d');
        var x = el('g', { transform: 'translate(' + res.brk.x + ' ' + res.brk.y + ')' }, B.fx);
        el('circle', { r: 34, fill: 'rgba(255,59,78,.3)', stroke: '#ff3b4e', 'stroke-width': 6 }, x); tx(x, 0, 3, '✕', 44, '#ff3b4e');
      }
      if (cb) cb();
    };
    if (instant || TEST) { probe.setAttribute('stroke-dasharray', L + ' 99999'); fin(); return; }
    var t0 = performance.now(), dur = Math.max(700, L / 0.9);
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), s = L * k; probe.setAttribute('stroke-dasharray', s.toFixed(1) + ' 99999');
      var q = pointOn(res.pts, s); dot.setAttribute('cx', q.x); dot.setAttribute('cy', q.y);
      if (Math.random() < 0.3) K.sfx.tick();
      if (k < 1) requestAnimationFrame(step); else fin();
    })(t0);
  };
  function pointOn(pts, s) { for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); if (s <= l) { var k = s / (l || 1); return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k }; } s -= l; } return pts[pts.length - 1]; }

  /* ---------- اللعب ---------- */
  var boardsEl = document.getElementById('boards'), trayEl = document.getElementById('tray'), testBtn = document.getElementById('test');
  var LI = 0, L = null, board = null, minis = [], sel = null, phase = 'build', score = { wrong: 0 }, preds = [];
  var REASON = {
    gap: 'توقّف المسار عند <b>فراغ</b> بلا سلك! ضع قطعة تُكمله.',
    mismatch: 'هنا قطعتان <b>غير متصلتين</b>؛ الدائرتان الذهبيتان لا تتلامسان. دوّر القطعة!',
    switch: '<b>المفتاح مفتوح</b>، فالمسار منقطع. المس المفتاح لإغلاقه.',
    broken: 'هذه القطعة <b>مقطوعة في وسطها</b>، فلا تُكمل المسار!',
    short: 'هذه القطعة <b>قصيرة</b> لا تصل طرفي الفراغ، فالمسار منقطع!',
    same: 'عاد المسار إلى القطب نفسه!'
  };
  function setHead() { document.getElementById('lvl').textContent = '١٢٣٤٥'[LI]; document.getElementById('title').textContent = L.title; document.getElementById('goal').innerHTML = L.goal; }
  function start(i) {
    LI = i; L = LEVELS[i]; phase = 'build'; sel = null; boardsEl.innerHTML = ''; trayEl.innerHTML = ''; minis = []; preds = [];
    boardsEl.classList.toggle('mini', !!L.mini); setHead(); K.progress(i);
    testBtn.textContent = L.mini ? '⚡ اختبر الدوائر الثلاث' : '⚡ اختبر الدائرة'; testBtn.disabled = false; testBtn.style.opacity = 1;
    if (L.mini) {
      L.boards.forEach(function (bd, k) {
        var b = new Board(boardsEl, bd.grid(), { tag: bd.tag }); minis.push(b); preds.push(null);
        var pr = document.createElement('div'); pr.className = 'pred';
        pr.innerHTML = '<button data-v="1">💡 يضيء</button><button data-v="0">🌑 لا يضيء</button>'; b.wrap.appendChild(pr);
        pr.querySelectorAll('button').forEach(function (btn) { btn.onclick = function () { K.audio(); K.sfx.click(); preds[k] = +btn.dataset.v; pr.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === btn); }); }; });
      });
    } else {
      board = new Board(boardsEl, L.make());
      board.svg.addEventListener('pointerdown', onBoardDown);
      L.tray.forEach(function (t, k) { addPiece(t, k); });
    }
    K.say(L.say);
  }
  function addPiece(t, k) {
    var p = document.createElement('div'); p.className = 'piece'; p.dataset.k = k;
    var s = el('svg', { viewBox: '0 0 150 150' }, null); defs(s); var g = el('g', {}, s); drawTile(g, Object.assign({}, t, { user: false, rot: false }));
    p.appendChild(s); var sm = document.createElement('small'); sm.textContent = L.single ? 'القطعة ' + '١٢٣'[k] : NAMES[t.type]; p.appendChild(sm);
    trayEl.appendChild(p); t._el = p;
    p.addEventListener('pointerdown', function (e) { if (phase !== 'build') return; K.audio(); startDrag(e, t, p); });
  }
  var drag = null;
  function startDrag(e, t, p) {
    e.preventDefault(); drag = { t: t, p: p, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
    p.setPointerCapture && p.setPointerCapture(e.pointerId);
    var mv = function (ev) {
      if (!drag) return; var dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
      if (!drag.moved && Math.hypot(dx, dy) > 10) { drag.moved = true; drag.ghost = p.querySelector('svg').cloneNode(true); drag.ghost.classList.add('ghost'); document.body.appendChild(drag.ghost); }
      if (drag.ghost) { drag.ghost.style.left = ev.clientX + 'px'; drag.ghost.style.top = ev.clientY + 'px'; }
    };
    var up = function (ev) {
      p.removeEventListener('pointermove', mv); p.removeEventListener('pointerup', up); p.removeEventListener('pointercancel', up);
      var d = drag; drag = null; if (!d) return;
      if (d.ghost) { d.ghost.remove(); var c = board.cellFromEvent(ev); if (c) place(t, c.x, c.y); else K.sfx.click(); }
      else { selectPiece(t); }
    };
    p.addEventListener('pointermove', mv); p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  }
  function selectPiece(t) { sel = sel === t ? null : t; trayEl.querySelectorAll('.piece').forEach(function (q) { q.classList.toggle('sel', sel && q === t._el); }); K.sfx.click(); if (sel) K.toast('الآن المس الفراغ الأصفر 👆', 1300); }
  function place(t, x, y) {
    if (!board.slots[x + ',' + y] || board.grid[y][x]) { K.toast('ضع القطعة في الفراغ الأصفر', 1300); K.sfx.buzz(); return false; }
    var nt = Object.assign({}, t, { user: true, src: t }); delete nt._el; nt.r = board.bestRot(x, y, nt);
    board.grid[y][x] = nt; t._el.classList.add('used'); t._el.classList.remove('sel'); sel = null;
    board.clearFx(); board.redraw(); K.sfx.pop(); K.vibrate(15);
    if (L.single) setTimeout(function () { if (phase === 'build') K.say('قطعة في مكانها! اضغط <b>⚡ اختبر</b> لتعرف هل اكتمل المسار.'); }, 200);
    return true;
  }
  function onBoardDown(e) {
    K.audio(); var c = board.cellFromEvent(e); if (!c) return; var t = board.grid[c.y][c.x];
    if (!t) { if (sel) place(sel, c.x, c.y); return; }
    if (t.user && c.lx < 48 && c.ly < 48 && phase === 'build') { // إزالة
      board.grid[c.y][c.x] = null; t.src._el.classList.remove('used'); board.clearFx(); board.redraw(); K.sfx.click(); return;
    }
    if (t.type === 'SW' && t.user) { if (phase !== 'switch' && phase !== 'live') { K.toast('اضغط ⚡ اختبر أولًا', 1300); return; } t.open = !t.open; K.sfx.clunk(); board.clearFx(); board.redraw(); if (phase === 'live' || phase === 'switch') liveTest(); return; }
    if ((t.rot || t.user) && phase === 'build') { t.r = (t.r + 1) % 4; K.sfx.click(); board.clearFx(); board.redraw(); return; }
  }
  function liveTest() {
    var res = board.trace(); board.showResult(res, true);
    if (res.closed) { K.sfx.power(); if (phase === 'switch') { phase = 'live'; K.say('⚡ أغلقتَ المفتاح فاكتمل المسار وأضاء المصباح! جرّب أن <b>تفتحه وتغلقه</b>…'); setTimeout(function () { askQ(); }, TEST ? 0 : 2600); } }
    else K.sfx.buzz();
  }
  testBtn.onclick = function () {
    K.audio(); if (phase === 'testing' || phase === 'done' || phase === 'q') return;
    if (L.mini) return testMinis();
    if (L.predict && !L._predicted) {
      var hasSw = board.grid.some(function (r) { return r.some(function (t) { return t && t.type === 'SW'; }); });
      if (!hasSw) { K.toast('ضع المفتاح في الفراغ أولًا', 1400); return; }
      L._predicted = true;
      return K.ask({ title: 'توقَّع أولًا 🔮', q: L.predict.q, options: L.predict.options, answer: L.predict.answer, shuffle: false, why: L.predict.why, next: 'اختبر الآن ⚡', done: function (first) { if (!first) score.wrong++; runTest(); } });
    }
    runTest();
  };
  function runTest() {
    phase = 'testing'; K.sfx.whoosh(0.6); var res = board.trace();
    board.showResult(res, false, function () {
      if (res.closed) {
        phase = 'done'; K.sfx.power(); K.flash('#fff3a0', 0.3); K.confetti(40);
        K.say('⚡ اكتمل المسار من <b>+</b> إلى <b>−</b> فأضاء المصباح!');
        setTimeout(askQ, TEST ? 0 : 1800);
      } else {
        K.sfx.buzz(); K.vibrate([30, 40, 30]);
        if (res.reason === 'switch') { phase = 'switch'; K.say(REASON.switch); return; }
        K.say(REASON[res.reason] || REASON.gap); phase = 'build';
        if (L.single && res.cell) { var t = board.grid[res.cell.y][res.cell.x]; if (t && t.user) setTimeout(function () { board.grid[res.cell.y][res.cell.x] = null; t.src._el.classList.remove('used'); t.src._el.classList.add('used'); t.src._el.style.opacity = .25; board.clearFx(); board.redraw(); K.toast('✕ ليست هذه — جرّب قطعة أخرى', 1600); }, TEST ? 0 : 1600); }
      }
    });
  }
  function askQ() {
    if (phase === 'q') return; phase = 'q';
    K.ask({ title: 'فكّر وفسّر 🤔', q: L.q.q, options: L.q.options, answer: 0, why: L.q.why, next: LI < LEVELS.length - 1 ? 'التحدّي التالي ⬅' : 'متابعة ⬅',
      done: function (first) { if (!first) score.wrong++; next(); } });
  }
  function next() { if (LI < LEVELS.length - 1) start(LI + 1); else finish(); }
  function testMinis() {
    if (preds.some(function (p) { return p === null; })) { K.toast('توقّع لكل الدوائر الثلاث أولًا 🔮', 1500); K.sfx.buzz(); return; }
    phase = 'testing'; var left = minis.length, right = 0;
    minis.forEach(function (b, k) {
      var res = b.trace();
      b.showResult(res, false, function () {
        var ok = (res.closed ? 1 : 0) === preds[k]; if (ok) right++; else score.wrong++;
        var m = document.createElement('div'); m.className = 'res'; m.textContent = ok ? '✅' : '❌'; b.wrap.appendChild(m);
        if (--left === 0) {
          phase = 'done'; K.sfx[right === 3 ? 'fanfare' : 'chime']();
          K.say(right === 3 ? 'توقّعاتك كلها صحيحة! أنت مهندس دوائر بارع 🏆' : 'أصبتَ <b>' + '٠١٢٣'[right] + '</b> من ٣. ' + L.boards.map(function (x) { return x.why; }).join(' — '));
          setTimeout(finish, TEST ? 0 : 3600);
        }
      });
    });
  }
  function finish() {
    var stars = score.wrong <= 1 ? 3 : score.wrong <= 3 ? 2 : 1;
    K.finish({ stars: stars, key: 'workshop', title: 'مهندس ورشة نُحاس! 🛠️⚡', html:
      '<p><b>ماذا تعلّمنا في الورشة؟</b></p><p>🔗 كل قطعة يجب أن <b>تتصل</b> بالقطعة التي بجانبها حتى يكتمل المسار.</p>' +
      '<p>🔁 يضيء المصباح عندما يكون المسار <b>مغلقًا</b> من القطب الموجب + إلى القطب السالب −.</p>' +
      '<p>🔓 <b>المفتاح المفتوح</b>، و<b>السلك المقطوع</b> أو <b>القصير</b>، كلها تقطع المسار فينطفئ المصباح.</p>' });
  }

  K.bar('ورشة نُحاس', LEVELS.length);
  if (TEST) window.__WS = { LEVELS: LEVELS, start: start, get board() { return board; }, get minis() { return minis; }, place: place, get phase() { return phase; }, score: score, preds: function () { return preds; }, runTest: runTest };
  K.intro({ title: 'ورشة نُحاس 🛠️', text: 'ادخل ورشة التنين <b>نُحاس</b> وابنِ دوائرك بيديك!<br>🧩 <b>ركّب</b> القطع لتُكمل المسار.<br>🔮 <b>توقّع</b> قبل التجربة.<br>⚡ <b>اختبر</b> وشاهد التيار يسري.<br>🤔 ثم <b>فسّر</b>: لماذا أضاء المصباح أو انطفأ؟', button: 'افتح الورشة 🛠️', start: function () { start(0); } });
})();
