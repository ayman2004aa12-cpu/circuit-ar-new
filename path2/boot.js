/* «أين الخلل؟» loader: clear messages instead of a silent spinner if anything fails. */
(() => {
  const $ = id => document.getElementById(id);
  const status = text => { const el = $('loadStatus'); if (el) el.textContent = text; };
  window.__p2 = window.__p2 || {};
  const fail = (message, error) => { status(message); if (error) console.error('path2 boot:', error); };
  window.addEventListener('error', e => { if (!window.__p2.ready && e.error) fail('خطأ في تحميل النشاط: ' + e.message, e.error); });
  window.addEventListener('unhandledrejection', e => { if (!window.__p2.ready) fail('تعذّر تحميل أحد ملفات النشاط: ' + (e.reason?.message || e.reason), e.reason); });
  // The 8th Wall engine is shared with CircuitAR: xr.js, xr-slam.js and resources/ stay siblings in ../vendor/8thwall/.
  const loadXR = () => new Promise((resolve, reject) => {
    if (window.XR8) { resolve(); return; }
    const script = document.createElement('script');
    script.src = '../vendor/8thwall/xr.js';
    script.dataset.preloadChunks = 'slam';
    script.onerror = () => reject(new Error('لم يُحمَّل محرك الواقع المعزّز.'));
    script.onload = () => { if (window.XR8) resolve(); };
    window.addEventListener('xrloaded', () => resolve(), {once: true});
    document.head.appendChild(script);
  });
  async function boot() {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('يحتاج النشاط إلى WebGL. حدّث المتصفح أو استخدم جهازًا آخر.');
    status('تحميل الرسوم ثلاثية الأبعاد…');
    window.THREE = await import('../vendor/three/three.module.js');
    try {
      await Promise.race([
        Promise.all([document.fonts.load('800 40px "Baloo Bhaijaan 2"'), document.fonts.load('700 20px "Tajawal"'), document.fonts.load('800 20px "Tajawal"')]),
        new Promise(resolve => setTimeout(resolve, 3000)),
      ]);
    } catch {}
    status('تجهيز المختبر…');
    const main = await import('./main.js?v=20261218');
    await main.init({loadXR});
    window.__p2.ready = true;
    document.body.classList.remove('is-loading');
  }
  boot().catch(error => fail(error.message || String(error), error));
})();
