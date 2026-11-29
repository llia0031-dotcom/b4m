// Service Worker for Battle for Moscow PWA
// Handles offline caching and resource serving

// Cache version - increment this to force cache refresh
const CACHE_VERSION = 'b4m-v1.10.47';
const CACHE_NAME = `battle-for-moscow-${CACHE_VERSION}`;

// All resources to precache for offline functionality
const PRECACHE_URLS = [
  // HTML pages
  './',
  'index.html',
  'rules.html',

  // PWA manifest
  'manifest.json',

  // CSS resources
  'css/b4m.css',
  'css/rules.css',
  'css/explosion.png',

  // JavaScript files
  // The live site lists /b4m/js/b4m.js here, but that file 404s.
  'js/b4m.js',
  // the papers of the title screens and the briefings (orders, routes, maps)
  'js/briefings.js',
  'js/honeycomb.min.js',

  // Local images
  'img/1.png',
  'img/2.png',
  'img/3.png',
  'img/4.png',
  'img/5.png',
  'img/6.png',
  'img/arrows_counter.png',
  'img/medals/s_defence.jpg',
  'img/medals/s_retaken.jpg',
  'img/medals/s_tula.jpg',
  'img/medals/s_depot.jpg',
  'img/medals/s_smolensk.jpg',
  'img/medals/s_partisans.jpg',
  'img/medals/s_wiped.jpg',
  'img/medals/s_win.jpg',
  'img/medals/s_decisive.jpg',
  'img/medals/g_kessel.jpg',
  'img/medals/g_moscow.jpg',
  'img/medals/g_tula.jpg',
  'img/medals/g_wiped.jpg',
  'img/medals/g_win.jpg',
  'img/medals/g_decisive.jpg',
  'img/medals/g_frozen.jpg',
  'img/medals/a_first.jpg',
  'img/medals/a_history.jpg',
  'img/medals/a_both.jpg',
  'img/b4m.png',
  'img/check_counter.png',
  'img/combat_example_1.png',
  'img/combat_example_2.png',
  'img/delete_counter.png',
  'img/forest_marker.png',
  'img/fortification_marker.png',
  'img/frame.png',
  'img/german_marker.png',
  'img/german_turn.png',
  'img/german_turn_hd.png',
  'img/counters_germans.png',
  'img/help_add_battles.png',
  'img/help_view_cities.png',
  'img/major_marker.png',
  'img/movement_example.png',
  'img/river_marker.png',
  'img/rotate.gif',
  'img/sample_military_units.png',
  'img/soviet_marker.png',
  'img/soviet_turn.png',
  'img/soviet_turn_hd.png',
  'img/counters_soviets.png',
  'img/counters_soviets_cavalry.png',
  'img/partisans_borovsk_1941.jpg',
  // the photographs of the splash screen (1941)
  'img/splash_kremlin_1941.jpg',
  'img/splash_moskva_hotel_1941.jpg',
  'img/splash_kiev_tachanka_1941.jpg',
  'img/splash_kiev_mortar_1941.jpg',
  'img/splash_yelnya_1941.jpg',
  'img/splash_yelnya_women_1941.jpg',
  'img/splash_moats_1941.jpg',
  'img/splash_digging_1941.jpg',
  'img/unit_type_symbols.png',
  'img/zoc.png',
  // the map in three sets of art, each with its winter, and the terrain chart of each
  'img/map_soviet_autumn.webp',
  'img/map_soviet_winter.webp',
  'img/map_german_autumn.webp',
  'img/map_german_winter.webp',
  'img/map_painted_autumn.webp',
  'img/map_painted_winter.webp',
  // the terrain icons of the battle table, for each map and season
  'img/markers/soviet_autumn_forest.png',
  'img/markers/soviet_autumn_fortification.png',
  'img/markers/soviet_autumn_river.png',
  'img/markers/soviet_autumn_major.png',
  'img/markers/soviet_winter_forest.png',
  'img/markers/soviet_winter_fortification.png',
  'img/markers/soviet_winter_river.png',
  'img/markers/soviet_winter_major.png',
  'img/markers/german_autumn_forest.png',
  'img/markers/german_autumn_fortification.png',
  'img/markers/german_autumn_river.png',
  'img/markers/german_autumn_major.png',
  'img/markers/german_winter_forest.png',
  'img/markers/german_winter_fortification.png',
  'img/markers/german_winter_river.png',
  'img/markers/german_winter_major.png',
  'img/markers/painted_autumn_forest.png',
  'img/markers/painted_autumn_fortification.png',
  'img/markers/painted_autumn_river.png',
  'img/markers/painted_autumn_major.png',
  'img/markers/painted_winter_forest.png',
  'img/markers/painted_winter_fortification.png',
  'img/markers/painted_winter_river.png',
  'img/markers/painted_winter_major.png',
  'img/thumbnail.png',
  // the title screens: «Komsomolskaya Pravda» of 13 January 1942 with three photographs of the time, and the photographs
  // of the scenarios; the loop
  // of artillery under the papers, cut from the films of the time
  'img/kp_1942_01_13.jpg',
  'img/volokolamsk_1941.jpg',
  'img/staritsa_1942.jpg',
  'img/new_jerusalem_1942.jpg',
  'img/scen_typhoon_1941.jpg',
  'img/scen_counter_1941.jpg',
  'audio/menu_ambience_1941.webm',
  // behind the papers: Moscow as a fortress, from the 1942 film, and its still
  'video/menu_moscow_1941.webm',
  'img/menu_moscow_poster.jpg',
  // a still of the closing scene
  'img/menu_poster.jpg',

  // March of the Defenders of Moscow, played when the counteroffensive begins
  'audio/moscow_defenders.mp3',
  // real tank recording: the engine of Tiger 131, starting and running
  'audio/panzer_tiger_run.wav',
  'audio/panzer_tiger_start.wav',
  // a Ju 87 diving with its siren, from a 1940 film
  'audio/stuka_dive.wav',
  // the AM-38 engine of an Il-2, from a 1943 Soviet Air Force film
  'audio/il2_engine.wav',
  'audio/soviet_barrage_1941.wav',

  // Font Awesome, kept locally so the copy works offline
  'css/font-awesome.min.css',
  'fonts/fontawesome-webfont.eot',
  'fonts/fontawesome-webfont.svg',
  'fonts/fontawesome-webfont.ttf',
  'fonts/fontawesome-webfont.woff',
  'fonts/fontawesome-webfont.woff2',

  // the rules library (kb/): every page in both languages, so it opens offline too
  'kb/',
  'kb/index.html',
  'kb/assets/kb.css',
  'kb/assets/kb.js',
  'kb/assets/nav.js',
  'kb/zh/00-howto.html',
  'kb/zh/01-start.html',
  'kb/zh/02-map-units.html',
  'kb/zh/03-sequence.html',
  'kb/zh/04-zoc.html',
  'kb/zh/05-movement.html',
  'kb/zh/06-combat.html',
  'kb/zh/07-supply-fatigue.html',
  'kb/zh/08-weather.html',
  'kb/zh/09-special-units.html',
  'kb/zh/10-air.html',
  'kb/zh/11-cities.html',
  'kb/zh/12-replacements.html',
  'kb/zh/13-decisions-events.html',
  'kb/zh/14-victory.html',
  'kb/zh/changelog.html',
  'kb/zh/design-notes.html',
  'kb/zh/faq.html',
  'kb/zh/glossary.html',
  'kb/zh/history.html',
  'kb/zh/index.html',
  'kb/zh/r-charts.html',
  'kb/zh/scenarios.html',
  'kb/zh/sources.html',
  'kb/en/00-howto.html',
  'kb/en/01-start.html',
  'kb/en/02-map-units.html',
  'kb/en/03-sequence.html',
  'kb/en/04-zoc.html',
  'kb/en/05-movement.html',
  'kb/en/06-combat.html',
  'kb/en/07-supply-fatigue.html',
  'kb/en/08-weather.html',
  'kb/en/09-special-units.html',
  'kb/en/10-air.html',
  'kb/en/11-cities.html',
  'kb/en/12-replacements.html',
  'kb/en/13-decisions-events.html',
  'kb/en/14-victory.html',
  'kb/en/changelog.html',
  'kb/en/design-notes.html',
  'kb/en/faq.html',
  'kb/en/glossary.html',
  'kb/en/history.html',
  'kb/en/index.html',
  'kb/en/r-charts.html',
  'kb/en/scenarios.html',
  'kb/en/sources.html',
  'icons/icon-152x152.png',
];

// Map, terrain chart, CRT and thumbnail used to live on
// storage.googleapis.com and were cached with no-cors.
// They are local files now and are listed in PRECACHE_URLS.
const CORS_URLS = [];

// Install event - precache all resources
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Precaching local resources');

        // Cache local resources first
        // cache: 'reload' bypasses the browser's HTTP cache, so a new version never precaches stale files
        const localCachePromise = cache.addAll(
          PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))
        );

        // Cache cross-origin resources with no-cors mode
        const corsCachePromises = CORS_URLS.map(url => {
          return fetch(url, { mode: 'no-cors' })
            .then(response => {
              return cache.put(url, response);
            })
            .catch(error => {
              console.warn(`[Service Worker] Failed to cache ${url}:`, error);
              // Don't fail installation if a cross-origin resource fails
            });
        });

        return Promise.all([localCachePromise, ...corsCachePromises]);
      })
      .then(() => {
        console.log('[Service Worker] Installation complete');
        return self.skipWaiting(); // Activate immediately
      })
      .catch((error) => {
        console.error('[Service Worker] Installation failed:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');

  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => {
              // Remove old Battle for Moscow caches
              return cacheName.startsWith('battle-for-moscow-') && cacheName !== CACHE_NAME;
            })
            .map((cacheName) => {
              console.log('[Service Worker] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => {
        console.log('[Service Worker] Activation complete');
        return self.clients.claim(); // Take control immediately
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // The films are fetched by the browser in byte ranges: a precached film is served from the cache, cut to the range
  // asked for; the others go to the network
  if (new URL(event.request.url).pathname.includes('/video/')) {
    event.respondWith(serveFilm(event.request));
    return;
  }
  if (event.request.headers.has('range')) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          // Return cached version
          return cachedResponse;
        }

        // Clone the request
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest)
          .then((response) => {
            // Check if valid response
            if (!response || response.status !== 200) {
              return response;
            }

            // Clone the response
            const responseToCache = response.clone();

            // Cache the fetched resource for future use
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch((error) => {
            console.error('[Service Worker] Fetch failed:', error);

            // Offline fallback for HTML pages
            if (event.request.destination === 'document') {
              return caches.match('index.html');
            }

            throw error;
          });
      })
  );
});

// A film from the cache, answering a byte-range request with a 206 response as a media element expects
async function serveFilm(request) {
  const cached = await caches.match(request.url, { ignoreVary: true });
  if (!cached) return fetch(request);
  const range = request.headers.get('range');
  if (!range) return cached;
  const buf = await cached.arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
  if (m && !m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  end = Math.min(end, size - 1);
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': cached.headers.get('Content-Type') || 'video/webm',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
