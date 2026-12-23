/* gradient.js
   One small WebGL background: milk stirred into tea, re-inked with each universe's colours.
   Classic script, no libraries. It draws at a low, fixed pixel budget, runs at about 30 frames a
   second, stops when the tab is hidden or the page asks it to sleep, and shows one still frame when
   the visitor prefers reduced motion. If WebGL is missing, the CSS gradient under the canvas stays.

   FUN.gradient.init(canvas)             start (safe to call once)
   FUN.gradient.setPalette([4 hex], ms)  morph to four colours: base, body, accent, thread
   FUN.gradient.stir(amount)             a short burst of extra movement (0..1)
   FUN.gradient.setEnergy(amount)        a held level of extra movement (0..1)
   FUN.gradient.sleep(bool)              stop or resume drawing (used under full-screen video)
   FUN.gradient.setCalm(bool)            still frame on or off (follows the reduced-motion setting)

   To swap in an AnimatedWebs Gradient Studio export instead: remove this file's script tag, paste the
   studio's "Copy HTML embed" canvas and script in place of <canvas id="bg-canvas">, and keep the
   .bg wrapper so the CSS fallback and the layering stay the same. */
(function () {
  'use strict';
  var FUN = (window.FUN = window.FUN || {});

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uTime;uniform float uEnergy;uniform vec2 uPointer;',
    'uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x),u.y);}',
    'float fbm(vec2 p){float v=0.0;float a=0.5;mat2 m=mat2(0.8,0.6,-0.6,0.8);',
    ' for(int i=0;i<4;i++){v+=a*noise(p);p=m*p*2.03+11.7;a*=0.5;}return v;}',
    'void main(){',
    ' vec2 p=(gl_FragCoord.xy-0.5*uRes)/min(uRes.x,uRes.y);',
    ' float t=uTime;',
    ' vec2 d=p-uPointer;float near=exp(-dot(d,d)*2.6);',
    ' p+=near*0.16*(1.0+uEnergy)*vec2(-d.y,d.x);',
    ' vec2 q=vec2(fbm(p*1.15+vec2(0.0,t*0.11)),fbm(p*1.15+vec2(5.2,-t*0.09)));',
    ' vec2 r=vec2(fbm(p*1.05+2.9*q+vec2(1.7,9.2)+t*0.07),fbm(p*1.05+2.9*q+vec2(8.3,2.8)-t*0.06));',
    ' float f=fbm(p*0.95+2.4*r);',
    ' float streak=fbm(vec2(f*3.2+r.x*2.0,r.y*3.0-q.x*2.0)+t*0.03);',
    ' vec3 col=mix(uC0,uC1,smoothstep(0.22,0.74,f));',
    ' col=mix(col,uC2,smoothstep(0.38,0.92,length(q))*0.78);',
    ' col=mix(col,uC0,smoothstep(0.52,0.78,streak)*0.55);',
    ' col=mix(col,uC3,smoothstep(0.60,0.98,r.x*r.y*2.6+f*0.35)*0.62);',
    ' col+=(hash(gl_FragCoord.xy+fract(t)*61.0)-0.5)*0.012;',
    ' gl_FragColor=vec4(col,1.0);',
    '}'
  ].join('\n');

  var PIXEL_BUDGET = 230000;   // drawn pixels, whatever the screen size
  var FRAME_MS = 31;           // about 30 frames a second

  var canvas = null, gl = null, prog = null, uni = {}, buf = null;
  var cur = [[1, 0.957, 0.878], [0.788, 0.541, 0.294], [1, 0.69, 0], [0.353, 0.18, 0.078]];
  var from = null, to = null, morphStart = 0, morphDur = 0;
  var energyHeld = 0, energyBurst = 0, energyNow = 0;
  var pointer = [0, 0], pointerTarget = [0, 0];
  var clock = 0, lastFrame = 0, raf = 0;
  var asleep = false, calm = false, lost = false, started = false, visible = true;

  function hexToRgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [1, 1, 1];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error(log || 'shader failed');
    }
    return s;
  }

  function setup() {
    var opts = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
      preserveDrawingBuffer: false };
    gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    if (!gl) return false;
    var frag = FRAG;
    var hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!hp || !hp.precision) frag = frag.replace('precision highp float;', 'precision mediump float;');
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link failed');
    gl.useProgram(prog);
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uRes', 'uTime', 'uEnergy', 'uPointer', 'uC0', 'uC1', 'uC2', 'uC3'].forEach(function (n) {
      uni[n] = gl.getUniformLocation(prog, n);
    });
    return true;
  }

  function resize() {
    if (!canvas || !gl) return;
    var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    var scale = Math.sqrt(PIXEL_BUDGET / Math.max(1, w * h));
    scale = Math.max(0.2, Math.min(1, scale));
    var pw = Math.max(2, Math.round(w * scale)), ph = Math.max(2, Math.round(h * scale));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
      gl.viewport(0, 0, pw, ph);
    }
  }

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function stepMorph(now) {
    if (!to) return false;
    var k = morphDur <= 0 ? 1 : Math.min(1, (now - morphStart) / morphDur);
    var e = ease(k);
    for (var i = 0; i < 4; i++) for (var c = 0; c < 3; c++) cur[i][c] = from[i][c] + (to[i][c] - from[i][c]) * e;
    if (k >= 1) { to = null; from = null; }
    return true;
  }

  function draw() {
    if (!gl || lost) return;
    gl.uniform2f(uni.uRes, canvas.width, canvas.height);
    gl.uniform1f(uni.uTime, clock);
    gl.uniform1f(uni.uEnergy, energyNow);
    gl.uniform2f(uni.uPointer, pointer[0], pointer[1]);
    gl.uniform3f(uni.uC0, cur[0][0], cur[0][1], cur[0][2]);
    gl.uniform3f(uni.uC1, cur[1][0], cur[1][1], cur[1][2]);
    gl.uniform3f(uni.uC2, cur[2][0], cur[2][1], cur[2][2]);
    gl.uniform3f(uni.uC3, cur[3][0], cur[3][1], cur[3][2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(now) {
    raf = 0;
    if (!shouldRun()) return;
    raf = requestAnimationFrame(frame);
    var dt = now - lastFrame;
    if (dt < FRAME_MS) return;
    if (dt > 250) dt = FRAME_MS;
    lastFrame = now;
    stepMorph(now);
    energyBurst *= Math.pow(0.5, dt / 520);
    if (energyBurst < 0.002) energyBurst = 0;
    var target = Math.min(1.5, energyHeld + energyBurst);
    energyNow += (target - energyNow) * Math.min(1, dt / 180);
    pointer[0] += (pointerTarget[0] - pointer[0]) * Math.min(1, dt / 260);
    pointer[1] += (pointerTarget[1] - pointer[1]) * Math.min(1, dt / 260);
    clock += (dt / 1000) * (1 + energyNow * 5.5);
    draw();
  }

  function shouldRun() { return started && gl && !lost && !asleep && !calm && visible && !document.hidden; }

  function kick() {
    if (!started || !gl || lost) return;
    if (shouldRun()) {
      if (!raf) { lastFrame = performance.now() - FRAME_MS; raf = requestAnimationFrame(frame); }
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  /* One still frame: used in calm mode and whenever the palette changes while not running. */
  function still() {
    if (!gl || lost) return;
    if (to) { cur = to.map(function (c) { return c.slice(); }); to = null; from = null; }
    energyNow = 0;
    resize();
    draw();
  }

  function setCssFallback(hexes) {
    var s = document.documentElement.style;
    for (var i = 0; i < 4; i++) s.setProperty('--g' + i, hexes[i]);
  }

  var api = {
    ready: false,
    init: function (el) {
      if (started) return api.ready;
      canvas = el || document.getElementById('bg-canvas');
      if (!canvas || !canvas.getContext) return false;
      try {
        if (!setup()) return false;
      } catch (err) {
        gl = null;
        return false;
      }
      started = true;
      api.ready = true;
      var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      if (mq && mq.matches && !api.calmLocked) calm = true;   // a visitor's own choice (core.js) wins
      if (mq) {
        var onMq = function (e) { if (!api.calmLocked) api.setCalm(e.matches); };
        if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);
      }
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; kick(); }, false);
      canvas.addEventListener('webglcontextrestored', function () {
        lost = false;
        try { setup(); resize(); calm ? still() : kick(); } catch (err) { lost = true; }
      }, false);
      var pending = 0;
      window.addEventListener('resize', function () {
        if (pending) return;
        /* a new canvas size clears it to black, so it is redrawn in the same frame, running or not */
        pending = requestAnimationFrame(function () { pending = 0; resize(); draw(); });
      }, { passive: true });
      document.addEventListener('visibilitychange', kick, false);
      window.addEventListener('pointermove', function (e) {
        var w = window.innerWidth, h = window.innerHeight, m = Math.min(w, h) || 1;
        pointerTarget[0] = (e.clientX - w / 2) / m;
        pointerTarget[1] = (h / 2 - e.clientY) / m;
      }, { passive: true });
      resize();
      draw();
      canvas.classList.add('is-live');
      kick();
      return true;
    },
    setPalette: function (hexes, ms) {
      if (!hexes || hexes.length < 4) return;
      setCssFallback(hexes);
      var next = hexes.slice(0, 4).map(hexToRgb);
      if (!started || !gl) { cur = next; return; }
      if (!shouldRun() || !ms) { to = next; still(); return; }
      from = cur.map(function (c) { return c.slice(); });
      to = next;
      morphStart = performance.now();
      morphDur = ms;
    },
    stir: function (amount) {
      energyBurst = Math.min(1.5, energyBurst + (amount == null ? 0.6 : amount));
      kick();
    },
    setEnergy: function (amount) { energyHeld = Math.max(0, Math.min(1, amount || 0)); kick(); },
    sleep: function (on) { asleep = !!on; if (asleep && to) still(); kick(); },   // a colour change under way ends on its new colours, never frozen part way
    setCalm: function (on) {
      calm = !!on;
      if (calm) { if (raf) { cancelAnimationFrame(raf); raf = 0; } still(); } else kick();
    },
    calmLocked: false,
    isRunning: function () { return !!raf; }
  };

  FUN.gradient = api;
})();
