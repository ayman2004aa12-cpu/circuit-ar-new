/* «المهندس الصغير» loader: clear messages instead of a silent spinner if anything fails. */
(() => {
  const $ = id => document.getElementById(id);
  const status = text => { const el = $('loadStatus'); if (el) el.textContent = text; };
  window.__p3 = window.__p3 || {};
  const fail = (message, error) => { status(message); if (error) console.error('path3 boot:', error); };
  window.addEventListener('error', e => { if (!window.__p3.ready && e.error) fail('خطأ في تحميل النشاط: ' + e.message, e.error); });
  window.addEventListener('unhandledrejection', e => { if (!window.__p3.ready) fail('تعذّر تحميل أحد ملفات النشاط: ' + (e.reason?.message || e.reason), e.reason); });
  async function boot() {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('يحتاج النشاط إلى WebGL. حدّث المتصفح أو استخدم جهازًا آخر.');
    status('جارٍ بناء البيت ثلاثي الأبعاد…');
    try {
      await Promise.race([
        Promise.all([document.fonts.load('800 40px "Baloo Bhaijaan 2"'), document.fonts.load('700 20px "Tajawal"'), document.fonts.load('800 20px "Tajawal"')]),
        new Promise(resolve => setTimeout(resolve, 3000)),
      ]);
    } catch {}
    const main = await import('./main.js?v=20261215');
    await main.init();
    window.__p3.ready = true;
    document.body.classList.remove('is-loading');
  }
  boot().catch(error => fail(error.message || String(error), error));
})();
