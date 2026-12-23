/* debug.js
   Does nothing unless the address ends in ?debug. Then a small panel at the top of the screen shows,
   once a second, what each video on the page is doing, so a phone that will not play them can be
   checked by eye (a screenshot of the panel says why). Loaded first, so it can note every refused play(). */
(function () {
  'use strict';
  if (!/[?&]debug\b/.test(location.search)) return;
  var log = [];
  function note(t) { log.push(new Date().toTimeString().slice(0, 8) + ' ' + t); if (log.length > 6) log.shift(); }
  var play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    var v = this, p;
    try { p = play.apply(v, arguments); } catch (e) { note('play threw ' + e.name); throw e; }
    if (p && p.catch) p.catch(function (e) { note(name(v) + ' refused: ' + e.name); });
    return p;
  };
  function name(v) { return ((v.currentSrc || v.src || '').split('/').pop() || '?').replace('.mp4', ''); }
  window.addEventListener('error', function (e) { note('error: ' + (e.message || e.type)); });
  function row(v) {
    var r = v.getBoundingClientRect();
    return name(v) + ' ' + (v.paused ? 'PAUSED' : 'playing') + (v.muted ? ' muted' : ' sound') +
      ' rs' + v.readyState + ' ns' + v.networkState + (v.error ? ' ERR' + v.error.code : '') +
      ' t' + v.currentTime.toFixed(1) + (r.bottom > 0 && r.top < innerHeight ? ' onscreen' : '') +
      (v.__funWant ? ' want' : '') + (v.__funFree ? ' free' : '') + (v.__funStuck ? ' STUCK' : '');
  }
  function draw() {
    var box = document.getElementById('fun-debug');
    if (!box) {
      box = document.createElement('pre');
      box.id = 'fun-debug';
      box.style.cssText = 'position:fixed;z-index:99999;left:4px;right:4px;top:4px;margin:0;padding:6px 8px;' +
        'font:10px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;color:#0f0;background:rgba(0,0,0,.82);' +
        'border-radius:8px;pointer-events:none;max-height:45vh;overflow:hidden';
      document.body.appendChild(box);
    }
    var mq = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var act = navigator.userActivation ? (navigator.userActivation.hasBeenActive ? 'yes' : 'no') : 'n/a';
    var gl = 'n/a';
    try { var c = document.createElement('canvas'); gl = c.getContext('webgl') ? 'yes' : 'NO'; } catch (e) { gl = 'ERR'; }
    var lines = [
      navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 120),
      'reduce motion ' + (mq ? 'ON' : 'off') + ' | calm ' + (window.FUN && FUN.calm ? FUN.calm.on : '?') +
        ' | tapped ' + act + ' | webgl ' + gl + ' | saveData ' + !!(navigator.connection && navigator.connection.saveData) +
        ' | sound wanted ' + (window.FUN && FUN.state ? FUN.state.soundWanted : '?')
    ];
    Array.prototype.forEach.call(document.querySelectorAll('[data-wave]'), function (b) {
      lines.push('[' + (b.className.split(' ')[0]) + '] ' + (b.classList.contains('is-live') ? 'LIVE' : 'still'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) { lines.push(row(v)); });
    box.textContent = lines.concat(log).join('\n');
  }
  setInterval(function () { if (document.body) draw(); }, 1000);
})();
