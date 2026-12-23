/* main.js
   Starts the page. Runs last. Each section script has registered itself in FUN.modules; one section
   failing never stops the others. */
(function () {
  'use strict';
  var FUN = window.FUN, doc = document;
  var ORDER = ['hero', 'dock', 'media', 'pad', 'underside', 'trailer', 'launch', 'welcome'];

  function boot() {
    FUN.hydrate();
    FUN.calm.apply();
    FUN.setUniverse(null, { instant: true });
    FUN.follow.wire();
    FUN.nav.init();
    ORDER.forEach(function (name) {
      var m = FUN.modules[name];
      if (!m || typeof m.init !== 'function') return;
      try { m.init(); } catch (err) { if (window.console) console.error('[press-enter] ' + name + ' did not start:', err); }
    });
    FUN.nav.arrive();
    doc.documentElement.classList.add('is-ready');
    /* The background's WebGL set-up is the one heavy job at start, so it waits until after the first
       paint and the Enter key works first. The CSS gradient under the canvas covers the gap, and the
       colours and calm setting chosen meanwhile are already waiting for it (gradient.js). */
    requestAnimationFrame(function () {
      setTimeout(function () {
        try { FUN.gradient.init(doc.getElementById('bg-canvas')); } catch (err) { /* the CSS gradient stays */ }
      }, 0);
    });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
