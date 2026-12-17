/* «رحلة الشرارة» loader: clear messages instead of a silent spinner if anything fails. */
(() => {
  const $ = id => document.getElementById(id);
  const status = text => { const el = $('loadStatus'); if (el) el.textContent = text; };
  window.__p1 = window.__p1 || {};
  const fail = (message, error) => { status(message); if (error) console.error('path1 boot:', error); };
  window.addEventListener('error', e => { if (!window.__p1ready && e.error) fail('خطأ في تحميل اللعبة: ' + e.message, e.error); });
  window.addEventListener('unhandledrejection', e => { if (!window.__p1ready) fail('تعذّر تحميل أحد ملفات اللعبة: ' + (e.reason?.message || e.reason), e.reason); });
  async function boot() {
    status('جارٍ تجهيز الرحلة…');
    try {
      await Promise.race([
        Promise.all([document.fonts.load('800 40px "Baloo Bhaijaan 2"'), document.fonts.load('700 20px "Tajawal"'), document.fonts.load('800 20px "Tajawal"')]),
        new Promise(resolve => setTimeout(resolve, 3000)),
      ]);
    } catch {}
    const main = await import('./main.js?v=20261218');
    await main.init();
    window.__p1ready = true;
    document.body.classList.remove('is-loading');
  }
  boot().catch(error => fail(error.message || String(error), error));
})();
