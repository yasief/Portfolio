/* media.js
   The four video universes.
     playing      core.js (FUN.media) plays the clip on screen, looping, from the start each time it
                  arrives, with sound once the visitor has tapped anything on the page.
     sound key    one small round key at each clip's lower right: sound on or off for every clip,
                  for this visit. While sound is off it is a white "Sound on" pill.
     tap for sound  while a clip plays silent (browsers allow no sound before the visitor's first
                  tap), a big "Tap for sound" button sits in its middle; any tap on the page works.
                  If the browser would not start the clip at all, the button says "Tap to play".
     tap          a tap or click on the clip pauses it; another plays it again. A big play sign
                  shows while it is paused. Space or Enter does the same when the clip has focus.
     resting      the background stops drawing while a clip covers 70% of the screen, and on a phone
                  while the clip at the current stop plays (its ticket covers the rest).
     leaks        while a video universe is the current stop and its clip is playing, something
                  small from it shows just above the dock (helmet, penguins, bubbles, paper). */
(function () {
  'use strict';
  var FUN = window.FUN, util = FUN.util, doc = document;
  var COVER = 0.7;                 // share of the screen a clip must cover before the background rests
  var TYPING = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]), textarea, select, [contenteditable]:not([contenteditable=false])';
  var ICON_ON = '<svg class="snd__icon snd__icon--on" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9.5v5c0 .6.4 1 1 1h3l4.3 3.6c.7.5 1.7.1 1.7-.8V5.7c0-.9-1-1.3-1.7-.8L7 8.5H4c-.6 0-1 .4-1 1Z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICON_OFF = '<svg class="snd__icon snd__icon--off" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9.5v5c0 .6.4 1 1 1h3l4.3 3.6c.7.5 1.7.1 1.7-.8V5.7c0-.9-1-1.3-1.7-.8L7 8.5H4c-.6 0-1 .4-1 1Z"/><path d="m16.5 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICON_PLAY = '<svg width="34" height="38" viewBox="0 0 18 20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M2.4.5 17 9.1a1 1 0 0 1 0 1.8L2.4 19.5A1.6 1.6 0 0 1 0 18.1V1.9A1.6 1.6 0 0 1 2.4.5Z"/></svg>';

  FUN.modules.media = {
    init: function () {
      var videos = util.qsa('video[data-video]');
      if (!videos.length || !FUN.media) return;
      var copy = FUN.data.copy, items = [];

      /* ----- posters: the page arrives without them (data-poster); each clip's picture is fetched
         when the clip comes within a screen of view, so the first screen stays light ----- */
      var posterIo = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          posterIo.unobserve(en.target);
          givePoster(en.target);
        });
      }, { rootMargin: '100% 0px' }) : null;
      function givePoster(v) {
        var src = v.getAttribute('data-poster');
        if (src && v.getAttribute('poster') !== src) v.setAttribute('poster', src);
      }
      function itemOf(video) { for (var i = 0; i < items.length; i++) if (items[i].video === video) return items[i]; return null; }
      function setText(node, text) { if (node.textContent !== text) node.textContent = text; }
      function flag(node, name, on) { if (on) node.classList.add(name); else node.classList.remove(name); }
      function isPlaying(v) { return !v.paused && !v.ended; }

      /* ----- the keys follow the clip ----- */
      function render(it) {
        var v = it.video, playing = isPlaying(v), sound = !v.muted;
        var off = FUN.state.soundWanted === false;          // the visitor turned sound off for this visit
        /* the browser would not start this clip at all (Low Power Mode, data saver): a tap plays it */
        var stuck = !playing && !!v.__funStuck && !v.__funStopped && FUN.media.best === v;
        flag(it.frame, 'is-playing', playing);
        flag(it.frame, 'is-sound', sound);
        flag(it.frame, 'is-paused', !playing && !!it.started && !stuck);
        /* the big button in the middle of the clip: "Tap for sound" while the browser holds the
           sound back (every page is silent until its first tap), "Tap to play" when it is stuck */
        flag(it.frame, 'is-silent', stuck || (playing && !sound && !off));
        setText(it.tapText, stuck ? copy.playTap : copy.soundTap);
        /* sound turned off by the visitor: the small key becomes a clear white "Sound on" pill */
        flag(it.snd, 'is-ask', playing && !sound && off);
        setText(it.sndText, sound ? copy.soundOff : off ? copy.soundOn : copy.soundTap);
      }
      function renderAll() { items.forEach(render); }

      function togglePlay(video) {
        if (FUN.layer.isOpen()) return;
        /* a tap on a clip the browser is keeping silent turns its sound on; it does not pause it as well */
        if (isPlaying(video) && video.muted && FUN.state.soundWanted !== false) { FUN.media.setSound(video, true); return; }
        if (isPlaying(video)) FUN.media.stop(video); else FUN.media.start(video);
      }
      function toggleSound(video) {
        if (FUN.layer.isOpen()) return;
        FUN.media.setSound(video, video.muted);
      }

      /* ----- build the sound key and the play sign on each clip ----- */
      videos.forEach(function (video) {
        var frame = video.closest ? video.closest('.frame') : video.parentNode;
        if (!frame) return;
        var art = frame.closest ? frame.closest('[data-u]') : null;
        var u = art ? FUN.byId(art.getAttribute('data-u')) : null;
        var title = (u && u.title) || (video.getAttribute('aria-label') || '').replace(/^Video:\s*/i, '');

        /* the browser's controls are only for visitors with scripts off */
        video.removeAttribute('controls');
        video.controls = false;
        video.loop = true;
        video.setAttribute('preload', 'none');
        video.setAttribute('tabindex', '0');
        video.setAttribute('aria-label', 'Video: ' + title + '. Press to pause or play.');

        var sndText = util.el('span', { class: 'snd__text', text: copy.soundOn });
        var snd = util.el('button', { class: 'snd', type: 'button' }, [
          util.el('span', { class: 'snd__icons', html: ICON_ON + ICON_OFF }),
          sndText,
          title ? util.el('span', { class: 'sr-only', text: ': ' + title }) : null
        ]);
        var sign = util.el('span', { class: 'frame__playsign', 'aria-hidden': 'true', html: ICON_PLAY });
        var tapText = util.el('span', { text: copy.soundTap });
        var tap = util.el('button', { class: 'frame__soundtap', type: 'button' }, [
          util.el('span', { class: 'frame__soundtap-icon', html: ICON_ON }),
          tapText,
          title ? util.el('span', { class: 'sr-only', text: ': ' + title }) : null
        ]);
        var it = { video: video, frame: frame, universe: u, snd: snd, sndText: sndText, tapText: tapText, started: false };

        snd.addEventListener('click', function () { toggleSound(video); });
        video.addEventListener('click', function () { togglePlay(video); });
        video.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          togglePlay(video);
        });
        sign.addEventListener('click', function () { togglePlay(video); });
        tap.addEventListener('click', function (e) {
          e.stopPropagation();
          if (FUN.layer.isOpen()) return;
          if (video.paused) FUN.media.start(video);
          FUN.media.setSound(video, true);
        });
        ['play', 'playing', 'pause', 'ended', 'emptied', 'volumechange'].forEach(function (type) {
          video.addEventListener(type, function () { if (type === 'playing') it.started = true; render(it); syncLeak(); });
        });

        frame.classList.add('frame--video');
        frame.appendChild(sign);
        frame.appendChild(tap);
        frame.appendChild(snd);
        items.push(it);
        if (posterIo) posterIo.observe(video); else givePoster(video);
        FUN.media.watch(video);
        render(it);
      });
      if (!items.length) return;

      FUN.bus.on('video', function () { renderAll(); syncLeak(); });
      FUN.bus.on('sound', renderAll);
      FUN.bus.on('calm', function () { renderAll(); syncLeak(); });
      FUN.bus.on('layer', function () { renderAll(); syncLeak(); });
      doc.addEventListener('visibilitychange', function () { renderAll(); syncLeak(); });
      /* the first tap anywhere lets sound through: redraw the keys after it */
      ['pointerup', 'keyup'].forEach(function (type) { doc.addEventListener(type, function () { setTimeout(renderAll, 0); }, { passive: true }); });

      /* ----- M: sound on or off for the clip that is playing now ----- */
      doc.addEventListener('keydown', function (e) {
        if ((e.key !== 'm' && e.key !== 'M') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        if (FUN.layer.isOpen()) return;
        var t = e.target;
        if (t && t.closest && t.closest(TYPING)) return;
        var v = FUN.media.best, it = v ? itemOf(v) : null;
        if (!v || !it || !t || !it.frame.contains(t)) return;     // only while that clip or its key has focus (WCAG 2.1.4)
        toggleSound(v);
      });

      /* ----- the background rests while a clip covers most of the screen ----- */
      if ('IntersectionObserver' in window) {
        var steps = [], covering = [], i;
        for (i = 0; i <= 100; i++) steps.push(i / 100);
        var coverIo = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            var rb = en.rootBounds, r = en.intersectionRect;
            var screenArea = (rb ? rb.width : window.innerWidth) * (rb ? rb.height : window.innerHeight);
            var idx = -1;
            items.forEach(function (it, n) { if (it.frame === en.target) idx = n; });
            if (idx === -1) return;
            covering[idx] = !!(en.isIntersecting && screenArea && (r.width * r.height) / screenArea >= COVER);
          });
          FUN.rest('video', covering.indexOf(true) !== -1);
        }, { threshold: steps });
        items.forEach(function (it) { coverIo.observe(it.frame); });
      }

      /* ----- leaks: one small decoration above the dock while a video universe plays -----
         One fixed layer, at most six elements, CSS keyframes only (see media.css). */
      var leakEl = null, leakName = '', stopUniverse = null;
      function sticker(name, cls) {
        return util.el('img', { class: cls, src: 'assets/img/' + name + '-256.webp', alt: '', decoding: 'async', draggable: 'false' });
      }
      function spans(cls, n) {
        var out = [];
        while (n--) out.push(util.el('span', { class: cls }));
        return out;
      }
      var LEAKS = {
        helmet: function () { return [sticker('st-helmet', 'leak__helmet')]; },
        penguins: function () {
          return [util.el('div', { class: 'leak__march' }, [sticker('st-penguin', 'leak__penguin'), sticker('st-penguin', 'leak__penguin'), sticker('st-penguin', 'leak__penguin')])];
        },
        bubbles: function () { return spans('leak__bubble', 6); },
        paper: function () { return spans('leak__sheet', 4); }
      };
      function hideLeak() {
        if (leakEl && leakEl.parentNode) leakEl.parentNode.removeChild(leakEl);
        leakEl = null;
        leakName = '';
      }
      function syncLeak() {
        var u = stopUniverse, v = u && u.kind === 'video' ? u.media : null;
        FUN.rest('clip', !!(v && isPlaying(v) && window.innerWidth < 600));
        var want = v && u.leak && LEAKS[u.leak] && isPlaying(v) && !FUN.calm.on && !doc.hidden && !FUN.layer.isOpen() && doc.getElementById('dock') ? u.leak : '';
        if (want === leakName) return;
        hideLeak();
        if (!want) return;
        leakName = want;
        leakEl = util.el('div', { class: 'leak leak--' + want, 'aria-hidden': 'true' }, LEAKS[want]());
        doc.body.appendChild(leakEl);
      }
      FUN.bus.on('stop', function (stop) { stopUniverse = stop ? stop.universe : null; syncLeak(); });
      window.addEventListener('resize', util.debounce(syncLeak, 200), { passive: true });
      var now = FUN.nav && FUN.nav.current ? FUN.nav.current() : null;
      stopUniverse = now ? now.universe : null;
      syncLeak();
    }
  };
})();
