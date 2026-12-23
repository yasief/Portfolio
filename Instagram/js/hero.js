/* hero.js
   Three small things:
   1. On a desktop with a mouse, the hero's stickers lean a few pixels away from the pointer (never out
      past the screen's right edge).
   2. Each universe gets the class "is-in" the first time it comes on screen, which lets its ticket
      slide up and its stamp land (see twelve.css).
   3. On a touch screen, a tap on a hero sticker goes to its universe. */
(function () {
  'use strict';
  var FUN = window.FUN, util = FUN.util;

  function lean() {
    var hero = util.qs('.hero'), cast = util.qs('.hero__cast');
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!hero || !cast || !fine) return;
    var stickers = util.qsa('.hero__st', cast), spots = [], heroOn = true;
    function measure() {
      spots = stickers.map(function (s) {
        s.style.removeProperty('--lx');
        s.style.removeProperty('--ly');
        var r = s.getBoundingClientRect();
        return { x: r.left + r.width / 2 + window.pageXOffset, y: r.top + r.height / 2 + window.pageYOffset,
                 room: Math.max(0, document.documentElement.clientWidth - 4 - r.right) };   // how far it may lean right
      });
    }
    function reset() { stickers.forEach(function (s) { s.style.setProperty('--lx', '0px'); s.style.setProperty('--ly', '0px'); }); }
    var move = util.throttleRaf(function (e) {
      if (FUN.calm.on || !heroOn || !spots.length) return;
      var px = e.pageX, py = e.pageY, reach = 300, push = 20;
      stickers.forEach(function (s, i) {
        var dx = spots[i].x - px, dy = spots[i].y - py, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var k = d < reach ? (1 - d / reach) * push : 0;
        s.style.setProperty('--lx', Math.min(dx / d * k, spots[i].room).toFixed(1) + 'px');   // never out past the screen's edge
        s.style.setProperty('--ly', (dy / d * k).toFixed(1) + 'px');
      });
    });
    setTimeout(measure, 1400);                             // after they have slapped down
    FUN.bus.on('welcome', function () { setTimeout(measure, 1400); });   // they slap down again once the "Tap to start" card goes
    window.addEventListener('resize', util.debounce(measure, 200), { passive: true });
    hero.addEventListener('pointermove', move, { passive: true });
    hero.addEventListener('pointerleave', reset, { passive: true });
    FUN.bus.on('stop', function (s) { heroOn = s.key === 'hero'; if (!heroOn) reset(); });
    FUN.bus.on('calm', function (on) { if (on) reset(); });
  }

  function arrivals() {
    var unis = util.qsa('.uni');
    if (!('IntersectionObserver' in window)) { unis.forEach(function (u) { u.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    unis.forEach(function (u) { io.observe(u); });
    /* a universe that is revealed later (number 13) joins in */
    FUN.bus.on('reveal', function () { util.qsa('.uni:not(.is-in)').forEach(function (u) { io.observe(u); }); });
  }

  /* On a touch screen each hero sticker is a link to its universe (hero.css lets them take taps only
     there; with a mouse they lean away instead). The link works without scripts; with them the page
     glides there like a key on the Pad. */
  function links() {
    var box = util.qs('.hero__stickers');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      var u = a ? FUN.byId('u' + a.getAttribute('href').slice(1)) : null;
      if (!u || !FUN.nav.go(u.id, { by: 'sticker' })) return;
      e.preventDefault();
      /* still inside the tap, so the browser lets a clip start with its sound */
      if (u.kind === 'video' && FUN.media && FUN.media.arrive) FUN.media.arrive(u.media);
    });
  }

  FUN.modules.hero = { init: function () { lean(); arrivals(); links(); } };
})();
