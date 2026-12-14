'use strict';
const CACHE_NAME = 'polyglot-riff-studio-v4.11';
const PRECACHE_URLS = [
  './index.html',
  './manifest.webmanifest',
  './polyglot_m3.css',
  './vendor/polyglot_tailwind.css',
  './vendor/alpine.min.js',
  './vendor/d3.min.js',
  './vendor/lucide.min.js',
  './vendor/tone.min.js',
  './polyglot_api_client.js',
  './voice_shadow_engine.js',
  './room_mutation_engine.js',
  './stanza_studio_engine.js',
  './polyglot-srs-cypher-migration.cypher',
  './regional_lyric_flashcards.html',
  './polyglot_riff_studio_v3_1_atelier_edition.html',
  './czech_register_switcher_widget.html',
  './db/manifest.json',
  './db/polyglot_fabric.db.json',
  './db/cz_ova.db.json',
  './db/at_vie.db.json',
  './db/ru_ala.db.json',
  './db/en_yyc.db.json',
  './db/es_sot.db.json',
  './db/lyrics/song_cz_ova_nohavica.lyrics.json',
  './db/lyrics/song_at_vie_falco.lyrics.json',
  './db/lyrics/song_ru_ala_astudio.lyrics.json',
  './db/lyrics/song_en_yyc_loverboy.lyrics.json',
  './db/lyrics/song_es_sot_camaron.lyrics.json',
  './db/lyrics/song_weeknd_ootg.lyrics.json'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => { }))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Network-first for API requests, HTML navigations, HTML views, and core JS (instant phone GitHub Pages updates)
  if (
    url.pathname.startsWith('/api/') ||
    req.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('/')
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => { });
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Stale-while-revalidate for .db.json / .lyrics.json shards and manifest assets
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => { });
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

