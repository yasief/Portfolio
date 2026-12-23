/* pad.js
   The Pad: a keypad of the twelve universes on one cream plate.
     a cap          scrolls to its universe (its real href still works with scripts off)
     tea rings      a universe whose picture was 60% on screen for one whole second is "stained";
                    its cap keeps a ring. Kept on this device only, and never a lock.
     Scroll Lock    does nothing, on purpose, and says so on presses 1, 5 and 10
     Esc            un-hides universe 13 under the pad and scrolls to it
   "Run all twelve" belongs to trailer.js, which handles every [data-run] on the page. */
(function () {
  'use strict';
  var FUN = window.FUN, util = FUN.util, doc = document;
  var SEE_RATIO = 0.6, SEE_MS = 1000;      // how much of the picture, and for how long
  var POP_GAP = 60;                        // ms between rings when several land at once

  /* The nearest ancestor (or the node itself) that matches, for browsers without closest(). */
  function up(node, test) {
    while (node && node.nodeType === 1) { if (test(node)) return node; node = node.parentNode; }
    return null;
  }

  FUN.modules.pad = {
    init: function () {
      var board = util.qs('.pad__board');
      if (!board) return;
      var copy = (FUN.data && FUN.data.copy) || {};
      var caps = {}, tails = {}, tailBase = {};

      /* ----- the twelve caps, and the hidden end of each name where ", visited" goes ----- */
      util.qsa('.cap[data-cap]', board).forEach(function (a) {
        var id = a.getAttribute('data-cap');
        var name = util.qs('.cap__name', a) || a;
        var hidden = util.qsa('.sr-only', name);
        var tail = hidden.length > 1 ? hidden[hidden.length - 1] : name.appendChild(util.el('span', { class: 'sr-only' }));
        caps[id] = a;
        tails[id] = tail;
        tailBase[id] = tail.textContent;
      });

      /* A key pressed from the keyboard gets the same dip a finger gives it. */
      function dip(control) {
        control.classList.add('is-down');
        setTimeout(function () { control.classList.remove('is-down'); }, 130);
      }
      /* After a press has sent the page somewhere else: a keyboard user's focus goes with them (to
         the ticket's title); a pointer lets go of the key, so the Enter key steps on from there. */
      function follow(control, u, byKeys, speak) {
        var title = u && u.el ? util.qs('.ticket__title', u.el) : null;
        if (byKeys) {
          dip(control);
          if (title) {
            title.setAttribute('tabindex', '-1');
            try { title.focus({ preventScroll: true }); } catch (err) { title.focus(); }
          }
        } else {
          if (control.blur) control.blur();
          if (speak && u) FUN.announce('Number ' + u.n + ' of 12: ' + u.title + '.');
        }
      }

      /* ----- pressing a cap ----- */
      board.addEventListener('click', function (e) {
        var a = up(e.target, function (n) { return n.hasAttribute('data-cap'); });
        if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var id = a.getAttribute('data-cap');
        if (!FUN.nav.go(id, { by: 'pad' })) return;          // no such stop: let the link jump by itself
        e.preventDefault();
        var u = FUN.byId(id);
        /* still inside the tap, so the browser lets a clip start with its sound */
        if (u && u.kind === 'video' && FUN.media && FUN.media.arrive) FUN.media.arrive(u.media);
        follow(a, u, e.detail === 0, true);
      });
      /* phones only show :active on a tap when something listens for touches */
      board.addEventListener('touchstart', function () { /* nothing to do */ }, { passive: true });

      /* ----- the cap of the universe on screen stays held down ----- */
      function current(stop) {
        var key = stop ? stop.key : null, id;
        for (id in caps) {
          if (id === key) caps[id].setAttribute('aria-current', 'true');
          else caps[id].removeAttribute('aria-current');
        }
      }
      FUN.bus.on('stop', function (stop) {
        current(stop);
        if (!io) watchStop(stop);
      });
      current(FUN.nav.current());

      /* ----- tea rings on the caps -----
         The words for screen readers change at once. The ring itself waits until the pad is on
         screen, so the visitor sees it land (one short pop each, a beat apart). */
      var canWatch = 'IntersectionObserver' in window, waiting = [];
      /* Is a fair part of the pad on screen right now? One measurement, only when a stain arrives. */
      function padOnScreen() {
        var r = board.getBoundingClientRect();
        var shown = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
        return r.height > 0 && shown >= r.height * 0.25;
      }
      function say(id, on) { tails[id].textContent = tailBase[id] + (on ? ', visited' : ''); }
      function ring(id, pop, delay) {
        var a = caps[id];
        a.classList.add('is-stained');
        if (!pop || FUN.calm.on) return;
        a.style.setProperty('--d', delay + 'ms');
        a.classList.add('is-fresh');
        setTimeout(function () { a.classList.remove('is-fresh'); }, delay + 700);
      }
      function land() {
        var list = waiting;
        waiting = [];
        list.forEach(function (id, i) { ring(id, true, 140 + i * POP_GAP); });
      }
      function stain(id, fresh) {
        if (!caps[id]) return;
        say(id, true);
        if (!fresh || FUN.calm.on || !canWatch) { ring(id, false, 0); return; }
        if (waiting.indexOf(id) === -1) waiting.push(id);
        if (padOnScreen()) land();
      }
      function wipe() {
        var id;
        waiting = [];
        for (id in caps) {
          caps[id].classList.remove('is-stained');
          caps[id].classList.remove('is-fresh');
          say(id, false);
          disarm(id);
          if (io && frames[id]) { io.unobserve(frames[id]); io.observe(frames[id]); }   // may be stained again
        }
      }
      if (canWatch) {
        new IntersectionObserver(function (entries) {
          var shown = false;
          entries.forEach(function (en) { shown = en.isIntersecting && en.intersectionRatio >= 0.25; });
          if (shown && waiting.length) land();
        }, { threshold: [0, 0.25] }).observe(board);
      }
      FUN.bus.on('calm', function (on) { if (on && waiting.length) land(); });

      /* ----- which pictures have been looked at: one observer, one timer per picture ----- */
      var timers = {}, frames = {}, io = null;
      function arm(id) {
        if (timers[id] || FUN.progress.has(id)) return;
        timers[id] = setTimeout(function () {
          timers[id] = 0;
          if (FUN.layer.isOpen() || doc.hidden || FUN.welcome.open()) { arm(id); return; }      // covered or in the background: not seen yet
          FUN.progress.mark(id);
          if (io && frames[id]) io.unobserve(frames[id]);
        }, SEE_MS);
      }
      function disarm(id) { clearTimeout(timers[id]); timers[id] = 0; }
      /* Without IntersectionObserver: a universe that stays the current stop for a second counts. */
      function watchStop(stop) {
        var id;
        for (id in caps) disarm(id);
        if (stop && caps[stop.key]) arm(stop.key);
      }
      if (canWatch) {
        io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            var id = en.target.__funPad;
            if (en.isIntersecting && en.intersectionRatio >= SEE_RATIO) arm(id); else disarm(id);
          });
        }, { threshold: [SEE_RATIO, 0.7, 0.85, 1] });
        FUN.data.universes.forEach(function (u) {
          var frame = u.el && caps[u.id] ? util.qs('.frame', u.el) : null;
          if (!frame) return;
          frame.__funPad = u.id;
          frames[u.id] = frame;
          if (!FUN.progress.has(u.id)) io.observe(frame);
        });
      }

      /* stains from earlier visits, then every new one; id null means they were all wiped */
      FUN.progress.seen().forEach(function (id) { stain(id, false); });
      FUN.bus.on('seen', function (d) {
        if (!d || d.id == null) wipe(); else stain(d.id, true);
      });

      /* ----- Esc: universe 13, revealed in place. It always works. ----- */
      var esc = doc.getElementById('key-esc'), secret = util.qs('[data-stop="u13"]'), escaped = false;
      if (esc && secret) {
        esc.setAttribute('aria-expanded', secret.hidden ? 'false' : 'true');
        esc.addEventListener('click', function (e) {
          var first = !escaped;
          escaped = true;
          if (!FUN.nav.reveal('u13')) return;
          esc.setAttribute('aria-expanded', 'true');
          FUN.nav.go('u13', { by: 'pad' });
          if (first && copy.esc) FUN.toast(copy.esc);
          follow(esc, FUN.byId('u13'), e.detail === 0, false);
        });
        FUN.bus.on('reveal', function (key) { if (key === 'u13') esc.setAttribute('aria-expanded', 'true'); });
      } else if (esc) {
        esc.hidden = true;
      }
    }
  };
})();
