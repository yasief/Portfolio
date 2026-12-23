/* dock.js
   The big red Next button and its neighbour.
     tap or click           next universe (Shift held: back one)
     Enter on the keyboard  the same, anywhere on the page, unless a link, button or field has focus
     hold for 350 ms        opens the launch game, if launch.js is loaded (FUN.launch.open)
     [All]                  scrolls to the Pad
   A press that turns into a scroll (10 px of movement, or the browser taking the touch) does nothing. */
(function () {
  'use strict';
  var FUN = window.FUN, util = FUN.util, doc = document;
  var HOLD_MS = 350, MOVE_PX = 10;

  FUN.modules.dock = {
    init: function () {
      var dock = doc.getElementById('dock'), key = doc.getElementById('enter');
      if (!dock || !key) return;
      var count = doc.getElementById('enter-count'), legend = util.qs('.key__legend', key);
      var hint = doc.getElementById('dock-hint'), copy = FUN.data.copy;
      var presses = 0, hintMode = 'first', hintTimer = 0;

      /* ----- the hint above the key ----- */
      function showHint(text) {
        if (text) hint.textContent = text;
        dock.classList.remove('no-hint');
        doc.documentElement.style.setProperty('--hint-h', '46px');
      }
      function hideHint() {
        dock.classList.add('no-hint');
        doc.documentElement.style.setProperty('--hint-h', '0px');
      }
      function canHold() { return !!(FUN.launch && FUN.launch.open); }
      function afterPress() {
        presses += 1;
        if (hintMode === 'first') { hintMode = 'none'; hideHint(); }
        /* "Now hold it." shows on the third press and goes 7 s later, or on the fifth press if that is sooner */
        if (presses === 3 && canHold() && !FUN.store.get('held', false)) {
          hintMode = 'hold';
          showHint(copy.hintHold);
          clearTimeout(hintTimer);
          hintTimer = setTimeout(function () { if (hintMode === 'hold') { hintMode = 'none'; hideHint(); } }, 7000);
        } else if (hintMode === 'hold' && presses > 4) { clearTimeout(hintTimer); hintMode = 'none'; hideHint(); }
      }
      showHint(copy.hint);

      /* ----- stepping ----- */
      var NAMES = { hero: 'Back at the top.', end: 'That\'s all 12.', pad: 'All 12 at a glance.', underside: 'About me.', bottom: 'See you soon.' };
      function step(dir) {
        if (FUN.layer.isOpen()) return;
        if (!FUN.calm.on && FUN.gradient) FUN.gradient.stir(0.7);
        var wrap = dir > 0 && FUN.nav.index() >= FUN.nav.count() - 1;   // core says "back to the top" itself
        if (dir < 0) FUN.nav.prev('key'); else FUN.nav.next('key');
        afterPress();
        if (wrap) return;
        var now = FUN.nav.current();
        /* inside the tap, so the browser lets the clip play with sound */
        if (now && now.universe && now.universe.kind === 'video' && FUN.media && FUN.media.arrive) FUN.media.arrive(now.universe.media);
        if (now && now.universe) FUN.announce('Number ' + now.universe.n + (now.universe.secret ? '' : ' of 12') + ': ' + now.universe.title + '.');
        else if (now && NAMES[now.key]) FUN.announce(NAMES[now.key]);
      }
      function down() { key.classList.add('is-down'); }
      function up() { key.classList.remove('is-down'); }
      function openLaunch(how) {
        if (!canHold() || FUN.layer.isOpen()) return false;
        FUN.store.set('held', true);
        if (hintMode === 'hold') { hintMode = 'none'; hideHint(); }
        try { FUN.launch.open({ opener: key, by: how }); } catch (err) { if (window.console) console.error(err); return false; }
        return true;
      }

      /* ----- pointer: tap, hold, or a scroll that started on the key ----- */
      /* swallowAt: when a press stopped being a tap (it became a scroll or a launch). The click that
         may follow it is ignored, but only for a moment, so a later click with no press before it
         (a screen reader's) still steps. */
      var pid = null, sx = 0, sy = 0, holdTimer = 0, swallowAt = 0;
      function cancelPress() { clearTimeout(holdTimer); pid = null; up(); }
      function swallow() { swallowAt = performance.now(); cancelPress(); }
      key.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        pid = e.pointerId; sx = e.clientX; sy = e.clientY; swallowAt = 0;
        down();
        clearTimeout(holdTimer);
        holdTimer = setTimeout(function () {
          if (pid === null) return;
          if (openLaunch('pointer')) swallow();
        }, HOLD_MS);
      });
      key.addEventListener('pointermove', function (e) {
        if (e.pointerId !== pid) return;
        if (Math.abs(e.clientX - sx) > MOVE_PX || Math.abs(e.clientY - sy) > MOVE_PX) swallow();
      });
      key.addEventListener('pointercancel', function () { swallow(); });
      key.addEventListener('pointerleave', function (e) { if (e.pointerId === pid) swallow(); });
      key.addEventListener('pointerup', function (e) { if (e.pointerId === pid) cancelPress(); });
      key.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      key.addEventListener('click', function (e) {
        /* real taps and clicks, and the plain click a screen reader sends; the keyboard is handled below */
        if (swallowAt && performance.now() - swallowAt < 1000) { swallowAt = 0; return; }
        swallowAt = 0;
        step(e.shiftKey ? -1 : 1);
      });

      /* ----- keyboard on the key itself: press and hold work the same as a finger ----- */
      var keyHeld = null, keyTimer = 0, keyLaunched = false;
      key.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();                                 // we fire the step ourselves on key-up
        if (e.repeat || keyHeld) return;
        keyHeld = e.key; keyLaunched = false;
        down();
        keyTimer = setTimeout(function () { if (keyHeld && openLaunch('key')) { keyLaunched = true; up(); } }, HOLD_MS);
      });
      key.addEventListener('keyup', function (e) {
        if (e.key === 'Enter' || e.key === ' ') e.preventDefault();   // no second, native click from Space
        if (e.key !== keyHeld) return;
        clearTimeout(keyTimer);
        keyHeld = null;
        up();
        if (keyLaunched) { keyLaunched = false; return; }
        step(e.shiftKey ? -1 : 1);
      });
      key.addEventListener('blur', function () { clearTimeout(keyTimer); keyHeld = null; up(); });

      /* ----- physical Enter anywhere else on the page: the same press and hold as the key itself.
         A press steps when the key comes up; held for 350 ms it opens the launch, which then owns
         the hold (its release is the launch). ----- */
      var docHeld = false, docTimer = 0, docBack = false;
      function docRelease() { clearTimeout(docTimer); docHeld = false; up(); }
      doc.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        if (FUN.layer.isOpen()) return;
        var t = e.target;
        if (t === key) return;
        if (t && t.closest && t.closest('a[href], button, input, select, textarea, summary, video, [role="button"], [role="switch"], [contenteditable]')) return;
        e.preventDefault();
        if (e.repeat || docHeld) return;
        docHeld = true; docBack = e.shiftKey;
        down();
        docTimer = setTimeout(function () { if (docHeld && openLaunch('key')) docRelease(); }, HOLD_MS);
      });
      doc.addEventListener('keyup', function (e) {
        if (e.key !== 'Enter' || !docHeld) return;
        e.preventDefault();
        docRelease();
        step(docBack || e.shiftKey ? -1 : 1);
      });
      window.addEventListener('blur', docRelease);

      /* ----- the counter on the key ----- */
      function render(stop) {
        var u = stop && stop.universe, text = '';
        if (u && !u.secret) text = u.n + '/12';
        else if (u && u.secret) text = '13/12';
        else if (stop && stop.key === 'end') text = '12/12';
        if (count) { count.textContent = text; count.hidden = !text; }
        var last = stop && stop.index === FUN.nav.count() - 1;
        if (legend) legend.textContent = last ? copy.nextTop : copy.next;
        key.setAttribute('aria-label', last ? 'Back to the top' : 'Next');
        if (stop && stop.key !== 'hero' && hintMode === 'first') hideHint();
        if (stop && stop.key === 'hero' && hintMode === 'first') showHint(copy.hint);
      }
      FUN.bus.on('stop', render);
      FUN.bus.on('reveal', function () { render(FUN.nav.current()); });

      /* ----- neighbours ----- */
      var padLink = util.qs('.dock__pad', dock);
      if (padLink) padLink.addEventListener('click', function (e) {
        e.preventDefault();
        FUN.nav.go('pad', { by: 'dock' });
        /* pressed from the keyboard (or by a screen reader): focus goes along, so the next Tab is in the Pad */
        if (e.detail === 0) {
          var first = util.qs('.pad .cap');
          if (first) { try { first.focus({ preventScroll: true }); } catch (err) { first.focus(); } }
        }
      });
    }
  };
})();
