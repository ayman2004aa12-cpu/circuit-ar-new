/* Munsit narration player, shared by every lesson technology.
   Each sentence that a technology speaks has a recorded clip (made with Munsit, voice/clips/<hash>.mp3).
   speak(text) plays the clip of the whole text, or clips of its sentences one after another, and returns true.
   If any sentence has no clip, it returns false and the technology falls back to the browser's own Arabic voice, as before. */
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

  var CLIPS = '00fa2076 011198ca 021d8842 05cf35a5 0952a033 0968b681 0b40646a 0c4fdb31 0ccae94d 0dd13a03 0e7866b2 0ff1071d 128fd179 132239ea 13870422 154405a0 157dc814 15ce036d 1670a79d 18676623 190a3380 1922db15 193fa7ec 1c4929d0 1ca85b49 1d67de37 1db95ba6 1e7fda9a 1ea299b1 22521f4f 232fda6d 2452533f 26632bf1 280f5676 2a514927 2aa1374c 2b08c39f 2ece47aa 2ef1ab13 2f7c3bdb 2fa56071 3060ba8a 3085a59c 30b01b13 31e4970b 3281dab6 330cd6bf 33f7c24c 3417c891 34ac6d76 3576bed5 3592db93 37183fd8 38017bdd 38f86bd6 39b4a112 39f91494 3ab1ba60 3ca197de 3e48d31a 3f27a4f0 3f603ae4 401a8421 4097ee1d 4124a18b 41f03520 443e74fb 44d160b5 44d37913 47495ce9 481ece70 49130370 4a3e84f1 4be42725 4c8f5a38 4ccca249 4e16b887 4e2a6e91 4ec3b2f0 4f5f50a7 504f5e62 516cc69c 519300d5 51f61f97 521ac8a2 5236dd48 53aeaca9 5a02070a 5b331ca8 5ee31791 61190b81 61a9a900 62794736 6354e814 644b3242 66969de7 671bfea4 6757d978 67d5d2ed 68b841b3 69f9e51b 6a09d71e 6a26296c 6a2b1242 6b58586d 6be86d7e 6c981c22 6ce06e2c 6e13353c 6e15e4c9 6e769b02 6fe3e340 70969f42 70ac0675 731a33b8 741a354b 74500f1f 7460130e 751a36de 7598e31e 76e02635 77e741af 790a8188 79bad012 7a1a3ebd 7a743c51 7c2a4b17 7c698d9c 7c7ee19d 7cef90d4 7da2406d 7ef5a1a7 7f547ddb 7f72ec31 81c585e7 83786803 883b4322 889e1422 89afd025 8a2e50f3 8acf8c85 8c3294f3 8ce0df65 8f4f521f 90a42b62 90fbb642 9166ee8e 9383205a 93861737 9551f92d 95a14a5e 980cbd0d 98fe9896 99e63e65 9a5b5925 9b55c845 9c4778b4 9ce32c8c 9d738a14 9db00009 9ea023b2 a388ab6f a3c93c6e a53d9a7f a5687467 a641ecdb a88b1a60 a941f194 a9731598 a9c1313b a9c897f9 ab41f4ba ab4f6482 ac41f64d acb93d7a b05e7de1 b353d1a8 b3589853 b35ab24a b35e0419 b38274f5 b3e77cc9 b4312aeb b5d995ff b6663982 b7381e8e b7bb95c6 b91b5c3d bb93b0a5 bbab3c06 bdba6ace bdd8808c be998cef bffb65d6 c10574d4 c148b66a c253e2c5 c26d7d53 c566e8a4 c5b53fd5 c5faf3a7 c76136be ca34df11 ca7a06f6 cb34a307 cb4e4738 cb64bfd4 cb69f204 cd4acfb0 cd4e9997 cd5ba7a7 ceef87c8 d0032bbc d2d2e230 d457ee53 d4e5d116 d5c5a77e d7059b13 d7d2a9f2 d96877a6 d99cad14 da45f8a0 dbd0cc50 dcb03bbf de02d130 dee906db dfdba9b7 dff2df0b e1abdc95 e2b6d3d9 e4d3bb78 e64e9e7b e651d0d1 e6799370 e7827ef8 e871499e e88fd29a e8f6d8a0 e98b9c42 e9ccad3f eec93529 ef4b0fb3 f2494f74 f2c40c49 f40f9254 f40f9697 f493d109 f4ba4080 f5c1b8ec f67b4f26 f6e6cf3a f932ddd4 fafd529f fb9dbd70 fd424e02 fdb7482f';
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
    // Otherwise cover the text with the longest runs of whole sentences that have a clip.
    var p = norm(text).match(/[^.!?\u061F]+[.!?\u061F]+|[^.!?\u061F]+$/g) || [], hs = [], i = 0;
    while (i < p.length) {
      var j = p.length - 1, h = null;
      for (; j >= i; j--) {
        var s = p.slice(i, j + 1).join('').trim().replace(/\.+$/, '');
        if (j === i && !/[\u0600-\u06FF0-9A-Za-z]/.test(s)) { h = ''; break; }
        h = find(s); if (h) break;
      }
      if (h === null) return null;
      if (h) hs.push(h);
      i = j + 1;
    }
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
