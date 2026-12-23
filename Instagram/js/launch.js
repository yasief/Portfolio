/* launch.js
   The page's one toy: hold Enter and he is launched at a cup of karak.

   How it is opened: dock.js calls FUN.launch.open({ opener: key, by: 'pointer' | 'key' }) after a
   350 ms hold on the Enter key. THE FINGER OR KEY IS STILL DOWN at that moment, so:
     - letting go of that same hold fires the launch (we listen on window, in the capture phase,
       because the dock key is inert under the layer);
     - the red "Let go" key inside the layer fires it too (tap, click, Enter or Space). That is the
       keyboard and switch path and it is complete on its own.
   The end card's "Launch him" button [data-launch] opens it with one plain press, nothing held.
   What happens: a needle sweeps a power gauge every 900 ms. Let go inside the gold band and he
   flies into the cup and ends up soaking in it; outside it he lands beside the cup and leaves a
   tea ring. The gauge is read from the needle's own clock at the instant of release, never from
   layout. Calm mode: the needle steps through five places and the result is a still picture.

   Test hook, harmless in production: FUN.launch.open({ ..., force: 'hit' | 'miss' }) decides the
   outcome whatever the needle says. FUN.launch.count is the number of launches fired this visit. */
(function () {
  'use strict';
  var FUN = (window.FUN = window.FUN || {});
  var doc = document;

  var SWEEP_MS = 900;                       // one end of the gauge to the other
  var BAND = [0.62, 0.82];                  // the sweet band, as a share of the track
  var STEPS = [0.1, 0.3, 0.5, 0.72, 0.9];   // calm mode: the five places the needle stands in
  var STEP_MS = 450;
  var FLIGHT_MS = 700;
  var FLOOD_MS = 420;
  var RESULT_MS = 2200;                     // how long a result stays before the layer closes
  var EASE_POW = 1.8;                       // the flight's ease-in, baked into its keyframes
  /* how small he is when he lands (further away is smaller) and how far he leans on the way */
  var SCALE = { hit: 0.3, short: 0.5, long: 0.38 };
  var LEAN = { hit: -12, short: -9, long: 14 };

  var PICS = ['assets/img/me-sit-800.webp', 'assets/img/cup-side-512.webp', 'assets/img/me-cup-800.webp'];

  var ready = false;
  var warmed = false, kept = [];            // the three pictures, fetched once the key is first touched
  var streak = 0;                           // consecutive hits in this visit
  var game = null;                          // everything that belongs to the open layer, or null

  function bestEver() {
    var n = parseInt(FUN.store.get('best', 0), 10);
    return n > 0 ? n : 0;
  }

  /* The layer opens under a held finger, so its three small pictures are fetched a moment early:
     when the Enter key is first touched or focused, or once the page has been idle for a while. */
  function warm() {
    if (warmed) return;
    warmed = true;
    PICS.forEach(function (src) {
      var im = new Image();
      im.decoding = 'async';
      im.src = src;
      kept.push(im);
    });
  }

  /* ---------- the layer's DOM, built each time it opens ---------- */
  function build(g) {
    var el = FUN.util.el;
    function img(cls, src, w, h) {
      return el('img', { class: cls, src: src, width: w, height: h, alt: '', decoding: 'sync', draggable: 'false', 'aria-hidden': 'true' });   // painted with the stage
    }
    var cup = PICS[1];

    g.needle = el('span', { class: 'launch__rail' }, el('span', { class: 'launch__needle' }));
    g.line = el('p', { class: 'launch__line plate', id: 'launch-line', text: 'Let go in the gold band.' });
    g.best = el('p', { class: 'launch__best mono' });
    g.cup = img('launch__cup', cup, 398, 512);
    g.him = img('launch__him', PICS[0], 401, 800);
    g.key = el('button', { class: 'key launch__key', type: 'button', 'aria-describedby': 'launch-line' }, [
      el('span', { class: 'key__skirt' }),
      el('span', { class: 'key__top' }, el('span', { class: 'key__legend', text: 'Let go' }))
    ]);
    g.close = el('button', { class: 'btn layer__close', type: 'button', text: 'Close' });
    g.result = el('p', { class: 'launch__result plate' });
    g.flood = el('div', { class: 'launch__flood', 'aria-hidden': 'true' });
    g.soak = el('div', { class: 'launch__soak' }, [
      img('launch__soaker', PICS[2], 472, 800),
      el('div', { class: 'launch__tea' }, [
        el('span', { class: 'launch__ripple', 'aria-hidden': 'true' }),
        el('span', { class: 'launch__foam', 'aria-hidden': 'true' }),
        g.result
      ])
    ]);
    g.stage = el('div', { class: 'launch__stage', 'data-state': 'wait' }, [
      el('span', { class: 'launch__floor', 'aria-hidden': 'true' }),
      el('span', { class: 'launch__ring', 'aria-hidden': 'true' }),
      g.cup,
      el('div', { class: 'launch__hud' }, [
        el('div', { class: 'launch__gauge', 'aria-hidden': 'true' }, [
          el('span', { class: 'launch__label mono', text: 'Power' }),
          el('div', { class: 'launch__track' }, [
            el('span', { class: 'launch__band' }),
            g.needle
          ]),
          el('span', { class: 'launch__tag mono', text: 'Cup' })
        ]),
        g.line
      ]),
      g.key,
      g.him,
      img('launch__cup launch__cup--front', cup, 398, 512)
    ]);

    var root = g.layer.el;
    root.appendChild(g.stage);
    root.appendChild(g.flood);
    root.appendChild(g.soak);
    root.appendChild(g.best);
    root.appendChild(g.close);
    showBest(g);
  }

  function showBest(g) {
    var best = bestEver();
    g.best.hidden = best < 1;
    if (best >= 1) g.best.textContent = FUN.fmt(FUN.data.copy.best, { n: best });
  }

  /* ---------- small helpers that die with the layer ---------- */
  function later(g, fn, ms) {
    var id = setTimeout(function () { if (game === g && !g.closed) fn(); }, ms);
    g.timers.push(id);
    return id;
  }
  function listen(g, target, type, fn, opts) {
    target.addEventListener(type, fn, opts || false);
    g.offs.push(function () { target.removeEventListener(type, fn, opts || false); });
  }

  /* ---------- the needle ---------- */
  function startNeedle(g) {
    g.t0 = performance.now();
    if (g.still) {
      /* calm mode (or a browser with no animation API): five still places, one of them in the band */
      var show = function () {
        var n = Math.floor((performance.now() - g.t0) / STEP_MS) % 8;
        g.stepIdx = n <= 4 ? n : 8 - n;
        g.needle.style.transform = 'translateX(' + (STEPS[g.stepIdx] * 100) + '%)';
        var due = g.t0 + (Math.floor((performance.now() - g.t0) / STEP_MS) + 1) * STEP_MS - performance.now();
        g.stepTimer = later(g, show, Math.max(30, due));
      };
      show();
      return;
    }
    try {
      g.sweep = g.needle.animate(
        [{ transform: 'translateX(0%)' }, { transform: 'translateX(100%)' }],
        { duration: SWEEP_MS, iterations: Infinity, direction: 'alternate', easing: 'linear' }
      );
    } catch (err) { g.sweep = null; g.still = true; startNeedle(g); }
  }
  /* Where the needle is, 0..1, from its own clock. Also freezes it there. */
  function readNeedle(g) {
    if (g.still) {
      clearTimeout(g.stepTimer);
      return STEPS[g.stepIdx];
    }
    var t = g.sweep && typeof g.sweep.currentTime === 'number' ? g.sweep.currentTime : performance.now() - g.t0;
    var phase = (t % (SWEEP_MS * 2)) / SWEEP_MS;
    var p = phase <= 1 ? phase : 2 - phase;
    try { g.sweep.cancel(); } catch (err) { /* it was never running */ }
    g.needle.style.transform = 'translateX(' + (p * 100).toFixed(2) + '%)';
    return p;
  }

  /* ---------- letting go ---------- */
  function fire(g, how) {
    if (game !== g || g.closed || g.state !== 'wait') return;
    g.state = 'fly';
    g.armed = null;
    FUN.launch.count += 1;
    var p = readNeedle(g);
    var kind = p < BAND[0] ? 'short' : (p > BAND[1] ? 'long' : 'hit');
    if (g.force === 'hit') kind = 'hit';
    else if (g.force === 'miss' && kind === 'hit') kind = 'short';
    g.kind = kind;
    g.power = p;
    g.how = how;

    /* the score is settled the moment he leaves the key */
    var copy = FUN.data.copy;
    if (kind === 'hit') {
      streak += 1;
      if (streak > bestEver()) FUN.store.set('best', streak);
      g.message = FUN.fmt(copy.dunk, { n: streak });
    } else {
      streak = 0;
      /* a near miss is forgiven; a clear one says which way it went */
      var off = kind === 'short' ? BAND[0] - p : p - BAND[1];
      g.message = off <= 0.08 ? copy.miss : (kind === 'short' ? copy.missShort : copy.missLong) || copy.miss;
    }

    g.stage.classList.remove('is-down');
    g.key.classList.remove('is-down');
    g.key.setAttribute('aria-disabled', 'true');
    g.stage.classList.add('is-away');

    if (g.still) {
      g.stage.setAttribute('data-state', kind);
      landed(g);
      return;
    }
    fly(g, kind);
  }

  /* One arc from the key to where he lands. First the landing place is set in CSS (so a resize
     afterwards cannot strand him), then he is animated from where he was to where he now is. */
  function fly(g, kind) {
    var him = g.him, cup = g.cup;
    function feet() { return { x: him.offsetLeft + him.offsetWidth / 2, y: him.offsetTop + him.offsetHeight }; }
    var a = feet();
    g.stage.setAttribute('data-state', kind);
    var b = feet();
    var cupTop = cup.offsetTop, cupH = cup.offsetHeight || 1;
    /* how high his feet get: over the rim for a hit, not that far when short, out past it when long */
    var peak = kind === 'hit' ? cupTop + cupH * 0.2 : (kind === 'short' ? cupTop + cupH * 0.5 : cupTop - cupH * 0.3);
    peak = Math.min(peak, b.y - 8, a.y - 8);
    var D = b.y - a.y, h0 = a.y - peak;
    var q = 8 * D + 16 * h0;
    var A = (q + Math.sqrt(Math.max(0, q * q - 64 * D * D))) / 32;
    var top = A > 0 ? (4 * A - D) / (8 * A) : 1;          // the share of the path where he is highest
    var s = SCALE[kind], lean = LEAN[kind], frames = [], N = 16, i, u, t, x, y, sc, op;
    for (i = 0; i <= N; i++) {
      u = i / N;
      t = Math.pow(u, EASE_POW);
      x = (a.x - b.x) * (1 - t);
      y = a.y + D * t - 4 * A * t * (1 - t) - b.y;
      sc = 1 + (s - 1) * (1 - (1 - t) * (1 - t));
      op = kind === 'hit' && t > 0.9 ? Math.max(0, (1 - t) / 0.1) : 1;
      frames.push({
        offset: u,
        opacity: op,
        transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (Math.sin(Math.PI * t) * lean).toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')'
      });
    }
    try {
      g.flight = him.animate(frames, { duration: FLIGHT_MS, easing: 'linear', fill: 'both' });
    } catch (err) { g.flight = null; landed(g); return; }
    /* on the way down into the cup he passes behind its front wall */
    if (kind === 'hit') later(g, function () { g.stage.classList.add('is-falling'); }, FLIGHT_MS * Math.pow(Math.min(1, top), 1 / EASE_POW) + 20);
    later(g, function () { landed(g); }, FLIGHT_MS);
  }

  function landed(g) {
    if (g.flight) { try { g.flight.cancel(); } catch (err) { /* gone already */ } g.flight = null; }
    g.state = 'landed';
    g.stage.classList.add('is-landed');
    if (g.kind !== 'hit') { result(g); return; }
    g.stage.classList.add('is-falling');
    g.layer.el.classList.add('is-flood');
    later(g, function () { result(g); }, g.still ? 0 : FLOOD_MS - 80);
  }

  function result(g) {
    g.state = 'result';
    g.shown = true;
    if (g.kind === 'hit') {
      g.result.textContent = g.message;
      g.layer.el.classList.add('is-soak');
      /* the stage is covered now: move focus to the one control still in view, and take the
         covered key out of reach so Tab cannot land on it */
      try { g.close.focus({ preventScroll: true }); } catch (err) { g.close.focus(); }
      g.stage.setAttribute('aria-hidden', 'true');
      g.stage.setAttribute('inert', '');
      g.key.disabled = true;                 // covered now: out of the Tab order, and the focus trap skips it
    } else {
      g.line.textContent = g.message;
      g.line.classList.add('is-result');
    }
    showBest(g);
    FUN.announce(g.message);
    later(g, function () { g.layer.close(); }, RESULT_MS);
  }

  /* ---------- opening and closing ---------- */
  function open(opts) {
    opts = opts || {};
    if (!ready || game) return false;                      // a second open while one is open does nothing
    var g = { timers: [], offs: [], state: 'wait', closed: false, shown: false, kind: null, message: '' };
    g.force = opts.force === 'hit' || opts.force === 'miss' ? opts.force : null;
    g.still = !!FUN.calm.on || typeof Element.prototype.animate !== 'function';
    g.armed = opts.by === 'pointer' || opts.by === 'key' ? opts.by : null;   // is the opening hold still down
    game = g;
    warm();
    g.layer = FUN.layer.open({
      name: 'launch',
      label: 'Launch him at the karak',
      opener: opts.opener,
      focus: '.launch__key',
      onClose: function () { closed(g); }
    });
    build(g);
    if (g.armed) { g.stage.classList.add('is-down'); g.key.classList.add('is-down'); }
    wire(g);
    startNeedle(g);
    return true;
  }

  function wire(g) {
    var key = g.key, root = g.layer.el;
    function isPress(e) { return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'; }
    function disarm() {
      g.armed = null;
      g.stage.classList.remove('is-down');
      key.classList.remove('is-down');
    }

    /* the hold that opened the layer: its release is the launch, exactly once */
    listen(g, window, 'pointerup', function () {
      if (g.armed !== 'pointer') return;
      g.swallowClick = performance.now();
      fire(g, 'hold');
    }, true);
    listen(g, window, 'pointercancel', function () { if (g.armed === 'pointer') disarm(); }, true);
    /* the same release as older browsers report it, in case the pointer event goes missing */
    listen(g, window, 'touchend', function (e) {
      if (g.armed !== 'pointer' || (e.touches && e.touches.length)) return;
      g.swallowClick = performance.now();
      fire(g, 'hold');
    }, { capture: true, passive: true });
    listen(g, window, 'mouseup', function () {
      if (g.armed !== 'pointer') return;
      g.swallowClick = performance.now();
      fire(g, 'hold');
    }, true);
    listen(g, window, 'keyup', function (e) {
      if (g.armed !== 'key' || !isPress(e)) return;
      e.preventDefault();                                   // no native click on the focused key from Space
      e.stopPropagation();
      g.swallowClick = performance.now();
      fire(g, 'hold');
    }, true);
    listen(g, window, 'blur', function () { if (g.armed) disarm(); g.pressed = false; });

    /* the key inside the layer. We run its keyboard presses ourselves, so the repeats of a held
       Enter can never click it. */
    listen(g, key, 'keydown', function (e) {
      if (!isPress(e)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (g.armed) disarm();                                // a fresh press: the old hold ended unseen
      if (g.state !== 'wait') return;
      g.pressed = true;
      key.classList.add('is-down');
      g.stage.classList.add('is-down');
    });
    listen(g, key, 'keyup', function (e) {
      if (!isPress(e)) return;
      e.preventDefault();
      if (!g.pressed) return;
      g.pressed = false;
      g.swallowClick = performance.now();
      fire(g, 'key');
    });
    listen(g, key, 'pointerdown', function (e) {
      if (e.button || g.state !== 'wait') return;
      if (g.armed === 'key') disarm();
      key.classList.add('is-down');
      g.stage.classList.add('is-down');
    });
    listen(g, key, 'pointerleave', function () { if (!g.armed && g.state === 'wait') { key.classList.remove('is-down'); g.stage.classList.remove('is-down'); } });
    listen(g, key, 'click', function () {
      /* taps, clicks, and the plain click a screen reader or a switch sends */
      if (g.swallowClick && performance.now() - g.swallowClick < 500) return;
      if (g.armed) disarm();
      fire(g, 'press');
    });

    listen(g, g.close, 'click', function () { g.layer.close(); });
    /* no menus, callouts or selections on a long press */
    listen(g, root, 'contextmenu', function (e) { e.preventDefault(); });
    listen(g, root, 'selectstart', function (e) { e.preventDefault(); });
    listen(g, root, 'dragstart', function (e) { e.preventDefault(); });
  }

  /* The layer has gone (Close, Esc, or its own timer): stop everything. The result is said on the
     page only if the layer went before it could show it (closed mid-flight); once seen, it is not
     repeated, so it can never sit on top of the next round. */
  function closed(g) {
    if (g.closed) return;
    g.closed = true;
    g.timers.forEach(function (id) { clearTimeout(id); });
    g.offs.forEach(function (off) { off(); });
    [g.sweep, g.flight].forEach(function (a) { if (a) { try { a.cancel(); } catch (err) { /* gone already */ } } });
    if (game === g) game = null;
    if (g.kind) {
      if (!g.shown) FUN.toast(g.message);
      if (g.kind === 'hit' && !FUN.calm.on && FUN.gradient && FUN.gradient.stir) {
        try { FUN.gradient.stir(0.6); } catch (err) { /* the background is optional */ }
      }
    }
  }

  FUN.launch = { open: open, count: 0 };

  FUN.modules.launch = {
    init: function () {
      if (!FUN.layer || !FUN.util || !FUN.data || !FUN.data.copy) return;
      ready = true;
      var key = doc.getElementById('enter');
      var openers = FUN.util.qsa('[data-launch]');
      (key ? [key] : []).concat(openers).forEach(function (k) {
        ['pointerdown', 'touchstart', 'focus', 'mouseenter'].forEach(function (type) {
          k.addEventListener(type, warm, { passive: true, once: true });
        });
      });
      /* "Launch him" on the end card: the game in one plain press, for anyone who cannot hold a key */
      openers.forEach(function (b) {
        b.addEventListener('click', function () { if (!FUN.layer.isOpen()) open({ opener: b }); });
      });
      setTimeout(function () {
        if (window.requestIdleCallback) window.requestIdleCallback(warm, { timeout: 4000 }); else warm();
      }, 5000);
    }
  };
})();
