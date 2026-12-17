/* Munsit narration player, shared by every lesson technology.
   Each sentence that a technology speaks has a recorded clip (made with Munsit, voice/clips/<hash>.mp3).
   speak(text) plays the clips one after another and returns true. If any sentence has no clip,
   it returns false and the technology falls back to the browser's own Arabic voice, as before. */
(function (root) {
  'use strict';
  var KEEP = /[^\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF0-9A-Za-z\s.,!?\u061F\u060C:;()+\-\u2212=%\/]/g;
  function norm(t) {
    return String(t == null ? '' : t)
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(KEEP, '')
      .replace(/\s+/g, ' ')
      .replace(/\s+([.,!?\u061F\u060C:;])/g, '$1')
      .replace(/([!?\u061F])\.+/g, '$1')
      .replace(/\.{2,}/g, '.')
      .trim();
  }
  function split(t) {
    var n = norm(t); if (!n) return [];
    var m = n.match(/[^.!?\u061F]+[.!?\u061F]+|[^.!?\u061F]+$/g) || [];
    var out = [];
    for (var i = 0; i < m.length; i++) { var s = m[i].trim().replace(/\.+$/, ''); if (/[\u0600-\u06FF0-9A-Za-z]/.test(s)) out.push(s); }
    return out;
  }
  function hash(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  var api = { norm: norm, split: split, hash: hash };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (root.MunsitVoice) return;

  var CLIPS = '0c4fdb31 0e7866b2 132239ea 18676623 1ca85b49 2f7c3bdb 31e4970b 330cd6bf 33f7c24c 3576bed5 38017bdd 44d160b5 4a3e84f1 5b331ca8 5d8844c6 67d5d2ed 6e769b02 790a8188 7a743c51 7cef90d4 89afd025 9551f92d a9731598 ab4f6482 acb93d7a b353d1a8 b91b5c3d c10574d4 c566e8a4 cd4e9997 d457ee53 d77a415a d99cad14 dfdba9b7 e8f6d8a0';
  var have = {}; CLIPS.split(' ').forEach(function (h) { if (h) have[h] = 1; });
  var base = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^\/]*$/, '') : '/circuit-ar-new/voice/';
  })();
  var ctx = null, out = null, src = null, token = 0, vol = 1, cache = {};
  var AC = root.AudioContext || root.webkitAudioContext;

  function unlock() {
    if (!AC) return;
    try {
      if (!ctx) { ctx = new AC(); out = ctx.createGain(); out.gain.value = vol; out.connect(ctx.destination); }
      if (ctx.state === 'suspended') ctx.resume();
      var b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(out); s.start(0);
    } catch (e) {}
  }
  ['pointerdown', 'touchend', 'mousedown', 'keydown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, unlock, { capture: true, passive: true });
  });

  function load(h) {
    if (!cache[h]) {
      cache[h] = fetch(base + 'clips/' + h + '.mp3').then(function (r) {
        if (!r.ok) throw new Error('clip ' + h);
        return r.arrayBuffer();
      }).then(function (ab) {
        return new Promise(function (res, rej) { ctx.decodeAudioData(ab, res, rej); });
      });
      cache[h].catch(function () { delete cache[h]; });
    }
    return cache[h];
  }
  function stop() {
    token++;
    if (src) { try { src.onended = null; src.stop(0); } catch (e) {} src = null; }
  }
  // A sentence that only differs by the child's name ("أحسنت يا سارة!") uses the clip recorded without it.
  function find(s) {
    if (have[hash(s)]) return hash(s);
    var a = s.replace(/^\u064A\u0627\s+[^\u060C!.?\u061F]+\u060C\s*/, '');
    if (a !== s && a && have[hash(a)]) return hash(a);
    var b = s.replace(/\s+\u064A\u0627\s+[^\u060C!.?\u061F]+(?=[!.?\u061F\u060C]|$)/, '');
    if (b !== s && b && have[hash(b)]) return hash(b);
    return null;
  }
  function canPlay(t) { return !!plan(t); }
  function plan(text) {
    var whole = norm(text).replace(/\.+$/, '');
    if (!whole || !/[\u0600-\u06FF0-9A-Za-z]/.test(whole)) return [];
    var w = find(whole); if (w) return [w];
    var segs = split(text), hs = [];
    for (var i = 0; i < segs.length; i++) { var h = find(segs[i]); if (!h) return null; hs.push(h); }
    return hs;
  }
  // If a clip cannot be loaded (offline), read the text with the browser's Arabic voice instead.
  function tts(text) {
    try {
      var S = root.speechSynthesis; if (!S) return;
      var vs = (S.getVoices && S.getVoices()) || [], ar = null;
      for (var i = 0; i < vs.length; i++) if (/^ar/i.test(vs[i].lang)) { ar = vs[i]; break; }
      var u = new root.SpeechSynthesisUtterance(norm(text)); u.lang = ar ? ar.lang : 'ar-SA'; if (ar) u.voice = ar; u.rate = 0.9;
      S.cancel(); S.speak(u);
    } catch (e) {}
  }
  function speak(text, opt) {
    opt = opt || {};
    if (!AC) return false;
    var hs = plan(text);
    if (!hs) return false;
    if (!hs.length) return true;
    if (!ctx) unlock();
    if (!ctx) return false;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    stop();
    var my = token, k = 0;
    var bufs = hs.map(function (h) { return load(h); });
    try { if (root.speechSynthesis) root.speechSynthesis.cancel(); } catch (e) {}
    (function next() {
      if (my !== token || k >= bufs.length) { if (my === token && opt.onend) opt.onend(); return; }
      bufs[k++].then(function (buf) {
        if (my !== token) return;
        var s = ctx.createBufferSource(); s.buffer = buf; s.connect(out);
        s.onended = function () { if (src === s) src = null; if (my === token) setTimeout(next, 110); };
        src = s; s.start(0);
      }).catch(function () { if (my === token) { token++; tts(text); } });
    })();
    return true;
  }
  root.MunsitVoice = {
    speak: speak, stop: stop, unlock: unlock, canPlay: canPlay, norm: norm, split: split, hash: hash,
    setVolume: function (v) { vol = v; if (out) out.gain.value = v; },
    count: function () { return Object.keys(have).length; }
  };
})(typeof window !== 'undefined' ? window : this);
