/* trailer.js
   "Run all twelve": one press plays the twelve universes as a ten-second trailer, then lands on an
   end card. Every [data-run] control opens it; so does FUN.trailer.open(control).

   How it runs:
     - twelve stills (the videos show their poster pictures), 750 ms each, as hard cuts
     - calm mode: 1.2 s each with a gentle cross-fade instead
     - Pause / Play (the button, or Space); while paused the arrow keys or the two arrow buttons step
     - the end card: the handle, Follow, Run it again, Close, over a contact sheet of all twelve
   The pictures are warmed the first time a control is hovered, focused or touched, or when one of
   the controls further down the page (the end card, the Pad) comes within a screen of view; a
   visitor who never goes near one fetches nothing. Pressed before they are ready, the layer opens
   at once with a waiting line. */
(function () {
  'use strict';
  var FUN = (window.FUN = window.FUN || {});
  var doc = document;

  var CUT_MS = 750;          // one still, hard cuts
  var CALM_MS = 1200;        // one still, calm mode
  var WAIT_MS = 6000;        // longest we wait for slow pictures before starting anyway

  var ready = false;         // init has run
  var list = [];             // the twelve universes, in order (never the hidden thirteenth)
  var shots = [];            // one <img> per universe, made when the pictures are first warmed
  var loaded = 0;            // how many pictures have finished (loaded or failed)
  var warmed = false;
  var root = null, p = {};   // the trailer's own DOM, built on first open, and its parts
  var ticks = [];
  var layer = null;          // the open layer, or null
  var state = 'idle';        // idle | waiting | running | ended
  var idx = -1;              // which still is showing
  var paused = false, calm = false, dur = CUT_MS;
  var cutTimer = 0, waitTimer = 0;
  var offs = [];             // listeners that only live while the layer is open

  function noop() {}

  /* ---------- pictures: fetched once, late, and kept ---------- */
  function warm() {
    if (warmed || !list.length) return;
    warmed = true;
    var w = window.innerWidth > 900 ? 1440 : 720;
    list.forEach(function (u, i) {
      var img = new Image();
      img.className = 'trailer__shot calm-ok';
      img.alt = '';
      img.decoding = 'sync';                 // a cut shows the whole new picture or nothing
      img.setAttribute('draggable', 'false');
      function done() {
        img.onload = img.onerror = null;
        loaded++;
        if (loaded >= list.length && state === 'waiting') start();
      }
      img.onload = done;
      img.onerror = function () { img.classList.add('is-missing'); done(); };
      img.src = FUN.imgPath(u, w);
      shots[i] = img;
    });
    if (root) fillStage();
  }
  function fillStage() {
    shots.forEach(function (img) { if (img.parentNode !== p.stage) p.stage.appendChild(img); });
  }
  /* Get the next still decoded before its cut arrives. */
  function decodeAhead(i) {
    var img = shots[i];
    if (!img || !img.decode || !img.complete || img.classList.contains('is-missing')) return;
    try { img.decode().then(noop, noop); } catch (e) { /* it will decode when it is shown */ }
  }
  /* Aim every picture so he and the creature stay inside its box, whatever shape the box is. */
  function aim() {
    if (!root || !root.parentNode) return;
    shots.forEach(function (img, i) {
      var w = img.offsetWidth, h = img.offsetHeight;
      if (w && h) img.style.objectPosition = FUN.objectPosition(list[i], w, h);
    });
  }

  /* ---------- the layer's contents, built once ---------- */
  function build() {
    var el = FUN.util.el, copy = FUN.data.copy;
    var handle = String((FUN.data.site && FUN.data.site.instagram) || '').replace(/^@/, '').trim();

    p.stage = el('div', { class: 'trailer__stage', 'aria-hidden': 'true' });

    ticks = list.map(function () {
      return el('span', { class: 'trailer__tick' }, el('span', { class: 'trailer__tick-fill' }));
    });
    p.pauseLabel = el('span', { text: copy.pause });
    p.pause = el('button', { class: 'btn btn--milk trailer__pause', type: 'button', on: { click: function () { setPaused(!paused); } } },
      [p.pauseLabel, el('kbd', { class: 'trailer__kbd', 'aria-hidden': 'true', text: 'Space' })]);
    p.prev = el('button', { class: 'btn btn--milk trailer__step', type: 'button', 'aria-label': 'Previous', hidden: true, on: { click: function () { step(-1); } } }, arrow(-1));
    p.next = el('button', { class: 'btn btn--milk trailer__step', type: 'button', 'aria-label': 'Next', hidden: true, on: { click: function () { step(1); } } }, arrow(1));
    p.bar = el('div', { class: 'trailer__bar' }, [
      el('div', { class: 'trailer__ticks', 'aria-hidden': 'true' }, ticks),
      el('div', { class: 'trailer__ctl' }, [p.pause, p.prev, p.next])
    ]);
    p.close = el('button', { class: 'btn btn--milk layer__close', type: 'button', text: 'Close', on: { click: shut } });

    /* the number, cut like a sticker, and the title on its plate */
    p.numEdge = el('span', { class: 'trailer__num-edge', 'aria-hidden': 'true' });
    p.numFace = el('span', { class: 'trailer__num-face' });
    p.title = el('p', { class: 'trailer__title' });
    p.card = el('div', { class: 'trailer__card' }, [
      el('p', { class: 'trailer__num' }, [p.numEdge, p.numFace]),
      el('div', { class: 'trailer__plate plate' }, p.title)
    ]);

    p.wait = el('div', { class: 'trailer__wait' }, el('p', { class: 'trailer__wait-line plate', text: copy.runWait }));

    p.again = el('button', { class: 'btn btn--milk', type: 'button', text: 'Watch again', on: { click: function () { start(); focus(p.pause); } } });
    p.end = el('div', { class: 'trailer__end plate', role: 'group', 'aria-labelledby': 'trailer-end-title', tabindex: '-1' }, [
      el('h2', { class: 'trailer__end-title', id: 'trailer-end-title', text: 'That\'s all 12!' }),
      el('p', { class: 'trailer__end-line', 'data-end-line': true }),
      handle ? el('p', { class: 'trailer__handle', text: '@' + handle }) : null,
      el('div', { class: 'trailer__end-actions' }, [
        el('a', { class: 'btn trailer__follow', 'data-follow': true }),
        p.again,
        el('button', { class: 'btn btn--milk', type: 'button', text: 'Close', on: { click: shut } })
      ])
    ]);
    p.endWrap = el('div', { class: 'trailer__endwrap', hidden: true }, p.end);

    root = el('div', { class: 'trailer' }, [p.stage, p.bar, p.close, p.card, p.wait, p.endWrap]);
    fillStage();
  }
  function arrow(dir) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(ns, 'svg'), path = doc.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    path.setAttribute('d', dir < 0 ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '3.4');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
    return svg;
  }
  function focus(node) {
    if (!node || !node.focus) return;
    try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); }
  }
  /* The colour of a universe's numeral: the same one its ticket uses. */
  function inkOf(u) {
    var c = u.el && u.el.style ? u.el.style.getPropertyValue('--n') : '';
    return (c && c.replace(/\s+/g, '')) || (u.palette && u.palette[3]) || '';
  }

  /* ---------- the run ---------- */
  function clearTimers() {
    clearTimeout(cutTimer);
    clearTimeout(waitTimer);
    cutTimer = waitTimer = 0;
  }
  function setMode(name) {
    state = name;
    root.className = 'trailer is-' + name + (calm && name !== 'waiting' ? ' trailer--calm' : '') + (paused ? ' is-paused' : '');
  }
  function show(i) {
    var before = idx, u = list[i];
    idx = i;
    shots.forEach(function (img, k) {
      img.classList.toggle('is-on', k === i);
      img.classList.toggle('is-prev', k === before && k !== i);   // stays underneath, so a slow decode never shows a gap
    });
    p.numFace.textContent = u.slug;
    p.numEdge.textContent = u.slug;
    p.title.textContent = u.title;
    if (inkOf(u)) p.card.style.setProperty('--n', inkOf(u)); else p.card.style.removeProperty('--n');
    p.card.classList.toggle('is-right', u.card === 'right');      // wide screens only: see trailer.css
    if (u.palette && u.palette[1]) root.style.setProperty('--bg', u.palette[1]);   // seen only if this picture is late or missing
    ticks.forEach(function (t, k) { t.className = 'trailer__tick' + (k < i ? ' is-done' : k === i ? ' is-now' : ''); });
    p.prev.setAttribute('aria-disabled', i === 0 ? 'true' : 'false');
    decodeAhead(i + 1);
  }
  /* One timer at a time, always: this is what stops two presses from doubling the speed. */
  function schedule() {
    clearTimeout(cutTimer);
    cutTimer = 0;
    if (state !== 'running' || paused) return;
    cutTimer = setTimeout(function () {
      cutTimer = 0;
      if (state !== 'running' || paused) return;
      if (idx >= list.length - 1) finish(); else { show(idx + 1); schedule(); }
    }, dur);
  }
  function showSteps(on) {
    var had = doc.activeElement === p.prev || doc.activeElement === p.next;
    p.prev.hidden = p.next.hidden = !on;
    if (!on && had) focus(p.pause);
  }
  function start() {
    clearTimers();
    calm = !!FUN.calm.on;                    // decided here, once per run
    dur = calm ? CALM_MS : CUT_MS;
    paused = false;
    idx = -1;
    root.style.setProperty('--cut', dur + 'ms');
    p.endWrap.hidden = true;
    p.pauseLabel.textContent = FUN.data.copy.pause;
    showSteps(false);
    setMode('running');
    aim();
    show(0);
    schedule();
    focus(p.pause);                          // the run has started: Pause is the control (pressed early, focus was on Close)
    FUN.announce(calm ? 'All 12 in fifteen seconds. You can pause.' : 'All 12 in ten seconds. You can pause.');
  }
  function wait() {
    clearTimers();
    paused = false;
    idx = -1;
    p.endWrap.hidden = true;
    setMode('waiting');
    focus(p.close);                          // Pause is not shown yet: focus waits on Close, inside the dialog
    FUN.announce(FUN.data.copy.runWait);
    waitTimer = setTimeout(function () { waitTimer = 0; if (state === 'waiting') start(); }, WAIT_MS);
  }
  function finish() {
    clearTimers();
    paused = false;
    idx = list.length;
    showSteps(false);
    shots.forEach(function (img) { img.classList.remove('is-on'); img.classList.remove('is-prev'); });
    ticks.forEach(function (t) { t.className = 'trailer__tick is-done'; });
    p.endWrap.hidden = false;
    setMode('ended');
    aim();                                   // the stills are now a contact sheet: aim each in its own cell
    focus(p.end);                            // so the end card is read, and Tab goes on to Follow
  }
  function setPaused(on) {
    if (state !== 'running') return;
    paused = !!on;
    root.classList.toggle('is-paused', paused);
    p.pauseLabel.textContent = paused ? FUN.data.copy.play : FUN.data.copy.pause;
    showSteps(paused);
    schedule();                              // resuming gives the current still its full time again
  }
  function step(dir) {
    if (state !== 'running' || !paused) return;
    var i = idx + dir;
    if (i < 0) return;
    if (i >= list.length) { finish(); return; }
    show(i);
    FUN.announce(list[i].n + '. ' + list[i].title);
  }

  /* ---------- keys, while the layer is open ---------- */
  function isSpace(e) { return e.key === ' ' || e.key === 'Spacebar'; }
  /* Space presses the button that has focus (the run starts with focus on Pause); anywhere else in
     the layer it is Pause. */
  function onButton(e) { var t = e.target; return !!(t && t.closest && t.closest('button, a[href], [role="button"]')); }
  function onKeyDown(e) {
    if (state !== 'running' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (isSpace(e)) {
      if (onButton(e)) return;
      e.preventDefault();
      if (!e.repeat) setPaused(!paused);
    } else if (paused && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (paused && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  }
  function onKeyUp(e) {
    if (state === 'running' && isSpace(e) && !onButton(e)) e.preventDefault();
  }

  /* ---------- open and close ---------- */
  function open(opener) {
    if (!ready) init();
    if (!list.length || layer) return;       // already open: a second press does nothing
    warm();
    if (!root) build();
    layer = FUN.layer.open({
      name: 'trailer',
      label: FUN.calm.on ? 'All 12 in fifteen seconds' : 'All 12 in ten seconds',
      opener: opener && opener.nodeType === 1 ? opener : null,
      focus: '.trailer__pause',
      onClose: onClose
    });
    layer.el.appendChild(root);
    FUN.follow.wire(layer.el);
    offs.push(FUN.util.on(doc, 'keydown', onKeyDown));
    offs.push(FUN.util.on(doc, 'keyup', onKeyUp));
    offs.push(FUN.util.on(window, 'resize', FUN.util.throttleRaf(aim), { passive: true }));
    offs.push(FUN.util.on(doc, 'visibilitychange', function () { if (doc.hidden && !paused) setPaused(true); }));
    if (loaded >= list.length) start(); else wait();
  }
  function shut() { if (layer) layer.close(); }
  /* Runs however the layer was closed (Close, Esc, or another layer taking over): leave nothing ticking. */
  function onClose() {
    clearTimers();
    offs.forEach(function (off) { off(); });
    offs = [];
    layer = null;
    paused = false;
    idx = -1;
    state = 'idle';
    if (root) {
      if (root.parentNode) root.parentNode.removeChild(root);
      root.className = 'trailer';
    }
  }

  /* ---------- start-up: listen for the controls, warm the pictures late ---------- */
  function runControl(e) {
    var t = e.target;
    if (!t || t.nodeType !== 1) return null;
    if (t.closest) return t.closest('[data-run]');
    while (t && t.nodeType === 1) { if (t.hasAttribute('data-run')) return t; t = t.parentNode; }
    return null;
  }
  function init() {
    if (ready) return;
    ready = true;
    if (!FUN.data || !FUN.layer || !FUN.util) return;
    list = (FUN.data.universes || []).filter(function (u) { return !u.secret; }).slice(0, 12);
    if (!list.length) return;

    /* one listener for every [data-run], including ones added later */
    doc.addEventListener('click', function (e) {
      var control = runControl(e);
      if (!control) return;
      e.preventDefault();
      open(control);
    });

    /* warm the pictures the first time anyone goes near a control ... */
    var near = [];
    function onNear(e) {
      if (warmed) { near.forEach(function (off) { off(); }); near = []; return; }
      if (runControl(e)) warm();
    }
    ['pointerover', 'mouseover', 'focusin', 'touchstart'].forEach(function (type) {
      near.push(FUN.util.on(doc, type, onNear, { passive: true }));
    });

    /* ... or when a control further down the page (the end card, the Pad) comes within a screen of
       view, unless the visitor is saving data. The hero and dock controls are always in view, so
       they only count when someone actually goes near them (above). */
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if ((conn && conn.saveData) || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      if (warmed) { io.disconnect(); return; }
      for (var k = 0; k < entries.length; k++) {
        if (entries[k].isIntersecting) { io.disconnect(); warm(); return; }
      }
    }, { rootMargin: '0px 0px 100% 0px' });
    [].forEach.call(doc.querySelectorAll('[data-run]'), function (c) {
      if (!(c.closest && c.closest('.hero, #dock'))) io.observe(c);
    });
  }

  FUN.trailer = { open: open };
  FUN.modules.trailer = { init: init };
})();
