/* PWA: registers the service worker (sw.js, at the site root) and honours ?go= deep links
   from the installed app's shortcuts. */
(function () {
  // Service worker (offline shell + installability). Freshness handled inside sw.js.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller && window.toast) {
              window.toast('Refreshed in the background — reload for the latest ✨');
            }
          });
        });
      }).catch(function () {});
    });
  }

  // Manifest shortcuts / deep links: /?go=contact|projects|about|…  -> jump to that panel.
  try {
    var go = new URLSearchParams(location.search).get('go');
    if (!go) return;
    var MAP = { hero:0, game:1, about:2, experience:3, dashboard:4, skills:5, projects:6, achievements:7, contact:8 };
    if (!(go in MAP)) return;
    var idx = MAP[go], tries = 0;
    var iv = setInterval(function () {
      var dot = document.querySelector('.dot[data-i="' + idx + '"]');
      if (dot) { clearInterval(iv); setTimeout(function () { dot.click(); }, 450); }
      else if (++tries > 50) clearInterval(iv);
    }, 100);
  } catch (e) {}
})();
