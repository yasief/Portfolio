/* underside.js
   The "About me" card near the end of the page.
     Wave           he sits on the card's top edge, sips his karak and waves. The clip has no
                    background: assets/video/me-wave.mp4 holds the picture in its top half and a
                    black-and-white cut-out mask in its bottom half, and a small WebGL canvas puts
                    the two together (this works in every browser, iPhones included). It plays,
                    looping, while the card is on screen (calm mode too). Without WebGL, or before the
                    clip is ready, the still picture under it shows instead. */
(function () {
  'use strict';
  var FUN = (window.FUN = window.FUN || {});
  var doc = document;

  FUN.modules = FUN.modules || {};

  /* ---------- the wave: a looping clip with a see-through background ---------- */
  var VERT = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*0.5+0.5,0.5-p.y*0.5);gl_Position=vec4(p,0.0,1.0);}';
  var FRAG = 'precision mediump float;varying vec2 uv;uniform sampler2D t;void main(){' +
    'vec3 c=texture2D(t,vec2(uv.x,uv.y*0.5)).rgb;' +
    'float a=texture2D(t,vec2(uv.x,0.5+uv.y*0.5)).g;' +
    'a=clamp((a-0.04)/0.92,0.0,1.0);' +
    'gl_FragColor=vec4(c*a,a);}';

  /* every [data-wave] box gets one: the About me card (sip and wave) and the end card (sip and cheers) */
  function initWave() {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-wave]'), startWave);
  }
  function startWave(box) {
    var src = box.getAttribute('data-wave');
    var canvas = null, gl = null, tex = null, video = null, inView = false, ready = false, raf = 0, broken = false, freed = 0, covered = false;

    /* the source clip: made when the box first comes near the screen, or at the visitor's first tap */
    function makeVideo() {
      if (video) return;
      video = doc.createElement('video');
      video.muted = true;
      video.loop = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('preload', 'none');
      video.setAttribute('aria-hidden', 'true');
      video.src = src;
      video.setAttribute('tabindex', '-1');
      video.className = 'underside__src';
      video.addEventListener('error', function () { broken = true; stop(); });
      /* phones (iPhones above all) pause a muted clip that is not in the page or not on screen, so the
         source clip sits inside the box, under the canvas, all but invisible; if the phone pauses it
         anyway while it should run, it is started again */
      video.addEventListener('pause', function () { if (running()) setTimeout(go, 60); });
      box.insertBefore(video, canvas && canvas.parentNode === box ? canvas : null);
    }

    function setup() {
      canvas = doc.createElement('canvas');
      canvas.className = 'underside__wave';  /* shared look for both boxes */
      canvas.setAttribute('aria-hidden', 'true');
      try { gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); } catch (e) { gl = null; }
      if (!gl) return false;
      function shader(type, code) {
        var s = gl.createShader(type);
        gl.shaderSource(s, code);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      }
      var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return false;
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.clearColor(0, 0, 0, 0);

      makeVideo();
      box.appendChild(canvas);
      return true;
    }

    function draw() {
      raf = 0;
      if (!video || video.readyState < 2) { if (running()) raf = requestAnimationFrame(draw); return; }
      var w = video.videoWidth, h = video.videoHeight / 2;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      } catch (e) { broken = true; stop(); return; }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!ready) { ready = true; box.classList.add('is-live'); }
      if (running()) raf = requestAnimationFrame(draw);
    }
    /* runs in calm mode too; rests under a full-screen layer and under the "Tap to start" card */
    function running() { return inView && !broken && !doc.hidden && !covered && !(FUN.welcome && FUN.welcome.open()); }
    function go() {
      if (!running()) { stop(); return; }
      if (!gl && !setup()) { broken = true; return; }
      var p;
      try { p = video.play(); } catch (e) { p = null; }
      if (p && p.catch) p.catch(function () { stop(); });   /* e.g. Low Power Mode: tried again on the next tap */
      if (!raf) raf = requestAnimationFrame(draw);
    }
    function stop() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (video && !video.paused) video.pause();
      if (!running()) box.classList.remove('is-live');
      ready = false;
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        go();
      }, { rootMargin: '25% 0px' }).observe(box);
    }
    FUN.bus.on('calm', go);
    FUN.bus.on('layer', function (name) { covered = !!name; if (covered) stop(); else go(); });
    FUN.bus.on('welcome', function () { go(); });   /* the start card has gone (this is still inside its tap) */
    doc.addEventListener('visibilitychange', go);
    /* A phone that will not start a clip by itself (Low Power Mode, data saver) lets one play once it
       was touched inside a real tap. core.js sends "gesture" from inside every tap, click and key
       press: the clip is made and touched then, even while the card is still further down the page,
       so it can start by itself when the page gets there. A click is the surest tap, so a clip first
       touched at a finger lifting or a key press is touched once more at the first click. */
    FUN.bus.on('gesture', function (sure) {
      if (broken) return;
      makeVideo();
      var level = sure ? 2 : 1;
      if (freed < level && video.paused) { try { video.muted = false; video.muted = true; } catch (e) { /* fine */ } }
      if (freed < level) freed = level;
      if (video.paused && running()) go();
    });
  }

  FUN.modules.underside = {
    init: function () {
      if (!FUN.data || !FUN.util) return;
      [initWave].forEach(function (start) {
        try { start(); } catch (err) { if (window.console) console.error('[press-enter] underside:', err); }
      });
    }
  };
})();
