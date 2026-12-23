/* core.js
   Shared plumbing for the page. Everything hangs off window.FUN; there are no libraries.
   Load order: data.js, core.js, gradient.js, the section scripts, then main.js.

   What lives here:
     FUN.util        small helpers (qs, qsa, el, clamp, trapFocus, lockScroll ...)
     FUN.store       localStorage that never throws (private mode and file:// can refuse it)
     FUN.bus         on / off / emit
     FUN.welcome     is the "Tap to start" card still up? (welcome.js) and: run this once it has gone
     FUN.toast       a short line (above the dock, or along the top on phones); FUN.announce for screen readers only
     FUN.calm        reduced motion (follows the device setting)
     FUN.setUniverse re-inks the background with one universe's colours
     FUN.nav         the ordered stops (hero, 01..12, end card, pad), which one is current, go/next/prev
     FUN.layer       open a full-screen layer properly (page inert, focus trapped, Esc closes)
     FUN.media       video discipline: muted, inline, only the most visible clip plays
     FUN.progress    which universes this visitor has "stained" (kept on their device only)
     FUN.share       Web Share, else copy, else a read-only field
     FUN.follow      turns every [data-follow] into a real Instagram link once data.js has a handle
     FUN.modules     each section script registers { init: fn } here; main.js starts them

   Events on FUN.bus:
     'stop'      {index, key, el, universe, previous, by}   the current stop changed
     'universe'  universe or null                            the background colours changed
     'calm'      true|false
     'seen'      {id, count, total}       'complete'  {}
     'video'     the <video> now playing, or null            'sound'  {on, video}
     'layer'     name while a layer is open, null when it closes
     'reveal'    id of a stop that was just un-hidden (universe 13)
     'welcome'   the visitor tapped the "Tap to start" card: the page is theirs now
     'gesture'   sent from inside every real tap, click and key press (true when it is a click) */
(function () {
  'use strict';
  var FUN = (window.FUN = window.FUN || {});
  var doc = document, root = doc.documentElement;

  FUN.modules = FUN.modules || {};

  /* ---------- helpers ---------- */
  var util = {
    qs: function (sel, scope) { return (scope || doc).querySelector(sel); },
    qsa: function (sel, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(sel)); },
    clamp: function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    pad2: function (n) { return n < 10 ? '0' + n : String(n); },
    /* el('button', {class:'x', type:'button', 'aria-label':'y', text:'z', on:{click:fn}}, [children]) */
    el: function (tag, attrs, kids) {
      var node = doc.createElement(tag), k;
      if (attrs) {
        for (k in attrs) {
          if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
          var v = attrs[k];
          if (v == null || v === false) continue;
          if (k === 'text') node.textContent = v;
          else if (k === 'html') node.innerHTML = v;
          else if (k === 'class') node.className = v;
          else if (k === 'style' && typeof v === 'object') { for (var s in v) node.style.setProperty(s, v[s]); }
          else if (k === 'on') { for (var e in v) node.addEventListener(e, v[e]); }
          else if (k === 'dataset') { for (var d in v) node.dataset[d] = v[d]; }
          else node.setAttribute(k, v === true ? '' : v);
        }
      }
      if (kids != null) {
        (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
          if (c == null || c === false) return;
          node.appendChild(typeof c === 'string' || typeof c === 'number' ? doc.createTextNode(String(c)) : c);
        });
      }
      return node;
    },
    on: function (target, type, fn, opts) {
      target.addEventListener(type, fn, opts || false);
      return function () { target.removeEventListener(type, fn, opts || false); };
    },
    throttleRaf: function (fn) {
      var id = 0, lastArgs = null, self = null;
      return function () {
        lastArgs = arguments; self = this;
        if (id) return;
        id = requestAnimationFrame(function () { id = 0; fn.apply(self, lastArgs); });
      };
    },
    debounce: function (fn, ms) {
      var t = 0;
      return function () {
        var a = arguments, self = this;
        clearTimeout(t);
        t = setTimeout(function () { fn.apply(self, a); }, ms);
      };
    },
    /* true on phones and tablets where there is no hover */
    coarse: function () { return !!(window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches); },
    /* Trap Tab inside a container while a layer is open; returns a function that removes the trap. */
    trapFocus: function (container) {
      function focusables() {
        return util.qsa('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', container)
          .filter(function (n) { return n.offsetParent !== null || n === doc.activeElement; });
      }
      function onKey(e) {
        if (e.key !== 'Tab') return;
        var f = focusables();
        if (!f.length) { e.preventDefault(); return; }
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (doc.activeElement === first || !container.contains(doc.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (doc.activeElement === last || !container.contains(doc.activeElement))) { e.preventDefault(); first.focus(); }
      }
      container.addEventListener('keydown', onKey);
      return function () { container.removeEventListener('keydown', onKey); };
    },
    /* Stop the page behind a full-screen layer from scrolling; returns the undo function. */
    lockScroll: function () {
      var y = window.scrollY || window.pageYOffset || 0;
      var gap = window.innerWidth - root.clientWidth;
      root.classList.add('is-locked');
      doc.body.style.top = -y + 'px';
      if (gap > 0) doc.body.style.paddingRight = gap + 'px';
      return function () {
        root.classList.remove('is-locked');
        doc.body.style.top = '';
        doc.body.style.paddingRight = '';
        window.scrollTo(0, y);
      };
    }
  };
  FUN.util = util;

  /* FUN.fmt('Number {n} of {total}', {n: 3, total: 12}) */
  FUN.fmt = function (str, vars) {
    return String(str == null ? '' : str).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; });
  };

  /* ---------- pictures ---------- */
  FUN.imgPath = function (u, w) { return 'assets/img/' + u.file + '-' + w + '.webp'; };
  /* FUN.picture(universe, {sizes, cls, eager, alt}) returns an <img> with srcset for the three widths. */
  FUN.picture = function (u, opts) {
    opts = opts || {};
    var ratio = u.shape === '9:16' ? [9, 16] : [4, 5];
    return util.el('img', {
      class: opts.cls || '',
      src: FUN.imgPath(u, opts.base || 720),
      srcset: [360, 720, 1440].map(function (w) { return FUN.imgPath(u, w) + ' ' + w + 'w'; }).join(', '),
      sizes: opts.sizes || '(min-width: 900px) 61vh, 50vw',
      width: 720,
      height: Math.round(720 * ratio[1] / ratio[0]),
      alt: opts.alt == null ? (u.alt || '') : opts.alt,
      loading: opts.eager ? 'eager' : 'lazy',
      decoding: 'async',
      draggable: 'false'
    });
  };
  /* Where to aim object-position so a universe's subject stays in view when its picture is cropped
     to fill a box of boxW x boxH (object-fit: cover). Returns a CSS value such as "50.0% 31.2%".
     A wide box keeps only a band of a tall picture: the band is centred on the subject, then moved
     up if it would cut into his head (u.top), leaving a little air above it. */
  FUN.objectPosition = function (u, boxW, boxH) {
    var r = u.shape === '9:16' ? 9 / 16 : 4 / 5;
    var f = u.focus || [50, 50], px = 50, py = 50;
    if (!boxW || !boxH) return '50% 50%';
    if (boxW / boxH > r) {
      var imgH = boxW / r;
      if (imgH > boxH) {
        py = ((f[1] / 100 * imgH - boxH / 2) / (imgH - boxH)) * 100;
        if (typeof u.top === 'number') py = Math.min(py, ((u.top / 100 * imgH - boxH * 0.05) / (imgH - boxH)) * 100);
      }
    } else {
      var imgW = boxH * r;
      if (imgW > boxW) px = ((f[0] / 100 * imgW - boxW / 2) / (imgW - boxW)) * 100;
    }
    return util.clamp(px, 0, 100).toFixed(1) + '% ' + util.clamp(py, 0, 100).toFixed(1) + '%';
  };

  /* ---------- storage (never throws) ---------- */
  var NS = 'fun.v1.';
  var memory = {};
  FUN.store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(NS + key);
        if (raw == null) return key in memory ? memory[key] : fallback;
        return JSON.parse(raw);
      } catch (e) { return key in memory ? memory[key] : fallback; }
    },
    set: function (key, value) {
      memory[key] = value;
      try { window.localStorage.setItem(NS + key, JSON.stringify(value)); } catch (e) { /* kept in memory only */ }
      return value;
    },
    remove: function (key) {
      delete memory[key];
      try { window.localStorage.removeItem(NS + key); } catch (e) { /* nothing to do */ }
    }
  };

  /* ---------- event bus ---------- */
  var listeners = {};
  FUN.bus = {
    on: function (name, fn) { (listeners[name] = listeners[name] || []).push(fn); return function () { FUN.bus.off(name, fn); }; },
    off: function (name, fn) { listeners[name] = (listeners[name] || []).filter(function (f) { return f !== fn; }); },
    emit: function (name, data) {
      (listeners[name] || []).slice().forEach(function (fn) {
        try { fn(data); } catch (err) { if (window.console) console.error(err); }
      });
    }
  };

  /* ---------- the "Tap to start" card (welcome.js) ----------
     index.html puts the class on <html> before the first paint, and welcome.js takes it off when the
     visitor taps the card. Until then the page is covered: nothing counts as the visitor moving it,
     and whatever is meant to be seen (the hello line, a clip) waits. */
  FUN.welcome = {
    open: function () { return root.classList.contains('is-welcome'); },
    /* run fn once the card has gone; at once when it is not there */
    after: function (fn) {
      if (!FUN.welcome.open()) { fn(); return; }
      var off = FUN.bus.on('welcome', function () { off(); fn(); });
    }
  };

  /* ---------- toasts and the screen-reader announcer ---------- */
  var toastHost = null, liveHost = null;
  function hosts() {
    if (!toastHost) {
      toastHost = doc.getElementById('toasts') || doc.body.appendChild(util.el('div', { id: 'toasts', class: 'toasts', 'aria-hidden': 'true' }));
      liveHost = doc.getElementById('live') || doc.body.appendChild(util.el('div', { id: 'live', class: 'sr-only', 'aria-live': 'polite', role: 'status' }));
    }
  }
  var liveTimer = 0;
  FUN.announce = function (msg) {
    hosts();
    clearTimeout(liveTimer);
    liveHost.textContent = '';
    liveTimer = setTimeout(function () {
      liveHost.textContent = msg;
      /* emptied again later, so a screen reader reading the page never meets a stale line */
      liveTimer = setTimeout(function () { liveHost.textContent = ''; }, 6000);
    }, 60);
  };
  /* FUN.toast('text', {ms: 4000, quiet: true to skip the announcer}). At most two show at once. */
  FUN.toast = function (msg, opts) {
    opts = opts || {};
    hosts();
    while (toastHost.children.length >= 2) toastHost.removeChild(toastHost.firstChild);
    var t = util.el('div', { class: 'toast' + (opts.kind ? ' toast--' + opts.kind : '') }, msg);
    toastHost.appendChild(t);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('is-in'); }); });
    setTimeout(function () {
      t.classList.remove('is-in');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 320);
    }, opts.ms || 4000);
    if (!opts.quiet) FUN.announce(msg);
    return t;
  };
  /* A full-screen layer starts clean: toasts stay above layers, so an old one would sit on top of it. */
  FUN.toast.clear = function () {
    hosts();
    while (toastHost.firstChild) toastHost.removeChild(toastHost.firstChild);
  };

  /* ---------- calm mode (reduced motion): follows the device setting ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  /* the page has no switch for it any more: it simply follows the device setting (an old saved choice is dropped) */
  var calmChoice = null;
  FUN.store.remove('calm');
  function calmNow() { return calmChoice == null ? !!(mq && mq.matches) : !!calmChoice; }
  function applyCalm() {
    var on = calmNow();
    FUN.calm.on = on;
    root.classList.toggle('is-calm', on);
    if (FUN.gradient) { FUN.gradient.calmLocked = calmChoice != null; FUN.gradient.setCalm(on); }
    FUN.bus.emit('calm', on);
  }
  FUN.calm = {
    on: calmNow(),
    set: function (on) { calmChoice = !!on; FUN.store.set('calm', calmChoice); applyCalm(); },
    follow: function () { calmChoice = null; FUN.store.remove('calm'); applyCalm(); },
    apply: applyCalm
  };
  root.classList.toggle('is-calm', FUN.calm.on);
  if (mq) {
    var onMq = function () { if (calmChoice == null) applyCalm(); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
  }

  /* ---------- the background may rest for several reasons at once ---------- */
  var resting = {};
  /* FUN.rest('video', true) stops the background drawing; it resumes when every reason is cleared. */
  FUN.rest = function (reason, on) {
    if (on) resting[reason] = true; else delete resting[reason];
    var any = false;
    for (var k in resting) if (resting[k]) { any = true; break; }
    if (FUN.gradient) FUN.gradient.sleep(any);
  };

  /* ---------- which universe are we in: re-inks the gradient and the accent colours ---------- */
  FUN.state = { universe: null, sound: false };
  FUN.byId = function (id) {
    var list = (FUN.data && FUN.data.universes) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };
  /* FUN.setUniverse('u06') tints the page; FUN.setUniverse(null) goes back to plain karak. */
  FUN.setUniverse = function (id, opts) {
    opts = opts || {};
    var u = id ? FUN.byId(id) : null;
    var pal = u ? u.palette : FUN.data.home;
    FUN.state.universe = u ? u.id : null;
    if (u) root.setAttribute('data-universe', u.id); else root.removeAttribute('data-universe');
    root.style.setProperty('--u0', pal[0]);
    root.style.setProperty('--u1', pal[1]);
    root.style.setProperty('--u2', pal[2]);
    root.style.setProperty('--u3', pal[3]);
    if (FUN.gradient) {
      FUN.gradient.setPalette(pal, opts.instant || FUN.calm.on ? 0 : (opts.ms || 900));
      if (opts.stir && !FUN.calm.on) FUN.gradient.stir(opts.stir === true ? 0.5 : opts.stir);
    }
    FUN.bus.emit('universe', u);
  };

  /* Reads the words that live in the HTML (titles, ticket lines) into FUN.data.universes, so the
     scripts and the page can never disagree. Adds: el, title, by, severity, line, media. */
  FUN.hydrate = function () {
    FUN.data.universes.forEach(function (u) {
      var el = util.qs('[data-u="' + u.id + '"]');
      u.el = el || null;
      u.shape = u.shape || '4:5';
      u.poster = FUN.imgPath(u, 720);
      u.videoSrc = u.kind === 'video' ? 'assets/video/' + u.file + '.mp4' : null;
      if (!el) return;
      function text(sel) { var n = util.qs(sel, el); return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; }
      u.title = text('.ticket__title') || u.id;
      u.by = text('[data-by]');
      u.severity = text('[data-sev]');
      u.line = text('[data-res]');
      u.media = util.qs('.frame__media', el);
      u.alt = u.media && u.media.getAttribute('alt') ? u.media.getAttribute('alt') : text('figcaption');
    });
  };

  /* ---------- what this visitor has seen (kept on their device only, never a lock) ---------- */
  var seen = FUN.store.get('seen', []);
  if (!Array.isArray(seen)) seen = [];
  FUN.progress = {
    seen: function () { return seen.slice(); },
    has: function (id) { return seen.indexOf(id) !== -1; },
    count: function () { return seen.filter(function (id) { var u = FUN.byId(id); return u && !u.secret; }).length; },
    total: function () { return FUN.data.universes.filter(function (u) { return !u.secret; }).length; },
    complete: function () { return FUN.progress.count() >= FUN.progress.total(); },
    mark: function (id) {
      if (!FUN.byId(id) || seen.indexOf(id) !== -1) return false;
      var wasComplete = FUN.progress.complete();
      seen.push(id);
      FUN.store.set('seen', seen);
      FUN.bus.emit('seen', { id: id, count: FUN.progress.count(), total: FUN.progress.total() });
      if (!wasComplete && FUN.progress.complete()) FUN.bus.emit('complete', {});
      return true;
    },
    reset: function () { seen = []; FUN.store.set('seen', seen); FUN.bus.emit('seen', { id: null, count: 0, total: FUN.progress.total() }); }
  };

  /* ---------- links and sharing ---------- */
  FUN.link = function (u) {
    var base = /^https?:/.test(location.protocol) ? location.href.split('#')[0].split('?')[0] : FUN.data.site.url;
    return u ? base + '#' + u.slug : base;
  };
  FUN.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var ta = util.el('textarea', { class: 'sr-only', readonly: true, 'aria-hidden': 'true', tabindex: '-1' });
        ta.value = text;
        doc.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = doc.execCommand('copy');
        doc.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error('copy refused'));
      } catch (err) { reject(err); }
    });
  };
  /* Last resort when the phone refuses both sharing and copying: the link in a read-only field. */
  function showLinkField(url) {
    var old = doc.getElementById('linkfield');
    if (old && old.__funClose) old.__funClose(); else if (old) old.parentNode.removeChild(old);
    var opener = doc.activeElement;
    var input = util.el('input', { class: 'linkfield__input', id: 'linkfield-input', type: 'text', readonly: true, value: url });
    var box = util.el('div', { class: 'linkfield plate', id: 'linkfield', role: 'group', 'aria-label': 'Link to copy' }, [
      util.el('label', { class: 'linkfield__label', for: 'linkfield-input', text: (FUN.data.copy.copyFailed || 'Copy this link: ').replace(/[:\s]+$/, '') + ':' }),
      input,
      util.el('button', { class: 'btn', type: 'button', text: 'Close', on: { click: close } })
    ]);
    /* the link belongs to the universe it was made for: moving on closes it */
    var offStop = FUN.bus.on('stop', function () { close(); });
    function close() {
      offStop();
      var hadFocus = box.contains(doc.activeElement);
      if (box.parentNode) box.parentNode.removeChild(box);
      if (hadFocus && opener && opener.focus) opener.focus();
    }
    box.__funClose = close;
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    /* in the Tab order just after what opened it (the dock, or the page), not after the footer */
    var after = opener;
    while (after && after.parentNode && after.parentNode !== doc.body) after = after.parentNode;
    if (after && after.parentNode === doc.body) doc.body.insertBefore(box, after.nextSibling); else doc.body.appendChild(box);
    input.focus();
    input.select();
  }
  /* FUN.share(universe or null): Web Share, else copy with a toast, else the read-only field. */
  FUN.share = function (u) {
    var url = FUN.link(u && !u.secret ? u : null);
    var copyText = FUN.data.copy || {};
    var payload = { title: u ? u.title : FUN.data.site.name, text: u ? u.title + '. ' + u.line : FUN.data.site.name + '. ' + FUN.data.site.tagline, url: url };
    function viaCopy() {
      return FUN.copy(url).then(
        function () { FUN.toast(copyText.copied || 'Link copied.'); },
        function () { showLinkField(url); }
      );
    }
    if (navigator.share) {
      return navigator.share(payload).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        return viaCopy();
      });
    }
    return viaCopy();
  };

  /* ---------- Instagram: one handle in data.js drives every Follow control ---------- */
  FUN.instagramUrl = function () {
    var h = String((FUN.data.site && FUN.data.site.instagram) || '').replace(/^@/, '').trim();
    return h ? 'https://www.instagram.com/' + encodeURIComponent(h) + '/' : null;
  };
  FUN.postUrl = function (u) {
    var p = u && FUN.data.posts ? String(FUN.data.posts[u.slug] || '').trim() : '';
    return /^https:\/\//.test(p) ? p : null;
  };
  FUN.follow = {
    /* Every [data-follow] element: a real link when the handle exists, a quiet "soon" label when not. */
    wire: function (scope) {
      var url = FUN.instagramUrl(), copy = FUN.data.copy;
      util.qsa('[data-follow]', scope).forEach(function (a) {
        var label = util.qs('[data-follow-label]', a) || a;
        if (url) {
          a.setAttribute('href', url);
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener');
          a.removeAttribute('aria-disabled');
          a.removeAttribute('role');
          a.removeAttribute('tabindex');
          if (a.hasAttribute('data-follow-short')) {
            /* the top bar on a phone has room for "Follow" only; the full words stay for screen readers
               and come back on wider screens (base.css) */
            label.textContent = '';
            label.appendChild(util.el('span', { class: 'follow__short', 'aria-hidden': 'true', text: copy.followShort }));
            label.appendChild(util.el('span', { class: 'follow__long', text: copy.followReady }));
          } else label.textContent = copy.followReady;
        } else {
          /* no handle yet: a link with nowhere to go cannot take the keyboard, so it becomes a
             button that says the page is coming */
          a.removeAttribute('href');
          a.setAttribute('role', 'button');
          a.setAttribute('tabindex', '0');
          label.textContent = copy.followSoon;
          if (!a.__funSoon) {
            a.__funSoon = true;
            a.addEventListener('click', function () { if (!FUN.instagramUrl()) FUN.toast(copy.followSoonToast); });
            a.addEventListener('keydown', function (e) {
              if (FUN.instagramUrl() || e.altKey || e.ctrlKey || e.metaKey) return;
              if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
                e.preventDefault();                         // Space must not scroll the page
                if (!e.repeat) a.click();
              }
            });
          }
        }
      });
      util.qsa('[data-end-line]', scope).forEach(function (p) {
        p.textContent = (url ? copy.endReady : copy.endSoon).replace(/^That's all twelve\.\s*/, '');
      });
      util.qsa('[data-post]', scope).forEach(function (a) {
        var u = FUN.byId('u' + a.getAttribute('data-post'));
        var post = FUN.postUrl(u);
        if (post) { a.href = post; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; } else a.hidden = true;
      });
    }
  };

  /* ---------- stops: hero, 01..12, the end card, the pad (and 13 once revealed), the underside, the bottom row ---------- */
  var stops = [], current = -1, touched = false;
  /* aim: the scroll of ours that is under way, or null. While it is set the scroll readings wait, and
     chase() follows the page until it has come to rest where it was sent. */
  var aim = null;
  /* A full-screen layer pins the page in place (see lockScroll); scroll readings mean nothing until it closes. */
  function frozen() { return root.classList.contains('is-locked'); }
  function collect() {
    var keep = current >= 0 ? stops[current] : null;
    stops = util.qsa('[data-stop]').filter(function (el) { return !el.hidden && !(el.closest && el.closest('[hidden]')); });
    if (keep) { var i = stops.indexOf(keep); if (i !== -1) current = i; }
  }
  function info(i) {
    var el = stops[i];
    if (!el) return null;
    var key = el.getAttribute('data-stop');
    return { index: i, key: key, el: el, universe: FUN.byId(key) };
  }
  function indexOf(target) {
    if (typeof target === 'number') return target;
    if (target && target.nodeType === 1) return stops.indexOf(target);
    if (target && target.id) target = target.id;
    for (var i = 0; i < stops.length; i++) if (stops[i].getAttribute('data-stop') === target) return i;
    return -1;
  }
  /* Space the dock takes at the bottom of the screen right now. */
  function dockSpace() {
    var d = doc.getElementById('dock');
    if (!d || !d.offsetParent && getComputedStyle(d).position !== 'fixed') return 0;
    var r = d.getBoundingClientRect();
    return r.height ? Math.max(0, window.innerHeight - r.top) : 0;
  }
  function maxScroll() { return Math.max(0, (doc.scrollingElement || root).scrollHeight - window.innerHeight); }
  /* The stop under the reading line (42% down the screen), or the nearest one to it. */
  function measure() {
    var y = window.pageYOffset || 0;
    if (y <= 2) return 0;
    /* at the very bottom the last stops can never reach the reading line: the lowest one in view counts */
    if (y >= maxScroll() - 2) {
      for (var j = stops.length - 1; j >= 0; j--) {
        var rj = stops[j].getBoundingClientRect();
        if (rj.height && rj.top < window.innerHeight - dockSpace()) return j;
      }
    }
    var line = window.innerHeight * 0.42, best = -1, bestDist = Infinity;
    for (var i = 0; i < stops.length; i++) {
      var r = stops[i].getBoundingClientRect();
      if (!r.height) continue;
      var dist = r.top > line ? r.top - line : (r.bottom < line ? line - r.bottom : 0);
      if (dist < bestDist) { bestDist = dist; best = i; }
    }
    return best;
  }
  function setCurrent(i, opts) {
    opts = opts || {};
    if (i < 0 || i >= stops.length) return;
    if (i === current && !opts.force) return;
    var prev = info(current);
    current = i;
    var now = info(i);
    if (prev && prev.el !== now.el) prev.el.classList.remove('is-current');
    now.el.classList.add('is-current');
    FUN.setUniverse(now.universe ? now.universe.id : null, { instant: opts.instant });
    if (!opts.keepHash) FUN.route.set(now.universe && !now.universe.secret ? now.universe : null);
    FUN.bus.emit('stop', { index: i, key: now.key, el: now.el, universe: now.universe, previous: prev ? prev.key : null, by: opts.by || 'scroll' });
  }
  /* How far below the top of its frame his head sits once object-fit: cover has cropped the picture:
     u.top (data.js) is a share of the whole picture, and the frame's --fy says where the crop is taken. */
  function headIn(u, fig) {
    var w = fig.clientWidth, h = fig.clientHeight;
    var ih = Math.max(h, w * (u.shape === '9:16' ? 16 / 9 : 5 / 4));
    var fy = parseFloat(fig.style.getPropertyValue('--fy'));
    return u.top / 100 * ih - (ih - h) * (isNaN(fy) ? 50 : fy) / 100;
  }
  /* How far a ticket still sits from where it will rest: one whose universe has not come in yet waits 30 px
     low (twelve.css) and slides up as it arrives. */
  function restShift(t) {
    var f = t && window.DOMMatrix ? getComputedStyle(t).transform : '';
    return f && f !== 'none' ? new DOMMatrix(f).m42 : 0;
  }
  /* Where a ticket's stamp will rest, sh px above where it is now: it lands at its own size and tilt
     (--tilt, base.css), however large and turned it still waits (twelve.css), for it turns and grows about
     its centre; its outline is drawn 4 px around it. */
  function stampBox(s, sh) {
    var b = s.getBoundingClientRect();
    if (!b.height) return null;
    var t = /(-?\d*\.?\d+)(deg|rad|turn)?/.exec(getComputedStyle(s).getPropertyValue('--tilt')), a = t ? parseFloat(t[1]) : 0;
    a *= t && t[2] === 'rad' ? 1 : t && t[2] === 'turn' ? 2 * Math.PI : Math.PI / 180;
    var w = s.offsetWidth + 8, h = s.offsetHeight + 8, sin = Math.abs(Math.sin(a)), cos = Math.abs(Math.cos(a));
    var cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2 - sh, hw = (w * cos + h * sin) / 2, hh = (w * sin + h * cos) / 2;
    return { top: cy - hh, bottom: cy + hh, left: cx - hw, right: cx + hw };
  }
  /* The pieces of the page the dock's top edge must never cut where a stop lands, each read where it will
     rest: every line of text, every control (a switch by its track, a key on the Pad by its whole cap), the
     plates of the section headings, the tickets' stubs and their stamps. Only those that reach between lo
     and hi on the screen as it is now and pass over the dock (on wide screens it is a strip in the middle,
     and a line beside it is not cut), and none of the bars and layers that float over the page. One that
     runs on past either end of the dock is wide: the dock can never hide it all. With across set, every
     piece between lo and hi counts, wherever it sits from side to side (for the top of the screen, which
     runs the whole width). A piece in a ticket whose universe has not come in yet carries that universe's
     box (wait): the ticket stays out of sight until then. */
  var EDGE_SKIP = '#dock, .top, .toasts, .skip, .layer, [hidden], .sr-only, .ticket__num, .stamp, svg';
  function edgePieces(lo, hi, across) {
    var out = [], dk = doc.getElementById('dock').getBoundingClientRect(), tickets = util.qsa('.ticket'), shifts = [];
    function shiftOf(e) {
      var c = e.closest('.cap');   /* a key on the Pad held down for the universe on screen lets go wherever the page lands next (pad.js) */
      if (c) return restShift(c);
      var i = tickets.indexOf(e.closest('.ticket'));
      if (i < 0) return 0;
      if (shifts[i] === undefined) shifts[i] = restShift(tickets[i]);
      return shifts[i];
    }
    /* a first, rough look at a box as it is now, before the dearer checks: a ticket still waits up to 30 px
       low, and a stamp that has not landed is drawn larger than it will rest */
    function near(b) { return b.height && b.bottom + 40 > lo && b.top - 40 < hi && (across || b.right > dk.left - 44 && b.left < dk.right + 44); }
    function shown(e) {
      if (getComputedStyle(e).visibility === 'hidden') return false;
      for (var a = e; a && a !== root; a = a.parentElement) {
        var cs = getComputedStyle(a);
        if (+cs.opacity === 0 && !a.classList.contains('ticket') && !a.classList.contains('stamp')) return false;   /* a ticket and its stamp fade in as they land */
        if (cs.overflow !== 'visible' && (a.clientWidth <= 1 || a.clientHeight <= 1)) return false;   /* hidden the screen-reader way */
        if (cs.position === 'fixed') return false;   /* floats over the page (the copy-link field): it does not scroll with it */
      }
      return true;
    }
    /* a ticket and its stamp stay out of sight until their universe comes in, then fade in (hero.js, twelve.css) */
    var waiting = root.classList.contains('is-ready') && !root.classList.contains('is-calm'), unis = [], boxes = [];
    function waitOf(e) {
      var u = waiting && e.closest('.ticket, .stamp') && e.closest('.uni');
      if (!u || u.classList.contains('is-in')) return null;
      var i = unis.indexOf(u);
      if (i < 0) { var b = u.getBoundingClientRect(); i = unis.push(u) - 1; boxes[i] = { top: b.top, bottom: b.bottom }; }
      return boxes[i];
    }
    function add(t, b, l, r, text, wait) { if (b - t >= 1 && (across || r > dk.left - 4 && l < dk.right + 4) && b > lo && t < hi) out.push({ top: t, bottom: b, wide: l < dk.left - 4 || r > dk.right + 4, text: !!text, wait: wait }); }
    /* the text of a stop that ends 200 px or more away from lo and hi is not read at all */
    var walk = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, function (n) {
      if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
      if (!n.hasAttribute('data-stop')) return NodeFilter.FILTER_SKIP;
      var b = n.getBoundingClientRect();
      return b.bottom + 200 < lo || b.top - 200 > hi ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    }, false), range = doc.createRange(), n;
    while ((n = walk.nextNode())) {
      var p = n.parentElement;
      if (!p || !/\S/.test(n.data)) continue;
      var pb = p.getBoundingClientRect();
      if (!near(pb) || p.closest(EDGE_SKIP)) continue;
      var sh = shiftOf(p);
      if (pb.bottom - sh <= lo || pb.top - sh >= hi || !shown(p)) continue;
      range.selectNodeContents(n);
      /* a line's box is the font's whole height, which runs past the letters: at least 2 px each side, and
         in a tight title (line-height under 1) the letters keep to the line itself */
      var lh = parseFloat(getComputedStyle(p).lineHeight);   /* "normal" reads as NaN */
      [].forEach.call(range.getClientRects(), function (q) {
        var trim = Math.max(2, lh ? (q.height - lh) / 2 : 0);
        add(q.top + trim - sh, q.bottom - trim - sh, q.left, q.right, true, waitOf(p));
      });
    }
    util.qsa('.btn, .keycap, .cap, input, select, .ticket__post, .switch__track, .section-title > *, .section-sub, .ticket__stub').forEach(function (c) {
      var q = c.getBoundingClientRect();
      if (near(q) && !c.closest(EDGE_SKIP) && shown(c)) { var sh = shiftOf(c); add(q.top - sh, q.bottom - sh, q.left, q.right, false, waitOf(c)); }
    });
    util.qsa('.stamp').forEach(function (s) {
      var q = near(s.getBoundingClientRect()) && !s.parentElement.closest(EDGE_SKIP) && shown(s) && stampBox(s, shiftOf(s));
      if (q) add(q.top, q.bottom, q.left, q.right, false, waitOf(s));
    });
    return out;
  }
  /* Moves a landing (y) so that the dock's top edge cuts none of those pieces, nor leaves one flush against
     it. A piece it would cut goes wholly behind the dock or whole above it, 8 px clear of the edge (1 px when
     8 cannot be had), by the smallest move of up to 120 px that keeps the stop's own rules: allow(m) says
     whether landing m px further down the page than y keeps them. Wholly behind means just that: a wide piece
     would still show past the dock's end, and one taller than the dock in the gap below it (a sliver of 10 px
     is fine), so no move may put one there (one that already sits there may stay). A piece that the landing
     at y only leaves flush, with nothing cut, may only rise clear: hiding it would be a far bigger move for a
     far smaller flaw. Nor may a move cut a piece with the top of the screen deeper than the landing at y
     does, which would only trade one cut for another, and a move after which the top cuts nothing at all
     comes first. Where the moves made for the dock's edge will not do, those that bring a piece at the top
     whole into view or whole out of it are tried too, each first with nothing of the piece past the edge and
     then as far as the cut does not show; only when no move keeps to all that may one cut deeper a piece that
     the landing at y already cuts. A cut is as deep as the lesser part of the piece on either side of the
     edge, and none when that does not show: a line's top 2.5 px, which run above its letters or clip only
     their tips, or its bottom 1 px, below them, or half a pixel of anything else. A piece in a ticket that
     waits for its universe counts only where the stop lands so that the universe comes in. With no such move,
     the stop lands at y. */
  function settle(y, allow) {
    var max = maxScroll(), land = util.clamp(Math.round(y), 0, max), space = dockSpace();
    if (!space || !Element.prototype.closest) return land;   /* edgePieces needs closest(): without it the stop lands as the rules put it */
    var ih = window.innerHeight, edge = ih - space, foot = Math.min(ih, doc.getElementById('dock').getBoundingClientRect().bottom);
    var d = land - (window.pageYOffset || 0), reach = 120, line = Math.max(ih, root.clientHeight) * 0.88;
    /* whether a piece shows where the stop lands m px further down: one in a waiting ticket shows once its
       universe comes in, when 12% of it reaches above the bottom 12% of the screen (hero.js), here a little
       early (the taller of the two heights the screen gives, 11%) so that none shows unforeseen */
    function shows(q, m) {
      var u = q.wait;
      if (!u) return true;
      var t = u.top - d - m, b = u.bottom - d - m;
      return b > t && Math.min(b, line) - Math.max(t, 0) >= (b - t) * 0.11;
    }
    var ps = edgePieces(edge + d - reach - 20, edge + d + reach + 20);
    /* how the dock meets a piece where the stop lands m px further down: 2 across its top edge or flush
       above it (under 1 px clear), 1 behind it but showing past its end or below it, 0 not at all or out of
       sight behind it (one that starts within 4 px of the dock's foot sits below it, not behind it) */
    function meet(q, m) {
      if (!shows(q, m)) return 0;
      var t = q.top - d - m, b = q.bottom - d - m;
      if (t < edge - 0.5) return b > edge - 1 ? 2 : 0;
      return t < foot - 4 && (q.wide || Math.min(b, ih) - foot > 10) ? 1 : 0;
    }
    ps.forEach(function (q) { q.was = meet(q, 0); });
    function cut(m) {
      for (var i = 0; i < ps.length; i++) { var k = meet(ps[i], m); if (k === 2 || k === 1 && ps[i].was !== 1) return true; }
      return false;
    }
    if (!cut(0)) return land;
    var riseOnly = !ps.some(function (q) { return q.was === 2 && q.bottom - d > edge + 0.5; });   /* nothing cut, a piece only flush */
    /* how deep the top of the screen cuts a piece where the stop lands m px further down (see above) */
    function deep(q, m) {
      if (!shows(q, m)) return 0;
      var t = q.top - d - m, b = q.bottom - d - m;
      return -t > (q.text ? 2.5 : 0.5) && b > (q.text ? 1 : 0.5) ? Math.min(-t, b) : 0;
    }
    var tops = edgePieces(d - reach - 20, d + reach + 20, true);
    tops.forEach(function (q) { q.deep = deep(q, 0); });
    function fine(m, loose, clean) {
      if (cut(m)) return false;
      for (var i = 0; i < tops.length; i++) { var k = deep(tops[i], m); if (clean ? k : k > tops[i].deep && !(loose && tops[i].deep)) return false; }
      return true;
    }
    function best(moves, loose, clean) {
      moves.sort(function (a, b) { return Math.abs(a) - Math.abs(b) || a - b; });
      for (var i = 0; i < moves.length; i++) {
        var m = moves[i];
        if (m && (m > 0 || !riseOnly) && Math.abs(m) <= reach && land + m >= 0 && land + m <= max && allow(land - y + m) && fine(m, loose, clean)) return m;
      }
      return 0;
    }
    var clear = [], tight = [];
    ps.forEach(function (q) {
      var t = q.top - d - edge, b = q.bottom - d - edge;   /* the piece against the edge, where the stop lands */
      if (!q.wide) clear.push(Math.floor(t));
      clear.push(Math.ceil(b + 8));
      tight.push(Math.ceil(b + 1));
    });
    /* the moves that bring a piece at the top of the screen whole into view, or whole out of it: exactly, and
       as far as deep allows */
    var exact = [], atTop = [];
    tops.forEach(function (q) {
      exact.push(Math.floor(q.top - d), Math.ceil(q.bottom - d));
      atTop.push(Math.floor(q.top - d + (q.text ? 2.5 : 0.5)), Math.ceil(q.bottom - d - (q.text ? 1 : 0.5)));
    });
    /* the top cutting nothing first, then nothing deeper, then deeper only what y already cuts */
    var passes = [];
    [[false, true], [false, false], [true, false]].forEach(function (k) { [clear, tight, exact, atTop].forEach(function (l) { passes.push([l, k[0], k[1]]); }); });
    for (var i = 0; i < passes.length; i++) { var m = best(passes[i][0], passes[i][1], passes[i][2]); if (m) return land + m; }
    return land;
  }
  /* Where to scroll so a stop sits well.
     - A short stop is centred above the dock. A picture of him that rises out of its top
       ([data-overhang]: the end card's, the Underside's) counts as part of it whenever the whole thing
       fits. When it does not, the stop starts with his head, 12 px below the top edge, and the rest of
       it waits under the dock.
     - A section heading just above a short stop is shown whole, its plate 16 px clear of the top of the
       screen, whenever it fits with the stop; otherwise it is kept out of sight, never sliced by the top edge.
     - The stop above shows as a real look or not at all: a strip of it under 80 px is scrolled away.
     - A tall one starts at the top. A universe then slides up just far enough to show its ticket, down
       to the Resolution line, above the dock, but never so far that his head leaves the screen. When his
       head stops it short, the dock's top edge meets the top of a line of the ticket, never its middle.
     - The last stop never leaves the page's last line cut by the dock's top edge.
     - At every other stop the dock's top edge cuts no piece of the page whenever a move of up to 120 px that
       the rules above allow can avoid it (settle); otherwise the stop lands where those rules put it. */
  function targetY(el) {
    if (el.getAttribute('data-stop') === 'hero') return 0;
    var r = el.getBoundingClientRect();
    var usable = window.innerHeight - dockSpace();
    var head = el.previousElementSibling;
    var titled = !!(head && head.classList.contains('section-head') && head.firstElementChild);
    var k = stops.indexOf(el), above = k > 0 ? stops[k - 1] : null;
    /* the bottoms of a heading just above the stop and of the stop above it, for keeping them out of sight */
    var hb = titled ? head.lastElementChild.getBoundingClientRect().bottom : -Infinity;
    var ab = above && above.getClientRects().length ? above.getBoundingClientRect().bottom : -Infinity;
    var top = r.top, over = util.qs('[data-overhang]', el);
    if (over) {
      var ot = over.getBoundingClientRect().top;
      if (ot < top && r.bottom - ot + 24 <= usable) top = ot;
      else if (ot < top) {
        /* he and the stop cannot both fit: his head leads, and a heading just above stays wholly out of
           sight (8 px clear of his picture), never a strip at the top edge. The dock's edge may take it
           lower, while what is above stays out of sight; never higher. */
        var air = Math.max(0, titled ? Math.min(12, ot - hb - 8) : 12), lead = ot - air;
        return settle(lead + (window.pageYOffset || 0), function (m) { return m <= 0 && Math.max(hb, ab) - lead - m <= 0.5; });
      }
    }
    var h = r.bottom - top;
    var y = top + (window.pageYOffset || 0);
    if (h < usable) {
      var pad = (usable - h) / 2, rise = 0, gap = 0;
      if (titled) {
        var plate = head.firstElementChild.firstElementChild || head.firstElementChild;   /* the tilted plate rises past its h2 */
        gap = top - head.lastElementChild.getBoundingClientRect().bottom;
        rise = plate.getBoundingClientRect().top - top;   /* below zero: the heading sits above */
        if (rise + pad < 16) {
          if (16 - rise <= usable - h - 12) pad = 16 - rise;
          else pad = Math.min(pad, Math.max(0, gap - 8));
        }
      }
      /* how far its own ticket's numeral and sticker rise above its top (wide screens): they keep 12 px clear too */
      var sh1 = restShift(util.qs('.ticket', el)), own = 0;
      util.qsa('.ticket__num, .ticket__sticker', el).forEach(function (e) { var b = e.getBoundingClientRect(); if (b.height) own = Math.max(own, top - (b.top - sh1)); });
      /* the stop above (the last universe, the Pad's board, the end card) shows as a real look or not at
         all: a strip of it under 80 px at the top edge is scrolled out of sight. A line that lift would leave
         across the dock's edge (the next section's title or sub, a line of the next ticket) goes whole above
         it, as long as the stop keeps 12 px clear of the top; otherwise, or when a heading in view would come
         nearer than 16 px to the top, nothing is lifted */
      if (above && above.getClientRects().length) {
        var show = ab - top + pad, lift = show + 8;
        var next = !el.nextElementSibling && el.parentNode.nextElementSibling;
        var nt = next && util.qs('.section-title', next), tr = nt && (nt.firstElementChild || nt).getBoundingClientRect();   /* its tilted plate, as the heading rule measures it */
        var across = !!tr && tr.top - top + pad - lift < usable && tr.bottom - top + pad - lift > usable;
        /* that title would sit across the dock's edge: lift on until its plate is whole above the edge (8 px
           clear where its sub and the 12 px rule allow), as long as the stop (his head, on the end card)
           stays 12 px clear of the top */
        if (across && tr.top - top + pad - show >= usable) { across = false; lift = tr.top - top + pad - usable; }   /* a shorter lift still clears the strip and keeps it under the dock */
        var under = across && nt.nextElementSibling, keep = under ? under.getBoundingClientRect().top - top + pad - usable : Infinity;
        if (across) lift = Math.max(tr.bottom - top + pad - usable, Math.min(tr.bottom - top + pad - usable + 8, keep, pad - 12));   /* 8 px clear, as far as its sub (left under the dock) and the 12 px rule allow */
        /* and the lines of its sub: one the lift would leave across the edge lifts the whole sub above it, under
           the same 12 px rule */
        var ns = nt && nt.nextElementSibling, rg = ns && doc.createRange();
        if (rg) {
          rg.selectNodeContents(ns);
          [].forEach.call(rg.getClientRects(), function (q) {
            if (q.height > 1 && q.top - top + pad - lift < usable && q.bottom - top + pad - lift > usable) { across = true; lift = ns.getBoundingClientRect().bottom - top + pad - usable + 8; }
          });
        }
        var crowds = titled && pad - gap > 0 && rise + pad - lift < 16;
        /* nor a line of the next stop's ticket, where it will rest: one the lift would leave across the dock's
           edge goes whole above it too, while the stop's own numeral and sticker stay 12 px clear of the top */
        var after = stops[k + 1], tk2 = after && util.qs('.ticket', after), tip = 0;
        if (tk2) {
          var sh2 = restShift(tk2);
          util.qsa('.ticket__stub, .ticket__title, .ticket__line', after).forEach(function (ln) {
            var b = ln.getBoundingClientRect();
            if (b.top - sh2 - top + pad - lift < usable && b.bottom - sh2 - top + pad - lift > usable) { across = true; lift = b.bottom - sh2 - top + pad - usable + 8; }
          });
          tip = own;
          crowds = crowds || titled && pad - gap > 0 && rise + pad - lift < 16;
        }
        if (show > 0 && show < 80 && pad - lift >= (across ? 12 + tip : 0) && !crowds) pad -= lift;
      }
      y -= pad;
      var foot = el.getAttribute('data-stop') === 'bottom' && util.qs('.foot p');
      if (!foot) {
        /* the dock's edge may move it while it stays whole above the dock and 12 px clear of the top (its
           numeral and sticker too), a heading in view stays 16 px clear and one out of sight stays out, and
           no strip of the stop above appears; one that could not be cleared may grow or go, never shrink */
        var p0 = pad, s0 = ab - top + pad, strip = s0 > 0.5 && s0 < 80;
        var hs = !titled ? 0 : rise + pad >= 15.5 ? 1 : hb - top + pad <= 0.5 ? -1 : 2;
        return settle(y, function (m) {
          var p = p0 - m, s = ab - top + p;
          return p + h <= usable + 0.5 && (m <= 0 || p >= Math.min(p0, 12 + own) - 0.5) && hs !== 2 &&
            (hs !== 1 || rise + p >= 15.5) && (hs !== -1 || hb - top + p <= 0.5) && (s <= 0.5 || s >= (strip ? s0 - 0.5 : 80));
        });
      }
      /* the last stop: its keys keep 12 px clear of the top while the last one stays above the dock, and
         the page's last line is never cut by the dock's top edge. A line it would cut moves up whole when
         the heading is out of sight and the keys stay 12 px clear; otherwise it waits under the dock */
      var now = window.pageYOffset || 0, d = Math.min(y, maxScroll()) - now;
      var up = 12 - (top - d), low = el.lastElementChild.getBoundingClientRect().bottom - d;
      if (up > 0 && low + up <= usable) d -= up;
      var range = doc.createRange();
      range.selectNodeContents(foot);
      var ls = range.getClientRects();
      for (var j = 0; j < ls.length; j++) {
        var lt = ls[j].top - d, lb = ls[j].bottom - d;
        if (lt >= usable || lb <= usable) continue;
        if (hb - d <= 0 && top - d - (lb - usable) >= 12 && now + d + lb - usable <= maxScroll()) d += lb - usable;
        else d -= usable - lt;
        break;
      }
      y = now + d;
    } else {
      var u = FUN.byId(el.getAttribute('data-stop')), res = util.qs('[data-res]', el), fig = util.qs('.frame', el), tk = util.qs('.ticket', el);
      if (u && typeof u.top === 'number' && res && fig && tk) {
        /* read the ticket where it will rest: one that has not slid in yet still sits 30 px low (twelve.css) */
        var shift = restShift(tk);
        var room = Math.max(0, fig.getBoundingClientRect().top - r.top + headIn(u, fig) - 12);
        var slide = Math.max(0, res.getBoundingClientRect().bottom - shift - r.top + 14 - usable);
        if (slide > room) {
          /* his head stops it short: the dock's top edge meets the top of a line of the ticket, never its
             middle, and a line it would cut waits wholly under the dock */
          slide = room;
          var lines = util.qsa('.ticket__stub, .ticket__title, .ticket__line', el);
          for (var pass = 0; pass < lines.length; pass++) {
            var cut = Infinity;
            for (var n = 0; n < lines.length; n++) {
              var lr = lines[n].getBoundingClientRect(), at = lr.top - shift - r.top;
              if (at - slide < usable && lr.bottom - shift - r.top - slide > usable) cut = Math.min(cut, at);
            }
            if (cut === Infinity) break;
            slide = cut - usable;
          }
        }
        y += slide;
        /* the dock's edge may slide it further or less far, never past his head's limit nor so far back that
           a heading or the stop above shows. A Resolution line in view stays in view, 4 px clear of the dock
           (its letters about 3 px more) or as near as it already was: room enough for the stamp below it to go
           wholly under the dock. Sliding further keeps the ticket's numeral, sticker and stub 12 px clear of
           the top, or no higher than they already were (on wide screens they rise above the ticket) */
        var s0 = slide, rb = res.getBoundingClientRect().bottom - shift - r.top, vis = rb - s0 <= usable + 0.5, low = Math.max(rb - s0, usable - 4);
        var tip = Infinity;
        util.qsa('.ticket__num, .ticket__sticker, .ticket__stub', el).forEach(function (e) { var b = e.getBoundingClientRect(); if (b.height) tip = Math.min(tip, b.top - shift - r.top - s0); });
        return settle(y, function (m) {
          var s = s0 + m;
          return Math.max(hb, ab) - r.top - s <= 0.5 && s <= Math.max(room, s0) + 0.5 && (!vis || rb - s <= low + 0.5) &&
            (m <= 0 || tip - m >= Math.min(tip, 12) - 0.5);
        });
      }
      /* any other tall stop starts at the top: the dock's edge may only take it lower, while a heading or the
         stop above stays out of sight */
      return settle(y, function (m) { return m <= 0 && Math.max(hb, ab) - top - m <= 0.5; });
    }
    return util.clamp(Math.round(y), 0, maxScroll());
  }
  function scrollToY(y, smooth) {
    try { window.scrollTo({ top: y, left: 0, behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { window.scrollTo(0, y); }
  }
  function unlock() { aim = null; }
  /* Follows a scroll of ours one frame at a time until the page has come to rest where it was sent.
     - An instant jump made while a smooth scroll is still running gets carried past its target by
       what is left of that animation (Chrome does this), so such a jump is put back until it holds.
     - A smooth scroll that stopped short, or that the browser dropped, is finished with a jump.
     - The visitor taking over (wheel, touch, scrolling keys) clears aim and the readings take over.
     The stop was made current when the scroll began, so arriving changes nothing. */
  function chase(a) {
    if (aim !== a) return;
    if (frozen()) { unlock(); return; }
    var y = window.pageYOffset || 0, now = performance.now();
    if (Math.abs(y - a.y) <= 2) {
      if (++a.at >= 3) { unlock(); return; }
    } else {
      a.at = 0;
      if (Math.abs(y - a.last) > 0.5) a.moved = now;
      if (a.jump || now - a.moved > 220) scrollToY(a.y, false);
    }
    a.last = y;
    if (now > a.until) { unlock(); setCurrent(measure()); return; }
    requestAnimationFrame(function () { chase(a); });
  }
  var onScroll = util.throttleRaf(function () {
    if (frozen() || aim) return;
    setCurrent(measure());
  });

  FUN.nav = {
    init: function () {
      collect();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', util.debounce(function () { if (!frozen() && !aim) setCurrent(measure()); }, 150), { passive: true });
      /* The visitor taking over a scroll ends ours at once. A touch that starts on the dock is a press,
         not a scroll, and so is Space on a button: a quick second press must still know that a scroll
         of ours is moving. A finger that moves is a scroll wherever it started. */
      function within(e, sel) { var t = e.target; return !!(t && t.closest && t.closest(sel)); }
      /* None of it counts under the "Tap to start" card: the page cannot move there. */
      var covered = FUN.welcome.open;
      window.addEventListener('wheel', function () { if (covered()) return; touched = true; unlock(); }, { passive: true });
      window.addEventListener('touchstart', function (e) { if (covered() || within(e, '#dock')) return; touched = true; unlock(); }, { passive: true });
      window.addEventListener('touchmove', function () { if (covered()) return; touched = true; unlock(); }, { passive: true });
      window.addEventListener('keydown', function (e) {
        if (covered() || !/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) return;
        if (e.key === ' ' && within(e, 'button, input, select, textarea, [role="button"], [role="switch"]')) return;
        touched = true; unlock();
      }, true);
      window.addEventListener('hashchange', function () {
        var u = FUN.route.current();
        if (u) { if (u.secret) FUN.nav.reveal(u.id); FUN.nav.go(u.id, { instant: true, by: 'link' }); }
      });
    },
    /* First reading after everything is wired: a link to #09 jumps there, a return visit gets a hello. */
    arrive: function () {
      collect();
      var u = FUN.route.current(), copy = FUN.data.copy;
      var before = FUN.store.get('visited', false);
      var carded = FUN.welcome.open();                    // the "Tap to start" card is up: the hello line waits for it to go
      if (u) {
        if (u.secret) FUN.nav.reveal(u.id);
        var again = function () { if (!touched && !FUN.layer.isOpen()) FUN.nav.go(u.id, { instant: true, by: 'link' }); };
        FUN.nav.go(u.id, { instant: true, by: 'link' });
        if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) doc.fonts.ready.then(again);
        /* when loading ends the browser makes its own jump to the element with that id: put ours back */
        if (doc.readyState !== 'complete') window.addEventListener('load', function () { setTimeout(again, 0); });
        FUN.welcome.after(function () {
          if (carded) again();                            // a desktop's scroll bar comes back with the page, and things move a few pixels
          setTimeout(function () { if (!FUN.layer.isOpen()) FUN.toast(FUN.fmt(before && copy.arrivedBack ? copy.arrivedBack : copy.arrived, { n: u.n })); }, 600);
        });
      } else {
        setCurrent(Math.max(0, measure()), { instant: true, by: 'load', force: true, keepHash: true });
        if (before) FUN.welcome.after(function () { setTimeout(function () { if (!FUN.layer.isOpen()) FUN.toast(copy.welcomeBack); }, carded ? 700 : 900); });
      }
      FUN.store.set('visited', true);
    },
    stops: function () { return stops.map(function (el, i) { return info(i); }); },
    index: function () { return current; },
    current: function () { return info(current); },
    count: function () { return stops.length; },
    /* go('u05'), go('pad'), go('hero'), go(3) or go(element). opts: {instant, by} */
    go: function (target, opts) {
      opts = opts || {};
      if (!stops.length) collect();
      var i = indexOf(target);
      if (i < 0 || i >= stops.length) return false;
      if (FUN.layer.current) FUN.layer.current.close();     // going somewhere always leaves a full-screen layer first
      var y = targetY(stops[i]), now = performance.now(), from = window.pageYOffset || 0;
      var far = Math.abs(y - from) > window.innerHeight * 3;
      var smooth = !opts.instant && !FUN.calm.on && !far;
      /* a jump made while a scroll of ours is still moving, or for a link (the browser makes its own jump
         to the element with that id), has to be held in place (see chase) */
      var a = aim = { y: y, jump: !smooth && (!!aim || opts.by === 'link'), last: from, moved: now, at: 0, until: now + (smooth ? 1800 : 1000) };
      setCurrent(i, { by: opts.by || 'go', instant: !smooth });
      scrollToY(y, smooth);
      requestAnimationFrame(function () { chase(a); });
      return true;
    },
    /* A full-screen layer is about to pin the page: finish any scroll of ours that is still under
       way, so the page is not left between two stops when the layer closes. */
    settle: function () {
      if (!aim) return;
      var y = aim.y;
      unlock();
      scrollToY(y, false);
    },
    /* next() walks hero, 01..12, the end card, the pad, the underside, the bottom row; from the last
       stop it goes back to the top. */
    next: function (by) {
      if (current + 1 >= stops.length) {
        FUN.toast(FUN.data.copy.lastStop);
        return FUN.nav.go(0, { by: by || 'key' });
      }
      return FUN.nav.go(current + 1, { by: by || 'key' });
    },
    prev: function (by) { return FUN.nav.go(Math.max(0, current - 1), { by: by || 'key' }); },
    /* Un-hide a stop (universe 13) so it joins the list. */
    reveal: function (key) {
      var el = util.qs('[data-stop="' + key + '"]');
      if (!el) return false;
      if (el.hidden) { el.hidden = false; collect(); FUN.bus.emit('reveal', key); }
      return true;
    },
    refresh: function () { collect(); if (!frozen() && !aim) setCurrent(measure()); }
  };

  /* A held key presses a control once. Without this, holding Enter on "Run all twelve" opens the
     trailer, focus moves to its Close button, the next repeat presses that, and round it goes. */
  doc.addEventListener('keydown', function (e) {
    if (!e.repeat || (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar')) return;
    var t = e.target;
    if (t && t.closest && t.closest('button, summary, a[href], [role="button"], [role="switch"]')) e.preventDefault();
  }, true);

  /* ---------- full-screen layers ----------
     var layer = FUN.layer.open({ name: 'launch', label: 'Launch him at the karak', onClose: fn });
     layer.el is an empty <div class="layer layer--launch" role="dialog">; fill it, then call layer.close().
     While it is open: the page behind is inert and cannot scroll, Tab stays inside, Esc closes it,
     the page's videos pause and the background rests. Focus goes back to whatever opened it. */
  FUN.layer = {
    current: null,
    isOpen: function () { return !!FUN.layer.current; },
    open: function (opts) {
      opts = opts || {};
      if (FUN.layer.current) FUN.layer.current.close();
      var opener = opts.opener || doc.activeElement;
      var el = util.el('div', {
        class: 'layer layer--' + opts.name + (opts.className ? ' ' + opts.className : ''),
        role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.label || opts.name, tabindex: '-1'
      });
      FUN.toast.clear();
      var hidden = [];
      util.qsa('body > *').forEach(function (n) {
        if (n.id === 'toasts' || n.id === 'live' || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
        hidden.push([n, n.getAttribute('aria-hidden'), n.hasAttribute('inert')]);
        n.setAttribute('aria-hidden', 'true');
        n.setAttribute('inert', '');
      });
      doc.body.appendChild(el);
      FUN.nav.settle();
      var unlockScroll = util.lockScroll(), untrap = util.trapFocus(el), closed = false;
      FUN.media.hold(el);
      FUN.rest('layer', true);
      function onKey(e) {
        if (e.key !== 'Escape' || opts.esc === false) return;
        e.preventDefault();
        e.stopPropagation();
        api.close();
      }
      doc.addEventListener('keydown', onKey, true);
      var api = {
        el: el,
        name: opts.name,
        close: function () {
          if (closed) return;
          closed = true;
          doc.removeEventListener('keydown', onKey, true);
          untrap();
          hidden.forEach(function (h) {
            if (h[1] == null) h[0].removeAttribute('aria-hidden'); else h[0].setAttribute('aria-hidden', h[1]);
            if (!h[2]) h[0].removeAttribute('inert');
          });
          unlockScroll();
          if (el.parentNode) el.parentNode.removeChild(el);
          FUN.layer.current = null;
          FUN.media.release();
          FUN.rest('layer', false);
          if (opener && opener.focus && doc.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) { opener.focus(); } }
          if (opts.onClose) { try { opts.onClose(); } catch (err) { if (window.console) console.error(err); } }
          FUN.bus.emit('layer', null);
        }
      };
      FUN.layer.current = api;
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-open'); }); });
      setTimeout(function () {
        if (closed) return;
        var first = opts.focus ? util.qs(opts.focus, el) : null;
        if (first && !first.getClientRects().length) first = null;   // not drawn yet (the trailer waiting for its stills)
        if (!first && el.contains(doc.activeElement)) return;        // the layer has put focus inside already: leave it
        try { (first || el).focus({ preventScroll: true }); } catch (e) { (first || el).focus(); }
      }, 40);
      FUN.bus.emit('layer', opts.name);
      return api;
    }
  };

  /* ---------- video: inline, looping, only the most visible clip plays ----------
     Every clip is meant to be heard. The browser decides when that is allowed:
       - no page may make sound before the visitor's first real tap, click or key press, and
         scrolling does not count. Until then a clip plays silent and shows "Tap for sound";
       - an iPhone gives sound one clip at a time: only a clip that was touched inside a tap may
         play with sound later, when the page scrolls to it. So every tap passes over all the
         clips (freeClip);
       - some phones (Low Power Mode, data saver) will not start a clip by themselves at all.
         That clip shows "Tap to play", and the next tap anywhere starts it.
     So the page always tries with sound first and carries on silent when the browser says no.
     The "Tap to start" card (welcome.js) is there to make that first tap happen before anything
     plays: the clips wait under it, and the tap that closes it frees every one of them.
     Each time a clip becomes the one on screen it starts again from the beginning. The mute key
     lasts for this visit only: a saved "sound off" would silence every later visit. */
  var vids = [], ratios = typeof WeakMap === 'function' ? new WeakMap() : null, io = null, held = null;
  var tapped = false;                                     // a real tap, click or key press has happened (a scroll is not one)
  function activated() {
    if (tapped) return true;
    var ua = navigator.userActivation;
    return !!(ua && ua.hasBeenActive);
  }
  function wantsSound() { return FUN.state.soundWanted !== false && activated(); }
  function wanted(v) { return !!v.__funWant && !held && !doc.hidden; }      // this clip is meant to be playing now
  function tell(v, on, blocked) { FUN.bus.emit('sound', { on: !!on, video: v || null, blocked: !!blocked }); }
  /* the browser will not give this clip its sound yet: it carries on silent and asks for a tap */
  function silence(v) {
    v.__funFree = 0;                                      // the next tap frees it again
    v.muted = true;
    tell(v, false, true);
  }
  function safePlay(v) {
    var p;
    try { p = v.play(); } catch (e) { p = null; }
    if (p && p.catch) p.catch(function () {
      if (!wanted(v) || !v.paused) return;                // we stopped it ourselves, or a later try got it going
      if (!v.muted) { silence(v); safePlay(v); return; }  // refused with sound: once more without
      v.__funStuck = true;                                // refused even silent: the clip shows "Tap to play"
      tell(v, false, true);
    });
  }
  /* the browser paused a clip that is meant to be playing (an iPhone does it to a clip that was
     given sound outside a tap): carry on silent. After three tries it is left for a tap. */
  function onPause(v) {
    if (!wanted(v)) return;                               // we paused it ourselves
    setTimeout(function () {
      if (!wanted(v) || !v.paused || v.__funStuck) return;
      v.__funTries = (v.__funTries || 0) + 1;
      if (v.__funTries > 3) { v.__funStuck = true; tell(v, false, true); return; }
      if (!v.muted) silence(v);
      safePlay(v);
    }, 150);
  }
  /* bring one clip in: from the start, with sound unless the visitor turned sound off */
  function arrive(v) {
    if (v.__funStopped) return;
    v.__funWant = true;
    v.__funStuck = false;
    v.__funTries = 0;
    try { if (v.currentTime > 0.05) v.currentTime = 0; } catch (e) { /* not loaded yet */ }
    v.muted = FUN.state.soundWanted === false;
    safePlay(v);
  }
  function letGo(v) {
    v.__funWant = false;
    if (!v.paused) v.pause();
    v.muted = true;
  }
  function pick() {
    if (held) return;                                     // a full-screen layer has taken over playback
    var best = null, bestR = 0.55, now = Date.now(), coming = null;
    vids.forEach(function (v) {
      var r = ratios ? (ratios.get(v) || 0) : 0;
      if (r > bestR) { bestR = r; best = v; }
      if (v.__funArriving && now - v.__funArriving < 2000) coming = v;
    });
    vids.forEach(function (v) {
      if (v === best) {
        if (doc.hidden) { if (!v.paused) v.pause(); return; }   /* clips play in calm mode too: he wants them always on */
        /* not while a tap is sending the page to another clip (this one is being left), and not a
           clip the browser refused to start: that one waits for a tap */
        if (v.paused && !v.__funStopped && !v.__funStuck && (!coming || coming === v)) arrive(v);
      } else if (v === coming) {
        /* a tap just sent the page here: it is still scrolling into view, so let it play on */
      } else {
        letGo(v);
        v.__funStopped = false;
        v.__funManual = false;
        v.__funArriving = 0;
        v.__funStuck = false;
      }
    });
    var changed = FUN.media.best !== best;
    if (changed) FUN.media.best = best;
    if (changed) FUN.bus.emit('video', best);
  }
  FUN.state.soundWanted = true;                           // every visit starts with sound wanted
  FUN.store.remove('sound');                              // an older version kept "sound off" for good: forget it

  /* ----- a real tap, click or key press: the moment the browser lets sound through ----- */
  var CONTROL = 'a[href], button, input, select, textarea, summary, label, video, .frame--video, [role="button"], [role="switch"], [contenteditable]';
  function onControl(e) { var t = e && e.target; return !!(t && t.closest && t.closest(CONTROL)); }
  /* does the browser count this event as the visitor acting? A click made by a script is not, and
     neither is a key it ignores (Esc, a key held down). */
  function real(e) {
    if (e && e.isTrusted === false) return false;
    var ua = navigator.userActivation;
    return !ua || ua.isActive;
  }
  /* a clip that was touched inside a tap may play with sound from then on (what an iPhone asks for).
     __funFree: 0 not yet, 1 touched at a finger lifting or a key press, 2 touched at a click. A click
     is the surest tap there is, so a clip first touched at one of the others is touched once more
     at the first click. */
  function freeClip(v, sure) {
    var level = sure ? 2 : 1;
    if (!v.paused || (v.__funFree || 0) >= level) return; // a playing clip is looked after by wake()
    v.__funFree = level;
    if (!v.muted) return;
    try { v.muted = false; v.muted = true; } catch (e) { /* fine */ }
  }
  function freeAll(sure) {
    tapped = true;
    if (!FUN.welcome.open()) touched = true;              // the visitor has taken over (FUN.nav.arrive); the tap on the start card is not that
    vids.forEach(function (v) { freeClip(v, sure); });
    FUN.bus.emit('gesture', !!sure);                      // the see-through clips take the same chance (underside.js)
  }
  /* the clip on screen gets its sound, or starts if the browser had refused to start it */
  function wake() {
    if (held || doc.hidden || aim) return;                // a layer is open, or the page is on its way somewhere else
    var v = FUN.media.best;
    if (!v || !v.__funWant) return;                       // none on screen, or the visitor paused it, or it is being left
    var on = FUN.state.soundWanted !== false;
    if (v.paused) {
      v.__funStuck = false;
      v.__funTries = 0;
      v.__funFree = 2;
      v.muted = !on;
      safePlay(v);
      tell(v, on);
    } else if (v.muted && on) {
      v.__funTries = 0;
      v.__funFree = 2;
      v.muted = false;
      tell(v, true);
    }
  }
  /* a finger that moved was a scroll, and one that stayed down was a long press: phones give no
     sound for either, only for a tap */
  var tapX = 0, tapY = 0, tapAt = 0, tapOk = false;
  doc.addEventListener('touchstart', function (e) {
    var t = e.touches;
    tapOk = !!t && t.length === 1;
    if (tapOk) { tapX = t[0].clientX; tapY = t[0].clientY; tapAt = Date.now(); }
  }, { capture: true, passive: true });
  doc.addEventListener('touchmove', function (e) {
    var t = e.touches && e.touches[0];
    if (!t || Math.abs(t.clientX - tapX) > 10 || Math.abs(t.clientY - tapY) > 10) tapOk = false;
  }, { capture: true, passive: true });
  doc.addEventListener('touchcancel', function () { tapOk = false; }, { capture: true, passive: true });
  doc.addEventListener('touchend', function (e) {
    var ok = tapOk && !(e.touches && e.touches.length) && Date.now() - tapAt < 700 && e.isTrusted !== false;
    tapOk = false;
    /* the browser says there was a tap before, and that this is not one: believe it */
    var ua = navigator.userActivation;
    if (!ok || (ua && !ua.isActive && ua.hasBeenActive)) return;
    freeAll();
    if (!onControl(e)) wake();                            // a key, a link or the clip itself acts in its own click, which comes next
  }, { capture: true, passive: true });
  /* does this key press do its own work, which then gives the sound? Enter is the Next key (the next
     clip gets the sound), Space presses the key or clip that has focus, and M is the mute key while
     the clip on screen has focus (media.js). Any other key wakes the clip on screen, also while a
     key has focus: after the start card the Next key has it. */
  function ownKey(e) {
    var k = e.key, t = e.target;
    if (k === 'Enter') return true;
    if (k === ' ' || k === 'Spacebar') return onControl(e);
    if (k !== 'm' && k !== 'M') return false;
    var v = FUN.media.best, f = v && v.closest ? v.closest('.frame') : null;
    return !!(f && t && f.contains(t));
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || !real(e)) return;
    freeAll();
    if (!ownKey(e)) wake();
  }, true);
  doc.addEventListener('click', function (e) { if (e.isTrusted !== false) freeAll(true); }, true);
  /* after the click has done its own work (the mute key, a pause, the Next key): if a clip is still
     on screen and silent, this click gives it its sound too */
  doc.addEventListener('click', function (e) { if (e.isTrusted !== false) wake(); });

  FUN.media = {
    best: null,
    /* Register a <video muted playsinline loop preload="none">; it plays while it is the most visible one. */
    watch: function (video) {
      if (vids.indexOf(video) !== -1) return;
      video.muted = true;
      video.loop = true;
      video.setAttribute('playsinline', '');
      video.addEventListener('pause', function () { onPause(video); });
      video.addEventListener('playing', function () { video.__funStuck = false; });
      vids.push(video);
      if (!io && 'IntersectionObserver' in window) {
        io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (ratios) ratios.set(en.target, en.isIntersecting ? en.intersectionRatio : 0); });
          pick();
        }, { threshold: [0, 0.25, 0.55, 0.75, 1] });
      }
      if (io) io.observe(video);
    },
    unwatch: function (video) {
      vids = vids.filter(function (v) { return v !== video; });
      if (io) io.unobserve(video);
      video.__funWant = false;
      try { video.pause(); } catch (e) { /* not playing */ }
    },
    /* A full-screen layer pauses the page's clips (and may play its own). */
    hold: function (owner) {
      held = owner || true;
      vids.forEach(function (v) { if (!v.paused) v.pause(); v.muted = true; v.__funManual = false; });
    },
    release: function () { held = null; pick(); },
    play: safePlay,
    /* Called inside the tap that sends the page to this clip, so the browser lets it play with sound. */
    arrive: function (video) {
      if (!video || held || vids.indexOf(video) === -1) return;
      tapped = true;
      vids.forEach(function (v) { if (v !== video) letGo(v); });
      video.__funStopped = false;
      video.__funArriving = Date.now();
      video.__funFree = 2;
      arrive(video);
      setTimeout(pick, 2100);                             // once it has had time to arrive, the usual rule decides again
    },
    /* The visitor tapped the clip to pause it, or to play it again. */
    stop: function (video) {
      video.__funStopped = true;
      video.__funManual = false;
      video.__funWant = false;
      try { video.pause(); } catch (e) { /* fine */ }
    },
    start: function (video) {
      video.__funStopped = false;
      video.__funManual = true;
      video.__funWant = true;
      video.__funStuck = false;
      video.__funTries = 0;
      video.__funFree = 2;
      video.muted = FUN.state.soundWanted === false;
      safePlay(video);
    },
    /* The sound key: on or off for every clip, until the visitor changes it or leaves. Called inside a tap. */
    setSound: function (video, on) {
      on = !!on;
      tapped = true;
      FUN.state.soundWanted = on;
      vids.forEach(function (v) { if (v !== video) v.muted = true; });
      if (video) {
        video.muted = !on;
        if (on) { video.__funFree = 2; video.__funTries = 0; }
        if (video.paused && !video.__funStopped) { video.__funWant = true; video.__funStuck = false; safePlay(video); }
      }
      tell(video, on);
    },
    soundAllowed: wantsSound,
    list: function () { return vids.slice(); },
    refresh: pick
  };
  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden) vids.forEach(function (v) { if (!v.paused) v.pause(); v.__funManual = false; }); else pick();
  });
  FUN.bus.on('calm', function () { pick(); });

  /* ---------- address-bar hash: #09 opens universe nine ---------- */
  FUN.route = {
    current: function () {
      var h = '';
      try { h = decodeURIComponent((location.hash || '').replace(/^#/, '')); } catch (e) { h = ''; }
      if (!h) return null;
      var list = FUN.data.universes;
      for (var i = 0; i < list.length; i++) if (list[i].slug === h || list[i].id === h) return list[i];
      return null;
    },
    set: function (u) {
      var target = u ? '#' + u.slug : location.pathname + location.search;
      if ((u ? '#' + u.slug : '') === (location.hash || '')) return;
      try { history.replaceState(history.state, '', target); } catch (e) { /* file:// in some browsers */ }
    }
  };
})();
