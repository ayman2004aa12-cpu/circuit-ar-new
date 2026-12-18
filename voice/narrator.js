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

  var CLIPS = '0051102c 00fa2076 011198ca 0126ce24 0146b564 021d8842 03f15488 05cf35a5 063d709e 06cb286b 071f0bdb 07483d1f 0952a033 0968b681 09d5350f 0b40646a 0b8bf691 0c4fdb31 0c990085 0ccae94d 0d5ef233 0dd13a03 0e7866b2 0eeb47cc 0ff1071d 1002562e 102525d1 128fd179 12f1a6e4 132239ea 13870422 13af116f 153b6d9a 154405a0 157dc814 15ce036d 1649ba7c 1670a79d 169c18ba 1735091f 17cdbf99 1852f6bd 1853b0a8 18676623 18f1f0ee 190a3380 1922db15 193fa7ec 19514135 1a11f7de 1a7e614d 1accae7f 1b392773 1b7b2230 1c4929d0 1c4d5657 1ca85b49 1cc06fc2 1d67de37 1d9bf1ff 1db95ba6 1e7fda9a 1ea299b1 1f4f95de 1f8b2bd6 20a6c4ae 2166e127 21714b48 21cbe487 22521f4f 22917145 23146769 232fda6d 24253365 2452533f 26233967 265b42f2 26632bf1 27c6d58d 280f5676 2839aa78 2a024a1d 2a514927 2aa1374c 2ae09eff 2b08c39f 2bac95e1 2bd791a9 2ca2e069 2d01fa3a 2dc5c31a 2ece47aa 2ef1ab13 2f145bb0 2f7c3bdb 2fa56071 2fae9572 2fcdc1e3 30250f6d 3060ba8a 3085a59c 30952652 30a6419d 30b01b13 30d490bf 30fb0c7d 310cd35f 316cfe07 31ae67ea 31e4970b 326dc893 3281dab6 32a30ac3 32dadaf6 32fde85b 330cd6bf 33f7c24c 3417c891 342523b9 34ac6d76 34d165c6 3576bed5 358c586d 3592db93 36afce08 37183fd8 3745172c 37f5419b 38017bdd 38f86bd6 391e41ff 39428de6 39b4a112 39c0c0c1 39f91494 3a1aae18 3a2d0e0b 3ab1ba60 3ad25da4 3b4076b0 3b4f0d19 3b8a9ee0 3bc5a10e 3ca197de 3d281066 3e24414a 3e48d31a 3f27a4f0 3f603ae4 401a8421 4097ee1d 4124a18b 413a292e 4196ea1f 4199c328 41eaef47 41f03520 42157d3e 42bb4e1b 42ce4212 42d1d6d7 443e74fb 4492d025 44936378 44d160b5 44d37913 45eaf6e2 46b14201 47495ce9 481ece70 4826d9fe 48993bf7 49130370 4a3e84f1 4af83e67 4be42725 4c0235a4 4c450884 4c8f5a38 4ccca249 4dcf52d5 4e127cbc 4e16b887 4e2a6e91 4e8947c9 4eaac592 4ec3b2f0 4f5f50a7 504f5e62 50f7ef8f 516cc69c 516efdd9 519300d5 51f61f97 521ac8a2 5236dd48 53ab30b2 53aeaca9 558d3a88 57798d17 57cdecc3 58c1fb36 58d34900 590bd8b2 591fad1a 59b6d93b 5a02070a 5a4a507d 5afe93f0 5b1f43d8 5b331ca8 5b426c97 5df2a01d 5e0c8873 5e4e480e 5ee31791 5f622e93 5f682fb8 5f6edd1d 5f7f95f1 5f924139 5f99c968 600f544b 60bda62c 61190b81 619faccb 61a9a900 62250e69 62794736 6354e814 63e276ce 64396eeb 644b3242 64f9fb38 6616fc16 6651cf83 66969de7 671bfea4 6757d978 677220c1 679ed337 67a994aa 67d5d2ed 683b65ad 68b841b3 69280f8e 692abae6 69521f00 69f9e51b 6a09d71e 6a26296c 6a2b1242 6ae5a884 6b58586d 6be86d7e 6c001258 6c981c22 6cd620b1 6ce06e2c 6dccf6bf 6e13353c 6e15e4c9 6e6a4f22 6e769b02 6e77d0c4 6ed22999 6ed59e02 6ef0bdbd 6f6b234c 6f93e2f9 6fc9c3b0 6fdbb245 6fe3e340 70969f42 70ac0675 711085ca 71f7baa0 727fd2b0 731a33b8 741a354b 741aeaf5 74500f1f 7460130e 751a36de 7553e146 7598e31e 7638d3aa 76e02635 7735296a 77e741af 787ad272 78a67d72 78b60191 78f4d873 790a8188 79bad012 7a1a3ebd 7a270667 7a743c51 7aad890b 7b3f1dc6 7c2a4b17 7c2bb36d 7c632de2 7c698d9c 7c7ee19d 7cc4cc53 7cd483cb 7cef90d4 7da2406d 7de3d818 7e3d42a1 7eb566dd 7ed41576 7ed65a6c 7ed7b3d6 7ef5a1a7 7f51b4c2 7f547ddb 7f72ec31 80f4faa3 81c585e7 81d64ae9 81e1fddb 822797a3 82f0cd2e 83786803 84367081 84db5364 86138467 8647900b 865d9f61 8703f428 87460461 8805c8f5 883b4322 889e1422 896860bf 89afd025 89cc121a 8a0fefbb 8a2e50f3 8ac782b3 8acf8c85 8b823a1b 8bb482be 8be4931c 8c3294f3 8ce0df65 8d19f71a 8e13166f 8e22d6f0 8e34bbdf 8e5e4166 8ec6975e 8f4f521f 8f82a7fb 90066fc4 909627c2 90a42b62 90aa0516 90c41cf4 90fbb642 911bfcd4 913cc945 9166ee8e 91bd9935 92b94a78 9383205a 93861737 93dc52e4 942b8c3b 94321200 9495a3e8 9551f92d 957e9de6 95a14a5e 95c695c5 9645f2a8 977edab6 980cbd0d 98b78d96 98c684c2 98fe9896 996bd0fb 99b28fa8 99b33bab 99ca7d24 99e63e65 99f539d1 9a5b5925 9aa1c747 9aa93d9a 9b55c845 9b6c0364 9b932cd1 9c4778b4 9ce32c8c 9ce89a66 9cf745dc 9d738a14 9db00009 9ea023b2 9f8b05cd 9f9cd792 9fb636a6 a0238834 a03c3556 a0703851 a0b50895 a1833f66 a271625b a2719213 a35ade90 a388ab6f a3c93c6e a4142f54 a41ac584 a502c23a a53d9a7f a5687467 a5701c7e a59fde6d a5d7c98b a641ecdb a65439b5 a6e9aab6 a7164133 a8186ae0 a88b1a60 a941f194 a9731598 a9c1313b a9c897f9 a9cedf44 aa49423f aadbed2f ab0e719f ab41f4ba ab4f6482 ac072b11 ac41f64d ac6a9ed9 ac81d195 acb93d7a ad3fda3d ae86963d aed10ca4 b05e7de1 b1148d8f b1575f96 b17092a8 b1d7df22 b20280be b261339a b34235e4 b353d1a8 b3589853 b35ab24a b35e0419 b36595ab b38274f5 b3e77cc9 b4312aeb b4699384 b46fb4aa b4a80c0c b5d995ff b6663982 b7381e8e b778a11f b7bb95c6 b91b5c3d ba5c46c6 ba5ef7e6 ba66356a bb698da9 bb93b0a5 bbab3c06 bbdf1b7d bcf704fa bd79f6ec bdba6ace bdd8808c be998cef bef5ece8 bfed2299 bffb65d6 c0636eab c0cf609e c0ed279e c10574d4 c148b66a c1a24c30 c1ed9835 c24a1305 c253e2c5 c26d7d53 c28dbfd6 c3e9cb9e c532ab63 c539f88c c566e8a4 c59936aa c5b53fd5 c5d5f2de c5faf3a7 c6d4c367 c76136be c87e7fe9 c96491e9 c9c2fdea ca34df11 ca4c4cc7 ca7a06f6 cb34a307 cb4e4738 cb64bfd4 cb69f204 cbd9979a ccc905de cd4acfb0 cd4e9997 cd5ba7a7 ceeb7ce4 ceef87c8 cf233358 cf935fec d0032bbc d1c311d8 d2d2e230 d360ae05 d3996094 d457ee53 d4e5d116 d5c5a77e d61161d8 d6f6c455 d7059b13 d730308d d797dd0d d7d2a9f2 d8348a14 d8f1e63c d96877a6 d99cad14 d9ac495b da04bee7 da32062f da45f8a0 dbd0cc50 dca307d2 dca64370 dcb03bbf dd824303 dd8693d7 de02d130 de47d43c de959909 dee906db df4240a5 df580080 dfa6d599 dfd7ff45 dfdba9b7 dff2df0b e1abdc95 e2044457 e20f8f6e e234bf39 e27a3776 e2b6d3d9 e35b7362 e3f6be30 e4469684 e4ba21cd e4d3bb78 e510b916 e62379a6 e64e9e7b e651d0d1 e6799370 e7827ef8 e7ee876d e7fe6e5e e8255d73 e8553b75 e871499e e88fd29a e8ef2fc8 e8f6d8a0 e9770ccd e98b9c42 e9ccad3f ea0fbb2e eb0d919a ec6ce276 ee544bb8 ee68a533 eec93529 ef4b0fb3 ef6f4f3d efce684a eff55183 f05244f2 f08875e8 f0c2b947 f0e6941d f1a9fe10 f1bf42af f2494f74 f2c40c49 f3051b54 f3831287 f40f9254 f40f9697 f493d109 f4ba4080 f4d2d64d f544671b f5c1b8ec f6225d7e f67b4f26 f6e6cf3a f6f38ef9 f740beae f74671c9 f7b6b00c f8e25c51 f92e8671 f932ddd4 f9b517b5 f9e83b8c fa96539e fa994042 fafd529f fb3d9c16 fb9dbd70 fbf1f62e fbfa0f41 fcfa0343 fd424e02 fdb7482f fe39470b ff4766f8 ff6deb8d ffdd4ee1 fff1002c';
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
