// Service Worker for Battle for Moscow PWA
// Handles offline caching and resource serving

// Cache version - increment this to force cache refresh
const CACHE_VERSION = 'b4m-v1.11.18';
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
  // the data of the map: hexes, cities, layout (b4m.js reads it; loaded before it)
  'js/mapdata.js',
  // the papers of the title screens and the briefings (orders, routes, maps)
  'js/briefings.js',
  // the interactive tutorials of the two introductory scenarios
  'js/tutorial.js',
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
  'img/counters_soviets_groups.png',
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
  // the maps on the order's sheet of the two briefings (js/briefings.js, BRIEF_MAPS)
  'img/brief_counter.webp',
  'img/brief_typhoon.webp',
  // the terrain icons of the battle table, for each map and season
  'img/markers/soviet_autumn_forest.png',
  'img/markers/soviet_autumn_fortification.png',
  'img/markers/soviet_autumn_river.png',
  'img/markers/soviet_autumn_major.png',
  'img/markers/soviet_autumn_wide.png',
  'img/markers/soviet_autumn_dam.png',
  'img/markers/soviet_winter_forest.png',
  'img/markers/soviet_winter_fortification.png',
  'img/markers/soviet_winter_river.png',
  'img/markers/soviet_winter_major.png',
  'img/markers/soviet_winter_wide.png',
  'img/markers/soviet_winter_dam.png',
  'img/markers/german_autumn_forest.png',
  'img/markers/german_autumn_fortification.png',
  'img/markers/german_autumn_river.png',
  'img/markers/german_autumn_major.png',
  'img/markers/german_autumn_wide.png',
  'img/markers/german_autumn_dam.png',
  'img/markers/german_winter_forest.png',
  'img/markers/german_winter_fortification.png',
  'img/markers/german_winter_river.png',
  'img/markers/german_winter_major.png',
  'img/markers/german_winter_wide.png',
  'img/markers/german_winter_dam.png',
  'img/markers/painted_autumn_forest.png',
  'img/markers/painted_autumn_fortification.png',
  'img/markers/painted_autumn_river.png',
  'img/markers/painted_autumn_major.png',
  'img/markers/painted_autumn_wide.png',
  'img/markers/painted_autumn_dam.png',
  'img/markers/painted_winter_forest.png',
  'img/markers/painted_winter_fortification.png',
  'img/markers/painted_winter_river.png',
  'img/markers/painted_winter_major.png',
  'img/markers/painted_winter_wide.png',
  'img/markers/painted_winter_dam.png',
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

// How a new version reaches the player (from 1.10.48; see tools/README.md):
// - Every listed file has its fingerprint below, written by tools/bump_version.py. A new version's copy is made of
//   files with exactly these fingerprints: what the old copy already holds unchanged is carried over without being
//   downloaded again, and a file brought by the network is kept only if it is this version's file.
// - The pages are asked of the network first, revalidated, so a new version shows at the next opening; the cache
//   answers when there is no network, or when the network has not answered in 8 seconds.
// - The scripts and styles of index.html are loaded as name?v=version: the copy of this version is served from the
//   cache; another version's script is asked of the network and never replaced by this version's.
// - Each open page is noted with the version it belongs to. A page newer than this worker gets everything from the
//   network; a page of an older version still open keeps getting its images and sounds from its own version's copy,
//   which is kept until no page of that version is open any more. So new code is never drawn on an old map, nor old
//   code on a new one.
// Up to 1.10.47 everything came from the cache first, and a new version was taken up only once all 18 MB of it had
// downloaded in one piece: on a poor connection a player could stay on an old version for good.

// FILE_HASH (written by tools/bump_version.py, never by hand): the first 16 hex digits of the SHA-256 of each listed
// file, carriage returns left out of the text files
const FILE_HASH = {
  'index.html': '9fe232e5a170198b',
  'rules.html': 'f8fe928ab3943f1e',
  'manifest.json': '8dace953155bb36c',
  'css/b4m.css': '268106b9ad8d54ba',
  'css/rules.css': '9bb2020e05423876',
  'css/explosion.png': '8c281a3704cb28d1',
  'js/b4m.js': 'f6fddab54ed66a5d',
  'js/mapdata.js': '4bee4719c60e9ac5',
  'js/briefings.js': '508b9485004560f3',
  'js/tutorial.js': 'fbcbf7b6d536f918',
  'js/honeycomb.min.js': '016f49717fe00108',
  'img/1.png': 'dad7148f8f8194a2',
  'img/2.png': 'af9c1e8dd6d5174a',
  'img/3.png': 'aebc664b9fdd33fb',
  'img/4.png': '5a3ad35f287d873a',
  'img/5.png': 'bc501246c4296a16',
  'img/6.png': 'a07d337958cc4c2f',
  'img/arrows_counter.png': 'c9ce2043ecd88638',
  'img/medals/s_defence.jpg': '0c9eccecd46aeb2a',
  'img/medals/s_retaken.jpg': 'ee010364b4fc2752',
  'img/medals/s_tula.jpg': '54347a39490a16d8',
  'img/medals/s_depot.jpg': 'f480bde2faf7d0f8',
  'img/medals/s_smolensk.jpg': '7177a06aaa64ab97',
  'img/medals/s_partisans.jpg': 'b1f4f2be00b3b78a',
  'img/medals/s_wiped.jpg': 'febffed671fd2fbc',
  'img/medals/s_win.jpg': 'fb9fdc0bc6b9f8a9',
  'img/medals/s_decisive.jpg': '2fcc6ad89eaea8e1',
  'img/medals/g_kessel.jpg': '023e42c219efe56b',
  'img/medals/g_moscow.jpg': '37a25271c61c16af',
  'img/medals/g_tula.jpg': '2a6b3d4d341763d5',
  'img/medals/g_wiped.jpg': '398df8fc55ca6ee1',
  'img/medals/g_win.jpg': 'cda314fdf113ca0c',
  'img/medals/g_decisive.jpg': 'a8e7a551e03c11ea',
  'img/medals/g_frozen.jpg': 'd9d28ad2d1a5d636',
  'img/medals/a_first.jpg': '692843b57be2324b',
  'img/medals/a_history.jpg': '46ca639c76b73789',
  'img/medals/a_both.jpg': '5112ab056ef3e81f',
  'img/b4m.png': 'e2a61014925b36f8',
  'img/check_counter.png': 'f96a13773993c253',
  'img/combat_example_1.png': 'a88f4d36724f0425',
  'img/combat_example_2.png': '0a961a068724fddf',
  'img/delete_counter.png': '0b30c5414c6936a7',
  'img/forest_marker.png': '64bd258e3e2de9ab',
  'img/fortification_marker.png': 'acfe1041dcd7bb64',
  'img/frame.png': 'd341ff4c950b08f1',
  'img/german_marker.png': '8ee750eb3511420d',
  'img/german_turn.png': '1334ae766debd382',
  'img/german_turn_hd.png': '3019c090e9166ae1',
  'img/counters_germans.png': 'e733fbac1b1e44af',
  'img/help_add_battles.png': '971416b798b665df',
  'img/major_marker.png': '9258db40779c9b13',
  'img/movement_example.png': '3572706494bb3b2b',
  'img/river_marker.png': 'bf5b16d906f8b270',
  'img/rotate.gif': '2d4025a1c38e2dad',
  'img/sample_military_units.png': '17bc2615fa0b7441',
  'img/soviet_marker.png': '3d507eb94f8bd9b1',
  'img/soviet_turn.png': 'acdacd0803b516ed',
  'img/soviet_turn_hd.png': 'de3ffe8accb196da',
  'img/counters_soviets.png': '2ebe943403344417',
  'img/counters_soviets_cavalry.png': '451ce2fb73b490eb',
  'img/counters_soviets_groups.png': '440e26ebd0f044a6',
  'img/partisans_borovsk_1941.jpg': '5540f33482bbe882',
  'img/splash_kremlin_1941.jpg': '2143061c19168075',
  'img/splash_moskva_hotel_1941.jpg': 'a7a01c3357a6285b',
  'img/splash_kiev_tachanka_1941.jpg': '1316989028efa604',
  'img/splash_kiev_mortar_1941.jpg': '8dee52dff0465ea6',
  'img/splash_yelnya_1941.jpg': 'cc85b23d44a452cb',
  'img/splash_yelnya_women_1941.jpg': '57eb12541721144f',
  'img/splash_moats_1941.jpg': '499f86bc9c905d32',
  'img/splash_digging_1941.jpg': 'ae441558accbab4d',
  'img/unit_type_symbols.png': '7a4cc9b026dbd66f',
  'img/zoc.png': 'be85dcb6774233ff',
  'img/map_soviet_autumn.webp': 'c21f9d67fa7bdb16',
  'img/map_soviet_winter.webp': '3d9b49dfceda74d9',
  'img/map_german_autumn.webp': 'a92b7e0df1d14634',
  'img/map_german_winter.webp': 'b4e203aad571dc89',
  'img/map_painted_autumn.webp': '4fa1d64449fc3440',
  'img/map_painted_winter.webp': '7aeac09929311720',
  'img/brief_counter.webp': '6a3fd000af931ccb',
  'img/brief_typhoon.webp': 'c039c88dfb6bc61d',
  'img/markers/soviet_autumn_forest.png': 'a6b1d0b98271289b',
  'img/markers/soviet_autumn_fortification.png': '336c8d1560f78342',
  'img/markers/soviet_autumn_river.png': '3ae0c8392776131b',
  'img/markers/soviet_autumn_major.png': '157c5c23a7d686bc',
  'img/markers/soviet_autumn_wide.png': '963847ee49175dff',
  'img/markers/soviet_autumn_dam.png': 'af792955d391c5b7',
  'img/markers/soviet_winter_forest.png': '04123aaf04641027',
  'img/markers/soviet_winter_fortification.png': 'bf3f960398f08792',
  'img/markers/soviet_winter_river.png': 'e013d59e06de0590',
  'img/markers/soviet_winter_major.png': 'f84cac7cd73732fe',
  'img/markers/soviet_winter_wide.png': '4320512c666101a0',
  'img/markers/soviet_winter_dam.png': '7ef3aa5c9f5ecf74',
  'img/markers/german_autumn_forest.png': '243944ebddddb752',
  'img/markers/german_autumn_fortification.png': 'b31b022121b02920',
  'img/markers/german_autumn_river.png': '343bdc997d9319e3',
  'img/markers/german_autumn_major.png': 'af1f5f13930eda65',
  'img/markers/german_autumn_wide.png': '2ebba4d9ba3e7b0a',
  'img/markers/german_autumn_dam.png': '802ad71a4779813c',
  'img/markers/german_winter_forest.png': 'f32106724807b9fa',
  'img/markers/german_winter_fortification.png': '9d391f3c7991ecf8',
  'img/markers/german_winter_river.png': '95108f5d89b870fd',
  'img/markers/german_winter_major.png': 'f33e1e0b9685e56b',
  'img/markers/german_winter_wide.png': '66e3ca960c04c8c9',
  'img/markers/german_winter_dam.png': '9c4ce0a693a7ac22',
  'img/markers/painted_autumn_forest.png': '0663020f5d787be6',
  'img/markers/painted_autumn_fortification.png': 'f7825b36fbb14ab7',
  'img/markers/painted_autumn_river.png': 'b426ecdd38b88952',
  'img/markers/painted_autumn_major.png': '2cb21175c9440fc8',
  'img/markers/painted_autumn_wide.png': 'd3290ba902f5755a',
  'img/markers/painted_autumn_dam.png': '108b46ce736e33d6',
  'img/markers/painted_winter_forest.png': '24c062a86cfc85fc',
  'img/markers/painted_winter_fortification.png': '044d0436f7442058',
  'img/markers/painted_winter_river.png': '4b0d94c66c347d62',
  'img/markers/painted_winter_major.png': '2b6d7eeb02dc06c4',
  'img/markers/painted_winter_wide.png': '388a15b99c428f08',
  'img/markers/painted_winter_dam.png': 'b2311cfa898c4bcf',
  'img/thumbnail.png': '48bf656e698c6072',
  'img/kp_1942_01_13.jpg': '543bd6557dca29eb',
  'img/volokolamsk_1941.jpg': 'a54bc3b8e4bace15',
  'img/staritsa_1942.jpg': 'a46cd81381ab9439',
  'img/new_jerusalem_1942.jpg': 'a7b2c4771c906c80',
  'img/scen_typhoon_1941.jpg': 'd658f85e25ae89e8',
  'img/scen_counter_1941.jpg': 'de2839cf61ef9d6c',
  'audio/menu_ambience_1941.webm': '1fe6b4b964d116ab',
  'video/menu_moscow_1941.webm': 'da2600c150d2ae6c',
  'img/menu_moscow_poster.jpg': '1afa07829903541a',
  'img/menu_poster.jpg': '3bd94cef83b1f423',
  'audio/moscow_defenders.mp3': '93b386347130cbf0',
  'audio/panzer_tiger_run.wav': '63ebd53064715ba1',
  'audio/panzer_tiger_start.wav': '03cc4dbea01e11a9',
  'audio/stuka_dive.wav': '96ccfb0cae20fc23',
  'audio/il2_engine.wav': '3264cb4a864b5052',
  'audio/soviet_barrage_1941.wav': 'db524646e2af1647',
  'css/font-awesome.min.css': 'ef4a33d556a5df50',
  'fonts/fontawesome-webfont.eot': '42e71cfa55cac993',
  'fonts/fontawesome-webfont.svg': '3e2364cad8818366',
  'fonts/fontawesome-webfont.ttf': 'cb153a82e4d2b22f',
  'fonts/fontawesome-webfont.woff': 'ba0c59deb5450f5c',
  'fonts/fontawesome-webfont.woff2': '2adefcbc041e7d18',
  'kb/index.html': 'ed3382a6903b61d8',
  'kb/assets/kb.css': 'b785a98f6e7fe048',
  'kb/assets/kb.js': '1c5f5e2c15c1eef7',
  'kb/assets/nav.js': '5591b49c1f7b833e',
  'kb/zh/00-howto.html': 'f12d87d5f0d2b81b',
  'kb/zh/01-start.html': '7eb685b1466f05a6',
  'kb/zh/02-map-units.html': '3b130fefc9520e0d',
  'kb/zh/03-sequence.html': '2da170a676aca966',
  'kb/zh/04-zoc.html': 'e067bd55cc000768',
  'kb/zh/05-movement.html': '5c8ed849b19ffa04',
  'kb/zh/06-combat.html': '49b30e3c3375bfe0',
  'kb/zh/07-supply-fatigue.html': '756e8b8c5f82cd6b',
  'kb/zh/08-weather.html': '96d889a29a0633de',
  'kb/zh/09-special-units.html': 'f7eb796cdf385578',
  'kb/zh/10-air.html': 'bb7ef408acce12b2',
  'kb/zh/11-cities.html': 'd081aee6525188e1',
  'kb/zh/12-replacements.html': '0fedb7a873303711',
  'kb/zh/13-decisions-events.html': '75f27c63c6ff1aa3',
  'kb/zh/14-victory.html': 'ded7a850c92180c2',
  'kb/zh/changelog.html': 'd07e237f8db4dfee',
  'kb/zh/design-notes.html': '938508ac5de1ba69',
  'kb/zh/faq.html': '1a5065d082faae9e',
  'kb/zh/glossary.html': '68a005bbcef681e6',
  'kb/zh/history.html': 'aef3349fac4ba65e',
  'kb/zh/index.html': '9c841275ef46bfd5',
  'kb/zh/r-charts.html': '20712b2fb8f2789f',
  'kb/zh/scenarios.html': 'ff7a64b533c7d47a',
  'kb/zh/sources.html': '0d37d1b7f5c187d2',
  'kb/en/00-howto.html': 'fa5e0dc3d2f04dfd',
  'kb/en/01-start.html': '061dd84bb6b2bf85',
  'kb/en/02-map-units.html': '248c2d4eb91edbcf',
  'kb/en/03-sequence.html': '78246e9dbd5efea4',
  'kb/en/04-zoc.html': 'da6bebd5d442a2bb',
  'kb/en/05-movement.html': '08754400a7d478de',
  'kb/en/06-combat.html': '9b9916cba21bcd63',
  'kb/en/07-supply-fatigue.html': '63f76f2b33b20985',
  'kb/en/08-weather.html': '0c26ee839283a7e0',
  'kb/en/09-special-units.html': 'e3011d50b891c8fb',
  'kb/en/10-air.html': '4e58229244d8a33a',
  'kb/en/11-cities.html': '0a8f0a153048e973',
  'kb/en/12-replacements.html': '71347cc43cd9770d',
  'kb/en/13-decisions-events.html': 'd35d91479733f53a',
  'kb/en/14-victory.html': 'f73a86c5d6930f17',
  'kb/en/changelog.html': '94f228e31f35561d',
  'kb/en/design-notes.html': '2a7c1b62bf557ee5',
  'kb/en/faq.html': 'd7fe551403d0aa46',
  'kb/en/glossary.html': '6ba08460b947dcd1',
  'kb/en/history.html': 'be045387b407df9a',
  'kb/en/index.html': '3cc864a433518fed',
  'kb/en/r-charts.html': '56af1969ff20de18',
  'kb/en/scenarios.html': '9c334d87d5d0a25e',
  'kb/en/sources.html': '02df0bbec7e3550b',
  'icons/icon-152x152.png': '34ac7eafb9412b17',
};
// end of FILE_HASH

const VERSION = CACHE_VERSION.replace('b4m-v', '');
const NETWORK_FIRST_VERSION = '1.10.48';
const PAGE_TIMEOUT_MS = 8000;
const STATE_CACHE = 'battle-for-moscow-state';

// the scripts and styles that index.html loads with ?v=
const VERSIONED = ['css/font-awesome.min.css', 'css/b4m.css', 'js/honeycomb.min.js', 'js/mapdata.js', 'js/briefings.js', 'js/b4m.js', 'js/tutorial.js'];
const keyOf = (url) => (VERSIONED.includes(url) ? `${url}?v=${VERSION}` : url);

// What the game needs to start without a network: pages, scripts, styles, the icon font. The rest is media.
const isShell = (url) => url.endsWith('/') || /\.(html|js|css|json|woff2?)$/.test(url);
const SHELL_KEYS = PRECACHE_URLS.filter(isShell).map(keyOf);
const MEDIA_KEYS = PRECACHE_URLS.filter((url) => !isShell(url));
const TEXT_FILE = /\.(html|css|js|json|svg|txt)$/;

const cacheNameOf = (version) => `battle-for-moscow-b4m-v${version}`;

function versionOfCache(name) {
  const m = /^battle-for-moscow-b4m-v(\d+\.\d+\.\d+)$/.exec(name);
  return m ? m[1] : null;
}

function compareVersions(a, b) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

// The file in the game folder an address stands for: 'js/b4m.js?v=1.10.48' -> 'js/b4m.js', './' -> 'index.html'
function fileOf(url) {
  const scope = new URL(self.registration.scope).pathname;
  let path = decodeURIComponent(new URL(url, self.registration.scope).pathname).slice(scope.length);
  if (path === '' || path.endsWith('/')) path += 'index.html';
  return path;
}

async function fingerprint(path, response) {
  let bytes = new Uint8Array(await response.clone().arrayBuffer());
  if (TEXT_FILE.test(path)) bytes = bytes.filter((b) => b !== 13);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Is this the file of this version? (a file not in the list, such as the music kept while playing, always is)
async function isThisVersions(url, response) {
  const path = fileOf(url);
  const want = FILE_HASH[path];
  return !want || (await fingerprint(path, response)) === want;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Kept with 'no-cache', so that on the next page the browser's own memory cache asks this worker again instead of
// reusing an image or a sound of a version replaced since
function storable(response) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-cache');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// ---- which version each open page belongs to, kept in a cache of its own so it outlives a restart of the worker

let statePromise = null;
function state() {
  if (!statePromise) {
    statePromise = caches.open(STATE_CACHE)
      .then((cache) => cache.match('state.json'))
      .then((response) => (response ? response.json() : null))
      .catch(() => null)
      .then((saved) => (saved && saved.clients ? saved : { clients: {} }));
  }
  return statePromise;
}

async function saveState() {
  const saved = await state();
  const cache = await caches.open(STATE_CACHE);
  await cache.put('state.json', new Response(JSON.stringify(saved), { headers: { 'Content-Type': 'application/json' } }));
}

// saved.clients: page id -> { v: version, t: when it was noted }
async function pageVersion(clientId) {
  if (!clientId) return VERSION;
  const entry = (await state()).clients[clientId];
  return (typeof entry === 'string' ? entry : entry && entry.v) || VERSION;
}

async function notePage(clientId, version) {
  if (!clientId) return;
  const saved = await state();
  saved.clients[clientId] = { v: version, t: Date.now() };
  await saveState();
}

// Forget the pages closed since, and drop the copies of older versions no open page belongs to any more. A page
// noted in the last two minutes is kept whatever: while it is still loading it is not yet counted among the open ones.
async function tidy() {
  const saved = await state();
  const open = new Set((await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).map((c) => c.id));
  for (const [id, entry] of Object.entries(saved.clients)) {
    if (!open.has(id) && !(entry && Date.now() - entry.t < 120000)) delete saved.clients[id];
  }
  await saveState();
  const used = new Set(Object.values(saved.clients).map((entry) => entry && entry.v));
  for (const name of await caches.keys()) {
    const version = versionOfCache(name);
    if (version && compareVersions(version, VERSION) < 0 && !used.has(version)) await caches.delete(name);
  }
}

// ---- making this version's copy

// the mark a copy gets once its installation went through (a copy left by an installation that failed is only
// carried on by the next attempt, never served)
const INSTALLED = '__installed__';

// the copies of older versions, newest first; 'whole' when installed (before 1.10.48: when it holds the game's page)
async function olderCopies() {
  const copies = [];
  for (const name of await caches.keys()) {
    const version = versionOfCache(name);
    if (!version || compareVersions(version, VERSION) >= 0) continue;
    const cache = await caches.open(name);
    const whole = compareVersions(version, NETWORK_FIRST_VERSION) < 0
      ? !!(await cache.match('index.html'))
      : !!(await cache.match(INSTALLED));
    copies.push({ name, version, cache, whole });
  }
  return copies.sort((a, b) => compareVersions(b.version, a.version));
}

// Carry over from the older copies every listed file whose fingerprint is unchanged (no network at all), and the
// files kept while playing that are not in the list (the music)
async function carryOver(cache, copies) {
  const whole = copies.filter((c) => c.whole);
  if (!whole.length) return;
  for (const key of SHELL_KEYS.concat(MEDIA_KEYS)) {
    if (await cache.match(key)) continue;
    const path = fileOf(key);
    if (!FILE_HASH[path]) continue;
    for (const copy of whole) {
      const old = await copy.cache.match(key, { ignoreSearch: true });
      if (old && (await fingerprint(path, old)) === FILE_HASH[path]) {
        try {
          await cache.put(key, storable(old));
        } catch (error) {
          return; // storage full: the rest is downloaded later, once the old copy is gone
        }
        break;
      }
    }
  }
  const listed = new Set(PRECACHE_URLS.map(fileOf));
  for (const request of await whole[0].cache.keys()) {
    const url = new URL(request.url);
    const path = fileOf(request.url);
    if (listed.has(path) || path.endsWith(INSTALLED) || url.search || /\.(html|js|css|json)$/.test(path) ||
      (await cache.match(request))) continue;
    try {
      await cache.put(request, storable(await whole[0].cache.match(request)));
    } catch (error) {
      return;
    }
  }
}

// Download into this version's copy whatever of the list it lacks, over three lanes, each file tried `tries` times;
// a file is kept only if it is this version's. Returns what could not be had (a file the server does not have at all
// is reported, not counted: one missing file must never keep every later version out).
async function fill(cache, keys, tries) {
  const queue = keys.slice();
  const missing = [];
  let full = false;
  const lane = async () => {
    while (queue.length && !full) {
      const key = queue.shift();
      if (await cache.match(key)) continue;
      let stored = false;
      let gone = false;
      for (let t = 0; t < tries && !stored && !gone && !full; t++) {
        if (t) await pause(1500);
        try {
          // revalidated; a retry passes the browser's own cache by altogether
          const response = await fetch(new Request(key, { cache: t ? 'reload' : 'no-cache' }));
          if (response.status === 404 || response.status === 410) gone = true;
          else if (response.ok && (await isThisVersions(key, response))) {
            await cache.put(key, storable(response));
            stored = true;
          }
        } catch (error) {
          if (error && error.name === 'QuotaExceededError') full = true;
        }
      }
      if (gone) console.warn('[Service Worker] Not on the server:', key);
      else if (!stored && !full) missing.push(key);
    }
  };
  await Promise.all([lane(), lane(), lane()]);
  return missing;
}

// one filling at a time, however many times it is asked for
let filling = null;
function fillAll() {
  if (!filling) {
    filling = caches.open(CACHE_NAME)
      .then((cache) => fill(cache, SHELL_KEYS.concat(MEDIA_KEYS), 1))
      .finally(() => { filling = null; });
  }
  return filling;
}

// Install: carry over what is unchanged, download the pages, scripts, styles and icon font that changed; take over
// only with those complete when there is an old copy to fall back on (the browser installs again at its next check,
// every minute while the game is open, and what is already stored is not downloaded again)
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing', CACHE_VERSION);
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const copies = await olderCopies();
    await carryOver(cache, copies);
    const missing = await fill(cache, SHELL_KEYS, 3);
    if (missing.length && copies.some((c) => c.whole)) {
      throw new Error('[Service Worker] Not complete, the old version stays: ' + missing.join(', '));
    }
    await cache.put(INSTALLED, new Response(VERSION));
    await self.skipWaiting();
  })());
});

// Activate: take over the open pages
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating', CACHE_VERSION);
  event.waitUntil((async () => {
    const copies = await olderCopies();
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await self.clients.claim();
    if (copies.some((c) => c.whole && compareVersions(c.version, NETWORK_FIRST_VERSION) < 0)) {
      // A page opened under a version before 1.10.48 came out of that version's cache and is still the old game: load
      // it once more, now from the network. The game saves at the start of every phase, so a game in progress is
      // taken up again from the start of the phase it was in.
      await Promise.all(copies.map((c) => caches.delete(c.name)));
      (await state()).clients = {};
      await saveState();
      windows.forEach((client) => {
        if ('navigate' in client) client.navigate(client.url.split('#')[0]).catch(() => {});
      });
      return;
    }
    // The pages already open and not noted belong to the version before this one
    const previous = copies.find((c) => c.whole);
    if (previous) {
      const saved = await state();
      for (const client of windows) {
        if (!saved.clients[client.id]) saved.clients[client.id] = { v: previous.version, t: Date.now() };
      }
    }
    await tidy();
  })());
});

// The page asks for the rest of the offline copy once it is up, and again when a new version takes it over
self.addEventListener('message', (event) => {
  const source = event.source && event.source.id;
  if (event.data === 'fill') {
    event.waitUntil((async () => {
      // a page of a newer version asks in vain: the files on the server are no longer this version's
      if (compareVersions(await pageVersion(source), VERSION) <= 0) await fillAll();
    })());
  }
  // for checking from the page's console: navigator.serviceWorker.controller.postMessage('status')
  if (event.data === 'status' && event.source) {
    event.waitUntil(pageVersion(source).then((page) => event.source.postMessage({ version: CACHE_VERSION, page })));
  }
});

// ---- answering the page

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(serveDocument(event, request));
    return;
  }
  const film = url.pathname.includes('/video/');
  // byte ranges other than the films' go straight to the network
  if (!film && request.headers.has('range')) return;
  event.respondWith(serve(event, request, url, film));
});

async function serve(event, request, url, film) {
  const version = await pageVersion(event.clientId);
  const order = compareVersions(version, VERSION);
  const fontFile = url.pathname.includes('/fonts/'); // the icon font is asked for with ?v=4.7.0 of its own

  // a page of a newer version than this worker: everything from the network, nothing kept in this version's copy
  if (order > 0) {
    try {
      return await fetch(new Request(request, { cache: 'no-cache' }));
    } catch (error) {
      return (await fromAnyCopy(request, fontFile)) || Response.error();
    }
  }

  // a page of an older version still open: its own version's copy first
  if (order < 0 && (await caches.has(cacheNameOf(version)))) {
    const own = await caches.open(cacheNameOf(version));
    const hit = film ? await filmFrom(own, request) : await own.match(request, { ignoreSearch: fontFile });
    if (hit) return hit;
  }

  const cache = await caches.open(CACHE_NAME);
  if (film) return (await filmFrom(cache, request)) || fetch(request);

  const v = url.searchParams.get('v');
  if (v !== null && /\.(js|css)$/.test(url.pathname)) {
    if (v === VERSION) return fromCacheFirst(cache, request, false);
    // another version's script or style: only that very file will do, however long it takes
    try {
      return await fetch(new Request(request, { cache: 'no-cache' }));
    } catch (error) {
      return (await fromAnyCopy(request, false)) || Response.error();
    }
  }
  if (/\.(html|js|css|json)$/.test(url.pathname)) {
    return fromNetworkFirst(event, request, () => fetch(new Request(request, { cache: 'no-cache' })));
  }
  return fromCacheFirst(cache, request, fontFile);
}

// A page: from the network, noting the version it belongs to
async function serveDocument(event, request) {
  const response = await fromNetworkFirst(event, request, async () => {
    // a navigation cannot be copied with new options, so it is asked for by its address; a redirect is handed back
    // to the browser as it is
    const answer = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' });
    if (answer.ok) {
      const m = /js\/b4m\.js\?v=(\d+\.\d+\.\d+)/.exec(await answer.clone().text());
      if (m && compareVersions(m[1], VERSION) !== 0) {
        answer.version = m[1];
        // not kept in this version's copy
        answer.foreign = true;
        if (compareVersions(m[1], VERSION) > 0) self.registration.update().catch(() => {});
      }
    }
    return answer;
  });
  // the knowledge base and a page from the cache go with this version
  const id = event.resultingClientId;
  if (id) event.waitUntil(notePage(id, response.version || VERSION).then(tidy).catch(() => {}));
  return response;
}

// The network first; the cache when there is no network, when the server fails, or when the network has not
// answered in 8 seconds (an answer arriving afterwards is kept for the next time)
async function fromNetworkFirst(event, request, ask) {
  // keeps the worker alive for work that goes on after the answer (allowed while the answer is pending)
  const keep = (promise) => { try { event.waitUntil(promise); } catch (error) { /* event already over */ } };
  const network = ask();
  keep(network.catch(() => {}));
  const cache = await caches.open(CACHE_NAME);
  network.then((response) => {
    if (response.ok && !response.foreign) keep(cache.put(request, storable(response.clone())).catch(() => {}));
  }, () => {});
  const first = await Promise.race([
    network.catch(() => 'failed'),
    pause(PAGE_TIMEOUT_MS).then(() => 'late'),
  ]);
  if (first !== 'failed' && first !== 'late' && first.status < 500) return first;
  const copy = await fromCache(cache, request);
  if (copy) return copy;
  return network; // no copy: wait for the network, whatever it brings
}

// This version's copy: the exact address first, then without the query, then a folder's index.html
async function fromCache(cache, request) {
  const url = new URL(request.url);
  return (await cache.match(request)) ||
    (await cache.match(request, { ignoreSearch: true })) ||
    (url.pathname.endsWith('/') ? await cache.match(url.pathname + 'index.html') : undefined);
}

// Any version's copy, this one first (only when there is no network)
async function fromAnyCopy(request, ignoreSearch) {
  const own = await (await caches.open(CACHE_NAME)).match(request, { ignoreSearch });
  if (own) return own;
  for (const name of await caches.keys()) {
    if (!versionOfCache(name)) continue;
    const hit = await (await caches.open(name)).match(request, { ignoreSearch });
    if (hit) return hit;
  }
  return undefined;
}

// The cache first; on a miss the network (revalidated), kept for the next time if it is this version's file
async function fromCacheFirst(cache, request, ignoreSearch) {
  const cached = await cache.match(request, { ignoreSearch });
  if (cached) return cached;
  const response = await fetch(new Request(request, { cache: 'no-cache' }));
  if (response.ok && response.type === 'basic') {
    const copy = response.clone();
    isThisVersions(request.url, copy)
      .then((mine) => (mine ? cache.put(request, storable(copy)) : undefined))
      .catch(() => {});
  }
  return response;
}

// A film from a copy, answering a byte-range request with a 206 response as a media element expects
async function filmFrom(cache, request) {
  const cached = await cache.match(request.url, { ignoreVary: true });
  if (!cached) return null;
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
