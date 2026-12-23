/* Service worker — Mohamed Yasief portfolio PWA (also covers the fun page in /Instagram/).
 * Freshness-first by design, so a deploy shows on the very next load:
 *   - this site's pages, scripts and styles -> network-first, and the browser is made to
 *     ask the server whether its copy is still current (see fromNetwork below); the cached
 *     copy is used only when offline or when the network is slow
 *   - other GET requests (pictures, fonts, CDN files) -> stale-while-revalidate
 * Bump CACHE_VERSION on any breaking change to purge every old cache.       */
const CACHE_VERSION = 'v15-2026-12-23';
const CACHE = 'yasief-' + CACHE_VERSION;

// Only this site's own files and a short list of static CDNs are cached. Everything
// else (Firestore, the GitHub API, analytics, video embeds) goes straight to the
// network: live data must never be served stale, and caching it would grow the
// cache without limit.
const STATIC_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com', 'cdn.jsdelivr.net', 'www.gstatic.com'];

// App shell — enough to paint an offline-usable page.
const CORE = [
  './',
  './index.html',
  './css/style.css',
  './css/chatbot.css',
  './js/script.js',
  './manifest.webmanifest',
  './assets/icons/icon-192.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // Individual failures must not abort the whole install.
      // 'reload' skips the browser's own stored copies, which may be days old (see below).
      .then((cache) => Promise.allSettled(CORE.map((u) => cache.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('yasief-') && k !== CACHE)
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Let the page trigger an immediate update ("New version ready → reload").
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function isHtmlNavigation(req) {
  return req.mode === 'navigate' ||
    (req.method === 'GET' && (req.headers.get('accept') || '').includes('text/html'));
}

// Hosts let browsers reuse stored files without asking: Hostinger says 7 days for scripts
// and styles and gives pages no rule at all (browsers then guess), GitHub Pages says 10
// minutes for everything. For this site's own pages, scripts and styles the browser is
// therefore told to check with the server every time ('no-cache'). An unchanged file costs
// only a small "not modified" answer; a changed one arrives at once.
const CODE_FILE = /\.(?:html?|m?js|css|json|webmanifest)$/i;
const CODE_KINDS = ['document', 'script', 'style', 'manifest'];
function isSiteCode(req, url) {
  return url.origin === self.location.origin &&
    (req.mode === 'navigate' || CODE_KINDS.includes(req.destination) || CODE_FILE.test(url.pathname));
}
function fromNetwork(req, url) {
  return isSiteCode(req, url) ? fetch(req, { cache: 'no-cache' }) : fetch(req);
}

// A tab also keeps the files it has loaded in memory and reuses them on its next page load
// for as long as the host said they stay good, without asking anyone, this worker included.
// So what is handed to the page is marked "check before reuse": the tab then asks again on
// every page load and gets either a short "not modified" or the new file.
function checkBeforeReuse(res) {
  if (!res || res.status !== 200 || res.type === 'opaque') return res;
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-cache');
  headers.delete('Expires');
  return new Response(res.body, { status: 200, statusText: res.statusText, headers });
}

// Network-first, for pages, scripts and styles. If the network has not answered within
// NET_WAIT ms and a cached copy exists, that copy is shown and the answer, when it comes,
// refreshes the cache. Offline: the cached copy, then for a page the app shell.
const NET_WAIT = 3000;
const SHELL_PATH = new URL('./', self.location).pathname; // "/" on the domain, "/Portfolio/" on GitHub Pages
async function networkFirst(event, req, url) {
  const cache = await caches.open(CACHE);
  const network = fromNetwork(req, url).then((res) => {
    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
    return checkBeforeReuse(res);
  });
  event.waitUntil(network.then(() => {}, () => {}));
  const cached = await cache.match(req);
  try {
    if (!cached) return await network;
    return await Promise.race([
      network,
      new Promise((_, reject) => setTimeout(() => reject(new Error('slow network')), NET_WAIT))
    ]);
  } catch (_) {
    // Offline or too slow: the stored copy, or one stored under another ?v= number.
    const stored = cached || (await cache.match(req, { ignoreSearch: true }));
    if (stored) return checkBeforeReuse(stored);
    if (isHtmlNavigation(req)) {
      // The portfolio's page may stand in for itself, never for another page (the fun page).
      const isShell = url.pathname === SHELL_PATH || url.pathname === SHELL_PATH + 'index.html';
      return checkBeforeReuse(isShell && (await cache.match('./index.html'))) ||
        new Response('<h1>Offline</h1><p>Reconnect to load the latest.</p>',
          { headers: { 'Content-Type': 'text/html' }, status: 503 });
    }
    return Response.error();
  }
}

// Stale-while-revalidate: serve cache instantly, refresh it in the background.
async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const network = fetch(req)
    .then((res) => {
      // Cache OK same-origin responses and opaque cross-origin (fonts/CDN).
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  return cached || network || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                    // never touch POST/PUT (EmailJS, Firebase)
  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return; // skip chrome-extension:, etc.
  if (url.origin !== self.location.origin && !STATIC_HOSTS.includes(url.hostname)) return; // live data: network only
  // Media is fetched in byte ranges (206 responses), which the Cache API cannot store and
  // Safari will not accept back as a full file — leave video and audio to the browser.
  if (req.headers.has('range') || req.destination === 'video' || req.destination === 'audio') return;

  if (isHtmlNavigation(req) || isSiteCode(req, url)) {
    event.respondWith(networkFirst(event, req, url));
  } else {
    event.respondWith(staleWhileRevalidate(req));
  }
});
