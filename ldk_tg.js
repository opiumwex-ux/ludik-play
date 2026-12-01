// Мост Telegram Mini App <-> Godot (scripts/web/web_boot.gd). Вне Telegram всё работает вхолостую.
(function () {
  const tg = window.Telegram && window.Telegram.WebApp;
  const inTg = !!(tg && tg.initData);
  if (inTg) {
    tg.ready();
    tg.expand();
    if (tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes(); // свайп вниз не закрывает игру
    if (tg.isVersionAtLeast('6.1')) { tg.setHeaderColor('#0c0c10'); tg.setBackgroundColor('#0c0c10'); }
  }
  const cs = inTg && tg.isVersionAtLeast('6.9') ? tg.CloudStorage : null;
  const CHUNK = 4000; // лимит значения CloudStorage — 4096 символов
  window.ldkTg = {
    close() { if (inTg) tg.close(); },
    onHidden(cb) {
      document.addEventListener('visibilitychange', () => { if (document.hidden) cb(); });
      if (inTg) tg.onEvent('deactivated', () => cb());
    },
    load(cb) {
      if (!cs) return cb('');
      cs.getItem('meta', (err, raw) => {
        let meta;
        try { meta = JSON.parse(raw); } catch (e) { return cb(''); }
        if (err || !meta || !meta.n) return cb('');
        const keys = Array.from({ length: meta.n }, (_, i) => 'p' + i);
        cs.getItems(keys, (err2, vals) => {
          const data = err2 ? '' : keys.map((k) => vals[k] || '').join('');
          cb(data && data.length === meta.len ? JSON.stringify({ ts: meta.ts, data }) : '');
        });
      });
    },
    save(b64, ts) {
      if (!cs) return;
      const parts = [];
      for (let i = 0; i < b64.length; i += CHUNK) parts.push(b64.slice(i, i + CHUNK));
      if (parts.length > 900) return; // лимит ключей CloudStorage — 1024
      let left = parts.length, failed = false;
      parts.forEach((p, i) => cs.setItem('p' + i, p, (err) => {
        failed = failed || !!err;
        // meta пишем последним; смесь старых и новых кусков отсекает проверка длины в load().
        if (--left === 0 && !failed) cs.setItem('meta', JSON.stringify({ n: parts.length, len: b64.length, ts }));
      }));
    },
  };
})();
