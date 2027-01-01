// ── StudyBoard service worker ─────────────────────────────────
// Goal: the app shell (pages, CSS, JS, the Firebase SDK) keeps working with
// no connection. Actual DATA offline is handled by Firestore's own
// persistence — this file deliberately never touches Firestore traffic.
//
// The cache name carries the app version (the registration URL is
// sw.js?v=APP_VERSION), so publishing a new version installs a fresh worker
// and drops the old cache.
const VERSION = new URL(self.location).searchParams.get('v') || 'dev';
const CACHE = 'studyboard-' + VERSION;

// Same-origin shell. Missing entries must not break install, so they're
// added individually rather than via addAll().
const SHELL = [
  'index.html', 'dashboard.html', 'room.html', 'flashcards.html', 'quiz.html', 'milionar.html', 'blackjack.html', 'denni.html', 'spojovacka.html', 'sibenice.html', 'pravdalez.html', 'pexeso.html', 'osmismerka.html', 'krizovka.html',
  'css/style.css',
  'js/version.js', 'js/config.js', 'js/auth.js', 'js/dashboard.js', 'js/feedback.js', 'js/profile.js', 'js/bggen.js',
<<<<<<< HEAD
  'js/flashcards.js', 'js/quiz.js', 'js/learn.js', 'js/pomodoro.js', 'js/codehl.js', 'js/mcgame.js', 'js/wallet.js', 'js/blackjack.js', 'js/afk.js', 'js/sound.js', 'js/zombie-sprites.js', 'js/zombie-sprites-2.js', 'js/zombie-sprites-3.js', 'js/zombie-sprites-4.js', 'js/zombie-sprites-5.js', 'js/zombie-debug.js', 'js/zombie-tex.js', 'js/zombie-tex-2.js', 'js/zombie-icons.js', 'js/zombie-icons-2.js', 'obrana.html', 'js/td-data.js', 'js/td-engine.js', 'js/td-xtowers.js', 'js/td-xtowers-2.js', 'js/td-xtowers-3.js', 'js/td-xtowers-4.js', 'js/td-xtowers-5.js', 'js/td-render.js', 'js/td-net.js', 'js/td-coop.js', 'js/td-sprites-a.js', 'js/td-sprites-b.js', 'js/td-sprites-c.js', 'js/td-sprites-d.js', 'js/td-sprites-e.js', 'js/td-sprites-f.js', 'js/td-sprites-g.js', 'js/td-sprites-h.js', 'js/td-sprites-i.js', 'js/td-super-a.js', 'js/td-super-b.js', 'js/td-super-c.js', 'js/td-super-d.js', 'js/td-super-e.js', 'js/td-super-f.js', 'js/td-super-g.js', 'js/td-super-h.js', 'js/icons.js', 'js/phone.js', 'js/sbdecks.js', 'js/sim-own.js', 'js/practice.js', 'js/deckfilter.js', 'js/gfxpref.js', 'js/aibanner.js', 'js/kocka.js', 'js/banners.js', 'js/td-super-map.js', 'js/td-super-slimes.js', 'js/td-super-heroes.js', 'js/td-super-fx.js', 'js/td-super-proj.js', 'js/td.js', 'js/milionar.js', 'js/denni.js', 'js/spojovacka.js', 'js/sibenice.js', 'js/pravdalez.js', 'js/pexeso.js', 'js/osmismerka.js', 'js/krizovka.js', 'js/garden.js',
=======
  'js/flashcards.js', 'js/quiz.js', 'js/learn.js', 'js/pomodoro.js', 'js/codehl.js', 'js/mcgame.js', 'js/wallet.js', 'js/blackjack.js', 'js/afk.js', 'js/sound.js', 'js/zombie-sprites.js', 'js/zombie-sprites-2.js', 'js/zombie-sprites-3.js', 'js/zombie-sprites-4.js', 'js/zombie-sprites-5.js', 'js/zombie-debug.js', 'js/zombie-tex.js', 'js/zombie-tex-2.js', 'js/zombie-icons.js', 'js/zombie-icons-2.js', 'obrana.html', 'js/td-data.js', 'js/td-maps.js', 'js/td-engine.js', 'js/td-xtowers.js', 'js/td-xtowers-2.js', 'js/td-xtowers-3.js', 'js/td-render.js', 'js/td-net.js', 'js/td-coop.js', 'js/td-sprites-a.js', 'js/td-sprites-b.js', 'js/td-sprites-c.js', 'js/td-sprites-d.js', 'js/td-sprites-e.js', 'js/td-sprites-f.js', 'js/td-sprites-g.js', 'js/td-sprites-h.js', 'js/td-sprites-i.js', 'js/td-super-a.js', 'js/td-super-b.js', 'js/td-super-c.js', 'js/td-super-d.js', 'js/td-super-e.js', 'js/td-super-f.js', 'js/icons.js', 'js/phone.js', 'js/sbdecks.js', 'js/sim-own.js', 'js/practice.js', 'js/deckfilter.js', 'js/gfxpref.js', 'js/aibanner.js', 'js/kocka.js', 'js/banners.js', 'js/td-super-map.js', 'js/td-super-slimes.js', 'js/td-super-heroes.js', 'js/td-super-fx.js', 'js/td-super-proj.js', 'js/td.js', 'js/milionar.js', 'js/denni.js', 'js/spojovacka.js', 'js/sibenice.js', 'js/pravdalez.js', 'js/pexeso.js', 'js/osmismerka.js', 'js/krizovka.js', 'js/garden.js',
>>>>>>> claude/project-thread-zxkwn8
  'js/room-core.js', 'js/room-mysims.js', 'js/room-sims.js', 'js/room-flow.js', 'js/room-list.js', 'js/room-notes.js', 'js/room-table.js', 'js/room-paper.js', 'js/room-export.js',
  'js/room-board.js', 'js/room-whiteboard.js', 'js/room-ai.js',
  'js/room-social.js', 'js/room-import.js', 'js/room-present.js', 'js/room-init.js',
  'manifest.json',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => cache.add(u).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('studyboard-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

// Traffic we must never intercept: Firestore/RTDB/auth talk their own
// protocols (streaming, long-poll) and image uploads shouldn't be cached.
function isLiveData(url) {
  return /firestore\.googleapis\.com|firebaseio\.com|identitytoolkit|googleapis\.com\/identitytoolkit|securetoken|imgbb\.com|generativelanguage|api\.groq\.com/.test(url);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || isLiveData(req.url)) return;

  const sameOrigin = new URL(req.url).origin === self.location.origin;

  // App shell → network first (so a fresh deploy wins immediately), cache as
  // the offline fallback.
  if (sameOrigin) {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put(req, fresh.clone());
        return fresh;
      } catch (_) {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        // A navigation with nothing cached still deserves a real page.
        if (req.mode === 'navigate') {
          const fallback = await caches.match('dashboard.html', { ignoreSearch: true });
          if (fallback) return fallback;
        }
        throw _;
      }
    })());
    return;
  }

  // CDN assets (Firebase SDK, fonts) are version-pinned URLs → cache first.
  if (/gstatic\.com|googleapis\.com/.test(req.url)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const fresh = await fetch(req);
      const cache = await caches.open(CACHE);
      cache.put(req, fresh.clone());
      return fresh;
    })());
  }
});
