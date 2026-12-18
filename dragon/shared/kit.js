/* عُدّة مدينة نُحاس — أدوات مشتركة: المرشد، الأصوات، البطاقات، المؤثرات، شاشتا البداية والنهاية */
(function () {
  'use strict';
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/kit\.js.*$/, '') : '../shared/'; })();
  var K = { base: BASE, muted: false, voice: true };
  try { K.muted = localStorage.getItem('nuhas_muted') === '1'; } catch (e) {}
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  K.el = el;

  /* ---------- الصوت المُركّب ---------- */
  var AC = null, OUT = null, NB = null;
  K.audio = function () {
    try {
      if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      AC = new C(); OUT = AC.createGain(); OUT.gain.value = K.muted ? 0 : 0.9;
      var cp = AC.createDynamicsCompressor(); OUT.connect(cp); cp.connect(AC.destination);
      var len = AC.sampleRate * 1.5; NB = AC.createBuffer(1, len, AC.sampleRate); var d = NB.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return AC;
    } catch (e) { return null; }
  };
  function osc(type, f0, f1, dur, vol, delay) {
    if (!AC) return; try {
      var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + (delay || 0); o.type = type;
      o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(OUT); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) {}
  }
  function noise(dur, f0, vol, type, delay, f1) {
    if (!AC) return; try {
      var s = AC.createBufferSource(); s.buffer = NB; s.loop = true; var f = AC.createBiquadFilter(); f.type = type || 'lowpass';
      var g = AC.createGain(), t = AC.currentTime + (delay || 0); f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(OUT); s.start(t); s.stop(t + dur + 0.05);
    } catch (e) {}
  }
  function tones(fr, dur, vol, type, gap) { for (var i = 0; i < fr.length; i++) osc(type || 'triangle', fr[i], fr[i], dur, vol, i * (gap || dur)); }
  K.sfx = {
    click: function () { osc('sine', 700, 1100, 0.07, 0.12); },
    pop: function () { osc('sine', 420, 1300, 0.09, 0.16); noise(0.06, 2000, 0.12, 'bandpass'); },
    spark: function () { noise(0.16, 3500, 0.3, 'highpass'); osc('square', 1900, 700, 0.08, 0.05); },
    zap: function () { osc('sawtooth', 1500, 160, 0.28, 0.12); noise(0.25, 2600, 0.28, 'bandpass'); },
    chime: function () { tones([784, 988, 1175, 1568], 0.22, 0.16, 'triangle', 0.08); },
    buzz: function () { tones([170, 120], 0.22, 0.15, 'square', 0.16); },
    whoosh: function (d) { noise(d || 1, 300, 0.4, 'bandpass', 0, 2600); },
    boom: function () { osc('sine', 130, 30, 1.2, 0.8); noise(1.4, 900, 0.6, 'lowpass', 0, 90); },
    power: function () { osc('square', 220, 880, 0.55, 0.07); tones([523, 659, 784, 1047, 1319], 0.17, 0.12, 'triangle', 0.07); },
    fanfare: function () { tones([523, 659, 784], 0.15, 0.15, 'square', 0.12); setTimeout(function () { tones([1047], 0.7, 0.17, 'triangle'); tones([784, 1319], 0.7, 0.07, 'sine', 0); }, 380); },
    tick: function () { osc('square', 1200, 1200, 0.03, 0.05); },
    beep: function (ok) { osc('sine', ok ? 880 : 300, ok ? 880 : 300, 0.09, 0.1); },
    hum: function (d) { osc('sawtooth', 110, 112, d || 0.6, 0.04); osc('sine', 220, 220, d || 0.6, 0.05); }
  };
  /* صوت محرّك مستمر يتبع السرعة */
  K.engine = function () {
    if (!K.audio() || !AC) return { set: function () {}, stop: function () {} };
    try {
      var o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
      o1.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
      lfo.frequency.value = 7; lg.gain.value = 6; lfo.connect(lg); lg.connect(o1.frequency);
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(OUT); o1.start(); o2.start(); lfo.start();
      return {
        set: function (v) { var t = AC.currentTime; o1.frequency.setTargetAtTime(55 + v * 9, t, 0.1); o2.frequency.setTargetAtTime(110 + v * 18, t, 0.1); f.frequency.setTargetAtTime(300 + v * 120, t, 0.1); g.gain.setTargetAtTime(v > 0.05 ? 0.05 + Math.min(0.06, v * 0.006) : 0, t, 0.15); },
        stop: function () { try { g.gain.setTargetAtTime(0, AC.currentTime, 0.1); setTimeout(function () { o1.stop(); o2.stop(); lfo.stop(); }, 600); } catch (e) {} }
      };
    } catch (e) { return { set: function () {}, stop: function () {} }; }
  };
  K.sfx.brake = function () { noise(0.9, 3200, 0.25, 'bandpass', 0, 900); osc('sawtooth', 900, 300, 0.7, 0.05); };
  K.sfx.alarm = function () { for (var i = 0; i < 3; i++) { osc('square', 880, 880, 0.14, 0.07, i * 0.32); osc('square', 660, 660, 0.14, 0.07, i * 0.32 + 0.16); } };
  K.sfx.surge = function () { osc('sawtooth', 80, 900, 1.2, 0.08); noise(1.3, 400, 0.3, 'bandpass', 0, 5000); tones([523, 659, 784, 1047, 1319, 1568], 0.12, 0.1, 'triangle', 0.15); };
  K.sfx.clunk = function () { osc('sine', 160, 60, 0.25, 0.4); noise(0.12, 1400, 0.3, 'lowpass'); };
  K.setMute = function (m) { K.muted = m; try { localStorage.setItem('nuhas_muted', m ? '1' : '0'); } catch (e) {} if (OUT) OUT.gain.value = m ? 0 : 0.9; if (m && K.stopVoice) K.stopVoice(); if (K._mb) K._mb.textContent = m ? '🔇' : '🔊'; };

  /* ---------- الشريط العلوي ---------- */
  K.bar = function (title, steps) {
    var b = el('div', 'k-bar');
    var t = el('div', 'k-title', '<img alt="" src="' + BASE + 'dragon-head.webp"><span>' + title + '</span>');
    b.appendChild(t); b.appendChild(el('div', 'k-sp'));
    if (steps) { K._prog = el('div', 'k-prog'); for (var i = 0; i < steps; i++) K._prog.appendChild(el('i')); b.appendChild(K._prog); }
    K._mb = el('button', 'k-ib', K.muted ? '🔇' : '🔊'); K._mb.setAttribute('aria-label', 'الصوت'); K._mb.onclick = function () { K.audio(); K.setMute(!K.muted); };
    var home = el('button', 'k-ib', '🏙️'); home.setAttribute('aria-label', 'العودة إلى المدينة'); home.onclick = K.goHome;
    b.appendChild(K._mb); b.appendChild(home); document.body.appendChild(b); return b;
  };
  K.progress = function (n) { if (!K._prog) return; var d = K._prog.children; for (var i = 0; i < d.length; i++) d[i].className = i < n ? 'on' : ''; };
  K.goHome = function () {
    K.sfx.click();
    try { window.close(); } catch (e) {}
    setTimeout(function () { K.card({ title: 'العودة إلى مدينة نُحاس', html: '<p>أغلق هذه الصفحة للعودة إلى المدينة، ثم المس قلب البطارية أو برجًا آخر.</p>', buttons: [{ t: 'حسنًا', cls: 'pr' }] }); }, 250);
  };

  /* ---------- المرشد نُحاس ---------- */
  var G = null, TY = null;
  K.say = function (txt, opt) {
    opt = opt || {};
    if (!G) { G = el('div', 'k-guide'); G.innerHTML = '<img class="k-dr" alt="نُحاس" src="' + BASE + 'dragon-full.webp"><div class="k-bub"><button class="k-x" aria-label="إغلاق">✕</button><div class="k-tx"></div></div>'; document.body.appendChild(G); G.querySelector('.k-x').onclick = function () { G.classList.add('k-hidden'); }; }
    G.classList.remove('k-hidden'); var bub = G.querySelector('.k-bub'), tx = G.querySelector('.k-tx');
    bub.style.animation = 'none'; void bub.offsetWidth; bub.style.animation = '';
    if (TY) clearInterval(TY); var plain = txt.replace(/<[^>]+>/g, ''), n = 0; G.classList.add('talk');
    if (opt.instant) { tx.innerHTML = txt; G.classList.remove('talk'); }
    else { TY = setInterval(function () { n += 2; tx.textContent = plain.slice(0, n); if (n >= plain.length) { clearInterval(TY); TY = null; tx.innerHTML = txt; G.classList.remove('talk'); } }, 26); }
    K.speak(plain);
  };
  K.hideGuide = function () { if (G) G.classList.add('k-hidden'); };
  /* صوت نُحاس المسجَّل: كل جملة مقطع صوتي في shared/voice/<المفتاح>.mp3، وإن نقص مقطع نعود إلى صوت المتصفح */
  // تطبيع النص وتقسيمه إلى جمل ومفتاح كل جملة — الدالة نفسها في الموقع وفي مولّد الأصوات
  function vNorm(t) {
    return String(t).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
      .replace(/[\u2600-\u27FF\u2900-\u297F\u2B00-\u2BFF\u2190-\u21FF\u2300-\u23FF\uFE0F\u200D]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, '')
      .replace(/الموجب\s*\+/g, 'الموجب').replace(/السالب\s*\u2212/g, 'السالب')
      .replace(/(^|\s)\+(?=\s|$|[.!؟?،,:؛…])/g, '$1الموجب').replace(/(^|\s)\u2212(?=\s|$|[.!؟?،,:؛…])/g, '$1السالب')
      .replace(/[«»"]/g, '').replace(/\s+/g, ' ').replace(/\s+([.!؟?،,:؛…])/g, '$1').trim();
  }
  function vSplit(t) {
    var n = vNorm(t), out = [], re = /[^.!؟?…]+(?:[.!؟?…]+|$)/g, m;
    while ((m = re.exec(n))) { var s = m[0].trim(); if (s && /[\u0600-\u06FF]/.test(s)) out.push(s); else if (s && out.length) out[out.length - 1] += ' ' + s; }
    return out;
  }
  function vKey(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  function vShort(s) { return s.length < 12 || s.split(/\s+/).filter(function (w) { return /[\u0600-\u06FF]/.test(w); }).length < 3; }
  function vUnits(t) { var ss = vSplit(t), u = [], b = '';
    for (var i = 0; i < ss.length; i++) { b = b ? b + ' ' + ss[i] : ss[i]; if (!vShort(b)) { u.push(b); b = ''; } }
    if (b) { if (u.length) u[u.length - 1] += ' ' + b; else u.push(b); } return u; }
  var VK = null, VBUF = {}, VSRC = [], VTOK = 0, VOUT = null;
  try { fetch(BASE + 'voice/manifest.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (m) { if (m && m.keys) { VK = {}; m.keys.forEach(function (k) { VK[k] = 1; }); } }).catch(function () {}); } catch (e) {}
  function vLoad(k) {
    if (!VBUF[k]) {
      VBUF[k] = fetch(BASE + 'voice/' + k + '.mp3').then(function (r) { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer(); })
        .then(function (ab) { return new Promise(function (res, rej) { AC.decodeAudioData(ab, res, rej); }); });
      VBUF[k].catch(function () { delete VBUF[k]; });
    }
    return VBUF[k];
  }
  K.stopVoice = function () { VTOK++; VSRC.forEach(function (x) { try { x.stop(); } catch (e) {} }); VSRC = []; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} };
  function tts(t) {
    try {
      if (!window.speechSynthesis) return;
      var vs = speechSynthesis.getVoices().filter(function (v) { return /^ar/i.test(v.lang); }); if (!vs.length) return;
      var u = new SpeechSynthesisUtterance(vNorm(t)); u.lang = vs[0].lang; u.voice = vs[0]; u.rate = 0.95; u.pitch = 0.9; speechSynthesis.speak(u);
    } catch (e) {}
  }
  K.speak = function (t) {
    K.stopVoice(); if (K.muted || !K.voice) return;
    var us = vUnits(t), ks = us.map(vKey), tok = VTOK;
    if (!us.length || !VK || !K.audio() || !ks.every(function (k) { return VK[k]; })) { tts(t); return; }
    if (!VOUT) { VOUT = AC.createGain(); VOUT.gain.value = 1; VOUT.connect(OUT); }
    Promise.all(ks.map(vLoad)).then(function (bs) {
      if (tok !== VTOK || K.muted) return;
      var at = AC.currentTime + 0.04;
      bs.forEach(function (b) { var x = AC.createBufferSource(); x.buffer = b; x.connect(VOUT); x.start(at); at += b.duration + 0.16; VSRC.push(x); });
    }).catch(function () { if (tok === VTOK) tts(t); });
  };
  try { if (window.speechSynthesis) speechSynthesis.getVoices(); } catch (e) {}

  /* ---------- البطاقات والأسئلة ---------- */
  var OV = null;
  K.close = function () { if (OV) { OV.remove(); OV = null; } };
  K.isOpen = function () { return !!OV; };
  K.card = function (o) {
    K.close(); OV = el('div', 'k-ov'); var c = el('div', 'k-card', (o.title ? '<h2>' + o.title + '</h2>' : '') + (o.html || '')); OV.appendChild(c);
    if (o.buttons) { var r = el('div', o.buttons.length > 1 && !o.stack ? 'k-row' : 'k-opts'); o.buttons.forEach(function (b) { var x = el('button', 'k-btn ' + (b.cls || ''), b.t); x.onclick = function () { K.sfx.click(); if (b.keep !== true) K.close(); if (b.fn) b.fn(); }; r.appendChild(x); }); c.appendChild(r); }
    document.body.appendChild(OV); return c;
  };
  /* سؤال اختيار من متعدد مع تغذية راجعة فورية */
  K.ask = function (o) {
    var ord = o.options.map(function (_, i) { return i; }); if (o.shuffle !== false) ord.sort(function () { return Math.random() - 0.5; });
    var c = K.card({ title: o.title || 'فكّر جيدًا', html: (o.html || '') + '<p>' + o.q + '</p><div class="k-opts"></div><div class="k-fb"></div>' });
    var box = c.querySelector('.k-opts'), fb = c.querySelector('.k-fb'), done = false, tries = 0;
    ord.forEach(function (k) {
      var b = el('button', 'k-btn', o.options[k]); box.appendChild(b);
      b.onclick = function () {
        if (done) return; tries++;
        if (k === o.answer) {
          done = true; b.className = 'k-btn ok'; K.sfx.chime(); fb.innerHTML = '✅ ' + (o.why || 'إجابة صحيحة!');
          var nx = el('button', 'k-btn pr', o.next || 'متابعة ⬅'); nx.style.marginTop = '10px'; c.appendChild(nx);
          nx.onclick = function () { K.sfx.click(); K.close(); if (o.done) o.done(tries === 1); };
        } else { b.className = 'k-btn no'; K.sfx.buzz(); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); fb.innerHTML = '❌ ' + (o.hint || 'ليست هذه. حاول مرة أخرى.'); }
      };
    });
    return c;
  };

  /* ---------- المؤثرات ---------- */
  K.flash = function (col, a) { var f = el('div', 'k-flash'); f.style.background = col || '#fff'; f.style.opacity = a == null ? 0.8 : a; document.body.appendChild(f); requestAnimationFrame(function () { f.style.transition = 'opacity .7s ease-out'; f.style.opacity = 0; }); setTimeout(function () { f.remove(); }, 900); };
  K.confetti = function (n) {
    var cols = ['#FFE14D', '#5CE1FF', '#FF5FA2', '#7CFF6B', '#FFA43A', '#B28CFF'];
    for (var i = 0; i < (n || 70); i++) { var c = el('i', 'k-cf'); c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length]; c.style.animationDuration = (1.8 + Math.random() * 1.6) + 's'; c.style.animationDelay = Math.random() * 0.5 + 's'; document.body.appendChild(c); (function (c) { setTimeout(function () { c.remove(); }, 4300); })(c); }
  };
  K.toast = function (t, ms) { var x = el('div', 'k-toast', t); document.body.appendChild(x); setTimeout(function () { x.style.transition = 'opacity .4s'; x.style.opacity = 0; setTimeout(function () { x.remove(); }, 450); }, ms || 1600); };
  K.vibrate = function (p) { try { if (navigator.vibrate) navigator.vibrate(p || 30); } catch (e) {} };

  /* ---------- شاشة البداية ---------- */
  K.intro = function (o) {
    var s = el('div', 'k-intro');
    s.innerHTML = '<img class="k-big" alt="التنين نُحاس" src="' + BASE + 'dragon-full.webp"><h1>' + o.title + '</h1>' +
      '<div class="k-goal">' + o.text + '</div>' + (o.extra || '') +
      '<button class="k-btn pr" id="k-go">' + (o.button || 'ابدأ المغامرة ⚡') + '</button>' +
      '<div class="k-cred">من مشروع «التنين النحاسي» — العلوم للصف الثالث، درس الدائرة الكهربائية. شكر وتقدير: مجسّم التنين «Dragon» من KaitlynAndrus (CC BY 4.0).</div>';
    document.body.appendChild(s);
    s.querySelector('#k-go').onclick = function () { K.audio(); K.sfx.power(); s.style.transition = 'opacity .5s, transform .5s'; s.style.opacity = 0; s.style.transform = 'scale(1.08)'; setTimeout(function () { s.remove(); }, 520); if (o.start) o.start(); };
    return s;
  };
  /* ---------- شاشة النهاية ---------- */
  K.finish = function (o) {
    var st = ''; for (var i = 0; i < 3; i++) st += '<span style="animation-delay:' + (0.25 + i * 0.25) + 's">' + (i < o.stars ? '⭐' : '☆') + '</span>';
    K.sfx.fanfare(); K.confetti(110); K.flash('#FFE14D', 0.35);
    var c = K.card({ title: o.title || 'أحسنت يا بطل! ⚡', html: '<div class="k-stars">' + st + '</div>' + (o.html || ''), stack: true,
      buttons: [{ t: '🏙️ عُد إلى مدينة نُحاس', cls: 'pr', fn: K.goHome, keep: true }, { t: '↺ العب مرة أخرى', fn: function () { location.reload(); } }] });
    try { localStorage.setItem('nuhas_done_' + (o.key || location.pathname), '1'); } catch (e) {}
    return c;
  };
  K.rnd = function (a, b) { return a + Math.random() * (b - a); };
  window.Kit = K;
})();
