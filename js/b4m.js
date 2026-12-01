// ---------------------------------------------------------------- Language
// The game can be played in English or in Chinese: the switch is in the Layers bar
let lang = "en";
try {
  lang = "zh" === window.localStorage.getItem("b4mLang") ? "zh" : "en";
} catch (e) {}
function isZh() {
  return "zh" === lang;
}
function L(en, zh) {
  return isZh() && void 0 !== zh ? zh : en;
}
const originalUnitSize = 120,
  displayUnitSize = 60,
  extendHexProperties = { size: { width: B4M_MAP.hex.w, height: B4M_MAP.hex.h }, origin: B4M_MAP.hex.origin, orientation: "flat", offset: 1 },
  templateCustomProperties = {
    terrain: "off",
    city: "none",
    river: [],
    rail: [],
    germanStart: !1,
    control: null,
  },
  Hex = Honeycomb.extendHex({ ...extendHexProperties, ...templateCustomProperties }),
  Grid = Honeycomb.defineGrid(Hex),
  grid = Grid.rectangle({ width: B4M_MAP.cols, height: B4M_MAP.rows, start: [0, 0], direction: 1 }),
  // the hexes of the map: js/mapdata.js (B4M_MAP.hexes), loaded before this file
  b4mGrid = B4M_MAP.hexes;
for (var i = 0; i < b4mGrid.length; i++)
  grid.set([b4mGrid[i].x, b4mGrid[i].y], Hex({ ...templateCustomProperties, ...b4mGrid[i] }));
// ---------------------------------------------------------------- The cities of the map (js/mapdata.js)
// The rules name a city by its id ("moscow", "tula" …), never by its hex: the hex is where the map data puts it.
// cityTable(f) makes a table by the "x,y" key of each city (the form of the saved games), in the order of the cities
// in the map data, which is the order the texts list them in ("Moscow, Tula and Ryazan").
const CITIES = B4M_MAP.cities,
  CITY_POS = {};
for (const h of b4mGrid) h.cityId && (CITY_POS[h.cityId] = { x: h.x, y: h.y });
function cityIds() {
  return Object.keys(CITIES);
}
// the hex of a city as { x, y }: always the same object, so that the code can compare positions with it
function cityPos(id) {
  return CITY_POS[id];
}
function cityKey(id) {
  return CITY_POS[id].x + "," + CITY_POS[id].y;
}
function cityHex(id) {
  return grid.get(CITY_POS[id]);
}
// a named place of the map other than a city (js/mapdata.js, places)
function placeHex(id) {
  const p = B4M_MAP.places[id];
  return p ? grid.get({ x: p.x, y: p.y }) : null;
}
// a position is the hex of that city
function atCity(pos, id) {
  const c = CITY_POS[id];
  return !!pos && !!c && pos.x === c.x && pos.y === c.y;
}
// ---------------------------------------------------------------- What the computer aims at (js/mapdata.js)
// The computer and the tournament name their targets by city id or by a named place of the map (places), their lines by
// name (lines) and their ranges of hexes by name (zones), never by hex numbers. spotPos gives a new { x, y } each time
// (the moves keep these objects and change them), spotHex a bare Hex with the coordinates only.
function spotPos(id) {
  const p = CITY_POS[id] || B4M_MAP.places[id];
  return { x: p.x, y: p.y };
}
function spotHex(id) {
  return Hex(spotPos(id));
}
// a position is the hex of that city or place
function atSpot(pos, id) {
  const p = CITY_POS[id] || B4M_MAP.places[id];
  return !!pos && pos.x === p.x && pos.y === p.y;
}
// a hex and the six around it, clockwise from the north: the order the computer looks at Moscow and its ring in
function hexAndRing(pos) {
  const n = grid.neighborsOf(Hex(pos)); // SE, S, SW, NW, N, NE
  return [{ x: pos.x, y: pos.y }].concat(
    [n[4], n[5], n[0], n[1], n[2], n[3]].filter(Boolean).map(function (h) {
      return { x: h.x, y: h.y };
    }),
  );
}
// a line runs between two columns (col is the first column east of it) or between two rows (row is the first row
// south of it); the computer only asks on which side of it a position is
function eastOfLine(p, name) {
  return p.x >= B4M_MAP.lines[name].col;
}
function westOfLine(p, name) {
  return p.x < B4M_MAP.lines[name].col;
}
function southOfLine(p, name) {
  return p.y >= B4M_MAP.lines[name].row;
}
// a position is in that range of hexes
const ZONE_KEYS = {};
function inZone(name, p) {
  ZONE_KEYS[name] ||
    (ZONE_KEYS[name] = new Set(
      B4M_MAP.zones[name].map(function (z) {
        return z[0] + "," + z[1];
      }),
    ));
  return ZONE_KEYS[name].has(p.x + "," + p.y);
}
function cityTable(f) {
  const t = {};
  for (const id of cityIds()) {
    const v = f(CITIES[id], id);
    void 0 !== v && (t[cityKey(id)] = v);
  }
  return t;
}
// the cities the Red Army held at the end of a turn of 1941 (js/mapdata.js, sovietAt), as "x,y" keys
function sovietCitiesAt(turn) {
  return cityIds()
    .filter(function (id) {
      return CITIES[id].sovietAt && CITIES[id].sovietAt[turn];
    })
    .map(cityKey);
}
// ---------------------------------------------------------------- Pixels of the map
// Every conversion between a hex and the pixels of the map goes through these four functions (the map data may give
// the grid an origin, and a larger map may one day be zoomed and dragged); hexBoxPx is the top-left corner of the box
// around a hex, which the scrolling and the explosion have always used.
function hexCenterPx(h) {
  return h.center().add(h.toPoint());
}
function hexCornersPx(h) {
  return h.corners().map(function (p) {
    return p.add(h.toPoint());
  });
}
// the hex under a click on the canvases of the map
function pickHex(e) {
  return Grid.pointToHex(e.offsetX, e.offsetY);
}
// scroll the window to the hex (its box in the middle of the window); onlyY keeps the window at the left edge
function scrollToHex(h, onlyY) {
  const b = hexBoxPx(h);
  window.scrollTo(onlyY ? 0 : b.x - window.innerWidth / 2, b.y - window.innerHeight / 2);
}
function hexBoxPx(h) {
  const k = hexCornersPx(h);
  return {
    x: Math.min.apply(
      null,
      k.map(function (p) {
        return p.x;
      }),
    ),
    y: Math.min.apply(
      null,
      k.map(function (p) {
        return p.y;
      }),
    ),
  };
}
let b4mUnits = [
  {
    id: "s1sh",
    pos: 0,
    army: "soviet",
    type: "shock",
    size: "XXXX",
    combatFull: 10,
    combatReduced: 5,
    movement: 4,
    strength: "full",
  },
  {
    id: "s3",
    pos: 1,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s5",
    pos: 2,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s10",
    pos: 3,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s13",
    pos: 4,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s16",
    pos: 5,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s19",
    pos: 6,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s20",
    pos: 7,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s24",
    pos: 8,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s29",
    pos: 9,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s30",
    pos: 10,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s32",
    pos: 11,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s33",
    pos: 12,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s40",
    pos: 13,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s43",
    pos: 14,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s49",
    pos: 15,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "s50",
    pos: 16,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "reduced",
  },
  {
    id: "g24",
    pos: 0,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 12,
    combatReduced: 6,
    movement: 6,
    strength: "full",
  },
  {
    id: "g41",
    pos: 1,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 12,
    combatReduced: 6,
    movement: 6,
    strength: "full",
  },
  {
    id: "g57",
    pos: 2,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 12,
    combatReduced: 6,
    movement: 6,
    strength: "full",
  },
  {
    id: "g46",
    pos: 3,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 10,
    combatReduced: 5,
    movement: 6,
    strength: "full",
  },
  {
    id: "g47",
    pos: 4,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 9,
    combatReduced: 4,
    movement: 6,
    strength: "full",
  },
  {
    id: "g56",
    pos: 5,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 9,
    combatReduced: 4,
    movement: 6,
    strength: "full",
  },
  {
    id: "g40",
    pos: 6,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 6,
    strength: "full",
  },
  {
    id: "g48",
    pos: 7,
    army: "german",
    type: "tank",
    size: "XXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 6,
    strength: "full",
  },
  {
    id: "g23",
    pos: 8,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "full",
  },
  {
    id: "g35",
    pos: 9,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "full",
    name: { en: "Higher Command XXXV", zh: "第 35 高级指挥部", ru: "35-е высшее командование особого назначения", de: "Höheres Kommando z.b.V. XXXV" },
  },
  {
    id: "g7",
    pos: 10,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 7,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g8",
    pos: 11,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 7,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g9",
    pos: 12,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 7,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g5",
    pos: 13,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 6,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g13",
    pos: 14,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 6,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g20",
    pos: 15,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 6,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g27",
    pos: 16,
    army: "german",
    type: "infantry",
    size: "XXX",
    // 7-3 from turn 1 (DECISIONS 2026-11-29, second group ③: four divisions and the 900th Lehr Brigade in December)
    combatFull: 7,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g53",
    pos: 17,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 6,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g6",
    pos: 18,
    army: "german",
    type: "infantry",
    size: "XXX",
    // 6-3 from turn 1 (DECISIONS 2026-11-29, second group ③: the 26th, 6th and 110th Divisions from 17 November)
    combatFull: 6,
    combatReduced: 3,
    movement: 4,
    strength: "full",
  },
  {
    id: "g12",
    pos: 19,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 5,
    combatReduced: 2,
    movement: 4,
    strength: "full",
  },
  {
    id: "g34",
    pos: 20,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 4,
    combatReduced: 2,
    movement: 4,
    strength: "full",
    name: { en: "Higher Command XXXIV", zh: "第 34 高级指挥部", ru: "34-е высшее командование особого назначения", de: "Höheres Kommando z.b.V. XXXIV" },
  },
  {
    // the id stays g42; the unit is the XLIII Corps (Heinrici): the XLII Corps was in the Crimea (research/dec5_final.md, B.2)
    id: "g42",
    pos: 21,
    army: "german",
    type: "infantry",
    size: "XXX",
    combatFull: 4,
    combatReduced: 2,
    movement: 4,
    strength: "full",
    name: { en: "XLIII Corps", zh: "第 43 军", ru: "43-й армейский корпус", de: "XXXXIII. Armeekorps" },
  },
  // The two cavalry corps (they arrive on turns 2 and 4: js/mapdata.js, unitEvents; their names change on the way)
  {
    id: "s1gc",
    pos: 0,
    sheet: "soviets_cavalry",
    army: "soviet",
    type: "cavalry",
    size: "XXX",
    combatFull: 4,
    combatReduced: 2,
    movement: 6,
    strength: "full",
  },
  {
    id: "s2gc",
    pos: 1,
    sheet: "soviets_cavalry",
    army: "soviet",
    type: "cavalry",
    size: "XXX",
    combatFull: 4,
    combatReduced: 2,
    movement: 6,
    strength: "full",
  },
  // The full map (talk 15; research/geo/units/catalog.json): the 22nd and 31st Armies north of the old map, the
  // Yermakov Operational Group on the southern edge, the Kostenko Operational Group of December. The operational
  // groups, and the cavalry corps under the names they bore on the way (TITLE_ART), are on a sheet of their own.
  {
    id: "s22",
    pos: 17,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "full",
  },
  {
    // on turn 3 it comes back as the Vatutin Operational Group, renamed the 31st Army on turn 4 (js/mapdata.js, unitEvents)
    id: "s31",
    pos: 18,
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "full",
  },
  {
    // 8-4 (DECISIONS 2026-11-30, Q7); 33,562 men on 28 September (Lopukhovsky)
    id: "sErm",
    pos: 0,
    sheet: "soviets_groups",
    army: "soviet",
    type: "infantry",
    size: "XXXX",
    combatFull: 8,
    combatReduced: 4,
    movement: 4,
    strength: "full",
    men: 33562,
    name: { en: "Yermakov Operational Group", zh: "叶尔马科夫战役集群", ru: "Оперативная группа Ермакова", de: "Operative Gruppe Jermakow" },
  },
  {
    // reduced when it arrives (DECISIONS 2026-11-29 ④, 2026-11-30); about 20,000 men about 5 December (Bagramyan)
    id: "sKos",
    pos: 2,
    sheet: "soviets_groups",
    army: "soviet",
    type: "cavalry",
    size: "XXX",
    combatFull: 4,
    combatReduced: 2,
    movement: 6,
    strength: "reduced",
    men: 2e4,
    name: { en: "Kostenko Operational Group", zh: "科斯坚科战役集群", ru: "Оперативная группа Костенко", de: "Operative Gruppe Kostenko" },
  },
];
// Where the units stand on 2 October (js/mapdata.js, deploy.campaign: [x, y, strength, fatigue]); the copy below is taken
// after this, so a new game starts from the same set-up. A fatigue of 0 is not written (the units have no fatigue yet).
for (const u of b4mUnits) {
  const p = B4M_MAP.deploy.campaign[u.id];
  p && ((u.position = { x: p[0], y: p[1] }), (u.strength = p[2]), p[3] && (u.fatigue = p[3]));
}
const b4mDefaultUnits = JSON.parse(JSON.stringify(b4mUnits));

// ---------------------------------------------------------------- Winter counteroffensive
// the last turn of the game: 9 for the campaign and the counter-blow of 5 December, 2 for Vyazma and Bryansk (setScenario)
let LAST_TURN = 9;
const WINTER_START = 8,
  MAX_PARTISANS = 6,
  // What the Russian reinforcement step brings besides the units (their arrivals are in js/mapdata.js, unitEvents):
  // turn 3 the NKVD brigade (a command decision); the ski battalions and the partisan bands of the winter
  SPECIAL_ARRIVALS = {
    3: {},
    8: { ski: 3, partisans: 2 },
    9: { partisans: 1 },
  };
let partisans = [],
  partisanTowns = [],
  reinforcementAIToken = null;
function isWinterTurn() {
  return currentTurn.turn >= WINTER_START;
}
// ---------------------------------------------------------------- Arrivals, withdrawals and renamings
// js/mapdata.js, unitEvents (research/geo/units/arrivals.json; full-map talk 15): each by scenario, turn and the side
// whose turn it begins. A unit arrives on its entry hexes (B4M_MAP.entries) with the strength and fatigue of its
// arrival; a withdrawn unit leaves the map: it is not destroyed (no losses) and is never rebuilt; a renamed unit keeps
// its strength and fatigue. unit.title is the event whose name the unit bears now (saved with the game).
const UNIT_EVENTS = B4M_MAP.unitEvents || [];
function unitEventsAt(kind, turn, side) {
  return UNIT_EVENTS.filter(function (ev) {
    return ev.kind === kind && ev.turn === turn && (!side || ev.side === side) && ev.scenarios.indexOf(scenarioId) > -1;
  });
}
function unitById(id) {
  return (
    b4mUnits.find(function (u) {
      return u.id === id;
    }) || null
  );
}
// The last turn a unit arrives on in this scenario (0: it does not arrive). Until then it cannot be rebuilt.
function arrivalTurnOf(id) {
  let t = 0;
  for (const ev of UNIT_EVENTS) "arrive" === ev.kind && ev.unit === id && ev.scenarios.indexOf(scenarioId) > -1 && (t = Math.max(t, ev.turn));
  return t;
}
// The units arriving at the start of this side's turn that are not on the map yet
function arrivalsDue(turn, side) {
  return unitEventsAt("arrive", turn, side).filter(function (ev) {
    const u = unitById(ev.unit);
    return u && !u.position;
  });
}
// A scenario that begins on 2 October: a Russian unit not on the map that never arrives in it is out of it (absent)
function markAbsentUnits() {
  for (const u of b4mUnits) (u.absent = !u.position && "soviet" === u.army && !arrivalTurnOf(u.id)), delete u.title, delete u.arrived;
}
// The name of the unit or of the event, in the language of the page
function eventUnitName(ev) {
  return ev.name ? L(ev.name.en, ev.name.zh) : unitName(unitById(ev.unit));
}
function eventPlace(ev) {
  return ev.place ? L(ev.place.en, ev.place.zh) : "";
}
// Where an arriving unit may be put: its entry hexes that hold no unit, are not a city held by the enemy and are in the
// game this turn (next to the enemy as well: the units came where they came). When none will do, the nearest hexes
// that would take a replacement of its side: in communication, out of the enemy's zone of control (and, while the
// Germans set up, not a black cross).
function entryHexes(u) {
  const usable = function (h) {
      return (
        h &&
        "off" !== h.terrain &&
        !lookupUnit(h) &&
        !(h.city && "none" !== h.city && h.control && h.control !== u.army) &&
        !("setup" === currentTurn.phase && h.germanStart)
      );
    },
    own = (B4M_MAP.entries[u.id] || [])
      .map(function (p) {
        return grid.get({ x: p[0], y: p[1] });
      })
      .filter(usable);
  if (own.length || !(B4M_MAP.entries[u.id] || []).length) return own;
  const at = B4M_MAP.entries[u.id].map(function (p) {
      return grid.get({ x: p[0], y: p[1] });
    }),
    far = function (h) {
      return Math.min.apply(
        null,
        at.map(function (a) {
          return a.distance(h);
        }),
      );
    },
    near = b4mGrid
      .map(function (e) {
        return grid.get({ x: e.x, y: e.y });
      })
      .filter(function (h) {
        return usable(h) && !isEZOC(h, u.army);
      })
      .sort(function (a, b) {
        return far(a) - far(b) || a.y - b.y || a.x - b.x;
      }),
    out = [];
  for (const h of near) {
    if (out.length && far(h) > far(out[0])) break;
    isInCommunication(h, u.army) && out.push(h);
  }
  return out;
}
// An arriving unit takes the strength, fatigue and name of its arrival; it begins its turn with that fatigue
// (processTurnFatigue leaves it as it is)
function prepareArrival(ev) {
  const u = unitById(ev.unit);
  if (!u) return null;
  ((u.absent = !1), (u.strength = ev.strength || "full"), (u.fatigue = ev.fatigue || 0), (u.ski = !1), (u.fought = !1), (u.moved = !1), (u.arrived = currentTurn.turn));
  ev.name ? (u.title = ev.id) : delete u.title;
  return u;
}
function placeUnitOn(u, h) {
  const c = hexCenterPx(h);
  ((u.position = { x: h.x, y: h.y }), drawUnit(board, u, c.x - 30, c.y - 30));
}
// A withdrawn unit leaves the map without a loss and stays out of the game (the dispatch says why)
function withdrawUnit(u) {
  if (u.position) {
    const c = hexCenterPx(grid.get(u.position));
    (clearUnit(board, u, c.x - 40, c.y - 40), countersHighlights.clearRect(c.x - 40, c.y - 40, 80, 80));
  }
  ((u.position = null), (u.absent = !0), (u.fought = !1), (u.moved = !1), delete u.arrived);
}
// At the start of a side's turn: the withdrawals, then the renamings; the Germans' arrivals are put on the map at once
// (the Russians place theirs in the reinforcement step). One banner tells what changed; a withdrawal has its dispatch.
// Done once: decisions.unitEvents[event id] = the turn.
function unitEventsAtTurnStart(side) {
  const turn = currentTurn.turn,
    done = decisions.unitEvents || (decisions.unitEvents = {}),
    fresh = function (ev) {
      return !done[ev.id] && ((done[ev.id] = turn), !0);
    },
    lines = [],
    gone = [];
  for (const ev of unitEventsAt("withdraw", turn, side).filter(fresh)) {
    const u = unitById(ev.unit);
    if (!u || u.absent) continue;
    const name = unitName(u),
      was = !!u.position;
    (withdrawUnit(u), gone.push({ ev: ev, name: name, onMap: was }), lines.push(L("Withdrawn: ", "撤下：") + name));
  }
  for (const ev of unitEventsAt("rename", turn, side).filter(fresh)) {
    const u = unitById(ev.unit);
    if (!u || u.absent) continue;
    const before = unitName(u);
    ((u.title = ev.id), lines.push(L("New designation: " + before + " → " + unitName(u), "番号变更：" + before + " → " + unitName(u))), redrawUnit(u));
  }
  for (const ev of arrivalsDue(turn, side).filter(fresh)) {
    const u = prepareArrival(ev);
    if (!u) continue;
    if ("german" === side) {
      const h = entryHexes(u)[0];
      if (!h) continue;
      placeUnitOn(u, h);
    }
    lines.push(arrivalLine(ev));
  }
  lines.length && unitEventsBanner(side, lines);
  gone.length && showWithdrawalDispatches(side, gone);
  return lines;
}
function arrivalLine(ev) {
  const u = unitById(ev.unit),
    p = eventPlace(ev);
  return (
    L("Arrives: ", "到达：") +
    unitName(u) +
    (p ? L(" at " + p, "，" + p) : "") +
    L("full" === u.strength ? " (full strength" : " (reduced", "full" === u.strength ? "（满编" : "（减员") +
    (u.fatigue ? L(", fatigue " + u.fatigue + ")", "，疲劳 " + u.fatigue + "）") : L(")", "）"))
  );
}
// The banner of the changes in the order of battle, in the style of each side's staff
function unitEventsBanner(side, lines) {
  showEventBanner(
    '<small class="banner_kicker">' +
      ("soviet" === side ? "Изменения в боевом составе" : "Änderung der Kriegsgliederung") +
      '</small><img src="img/' +
      side +
      '_marker.png" />' +
      L("Changes in the order of battle", "战斗编成变更") +
      "<span>" +
      lines.join("<br>") +
      "</span>",
    9e3,
  );
}
// The name a unit bore on a turn of this scenario (before that turn's events: "before"), in the language of the page
function unitNameAt(id, turn, before) {
  let ev = null;
  for (const x of UNIT_EVENTS)
    x.unit === id && x.name && (before ? x.turn < turn : x.turn <= turn) && x.scenarios.indexOf(scenarioId) > -1 && (!ev || x.turn >= ev.turn) && (ev = x);
  return ev ? L(ev.name.en, ev.name.zh) : unitName(unitById(id), !0);
}
// The units arriving this turn, named for a dispatch ("the 10th Army and the Kostenko Operational Group")
function arrivalsNamed(turn, side) {
  const evs = arrivalsDue(turn, side),
    list = function (names, comma, and) {
      return names.length > 1 ? names.slice(0, -1).join(comma) + and + names[names.length - 1] : names[0] || "";
    };
  return L(
    list(
      evs.map(function (ev) {
        return "the " + (ev.name ? ev.name.en : unitName(unitById(ev.unit)));
      }),
      ", ",
      " and ",
    ),
    list(
      evs.map(function (ev) {
        return ev.name ? ev.name.zh : unitNameZh(unitById(ev.unit));
      }),
      "、",
      "和",
    ),
  );
}
// Soviet party-history collections of the 1960s record detachments fighting behind the German lines since
// the summer of 1941, among them the Klintsy detachment west of Bryansk (fighting since 20 August) and the
// «Alexei» detachment on the border of the Smolensk and Kalinin regions. Others were left behind in advance
// and went into the forests when their town fell: in Bryansk the city detachment of I. Kravtsov (150 men in
// five groups, with its bases chosen in the forests beforehand), in Rzhev, Vyazma and the Mozhaisk district.
// where they are: js/mapdata.js (deploy.partisans), the same in both scenarios that begin on 2 October
const INITIAL_PARTISANS = B4M_MAP.deploy.partisans,
  // the towns that have a group and its strength are in js/mapdata.js (cities, stayBehind); its name is here
  STAY_BEHIND_TEXT = {
    bryansk: { en: "The Bryansk city detachment of I. Kravtsov, 150 men in five groups", zh: "克拉夫佐夫的布良斯克市游击队，150 人，编为 5 个组" },
    rzhev: { en: "The Rzhev detachment, into the Opekalovskaya forest", zh: "勒热夫游击队，转入奥佩卡洛夫斯卡亚林区" },
    vyazma: { en: "The Vyazma district detachment, formed from the destroyer battalion", zh: "由歼击营改编的维亚济马区游击队" },
    mozhaisk: { en: "The Mozhaisk district detachment", zh: "莫扎伊斯克区游击队" },
  },
  // by the "x,y" key of the town, the form of the saved games (stayBehindPending, stayBehindDone)
  STAY_BEHIND = cityTable(function (c, id) {
    return c.stayBehind ? Object.assign({ strength: c.stayBehind }, STAY_BEHIND_TEXT[id]) : void 0;
  });
let stayBehindPending = [],
  stayBehindDone = [];
// A town of the list falls: its group will go into the forests (if the Red Army retakes the town first, it stays)
function stayBehindTownChanged(hex, to) {
  const key = hex.x + "," + hex.y,
    k = stayBehindPending.indexOf(key);
  if (!STAY_BEHIND[key]) return;
  "german" === to
    ? stayBehindDone.indexOf(key) < 0 && k < 0 && stayBehindPending.push(key)
    : k > -1 && stayBehindPending.splice(k, 1);
}
// The nearest empty forest hex within 2 hexes of the town, not next to German units
function stayBehindHex(key) {
  const c = key.split(","),
    town = grid.get({ x: +c[0], y: +c[1] });
  return (
    b4mGrid
      .map(function (e) {
        return grid.get({ x: e.x, y: e.y });
      })
      .filter(function (e) {
        return forestHex(e) && !lookupUnit(e) && !partisanAt(e) && !isEZOC(e, "soviet") && town.distance(e) <= 2;
      })
      .sort(function (e, t) {
        return town.distance(e) - town.distance(t);
      })[0] || null
  );
}
// At the start of the Russian reinforcement step the groups of the fallen towns go into the forests; they act
// from the next turn. A group with no free forest near its town waits for one.
function raiseStayBehind() {
  const notes = [];
  for (const key of stayBehindPending.slice()) {
    if (partisans.length >= MAX_PARTISANS) break;
    const h = stayBehindHex(key);
    if (!h) continue;
    const g = STAY_BEHIND[key];
    (partisans.push({ x: h.x, y: h.y, strength: g.strength, acted: !0 }),
      stayBehindPending.splice(stayBehindPending.indexOf(key), 1),
      stayBehindDone.push(key),
      notes.push(L(g.en, g.zh)));
  }
  notes.length &&
    (partisanWarStarts(),
    drawPartisans(),
    showEventBanner(
      '<small class="banner_kicker">Все, как один, на защиту Отчизны!</small><img src="img/soviet_marker.png" />' +
        L("The stay-behind groups go into the forests", "留守游击队转入森林") +
        "<span>" +
        notes.join(L("; ", "；")) +
        L(". They act from the next turn.", "。它们从下回合起行动。") +
        "</span>",
      8e3,
    ));
  return notes;
}
function hasReinforcementStep(e) {
  return (
    !!SPECIAL_ARRIVALS[e] ||
    partisans.length > 0 ||
    stayBehindPending.length > 0 ||
    UNIT_EVENTS.some(function (ev) {
      return ev.turn === e && "soviet" === ev.side && ev.scenarios.indexOf(scenarioId) > -1;
    })
  );
}
function hasPartisan(e) {
  return (
    !!e &&
    partisans.some(function (t) {
      return t.x === e.x && t.y === e.y;
    })
  );
}
function nearPartisans(e) {
  if (!e) return !1;
  if (hasPartisan(e)) return !0;
  for (const t of grid.neighborsOf(e)) if (t && hasPartisan(t)) return !0;
  return !1;
}
// A pair of skis drawn left of the unit symbol, in the counter's own line style (k: scale, 1 = 60 px counter)
function drawSkiPair(e, t, n, i, colour) {
  (e.save(), (e.strokeStyle = colour || "#211c21"), (e.lineCap = "round"), (e.lineWidth = 1.15 * i));
  for (const o of [28.2, 31.6])
    (e.beginPath(),
      e.moveTo(t + 15.2 * i, n + o * i),
      e.lineTo(t + 6.8 * i, n + o * i),
      e.quadraticCurveTo(t + 4.2 * i, n + o * i, t + 3.8 * i, n + (o - 2.4) * i),
      e.stroke());
  e.restore();
}
// on the crimson counter the skis are drawn in its gold
function drawSkiBadge(e, t, n) {
  drawSkiPair(e, t, n, 1, "#f4cf5c");
}
// A partisan band. The badge has the colours of the flag of the USSR, red with the gold hammer and sickle.
// On it a partisan kneels and aims his rifle, bayonet fixed, after the photograph of the partisans of the
// Borovsk district by V. Zunin (Moscow region, 1941), in the fur cap with ear flaps and the red star, and boots.
function piPoly(e, p) {
  e.moveTo(p[0][0], p[0][1]);
  for (let n = 1; n < p.length; n++) e.lineTo(p[n][0], p[n][1]);
  e.closePath();
}
function piBody(e) {
  (e.beginPath(),
    e.ellipse(46, 29, 8.3, 9, -0.35, 0, 2 * Math.PI),
    piPoly(e, [[50, 24], [55.5, 27.5], [54.5, 29.5], [56, 31], [53.5, 35], [50, 36]]),
    piPoly(e, [[38, 25], [52, 31], [60, 42], [58, 56], [44, 64], [30, 62], [22, 50], [26, 35]]),
    piPoly(e, [[50, 36], [70, 38], [72, 43], [52, 46]]),
    piPoly(e, [[44, 44], [56, 46], [58, 52], [46, 54]]),
    piPoly(e, [[40, 58], [60, 64], [64, 70], [62, 74], [50, 74], [38, 68]]),
    piPoly(e, [[28, 58], [40, 64], [36, 82], [33, 84], [28, 82], [26, 80]]));
}
// the boots: the front one upright, toe forward; the back one lying on its instep, toe pointing back
function piBoots(e) {
  (e.beginPath(),
    piPoly(e, [[49.5, 71.5], [62.5, 71.5], [60.5, 84], [63.5, 86.5], [65, 89], [65, 91.5], [48.5, 91.5], [48.5, 87.5], [50.5, 84]]),
    piPoly(e, [[35.5, 85], [34, 80], [22, 80.5], [15, 82.5], [9, 85], [5.5, 88], [6, 91.5], [35, 91.5]]));
}
function piCuffs(e) {
  (e.beginPath(), e.moveTo(49.8, 74.3), e.lineTo(62.2, 74.3), e.moveTo(31.2, 80.3), e.lineTo(32, 91));
}
// the cap: the cloth crown, the fur of the turned-up flaps and the ear flap hanging down
function piCrown(e) {
  (e.beginPath(), e.roundRect(37.5, 8.5, 18, 7, 3));
}
function piFur(e) {
  (e.beginPath(), e.roundRect(33, 12.5, 27.5, 12.5, 4.5), e.roundRect(34.5, 21, 8.5, 15, 4));
}
function piStar(e, cx, cy, R) {
  e.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5,
      q = k % 2 ? 0.42 * R : R;
    e.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a));
  }
  e.closePath();
}
function piSeg(e, w, a, b, c, d) {
  ((e.lineWidth = w), e.beginPath(), e.moveTo(a, b), e.lineTo(c, d), e.stroke());
}
function piRifle(e, k) {
  (piSeg(e, 3.6 + k, 40, 47, 90, 28), piSeg(e, 1.8 + 0.6 * k, 90, 28, 98, 25), piSeg(e, 5.5 + k, 37, 48.5, 50, 43.5));
}
// The hammer and sickle of the Soviet flag, drawn in a box of size s at (x, y)
function hammerAndSickle(e, x, y, s, col) {
  const d = Math.PI / 180;
  (e.save(),
    e.translate(x, y),
    e.scale(s / 100, s / 100),
    (e.fillStyle = col),
    (e.strokeStyle = col),
    e.beginPath(),
    e.arc(52, 48, 30, 135 * d, -125 * d, !0),
    e.arc(49, 45, 23, -125 * d, 135 * d, !1),
    e.closePath(),
    e.fill(),
    (e.lineCap = "round"),
    piSeg(e, 9, 17, 83, 30, 70),
    (e.lineCap = "butt"),
    piSeg(e, 8, 34, 34, 80, 80),
    e.translate(32, 32),
    e.rotate(-Math.PI / 4),
    e.fillRect(-17, -7, 34, 13),
    e.restore());
}
// A partisan band: a counter of the Red Army in the same look as the armies, crimson and gold, with the gold
// hammer and sickle, the NATO symbol of an infantry unit marked as partisans (п/о, a partisan detachment) and the
// strength of the band
function drawPartisanMarker(e, t, n, i, s) {
  const o = 1.5 * i,
    r = t - o / 2,
    a = n - o / 2,
    gold = "#f4cf5c";
  (e.save(), e.translate(r, a), e.scale(o / 120, o / 120), e.beginPath(), e.roundRect(2, 2, 116, 116, 9));
  const g = e.createLinearGradient(0, 0, 120, 120);
  (g.addColorStop(0, "#bc2228"),
    g.addColorStop(1, "#a8141c"),
    (e.fillStyle = g),
    e.fill(),
    (e.lineWidth = 2.5),
    (e.strokeStyle = "rgba(0,0,0,0.5)"),
    e.stroke(),
    hammerAndSickle(e, 87, 4, 27, gold),
    (e.fillStyle = gold),
    (e.font = "bold 15px 'Bahnschrift Condensed', 'Arial Narrow', Arial, sans-serif"),
    (e.textAlign = "center"),
    (e.textBaseline = "alphabetic"),
    e.fillText("ПАРТИЗАНЫ", 48, 26),
    (e.lineWidth = 3.8),
    (e.strokeStyle = gold),
    e.strokeRect(29, 33, 46, 28),
    e.beginPath(),
    e.moveTo(29, 33),
    e.lineTo(75, 61),
    e.moveTo(75, 33),
    e.lineTo(29, 61),
    e.stroke(),
    e.save(),
    e.translate(88, 47),
    e.rotate(-Math.PI / 2),
    (e.font = "bold 16px 'Bahnschrift SemiBold Condensed', 'Arial Narrow', Arial, sans-serif"),
    (e.textBaseline = "middle"),
    e.fillText("п/о", 0, 0),
    e.restore(),
    s &&
      ((e.font = "bold 40px 'Bahnschrift SemiBold Condensed', 'Arial Narrow', Arial, sans-serif"),
      (e.textAlign = "center"),
      (e.textBaseline = "alphabetic"),
      e.fillText(String(s), 60, 106)),
    e.restore());
}
function drawPartisans() {
  const e = document.getElementById("partisan_markers");
  if (!e || !e.width) return;
  const t = e.getContext("2d");
  t.clearRect(0, 0, e.width, e.height);
  for (const n of partisans) {
    const i = grid.get(n);
    if (!i) continue;
    const o = hexCenterPx(i);
    drawPartisanMarker(t, o.x, o.y, 40, n.strength || 1);
  }
  // Railways blown up by the partisans: a red cross on the right of the hex
  for (const n of railCuts) {
    const i = grid.get(n);
    if (!i) continue;
    const o = hexCenterPx(i);
    (t.save(),
      (t.lineCap = "round"),
      t.beginPath(),
      t.moveTo(o.x + 33, o.y - 7),
      t.lineTo(o.x + 47, o.y + 7),
      t.moveTo(o.x + 47, o.y - 7),
      t.lineTo(o.x + 33, o.y + 7),
      (t.strokeStyle = "#ffffff"),
      (t.lineWidth = 6),
      t.stroke(),
      (t.strokeStyle = "#d9232e"),
      (t.lineWidth = 3.5),
      t.stroke(),
      t.restore());
  }
  // Towns taken by a partisan rising, while the Russians hold them: a small red flag
  for (const n of partisanTowns) {
    const i = grid.get(n);
    if (!i || "soviet" !== i.control) continue;
    const o = hexCenterPx(i);
    (t.save(),
      (t.strokeStyle = "#2b2418"),
      (t.lineWidth = 2.5),
      t.beginPath(),
      t.moveTo(o.x - 30, o.y + 26),
      t.lineTo(o.x - 30, o.y - 2),
      t.stroke(),
      (t.fillStyle = "#d9232e"),
      (t.strokeStyle = "#5a0d12"),
      (t.lineWidth = 1),
      t.beginPath(),
      t.moveTo(o.x - 29, o.y - 2),
      t.lineTo(o.x - 12, o.y + 4),
      t.lineTo(o.x - 29, o.y + 10),
      t.closePath(),
      t.fill(),
      t.stroke(),
      t.restore());
  }
  scheduleStatusRefresh();
}
function drawReinforcementTokens(e, t, n) {
  ((e.width = Math.max(300, 70 * n)), (e.height = 80), (e.style.display = "block"));
  const i = e.getContext("2d");
  i.clearRect(0, 0, e.width, e.height);
  for (let o = 0; o < n; o++)
    "ski" === t
      ? (i.drawImage(document.getElementById("soviets"), 120, 0, 120, 120, 65 * o + 10, 10, 60, 60),
        drawSkiBadge(i, 65 * o + 10, 10))
      : drawPartisanMarker(i, 65 * o + 40, 40, 30, 1);
}
// ---------------------------------------------------------------- Unit status display (supply markers, unit card, supply view)
let supplyView = !1,
  fatigueView = !1,
  menView = !1,
  statusRefreshTimer = null;
// Same rule as isInCommunication, computed for the whole map at once: a single search outward from the map edge
// gives, for every hex, the shortest open path to the edge; a unit is in communication if a neighbouring hex
// reaches the edge within its step budget (the budget isInCommunication starts with).
let commTopology = null;
// The hex layout never changes, so the neighbour lists are built once
function getCommTopology() {
  if (commTopology) return commTopology;
  const e = new Map(),
    t = new Map();
  for (const t of b4mGrid) {
    const n = grid.get({ x: t.x, y: t.y });
    n && "off" !== n.terrain && e.set(t.x + "," + t.y, n);
  }
  for (const [n, i] of e)
    t.set(
      n,
      grid
        .neighborsOf(i)
        .filter(function (e) {
          return e && "off" !== e.terrain;
        })
        .map(function (e) {
          return e.x + "," + e.y;
        }),
    );
  return (commTopology = { hexes: e, neighbors: t });
}
// ---------------------------------------------------------------- The boundary of Army Group North
// North-west of the map lay the sector of Army Group North; the boundary between the army groups moved during the
// battle (js/mapdata.js, offTurns: the line of 2 October for turns 1-2, that of 17 October for turn 3, the line from
// 29 October on), so a few hexes of the north edge are out of the game on some turns only. On a turn they are "off"
// like the hexes beyond the edge of the map: no unit enters them, no line of communication runs through them; their
// own terrain comes back when the boundary has moved away. (The hexes out of the game on every turn are "off" in the
// map data itself.) The list of each turn only grows smaller, so no unit ever stands on a hex that goes out of play.
const TURN_OFF = (B4M_MAP.offTurns || []).filter(function (o) {
    return !o.record;
  }),
  TURN_OFF_LAND = new Map();
for (const o of TURN_OFF)
  for (const p of o.hexes) {
    const k = p[0] + "," + p[1],
      d = b4mGrid.find(function (h) {
        return h.x === p[0] && h.y === p[1];
      });
    d && "off" !== d.terrain && TURN_OFF_LAND.set(k, { data: d, hex: grid.get({ x: p[0], y: p[1] }), land: d.terrain });
  }
let turnOffKey = null;
// the "x,y" keys of the hexes out of the game on that turn only (turn 0, before a game, counts as turn 1)
function turnOffHexes(turn) {
  const t = Math.max(1, turn || 0),
    s = new Set();
  for (const o of TURN_OFF)
    if (o.turns.indexOf(t) > -1)
      for (const p of o.hexes) {
        const k = p[0] + "," + p[1];
        TURN_OFF_LAND.has(k) && s.add(k);
      }
  return s;
}
// puts the hexes of the boundary in or out of the game for the turn (called whenever the turn is set)
function applyTurnOff(turn) {
  const off = turnOffHexes(turn),
    key = Array.from(off).sort().join(";");
  if (key === turnOffKey) return;
  turnOffKey = key;
  for (const [k, e] of TURN_OFF_LAND) {
    const t = off.has(k) ? "off" : e.land;
    ((e.data.terrain = t), e.hex && (e.hex.terrain = t));
  }
  commTopology = null;
}
applyTurnOff(1);
function communicationMap(e, t) {
  const n = "german" === e ? "soviet" : "german",
    { hexes: i, neighbors: o } = getCommTopology(),
    r = new Map(),
    a = new Set(),
    ph = new Set(),
    l = "soviet" === e ? "sovietReplacement" : "germanReplacement";
  for (const e of b4mUnits) e.position && r.set(e.position.x + "," + e.position.y, e.army);
  // Partisan hexes (ph) and, with the ring around them, the hexes where they supply the Red Army (a);
  // both are empty when partisans are ignored. A band has no zone of control: German lines of
  // communication are cut only by the band's own hex.
  if (!0 !== t)
    for (const e of partisans) {
      const t = e.x + "," + e.y;
      (a.add(t), ph.add(t));
      for (const e of o.get(t) || []) a.add(e);
    }
  const s = function (t) {
      return (
        r.get(t) !== n &&
        !o.get(t).some(function (e) {
          return r.get(e) === n;
        }) &&
        !("german" === e && ph.has(t))
      );
    },
    c = new Map(),
    d = [];
  for (const [e, t] of i) t[l] && s(e) && (c.set(e, 0), d.push(e));
  for (; d.length > 0; ) {
    const e = d.shift(),
      t = c.get(e);
    for (const n of o.get(e)) c.has(n) || !s(n) || (c.set(n, t + 1), d.push(n));
  }
  return function (t) {
    // a hex out of the game this turn (the sector of Army Group North) is in nobody's communication
    if (!o.has(t.x + "," + t.y)) return !1;
    if (t[l]) return !0;
    const n = t.x + "," + t.y;
    if ("soviet" === e && a.has(n)) return !0;
    const i = "soviet" === e ? 10 * (B4M_MAP.cols - 1 - t.x) : 10 * t.x;
    return (o.get(n) || []).some(function (e) {
      return c.has(e) && 1 + c.get(e) <= i;
    });
  };
}
function supplyContext() {
  let e = null,
    t = null;
  return {
    soviet: communicationMap("soviet"),
    german: communicationMap("german"),
    sovietNoPartisans: function (t) {
      return (e = e || communicationMap("soviet", !0))(t);
    },
    germanNoPartisans: function (e) {
      return (t = t || communicationMap("german", !0))(e);
    },
  };
}
// Supply status of a unit on the map, based on the "in communication" rule
// Supply status of a unit on the map, based on the "in communication" rule
// ---------------------------------------------------------------- Smolensk, the supply base of Army Group Centre
// The converted standard-gauge railway reached Smolensk on 16 August 1941, and Smolensk was the main forward base
// of Army Group Centre: the trains unloaded there and trucks carried everything on to the front, 250 to 300 km by
// November. For Typhoon the army group laid in depots at Gomel, Roslavl, Smolensk and Vitebsk (K. Reinhardt,
// Die Wende vor Moskau, 1972); to fill them it needed 27 trains a day in September and 29 in October, and got 22
// at the end of September and in October, 20 in November. On the map Smolensk and Roslavl are railheads from the
// start (Gomel and Vitebsk lie off it); the converted line was used as far as Vyazma from 23 October 1941, the 2nd
// Army unloaded at Bryansk from 21 October, Orel was a forward base once the mud had frozen, and in December Kursk
// was the only railhead of the 2nd Army (research/fullmap_railheads.md: turns 4, 4, 5 and 8). A German
// unit too far from a railhead cannot recover fatigue; while Smolensk is lost or cut off, no German unit recovers
// and the Germans get no replacements.
// The railheads are the cities with a railhead in js/mapdata.js, in its order: the supply base (Smolensk), the depots
// used from the start, and those opened on a later turn (from).
const RAILHEADS = cityIds()
    .filter(function (id) {
      return !!CITIES[id].railhead;
    })
    .map(function (id) {
      const r = CITIES[id].railhead;
      return { id: id, pos: cityPos(id), from: r.from || 1, base: !!r.base, depot: !!CITIES[id].depot };
    }),
  SMOLENSK = RAILHEADS.find(function (r) {
    return r.base;
  }).pos,
  RAILHEAD_RANGE = 6,
  RAILHEAD_RANGE_MUD = 4;
// ---------------------------------------------------------------- Moscow, the regulating station of the fronts
// Ten railway lines met in Moscow; most supplies for the Western Front were sent there first and distributed
// from its stations ("in essence Moscow was the regulating station", I. V. Kovalev). The government left for
// Kuibyshev on 15 October 1941 and 498 factories were evacuated, but the front depots stayed in and around
// Moscow, with 57 hospitals in the city. Its defences make it the hardest city to take; if it fell, the Germans
// would find the factories and depots blown up, as the State Defence Committee had ordered. (The evacuation
// trains filled the lines to the east, Gorky and Moscow-Ryazan, and held back the reserves coming from the rear;
// within the front the railways still moved 10 to 12 troop trains a day, Kovalev: no limit on rail movement.)
const MOSCOW = cityPos("moscow"),
  MOSCOW_DEPOT_RANGE = 2;
function moscowLost() {
  return "soviet" !== grid.get(MOSCOW).control;
}
// Once the Germans have taken Moscow it is a ruin for good: the Russians blew up the factories, the depots and the
// metro before they gave it up, and the Germans set about what they had planned for the city. Whoever holds it
// afterwards holds an ordinary town: no defences of the capital, no air defence, no stocks, no depots.
function moscowRuined() {
  return !!decisions.moscowFall;
}
// Russian units 1 or 2 hexes from a Russian Moscow in communication: supplied straight from its depots
function moscowDepotsReach(hex, ctx) {
  const m = grid.get(MOSCOW),
    d = m.distance(hex);
  return !moscowRuined() && "soviet" === m.control && d >= 1 && d <= MOSCOW_DEPOT_RANGE && (ctx || supplyContext()).soviet(m);
}
// The battle being fought is against the Russian garrison of Moscow
function moscowGarrison() {
  const d = currentBattle && currentBattle.defendingUnit;
  return !!d && "soviet" === d.army && "moscow" === grid.get(d.position).city && !moscowRuined();
}
// ---------------------------------------------------------------- Air superiority and interdiction
// Turns 1-2: Luftflotte 2 holds the sky (more than 4,000 sorties in the first five days of Typhoon; on 10 October
// 537 sorties against the Western Front breaking out of the Vyazma pocket). Turns 3-4: the German forward
// airfields sink in the mud while the Soviets fly from the permanent airfields around Moscow. Turn 5: rough
// parity, part of Luftflotte 2 leaves for the Mediterranean and the Soviets gather some 1,000 aircraft around
// Moscow. Turns 6-7: the balance tips to the Soviets. Turns 8-9: the Soviet air force holds the sky (about 1,000
// aircraft against some 600; Soviet accounts speak of operational air superiority from 5 December, and the
// retreating German columns jammed on the roads are bombed day and night).
// In the movement phases (rail and panzer movement included) and in its retreats after combat, each unit that
// moves is bombed on a die roll up to the enemy air strength less the cover of the most exposed hex of its march:
// 2 fatigue points at once.
const AIR_STRENGTH = {
    1: { german: 3, soviet: 1 },
    2: { german: 3, soviet: 1 },
    3: { german: 1, soviet: 2 },
    4: { german: 1, soviet: 2 },
    5: { german: 2, soviet: 2 },
    6: { german: 1, soviet: 2 },
    7: { german: 1, soviet: 2 },
    8: { german: 1, soviet: 3 },
    9: { german: 1, soviet: 4 },
  },
  INTERDICTION_FATIGUE = 2;
function airStrength(army) {
  const a = AIR_STRENGTH[currentTurn.turn];
  return a ? a[army] : 0;
}
function airSuperiority() {
  const g = airStrength("german"),
    s = airStrength("soviet");
  return g > s ? "german" : s > g ? "soviet" : null;
}
function moscowAirUmbrella(hex) {
  const m = grid.get(MOSCOW);
  return !moscowRuined() && "soviet" === m.control && m.distance(hex) <= 2;
}
// A hex with forest: a forest, or a fortified line in a forest (the map data keep the land under a line: under).
// Out of combat such a line counts as forest for both sides: movement, cover from the aircraft, the partisans. In
// combat it counts as forest for a German defender; a Russian one has the line itself, one column, not added to the
// forest (DECISIONS 2026-11-29, plan B).
function forestHex(hex) {
  return !!hex && ("forest" === hex.terrain || ("fortification" === hex.terrain && "forest" === hex.under));
}
// ---------------------------------------------------------------- Water obstacles
// An edge of a hex may be a narrow water obstacle (a river, the canal, a narrow reach of a reservoir: river), a wide
// one (a reservoir or a lake more than 1 km wide: wide), a dam crossing (the road over a dam: dam, B4M_MAP.dams) or
// part of an inundated sector (B4M_MAP.waterGroups). The dam events set the state of the dams and inundations:
//   decisions.dams[id]                         the dam has been blown: its crossing is gone for good
//   decisions.floods[group] = { from, to }     the sector is under water from turn "from" to turn "to"
// With neither of them every dam stands and nothing is under water.
// The columns a modifier of a battle moves the odds left; every one not named here moves them one column.
const MODIFIER_COLUMNS = { wide: 2, flood: 2 };
function damBlown(id) {
  return !!(decisions && decisions.dams && decisions.dams[id]);
}
function floodedEdge(hex, dir) {
  const f = decisions && decisions.floods,
    groups = B4M_MAP.waterGroups || {};
  if (!f) return !1;
  for (const g in f) {
    const s = f[g];
    if (!s || !groups[g] || currentTurn.turn < s.from || currentTurn.turn > s.to) continue;
    if (
      groups[g].some(function (e) {
        return e[0] === hex.x && e[1] === hex.y && e[2] === dir;
      })
    )
      return !0;
  }
  return !1;
}
// the water an attack crosses on this edge of the defender's hex (dir: the side of the attacker):
// "flood", "dam", "wide", "river" or null (no water)
function waterKind(hex, dir) {
  if (floodedEdge(hex, dir)) return "flood";
  const id = hex.dam && hex.dam[dir],
    dam = id && B4M_MAP.dams ? B4M_MAP.dams[id] : null;
  // a dam crossing counts as narrow water; once the dam is blown, as the water it held back
  if (dam && dam.passage) return damBlown(id) ? (dam.wide ? "wide" : "river") : "dam";
  if (hex.wide && hex.wide.indexOf(dir) > -1) return "wide";
  return hex.river && hex.river.indexOf(dir) > -1 ? "river" : null;
}
// the columns the odds move left for an attack across this edge: 0, 1 or 2
function waterShift(hex, dir) {
  const k = waterKind(hex, dir);
  return k ? MODIFIER_COLUMNS[k] || 1 : 0;
}
// The cover a unit finds against the enemy aircraft: forests (a fortified line in a forest too), towns and, for
// the Russians, the fortified lines hide it (1); major cities and, for the Russians, the air defence of Moscow
// within 2 hexes of it (the 6th Fighter Corps and the guns) protect it better (2); the Russian garrison of Moscow
// is out of their reach
function airCover(army, hex) {
  if ("soviet" === army && "moscow" === hex.city && "soviet" === hex.control && !moscowRuined()) return 99;
  let c = 0;
  (forestHex(hex) || (hex.city && "none" !== hex.city) || ("soviet" === army && "fortification" === hex.terrain)) && (c = 1);
  isMajorCity(hex) && (c = 2);
  "soviet" === army && moscowAirUmbrella(hex) && (c = 2);
  return c;
}
function airHitNumber(army, hex) {
  return Math.max(0, airStrength("soviet" === army ? "german" : "soviet") - airCover(army, hex));
}
// A unit that has just marched in a movement phase, or retreated after a battle, faces the enemy aircraft: on a
// die roll up to the enemy air strength less the cover of the most exposed hex of its march, it is bombed and
// gains 2 fatigue at once (an advance after combat is not exposed)
function airInterdiction(unit, route, retreat) {
  const marching = ("movement" === currentTurn.phase || "special movement" === currentTurn.phase) && unit.army === currentTurn.army;
  if (!route.length || !(marching || retreat)) return;
  const u = b4mUnits[b4mUnitsIndex(unit)];
  if (!u || !u.position) return;
  let need = 0;
  for (const p of route) need = Math.max(need, airHitNumber(u.army, grid.get(p)));
  if (need < 1 || Math.floor(6 * Math.random()) + 1 > need) return;
  const by = "soviet" === u.army ? "german" : "soviet";
  // the mark stays on the counter until the end of this phase
  (addFatigue(u, INTERDICTION_FATIGUE),
    (u.bombed = { turn: currentTurn.turn, army: currentTurn.army, phase: currentTurn.phase, by: by }),
    playAirAttack(by),
    announceAirAttack(by, u, retreat),
    scheduleStatusRefresh());
}
let airSoundUntil = 0;
// The sound of the air attack: the dive of the Ju 87 or the Il-2 flying over (one at a time)
function playAirAttack(by) {
  const ctx = audioReady();
  if (!ctx || !ctx.recordings || ctx.currentTime < airSoundUntil) return;
  const b = ctx.recordings["german" === by ? "stuka" : "shturmovik"];
  if (!b) return;
  airSoundUntil = ctx.currentTime + 4;
  if ("german" === by) return void playPass(ctx, b, ctx.currentTime + 0.05, Math.min(b.duration - 0.1, 7), 1, { offset: 0, fadeIn: 0.15, fadeOut: 1.5 });
  // the shturmovik flies over at low level: it comes, roars overhead and goes, its pitch falling as it passes
  const src = ctx.createBufferSource(),
    g = ctx.createGain(),
    t0 = ctx.currentTime + 0.05,
    len = Math.min(b.duration - 0.6, 6.5);
  ((src.buffer = b),
    src.playbackRate.setValueAtTime(1.1, t0),
    src.playbackRate.setValueAtTime(1.1, t0 + 0.45 * len),
    src.playbackRate.linearRampToValueAtTime(0.88, t0 + 0.6 * len),
    g.gain.setValueAtTime(0.04, t0),
    g.gain.exponentialRampToValueAtTime(1.3, t0 + 0.5 * len),
    g.gain.exponentialRampToValueAtTime(0.03, t0 + len),
    g.gain.linearRampToValueAtTime(0, t0 + len + 0.05),
    src.connect(g).connect(audioOut),
    src.start(t0, 0.1),
    src.stop(t0 + len + 0.1));
}
// Each air attack is announced as it happens: which unit was bombed, and what it cost it
function announceAirAttack(by, u, retreat) {
  const name = unitName(u);
  showEventBanner(
    '<small class="banner_kicker">' +
      ("german" === by ? "Воздух!" : "Tiefflieger!") +
      '</small><img src="img/' +
      by +
      '_marker.png" />' +
      ("german" === by
        ? L("Luftwaffe attack: the " + name + " is bombed " + (retreat ? "in its retreat" : "on the move"), "德国空军空袭：" + name + (retreat ? "在撤退中" : "在运动中") + "被炸")
        : L("Soviet air attack: the " + name + " is bombed " + (retreat ? "in its retreat" : "on the move"), "苏联空军空袭：" + name + (retreat ? "在撤退中" : "在运动中") + "被炸")) +
      "<span>" +
      L("+" + INTERDICTION_FATIGUE + " fatigue.", "+" + INTERDICTION_FATIGUE + " 疲劳。") +
      "</span>",
    5e3,
  );
}
// The mark of a unit bombed in this phase: a burst with the falling bomb, and the marking of the
// aircraft that dropped it (the black cross of the Luftwaffe or the red star of the Soviet air force)
// ---------------------------------------------------------------- The marks of the dams (full-map talk 14)
// The two corners of the edge of a hex on that side (flat-topped hexes: N and S edges are level)
const EDGE_NORMALS = { N: [0, -1], NE: [0.866, -0.5], SE: [0.866, 0.5], S: [0, 1], SW: [-0.866, 0.5], NW: [-0.866, -0.5] };
function edgePx(hex, dir) {
  const v = EDGE_NORMALS[dir],
    c = hexCenterPx(hex);
  return hexCornersPx(hex)
    .map(function (p) {
      return { p: p, d: (p.x - c.x) * v[0] + (p.y - c.y) * v[1] };
    })
    .sort(function (a, b) {
      return b.d - a.d;
    })
    .slice(0, 2)
    .map(function (q) {
      return q.p;
    });
}
// one edge of each pair of hexes in a list of edges [x, y, side] (both sides of an edge are listed)
function edgesOnce(edges) {
  const seen = new Set();
  return (edges || []).filter(function (e) {
    const h = grid.get({ x: e[0], y: e[1] });
    if (!h) return !1;
    const m = edgePx(h, e[2]),
      k = Math.round((m[0].x + m[1].x) / 4) + "," + Math.round((m[0].y + m[1].y) / 4);
    return !seen.has(k) && (seen.add(k), !0);
  });
}
// the sectors under water this turn, and the dams blown
function damMarks() {
  const out = { floods: [], dams: [] },
    groups = B4M_MAP.waterGroups || {},
    f = (decisions && decisions.floods) || {};
  for (const g in f) f[g] && groups[g] && currentTurn.turn >= f[g].from && currentTurn.turn <= f[g].to && (out.floods = out.floods.concat(edgesOnce(groups[g])));
  for (const id in (decisions && decisions.dams) || {}) {
    const D = (B4M_MAP.dams || {})[id];
    D && D.passage && D.edges && damBlown(id) && (out.dams = out.dams.concat(edgesOnce(D.edges)));
  }
  return out;
}
function drawDamMarks(ctx) {
  const m = damMarks();
  for (const e of m.floods) {
    const h = grid.get({ x: e[0], y: e[1] });
    drawFloodEdge(ctx, edgePx(h, e[2]));
  }
  for (const e of m.dams) {
    const h = grid.get({ x: e[0], y: e[1] });
    drawBlownDamEdge(ctx, edgePx(h, e[2]));
  }
}
// The marks are drawn in red and blue pencil, as on a staff map of 1941 (style B, chosen by the user on 1 December
// 2026): no regulation sign of the Red Army for a blown dam or an inundation has been found, only the post-war rule
// that inundations are blue whoever made them (research: 兵棋素材/fullmap/shots_14/symbol_research)
function edgeFrame(ends) {
  const a = ends[0],
    b = ends[1],
    len = Math.hypot(b.x - a.x, b.y - a.y),
    ux = (b.x - a.x) / len,
    uy = (b.y - a.y) / len;
  return { a: a, len: len, ux: ux, uy: uy, nx: -uy, ny: ux, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
}
// a word written in pencil beside a mark (Russian, as on the map whatever the language)
function pencilNote(ctx, text, x, y, colour) {
  ctx.save();
  ctx.font = "italic bold 13px 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}
// an inundated edge: three wavy lines of blue pencil along it, and "затопл." (inundated)
function drawFloodEdge(ctx, ends) {
  const g = edgeFrame(ends);
  ctx.save();
  ctx.strokeStyle = "rgba(30, 70, 170, 0.9)";
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  for (const o of [-8, 0, 8]) {
    ctx.beginPath();
    for (let t = 0.08; t <= 0.92; t += 0.01) {
      const d = t * g.len,
        w = Math.sin(d / 3.2) * 2.6,
        x = g.a.x + g.ux * d + g.nx * (o + w),
        y = g.a.y + g.uy * d + g.ny * (o + w);
      t < 0.085 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  pencilNote(ctx, "затопл.", g.mx + g.nx * 20, g.my + g.ny * 20, "#1e46aa");
}
// a blown dam: a cross of red pencil on the middle of the edge, and "взорв." (blown)
function drawBlownDamEdge(ctx, ends) {
  const g = edgeFrame(ends),
    r = 10;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(200, 16, 46, 0.92)";
  for (const [w, j] of [
    [3.2, 0],
    [1.4, 1.2],
  ]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(g.mx - r + j, g.my - r);
    ctx.lineTo(g.mx + r, g.my + r - j);
    ctx.moveTo(g.mx + r - j, g.my - r);
    ctx.lineTo(g.mx - r, g.my + r + j);
    ctx.stroke();
  }
  ctx.restore();
  pencilNote(ctx, "взорв.", g.mx - g.ux * 24, g.my - g.uy * 24, "#c8102e");
}
function drawBombedIcon(c, x, y, by) {
  (c.save(), c.translate(x, y), c.beginPath());
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8 - Math.PI / 2,
      r = k % 2 ? 6 : 11;
    c.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  (c.closePath(), (c.fillStyle = "#f2a516"), c.fill(), (c.lineWidth = 1.5), (c.strokeStyle = "#3a0a0c"), c.stroke(), c.beginPath());
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8 - Math.PI / 2 + 0.2,
      r = k % 2 ? 3 : 6.5;
    c.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  (c.closePath(),
    (c.fillStyle = "#d8261c"),
    c.fill(),
    // the bomb, falling into the burst
    c.save(),
    c.translate(8, -10),
    c.rotate(0.6),
    (c.fillStyle = "#161010"),
    c.beginPath(),
    c.ellipse(0, 1.5, 2.6, 4.8, 0, 0, 2 * Math.PI),
    c.fill(),
    c.fillRect(-2.6, -5.5, 5.2, 2),
    c.restore(),
    // the marking of the aircraft (on the right: the left half lies under the counter)
    c.translate(9, 9));
  "german" === by
    ? ((c.fillStyle = "#ffffff"), c.fillRect(-4.5, -1.8, 9, 3.6), c.fillRect(-1.8, -4.5, 3.6, 9), (c.fillStyle = "#161010"), c.fillRect(-3.5, -0.9, 7, 1.8), c.fillRect(-0.9, -3.5, 1.8, 7))
    : (piStar(c, 0, 0, 4.6), (c.fillStyle = "#d8261c"), c.fill(), (c.lineWidth = 0.8), (c.strokeStyle = "#ffffff"), c.stroke());
  c.restore();
}
function refreshAirInfo() {
  const e = document.getElementById("turn_info_air");
  if (!e || !currentTurn || !currentTurn.turn) return;
  const who = airSuperiority() || "contested",
    g = airStrength("german"),
    s = airStrength("soviet");
  ((e.className = "air_" + who),
    (e.innerText =
      ("german" === who
        ? L("Air: German superiority", "制空权：德军")
        : "soviet" === who
          ? L("Air: Soviet superiority", "制空权：苏军")
          : L("Air: contested", "制空权：双方争夺")) + L(" (" + g + " to " + s + ")", "（" + g + " 对 " + s + "）")),
    (e.title = L(
      "Air strength: Luftwaffe " + g + ", Soviet air force " + s + ". In the movement phases (rail and panzer movement included) and in its retreats after combat, each unit that moves is bombed on a die roll up to the enemy strength less the cover of the most exposed hex of its march, and gains 2 fatigue at once. Cover: forest (a fortified line in a forest too), town and, for the Russians, a fortified line 1; major city and, for the Russians, within 2 hexes of Moscow 2; the Russian garrison of Moscow is never bombed. Once Moscow has fallen it is an ordinary town, without air defence.",
      "空中力量：德国空军 " + g + "，苏联空军 " + s + "。在移动阶段（包括铁路机动和装甲部队特别移动）以及战斗后的撤退中，每支移动的部队按它这次行军中最暴露的一格计算：掷骰点数不超过“敌方空中力量减对空防护”就被炸，当场 +2 疲劳。对空防护：森林（含底下是森林的筑垒地带）、城镇、苏军在筑垒地带里为 1；大城市、苏军在莫斯科 2 格内为 2；莫斯科城里的苏军不会被炸。莫斯科一旦陷落就只算普通城镇，没有防空。",
    )));
}
// Moscow, Tula and Smolensk: the cities that defend as major cities (Moscow only until it has fallen)
function isMajorCity(h) {
  return !!h && ("major" === h.city || ("moscow" === h.city && !moscowRuined()) || "base" === h.city);
}
function railheadRange() {
  return 3 === currentTurn.turn || 4 === currentTurn.turn ? RAILHEAD_RANGE_MUD : RAILHEAD_RANGE;
}
function smolenskBaseLost(ctx) {
  const h = grid.get(SMOLENSK);
  return "german" !== h.control || !(ctx || supplyContext()).german(h);
}
// The railheads in use (RAILHEADS): Smolensk; Roslavl, the depot behind the southern half of the front; from turn 4
// Vyazma and Bryansk, from turn 5 Orel, from turn 8 Kursk (research/fullmap_railheads.md); each while it is
// German-held and in communication (for Smolensk: while the base is not lost)
function germanRailheads(ctx) {
  ctx = ctx || supplyContext();
  const heads = [];
  for (const r of RAILHEADS) {
    const h = grid.get(r.pos);
    (r.from <= 1 || currentTurn.turn >= r.from) && "german" === h.control && ctx.german(h) && heads.push(h);
  }
  return heads;
}
// the railheads in words, for the charts: "Smolensk, Roslavl, from turn 4 Bryansk, Vyazma, from turn 5 Orel …"
function railheadsFirst(zh) {
  return RAILHEADS.filter(function (r) {
    return r.from <= 1;
  })
    .map(function (r) {
      return CITIES[r.id].name[zh ? "zh" : "en"];
    })
    .join(zh ? "、" : ", ");
}
function railheadsText(zh) {
  // the later railheads grouped by the turn they open on, in the order of the turns
  const later = {};
  for (const r of RAILHEADS) r.from > 1 && (later[r.from] = later[r.from] || []).push(CITIES[r.id].name[zh ? "zh" : "en"]);
  return (
    railheadsFirst(zh) +
    Object.keys(later)
      .sort(function (a, b) {
        return a - b;
      })
      .map(function (t) {
        return zh ? "，第 " + t + " 回合起加" + later[t].join("、") : ", from turn " + t + " " + later[t].join(", ");
      })
      .join("")
  );
}
function railheadDistance(hex, heads) {
  let d = 99;
  for (const h of heads) d = Math.min(d, h.distance(hex));
  return d;
}
function unitSupplyStatus(e, t) {
  if (!e || !e.position) return null;
  t = t || supplyContext();
  const n = grid.get(e.position),
    // the edges of the full map (js/mapdata.js, sovietReplacement, germanReplacement): the Russians the north edge east of
    // Lake Seliger, the east edge and the south edge east of Glukhov; the Germans the west edge and the south edge round Glukhov
    i = "soviet" === e.army ? "the red-bordered north, east and south map edges" : "the west map edge and the west end of the south edge",
    iZh = "soviet" === e.army ? "红边标出的北、东、南三面地图边缘" : "西侧地图边缘和南缘西段";
  if (t[e.army](n) && "german" === e.army) {
    // in communication, but out of reach of the truck columns from the railhead
    const d = railheadDistance(n, germanRailheads(t));
    if (smolenskBaseLost(t))
      return {
        ok: !0,
        stretched: !0,
        text: L(
          "In communication, but Smolensk, the supply base, is lost or cut off: no recovery",
          "在交通线上，但补给基地斯摩棱斯克失守或被切断：不能恢复疲劳",
        ),
      };
    if (d > railheadRange())
      return {
        ok: !0,
        stretched: !0,
        text: L(
          "In communication, but " + d + " hexes from the nearest railhead (at most " + railheadRange() + "): the truck columns cannot keep up, no recovery",
          "在交通线上，但离最近的铁路卸载站 " + d + " 格（最多 " + railheadRange() + " 格）：汽车运输跟不上，不能恢复疲劳",
        ),
      };
  }
  // (a Russian unit in or next to a band's hex that would be cut off without it: knowledge base 9.5.3; the supply
  // layer labels it)
  if (t[e.army](n))
    return "soviet" === e.army && nearPartisans(n) && !t.sovietNoPartisans(n)
      ? { ok: !0, partisan: !0, text: L("Supplied by the partisans", "由游击队补给") }
      : { ok: !0, text: L("In communication with " + i, "与" + iZh + "保持交通线") };
  const o = cityStock(n, e.army),
    r = isFullyRinged(n, e.army);
  return o && o.value > 0
    ? {
        ok: !1,
        siege: !0,
        ringed: r,
        text: L(
          "Besieged: living on the city's stocks (" + o.value + "/" + CITY_STOCK_CAP[n.x + "," + n.y] + ")",
          "被围：靠城市储备维持（" + o.value + "/" + CITY_STOCK_CAP[n.x + "," + n.y] + "）",
        ),
      }
    : {
        ok: !1,
        ringed: r,
        text: L(
          "Cut off from " + i + (r ? ", completely surrounded" : "") + ("german" === e.army && t.germanNoPartisans(n) ? " (partisans block the way)" : ""),
          "与" + iZh + "的交通线被切断" + (r ? "，已被完全包围" : "") + ("german" === e.army && t.germanNoPartisans(n) ? "（游击队挡住了交通线）" : ""),
        ),
        effect: L("While cut off it cannot be restored to full strength.", "交通线被切断期间不能补充到满编。"),
      };
}
function strokeRoundRect(e, t, n, i, o, r) {
  (e.beginPath(),
    e.moveTo(t + r, n),
    e.lineTo(t + i - r, n),
    e.arcTo(t + i, n, t + i, n + r, r),
    e.lineTo(t + i, n + o - r),
    e.arcTo(t + i, n + o, t + i - r, n + o, r),
    e.lineTo(t + r, n + o),
    e.arcTo(t, n + o, t, n + o - r, r),
    e.lineTo(t, n + r),
    e.arcTo(t, n, t + r, n, r),
    e.closePath(),
    e.stroke());
}
// Status layers: a status is drawn only while its box in the layer bar is ticked; several can be ticked together
// While a counter is on its way, the marks drawn with it (fatigue bar, men, the bomb, the supply frame) follow it
// hex by hex: the hex it is shown in, by unit id, until it stops
const unitDisplayPos = {};
function shownHex(u) {
  return grid.get(unitDisplayPos[u.id] || u.position);
}
function refreshStatusMarkers() {
  statusRefreshTimer = null;
  const e = document.getElementById("status_markers"),
    t = document.getElementById("supply_view_count");
  if (!e || !e.width) return;
  const n = e.getContext("2d");
  if ((n.clearRect(0, 0, e.width, e.height), t && (t.innerText = ""), supplyView)) {
    const e = { german: 0, soviet: 0 },
      i = supplyContext();
    let stretched = 0;
    for (const t of b4mUnits) {
      if (!t.position) continue;
      const o = unitSupplyStatus(t, i);
      if (o && o.partisan) {
        // in communication through a partisan band (knowledge base 9.5.3): a green label under the counter
        const r = hexCenterPx(shownHex(t));
        (n.save(), (n.font = "bold 11px Arial, sans-serif"), (n.textAlign = "center"), (n.textBaseline = "middle"));
        const s = n.measureText(o.text).width + 10;
        ((n.fillStyle = "rgba(0, 0, 0, 0.7)"), n.fillRect(r.x - s / 2, r.y + 36, s, 14), (n.fillStyle = "#9fe0a0"), n.fillText(o.text, r.x, r.y + 43), n.restore());
        continue;
      }
      if (!o || (o.ok && !o.stretched)) continue;
      if (o.ok) {
        // out of reach of the railhead: a gold dashed frame
        const r = shownHex(t),
          a = hexCenterPx(r);
        (stretched++,
          n.save(),
          n.setLineDash([4, 4]),
          (n.lineWidth = 3),
          (n.strokeStyle = "#f2c230"),
          strokeRoundRect(n, a.x - 36, a.y - 36, 72, 72, 9),
          n.restore());
        continue;
      }
      e[t.army]++;
      const r = shownHex(t),
        a = hexCenterPx(r);
      (highlightHex(n, r, o.siege ? "rgba(239, 159, 39, 0.3)" : "rgba(226, 75, 74, 0.35)"),
        n.save(),
        n.setLineDash(o.ringed && !o.siege ? [] : [7, 4]),
        (n.lineWidth = o.ringed && !o.siege ? 4 : 3),
        (n.strokeStyle = o.siege ? "#ef9f27" : "#e24b4a"),
        strokeRoundRect(n, a.x - 36, a.y - 36, 72, 72, 9),
        n.restore());
    }
    // stocks of the major cities
    for (const e in CITY_STOCK_CAP) {
      const [t, i] = e.split(",").map(Number),
        o = grid.get({ x: t, y: i }),
        r = hexCenterPx(o),
        ruin = cityKey("moscow") === e && moscowRuined(),
        a = !ruin && cityStocks[e] && cityStocks[e].owner === o.control ? cityStocks[e].value : 0,
        l = ruin ? L("Ruins · no stocks", "废墟 · 无储备") : L("Stocks ", "储备 ") + a + "/" + CITY_STOCK_CAP[e];
      (n.save(),
        (n.font = "bold 11px Arial, sans-serif"),
        (n.textAlign = "center"),
        (n.textBaseline = "middle"));
      const s = n.measureText(l).width + 10;
      ((n.fillStyle = "rgba(0, 0, 0, 0.7)"),
        n.fillRect(r.x - s / 2, r.y - 56, s, 14),
        (n.fillStyle = a > 0 ? "#ffd08a" : "#ff8a80"),
        n.fillText(l, r.x, r.y - 49),
        n.restore());
    }
    // the supply base and the railheads
    const heads = germanRailheads(i),
      lost = smolenskBaseLost(i);
    for (const [pos, label] of RAILHEADS.map(function (r) {
      return [
        r.pos,
        r.base
          ? lost
            ? L("Supply base lost", "补给基地已失")
            : L("Supply base · railhead", "补给基地 · 铁路卸载站")
          : r.depot
            ? L("Depot · railhead", "补给仓库 · 铁路卸载站")
            : L("Railhead", "铁路卸载站"),
      ];
    }).concat([[MOSCOW, L("Regulating station", "调配站")]])) {
      const h = grid.get(pos);
      if ((pos !== SMOLENSK && pos !== MOSCOW && heads.indexOf(h) < 0) || (pos === MOSCOW && (moscowLost() || moscowRuined()))) continue;
      const r = hexCenterPx(h);
      (n.save(), (n.font = "bold 11px Arial, sans-serif"), (n.textAlign = "center"), (n.textBaseline = "middle"));
      const s = n.measureText(label).width + 10;
      ((n.fillStyle = "rgba(0, 0, 0, 0.7)"),
        n.fillRect(r.x - s / 2, r.y + 36, s, 14),
        (n.fillStyle = pos === SMOLENSK && lost ? "#ff8a80" : "#f2c230"),
        n.fillText(label, r.x, r.y + 43),
        n.restore());
    }
    // (the units out of reach of the railhead are framed on the map; the bar keeps its short count)
    t && (t.innerText = L(": " + e.german + " German, " + e.soviet + " Russian cut off", "：" + e.german + " 支德军、" + e.soviet + " 支苏军被切断"));
  }
  // Fatigue: a three-segment bar under the counter, one segment per level (only for tired units)
  if (fatigueView)
    for (const e of b4mUnits) {
      const t = fatigueLevel(e),
        p = Math.min(FATIGUE.max, e.fatigue || 0);
      // (a unit on its way has no position until it stops: it is drawn where it is shown)
      if (!(e.position || unitDisplayPos[e.id]) || p < 1) continue;
      const i = shownHex(e),
        o = hexCenterPx(i),
        r = ["#fac775", "#fac775", "#ef9f27", "#e24b4a"][t];
      // one box per level; the points towards the next level fill the next box part of the way
      for (let e = 0; e < 3; e++) {
        const i = o.x - 29 + 20 * e,
          s = Math.max(0, Math.min(1, (p - FATIGUE.perLevel * e) / FATIGUE.perLevel));
        ((n.fillStyle = "rgba(0, 0, 0, 0.35)"),
          n.fillRect(i, o.y + 40, 18, 6),
          s > 0 && ((n.fillStyle = s >= 1 ? r : "rgba(250, 199, 117, 0.85)"), n.fillRect(i, o.y + 40, 18 * s, 6)),
          (n.lineWidth = 1),
          (n.strokeStyle = "#211c21"),
          n.strokeRect(i + 0.5, o.y + 40.5, 17, 5));
      }
    }
  // Manpower: the estimated number of men of each unit, above its counter
  if (menView)
    for (const e of b4mUnits) {
      if (!(e.position || unitDisplayPos[e.id])) continue;
      const t = shownHex(e),
        i = hexCenterPx(t),
        o = "\u2248" + fmtMen(currentMen(e));
      (n.save(), (n.font = "bold 10px Arial, sans-serif"), (n.textAlign = "center"), (n.textBaseline = "middle"));
      const r = n.measureText(o).width + 8;
      ((n.fillStyle = "rgba(0, 0, 0, 0.72)"),
        n.fillRect(i.x - r / 2, i.y - 42, r, 12),
        (n.fillStyle = "#ffffff"),
        n.fillText(o, i.x, i.y - 36),
        n.restore());
    }
  // the dams blown and the sectors under water (full-map talk 14)
  drawDamMarks(n);
  // Units bombed from the air in this phase (the mark goes when the phase ends)
  for (const e of b4mUnits)
    if ((e.position || unitDisplayPos[e.id]) && e.bombed && e.bombed.turn === currentTurn.turn && e.bombed.army === currentTurn.army && e.bombed.phase === currentTurn.phase) {
      const t = shownHex(e),
        i = hexCenterPx(t);
      // (the status canvas lies under the counters: the mark sits just right of the counter)
      drawBombedIcon(n, i.x + 39, i.y - 18, e.bombed.by);
    }
}
// when the phase changes, the marks of the phase that ended are cleared
let statusPhaseKey = "";
setInterval(function () {
  const k = currentTurn.turn + "/" + currentTurn.army + "/" + currentTurn.phase,
    c = document.getElementById("status_markers");
  k !== statusPhaseKey && ((statusPhaseKey = k), c && c.width && refreshStatusMarkers());
}, 500);
function scheduleStatusRefresh() {
  (clearTimeout(lossesTimer),
    (lossesTimer = setTimeout(refreshLossesDisplay, 300)),
    clearTimeout(statusRefreshTimer),
    (statusRefreshTimer = setTimeout(refreshStatusMarkers, 400)),
    scheduleWipedCheck());
}
const LAYER_KEYS = { supply: "b4mLayerSupply", fatigue: "b4mLayerFatigue", men: "b4mLayerMen" };
function setLayer(e, t) {
  ("supply" === e ? (supplyView = !!t) : "fatigue" === e ? (fatigueView = !!t) : (menView = !!t));
  const n = document.getElementById("layer_" + e);
  n && (n.checked = !!t);
  try {
    window.localStorage.setItem(LAYER_KEYS[e], t ? "1" : "0");
  } catch (e) {}
  refreshStatusMarkers();
}
function setSound(e) {
  soundOn = !!e;
  const t = document.getElementById("layer_sound");
  t && (t.checked = soundOn);
  try {
    window.localStorage.setItem("b4mSound2", soundOn ? "1" : "0");
  } catch (e) {}
  soundOn ? (audioReady(), startMenuAmbience()) : (stopMenuAmbience(), audioCtx && audioCtx.suspend(), stopAnthem());
}
function setSupplyLayer(e) {
  setLayer("supply", e);
}
function initStatusUI() {
  for (const e of ["supply", "fatigue", "men"]) {
    const t = document.getElementById("layer_" + e);
    if (!t) continue;
    let n = !1;
    try {
      n = "1" === window.localStorage.getItem(LAYER_KEYS[e]);
    } catch (e) {}
    (setLayer(e, n),
      t.addEventListener("change", function () {
        setLayer(e, t.checked);
      }));
  }
  const e = document.getElementById("layer_sound");
  if (e) {
    let t = !0;
    try {
      // renamed in 1.10.49 so that the sound starts switched on again for everyone
      t = "0" !== window.localStorage.getItem("b4mSound2");
    } catch (e) {}
    ((soundOn = t),
      (e.checked = t),
      e.addEventListener("change", function () {
        setSound(e.checked);
      }));
  }
  // Keys: S supply, F fatigue, P manpower, M sound on/off
  document.addEventListener("keydown", function (e) {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.isContentEditable ||
      /^(textarea|select)$/i.test(e.target.tagName) ||
      (/^input$/i.test(e.target.tagName) && !/^(checkbox|radio|button|submit|reset|range)$/i.test(e.target.type))
    )
      return;
    const t = e.key.toLowerCase();
    "s" === t
      ? setLayer("supply", !supplyView)
      : "f" === t
        ? setLayer("fatigue", !fatigueView)
        : "p" === t
          ? setLayer("men", !menView)
          : "m" === t && setSound(!soundOn);
  });
}
window.addEventListener("load", initStatusUI);
window.addEventListener("load", function () {
  const d = document.getElementById("help_decisions_list");
  d &&
    (d.innerHTML =
      "<ul>" +
      HISTORY_EVENTS.map(function (e) {
        return (
          "<li><strong>Turn " +
          e.turn +
          ", " +
          ("german" === e.army ? "German" : "Russian") +
          "</strong>: " +
          e.title +
          " (" +
          (e.to || e.officeEn) +
          ", " +
          e.date +
          ")</li>"
        );
      }).join("") +
      "</ul>");
  const e = document.getElementById("help_chronicle_list");
  e &&
    (e.innerHTML = Object.keys(CHRONICLE)
      .map(function (e) {
        return "<p><strong>Turn " + e + "</strong>: " + CHRONICLE[e] + "</p>";
      })
      .join(""));
});
// ---------------------------------------------------------------- Fatigue and liberated cities
// Fatigue is counted in points; every FATIGUE.perLevel points is one level:
// 0 fresh, 1 tired, 2 exhausted, 3 spent. A turn is one to two weeks: a unit attacking every turn is
// tired after 4 turns and exhausted after 8, like the Typhoon divisions by December. All the numbers are here.
const FATIGUE = {
    perLevel: 4,
    max: 12,
    attack: 1,
    defend: 1,
    cutOff: 3,
    ringed: 2,
    siegeCutOff: 1,
    siegeRinged: 1,
    railCut: 1,
    winterOutsideCity: 2,
    winterInTown: 1,
    idle: 1,
    rest: 2,
    // recovering in the rear, out of reach of the enemy (no enemy unit within rearDistance hexes)
    rear: 1,
    rearDistance: 3,
    // in a town of its side; in Moscow, Tula and Smolensk, with their barracks, hospitals and depots
    city: 1,
    majorCity: 2,
    // Moscow, with its depots and 57 hospitals; and the units supplied straight from its depots
    moscow: 3,
    moscowDepots: 1,
    // every Russian unit, each turn while Moscow is in German hands
    moscowLost: 1,
    liberation: 4,
  },
  // the English names of the cities by their "x,y" key (js/mapdata.js)
  CITY_NAMES = cityTable(function (c) {
    return c.name.en;
  });
let liberationBonus = 0;
function fatigueLevel(e) {
  return e ? Math.min(3, Math.floor((e.fatigue || 0) / FATIGUE.perLevel)) : 0;
}
function addFatigue(e, t) {
  const n = e && b4mUnits[b4mUnitsIndex(e)];
  n && (n.fatigue = Math.max(0, Math.min(FATIGUE.max, (n.fatigue || 0) + t)));
}
function markFought(e) {
  const t = e && b4mUnits[b4mUnitsIndex(e)];
  t && (t.fought = !0);
}
// The name a unit bears: that of its last arrival or renaming (unit.title), else its own (unit.name: the operational
// groups, the Higher Commands, the XLIII Corps), else the designation made from its number. An army that took in the
// NKVD brigade is named by its number.
function unitTitle(e, bare) {
  const u = (e && unitById(e.id)) || e;
  if (!u || u.nkvd) return null;
  const ev =
    !bare &&
    u.title &&
    UNIT_EVENTS.find(function (x) {
      return x.id === u.title;
    });
  return (ev && ev.name) || u.name || null;
}
// (bare: the unit's own name, not the one it bears now)
function unitName(e, bare) {
  const own = unitTitle(e, bare);
  if (own) return isZh() ? own.zh : own.en;
  if (isZh()) return unitNameZh(e, bare);
  const t = parseInt(e.id.replace(/\D/g, ""), 10),
    n = t % 100,
    i = t + (n >= 11 && n <= 13 ? "th" : ["th", "st", "nd", "rd"][t % 10] || "th");
  if ("soviet" === e.army)
    return e.nkvd
      ? i + " Army (NKVD)"
      : "shock" === e.type
      ? i + " Shock Army"
      : "cavalry" === e.type
        ? i + " Guards Cavalry Corps"
        : i + " Army";
  let o = "",
    r = t;
  for (const [e, t] of [
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ])
    for (; r >= e; ) ((o += t), (r -= e));
  return o + ("tank" === e.type ? " Motorised Corps" : " Corps");
}
// In the rear: no enemy unit within 3 hexes (and, for the Germans, no partisan band within 2)
function inTheRear(hex, army) {
  return !(
    b4mUnits.some(function (u) {
      return u.army !== army && u.position && hex.distance(Hex(u.position)) <= FATIGUE.rearDistance;
    }) ||
    ("german" === army &&
      partisans.some(function (b) {
        return hex.distance(Hex(b)) <= 2;
      }))
  );
}
// Start of a side's turn: supply, winter and rest change the fatigue of its units
// (the "fought" and "moved" marks cover the side's previous turn and the enemy turn that followed)
function processTurnFatigue(e) {
  "soviet" === e && tulaCheck(!0);
  "german" === e && (crusadeCheck(), pocketsCheck(), typhoon2Check());
  const t = supplyContext();
  // At the start of the German turn: old rail cuts are repaired, and security sweeps wear down
  // the partisan bands that are next to German units
  "german" === e &&
    ((railCuts = railCuts.filter(function (e) {
      return e.until >= currentTurn.turn;
    })),
    partisans.forEach(function (e) {
      isEZOC(grid.get(e), "soviet") && (e.strength = (e.strength || 1) - 1);
    }),
    (partisans = partisans.filter(function (e) {
      return null == e.strength || e.strength > 0;
    })),
    drawPartisans());
  buildCityStocks(e, t);
  // German units out of reach of the trucks from the railhead, and all of them while Smolensk is lost, do not recover
  const heads = "german" === e ? germanRailheads(t) : null,
    baseLost = "german" === e && smolenskBaseLost(t),
    // the first Russian turn of the scenario of 5 December: the units begin it with the fatigue of the set-up
    opening = scenarioOpening(e);
  for (const n of b4mUnits) {
    if (n.army !== e) continue;
    // a unit off the map (eliminated) starts afresh when it comes back; one arriving this turn has the fatigue of its
    // arrival (the march or the trains that brought it)
    if (!n.position || opening || n.arrived === currentTurn.turn) {
      ((n.fought = !1), (n.moved = !1));
      continue;
    }
    const i = grid.get(n.position),
      o = !t[e](i),
      s = "german" === e && railCutNear(i, 2),
      c = o && isFullyRinged(i, e),
      l = o ? cityStock(i, e) : null,
      // in winter, a German unit without winter clothing out in the open cannot rest the cold away: no rest and no
      // rear recovery outside the towns (in a town the houses give shelter, and it recovers as usual)
      freezing = "german" === e && (!i.city || "none" === i.city) && germanWinterFatigue(i) > 0;
    let r = 0;
    (o &&
      (l && l.value > 0
        ? // a besieged garrison lives on the city's stocks: fatigue builds slowly while they last
          ((r += FATIGUE.siegeCutOff + (c ? FATIGUE.siegeRinged : 0)), (l.value = Math.max(0, l.value - (c ? 2 : 1))))
        : (r += FATIGUE.cutOff + (c ? FATIGUE.ringed : 0))),
      s && (r += FATIGUE.railCut),
      "german" === e && (r += germanWinterFatigue(i)),
      // while Moscow is in German hands the whole Red Army wears down, until it is retaken
      "soviet" === e && moscowLost() && (r += FATIGUE.moscowLost),
      o ||
        s ||
        n.raided === currentTurn.turn ||
        ("german" === e && (baseLost || railheadDistance(i, heads) > railheadRange())) ||
        (n.fought || freezing || (r -= (n.moved ? FATIGUE.idle : FATIGUE.rest) + (inTheRear(i, e) ? FATIGUE.rear : 0)),
        "none" !== i.city &&
          i.control === e &&
          // the Germans in Moscow find the factories and depots blown up: no city recovery
          !("moscow" === i.city && "german" === e) &&
          (r -= "moscow" === i.city && !moscowRuined() ? FATIGUE.moscow : isMajorCity(i) ? FATIGUE.majorCity : FATIGUE.city),
        "soviet" === e && moscowDepotsReach(i, t) && (r -= FATIGUE.moscowDepots)),
      (n.fatigue = Math.max(0, Math.min(FATIGUE.max, (n.fatigue || 0) + r))),
      (n.fought = !1),
      (n.moved = !1));
  }
  scheduleStatusRefresh();
}
// Fatigue in a battle, just before its result is applied. Returns the result to apply and a note for the battle log.
// The state of the defender before this battle is kept: a spent one (fatigue level 3) and a routed one cannot stand
// fast, and a retreat routs a spent one (routDefenderIfDue). (The second edition of the table: a spent defender no
// longer turns a DR into a DRL.)
function applyBattleFatigue(e) {
  let t = e,
    n = "";
  const live = b4mUnits[b4mUnitsIndex(currentBattle.defendingUnit)];
  ((currentBattle.defenderSpent = 3 === fatigueLevel(live)), (currentBattle.defenderRouted = !!(live && live.routed)));
  // the Russian garrison of Moscow does not retreat: a DR has no effect
  if ("DR" === t && moscowGarrison())
    ((t = "NE"), (n += L("The garrison of Moscow holds its ground: the DR has no effect. ", "莫斯科守军寸步不退：DR 无效。")));
  if ("DE" === t || "DRL" === t) {
    const e = currentBattle.attackingUnits
      .map(function (e) {
        return b4mUnits[b4mUnitsIndex(e)];
      })
      .filter(function (e) {
        return e && e.position && fatigueLevel(e) >= 2;
      })
      .sort(function (e, t) {
        return (
          fatigueLevel(t) - fatigueLevel(e) ||
          ("full" === t.strength ? t.combatFull : t.combatReduced) -
            ("full" === e.strength ? e.combatFull : e.combatReduced)
        );
      })[0];
    if (e) {
      const t = grid.get(e.position),
        i = hexCenterPx(t),
        o = lookupUnit(t);
      ("full" === e.strength
        ? ((e.strength = "reduced"),
          (o.strength = "reduced"),
          clearUnit(board, o, i.x - 40, i.y - 40),
          drawUnit(board, o, i.x - 30, i.y - 30),
          (n += "Exhausted attackers pay for the victory: the " + unitName(e) + " loses 1 step. "))
        : (clearUnit(board, o, i.x - 40, i.y - 40),
          (n += "Exhausted attackers pay for the victory: the " + unitName(e) + " is eliminated. ")),
        currentBattle.attackingUnits.forEach(function (t) {
          t.id === e.id && (t.strength = e.strength);
        }));
    }
  }
  for (const e of currentBattle.attackingUnits) (addFatigue(e, FATIGUE.attack), markFought(e));
  return (
    markFought(currentBattle.defendingUnit),
    "NE" !== t && addFatigue(currentBattle.defendingUnit, FATIGUE.defend),
    scheduleStatusRefresh(),
    { result: t, note: n }
  );
}
function attackFatigueFactor(e) {
  return [1, 1, 0.5, 0.5][fatigueLevel(e)];
}
// Defending, tired and exhausted troops still hold their positions; a spent unit falls apart (half)
function fatigueFactor(e) {
  return [1, 1, 1, 0.5][fatigueLevel(e)];
}
// A defender at half: spent, or routed (once, not twice)
function defenceFactor(e) {
  return isRouted(e) ? 0.5 : fatigueFactor(e);
}
// ---------------------------------------------------------------- Rout (DECISIONS 2026-12-01; research/combat_table_v2.md 5)
// A defender is routed when it really retreats (DR or DRL) on a starred result (the DRL of the 4:1 and 6:1 columns), or
// when it was spent (fatigue level 3) before the battle. Those that stand fast do not retreat and are not routed. While
// routed (unit.routed, kept in the saved games) a unit has no zone of control, cannot attack, defends at half like a
// spent one, cannot stand fast, cannot retreat through an enemy zone of control, and makes no special or rail move. At
// the end of its side's turn it rallies if it is in communication and not next to an enemy unit; replacements do not
// rally it.
function isRouted(u) {
  const v = u && unitById(u.id);
  return !!(v ? v.routed : u && u.routed);
}
// a unit that may join an attack: not spent, not routed
function canAttack(u) {
  return fatigueLevel(u) < 3 && !isRouted(u);
}
// the retreat of the defender is about to be made: rout it if the result or its state says so
function routDefenderIfDue() {
  const u = currentDefendingUnit && unitById(currentDefendingUnit.id);
  if (!u || !(currentBattle.rout || currentBattle.defenderSpent || currentBattle.defenderRouted)) return;
  const was = !!u.routed,
    name = unitName(u),
    d = document.querySelector(".table_battle div.battle_result"),
    line = was
      ? L("The " + name + " is still routed.", name + "仍在溃散中。")
      : L(
          "The " + name + " is routed: no zone of control, cannot attack; it rallies once out of contact and back in communication.",
          name + "被击溃：没有控制区，不能进攻；脱离接触、接上交通线后收拢。",
        );
  ((u.routed = !0), (currentDefendingUnit.routed = !0));
  d && d.insertAdjacentHTML("afterend", '<div class="battle_rout_note">' + line + "</div>");
}
// The rally at the end of a side's turn: its routed units in communication and not next to an enemy unit rally (a
// banner names them); one off the map is no longer routed
function rallyRouted(army) {
  const ctx = supplyContext(),
    back = [];
  for (const u of b4mUnits) {
    if (u.army !== army || !u.routed) continue;
    if (!u.position) {
      u.routed = !1;
      continue;
    }
    const h = grid.get(u.position),
      near = grid.neighborsOf(h).some(function (n) {
        const o = n && lookupUnit(n);
        return o && o.army !== army;
      });
    if (ctx[army](h) && !near) {
      // (drawn again where it stands, without the mark; not put on the map again)
      const c = hexCenterPx(h),
        p = { x: h.x, y: h.y };
      ((u.routed = !1), clearUnit(board, u, c.x - 40, c.y - 40), (u.position = p), drawUnit(board, u, c.x - 30, c.y - 30), back.push(unitName(u)));
    }
  }
  back.length &&
    showEventBanner(
      L(
        back.map(function (n) {
          return "The " + n + " has rallied.";
        }).join(" "),
        back.map(function (n) {
          return n + "已收拢建制。";
        }).join(""),
      ),
    );
  return back;
}
// The note under the pointer on a routed counter
window.addEventListener("load", function () {
  const cv = document.getElementById("counters_highlights");
  cv &&
    cv.addEventListener("pointermove", function (e) {
      const h = grid.get(pickHex(e)),
        u = h && lookupUnit(h),
        t =
          u && u.routed
            ? L(
                "The " + unitName(u) + " is routed: no zone of control, cannot attack, defends at half. It rallies at the end of its side's turn, in communication and not next to an enemy.",
                unitName(u) + "：溃散。没有控制区，不能进攻，防守减半。本方回合结束时，在交通线上、不与敌军相邻就收拢建制。",
              )
            : "";
      cv.title !== t && (cv.title = t);
    });
});
// The mark of a routed unit on its counter, in one of three manners (the player has not chosen yet): A a red stamp
// struck across it ("溃", "ROUTED" in English), B its frame broken into dashes, C red hatching over it
const ROUT_MARK_STYLE = "B"; // the user chose style B, a broken red border (2026-12-01)
function drawRoutMark(ctx, x, y, style) {
  style = style || ROUT_MARK_STYLE;
  // (the counters have rounded corners: the marks keep within them)
  const edge = function (inset) {
    (ctx.beginPath(), ctx.roundRect(x + inset, y + inset, 60 - 2 * inset, 60 - 2 * inset, 6 - inset / 2));
  };
  ctx.save();
  if ("B" === style) {
    // the frame broken: pale gaps cut into the edge, a red dashed line along it
    ((ctx.lineWidth = 3.4), (ctx.strokeStyle = "rgba(246, 240, 226, 0.95)"), ctx.setLineDash([6, 5]), edge(1.7), ctx.stroke());
    ((ctx.lineWidth = 1.8), (ctx.strokeStyle = "#c0281e"), (ctx.lineDashOffset = 5.5), edge(1.7), ctx.stroke());
  } else if ("C" === style) {
    // hatching at an angle over the whole counter: red strokes with a pale edge, seen on the red counters too
    (edge(0.5), ctx.clip(), ctx.beginPath());
    for (let k = -60; k < 60; k += 12) (ctx.moveTo(x + k, y + 60), ctx.lineTo(x + k + 60, y));
    ((ctx.strokeStyle = "rgba(255, 236, 222, 0.38)"), (ctx.lineWidth = 4.2), ctx.stroke(), (ctx.strokeStyle = "rgba(176, 18, 12, 0.55)"), (ctx.lineWidth = 2.2), ctx.stroke());
  } else {
    // a rubber stamp struck askew across the counter, in the red ink of the staff stamps, above the strength figures
    const zh = isZh(),
      w = zh ? 25 : 50,
      h = zh ? 25 : 15;
    (ctx.translate(x + 30, y + (zh ? 24 : 27)), ctx.rotate(-0.26), (ctx.fillStyle = "rgba(255, 248, 236, 0.75)"), ctx.fillRect(-w / 2, -h / 2, w, h));
    ((ctx.lineWidth = 2), (ctx.strokeStyle = "rgba(186, 26, 20, 0.92)"), ctx.strokeRect(-w / 2, -h / 2, w, h));
    ((ctx.lineWidth = 0.8), ctx.strokeRect(-w / 2 + 2.5, -h / 2 + 2.5, w - 5, h - 5));
    ((ctx.fillStyle = "rgba(186, 26, 20, 0.95)"), (ctx.textAlign = "center"), (ctx.textBaseline = "middle"));
    ((ctx.font = zh ? "bold 16px 'SimHei', 'Microsoft YaHei', 'PingFang SC', sans-serif" : "bold 9.5px 'Arial Narrow', 'Bahnschrift SemiBold Condensed', Arial, sans-serif"), ctx.fillText(zh ? "溃" : "ROUTED", 0, zh ? 1 : 0.5));
  }
  ctx.restore();
}
function fmtStrength(e) {
  return String(Math.round(10 * e) / 10);
}
// A side's strength in the battle table: when fatigue weakens it, its full strength is struck through
// and the strength it really fights with follows in orange (the tooltip explains why)
function strengthHtml(army, strength, lost) {
  return (
    '<img src="img/' +
    army +
    '_marker.png" /> ' +
    (lost > 0
      ? '<s class="strength_before">' +
        fmtStrength(strength + lost) +
        '</s> <span class="tired_strength" title="' +
        L(
          "Weakened: an exhausted unit (fatigue level 2) attacks at half its strength; a spent one (level 3) or a routed one defends at half of it, once. Tired and exhausted units still defend at full strength. The ratio is worked out with this reduced strength. An exhausted attacker also loses a step on a DE or DRL result; spent and routed units cannot attack; a spent defender that retreats is routed.",
          "被削弱：疲惫（疲劳 2 级）的部队进攻只有一半战斗力；力竭（3 级）或溃散的部队防守只有一半（只减半一次）。疲劳和疲惫的部队防守照旧。战斗力比按削弱后的数字计算。疲惫的进攻部队遇 DE、DRL 还要损失 1 级；力竭和溃散的部队不能进攻；力竭的守方一撤退就被击溃。",
        ) +
        '">' +
        fmtStrength(strength) +
        "</span>"
      : fmtStrength(strength))
  );
}
function defenderStrengthOf(e) {
  return void 0 !== e.defendingStrength
    ? e.defendingStrength
    : "full" === e.defendingUnit.strength
      ? e.defendingUnit.combatFull
      : e.defendingUnit.combatReduced;
}
// the terrain of a battle, drawn as the hex looks on the map in use (its style and season): cut from the map by
// tools/markers.js (full-map talk 19). An inundated sector counts as wide water and shows its marker.
const TERRAIN_MARKERS = ["forest", "fortification", "river", "major", "wide", "dam"];
function terrainMarkerSrc(n) {
  "flood" === n && (n = "wide");
  return TERRAIN_MARKERS.indexOf(n) > -1 ? "img/markers/" + mapArtStyle() + "_" + mapArtSeason() + "_" + n + ".png" : "img/" + n + "_marker.png";
}
// the water a battle is fought across: its marker, and what it does when the mouse rests on it
const WATER_BADGES = {
  wide: [
    "Wide water obstacle −2",
    "宽水障碍 −2",
    "Every attacker is across a wide water obstacle: a reservoir or a lake more than 1 km wide, or the site of a blown dam. The odds move two columns left.",
    "全部进攻部队都隔着宽水障碍：宽 1 公里以上的水库、湖泊，或已被爆破的坝址。战斗力比左移 2 栏。",
  ],
  dam: [
    "Dam crossing −1",
    "坝上通道 −1",
    "The attack goes over a dam crossing, the road on the crest or the bridge of a dam: one column left, as a narrow water obstacle. Once the dam is blown, two.",
    "经坝上通道（坝顶或坝桥上的道路）进攻：按窄水障碍左移 1 栏。坝被爆破后左移 2 栏。",
  ],
  flood: [
    "Inundated sector −2",
    "淹没地段 −2",
    "Water has been let out over this edge (the flood plains along the canal, or the Istra reservoir and the Istra below its dam): while it lasts it counts as a wide water obstacle, two columns left.",
    "这条格边已放水淹没（运河一带的河漫滩，或伊斯特拉水库和坝下的伊斯特拉河）：淹没期间按宽水障碍，战斗力比左移 2 栏。",
  ],
};
function modifiersHtml(e) {
  let t = "";
  for (const n of e.modifiers)
    "fatigue" !== n &&
      (WATER_BADGES[n]
        ? (t += '<img src="' + terrainMarkerSrc(n) + '" alt="' + L(WATER_BADGES[n][0], WATER_BADGES[n][1]) + '" title="' + L(WATER_BADGES[n][0] + ". ", WATER_BADGES[n][1] + "。") + L(WATER_BADGES[n][2], WATER_BADGES[n][3]) + '" /> ')
        : (t += '<img src="' + terrainMarkerSrc(n) + '" /> '));
  return (
    e.offensivePower &&
      1 !== e.offensivePower &&
      (t += '<span class="modifier_badge offensive" title="' + offensivePowerTip() + '">' + L("Offensive power ", "攻势力 ") + offensivePowerText() + "</span> "),
    e.partisanBonus &&
      (t += '<span class="modifier_badge partisan" title="Partisans guide the attack">Partisans +1</span> '),
    e.moscowDefence &&
      (t +=
        '<span class="modifier_badge moscow" title="' +
        L(
          "The defences of the capital: the defence lines on its approaches and in the city, barricades, the workers' battalions and the state of siege of 19 October 1941. An attack on the Russian garrison of Moscow loses a second odds column, and the garrison never retreats.",
          "首都的防御：城郊和城内的防线、街垒、工人营，以及 1941 年 10 月 19 日宣布的戒严。进攻莫斯科的苏军守军时战斗力比再左移 1 栏，而且守军决不后退。",
        ) +
        '">' +
        L("Moscow \u22121", "莫斯科 \u22121") +
        "</span> "),
    t
  );
}
function takeLiberationBonus() {
  const e = liberationBonus;
  return ((liberationBonus = 0), e);
}
function showEventBanner(e, ms) {
  let t = document.getElementById("event_banner");
  (t ||
    ((t = document.createElement("div")),
    (t.id = "event_banner"),
    (t.onclick = function () {
      t.style.display = "none";
    }),
    document.body.appendChild(t)),
    (t.innerHTML = e),
    (t.style.display = "block"),
    clearTimeout(t.hideTimer),
    (t.hideTimer = setTimeout(function () {
      t.style.display = "none";
    }, ms || 4500)));
}
// A Russian unit enters a German-held city during the Russian turn
function cityLiberated(e, t) {
  const n = cityNameOf(e.x + "," + e.y, "A city", "一座城市");
  (liberationBonus++,
    t && addFatigue(t, -FATIGUE.liberation),
    showEventBanner(
      '<small class="banner_kicker">В последний час</small><img src="img/soviet_marker.png" />' +
        L("Our troops have liberated " + n + "!", "我军解放了" + n + "！") +
        "<span>" +
        L(
          "After fierce fighting the Red Army has driven the German-fascist invaders out of " + n + ". +1 replacement step next turn · the liberators shake off some fatigue.",
          "经过激烈战斗，红军将德国法西斯侵略者逐出了" + n + "。下回合 +1 级补充兵员 · 解放者的疲劳减轻。",
        ) +
        "</span>",
      6e3,
    ));
}
// ---------------------------------------------------------------- Cities changing hands
// While above 0, a city changing hands is not reported (a unit retreating through it, a redraw of the map)
let cityChangeQuiet = 0;
function cityChangedHands(hex, from, to) {
  if (cityChangeQuiet || !from || !to || from === to) return;
  stayBehindTownChanged(hex, to);
  // the fall of Moscow is announced on the whole screen, once
  "moscow" === hex.city && "soviet" === from && "german" === to && !decisions.moscowFall &&
    ((decisions.moscowFall = currentTurn.turn), setTimeout(showMoscowFall, 900));
  // the Red Army retakes Moscow, once
  "moscow" === hex.city && "german" === from && "soviet" === to && decisions.moscowFall && !decisions.moscowRetaken &&
    ((decisions.moscowRetaken = currentTurn.turn), setTimeout(showMoscowRetaken, 900));
  // a German depot falls to the Red Army, once each
  const depot = "german" === from && "soviet" === to ? depotAt(hex) : null;
  depot &&
    !decisions["depot_" + depot.id] &&
    ((decisions["depot_" + depot.id] = currentTurn.turn),
    setTimeout(function () {
      showDepotTaken(depot);
    }, 900));
  // Tula taken by the Germans: recorded for the achievement only
  hex.x === TULA.x && hex.y === TULA.y && "german" === to && !decisions.tulaTaken && (decisions.tulaTaken = currentTurn.turn);
  // the first Soviet town taken by the Germans (Moscow has its own dispatch)
  "soviet" === from && "german" === to && "moscow" !== hex.city && townOccupied(hex);
}
// ---------------------------------------------------------------- The fall of Moscow
// Both sides had their orders ready: the State Defence Committee had ordered
// on 15 October that the factories, depots and the metro be blown up if the enemy reached the gates of the city,
// and the German high command had laid down on 12 October that no capitulation of Moscow would be accepted.
// The event shows the dispatch of the side you play (both, one after the other, for two players at one screen).
const MOSCOW_FALL_DATES = ["", "2 October", "10 October", "17 October", "1 November", "16 November", "23 November", "1 December", "5 December", "15 December"];
function moscowFallRules(side) {
  return "german" === side
    ? [
        "Moscow counts 5 victory points for the side that holds it at the end.",
        "While the city is in German hands, [[every Soviet unit gains " + FATIGUE.moscowLost + " fatigue]] at the start of each Soviet turn.",
        "The city is a ruin for good, [[an ordinary town]] for whoever holds it: no defences of the capital, no air defence, no stocks, no depots.",
        "The factories and depots were blown up: [[German units in Moscow recover no fatigue]] from the city.",
      ]
    : [
        "Moscow counts 5 victory points for the side that holds it at the end: [[take it back]].",
        "Until you retake it, [[every unit of yours gains " + FATIGUE.moscowLost + " fatigue]] at the start of each of your turns.",
        "Even retaken, the city stays a ruin, [[an ordinary town]]: no defences of the capital, no air defence, no stocks, no depots.",
        "The Germans in Moscow defend an ordinary town and recover no fatigue from the city.",
      ];
}
function moscowFallRulesZh(side) {
  return "german" === side
    ? [
        "莫斯科在终局时为控制方计 5 胜利点。",
        "莫斯科在德军手中期间，[[苏军全军每回合 +" + FATIGUE.moscowLost + " 疲劳]]（在苏军回合开始时）。",
        "城市永久成为废墟，不管谁占着都[[只算普通城镇]]：没有首都的防御，没有防空，没有储备，没有仓库。",
        "工厂和仓库已被炸毁：[[城中的德军不能靠城市恢复疲劳]]。",
      ]
    : [
        "莫斯科在终局时为控制方计 5 胜利点：[[一定要夺回来]]。",
        "夺回之前，[[你的每支部队每回合 +" + FATIGUE.moscowLost + " 疲劳]]（在你的回合开始时）。",
        "即使夺回，城市也已是废墟，[[只算普通城镇]]：没有首都的防御，没有防空，没有储备，没有仓库。",
        "城中的德军只能按普通城镇防守，也不能靠城市恢复疲劳。",
      ];
}
function moscowFallEvent(side) {
  const turn = currentTurn.turn,
    date = MOSCOW_FALL_DATES[turn] + " 1941",
    dateZh = TURN_DATES_ZH[turn];
  return "soviet" === side
    ? {
        id: "moscowFall",
        army: "soviet",
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        kind: "order",
        office: "Государственный Комитет Обороны",
        officeEn: "State Defence Committee",
        stamp: "Совершенно секретно",
        slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
        photo: { src: "img/splash_kremlin_1941.jpg", caption: "Searchlights and tracer over the Kremlin, 1941", captionZh: "1941 年，克里姆林宫上空的探照灯和曳光弹" },
        place: "Kuibyshev",
        date: date,
        title: "The enemy is in Moscow",
        text: [
          "German troops have broken into [[the capital of the Soviet state]]. The garrison fought street by street; as the enemy reached the gates of the city the sappers of the NKVD carried out the decision of the State Defence Committee and [[blew up the factories, the depots and the machinery of the metro]].",
          "Behind the German divisions come the executioners. What the Hitlerites decided long ago is being done to Moscow: [[no capitulation is accepted]], the city is sealed off, and whoever tries to leave it is shot at. The capital is to be [[razed to the ground]] so that its people need not be fed through the winter: gallows go up on the squares, the SS commandos hunt down Communists, Soviet officials and Jews, and the bombers and the guns are levelling the city street by street.",
          "The Government and the People's Commissariat of Defence work from Kuibyshev. The front has taken up a new line east of the capital. [[Not a step back]] from the new line: the capital must be taken back. [[Смерть немецким оккупантам!]] (Death to the German occupiers!)",
        ],
        quotes: [
          {
            original: "Непоколебимо решение фюрера сравнять Москву и Ленинград с землей, чтобы полностью избавиться от населения городов, которое в противном случае мы потом будем вынуждены кормить в течение зимы. Задачу уничтожения этих городов должна выполнить авиация.",
            translation: "The Führer's decision to raze Moscow and Leningrad to the ground is unshakeable, so as to be rid entirely of the population of these cities, which we would otherwise have to feed through the winter. The task of destroying these cities is to be carried out by the air force.",
            source: "F. Halder, war diary, 8 July 1941 (quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 4)",
          },
          {
            original: "Всякий, кто попытается оставить город и пройти через наши позиции, должен быть обстрелян и отогнан обратно.",
            translation: "Anyone who tries to leave the city and pass through our positions is to be fired upon and driven back.",
            source: "Directive of the OKH to Army Group Centre on the capture of Moscow and the treatment of its population, 12 October 1941 (quoted by A. M. Samsonov, ch. 7)",
          },
          {
            original: "Повсеместно появились виселицы. Овраги, противотанковые рвы и ямы заполнялись трупами замученных в гестаповских застенках, повешенных и расстрелянных.",
            translation: "Gallows appeared everywhere. Ravines, anti-tank ditches and pits filled with the bodies of those tortured in the Gestapo cells, hanged and shot.",
            source: "«История второй мировой войны 1939–1945», vol. 4, on the occupied Soviet lands in 1941 (quoted by A. M. Samsonov, ch. 4)",
          },
          {
            original: "В случае появления войск противника у ворот Москвы поручить НКВД — т. Берия и т. Щербакову произвести взрыв предприятий, складов и учреждений, которые нельзя будет эвакуировать, а также все электрооборудование метро (исключая водопровод и канализацию).",
            translation: "Should enemy troops appear at the gates of Moscow, the NKVD (comrades Beria and Shcherbakov) is charged with blowing up the factories, depots and institutions that cannot be evacuated, and all the electrical equipment of the metro (except the water supply and the sewers).",
            source: "Resolution No. 801 of the State Defence Committee «On the evacuation of the capital of the USSR, Moscow», 15 October 1941, point 4",
          },
        ],
        options: [{ id: "fight", label: "Отстоять Родину! Fight on", order: "Hold the line east of the capital and take it back.", effects: moscowFallRules("soviet") }],
        history: "The occupiers set about what they decided in July. The city is sealed off, and whoever tries to cross the lines is shot. Gallows stand on the squares of Moscow with placards on the hanged; the SS commandos go from house to house with their lists of Communists, Komsomol members and Jews, and shoot them in the courtyards and at the edge of the city. There is no bread: the occupiers take the last stocks for their army, and [[hunger spreads through the cellars]]. Museums and libraries are looted, and what cannot be carried off is burned; under the bombs and shells the city burns [[district by district]]. But the capital has not bowed its head: in the ruins the destroyer battalions and the partisans fight on, and east of the city the Red Army gathers to [[take it back]].",
        zh: {
          officeEn: "苏联国防委员会",
          place: "古比雪夫",
          date: dateZh,
          title: "敌人进了莫斯科",
          text: [
            "德军突入了[[苏维埃国家的首都]]。卫戍部队逐街抵抗；敌军进抵城下时，内务人民委员部的工兵执行国防委员会的决定，[[炸毁了工厂、仓库和地铁的电气设备]]。",
            "跟在德军各师后面进城的是刽子手。希特勒分子早已定下的计划，正在莫斯科一件件付诸实施：[[不接受投降]]，城市被封锁，凡想出城者一律射击。首都将被[[夷为平地]]，好让他们冬季不必供养城中居民：广场上竖起了绞架，党卫队特别行动队搜捕共产党员、苏维埃工作人员和犹太人，轰炸机和火炮逐街摧毁城市。",
            "政府和国防人民委员部已在古比雪夫工作。方面军已在首都以东占领新的防线。在新防线上[[一步也不许后退]]：一定要收复首都。[[Смерть немецким оккупантам！]]（消灭德国占领军！）",
          ],
          quotes: [
            {
              translation: "元首把莫斯科和列宁格勒夷为平地的决心不可动摇，为的是彻底摆脱这两座城市的居民，否则我们以后就不得不在整个冬天养活他们。毁灭这两座城市的任务由空军完成。",
              source: "哈尔德《战时日记》，1941 年 7 月 8 日（引自 亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 4 章）",
            },
            {
              translation: "凡企图离开城市、穿越我军阵地者，均应开枪射击，将其驱回。",
              source: "德国陆军总司令部关于攻占莫斯科和处置其居民给中央集团军群的指示，1941 年 10 月 12 日（引自萨姆索诺夫，第 7 章）",
            },
            {
              translation: "到处竖起了绞架。山沟、防坦克壕和土坑里填满了在盖世太保刑讯室里被折磨死、被绞死、被枪杀的人的尸体。",
              source: "《第二次世界大战史（1939—1945）》第 4 卷，记 1941 年被占领的苏联国土（引自萨姆索诺夫，第 4 章）",
            },
            {
              translation: "如敌军出现在莫斯科城下，责成内务人民委员部——贝利亚同志和谢尔巴科夫同志——炸毁无法疏散的工厂、仓库和机关，以及地铁的全部电气设备（供水和下水道除外）。",
              source: "苏联国防委员会第 801 号决定《关于疏散苏联首都莫斯科》第 4 条，1941 年 10 月 15 日",
            },
          ],
          options: { fight: { label: "Отстоять Родину！保卫祖国", order: "坚守首都以东的防线，收复首都。", effects: moscowFallRulesZh("soviet") } },
          history: "占领者开始执行他们七月间定下的计划。城市被封死，谁想穿过战线就被枪杀。莫斯科的广场上竖起了绞架，被绞死的人胸前挂着牌子；党卫队特别行动队拿着名单挨家挨户搜捕共产党员、共青团员和犹太人，在院子里、在城郊把他们枪杀。城里没有面包：占领者把最后的存粮拉去供给自己的军队，[[饥饿在地下室里蔓延]]。博物馆和图书馆遭到洗劫，搬不走的就烧掉；在炸弹和炮弹下，城市[[一个街区接一个街区地燃烧]]。但首都没有低头：歼击营和游击队在废墟里继续战斗，红军正在城东集结，要[[把首都夺回来]]。",
        },
      }
    : {
        id: "moscowFall",
        army: "german",
        musicSrc: "audio/russlandlied.webm",
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        kind: "order",
        office: "Oberkommando des Heeres",
        officeEn: "German Army High Command",
        stamp: "Geheime Kommandosache",
        place: "Mauerwald, East Prussia (headquarters of the OKH)",
        date: date,
        title: "Moscow is taken",
        text: [
          "1. The leading divisions of Army Group Centre have fought their way into Moscow. The city has not surrendered: [[the Russians blew up the factories, the depots and the metro]] before they gave it up, and the garrison fights on in the streets.",
          "2. The orders for the city are being carried out. [[No capitulation is accepted]]; the city is sealed off, and whoever tries to cross our lines is driven back by fire. Moscow is to be [[levelled to the ground]] so that its people need not be fed through the winter: the Luftwaffe and the heavy artillery have gone to work. Behind the troops [[the Vorkommando Moskau of Einsatzgruppe B]] enters the city, to seize the files of the NKVD and the Party and to round up commissars, Communist officials and Jews.",
          "3. The enemy holds a new front east of the city. Our troops are worn out and the winter is coming: [[the campaign is not over]].",
        ],
        quotes: [
          {
            original: "Фюрер вновь решил, что капитуляция Москвы не должна быть принята, даже если она будет предложена противником. […] Всякий, кто попытается оставить город и пройти через наши позиции, должен быть обстрелян и отогнан обратно.",
            translation: "The Führer has decided once again that a capitulation of Moscow is not to be accepted, even if the enemy offers it. […] Anyone who tries to leave the city and pass through our positions is to be fired upon and driven back.",
            source: "Directive of the OKH to Army Group Centre on the capture of Moscow and the treatment of its population, 12 October 1941 (Russian text quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 7)",
          },
          {
            original: "Непоколебимо решение фюрера сравнять Москву и Ленинград с землей, чтобы полностью избавиться от населения городов, которое в противном случае мы потом будем вынуждены кормить в течение зимы.",
            translation: "The Führer's decision to raze Moscow and Leningrad to the ground is unshakeable, so as to be rid entirely of the population of these cities, which we would otherwise have to feed through the winter.",
            source: "F. Halder, Chief of the Army General Staff, war diary, 8 July 1941 (Russian text quoted by A. M. Samsonov, ch. 4)",
          },
          {
            original: "Die Bevölkerung dieser Gebiete, insbesondere die Bevölkerung der Städte, wird größter Hungersnot entgegensehen müssen. […] Viele 10 Millionen von Menschen werden in diesem Gebiet überflüssig und werden sterben oder nach Sibirien auswandern müssen.",
            translation: "The population of these areas, in particular the urban population, will have to face the most serious famine. […] Many tens of millions of people in this area will become superfluous and will die or have to emigrate to Siberia.",
            source: "Economic Policy Guidelines of the Economic Staff East, Agricultural Group, 23 May 1941 (Nuremberg document EC-126): the forest zone of Russia, with Moscow and Leningrad, is to be cut off from the grain of the south",
          },
          {
            original: "Heute ist nun der Beginn der letzten großen Entscheidungsschlacht dieses Jahres.",
            translation: "Today, then, is the beginning of the last great decisive battle of this year.",
            source: "Hitler, order of the day to the soldiers of the Eastern Front, 2 October 1941",
          },
        ],
        options: [{ id: "advance", label: "Weiter nach Osten! Press on", order: "Occupy the city and keep the front moving east.", effects: moscowFallRules("german") }],
        history: "The orders are carried out. The city is sealed off; columns of civilians trying to get out are [[driven back by machine-gun fire]]. The Vorkommando Moskau works through the files of the NKVD and the Party and shoots those on its lists; gallows go up on the squares. The stocks of the city go to the troops, and the population is left to [[the famine the planners had counted on]]. The Luftwaffe and the heavy artillery level the city district by district. Meanwhile the Red Army holds a new front to the east, destroyer battalions fight on in the ruins, and the frost sets in: [[the troops in the rubble of Moscow find no shelter]].",
        zh: {
          officeEn: "德国陆军总司令部",
          place: "东普鲁士毛尔森林（陆军总司令部驻地）",
          date: dateZh,
          title: "莫斯科已被攻占",
          text: [
            "一、中央集团军群先头各师已突入莫斯科。该城未投降：俄国人撤离前[[炸毁了工厂、仓库和地铁]]，守军仍在街巷顽抗。",
            "二、对该城的既定命令即付执行：[[不接受投降]]；城市予以封锁，凡企图穿越我军战线者，一律以火力驱回。莫斯科将被[[夷为平地]]，以免冬季须供养城中居民：空军和重炮已开始实施。[[B 特别行动队“莫斯科先遣队”]]随部队进城，查抄内务人民委员部和党的档案，搜捕政治委员、共产党干部和犹太人。",
            "三、敌军已在城东组成新的战线。我军部队极度疲惫，冬季将至：[[战役尚未结束]]。",
          ],
          quotes: [
            {
              translation: "元首再次决定，即使敌方提出，也不接受莫斯科的投降。[……]凡企图离开城市、穿越我军阵地者，均应开枪射击，将其驱回。",
              source: "德国陆军总司令部关于攻占莫斯科和处置其居民给中央集团军群的指示，1941 年 10 月 12 日（俄译本引自 亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 7 章）",
            },
            {
              translation: "元首把莫斯科和列宁格勒夷为平地的决心不可动摇，为的是彻底摆脱这两座城市的居民，否则我们以后就不得不在整个冬天养活他们。",
              source: "陆军总参谋长哈尔德《战时日记》，1941 年 7 月 8 日（俄译本引自萨姆索诺夫，第 4 章）",
            },
            {
              translation: "这些地区的居民，尤其是城市居民，将面临最严重的饥荒。[……]这一地区将有数以千万计的人成为多余，他们将会死去，或者不得不迁往西伯利亚。",
              source: "东方经济参谋部农业组《经济政策方针》，1941 年 5 月 23 日（纽伦堡审判文件 EC-126）：把俄国的森林地带连同莫斯科和列宁格勒，同南方的粮食切断",
            },
            { translation: "今天，今年最后一场伟大的决战就此开始。", source: "希特勒《告东线将士书》，1941 年 10 月 2 日" },
          ],
          options: { advance: { label: "Weiter nach Osten！继续向东", order: "占领该城，继续向东推进。", effects: moscowFallRulesZh("german") } },
          history: "命令开始执行。城市被封锁，想出城的平民队伍被[[机枪火力打了回去]]。“莫斯科先遣队”逐份清查内务部和党的档案，按名单枪杀；广场上竖起了绞架。城里的存粮全部拨给部队，居民被留给[[计划者们早已算好的饥荒]]。空军和重炮一个街区接一个街区地把城市夷平。与此同时，红军在城东守着新的战线，苏军歼击营在废墟里继续战斗，严寒降临：[[莫斯科瓦砾堆里的部队找不到栖身之处]]。",
        },
      };
}
function showMoscowFall() {
  const sides = "" === playAIAs ? ["german", "soviet"] : ["soviet" === playAIAs ? "german" : "soviet"],
    step = function (k) {
      k < sides.length &&
        showDispatch(
          moscowFallEvent(sides[k]),
          function () {
            return { outcome: "" };
          },
          function () {
            step(k + 1);
          },
        );
    };
  step(0);
}
// ---------------------------------------------------------------- Turning points: the German depots, Moscow retaken, Tula relieved
// Each is announced once, on the whole screen, to the side(s) at the table: the side that acted first for two
// players at one screen. The effects are applied when the dispatch is shown, and counted under its last section.
const DEPOT_LOSS_FATIGUE = 2,
  MOSCOW_RETAKEN_RELIEF = 2,
  MOSCOW_LOST_FATIGUE = 1,
  TULA = cityPos("tula"),
  // what each railhead was for the enemy, in the dispatch on its capture (the depots are RAILHEADS: js/mapdata.js)
  DEPOT_ROLES = {
    smolensk: { en: "[[the main supply base of the German army group]] before Moscow", zh: "[[德军集团军群在莫斯科方向的主要补给基地]]" },
    roslavl: { en: "[[the depot]] from which the enemy supplied his southern wing", zh: "敌人南翼的[[补给仓库]]" },
    vyazma: { en: "[[the railhead]] of the line the enemy had converted to his gauge", zh: "敌人改轨铁路的[[卸载站]]" },
    // the end of the standard-gauge main line Warsaw-Gomel-Bryansk; Orel, the forward base of the 2nd Panzer Army;
    // Kursk, in December the only railhead of the German 2nd Army (research/fullmap_railheads.md)
    bryansk: { en: "[[the railhead]] at the end of the enemy's standard-gauge line from Gomel", zh: "敌人经戈梅利而来的标准轨铁路终点的[[卸载站]]" },
    orel: { en: "[[the forward supply base]] of Guderian's tank army", zh: "古德里安坦克集团军的[[前进补给基地]]" },
    kursk: { en: "[[the only railhead]] of the enemy's 2nd Army", zh: "敌第 2 集团军唯一的[[卸载站]]" },
  },
  // ru: the name in the Soviet dispatches (its English form), de: in the German ones
  DEPOTS = RAILHEADS.map(function (r) {
    const c = CITIES[r.id],
      role = DEPOT_ROLES[r.id] || {};
    return { id: r.id, pos: r.pos, from: r.from, ru: c.name.en, de: c.name.de, zh: c.name.zh, roleEn: role.en, roleZh: role.zh };
  });
function depotAt(hex) {
  return (
    DEPOTS.find(function (d) {
      return d.pos.x === hex.x && d.pos.y === hex.y && currentTurn.turn >= (d.from || 1);
    }) || null
  );
}
function eventDate() {
  return { en: MOSCOW_FALL_DATES[currentTurn.turn] + " 1941", zh: TURN_DATES_ZH[currentTurn.turn] };
}
function showSideDispatches(build, order, outcome) {
  const sides = ("" === playAIAs ? order : ["soviet" === playAIAs ? "german" : "soviet"]).filter(function (side) {
      return order.indexOf(side) > -1;
    }),
    step = function (k) {
      k < sides.length &&
        showDispatch(
          build(sides[k]),
          function () {
            return { outcome: outcome || "" };
          },
          function () {
            step(k + 1);
          },
        );
    };
  step(0);
}
// -------- a German depot taken by the Red Army
function depotRules(d) {
  return [
    "Captured stocks: the Russians get [[+1 replacement step]] next turn, besides the +1 of the liberation.",
    "Russian units in " + d.ru + " and next to it [[lose 4 fatigue]]: captured food, fuel and warm clothing.",
    "German units that drew on the depot and are now beyond the reach of every railhead [[gain " + DEPOT_LOSS_FATIGUE + " fatigue]] at once, and recover none until a railhead is within " + RAILHEAD_RANGE + " hexes (" + RAILHEAD_RANGE_MUD + " in the mud).",
    "smolensk" === d.id ? "While Smolensk is lost or cut off, [[no German unit recovers fatigue and the Germans get no replacements]]." : "If the Germans retake " + d.ru + ", it is a railhead again.",
  ];
}
function depotRulesZh(d) {
  return [
    "缴获库存：苏军下回合[[+1 级补充兵员]]（解放城市的 +1 另算）。",
    d.zh + "城内和相邻格的苏军[[疲劳 −4]]：缴获了口粮、燃料和冬衣。",
    "靠这个仓库补给、现在离所有铁路卸载站都太远的德军，立即[[疲劳 +" + DEPOT_LOSS_FATIGUE + "]]，在 " + RAILHEAD_RANGE + " 格内（泥泞时 " + RAILHEAD_RANGE_MUD + " 格）重新有铁路卸载站之前不能恢复疲劳。",
    "smolensk" === d.id ? "斯摩棱斯克失守或被切断期间，[[所有德军都不能恢复疲劳，德军也没有补充兵员]]。" : "德军夺回" + d.zh + "后，它重新成为铁路卸载站。",
  ];
}
function depotTakenEffects(d) {
  const h = grid.get(d.pos),
    heads = germanRailheads(),
    range = railheadRange();
  let ru = 0,
    de = 0;
  liberationBonus++;
  for (const u of b4mUnits) {
    if (!u.position) continue;
    const at = grid.get(u.position);
    "soviet" === u.army && h.distance(at) <= 1 && (addFatigue(u, -FATIGUE.perLevel), ru++);
    "german" === u.army && h.distance(at) <= range && railheadDistance(at, heads) > range && (addFatigue(u, DEPOT_LOSS_FATIGUE), de++);
  }
  scheduleStatusRefresh();
  return L(
    "Now: " + ru + " Russian unit" + (1 === ru ? "" : "s") + " −4 fatigue; " + de + " German unit" + (1 === de ? "" : "s") + " +" + DEPOT_LOSS_FATIGUE + " fatigue; +1 Russian replacement step next turn.",
    "现在：" + ru + " 支苏军疲劳 −4；" + de + " 支德军疲劳 +" + DEPOT_LOSS_FATIGUE + "；苏军下回合 +1 级补充兵员。",
  );
}
function depotEvent(d, side) {
  const date = eventDate();
  return "soviet" === side
    ? {
        id: "depot",
        army: "soviet",
        kind: "radio",
        office: "Советское Информбюро",
        officeEn: "Soviet Information Bureau, Moscow radio",
        stamp: "В последний час",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        place: "Moscow radio",
        date: date.en,
        title: "The enemy's depots at " + d.ru + " are ours",
        text: [
          "Our troops have liberated " + d.ru + ", " + d.roleEn + ". In the warehouses and on the tracks of the station the German-fascist invaders left [[fuel, shells and rations]], and the warm clothes they had taken from the population: they had no time to set them on fire.",
          "The trophies go to the front at once: fuel for our tanks, bread and felt boots for our soldiers. Cut off from " + d.ru + ", the Hitlerite divisions are left [[without shells, fuel or bread]].",
        ],
        options: [{ id: "onward", label: "Вперёд! Onward", order: "Put the captured stocks to use and keep advancing.", effects: depotRules(d) }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "The quartermasters count the trophies while the guns move on. West of " + d.ru + " the German truck columns turn back towards the next railhead, and the divisions that drew on the depot [[go hungry]].",
        zh: {
          officeEn: "苏联情报局，莫斯科广播电台",
          place: "莫斯科广播电台",
          date: date.zh,
          title: "我军夺取了敌人在" + d.zh + "的补给仓库",
          text: [
            "我军解放了" + d.zh + "，" + d.roleZh + "。德国法西斯侵略者在仓库和车站线路上遗弃了大批[[燃料、炮弹和粮秣]]，以及从居民手中抢来的冬衣，未及焚毁。",
            "缴获的物资立即补给前线：燃料补给我们的坦克，面包和毡靴发给我们的战士。失去" + d.zh + "以后，希特勒匪帮各师的[[炮弹、燃料和粮秣补给断绝]]。",
          ],
          options: { onward: { label: "Вперёд！前进", order: "利用缴获物资，继续进攻。", effects: depotRulesZh(d) } },
          history: "后勤人员清点战利品，炮兵已继续前进。在" + d.zh + "以西，德军汽车运输纵队转向下一个铁路卸载站，原由该仓库补给的各师[[陷入断粮]]。",
        },
      }
    : {
        id: "depot",
        army: "german",
        musicSrc: "audio/lili_marleen.webm",
        kind: "order",
        office: "Oberkommando des Heeres",
        officeEn: "German Army High Command, Quartermaster General",
        stamp: "Geheime Kommandosache",
        place: "Mauerwald, East Prussia (headquarters of the OKH)",
        date: date.en,
        title: "The depot at " + d.de + " is lost",
        text: [
          "1. The Russians have taken " + d.de + ". [[The depot and the railhead are lost]] with all their stocks; what could not be moved back in time has fallen into the enemy's hands.",
          "smolensk" === d.id
            ? "2. Smolensk was the supply base of the army group: until it is retaken or reconnected, [[no unit can rest and recover, and no replacements can be brought up]]."
            : "2. The divisions that drew on " + d.de + " must now be supplied from the next railhead, by truck columns over roads that [[can barely carry them]].",
        ],
        // Guderian's letter of 17 November is quoted only from turn 6 (23 November), not by an earlier paper
        quotes: currentTurn.turn < 6 ? [] : [
          {
            original: "С каждым днем увеличиваются трудности снабжения, осуществляемого по железным дорогам. Именно трудности снабжения являются главной причиной всех наших бедствий, ибо без горючего наши автомашины не могут передвигаться.",
            translation: "Every day the difficulties of supply by rail grow. It is precisely the difficulties of supply that are [[the main cause of all our troubles]], for without fuel our vehicles cannot move.",
            source: "H. Guderian, letter of 17 November 1941 (Russian edition of his memoirs, «Воспоминания солдата», 1954, ch. 6)",
          },
        ],
        options: [{ id: "bring", label: "Jawohl! Understood", order: "Bring the supplies up from the next railhead.", effects: depotRules(d) }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "The truck columns turn back towards the next railhead and stick in the snow and the mud on the roads west of " + d.de + ". At the front the divisions [[count their last shells]].",
        zh: {
          officeEn: "德国陆军总司令部，军需总监",
          place: "东普鲁士毛尔森林（陆军总司令部驻地）",
          date: date.zh,
          title: d.zh + "的补给仓库失守",
          text: [
            "一、俄国人已攻占" + d.zh + "。[[该地补给仓库和铁路卸载站连同全部库存丢失]]，未及后送的物资落入敌手。",
            "smolensk" === d.id
              ? "二、斯摩棱斯克为集团军群补给基地。在夺回或恢复交通之前，[[各部队无法休整，补充兵员亦无法前运]]。"
              : "二、原由" + d.zh + "补给的各师，今后须由下一个铁路卸载站以汽车运输纵队补给，而道路[[几乎无法通行]]。",
          ],
          quotes: [
            {
              translation: "铁路补给的困难一天比一天大。正是补给的困难，才是[[我们一切苦难的主要原因]]，因为没有燃料，我们的车辆就动不了。",
              source: "古德里安 1941 年 11 月 17 日的信（据其回忆录俄译本《一个士兵的回忆》，1954 年，第 6 章）",
            },
          ],
          options: { bring: { label: "Jawohl！遵命", order: "改由下一个铁路卸载站前运补给。", effects: depotRulesZh(d) } },
          history: "汽车运输纵队掉头开往下一个铁路卸载站，在" + d.zh + "以西的道路上陷进雪和泥里。前线各师开始[[清点最后的炮弹]]。",
        },
      };
}
function showDepotTaken(d) {
  const outcome = depotTakenEffects(d);
  showSideDispatches(
    function (side) {
      return depotEvent(d, side);
    },
    ["soviet", "german"],
    outcome,
  );
}
// -------- Moscow retaken by the Red Army (lost by the Germans)
function moscowRetakenRules() {
  return [
    "Every Russian unit [[loses " + MOSCOW_RETAKEN_RELIEF + " fatigue]] at once: the news runs along the whole front.",
    "Every German unit [[gains " + MOSCOW_LOST_FATIGUE + " fatigue]] at once.",
    "The Red Army no longer wears down each turn; the city stays a ruin, an ordinary town (no defences of the capital, air defence, stocks or depots).",
    "Moscow counts 5 victory points for the Russians again.",
  ];
}
function moscowRetakenRulesZh() {
  return [
    "苏军每支部队立即[[疲劳 −" + MOSCOW_RETAKEN_RELIEF + "]]：消息传遍了整条战线。",
    "德军每支部队立即[[疲劳 +" + MOSCOW_LOST_FATIGUE + "]]。",
    "苏军不再每回合加疲劳；城市仍是废墟，只算普通城镇（没有首都的防御、防空、储备和仓库）。",
    "莫斯科重新为苏军计 5 胜利点。",
  ];
}
function moscowRetakenEffects() {
  let ru = 0,
    de = 0;
  for (const u of b4mUnits)
    u.position && ("soviet" === u.army ? (addFatigue(u, -MOSCOW_RETAKEN_RELIEF), ru++) : (addFatigue(u, MOSCOW_LOST_FATIGUE), de++));
  scheduleStatusRefresh();
  return L(
    "Now: " + ru + " Russian units −" + MOSCOW_RETAKEN_RELIEF + " fatigue; " + de + " German units +" + MOSCOW_LOST_FATIGUE + ".",
    "现在：" + ru + " 支苏军疲劳 −" + MOSCOW_RETAKEN_RELIEF + "；" + de + " 支德军疲劳 +" + MOSCOW_LOST_FATIGUE + "。",
  );
}
function moscowRetakenEvent(side) {
  const date = eventDate();
  return "soviet" === side
    ? {
        id: "moscowRetaken",
        army: "soviet",
        kind: "radio",
        office: "Советское Информбюро",
        officeEn: "Soviet Information Bureau, Moscow radio",
        stamp: "В последний час",
        slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
        photo: { src: "img/splash_kremlin_1941.jpg", caption: "Searchlights and tracer over the Kremlin, 1941", captionZh: "1941 年，克里姆林宫上空的探照灯和曳光弹" },
        place: "Moscow",
        date: date.en,
        title: "Moscow is ours again!",
        text: [
          "Our troops have driven the German-fascist invaders out of [[the capital of the Soviet state]]. The red flag flies again over the Kremlin.",
          "The liberators walk through a dead city: [[burned districts]], blown-up bridges, gallows on the squares, the bodies of the shot in the courtyards. Every Soviet man now knows what the Hitlerites had prepared for Moscow, and [[will not forgive them]].",
          "The enemy is falling back to the west, abandoning his equipment. [[Forward, to the west!]]",
        ],
        quotes: [
          {
            original: "Немецкие захватчики хотят иметь истребительную войну с народами СССР. Что же, если немцы хотят иметь истребительную войну, они ее получат […] Никакой пощады немецким оккупантам! Смерть немецким оккупантам!",
            translation: "The German invaders want a war of extermination against the peoples of the USSR. Well, if the Germans want a war of extermination, they shall have it […] [[No mercy for the German occupiers! Death to the German occupiers!]]",
            source: "J. V. Stalin, report at the ceremonial session of the Moscow Soviet, 6 November 1941 (Pravda, 7 November)",
          },
        ],
        options: [{ id: "west", label: "На Запад! Westward", order: "Pursue the enemy without respite.", effects: moscowRetakenRules() }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "The bells are silent and the metro is dark, but Moscow is free. Sappers clear the mines from the streets, the first trains come in from the east, and the divisions of the Western Front march through the ruins [[towards the west]].",
        zh: {
          officeEn: "苏联情报局，莫斯科广播电台",
          place: "莫斯科",
          date: date.zh,
          title: "莫斯科重新回到我们手中！",
          text: [
            "我军把德国法西斯侵略者赶出了[[苏维埃国家的首都]]。克里姆林宫上空重新飘扬着红旗。",
            "解放者走过一座死城：[[被烧毁的街区]]、被炸断的桥梁、广场上的绞架、院子里被枪杀的人的尸体。现在每一个苏联人都知道希特勒分子为莫斯科准备了什么，[[决不饶恕他们]]。",
            "敌人丢下装备向西溃退。[[向西前进！]]",
          ],
          quotes: [
            {
              translation: "德国侵略者想要对苏联各族人民进行歼灭战。好吧，如果德国人想要进行歼灭战，他们就会得到歼灭战……[[对德国占领军决不留情！消灭德国占领军！]]",
              source: "约·维·斯大林在莫斯科苏维埃庆祝大会上的报告，1941 年 11 月 6 日（《真理报》11 月 7 日）",
            },
          ],
          options: { west: { label: "На Запад！向西追击", order: "不停地追击敌人。", effects: moscowRetakenRulesZh() } },
          history: "钟声沉默，地铁一片漆黑，但莫斯科自由了。工兵清除街道上的地雷，第一批列车从东面开进来，西方面军各师穿过废墟[[向西开去]]。",
        },
      }
    : {
        id: "moscowRetaken",
        army: "german",
        musicSrc: "audio/lili_marleen.webm",
        kind: "order",
        office: "Oberkommando des Heeres",
        officeEn: "German Army High Command",
        stamp: "Geheime Kommandosache",
        place: "Mauerwald, East Prussia (headquarters of the OKH)",
        date: date.en,
        title: "Moscow is lost",
        text: [
          "1. The Russians have broken into Moscow. Our garrison has been [[driven out of the ruins]] with heavy losses, and most of its heavy weapons were left in the snow.",
          "2. The capital the army group was sent to take is in enemy hands again. The troops are freezing, the supply trains do not come through, and the enemy attacks along the whole front: [[the front must hold where it stands]].",
        ],
        // the stand-fast teletype of 18 December is quoted only when it is in force in this game (turn 9, obeyed)
        quotes: "obey" !== decisions.haltOrder ? [] : [
          {
            translation: "The Fuehrer has ordered: Larger evasive movements cannot be made. They will lead to a total loss of heavy weapons and equipment. Commanding generals, commanders, and officers are to intervene in person to compel the troops to [[fanatical resistance]] in their positions without regard to enemy broken through on the flanks or to the rear.",
            source: "Teletype to Army Group Centre, 18 December 1941 (as translated in the US Army official history)",
          },
        ],
        options: [{ id: "hold", label: "Halten! Hold", order: "Hold every position west of the city.", effects: moscowRetakenRules() }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "Columns of exhausted men trudge west along roads choked with snow, past burning villages. Behind them the Russian cavalry and ski troops [[slip through the gaps]] in the front.",
        zh: {
          officeEn: "德国陆军总司令部",
          place: "东普鲁士毛尔森林（陆军总司令部驻地）",
          date: date.zh,
          title: "莫斯科失守",
          text: [
            "一、俄国人已突入莫斯科。我守备部队伤亡惨重，[[被逐出废墟]]，重武器大部遗弃在雪地里。",
            "二、集团军群奉命攻占的敌国首都复落敌手。部队冻伤严重，补给列车不能按时到达，敌人在全线进攻：[[战线必须就地坚守]]。",
          ],
          quotes: [
            {
              translation: "元首命令：不得实施较大规模的退却。退却将导致重武器和器材全部损失。各司令官、部队长和军官须亲自出面，迫使部队在阵地上[[狂热抵抗]]，不顾已从侧翼和后方突入之敌。",
              source: "1941 年 12 月 18 日发给中央集团军群的电传（据美国陆军官方战史的英译）",
            },
          ],
          options: { hold: { label: "Halten！坚守", order: "守住城西的每一个阵地。", effects: moscowRetakenRulesZh() } },
          history: "精疲力竭的队伍沿着积雪堵塞的道路向西跋涉，经过一座座燃烧的村庄。在他们身后，俄国人的骑兵和滑雪部队[[从战线缺口渗透进来]]。",
        },
      };
}
function showMoscowRetaken() {
  const outcome = moscowRetakenEffects();
  showSideDispatches(moscowRetakenEvent, ["soviet", "german"], outcome);
}
// -------- Tula holds out and is relieved: its garrison cut off at the start of a Russian turn, the city later
// reconnected while still Russian (in 1941 the ring was never closed: 5 to 6 km were missing)
function tulaRules() {
  return [
    "The units in Tula [[lose 4 fatigue]]: the siege is over.",
    "Tula's stocks are [[full again]] (" + CITY_STOCK_CAP[cityKey("tula")] + ").",
    "The Russians get [[+1 replacement step]] next turn.",
  ];
}
function tulaRulesZh() {
  return ["图拉城内的部队[[疲劳 −4]]：围城结束了。", "图拉的储备[[重新补满]]（" + CITY_STOCK_CAP[cityKey("tula")] + " 点）。", "苏军下回合[[+1 级补充兵员]]。"];
}
function tulaCheck(atTurnStart) {
  const h = grid.get(TULA);
  if (!h || "soviet" !== h.control || decisions.tulaRelieved) return;
  if (!isInCommunication(h, "soviet")) {
    const g = lookupUnit(h);
    atTurnStart && g && "soviet" === g.army && !decisions.tulaBesieged && (decisions.tulaBesieged = currentTurn.turn);
    return;
  }
  // the relief is announced during play, when a move reopens the way (not at the start of a turn, where the
  // command decisions are shown)
  !atTurnStart && decisions.tulaBesieged && ((decisions.tulaRelieved = currentTurn.turn), setTimeout(showTulaRelieved, 900));
}
function tulaRelievedEffects() {
  const h = grid.get(TULA),
    g = lookupUnit(h);
  let n = 0;
  (g && "soviet" === g.army && (addFatigue(g, -FATIGUE.perLevel), n++),
    (cityStocks[cityKey("tula")] = { owner: "soviet", value: CITY_STOCK_CAP[cityKey("tula")] }),
    liberationBonus++,
    scheduleStatusRefresh());
  return L(
    "Now: " + n + " unit" + (1 === n ? "" : "s") + " in Tula −4 fatigue; stocks " + CITY_STOCK_CAP[cityKey("tula")] + "/" + CITY_STOCK_CAP[cityKey("tula")] + "; +1 Russian replacement step next turn.",
    "现在：图拉城内 " + n + " 支部队疲劳 −4；储备 " + CITY_STOCK_CAP[cityKey("tula")] + "/" + CITY_STOCK_CAP[cityKey("tula")] + "；苏军下回合 +1 级补充兵员。",
  );
}
function tulaEvent(side) {
  const date = eventDate(),
    samsonov = {
      original: "Фашистам оставалось овладеть узкой полосой территории в 5 — 6 км, но добиться успеха они не смогли. […] Гудериану так и не удалось полностью окружить Тулу, а затем захватить ее.",
      translation: "The fascists had only a narrow strip of ground 5 to 6 km wide left to take, but they could not succeed. […] Guderian never managed to encircle Tula completely, [[let alone take it]].",
      source: "A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 7",
    },
    samsonovZh = {
      translation: "法西斯只差拿下一条 5 至 6 公里宽的狭长地带，但他们没能成功。[……]古德里安始终没能完全包围图拉，[[更不用说攻占它了]]。",
      source: "亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 7 章",
    };
  return "soviet" === side
    ? {
        id: "tulaRelieved",
        army: "soviet",
        kind: "order",
        office: "Тульский городской комитет обороны",
        officeEn: "Tula City Defence Committee",
        stamp: "Совершенно секретно",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        place: "Tula",
        date: date.en,
        title: "Tula has held out!",
        text: [
          "For weeks the enemy tried to take Tula: Guderian's tanks struck from the south, then went round the city to the east and the north to [[close the ring]]. The 50th Army, the Tula workers' regiment and the NKVD troops held every street.",
          "Now the ring is broken: [[the road and the railway to Moscow are open again]]. Tula, the city of gunsmiths, has not been taken.",
        ],
        quotes: [samsonov],
        options: [{ id: "stands", label: "Тула выстояла! Tula stands", order: "Rest the garrison and fill the stocks.", effects: tulaRules() }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "Trains come in from Moscow with shells and bread, and the wounded go out. The workshops that repaired guns and tanks all through the siege keep working, and the garrison [[sleeps for the first time in weeks]].",
        zh: {
          officeEn: "图拉城防委员会",
          place: "图拉",
          date: date.zh,
          title: "图拉守住了！",
          text: [
            "敌人连续数周企图攻占图拉：古德里安的坦克先从南面正面突击，继而从东面、北面迂回，企图[[合围该城]]。第 50 集团军、图拉工人团和内务人民委员部部队守住了每一条街道。",
            "敌人的合围企图已被粉碎：[[通往莫斯科的公路和铁路已重新打通]]。兵工之城图拉屹立不倒。",
          ],
          quotes: [samsonovZh],
          options: { stands: { label: "Тула выстояла！图拉屹立不倒", order: "守备部队休整，补足储备。", effects: tulaRulesZh() } },
          history: "列车从莫斯科运来炮弹和面包，后送伤员。整个围城期间一直在修理火炮和坦克的工场继续开工，守军[[几个星期来第一次睡上了觉]]。",
        },
      }
    : {
        id: "tulaRelieved",
        army: "german",
        musicSrc: "audio/lili_marleen.webm",
        kind: "order",
        office: "Panzerarmeeoberkommando 2",
        officeEn: "Second Panzer Army headquarters",
        stamp: "Geheime Kommandosache",
        place: "Tula",
        date: date.en,
        title: "Tula is not taken",
        text: [
          "1. The ring round Tula could not be closed: the Russians have reopened the road and the railway to Moscow.",
          "2. The enemy garrison will be resupplied and reinforced; our divisions round the city are [[worn out by weeks of attacks]].",
        ],
        quotes: [
          {
            original: "Ввиду невозможности взять Тулу с фронта генерал барон фон Гейер предложил обойти город с востока.",
            translation: "As Tula could not be taken from the front, General Baron von Geyr proposed [[going round the city to the east]].",
            source: "H. Guderian, «Воспоминания солдата» (Russian edition of his memoirs, 1954), ch. 6",
          },
        ],
        options: [{ id: "ok", label: "Jawohl! Understood", order: "Keep the front around Tula.", effects: tulaRules() }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "Trains roll into Tula from Moscow. The divisions of the Second Panzer Army dig into the frozen ground around the city, [[short of fuel and of winter clothing]].",
        zh: {
          officeEn: "第 2 装甲集团军司令部",
          place: "图拉",
          date: date.zh,
          title: "图拉没有拿下",
          text: ["一、图拉合围未能完成：俄国人已重新打通通往莫斯科的公路和铁路。", "二、敌守军将得到补给和加强；我围城各师经数周连续攻击，[[已极度疲惫]]。"],
          quotes: [
            {
              translation: "由于无法从正面攻取图拉，盖尔·冯·施韦彭堡男爵将军建议[[从东面迂回该城]]。",
              source: "古德里安《一个士兵的回忆》（俄译本，1954 年），第 6 章",
            },
          ],
          options: { ok: { label: "Jawohl！遵命", order: "守住图拉周围的战线。", effects: tulaRulesZh() } },
          history: "列车从莫斯科开进图拉。第 2 装甲集团军各师在城外冻硬的地面上挖掘工事，[[燃料和冬装都不够]]。",
        },
      };
}
function showTulaRelieved() {
  const outcome = tulaRelievedEffects();
  showSideDispatches(tulaEvent, ["soviet", "german"], outcome);
}
// -------- the partisan war: announced when the first band forms behind the German lines during the game
function partisanWarStarts() {
  decisions.partisanWar ||
    ((decisions.partisanWar = currentTurn.turn),
    setTimeout(function () {
      showSideDispatches(partisanEvent, ["soviet", "german"]);
    }, 900));
}
function partisanEvent(side) {
  const date = eventDate();
  return "soviet" === side
    ? {
        id: "partisanWar",
        army: "soviet",
        kind: "order",
        musicSrc: "audio/partisans_po_dolinam.mp3",
        office: "Московский комитет ВКП(б)",
        officeEn: "Moscow Committee of the VKP(b)",
        stamp: "Совершенно секретно",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        place: "Moscow",
        date: date.en,
        title: "The partisan war flares up",
        text: [
          "Behind the German lines the partisans have gone into the forests: Party members, NKVD detachments, men of the destroyer battalions, collective farmers. They blow up bridges, derail trains, ambush the enemy's transport columns and guide our troops round his flanks.",
          "The occupiers answer with gallows and burned villages, and every gallows sends more men into the forests. [[The ground burns under the occupiers' feet.]]",
        ],
        quotes: [
          {
            original: "В занятых врагом районах нужно создавать партизанские отряды, конные и пешие, создавать диверсионные группы для борьбы с частями вражеской армии, для разжигания партизанской войны всюду и везде…",
            translation: "In the areas occupied by the enemy, partisan detachments, mounted and on foot, must be formed, and sabotage groups created to fight the units of the enemy army, [[to kindle partisan war everywhere]]…",
            source: "J. V. Stalin, radio address of 3 July 1941",
          },
        ],
        options: [{ id: "strike", label: "За Родину! For the Motherland", order: "Strike the enemy in his rear.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "At night the trains of Army Group Centre go off the rails, the trucks burn on the forest roads, and the German garrisons do not leave their villages after dark. [[Every band ties down troops]] the front needs.",
        zh: {
          officeEn: "联共（布）莫斯科州委员会",
          place: "莫斯科",
          date: date.zh,
          title: "游击战争燃遍敌后",
          text: [
            "在德军后方，游击队员转入了森林：共产党员、内务人民委员部的分队、歼击营战士、集体农庄庄员。他们炸毁桥梁，颠覆军列，伏击敌人的运输队，为我军部队担任向导、迂回敌人翼侧。",
            "占领者用绞架和烧毁的村庄来回答，而每一座绞架都把更多的人赶进森林。[[占领者脚下的土地在燃烧。]]",
          ],
          quotes: [
            {
              translation: "在敌占区，必须建立骑兵和步兵游击队，建立破坏小组，以便同敌军部队斗争，[[以便遍地燃起游击战争的烽火]]……",
              source: "约·维·斯大林，1941 年 7 月 3 日广播演说（中译据《斯大林文集》，人民出版社 1985 年）",
            },
          ],
          options: { strike: { label: "За Родину！为了祖国", order: "在敌后打击敌人。", effects: [] } },
          history: "夜间，中央集团军群的军列一列列出轨，汽车在林间道路上燃烧，德军守备队天黑后不敢离开驻地村庄。[[每一支游击队都牵制着]]前线急需的兵力。",
        },
      }
    : {
        // A report of the Befehlshaber des rückwärtigen Heeresgebietes Mitte (Berück Mitte, General of Infantry Max von
        // Schenckendorff) in the form of a German staff report, “Betr.: Partisanentätigkeit”, numbered: enemy, lines of
        // communication, own forces, security tasks, instructions from above. The Berück exercised his powers on the
        // instructions of the commander-in-chief of the army group and reported also to the Quartermaster General of
        // the Army (Wagner), hence the copy. His headquarters were at Mogilev from 7 September and at Smolensk by 19
        // November 1941. The player initials the report (the user, 30 November 2026: a report for now, the story in
        // full, in the military language and the style of each side). Sources: research/event_partisans_german.md,
        // Shepherd's thesis (2000), Pohl (2008): three security divisions (221st, 286th, 403rd), second-line troops,
        // reservists over thirty with some three months' training, no tanks or heavy artillery, few vehicles,
        // two-thirds the strength of a field infantry division; up to 40,000 km² and two million people a division
        // (403rd, 26 September); one battalion free for mobile operations (221st, 12 October); a railway guard post of
        // 8 men with one pistol and two rifles (45th Landesschützen Regiment, 17 September); Hitler on 16 July (L-221,
        // after Pohl): Stalin's call for a partisan war is to be met with the utmost brutality against any resistance;
        // Keitel's order of 16 September (389-PS); the course at Mogilev, 24–26 September. What followed: tens of
        // thousands of “partisans” reported shot against 254 German dead by the end of November; the slogan of the
        // course; Bialystok, 27 June: Police Battalion 309 of the 221st Security Division shot nearly 2,000 Jews and
        // burned 500 to 700 in the synagogue, and the division's war diary blamed shots fired from the synagogue; the
        // SS Cavalry Brigade, after its massacres in the Pripyat marshes in August, sent in September to “cleanse”
        // part of the 221st's area.
        id: "partisanWar",
        army: "german",
        musicSrc: "audio/erika.webm",
        kind: "order",
        office: "Befehlshaber des rückwärtigen Heeresgebietes Mitte",
        officeEn: "Commander of the Army Group Centre Rear Area",
        stamp: "Geheim",
        from: "General of Infantry von Schenckendorff, Commander of the Army Group Centre Rear Area",
        to: "Army Group Centre (Field Marshal von Bock); copy to the Quartermaster General of the Army",
        place: currentTurn.turn >= 6 ? "Smolensk" : "Mogilev",
        date: date.en,
        title: "Partisan activity",
        text: [
          "1. Enemy situation: partisan activity in the rear area has grown markedly since the summer. Its means: ambushes on supply columns and dispatch riders, demolition of bridges, cutting of telephone lines, raids on small guard detachments.",
          "2. Lines of communication: the army group is supplied along a few main railway lines and highways. [[A bridge or a line destroyed cuts the fuel and ammunition supply of the divisions at the front]], and their signals with it.",
          "3. Forces of this command: the 221st, 286th and 403rd Security Divisions. Security divisions are second-line troops: mostly reservists over thirty with a few months' training, no tanks, no heavy artillery, very few vehicles, two-thirds the strength of a field infantry division.",
          "4. Security tasks: each division is responsible for up to 40,000 square kilometres and two million inhabitants, more than the whole of Belgium. Its battalions are dispersed guarding stations, bridges and strongpoints; [[only one battalion is available for mobile operations]]. One railway guard post of eight men has one pistol and two rifles.",
          "5. Instructions from above: on 16 July the Führer directed that the partisan war called for by Stalin behind our lines is to be met with the utmost brutality against any resistance. On 16 September the Wehrmacht High Command ordered the execution of 50 to 100 Communists in atonement for every German soldier killed. From 24 to 26 September this command held a course on anti-partisan warfare at Mogilev for officers of the army, the SS and the police.",
        ],
        quotes: [
          {
            original: "Als Sühne für ein deutsches Soldatenleben muss in diesen Fällen im allgemeinen die Todesstrafe für 50–100 Kommunisten als angemessen gelten.",
            translation: "As atonement for the life of one German soldier, the death penalty for [[50 to 100 Communists]] must in these cases generally be regarded as fitting.",
            source: "Order of the Chief of the Wehrmacht High Command (Keitel), 16 September 1941 (Nuremberg document 389-PS)",
          },
        ].concat(
          // the pamphlet of the rear area, printed on 12 October
          currentTurn.turn >= 3
            ? [
                {
                  original: "Der Feind muß vollständig vernichtet werden. … Richtig handelt, wer unter vollkommener Hinansetzung etwaiger persönlicher Gefühlsanwandlungen rücksichtslos und unbarmherzig zupackt.",
                  translation: "The enemy must be destroyed completely. … He acts rightly who puts aside every personal feeling and strikes [[without consideration and without mercy]].",
                  source: "Commander of the Army Group Centre Rear Area: «Der Partisan, seine Organisation und seine Bekämpfung», 12 October 1941",
                },
              ]
            : [],
        ),
        ordersTitle: ["Your minute", "你的批示"],
        initialStamp: "Gesehen",
        options: [{ id: "secure", label: "Gesehen · Seen", order: "Carry on as ordered.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history:
          "The guards on the bridges and stations are doubled, and the transport columns move only by day and in convoy. The rear area reports tens of thousands of “partisans” killed, against only 254 dead of its own by the end of November: [[most of those killed are Red Army stragglers, refugees and villagers]], and the armed bands withdraw deeper into the forests.\n" +
          "The slogan of the Mogilev course was “where the Jew is, the partisan is”. From then on the war against the partisans and [[the murder of civilians and of the Jews]] are one.\n" +
          "The most notorious: at Bialystok on 27 June, Police Battalion 309 of the 221st Security Division shot nearly 2,000 Jews and drove another 500 to 700 into the synagogue and burned them alive. The SS Cavalry Brigade, which had massacred the Jews of the Pripyat marshes in August, was sent in September to “cleanse” part of the 221st's area.",
        historyQuote: {
          original: "Es ist eindeutig geklärt, daß die Synagoge in Brand geschossen wurde, weil aus ihr geschossen worden war.",
          translation: "It has been clearly established that the synagogue caught fire under gunfire because [[shots had been fired from it]].",
          source: "War diary of the 221st Security Division, 28 June 1941: the division's excuse for the burning of hundreds of people in the synagogue at Bialystok by Police Battalion 309 (NA T-315/1666)",
        },
        zh: {
          officeEn: "中央集团军群后方地域司令",
          from: "中央集团军群后方地域司令 冯·申肯多夫步兵上将",
          to: "中央集团军群司令部（冯·博克元帅）；抄送陆军总司令部军需总监",
          place: currentTurn.turn >= 6 ? "斯摩棱斯克" : "莫吉廖夫",
          date: date.zh,
          title: "游击队活动情况",
          text: [
            "一、敌情：本地域游击队活动较夏季明显增加。其主要手段为伏击补给车队和传令兵，破坏桥梁，切断电话线，袭击小股警戒部队。",
            "二、交通线：集团军群的补给全赖少数几条铁路干线和公路干线。[[桥梁或线路一经破坏，前方各师的油料、弹药补给即告中断]]，通信联络亦随之中断。",
            "三、本司令部兵力：辖第 221、第 286、第 403 保安师。保安师系二线部队，兵员多为年逾三十、仅受训数月的后备役人员，无坦克，无重炮，车辆奇缺，兵力仅及野战步兵师的三分之二。",
            "四、警戒任务：每师负责地域达 4 万平方公里、居民 200 万，大于比利时全境。各营分散担任车站、桥梁和据点警戒，[[可用于机动清剿的仅一个营]]。个别铁路警戒哨 8 人，仅有手枪 1 支、步枪 2 支。",
            "五、上级指示：元首 7 月 16 日指示，对斯大林号召的敌后游击战，须以最残酷的手段镇压一切反抗。国防军最高统帅部 9 月 16 日命令：每有一名德国士兵被杀，即处决共产党人 50 至 100 名以为抵偿。本司令部已于 9 月 24 日至 26 日在莫吉廖夫举办反游击训练班，国防军、党卫队和警察部队军官参训。",
          ],
          quotes: [
            {
              translation: "此种情况下，每一名德国士兵的生命，一般应以[[处决 50 至 100 名共产党人]]作为抵偿。",
              source: "国防军最高统帅部长官凯特尔命令，1941 年 9 月 16 日（纽伦堡文件 389-PS）",
            },
            {
              translation: "敌人必须彻底消灭。……谁能完全抛开个人感情，[[毫不留情、毫不怜悯地下手]]，谁就做得对。",
              source: "中央集团军群后方地域司令部小册子《游击队员：组织与打击方法》，1941 年 10 月 12 日",
            },
          ],
          options: { secure: { label: "Gesehen · 已阅", order: "按既定命令执行。", effects: [] } },
          history:
            "各桥梁、车站的警戒兵力加倍，运输车队改为昼间编队行驶。后方地域报称击毙“游击队员”数万名，而至 11 月底本身阵亡仅 254 人：[[被杀者多为红军散兵、难民和村民]]，武装游击队大多转入更深的林区。\n" +
            "莫吉廖夫训练班灌输的口号是“犹太人在哪里，游击队员就在哪里”。此后，反游击作战与[[屠杀平民、屠杀犹太人]]合为一体。\n" +
            "其中最臭名昭著的：6 月 27 日在比亚韦斯托克，第 221 保安师所属的第 309 警察营枪杀犹太人近 2000 名，又将 500 至 700 人驱入犹太会堂纵火烧死。党卫队骑兵旅 8 月在普里皮亚季沼泽地屠杀犹太人，9 月又奉命到第 221 保安师防区执行所谓“清洗”。",
          historyQuote: {
            translation: "现已查明：犹太会堂是遭射击起火的，原因是[[有人从会堂里向外开枪]]。",
            source: "第 221 保安师作战日志，1941 年 6 月 28 日。师部用这句话为第 309 警察营在比亚韦斯托克烧死会堂里数百人开脱（美国国家档案馆缩微胶卷 T-315/1666）",
          },
        },
      };
}
// -------- a shock army on the map: announced to the Russian side the first time one appears (the 1st Shock Army, or
// the one the NKVD brigade makes of an army at half strength). The Germans get no word of it: Foreign Armies East
// still held that the Red Army had no reserves left when the counteroffensive began on 5 December.
function shockArmyAppears() {
  decisions.shockArmy ||
    ((decisions.shockArmy = currentTurn.turn),
    setTimeout(function () {
      showSideDispatches(shockArmyEvent, ["soviet"]);
    }, 900));
}
function shockArmyEvent() {
  const date = eventDate();
  return {
        id: "shockArmy",
        army: "soviet",
        kind: "order",
        musicSrc: "audio/artillery_march.webm",
        office: "Ставка Верховного Главнокомандования",
        officeEn: "Stavka of the Supreme High Command",
        stamp: "Совершенно секретно",
        slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
        place: "Moscow",
        date: date.en,
        title: "A shock army goes into the line",
        text: [
          "A shock army has joined the front: an army built not to hold but [[to break the enemy's front]], with more guns, more mortars and more automatic weapons than any other, and the Katyushas of the Guards mortar units.",
          "Its formations come from the depths of the country, from the Urals and Siberia. Where it strikes, [[the enemy will not stand]].",
        ],
        options: [{ id: "fire", label: "Огонь! Fire", order: "Throw the shock army where the front must be broken.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "The trains unload at night; by dawn the guns are dug in and camouflaged with snow. The gunners wait for the order, and [[the order will come]].",
        zh: {
          officeEn: "最高统帅部大本营",
          place: "莫斯科",
          date: date.zh,
          title: "突击集团军开上前线",
          text: [
            "一个突击集团军已开上前线。突击集团军不是用于防御，而是用于[[突破敌人防御]]的：火炮、迫击炮和自动武器多于其他集团军，并加强有近卫迫击炮部队的“喀秋莎”。",
            "它的兵团来自祖国纵深，来自乌拉尔和西伯利亚。它打到哪里，[[敌人就守不住哪里]]。",
          ],
          options: { fire: { label: "Огонь！开火", order: "将突击集团军用于必须突破敌人防御的地段。", effects: [] } },
          history: "军列夜间卸载；拂晓前，火炮已进入发射阵地，并用雪伪装。炮手们等着命令，[[命令一定会来]]。",
        },
      };
}
// -------- a unit withdrawn by its high command (unitEventsAtTurnStart): a dispatch to its side, after any dispatch on
// the screen is closed. Its text: WITHDRAWAL_DOCS[the event id](date, still on the map when withdrawn).
function whenNoDispatch(fn) {
  const o = document.getElementById("decision_overlay");
  o && "block" === o.style.display
    ? setTimeout(function () {
        whenNoDispatch(fn);
      }, 700)
    : fn();
}
function showWithdrawalDispatches(side, gone) {
  setTimeout(function () {
    whenNoDispatch(function () {
      showSideDispatches(
        function () {
          return withdrawalEvent(side, gone);
        },
        [side],
      );
    });
  }, 1200);
}
// The dispatches of the withdrawals, by the id of the event: a function of "on the map when withdrawn" that returns the
// dispatch (its date is that of the document, not of the turn: the decision may be older than the turn it takes effect)
const WITHDRAWAL_DOCS = {
  // the 31st Army: its divisions had passed to other armies by 9 October; on 12 October the army came under the 29th
  // Army; on 15 October its staff moved back north-east of Torzhok. The war diary of the troops of the Western Front,
  // October 1941 (ЦАМО ф.208; transcription pribfront.ru/5567.html). The Vatutin Operational Group comes in the same
  // turn with the same counter; the Stavka directive of 17 October (ЦАМО ф.213 оп.2002 д.1 л.7) does not name the 31st Army
  s31_withdraw_t3: function (onMap) {
    return {
      kind: "order",
      office: "Штаб Западного фронта",
      officeEn: "Western Front headquarters",
      stamp: "Совершенно секретно",
      slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
      from: "War diary of the troops of the Western Front",
      date: "9–15 October 1941",
      title: "The 31st Army has handed over its divisions",
      text: [
        "1. [[All the divisions of the 31st Army]] have been handed over to other armies: the 119th Rifle Division to the 29th Army, the 249th to the 22nd; the 110th has another task by order of the Chief of the General Staff. The army staff at Rzhev helps the staff of the 29th Army to organise the defence there (9 October).",
        "2. The 31st Army comes under the command of the 29th Army (12 October).",
        "3. The army staff moves from Medukovo to Ramushki, 45 km north-east of Torzhok (15 October).",
      ],
      quotes: [
        {
          original: "Поскольку все дивизии из 31 Армии переданы в другие армии, штарм последней помогает Штарму 29 организовать оборону в районе РЖЕВ.",
          translation: "As [[all the divisions of the 31st Army have been handed over to other armies]], its staff helps the staff of the 29th Army to organise the defence in the Rzhev area.",
          source: "War diary of the troops of the Western Front, 9 October 1941",
        },
        { original: "31 армия вошла в подчинение 29 армии.", translation: "The 31st Army has come under the command of the 29th Army.", source: "The same, 12 October 1941" },
      ],
      ordersTitle: ["Your note", "你的批示"],
      initialStamp: "Принято к сведению",
      options: [
        {
          id: "ok",
          label: "Принято к сведению · Noted",
          order: "The army staff goes into the reserve.",
          effects: [
            onMap ? "The 31st Army leaves the map: [[not a loss]]." : "The 31st Army, destroyed before, is not rebuilt.",
            "This turn the [[Vatutin Operational Group]] comes in at Mednoye with the same counter (reduced, fatigue 0); next turn it becomes the 31st Army.",
          ],
        },
      ],
      outcomeTitle: ["What happens next", "接下来发生了什么"],
      history:
        "On 17 October the Stavka forms the Kalinin Front (Colonel General I. S. Konev). The group of Lieutenant General N. F. Vatutin from the North-Western Front, three rifle divisions, two cavalry divisions, a tank brigade and a motorcycle regiment, [[strikes at the Germans breaking through to Torzhok]], at Mednoye. Then the field command of the 31st Army is set up again.",
      historyQuote: {
        original: "В состав войск Калининского фронта включить 22, 29 и 30 А Зап. фр., 183, 185 и 246 сд, 46 и 54 кд, 46 мотоциклетный полк и 8 тбр Сев.-Зап. фронта.",
        translation: "To include in the Kalinin Front the 22nd, 29th and 30th Armies of the Western Front, and [[the 183rd, 185th and 246th Rifle Divisions, the 46th and 54th Cavalry Divisions, the 46th Motorcycle Regiment and the 8th Tank Brigade]] of the North-Western Front.",
        source: "Directive of the Stavka forming the Kalinin Front, 17 October 1941, 18.30 (ЦАМО ф.213 оп.2002 д.1 л.7; «На правом фланге Московской битвы», Tver 1991, pp. 28–29)",
      },
      zh: {
        officeEn: "西方面军司令部",
        from: "西方面军作战日志",
        date: "1941 年 10 月 9 日至 15 日",
        title: "第 31 集团军所属各师已全部转隶",
        text: [
          "一、第 31 集团军[[所属各师均已转隶其他集团军]]：步兵第 119 师转隶第 29 集团军，步兵第 249 师转隶第 22 集团军；步兵第 110 师按总参谋长命令另有任务。集团军司令部在勒热夫，协助第 29 集团军司令部组织该地域防御（10 月 9 日）。",
          "二、第 31 集团军转归第 29 集团军指挥（10 月 12 日）。",
          "三、集团军司令部由梅杜科沃移驻托尔若克东北 45 公里的拉穆什基地域（10 月 15 日）。",
        ],
        quotes: [
          { translation: "由于第 31 集团军[[各师均已转隶其他集团军]]，该集团军司令部协助第 29 集团军司令部组织勒热夫地域的防御。", source: "西方面军作战日志，1941 年 10 月 9 日" },
          { translation: "第 31 集团军已转归第 29 集团军指挥。", source: "同上，1941 年 10 月 12 日" },
        ],
        options: {
          ok: {
            label: "Принято к сведению · 已阅",
            order: "集团军领率机关撤入预备队。",
            effects: [
              onMap ? "第 31 集团军离开地图：[[不算损失]]。" : "第 31 集团军此前已被消灭，不再重建。",
              "本回合[[瓦图京战役集群]]用同一个棋子在梅德诺耶到达（减员，疲劳 0），下回合改编为第 31 集团军。",
            ],
          },
        },
        history: "10 月 17 日，大本营组建加里宁方面军（司令员伊·斯·科涅夫上将）。西北方面军尼·费·瓦图京中将的战役集群（步兵师 3 个、骑兵师 2 个、坦克旅 1 个、摩托车团 1 个）在梅德诺耶[[截击向托尔若克突破的德军]]。随后，第 31 集团军野战领率机关重新组建。",
        historyQuote: {
          translation: "将西方面军第 22、29、30 集团军和西北方面军[[步兵第 183、185、246 师，骑兵第 46、54 师，摩托车第 46 团，坦克第 8 旅]]编入加里宁方面军。",
          source: "大本营组建加里宁方面军的指令，1941 年 10 月 17 日 18 时 30 分（ЦАМО ф.213 оп.2002 д.1 л.7；《莫斯科会战的右翼》，特维尔 1991，第 28—29 页）",
        },
      },
    };
  },
  // the Yermakov Operational Group (Bryansk Front): the Stavka's decision of 17 October, carried out when the 13th Army
  // had broken out on 22 October (research/fullmap_oob_south.md 2.2, verification K15: the chronicle «Битва под
  // Москвой. Хроника, факты, люди», 17, 18 and 22 October)
  sErm_withdraw_t4: function (onMap) {
    return {
      kind: "order",
      office: "Ставка Верховного Главнокомандования",
      officeEn: "Stavka of the Supreme High Command",
      stamp: "Совершенно секретно",
      slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
      to: "The Commander of the Bryansk Front",
      place: "Moscow",
      date: "17 October 1941",
      title: "The Yermakov Operational Group is disbanded",
      quotes: [
        {
          original: "…с выходом из окружения 13-й армии Брянского фронта группу генерал-майора А.Н. Ермакова ликвидировать…",
          translation: "…when the 13th Army of the Bryansk Front has come out of the encirclement, [[to disband the group of Major General A. N. Yermakov]]…",
          source: "The Stavka's decision of 17 October 1941, as the chronicle «Московская битва в хронике фактов и событий» (Moscow 2004, p. 180) gives it from the register of the Stavka's directives (ЦАМО ф.48а оп.3408 д.4 л.414)",
        },
      ],
      text: [
        "1. [[When the 13th Army has broken out]] of the encirclement, the operational group of Major General A. N. Yermakov is to be disbanded.",
        "2. Its formations pass to the commander of the 13th Army, Major General A. M. Gorodnyansky.",
      ],
      options: [
        {
          id: "ok",
          label: "Есть! Understood",
          order: "Disband the group once the 13th Army is out.",
          effects: [
            onMap
              ? "The Yermakov Operational Group leaves the map: [[not a loss]], and it [[cannot be rebuilt]]."
              : "The Yermakov Operational Group, destroyed before, [[can no longer be rebuilt]].",
          ],
        },
      ],
      outcomeTitle: ["What happens next", "接下来发生了什么"],
      history:
        "The group, a Guards and two rifle divisions, two cavalry divisions and two tank brigades, had some 33,500 men at the end of September. On 18 October it and the 13th Army struck towards each other and broke the ring. On 22 October the 13th Army was out: [[some 10,000 men, every one with his rifle]]. The same day Major General Yermakov took command of the 50th Army (one biography gives 13 October).",
      zh: {
        officeEn: "最高统帅部大本营",
        to: "布良斯克方面军司令员",
        place: "莫斯科",
        date: "1941 年 10 月 17 日",
        title: "撤销叶尔马科夫战役集群",
        quotes: [
          {
            translation: "……布良斯克方面军第 13 集团军突出合围以后，[[撤销阿·尼·叶尔马科夫少将集群]]……",
            source: "大本营 1941 年 10 月 17 日的决定，据《莫斯科会战大事记》（莫斯科，2004，第 180 页）按大本营指令登记簿转述（ЦАМО ф.48а оп.3408 д.4 л.414）",
          },
        ],
        text: [
          "一、[[第 13 集团军突出合围以后]]，撤销阿·尼·叶尔马科夫少将的战役集群。",
          "二、所属兵团转隶第 13 集团军司令员阿·米·戈罗德尼扬斯基少将。",
        ],
        options: {
          ok: {
            label: "Есть！遵命",
            order: "第 13 集团军出围后撤销该集群。",
            effects: [onMap ? "叶尔马科夫战役集群离开地图：[[不算损失]]，以后[[不能重建]]。" : "叶尔马科夫战役集群此前已被消灭，[[不能再重建]]。"],
          },
        },
        history: "该集群辖近卫步兵师 1 个、步兵师 2 个、骑兵师 2 个、坦克旅 2 个，9 月底约 3.35 万人。10 月 18 日，它与第 13 集团军相向突击，打开了合围圈。10 月 22 日第 13 集团军突出合围：[[约 1 万人，人人带着步枪]]。同日，叶尔马科夫少将调任第 50 集团军司令员（一部人物辞典作 10 月 13 日）。",
      },
    };
  },
  // the VIII Corps: withdrawn from the front in November 1941 and sent to Army Group D in France; in December it is in
  // Paris under the 1st Army; the 8th and 28th Divisions go with it to become light divisions, the 87th left in October
  // (Lexikon der Wehrmacht, VIIIKorps-R, 28ID-R; German Wikipedia «VIII. Armeekorps»)
  g8_withdraw_t5: function (onMap) {
    return {
      kind: "order",
      office: "Oberkommando des Heeres",
      officeEn: "German Army High Command",
      stamp: "Geheime Kommandosache",
      to: "Army Group Centre (Field Marshal von Bock)",
      place: "Mauerwald, East Prussia (headquarters of the OKH)",
      date: "November 1941",
      title: "The VIII Army Corps leaves the front",
      text: [
        "1. The headquarters of the VIII Army Corps is withdrawn from the front and goes to France, to [[Army Group D]].",
        "2. The 8th and 28th Infantry Divisions also go to France, to be reformed there as [[light divisions]]. The 87th Infantry Division left the corps in October.",
      ],
      ordersTitle: ["Your minute", "你的批示"],
      initialStamp: "Gesehen",
      options: [
        {
          id: "ok",
          label: "Gesehen · Seen",
          order: "Carry it out.",
          effects: [onMap ? "The VIII Corps leaves the map: [[not a loss]], and it [[cannot be rebuilt]]." : "The VIII Corps, destroyed before, [[can no longer be rebuilt]]."],
        },
      ],
      outcomeTitle: ["What happens next", "接下来发生了什么"],
      history: "In December the corps headquarters is in Paris, under the 1st Army. Before Moscow the army group goes into its last attack [[one corps weaker]].",
      zh: {
        officeEn: "陆军总司令部",
        to: "中央集团军群司令部（冯·博克元帅）",
        place: "东普鲁士毛尔森林（陆军总司令部驻地）",
        date: "1941 年 11 月",
        title: "第 8 军撤出前线",
        text: [
          "一、第 8 军军部撤出前线，调往法国，归 [[D 集团军群]]指挥。",
          "二、第 8、第 28 步兵师同样调往法国，改编为[[轻步兵师]]。第 87 步兵师已于 10 月脱离本军。",
        ],
        options: {
          ok: {
            label: "Gesehen · 已阅",
            order: "照此执行。",
            effects: [onMap ? "第 8 军离开地图：[[不算损失]]，以后[[不能重建]]。" : "第 8 军此前已被消灭，[[不能再重建]]。"],
          },
        },
        history: "12 月，第 8 军军部在巴黎，隶属第 1 集团军。中央集团军群在莫斯科城下的最后一次进攻里[[少了一个军]]。",
      },
    };
  },
};
function withdrawalEvent(side, gone) {
  const docs = gone.map(function (g) {
      return WITHDRAWAL_DOCS[g.ev.id](g.onMap);
    }),
    d = docs[0];
  // (one withdrawal a turn on each side so far; several would share the first one's dispatch)
  return Object.assign({}, d, {
    id: "withdrawal",
    army: side,
    text: [].concat.apply(
      [],
      docs.map(function (x) {
        return x.text;
      }),
    ),
    zh: Object.assign({}, d.zh, {
      text: [].concat.apply(
        [],
        docs.map(function (x) {
          return x.zh.text;
        }),
      ),
    }),
  });
}
// -------- the "European crusade against Bolshevism": at the start of the German turn 6 (23 November) the French
// Legion of volunteers against Bolshevism (Infantry Regiment 638) comes up to the front west of Moscow (the Spanish
// Blue Squadron flies in the same sector; the Blue Division fights on the Volkhov). A German dispatch, once.
function crusadeCheck() {
  6 === currentTurn.turn &&
    !decisions.crusade &&
    ((decisions.crusade = currentTurn.turn),
    setTimeout(function () {
      showSideDispatches(crusadeEvent, ["german"]);
    }, 900));
}
function crusadeEvent() {
  const date = eventDate();
  return {
    id: "crusade",
    army: "german",
    kind: "order",
    musicSrc: "audio/division_azul.webm",
    office: "Oberkommando des Heeres",
    officeEn: "German Army High Command",
    stamp: "Geheime Kommandosache",
    place: "Mauerwald, East Prussia (headquarters of the OKH)",
    date: date.en,
    title: "The European crusade",
    text: [
      "1. The French Legion of volunteers against Bolshevism, Infantry Regiment 638 of the Wehrmacht, part of [[Europe's crusade against Bolshevism]], is coming up to the front west of Moscow under the 7th Infantry Division.",
      "2. In the air before Moscow the Spanish “Blue Squadron” fights with the Luftwaffe; the Spanish Blue Division (250th Infantry Division) holds the Volkhov with Army Group North.",
      "3. The legion is badly equipped and has no winter clothing. It goes into the line in the hardest frost of the year, in the snowbound woods west of Moscow, [[at twenty degrees of frost and below]].",
    ],
    options: [{ id: "noted", label: "Zur Kenntnis. Noted", order: "Put the legion into the line.", effects: [] }],
    outcomeTitle: ["What happens next", "接下来发生了什么"],
    history: "On 1 December the legion attacks in the snow at Dyutkovo. Within days it has lost [[a large part of its men to fire and frostbite]], and between 6 and 9 December it is pulled out of the line, worn out, before the Soviet counter-offensive reaches its sector.",
    zh: {
      officeEn: "德国陆军总司令部",
      place: "东普鲁士毛尔森林（陆军总司令部驻地）",
      date: date.zh,
      title: "欧洲十字军",
      text: [
        "一、法国反布尔什维主义志愿军团（国防军第 638 步兵团）作为[[讨伐布尔什维主义的欧洲十字军]]的一部，正开赴莫斯科以西前线，配属第 7 步兵师。",
        "二、莫斯科方向空中，西班牙“蓝色中队”随德国空军作战；西班牙蓝色师（第 250 步兵师）在北方集团军群的沃尔霍夫河一线。",
        "三、该军团装备不足，没有冬季被服，将在入冬以来最严寒的时候，在莫斯科以西积雪的林地投入战斗，[[气温在零下二十度以下]]。",
      ],
      options: { noted: { label: "Zur Kenntnis！已知悉", order: "将该军团投入战斗。", effects: [] } },
      history: "12 月 1 日，军团在焦特科沃一带的雪地里发起进攻。几天之内，它就因[[战火和冻伤损失了大批人员]]，12 月 6 日至 9 日因减员过重被撤下战线，没有等到苏军反攻打到这一地段。",
    },
  };
}
// -------- the first Soviet town the Germans take in a game: for the German player (or two players) the communiqué of
// the Wehrmacht on a banner, with a song of the "Ostland" (the colonisation of the East), the two songs taking turns
// from one game to the next; for the Russian player the bulletin of the Soviet Information Bureau, without music
function townOccupied(hex) {
  if (decisions.townOccupied) return;
  decisions.townOccupied = currentTurn.turn;
  const n = cityNameOf(hex.x + "," + hex.y, "a town", "一座城镇");
  // the Russian player hears it from the Soviet Information Bureau, with no German song
  if ("german" === playAIAs)
    return void showEventBanner(
      '<small class="banner_kicker">От Советского Информбюро</small><img src="img/soviet_marker.png" />' +
        L("After stubborn fighting our troops have abandoned " + n + ".", "经过顽强战斗，我军撤出了" + n + "。") +
        "<span>" +
        L(
          "With the enemy come the occupiers' gallows, requisitions and round-ups. The enemy will pay for every town: death to the German occupiers!",
          "敌军进城以后，随之而来的是占领者的绞架、强征和搜捕。敌人要为每一座城镇付出代价：消灭德国占领军！",
        ) +
        "</span>",
      6e3,
    );
  showEventBanner(
    '<small class="banner_kicker">Das Oberkommando der Wehrmacht gibt bekannt</small><img src="img/german_marker.png" />' +
      L("German troops have taken " + n + ".", "德军已攻占" + n + "。") +
      "<span>" +
      L(
        "The occupation authorities follow the troops: registration of the inhabitants, requisitions of grain and cattle, forced labour, the hunt for Party members and Jews; notices and gallows go up in the square.",
        "占领机关随部队进驻：登记居民，征收粮食和牲畜，强征劳工，搜捕党员和犹太人；广场上贴出了告示，竖起了绞架。",
      ) +
      "</span>",
    6e3,
  );
  let k = 0;
  try {
    ((k = +(window.localStorage.getItem("b4mOstlandSong") || 0)), window.localStorage.setItem("b4mOstlandSong", String(1 - k)));
  } catch (e) {}
  playEndingMusic(0 === k ? "audio/ostland_reiten.webm" : "audio/ostland_ritt.webm");
}
// -------- the double battle of Vyazma and Bryansk: in October 1941 seven Soviet armies were cut off before the mud
// (the 19th, 20th, 24th and 32nd at Vyazma, the 3rd, 13th and 50th at Bryansk). If the Red Army has lost as many men
// by the time the mud begins (the start of the German turn 3): seven armies of 40,000, a dispatch for each side, once.
const POCKETS_ARMIES = 7;
// a scenario that ends before the mud (turn 2) reckons the pockets at its end
function pocketsAtEnd() {
  return LAST_TURN < 3 && !decisions.pockets && currentLosses().soviet >= POCKETS_ARMIES * MEN.soviet ? ((decisions.pockets = currentTurn.turn), !0) : !1;
}
function pocketsCheck() {
  3 === currentTurn.turn &&
    !decisions.pockets &&
    currentLosses().soviet >= POCKETS_ARMIES * MEN.soviet &&
    ((decisions.pockets = currentTurn.turn),
    setTimeout(function () {
      showSideDispatches(pocketsEvent, ["german", "soviet"]);
    }, 900));
}
function pocketsEvent(side) {
  const date = eventDate(),
    lost = fmtMen(currentLosses().soviet);
  return "soviet" === side
    ? {
        id: "pockets",
        army: "soviet",
        kind: "order",
        office: "Ставка Верховного Главнокомандования",
        officeEn: "Stavka of the Supreme High Command",
        stamp: "Совершенно секретно",
        slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
        place: "Moscow",
        date: date.en,
        title: "The pockets of Vyazma and Bryansk",
        text: [
          "Masses of enemy tanks and motorised troops have broken through our defence on both flanks and closed the ring behind Vyazma: the 19th, 20th, 24th and 32nd Armies are surrounded west of the city. To the south the 3rd, 13th and 50th Armies of the Bryansk Front are cut off and fight their way east through the forests.",
          "Since 2 October the Red Army has lost [[" + lost + " men]]. The surrounded armies fight on and tie down the enemy's divisions: every day they hold is [[a day won for the Mozhaisk line]].",
        ],
        quotes: [
          {
            original: "Благодаря упорству и стойкости, которые проявили наши войска, дравшиеся в окружении в районе Вязьмы, мы выиграли драгоценное время для организации обороны на можайской линии. Кровь и жертвы, понесенные войсками окруженной группировки, оказались не напрасными.",
            translation: "Thanks to the tenacity and steadfastness of our troops fighting in the encirclement around Vyazma, we gained precious time to organise the defence of the Mozhaisk line. The blood and the sacrifices of the encircled troops [[were not in vain]].",
            source: "G. K. Zhukov, memoirs (quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 7)",
          },
        ],
        options: [{ id: "hold", label: "Ни шагу назад! Not a step back", order: "Hold the Mozhaisk line while the surrounded armies fight on.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "The remnants of the surrounded armies break out in small groups through the forests; many stay behind the German lines and [[go over to the partisans]]. Behind them the Mozhaisk line fills with fresh divisions from the reserve and from the Far East.",
        zh: {
          officeEn: "最高统帅部大本营",
          place: "莫斯科",
          date: date.zh,
          title: "维亚济马和布良斯克包围圈",
          text: [
            "敌人以大量坦克和摩托化兵团在两翼突破我军防御，在维亚济马以西合围了第 19、第 20、第 24、第 32 集团军。南面，布良斯克方面军的第 3、第 13、第 50 集团军被切断，正经森林向东突围。",
            "10 月 2 日以来，红军已损失 [[" + lost + " 人]]。被围的集团军仍在战斗，牵制着敌人的大批兵力：他们每坚持一天，就为[[莫扎伊斯克防线赢得一天]]。",
          ],
          quotes: [
            {
              translation: "由于在维亚济马地区陷入包围的我军表现出顽强和坚定，我们赢得了组织莫扎伊斯克防线的宝贵时间。被围部队流的血、作出的牺牲[[没有白费]]。",
              source: "格·康·朱可夫回忆录（引自 亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 7 章）",
            },
          ],
          options: { hold: { label: "Ни шагу назад！一步也不许后退", order: "被围集团军坚持战斗期间，坚守莫扎伊斯克防线。", effects: [] } },
          history: "被围集团军的残部以小股经森林突围；不少人留在德军后方，[[参加了游击队]]。在他们身后，从大本营预备队和远东调来的新锐师陆续在莫扎伊斯克防线上展开。",
        },
      }
    : {
        id: "pockets",
        army: "german",
        kind: "order",
        musicSrc: "audio/russlandlied.webm",
        office: "Oberkommando der Wehrmacht",
        officeEn: "Wehrmacht High Command",
        stamp: "Sondermeldung",
        place: "Führerhauptquartier",
        date: date.en,
        title: "The double battle of Vyazma and Bryansk",
        text: [
          "From the Führer's headquarters: Army Group Centre has closed two great pockets. At Vyazma the 3rd and 4th Panzer Groups have met behind four enemy armies; at Bryansk the 2nd Panzer Army and the 2nd Army have cut off three more.",
          "Since 2 October the enemy has lost [[" + lost + " men]]. On 9 October the Reich press chief, Dietrich, told the world: [[“The campaign in the East has been decided with the shattering of Timoshenko's army group!”]]",
        ],
        quotes: [
          {
            original: "Противник перед фронтом группы армий разбит. Остатки отступают, переходя местами в контратаки. Группа армий преследует противника.",
            translation: "The enemy before the front of the army group is beaten. Its remnants are falling back, counter-attacking in places. [[The army group is pursuing the enemy.]]",
            source: "Order of Army Group Centre for the continuation of the operations against Moscow, 14 October 1941 (Russian text quoted by A. M. Samsonov, ch. 7)",
          },
        ],
        options: [{ id: "onward", label: "Weiter nach Moskau! On to Moscow", order: "Clear the pockets and pursue towards Moscow.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "Clearing the pockets takes until 20 October; the Wehrmacht communiqué will report 663,000 prisoners, 1,242 tanks and 5,412 guns. The panzer divisions wait for fuel, and then the rain begins: [[the roads to Moscow turn to mud]].",
        zh: {
          officeEn: "德国国防军最高统帅部",
          place: "元首大本营",
          date: date.zh,
          title: "维亚济马和布良斯克的双重合围战",
          text: [
            "元首大本营公告：中央集团军群已完成两个大包围圈的合围。在维亚济马，第 3、第 4 装甲集群在敌军四个集团军背后会师；在布良斯克，第 2 装甲集团军和第 2 集团军又合围了敌军三个集团军。",
            "10 月 2 日以来，敌军已损失 [[" + lost + " 人]]。10 月 9 日，帝国新闻局长迪特里希向全世界宣布：[[“随着铁木辛哥集团军群被粉碎，东方战局已见分晓！”]]",
          ],
          quotes: [
            {
              translation: "集团军群当面之敌已被击溃。其残部正在后退，有些地方转入反冲击。[[集团军群正在追击敌人。]]",
              source: "中央集团军群关于继续对莫斯科作战的命令，1941 年 10 月 14 日（俄译本引自萨姆索诺夫，第 7 章）",
            },
          ],
          options: { onward: { label: "Weiter nach Moskau！向莫斯科前进", order: "肃清包围圈，向莫斯科追击。", effects: [] } },
          history: "肃清包围圈的战斗一直持续到 10 月 20 日前后；国防军公报宣布俘虏 663,000 人，缴获和击毁坦克 1,242 辆、火炮 5,412 门。装甲师等待油料补给，而秋雨已经开始：[[通往莫斯科的道路成了泥沼]]。",
        },
      };
}
// -------- Typhoon, the second stage: after the conference at Orsha the Germans resume the offensive on Moscow on
// 15 and 16 November (north: the 3rd and 4th Panzer Groups towards Klin, Solnechnogorsk and Istra; south, from the
// 18th: Guderian round Tula towards Kashira). At the start of the German turn 5 (16 November), if Moscow still
// holds: a dispatch for each side, once. No rule changes with it.
function typhoon2Check() {
  5 === currentTurn.turn &&
    !decisions.typhoon2 &&
    !moscowLost() &&
    ((decisions.typhoon2 = currentTurn.turn),
    setTimeout(function () {
      showSideDispatches(typhoon2Event, ["german", "soviet"]);
    }, 900));
}
function typhoon2Event(side) {
  const date = eventDate(),
    warm = "clothing" === decisions.trains;
  return "soviet" === side
    ? {
        id: "typhoon2",
        army: "soviet",
        kind: "order",
        musicSrc: "audio/moscow_defenders.mp3",
        office: "Военный совет Западного фронта",
        officeEn: "Military Council of the Western Front",
        stamp: "Совершенно секретно",
        slogan: { original: "Пусть осенит вас победоносное знамя великого Ленина!", en: "May the victorious banner of the great Lenin overshadow you!", zh: "让伟大的列宁的胜利旗帜引导你们！" },
        place: "Perkhushkovo",
        date: date.en,
        title: "The enemy resumes the offensive on Moscow",
        text: [
          "Having brought up as many as ten more divisions, the enemy has resumed the general offensive on the capital. The 3rd and 4th Panzer Groups are breaking through towards Klin, Solnechnogorsk and Istra to go round Moscow from the north-west; from the south-west Guderian's 2nd Panzer Army is preparing to go round Tula.",
          "Before the Western Front stand [[51 divisions, 13 of them panzer]]; on the flanks, where the enemy strikes with his mobile formations, he has [[six to seven times as many tanks]]. In the first half of November the front has received 100,000 men, 300 tanks and 2,000 guns.",
        ],
        quotes: [
          {
            original: "Мы вынуждены были пятиться... За три дня непрерывного боя части армии местами отошли на 5 — 8 км. Но прорвать оборону нигде немцам не удалось.",
            translation: "We were forced to back away... In three days of continuous fighting the units of the army fell back 5–8 km in places. But [[nowhere did the Germans manage to break through the defence]].",
            source: "K. K. Rokossovsky, commander of the 16th Army, memoirs (quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 7)",
          },
        ],
        options: [{ id: "stand", label: "Позади Москва! Moscow is behind us", order: "Wear the enemy down on every line before the capital.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "Day and night the fighting goes on at the near approaches to the capital. On 16 November, at the Dubosekovo siding, [[28 men of Panfilov's division]] stopped the enemy's tanks with grenades, anti-tank rifles and bottles of incendiary mixture. The armies give ground step by step, two or three kilometres a day, and make the enemy pay for every one; behind them the 1st Shock Army gathers at Zagorsk, the 10th at Ryazan and the 20th at Lobnya and Khimki, [[for the hour of the counter-blow]].",
        zh: {
          officeEn: "西方面军军事委员会",
          place: "佩尔胡什科沃",
          date: date.zh,
          title: "敌人恢复对莫斯科的进攻",
          text: [
            "敌人又从其他方向调来多达 10 个师，恢复了对首都的总攻。第 3、第 4 装甲集群正向克林、索尔涅奇诺戈尔斯克和伊斯特拉突破，企图从西北方向迂回莫斯科；在西南方向，古德里安的第 2 装甲集团军准备从图拉侧后迂回。",
            "西方面军当面之敌有 [[51 个师，其中坦克师 13 个]]；在敌人以快速兵团实施主要突击的方面军两翼，[[敌人的坦克多于我军六至七倍]]。11 月上半月，方面军已补充 10 万人、300 辆坦克和 2000 门火炮。",
          ],
          quotes: [
            {
              translation: "我们不得不后退……经过三天连续战斗，集团军所属部队有些地方后退了 5 至 8 公里。但是[[德军哪里也没能突破我们的防御]]。",
              source: "康·康·罗科索夫斯基（第 16 集团军司令员）回忆录（引自 亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 7 章）",
            },
          ],
          options: { stand: { label: "Позади Москва！身后就是莫斯科", order: "在首都接近地的每一道防线上消耗敌人。", effects: [] } },
          history: "首都近接近地上的战斗昼夜不停。11 月 16 日，在杜博谢科沃会让站，[[潘菲洛夫师的 28 名战士]]用手榴弹、反坦克枪和燃烧瓶挡住了敌人的坦克。各集团军一步一步地后退，每天两三公里，让敌人为每一公里付出代价；在他们身后，突击第 1 集团军在扎戈尔斯克、第 10 集团军在梁赞、第 20 集团军在洛布尼亚和希姆基集结，[[等待反突击的时刻]]。",
        },
      }
    : {
        id: "typhoon2",
        army: "german",
        kind: "order",
        musicSrc: "audio/russlandlied.webm",
        office: "Oberkommando der Heeresgruppe Mitte",
        officeEn: "Army Group Centre High Command",
        stamp: "Geheime Kommandosache",
        place: "Smolensk",
        date: date.en,
        title: "Typhoon, the second stage",
        text: [
          "1. The frost has hardened the roads: the panzers can move again.",
          "2. At Orsha on 13 November the Chief of the General Staff of the Army, Colonel General Halder, has met the chiefs of staff of the army groups. North and South want to dig in and wait for the spring; Army Group Centre wants [[one last attempt to take Moscow]]. The High Command of the Army, with the Führer's agreement, has decided: the offensive goes on, to finish with Moscow before the winter.",
          "3. Against the Russian Western Front the army group commits [[51 divisions, 13 of them panzer and 4 motorised]]. In the north the 3rd and 4th Panzer Groups break through towards Klin, Solnechnogorsk and Istra and go round Moscow from the north-west; in the south Colonel General Guderian's 2nd Panzer Army goes round Tula towards Kashira and Kolomna.",
          "4. The troops live off the land: felt boots, furs and food are requisitioned from the inhabitants, and to quarter the troops [[the inhabitants are turned out of their houses]], in the frost.",
        ],
        quotes: [
          {
            original: "Что касается представителей группы армий «Центр», то они высказались за то, чтобы сделать последнюю попытку захватить Москву.",
            translation: "As for the representatives of Army Group Centre, they spoke in favour of [[making one last attempt to take Moscow]].",
            source: "G. Blumentritt, chief of staff of the 4th Army, «Роковые решения» (quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 7)",
          },
        ],
        options: [{ id: "attack", label: "Angriff! Attack", order: "The army group resumes the offensive on Moscow.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "In the clear frost the panzer divisions roll out towards Klin and towards Tula, the infantry marching behind them in the snow" + (warm ? ", in the sheepskins and felt boots that came up with the clothing trains" : " in their thin cloth greatcoats") + ". Every village on the way is fought for, and every night [[the frost grows harder]].",
        zh: {
          officeEn: "中央集团军群司令部",
          place: "斯摩棱斯克",
          date: date.zh,
          title: "台风行动第二阶段",
          text: [
            "一、严寒已使道路冻结，装甲部队恢复机动。",
            "二、11 月 13 日，陆军总参谋长哈尔德大将在奥尔沙召集各集团军群参谋长开会。北方、南方集团军群主张转入防御，待来春再战；中央集团军群主张[[再作最后一次努力，攻占莫斯科]]。陆军总司令部经元首同意决定：继续进攻，务求在入冬前解决莫斯科。",
            "三、集团军群对敌西方面军投入 [[51 个师（其中装甲师 13 个、摩托化师 4 个）]]。北面，第 3、第 4 装甲集群向克林、索尔涅奇诺戈尔斯克和伊斯特拉突破，由西北迂回莫斯科；南面，古德里安大将的第 2 装甲集团军从图拉侧后迂回，向卡希拉和科洛姆纳进攻。",
            "四、部队就地征发：毡靴、皮衣和粮秣向居民征收；为保障部队宿营，[[居民一律逐出住房]]，时值严寒。",
          ],
          quotes: [
            {
              translation: "至于中央集团军群的代表，他们主张[[再作最后一次尝试，夺取莫斯科]]。",
              source: "G. 布卢门特里特（第 4 集团军参谋长）《致命的决策》（引自 亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 7 章）",
            },
          ],
          options: { attack: { label: "Angriff！进攻", order: "集团军群恢复对莫斯科的进攻。", effects: [] } },
          history: "装甲师在晴朗的严寒中开向克林和图拉，步兵" + (warm ? "穿着被服列车运来的羊皮袄和毡靴" : "只穿着单薄的呢子大衣") + "在雪地里跟在后面行军。沿途每个村庄都要争夺，而且[[一夜比一夜冷]]。",
        },
      };
}
// -------- a whole army destroyed: when one side has no unit left on the map, a dispatch to each side, once per game
// for each side. Only the dispatch: the rules do not change, and the side brings units back with its reinforcements
// and replacements. Checked a moment after the counters are redrawn, when nothing is moving and no dispatch is open.
// A side counts as destroyed only after its units have been seen on the map in this game (not while it is still
// setting up, when the German counters are not placed yet)
let wipedTimer = null;
const wipedSeen = { german: !1, soviet: !1 };
function scheduleWipedCheck() {
  (clearTimeout(wipedTimer), (wipedTimer = setTimeout(wipedCheck, 700)));
}
function wipedCheck() {
  if (!(currentTurn.turn >= 1) || "game over" === currentTurn.phase || "setup" === currentTurn.phase) return;
  const overlay = document.getElementById("decision_overlay");
  if (unitsMoving > 0 || (overlay && "block" === overlay.style.display)) return void scheduleWipedCheck();
  ["german", "soviet"].forEach(function (lost) {
    const key = "wiped_" + lost,
      onMap = b4mUnits.some(function (u) {
        return u.army === lost && u.position;
      });
    onMap && (wipedSeen[lost] = !0);
    decisions[key] ||
      onMap ||
      !wipedSeen[lost] ||
      ((decisions[key] = currentTurn.turn),
      setTimeout(function () {
        showSideDispatches(function (side) {
          return wipedEvent(lost, side);
        }, ["german", "soviet"]);
      }, 300));
  });
  achievementsCheck();
}
function wipedEvent(lost, side) {
  const date = eventDate(),
    id = "wiped_" + lost;
  if ("soviet" === lost)
    return "german" === side
      ? {
          id: id,
          army: "german",
          kind: "order",
          musicSrc: "audio/ss_feindesland.mp3",
          office: "Oberkommando der Wehrmacht",
          officeEn: "Wehrmacht High Command",
          stamp: "Sondermeldung",
          place: "Führerhauptquartier",
          date: date.en,
          title: "No Russian division stands before Moscow",
          text: [
            "Special announcement from the Führer's headquarters: the Russian armies between Army Group Centre and Moscow have been destroyed. [[Not one enemy unit holds the front any longer]], and the roads to the capital lie open to the panzer divisions.",
            "Behind the troops come the Einsatzgruppen and the economic staffs: the commissars and the Jews are shot, the grain and the cattle go to the Reich, and [[the people of the conquered land are left to hunger]]: they are wanted only as slave labour.",
          ],
          quotes: [
            {
              original: "Вопрос о том, живут ли нация в довольстве или живут в голоде, интересует нас постольку, поскольку нам необходим рабский труд для нашей культуры.",
              translation: "Whether a nation lives in plenty or in hunger interests us only in so far as [[we need its slave labour for our culture]].",
              source: "H. Himmler, Reichsführer-SS, in a speech (Russian text quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 6)",
            },
          ],
          options: [{ id: "onward", label: "Vorwärts nach Moskau! On to Moscow", order: "Drive into the empty front before the Russians can close it.", effects: [] }],
          outcomeTitle: ["What happens next", "接下来发生了什么"],
          history: "From the depths of the country the Russians are already sending new divisions west by rail: [[the ground must be taken before they arrive]].",
          zh: {
            officeEn: "德国国防军最高统帅部",
            place: "元首大本营",
            date: date.zh,
            title: "莫斯科前面已没有一个俄国师",
            text: [
              "元首大本营特别公报：中央集团军群与莫斯科之间的敌军各集团军已被歼灭。[[敌军已无一支部队据守战线]]，通往首都的道路已向装甲师敞开。",
              "随部队跟进的特别行动队和经济参谋部按既定方针行事：枪决政治委员和犹太人，粮食和牲畜运回德国本土，[[被征服地区的居民听任挨饿]]，只当作奴隶劳动力。",
            ],
            quotes: [
              {
                translation: "一个民族是生活富足还是忍饥挨饿，我们关心的只是一点：[[我们的文化需要他们的奴隶劳动]]。",
                source: "H. 希姆莱（党卫队全国领袖）讲话（俄译文引自 亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 6 章）",
              },
            ],
            options: { onward: { label: "Vorwärts nach Moskau！向莫斯科前进", order: "趁俄国人尚未堵塞缺口，向空虚的正面突进。", effects: [] } },
            history: "俄国人已从纵深经铁路向西输送新的师：[[必须在其到达之前夺取地域]]。",
          },
        }
      : {
          id: id,
          army: "soviet",
          kind: "order",
          musicSrc: "audio/dark_night.webm",
          office: "Ставка Верховного Главнокомандования",
          officeEn: "Stavka of the Supreme High Command",
          stamp: "Совершенно секретно",
          slogan: { original: "Враг будет разбит, победа будет за нами!", en: "The enemy will be beaten, victory will be ours!", zh: "敌人一定会被击溃，胜利一定属于我们！" },
          place: "Moscow",
          date: date.en,
          title: "The armies before Moscow have perished",
          text: [
            "In heavy fighting before the capital the armies of the front have been destroyed. They fought to the last man and the last shell, and [[no unit of theirs is left in the field]].",
            "The Stavka throws in everything it has: new divisions from the reserve, from Siberia and from the Urals are on their way to the front by rail. In the forests behind the enemy's lines [[the partisans fight on]].",
          ],
          quotes: [
            {
              original: "Ты сейчас далеко-далеко.\nМежду нами снега и снега.\nДо тебя мне дойти нелегко,\nА до смерти — четыре шага.",
              translation: "You are far, far away now. Between us lie snows and snows. It is hard for me to reach you, [[and death is four steps away]].",
              source: "A. Surkov, «В землянке» (In the Dugout), written at the front near Istra, November 1941",
            },
          ],
          options: [{ id: "reserves", label: "Все силы — на защиту Москвы! Every force to the defence of Moscow", order: "Bring up the reserves and build the front again.", effects: [] }],
          outcomeTitle: ["What happens next", "接下来发生了什么"],
          history: "The trains of the reserve unload at the stations east of Moscow, and the new divisions go straight into the line: [[the front is being built again]].",
          zh: {
            officeEn: "最高统帅部大本营",
            place: "莫斯科",
            date: date.zh,
            title: "莫斯科城下的各集团军壮烈牺牲",
            text: [
              "在首都接近地的激战中，方面军各集团军全部壮烈牺牲。他们战斗到最后一人、最后一发炮弹，[[战场上已没有他们的一支部队]]。",
              "大本营投入了全部力量：预备队和从西伯利亚、乌拉尔调来的新锐师正经铁路开赴前线。在敌后的森林里，[[游击队仍在战斗]]。",
            ],
            quotes: [
              {
                translation: "你现在离我很远很远，我们之间隔着茫茫白雪。我要走到你身边很难，[[而离死亡只有四步]]。",
                source: "阿·苏尔科夫《在掩蔽部里》，1941 年 11 月写于伊斯特拉附近前线",
              },
            ],
            options: { reserves: { label: "Все силы — на защиту Москвы！全力保卫莫斯科", order: "调上预备队，重新建立战线。", effects: [] } },
            history: "预备队军列在莫斯科以东各车站卸载，新锐师下车后直接投入战斗：[[战线正在重新建立]]。",
          },
        };
  return "soviet" === side
    ? {
        id: id,
        army: "soviet",
        kind: "radio",
        musicSrc: "audio/defenders_hoi4.webm",
        office: "Советское Информбюро",
        officeEn: "Soviet Information Bureau, Moscow radio",
        stamp: "В последний час",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        place: "Moscow radio",
        date: date.en,
        title: "The German armies before Moscow are destroyed",
        text: [
          "In the last hour: our troops have completed the destruction of the German-fascist armies before Moscow. [[Not one German division is left in the field]]: their remnants have been taken prisoner, their tanks, guns and lorries lie abandoned in the snow.",
          "On the roads to the west our soldiers see what the occupiers have left behind them: [[burned villages, gallows in the squares, the bodies of the shot]]. Istra is burned, the New Jerusalem monastery blown up, Tolstoy's estate at Yasnaya Polyana plundered.",
        ],
        quotes: [
          {
            original: "В Московской области гитлеровцы сожгли Истру, разрушили Сталиногорск, Наро-Фоминск, Верею, Рузу, Боровск, Михайлов.",
            translation: "In the Moscow region the Hitlerites [[burned Istra]] and destroyed Stalinogorsk, Naro-Fominsk, Vereya, Ruza, Borovsk and Mikhailov.",
            source: "A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 7",
          },
        ],
        options: [{ id: "onward", label: "Вперёд, на Запад! Forward to the West", order: "Pursue the enemy without rest.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "The Germans are already bringing up new divisions from the west, but for now [[the front before Moscow is open]] to the Red Army.",
        zh: {
          officeEn: "苏联情报局，莫斯科广播电台",
          place: "莫斯科广播电台",
          date: date.zh,
          title: "莫斯科城下的德军被歼灭",
          text: [
            "最新消息：我军已经全歼莫斯科城下的德国法西斯军队。[[战场上再也没有一个德国师]]：残敌已被俘虏，敌人的坦克、火炮和汽车丢弃在雪地里。",
            "在西去的路上，我们的战士看到了占领者留下的东西：[[烧毁的村庄，广场上的绞架，被枪杀者的尸体]]。伊斯特拉被烧光，新耶路撒冷修道院被炸毁，托尔斯泰的雅斯纳亚·波良纳庄园遭到洗劫。",
          ],
          quotes: [
            {
              translation: "在莫斯科州，希特勒分子[[烧毁了伊斯特拉]]，毁坏了斯大林诺戈尔斯克、纳罗-福明斯克、韦列亚、鲁扎、博罗夫斯克、米哈伊洛夫。",
              source: "亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 7 章",
            },
          ],
          options: { onward: { label: "Вперёд, на Запад！向西前进", order: "不停顿地追击敌人。", effects: [] } },
          history: "德军已经在从西面调来新的师，但眼下[[莫斯科前面的战线向红军敞开着]]。",
        },
      }
    : {
        id: id,
        army: "german",
        kind: "order",
        musicSrc: "audio/rising_sun_blues.mp3",
        office: "Oberkommando der Wehrmacht",
        officeEn: "Wehrmacht High Command",
        stamp: "Wehrmachtbericht",
        place: "Führerhauptquartier",
        date: date.en,
        title: "Army Group Centre is destroyed",
        text: [
          "Wehrmacht communiqué: in the central sector of the Eastern Front the heavy defensive fighting goes on. Our divisions have fought [[true to their oath, to the last cartridge]].",
        ],
        quotes: [
          {
            original: "Наступление на Москву провалилось. Все жертвы и усилия наших доблестных войск оказались напрасными. Мы потерпели серьезное поражение...",
            translation: "The offensive on Moscow has failed. All the sacrifices and efforts of our gallant troops have been in vain. [[We have suffered a serious defeat]]...",
            source: "H. Guderian, «Воспоминания солдата» (Russian text quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», 1980, ch. 7)",
          },
        ],
        options: [{ id: "noted", label: "Zur Kenntnis. Noted", order: "Send the new divisions east to build the front again.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "In truth [[the army group no longer exists]]: its divisions are destroyed, the survivors march into Soviet captivity, the wounded lie frozen in the snow along the roads, and in the Reich the families wait for letters that will not come. In the depots of the Reich and of the West new divisions are loaded onto the trains for the East: the front must be built again before the Russians reach Smolensk.",
        zh: {
          officeEn: "德国国防军最高统帅部",
          place: "元首大本营",
          date: date.zh,
          title: "中央集团军群覆没",
          text: [
            "国防军公报：东线中段激烈的防御战仍在继续。我军各师[[忠于誓言，战斗到最后一发子弹]]。",
          ],
          quotes: [
            {
              translation: "对莫斯科的进攻失败了。我们英勇部队的一切牺牲和努力都白费了。[[我们遭到了严重的失败]]……",
              source: "H. 古德里安《一个士兵的回忆》（俄译文引自 亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，1980 年，第 7 章）",
            },
          ],
          options: { noted: { label: "Zur Kenntnis！已知悉", order: "调新的师东运，重建战线。", effects: [] } },
          history: "实际上[[集团军群已经不复存在]]：各师被歼灭，幸存者走向苏军的战俘营，伤员冻僵在路边的雪地里；帝国国内，家属们在等永远不会再来的信。帝国本土和西线的兵站里，新的师正装上开往东方的列车：必须赶在俄国人打到斯摩棱斯克之前重新建立战线。",
        },
      };
}
// ---------------------------------------------------------------- Achievements
// Kept in the browser across games. An achievement of one side is earned only by a human playing that side (in a
// game against the computer, the computer earns nothing); in a game for two players at one screen, by either.
const ACHIEVEMENTS = [
  { id: "s_defence", kind: "medal", award: ["Medal “For the Defence of Moscow” (instituted 1944)", "“保卫莫斯科”奖章（1944 年设立）"], side: "soviet", orig: "За оборону Москвы", en: "For the Defence of Moscow", zh: "保卫莫斯科", how: ["Finish a game as the Red Army without Moscow ever falling.", "以苏军打完一局，莫斯科一次也没有陷落。"] },
  { id: "s_retaken", kind: "order", award: ["Order of the Red Banner", "红旗勋章"], side: "soviet", orig: "Москва снова наша", en: "Moscow is ours again", zh: "莫斯科又是我们的", how: ["Take Moscow back after it has fallen.", "莫斯科陷落后把它夺回来。"] },
  { id: "s_tula", kind: "medal", award: ["Medal “For Courage”", "“英勇”奖章"], side: "soviet", orig: "Тула выстояла", en: "Tula held", zh: "图拉屹立", how: ["Relieve Tula after its garrison has been cut off.", "图拉守军被切断交通线后，重新打通交通线为它解围。"] },
  { id: "s_depot", kind: "medal", award: ["Medal “For Battle Merit”", "“战功”奖章"], side: "soviet", orig: "Трофеи", en: "Trophies", zh: "战利品", how: ["Take a German depot.", "夺取一个德军补给仓库。"] },
  { id: "s_smolensk", kind: "order", award: ["Order of the Patriotic War, 1st class (instituted 1942)", "一级卫国战争勋章（1942 年设立）"], side: "soviet", orig: "Смоленск наш", en: "Smolensk is ours", zh: "夺回斯摩棱斯克", how: ["Take the German depots at Smolensk.", "夺取斯摩棱斯克的德军补给仓库。"] },
  { id: "s_partisans", kind: "medal", award: ["Medal “To a Partisan of the Patriotic War”, 1st class (instituted 1943)", "一级卫国战争游击队员奖章（1943 年设立）"], side: "soviet", orig: "Партизанская клятва", en: "The partisan oath", zh: "游击队誓言", how: ["Raise a partisan band behind the German lines.", "在德军后方组建一支游击队。"] },
  { id: "s_wiped", kind: "order", award: ["Order of Suvorov, 1st class (instituted 1942)", "一级苏沃洛夫勋章（1942 年设立）"], side: "soviet", orig: "Истребить всех до единого", en: "Every last one", zh: "一个不留", how: ["Leave not one German unit on the map.", "让地图上一支德军部队都不剩。"] },
  { id: "s_win", kind: "title", award: ["The title of Guards, given to whole units; the picture is the “Guards” badge its soldiers wore (instituted 1942)", "授予整支部队的近卫军称号；图为近卫部队官兵佩戴的“近卫军”胸章（1942 年设立）"], side: "soviet", orig: "Гвардия", en: "Guards", zh: "近卫军", how: ["Win as the Red Army: do better than in December 1941.", "以苏军获胜：比 1941 年 12 月打得更好。"] },
  { id: "s_decisive", kind: "order", award: ["Order of Lenin", "列宁勋章"], side: "soviet", orig: "Разгром", en: "Rout", zh: "粉碎", how: ["Win a decisive victory as the Red Army.", "以苏军取得决定性胜利。"] },
  { id: "g_kessel", kind: "order", award: ["Iron Cross, 2nd class (1939)", "二级铁十字勋章（1939 年式）"], side: "german", orig: "Kesselschlacht", en: "Battle of encirclement", zh: "合围战", how: ["Destroy seven Soviet armies (280,000 men) before the mud: the pockets of Vyazma and Bryansk.", "泥泞到来之前让苏军损失 7 个集团军（28 万人），打出维亚济马—布良斯克包围圈。"] },
  { id: "g_moscow", kind: "order", award: ["Iron Cross, 1st class (1939)", "一级铁十字勋章（1939 年式）"], side: "german", orig: "Moskau ist gefallen", en: "Moscow has fallen", zh: "攻占莫斯科", how: ["Take Moscow.", "攻占莫斯科。"] },
  { id: "g_tula", kind: "badge", award: ["Panzer Assault Badge", "装甲突击章"], side: "german", orig: "Tula genommen", en: "Tula taken", zh: "攻占图拉", how: ["Take Tula, which Guderian never took.", "攻占古德里安始终没拿下的图拉。"] },
  { id: "g_wiped", kind: "order", award: ["Knight's Cross of the Iron Cross", "骑士铁十字勋章"], side: "german", orig: "Vernichtung", en: "Annihilation", zh: "歼灭", how: ["Leave not one Soviet unit on the map.", "让地图上一支苏军部队都不剩。"] },
  { id: "g_win", kind: "badge", award: ["Infantry Assault Badge", "步兵突击章"], side: "german", orig: "Sondermeldung", en: "Special announcement", zh: "特别公报", how: ["Win as the Germans: hold more than in 1941.", "以德军获胜：守住的地方比 1941 年多。"] },
  { id: "g_decisive", kind: "order", award: ["Knight's Cross of the Iron Cross, on its neck ribbon", "骑士铁十字勋章（连同领绶）"], side: "german", orig: "Moskau gehalten", en: "Moscow held", zh: "守住莫斯科", how: ["Take Moscow and hold it to the end of the battle.", "攻占莫斯科，并一直守到会战结束。"] },
  { id: "g_frozen", kind: "medal", award: ["Medal “Winter Battle in the East 1941/42” (instituted 1942)", "“东线冬季战役 1941/42”奖章（1942 年设立）"], side: "german", orig: "Winterschlacht im Osten 1941/42", en: "Winter battle in the East", zh: "东线冬季战役", how: ["Finish a game as the Germans without the winter clothing. The soldiers called the medal for that winter “the frozen meat order”.", "不发冬装，以德军打完一局。士兵们把那个冬天的奖章叫作“冻肉勋章”。"] },
  { id: "a_first", kind: "pair", award: ["Medal “For Courage” and the Iron Cross, 2nd class: the first award of many soldiers on either side", "“英勇”奖章和二级铁十字勋章：两边许多士兵得到的第一枚奖章"], side: null, orig: "Первый бой", en: "First battle", zh: "初战", how: ["Finish a game.", "打完一局。"] },
  { id: "a_history", kind: "document", award: ["The certificate of the Medal “For the Defence of Moscow”", "“保卫莫斯科”奖章证书"], side: null, orig: "Как в 1941-м", en: "As in 1941", zh: "历史重演", how: ["End a game with the historical result.", "以和 1941 年历史一样的结果结束一局。"] },
  { id: "a_both", kind: "pair", award: ["Medal “For the Defence of Moscow” and Medal “Winter Battle in the East”", "“保卫莫斯科”奖章和“东线冬季战役”奖章"], side: null, orig: "По обе стороны фронта", en: "On both sides of the front", zh: "战线两边", how: ["Finish a game as each side.", "苏德两方各打完一局。"] },
];
// what kind of distinction the picture of an achievement shows
const ACH_KINDS = { order: ["Order", "勋章"], medal: ["Medal", "奖章"], title: ["Honorary title", "荣誉称号"], badge: ["Badge", "徽章"], document: ["Certificate", "证书"], pair: ["Two awards", "两枚奖章"] };
const ACHIEVEMENTS_KEY = "b4mAchievements";
function achievementsStore() {
  let s = null;
  try {
    s = JSON.parse(window.localStorage.getItem(ACHIEVEMENTS_KEY) || "null");
  } catch (e) {}
  return s && s.unlocked ? s : { unlocked: {}, sides: {} };
}
function achievementsSave(s) {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(s));
  } catch (e) {}
}
// a human plays this side (null: any game)
function achievementCredited(side) {
  return !side || "" === playAIAs || playAIAs !== side;
}
function unlockAchievement(id) {
  const a = ACHIEVEMENTS.find(function (x) {
    return x.id === id;
  });
  if (!a || !achievementCredited(a.side)) return;
  const s = achievementsStore();
  if (s.unlocked[id]) return;
  const d = new Date();
  ((s.unlocked[id] = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")),
    achievementsSave(s),
    queueAchievementToast(a));
}
// what the game itself records (the decisions of the save) and the achievements it earns
function achievementsCheck() {
  const d = decisions;
  (d.moscowRetaken && unlockAchievement("s_retaken"),
    d.tulaRelieved && unlockAchievement("s_tula"),
    Object.keys(d).some(function (k) {
      return 0 === k.indexOf("depot_");
    }) && unlockAchievement("s_depot"),
    d.depot_smolensk && unlockAchievement("s_smolensk"),
    d.partisanWar && unlockAchievement("s_partisans"),
    d.wiped_german && unlockAchievement("s_wiped"),
    d.pockets && unlockAchievement("g_kessel"),
    d.moscowFall && unlockAchievement("g_moscow"),
    d.tulaTaken && unlockAchievement("g_tula"),
    d.wiped_soviet && unlockAchievement("g_wiped"));
}
// at the end of the game
function endingAchievements(grade) {
  // the grades of an introductory scenario are measured against another date: the achievements of the whole battle,
  // and the sides played to the end, count only in the campaign
  const campaign = "campaign" === scenarioId;
  (achievementsCheck(), unlockAchievement("a_first"), "historical" === grade && unlockAchievement("a_history"));
  if (!campaign) return;
  (decisions.moscowFall || unlockAchievement("s_defence"),
    ("sovietWin" !== grade && "sovietDecisive" !== grade) || unlockAchievement("s_win"),
    "sovietDecisive" === grade && unlockAchievement("s_decisive"),
    0 === grade.indexOf("german") && unlockAchievement("g_win"),
    "germanDecisive" === grade && unlockAchievement("g_decisive"),
    decisions.trains && "clothing" !== decisions.trains && unlockAchievement("g_frozen"));
  const s = achievementsStore();
  (["german", "soviet"].forEach(function (side) {
    achievementCredited(side) && (s.sides[side] = !0);
  }),
    achievementsSave(s),
    s.sides.german && s.sides.soviet && unlockAchievement("a_both"));
}
// the decoration itself, photographed (img/medals: cut from photographs on Wikimedia Commons)
function achievementEmblem(a) {
  return '<img class="ach_medal ' + (a.side || "all") + '" src="img/medals/' + a.id + '.jpg" alt="" />';
}
let achievementToasts = [];
function queueAchievementToast(a) {
  (achievementToasts.push(a), 1 === achievementToasts.length && showAchievementToast());
}
function showAchievementToast() {
  const a = achievementToasts[0];
  if (!a) return;
  let t = document.getElementById("achievement_toast");
  (t || ((t = document.createElement("div")), (t.id = "achievement_toast"), document.body.appendChild(t)),
    (t.innerHTML =
      achievementEmblem(a) +
      "<div><small>" +
      L("Achievement unlocked", "成就解锁") +
      "</small><b>" +
      a.orig +
      "</b><span>" +
      L(a.en, a.zh) +
      "</span><em>" +
      L(ACH_KINDS[a.kind][0], ACH_KINDS[a.kind][1]) +
      " · " +
      L(a.award[0], a.award[1]) +
      "</em></div>"),
    (t.style.display = "flex"),
    setTimeout(function () {
      ((t.style.display = "none"), achievementToasts.shift(), setTimeout(showAchievementToast, 300));
    }, achievementToasts.length > 1 ? 3e3 : 5e3));
}
function openAchievements(e) {
  e && e.stopPropagation();
  const s = achievementsStore(),
    got = ACHIEVEMENTS.filter(function (a) {
      return s.unlocked[a.id];
    }).length,
    section = function (side, title) {
      return (
        '<div class="ach_section ' + (side || "all") + '">' + title + "</div>" +
        ACHIEVEMENTS.filter(function (a) {
          return a.side === side;
        })
          .map(function (a) {
            const date = s.unlocked[a.id];
            return (
              '<div class="ach_item' + (date ? "" : " locked") + '">' +
              achievementEmblem(a) +
              '<div class="ach_text"><div class="ach_name"><span class="ach_orig">' + a.orig + "</span> · " + L(a.en, a.zh) + "</div>" +
              '<div class="ach_how">' + L(a.how[0], a.how[1]) + "</div>" +
              '<div class="ach_award"><span class="ach_kind">' + L(ACH_KINDS[a.kind][0], ACH_KINDS[a.kind][1]) + "</span>" + L(a.award[0], a.award[1]) + "</div></div>" +
              '<div class="ach_date">' + (date ? L("Earned ", "获得于 ") + date : L("Not yet", "未获得")) + "</div></div>"
            );
          })
          .join("")
      );
    };
  let p = document.getElementById("achievements_panel");
  (p ||
    ((p = document.createElement("div")),
    (p.id = "achievements_panel"),
    (p.onclick = function (ev) {
      ev.target === p && (p.style.display = "none");
    }),
    document.body.appendChild(p)),
    (p.innerHTML =
      '<div class="ach_box"><div class="ach_head"><span class="ach_title">' +
      L("Achievements", "成就") +
      '</span><span class="ach_count">' +
      L(got + " of " + ACHIEVEMENTS.length + " earned", "已获得 " + got + " / " + ACHIEVEMENTS.length) +
      '</span></div><p class="ach_note">' +
      L(
        "Kept in this browser across games. A side's achievements are earned only by a human playing that side.",
        "记录保存在这个浏览器里，跨局累计。某一方的成就，只有人类玩家扮演这一方时才能获得。",
      ) +
      "</p>" +
      section("soviet", L("Red Army", "苏军")) +
      section("german", L("Wehrmacht", "德军")) +
      section(null, L("Both sides", "通用")) +
      '<div class="ach_buttons"><button type="button" class="dispatch_continue">' +
      L("Close", "关闭") +
      "</button></div></div>"),
    (p.querySelector(".ach_buttons button").onclick = function () {
      p.style.display = "none";
    }),
    (p.style.display = "block"));
}
// ---------------------------------------------------------------- Units that can still act
// In the special movement phase of a human player a faint golden frame breathes around every unit of his that may
// still move: a unit that may move by rail (Russians) or a motorised corps (Germans) that has not moved and has
// somewhere to go. The frame goes as soon as the unit has moved. Checked twice a second, and drawn again only when
// something has changed.
let readyCanvas = null,
  readyKey = "",
  readyStateLast = "",
  readyList = [];
// everything the frames depend on, cheap to compare: the path finding runs again only when this changes
function readyStateKey() {
  return [
    currentTurn.turn, currentTurn.army, currentTurn.phase, currentTurn.subphase, playAIAs, hexSelected ? 1 : 0, unitsMoving,
    b4mUnits.map(function (u) {
      return u.id + ":" + (u.position ? u.position.x + "," + u.position.y : "-") + ":" + u.strength + ":" + (u.fatigue || 0) + ":" + (u.ski ? 1 : 0);
    }).join(";"),
    (hasMoved || []).map(function (m) {
      return m.id;
    }).join(","),
    (battles || []).map(function (b) {
      return b.defendingUnit.id + ">" + b.attackingUnits.map(function (x) {
        return x.id;
      }).join("+");
    }).join("|"),
    (partisans || []).map(function (q) {
      return q.x + "," + q.y;
    }).join(";"),
    (pendingDestinations || []).map(function (q) {
      return q.x + "," + q.y;
    }).join(";"),
  ].join("#");
}
// Only in the special movement phase, where few units may move (the motorised corps, the Russian units on a railway)
// and it is not obvious which: in the other phases every unit can act, and frames would only clutter the map
function readyUnits() {
  const army = currentTurn.army;
  if (!army || !("" === playAIAs || playAIAs !== army)) return [];
  if ("special movement" !== currentTurn.phase) return [];
  // while a unit is selected for a move, its destinations are lit: the frames step aside
  if (hexSelected) return [];
  const mine = b4mUnits.filter(function (u) {
      return u.army === army && u.position;
    }),
    free = function (u, dests) {
      const from = Hex(grid.get(u.position));
      return dests(from, army, u.movement).some(function (h) {
        const o = lookupUnit(grid.get(h));
        return !(o && o.army === army) && !isPendingDestination(h);
      });
    },
    moved = function (u) {
      return (hasMoved || []).some(function (m) {
        return m.id === u.id;
      });
    };
  return mine.filter(function (u) {
    return !moved(u) && free(u, "soviet" === army ? getValidRailDestinations : getValidPanzerDestinations);
  });
}
function drawReadyMarkers() {
  if (!readyCanvas) return;
  let list = [];
  if ("game over" !== currentTurn.phase && !(unitsMoving > 0)) {
    const state = readyStateKey();
    if (state !== readyStateLast) {
      readyStateLast = state;
      try {
        readyList = readyUnits();
      } catch (e) {
        readyList = [];
      }
    }
    list = readyList;
  }
  const key = currentTurn.turn + currentTurn.army + currentTurn.phase + currentTurn.subphase + list.map(function (u) {
    return u.id + u.position.x + "," + u.position.y;
  }).join(";");
  if (key === readyKey) return;
  readyKey = key;
  const g = readyCanvas.getContext("2d");
  (g.save(), g.setTransform(1, 0, 0, 1, 0, 0), g.clearRect(0, 0, readyCanvas.width, readyCanvas.height), g.restore());
  for (const u of list) {
    const h = Hex(grid.get(u.position)),
      c = hexCenterPx(h);
    // a thin frame with a faint glow: it points the unit out without covering the map
    (g.save(),
      (g.shadowColor = "rgba(255, 200, 40, 0.5)"),
      (g.shadowBlur = 5),
      (g.strokeStyle = "rgba(246, 206, 92, 0.9)"),
      (g.lineWidth = 2),
      g.beginPath(),
      g.roundRect ? g.roundRect(c.x - 34, c.y - 34, 68, 68, 9) : g.rect(c.x - 34, c.y - 34, 68, 68),
      g.stroke(),
      g.restore());
  }
}
function startReadyMarkers() {
  const map = document.getElementById("map");
  ((readyCanvas = document.getElementById("ready_markers")),
    readyCanvas && map && (sizeCanvas(readyCanvas, map.width, map.height), (readyKey = ""), setInterval(drawReadyMarkers, 500)));
}
// A German unit entering a band's hex sweeps it. The German commander chooses: a full sweep combs the
// forest until the band is destroyed, at a heavy cost in fatigue (4 points for each strength point of
// the band); driving it off costs only 2 points, but the band merely loses 1 strength and the survivors
// slip away into a forest within 2 hexes that is not next to German units (with no refuge, they scatter)
const SWEEP_FATIGUE_PER_STRENGTH = 4,
  DRIVE_OFF_FATIGUE = 2;
function partisanRefuge(band) {
  const n = grid.get(band);
  return (
    b4mGrid
      .map(function (e) {
        return grid.get({ x: e.x, y: e.y });
      })
      .filter(function (e) {
        return forestHex(e) && !lookupUnit(e) && !partisanAt(e) && !isEZOC(e, "soviet") && n.distance(e) <= 2;
      })
      .sort(function (e, t) {
        return n.distance(e) - n.distance(t);
      })[0] || null
  );
}
function fatigueLevelName(points) {
  const k = fatigueLevel({ fatigue: points });
  return L(["fresh", "tired", "exhausted", "spent"][k], ["精力充沛", "疲劳", "疲惫", "力竭"][k]);
}
function sweepFatigue(unit, band, mode) {
  const u = b4mUnits[b4mUnitsIndex(unit)],
    f = (u && u.fatigue) || 0;
  return Math.min(FATIGUE.max, f + ("wipe" === mode ? SWEEP_FATIGUE_PER_STRENGTH * (band.strength || 1) : DRIVE_OFF_FATIGUE));
}
// Carries out the sweep; returns what happened, for the banner
function sweepPartisans(unit, mode) {
  const band = unit.position && partisanAt(unit.position);
  if (!band) return "";
  const u = b4mUnits[b4mUnitsIndex(unit)],
    before = (u && u.fatigue) || 0,
    s = band.strength || 1,
    after = sweepFatigue(unit, band, mode);
  u && (u.fatigue = after);
  let note;
  if ("wipe" === mode)
    ((band.strength = 0),
      (note = L(
        "The " + unitName(unit) + " combs the forest and destroys the band. Fatigue " + before + " → " + after + " (" + fatigueLevelName(after) + ").",
        unitName(unit) + "搜遍森林，消灭了这支游击队。疲劳 " + before + " → " + after + "（" + fatigueLevelName(after) + "）。",
      )));
  else {
    band.strength = s - 1;
    const refuge = band.strength > 0 ? partisanRefuge(band) : null;
    refuge ? ((band.x = refuge.x), (band.y = refuge.y)) : (band.strength = 0);
    note =
      L("The " + unitName(unit) + " drives the band off: ", unitName(unit) + "驱散了游击队：") +
      (refuge
        ? L(
            "it loses 1 strength (now " + band.strength + ") and slips away into the forest.",
            "游击队损失 1 点力量（剩 " + band.strength + " 点），逃进了森林。",
          )
        : s > 1
          ? L("with nowhere to hide, it scatters.", "游击队无处藏身，被打散了。")
          : L("the band, already weak, scatters.", "本已弱小的游击队被打散了。")) +
      L(" Fatigue " + before + " → " + after + ".", "疲劳 " + before + " → " + after + "。");
  }
  ((partisans = partisans.filter(function (e) {
    return null == e.strength || e.strength > 0;
  })),
    drawPartisans(),
    scheduleStatusRefresh());
  return note;
}
function sweepBanner(note) {
  showEventBanner('<img src="img/german_marker.png" />' + L("Anti-partisan sweep", "清剿游击队") + "<span>" + note + "</span>", 6e3);
}
// The German commander chooses how to deal with the band; the computer, and units advancing after
// combat, drive it off unless a full sweep would leave the unit no worse than tired. (A unit in retreat
// cannot sweep: see partisanAmbush.)
function partisanSweep(unit) {
  const band = unit && unit.position && partisanAt(unit.position);
  if (!band) return;
  const human = "" === playAIAs || "german" !== playAIAs;
  if (!human || "movement" !== currentTurn.phase || "german" !== currentTurn.army)
    return void sweepBanner(sweepPartisans(unit, fatigueLevel({ fatigue: sweepFatigue(unit, band, "wipe") }) <= 1 ? "wipe" : "drive"));
  showSweepChoice(unit, band);
}
// A German unit in retreat cannot sweep the partisans: they fall on the column. For each band hex the
// retreat passes through or ends in, one die: a roll no higher than the band's strength costs the unit
// 1 step (a reduced unit is destroyed). Whatever the roll, a retreat that ends in a band's hex goes on for
// as many hexes as the band's strength, by the rules of a retreat: each hex farther from the battle hex,
// the end empty and out of enemy zones of control, at most one enemy-zone hex on the way and only for a
// full unit, at the cost of a step. With no way out the unit is destroyed. If that leg ends in a band's
// hex too, it all happens again. The band itself is not harmed, and the unit gains no fatigue from it.
// chain: { from: the battle hex, route: every hex of the retreat so far, notes: lines for the banner }
function ambushStepLoss(unit, other) {
  const u = b4mUnits[b4mUnitsIndex(unit)],
    p = hexCenterPx(Hex(unit.position));
  clearUnit(board, unit, p.x - 40, p.y - 40);
  if ("full" === unit.strength) return ((unit.strength = "reduced"), u && (u.strength = "reduced"), drawUnit(board, unit, p.x - 30, p.y - 30), !0);
  // destroyed: a unit of its own side passing the same hex is drawn again
  return (other && other.id !== unit.id && drawUnit(board, other, p.x - 30, p.y - 30), scheduleStatusRefresh(), !1);
}
// The die for one band hex; returns false when the unit is destroyed
function partisanAmbush(unit, band, chain, ends, other) {
  const s = band.strength || 1,
    roll = Math.floor(6 * Math.random()) + 1,
    alive = roll > s || ambushStepLoss(unit, other);
  chain.notes.push(
    L(
      "The " + unitName(unit) + " retreats " + (ends ? "into" : "through") + " the hex of a partisan band (strength " + s + ").",
      unitName(unit) + (ends ? "撤退进" : "撤退途经") + "游击队所在格（力量 " + s + "）。",
    ),
    L("Die roll " + roll + " (" + s + " or less hits): ", "掷骰 " + roll + "（" + s + " 或更小算命中）：") +
      (roll > s ? L("no loss.", "没有损失。") : alive ? L("it loses 1 step.", "损失 1 级。") : L("already reduced, it is destroyed.", "它已减员，被消灭。")),
  );
  alive || (chain.dead = !0);
  return alive;
}
// The further retreat from a band's hex: the best route, or null (the computer chooses among equal routes,
// the one through fewest band hexes, then the westernmost)
function ambushRetreatRoute(unit, battleHex, steps) {
  const army = unit.army,
    enemy = "soviet" === army ? "german" : "soviet",
    origin = grid.get(battleHex),
    start = grid.get(unit.position),
    goal = start.distance(origin) + steps,
    routes = [];
  (function walk(hex, path, cost) {
    const d = hex.distance(origin);
    for (const o of grid.neighborsOf(hex)) {
      if (!o || "off" === o.terrain || o.distance(origin) !== d + 1) continue;
      const other = lookupUnit(o);
      if (other && other.army === enemy) continue;
      const zoc = isEZOC(o, army),
        c = cost + (zoc ? 1 : 0);
      if (c > 1) continue;
      const p = path.concat([{ x: o.x, y: o.y }]);
      // short of the distance, or the hex there is taken or in an enemy zone: the retreat goes on
      d + 1 < goal || other || zoc || isPendingDestination(o) ? walk(o, p, c) : routes.push({ path: p, cost: c, end: o, dist: d + 1 });
    }
  })(start, [], 0);
  const most = "reduced" === unit.strength ? 0 : 1;
  return (
    routes
      .filter(function (r) {
        return r.cost <= most;
      })
      .map(function (r) {
        return ((r.bands = r.path.filter(hasPartisan).length), r);
      })
      .sort(function (a, b) {
        return a.cost - b.cost || a.dist - b.dist || a.bands - b.bands || a.end.x - b.end.x || a.end.y - b.end.y;
      })[0] || null
  );
}
// At the end of a leg: a retreat that ends in a band's hex goes on; returns true when it does
function retreatGoesOn(unit, chain) {
  const band = !chain.dead && unit.position && partisanAt(unit.position);
  if (!band) return !1;
  const steps = band.strength || 1,
    way = ambushRetreatRoute(unit, chain.from, steps);
  chain.notes.push(L("It must retreat " + steps + " more hex" + (steps > 1 ? "es." : "."), "它还要再撤退 " + steps + " 格。"));
  if (!way) {
    const p = hexCenterPx(Hex(unit.position));
    return (clearUnit(board, unit, p.x - 40, p.y - 40), (chain.dead = !0), chain.notes.push(L("With no way out, it is destroyed.", "它无路可退，被消灭。")), !1);
  }
  way.cost > 0 &&
    (ambushStepLoss(unit, null), chain.notes.push(L("It crosses an enemy zone of control on the way: it loses 1 step.", "途中要穿过敌方控制区：损失 1 级。")));
  moveUnit(unit, way.path, void 0, !0, chain);
  return !0;
}
function ambushBanner(chain) {
  chain.notes.length &&
    showEventBanner(
      '<img src="img/soviet_marker.png" />' + L("Partisans fall on the retreat", "游击队袭击撤退部队") + "<span>" + chain.notes.join("<br />") + "</span>",
      9e3,
    );
}
function showSweepChoice(unit, band) {
  const u = b4mUnits[b4mUnitsIndex(unit)],
    f = (u && u.fatigue) || 0,
    s = band.strength || 1,
    wipe = sweepFatigue(unit, band, "wipe"),
    drive = sweepFatigue(unit, band, "drive"),
    refuge = s > 1 ? partisanRefuge(band) : null,
    box = document.createElement("div");
  ((box.id = "sweep_choice"),
    (box.innerHTML =
      '<div class="sweep_box"><div class="sweep_head"><img src="img/german_marker.png" /><span>' +
      L("Anti-partisan sweep", "清剿游击队") +
      '</span></div><div class="sweep_text">' +
      L(
        "The " + unitName(unit) + " runs into a partisan band of strength " + s + " in the forest. Its fatigue now: " + f + " (" + fatigueLevelName(f) + ").",
        unitName(unit) + "在森林里撞上一支力量为 " + s + " 的游击队。它现在的疲劳：" + f + "（" + fatigueLevelName(f) + "）。",
      ) +
      '</div><div class="sweep_options"><button data-mode="wipe"><span class="sweep_label">' +
      L("Full sweep", "全面清剿") +
      "</span><small>" +
      L("The band is destroyed.", "消灭这支游击队。") +
      "<br />" +
      L(
        "Fatigue +" + (wipe - f) + ": " + f + " → " + wipe + " (" + fatigueLevelName(wipe) + ").",
        "疲劳 +" + (wipe - f) + "：" + f + " → " + wipe + "（" + fatigueLevelName(wipe) + "）。",
      ) +
      '</small></button><button data-mode="drive"><span class="sweep_label">' +
      L("Drive them off", "驱散") +
      "</span><small>" +
      (refuge
        ? L(
            "The band loses 1 strength (" + s + " → " + (s - 1) + ") and slips away into the forest.",
            "游击队损失 1 点力量（" + s + " → " + (s - 1) + "），逃进附近的森林。",
          )
        : s > 1
          ? L("The band has nowhere to hide: it scatters.", "游击队附近无处藏身：会被打散。")
          : L("The band, strength 1, scatters.", "游击队只有 1 点力量：会被打散。")) +
      "<br />" +
      L(
        "Fatigue +" + (drive - f) + ": " + f + " → " + drive + " (" + fatigueLevelName(drive) + ").",
        "疲劳 +" + (drive - f) + "：" + f + " → " + drive + "（" + fatigueLevelName(drive) + "）。",
      ) +
      "</small></button></div></div>"),
    // the choice is made here: clicks do not reach the map
    box.addEventListener("click", function (e) {
      e.stopPropagation();
      const b = e.target.closest && e.target.closest("[data-mode]");
      b && (box.remove(), sweepBanner(sweepPartisans(unit, b.dataset.mode)));
    }),
    document.body.appendChild(box));
}
// ---------------------------------------------------------------- Victory points, stand-fast order and chronicle
// the victory points of the cities by their "x,y" key (js/mapdata.js)
const CITY_VP = cityTable(function (c) {
    return c.vp;
  }),
  // Hitler's stand-fast order of 16 December 1941 applies from this turn
  HALT_ORDER_TURN = 9,
  // Cities the Red Army held when each turn of the game ended, historically
  // (turn 9 ends before Kaluga is retaken on 30 December 1941 and Mozhaisk on 20 January 1942)
  // the cities the Red Army held at the end of a turn that can end a game: 17 October 1941 (Mozhaisk fell on the
  // 18th: Samsonov, ch. 7) and 15 December 1941
  HISTORICAL_SOVIET_CITIES = { 2: sovietCitiesAt(2), 9: sovietCitiesAt(9) },
  CHRONICLE = {
    1: '2 October 1941. Operation Typhoon opens. Hitler\'s order of the day to the soldiers of the Eastern Front: "Today begins the last great, decisive battle of this year."',
    2: '3 October: in his speech at the Berlin Sportpalast Hitler claims that the enemy "is already broken and will never rise again". 7 October: a directive of the Wehrmacht High Command orders that a capitulation of Moscow is not to be accepted, even if offered.',
    3: "Mid-October. The autumn mud slows every movement. Soviet historians stress that it hampered both armies alike and did not decide the battle.",
    4: "Early November. The Germans have broken through the Mozhaisk defence line in several places and are held in the mud east of Volokolamsk, at Naro-Fominsk, Aleksin and Tula; on 7 November the Red Army parades on Red Square.",
    5: "15-16 November. The Germans resume their offensive against Moscow, from the north-west and from the south.",
    6: "Late November. The German spearheads close in on Moscow while the Stavka gathers its reserves behind the front.",
    7: "Early December. The German offensive culminates at the gates of Moscow; its divisions are exhausted and short of supplies.",
    8: "5-6 December. The Red Army goes over to the counteroffensive. Rokossovsky: deep snow and hard frost made it hard to manoeuvre off the roads, and the retreating Germans burned every village. Troops marched only by night, at -28 to -35 °C.",
    9: '16 December. Hitler\'s stand-fast order: Army Group Centre must not retreat significantly, and officers are to make the troops defend their positions "with fanatical stubbornness". The retreating units leave a desert behind them: Istra burned and the New Jerusalem Monastery blown up.',
  };
function cityVP(e) {
  return CITY_VP[e.x + "," + e.y] || 1;
}
function victoryPoints() {
  let e = 0,
    t = 0;
  for (const n of b4mGrid) {
    if (!n.city || "none" === n.city) continue;
    const i = grid.get({ x: n.x, y: n.y });
    "soviet" === i.control ? (e += cityVP(i)) : (t += cityVP(i));
  }
  // Hitler sacks the generals who chose an elastic defence
  return ("elastic" === decisions.haltOrder && e++, { soviet: e, german: t });
}
function historicalSovietVP(e) {
  const t = HISTORICAL_SOVIET_CITIES[e];
  return t
    ? t.reduce(function (e, t) {
        return e + (CITY_VP[t] || 1);
      }, 0)
    : null;
}
function chronicleHtml(e) {
  return CHRONICLE[e] ? '<div class="chronicle_note">' + L(CHRONICLE[e], CHRONICLE_ZH[e]) + "</div>" : "";
}
// Extra lines of the turn report (click on the turn bar)
function turnReportExtra() {
  const e = victoryPoints(),
    t = historicalSovietVP(LAST_TURN);
  return (
    '<div style="text-align: left;">- Victory points: <img src="img/soviet_marker.png"></img> ' +
    e.soviet +
    ' <img src="img/german_marker.png"></img> ' +
    e.german +
    (null !== t ? " (historically the Red Army held " + t + " at the end of the game)" : "") +
    "</div>" +
    '<div style="text-align: left;">- ' +
    lossesText() +
    "</div>" +
    decisionsHtml() +
    chronicleHtml(currentTurn.turn)
  );
}
// End of the game (standard rules): victory points compared with what happened in 1941
function standardResult() {
  const e = victoryPoints(),
    t = historicalSovietVP(LAST_TURN),
    n = grid.get(MOSCOW),
    i = null === t ? 0 : e.soviet - t;
  let o, r;
  "german" === n.control
    ? ((o = '<img src="img/german_marker.png" /><span>' + L("German Decisive Victory!", "德军决定性胜利！") + "</span>"),
      (r = L("The German Army took Moscow and held it to the end of the game.", "德军攻占莫斯科，并一直守到游戏结束。")))
    : i >= 3
      ? ((o = '<img src="img/soviet_marker.png" /><span>' + L("Decisive Victory of the Red Army!", "红军的决定性胜利！") + "</span>"),
        (r = L(
          "The German-fascist hordes have been routed far beyond what the Red Army achieved in December 1941. The rout that began at Moscow rolls on to the west.",
          "德国法西斯匪帮被击溃的程度，远远超过 1941 年 12 月红军的实际战果。从莫斯科城下开始的粉碎，正滚滚向西推进。",
        )))
      : i >= 1
        ? ((o = '<img src="img/soviet_marker.png" /><span>' + L("Victory of the Red Army!", "红军的胜利！") + "</span>"),
          (r = L(
            "The Red Army has done better than in December 1941: more Soviet towns are freed from the fascist yoke.",
            "红军打得比 1941 年 12 月还要好：更多的苏联城镇摆脱了法西斯的枷锁。",
          )))
        : 0 === i
          ? ((o = "<span>" + L("The Historical Result", "历史结果") + "</span>"),
            (r = L(
              "The front stands where it stood in December 1941: Moscow is saved and the German plan to take it has failed with a crash, but the enemy still holds most of the towns.",
              "战线停在 1941 年 12 月的位置：莫斯科得救了，德军夺取莫斯科的计划彻底破产，但敌人仍占着大部分城镇。",
            )))
          : i >= -2
            ? ((o = '<img src="img/german_marker.png" /><span>' + L("German Victory!", "德军胜利！") + "</span>"),
              (r = L("The Wehrmacht held more than it did in 1941.", "国防军守住的地方比 1941 年还多。")))
            : ((o = '<img src="img/german_marker.png" /><span>' + L("German Major Victory!", "德军重大胜利！") + "</span>"),
              (r = L("The Wehrmacht held far more than it did in 1941.", "国防军守住的地方比 1941 年多得多。")));
  const own = SCENARIO_ENDING_TEXTS[scenarioId];
  if (own) {
    const g = standardGrade(),
      paper = "" !== playAIAs ? ("soviet" === playAIAs ? "german" : "soviet") : 0 === g.indexOf("german") ? "german" : "soviet",
      T = own[paper] && own[paper][g];
    const facts = SCENARIO_ENDING_FACTS[scenarioId] ? SCENARIO_ENDING_FACTS[scenarioId](paper) : ["", ""];
    const line = T && (Array.isArray(T) ? T[1] : T.lead);
    line && (r = plainText(L(facts[0] + line[0], facts[1] + line[1])));
  }
  let a = "";
  for (const e of b4mGrid) {
    if (!e.city || "none" === e.city) continue;
    const t = grid.get({ x: e.x, y: e.y });
    a +=
      "<tr><td>" +
      cityNameOf(e.x + "," + e.y, "City", "城市") +
      '</td><td><img src="img/' +
      ("soviet" === t.control ? "soviet" : "german") +
      '_marker.png" /></td><td>' +
      cityVP(t) +
      "</td></tr>";
  }
  const details =
      L("Victory points at the end of Game Turn " + LAST_TURN + ": ", "第 " + LAST_TURN + " 回合结束时的胜利点：") +
      "<strong>" +
      L("Red Army " + e.soviet + ", Germans " + e.german, "红军 " + e.soviet + "，德军 " + e.german) +
      "</strong>" +
      (null !== t
        ? (function () {
            const keys = HISTORICAL_SOVIET_CITIES[LAST_TURN],
              en = keys.map(function (k) {
                return CITY_NAMES[k] || "a city";
              }),
              enList = en.length > 1 ? en.slice(0, -1).join(", ") + " and " + en[en.length - 1] : en[0],
              zhList = keys.map(function (k) {
                return CITY_NAMES_ZH[k] || "城市";
              }).join("、");
            return L(". In 1941 the Red Army held " + enList + " at this date (" + t + " points).", "。1941 年的这个时候，红军控制着" + zhList + "（" + t + " 点）。");
          })()
        : L(".", "。")) +
      '<table class="vp_table">' +
      a +
      "</table>";
  return {
    title: o,
    details: details,
    text:
      r +
      "<br /><br />" +
      details +
      // the notes of December belong to the campaign only
      ("campaign" !== scenarioId
        ? ""
        : '<div class="chronicle_note">' +
          L(
            "The battle of Moscow destroyed the myth of the invincibility of the Hitlerite army. Yet, as Marshal Vasilevsky wrote, the general offensive of the winter of 1942 did not completely destroy any of the main German groupings.",
            "莫斯科会战打破了希特勒军队不可战胜的神话。但正如华西列夫斯基元帅所写，1942 年冬季的总攻没有彻底歼灭德军的任何一个主要集团。",
          ) +
          "</div>") +
      // when Moscow stands: the masthead slogan of the newspapers of 13 December 1941
      ("campaign" === scenarioId && i >= 0 && "german" !== n.control
        ? sloganHtml({ original: "Наше дело правое — победа будет за нами!", en: "Our cause is just: victory will be ours! (J. V. Stalin)", zh: "我们的事业是正义的——胜利必将属于我们！（约·维·斯大林）" })
        : ""),
  };
}
// ---------------------------------------------------------------- Partisan operations
const PARTISAN_MAX_STRENGTH = 3;
let railCuts = [],
  partisanGuides = [];
function partisanAt(e) {
  return (
    partisans.find(function (t) {
      return t.x === e.x && t.y === e.y;
    }) || null
  );
}
function germanUnitsWithin(e, t) {
  return b4mUnits.filter(function (n) {
    return "german" === n.army && n.position && e.distance(Hex(n.position)) <= t;
  });
}
function railCutNear(e, t) {
  return railCuts.some(function (n) {
    return e.distance(Hex(n)) <= t;
  });
}
// ---------------------------------------------------------------- Partisan risings
// The bands within 2 hexes of a German-held town with no German unit in or next to it can rise and take it
const PARTISAN_RISING_STRENGTH = 3;
function risingBands(hex) {
  return partisans.filter(function (band) {
    return hex.distance(grid.get(band)) <= 2;
  });
}
// Total strength of the bands that can rise in this town (0 if they cannot)
function risingStrength(hex) {
  if (!hex || !hex.city || "none" === hex.city || "base" === hex.city || "german" !== hex.control || germanUnitsWithin(hex, 1).length > 0) return 0;
  const strength = risingBands(hex).reduce(function (sum, band) {
    return sum + (band.strength || 1);
  }, 0);
  return strength >= PARTISAN_RISING_STRENGTH ? strength : 0;
}
// A die roll up to the bands' total strength (at most 5) takes the town; otherwise every band loses 1 strength
function partisanRising(hex) {
  const need = Math.min(5, risingStrength(hex)),
    roll = Math.floor(6 * Math.random()) + 1,
    success = roll <= need,
    name = cityNameOf(hex.x + "," + hex.y, "the town", "这座城镇");
  for (const band of risingBands(hex)) ((band.acted = !0), success || (band.strength = (band.strength || 1) - 1));
  (success && (cityChangedHands(hex, hex.control, "soviet"), (hex.control = "soviet"), liberationBonus++, partisanTowns.push({ x: hex.x, y: hex.y })),
    (partisans = partisans.filter(function (band) {
      return band.strength > 0;
    })),
    drawPartisans(),
    scheduleStatusRefresh());
  return { success: success, roll: roll, need: need, name: name };
}
function announceRising(result) {
  const note = result.success
    ? L(
        "Die roll " + result.roll + " (" + result.need + " or less needed): the glorious Soviet patriots fall upon the unsuspecting enemy and take " + result.name + "! +1 Russian replacement step.",
        "掷骰 " + result.roll + "（需要 " + result.need + " 或更小）：光荣的苏维埃爱国者突袭了毫无防备的敌人，夺取了" + result.name + "！苏军 +1 级补充兵员。",
      )
    : L(
        "Die roll " + result.roll + " (" + result.need + " or less needed): the fascist punitive troops crush the rising in " + result.name + "; every band taking part loses 1 strength.",
        "掷骰 " + result.roll + "（需要 " + result.need + " 或更小）：法西斯讨伐队镇压了" + result.name + "的起义，参加起义的每支游击队损失 1 点力量。",
      );
  showEventBanner(
    '<img class="banner_photo" src="img/partisans_borovsk_1941.jpg" /><small class="banner_kicker">Кровь за кровь, смерть за смерть!</small><img src="img/' +
      result.roll +
      '.png" />' +
      (result.success
        ? L("The partisans have taken " + result.name + "!", "游击队夺取了" + result.name + "！")
        : L("The rising in " + result.name + " is crushed", result.name + "的起义被镇压")) +
      "<span>" +
      note +
      "</span>",
    8000,
  );
  return note;
}
// ---------------------------------------------------------------- Encirclement and city stocks
// Major cities stockpile supplies for their garrison: a stock point is added at the start of the
// owner's turn while the city is in communication and no enemy unit is within 2 hexes (time and
// distance from the front). A city that changes hands loses its stocks.
// the cities with stocks and their caps, by their "x,y" key (js/mapdata.js)
const CITY_STOCK_CAP = cityTable(function (c) {
  return c.stockCap || void 0;
});
// the stocks at the start of a game: full, owned by the side that holds the city (soviet(id) says which)
function fullCityStocks(soviet) {
  const t = {};
  for (const id of cityIds())
    CITIES[id].stockCap && (t[cityKey(id)] = { owner: soviet(id) ? "soviet" : "german", value: CITIES[id].stockCap });
  return t;
}
let cityStocks = fullCityStocks(function (id) {
  return "soviet" === cityHex(id).control;
});
// Every hex around the unit is an enemy unit or in an enemy ZOC: it cannot break out even one hex
function isFullyRinged(e, t) {
  const n = "german" === t ? "soviet" : "german";
  return grid
    .neighborsOf(e)
    .filter(function (e) {
      return e && "off" !== e.terrain;
    })
    .every(function (e) {
      const i = lookupUnit(e);
      return (i && i.army === n) || isEZOC(e, t);
    });
}
// The stocks a unit of army t can draw on in hex e (null if none)
function cityStock(e, t) {
  const n = e.x + "," + e.y,
    i = cityStocks[n];
  return CITY_STOCK_CAP[n] && i && i.owner === t && e.control === t && !(cityKey("moscow") === n && moscowRuined()) ? i : null;
}
function buildCityStocks(e, t) {
  for (const n in CITY_STOCK_CAP) {
    const [i, o] = n.split(",").map(Number),
      r = grid.get({ x: i, y: o });
    if (!r || r.control !== e) continue;
    const a = cityStocks[n] || (cityStocks[n] = { owner: e, value: 0 });
    // the stocks of Moscow went up with the depots: the ruin stockpiles nothing
    if (cityKey("moscow") === n && moscowRuined()) {
      ((a.owner = e), (a.value = 0));
      continue;
    }
    (a.owner !== e && ((a.owner = e), (a.value = 0)),
      t[e](r) &&
        !b4mUnits.some(function (t) {
          return t.army !== e && t.position && r.distance(Hex(t.position)) <= 2;
        }) &&
        (a.value = Math.min(CITY_STOCK_CAP[n], a.value + 1)));
  }
}
// ---------------------------------------------------------------- Sound effects
// Synthesised with the Web Audio API (no recordings): oscillators, filtered noise and envelopes.
let soundOn = !0,
  audioCtx = null,
  audioOut = null,
  noiseBuf = null,
  lastMoveSound = 0;
function audioReady() {
  if (!soundOn) return null;
  try {
    if (!audioCtx) {
      const e = window.AudioContext || window.webkitAudioContext;
      if (!e) return null;
      audioCtx = new e();
      const t = audioCtx.createDynamicsCompressor();
      ((audioOut = audioCtx.createGain()),
        (audioOut.gain.value = 0.6),
        audioOut.connect(t),
        t.connect(audioCtx.destination),
        (noiseBuf = audioCtx.createBuffer(1, 2 * audioCtx.sampleRate, audioCtx.sampleRate)));
      const n = noiseBuf.getChannelData(0);
      for (let e = 0; e < n.length; e++) n[e] = 2 * Math.random() - 1;
    }
    return ("suspended" === audioCtx.state && audioCtx.resume(), loadRecordings(audioCtx), audioCtx);
  } catch (e) {
    return null;
  }
}
// Browsers only allow sound after a click or a tap: wake the audio up on each one
document.addEventListener(
  "pointerdown",
  function () {
    soundOn && (audioReady(), "function" == typeof startMenuAmbience && startMenuAmbience());
  },
  !0,
);
function sNoise(e, t, n) {
  const i = e.createBufferSource();
  return ((i.buffer = noiseBuf), i.start(t, 1.5 * Math.random()), i.stop(t + n), i);
}
function sEnv(e, t, n, i, o) {
  (e.gain.setValueAtTime(1e-4, t),
    e.gain.exponentialRampToValueAtTime(i, t + n),
    e.gain.exponentialRampToValueAtTime(1e-4, t + n + o));
}
function sFilter(e, t, n, i) {
  const o = e.createBiquadFilter();
  return ((o.type = t), (o.frequency.value = n), (o.Q.value = i || 0.7), o);
}
// One gun firing: a low thump, the blast (noise closing down), an optional sharp crack, and an echo
function sGun(e, t, n) {
  const i = e.createOscillator(),
    o = e.createGain();
  ((i.type = "sine"),
    i.frequency.setValueAtTime(n.f0, t),
    i.frequency.exponentialRampToValueAtTime(n.f1, t + 0.35),
    sEnv(o, t, 0.004, n.gain, 0.5),
    i.connect(o).connect(audioOut),
    i.start(t),
    i.stop(t + 0.9));
  const r = sNoise(e, t, n.dur + 0.2),
    a = sFilter(e, "lowpass", n.cut0, 0.8),
    l = e.createGain();
  (a.frequency.setValueAtTime(n.cut0, t),
    a.frequency.exponentialRampToValueAtTime(n.cut1, t + n.dur),
    sEnv(l, t, 0.003, 0.9 * n.gain, n.dur),
    r.connect(a).connect(l).connect(audioOut));
  const s = e.createDelay(1),
    c = e.createGain();
  if (((s.delayTime.value = 0.28), (c.gain.value = 0.25), l.connect(s).connect(c).connect(audioOut), n.crack)) {
    const i = sNoise(e, t, 0.08),
      o = sFilter(e, "highpass", 1800),
      r = e.createGain();
    (sEnv(r, t, 0.001, 0.7 * n.gain, 0.06), i.connect(o).connect(r).connect(audioOut));
  }
}
// German attack: a battery of 15 cm sFH 18 heavy howitzers, deep blasts and a long rumble
function soundGermanArtillery() {
  const e = audioReady();
  if (!e) return;
  const t = e.currentTime + 0.05;
  for (let n = 0; n < 4; n++)
    sGun(e, t + 0.5 * n + 0.08 * Math.random(), { f0: 85, f1: 32, cut0: 1400, cut1: 120, dur: 1.9, crack: !1, gain: 0.9 });
}
// Russian attack: four seconds, taken at random, of the recorded artillery preparation of 6 December 1941; until
// the recording is loaded, 76 mm divisional guns ("Ratsch-Bumm": the crack of the shell comes first)
function soundSovietGuns() {
  const e = audioReady();
  if (!e) return;
  const rec = e.recordings && e.recordings.sovietGuns;
  if (rec) return void playPass(e, rec, e.currentTime + 0.05, 4, 0.8, { fadeIn: 0.03, fadeOut: 0.8 });
  const t = e.currentTime + 0.05;
  for (let n = 0; n < 5; n++)
    sGun(e, t + 0.28 * n + 0.05 * Math.random(), { f0: 170, f1: 60, cut0: 3800, cut1: 260, dur: 0.85, crack: !0, gain: 0.75 });
}
// Shock army attack: a BM-13 "Katyusha" salvo, howling rockets one after another, then a ripple of explosions
function soundKatyusha() {
  const e = audioReady();
  if (!e) return;
  const t = e.currentTime + 0.05;
  for (let n = 0; n < 10; n++) {
    const i = t + 0.17 * n + 0.04 * Math.random(),
      o = sNoise(e, i, 1.3),
      r = sFilter(e, "bandpass", 700, 3),
      a = e.createGain();
    (r.frequency.setValueAtTime(600, i),
      r.frequency.exponentialRampToValueAtTime(2600, i + 1.1),
      sEnv(a, i, 0.04, 1.6, 1.1),
      o.connect(r).connect(a).connect(audioOut));
    const l = e.createOscillator(),
      s = e.createGain();
    ((l.type = "sawtooth"),
      l.frequency.setValueAtTime(260, i),
      l.frequency.exponentialRampToValueAtTime(900, i + 1.1),
      sEnv(s, i, 0.05, 0.12, 1),
      l.connect(sFilter(e, "lowpass", 1800)).connect(s).connect(audioOut),
      l.start(i),
      l.stop(i + 1.3));
  }
  for (let n = 0; n < 9; n++)
    sGun(e, t + 2.1 + 0.14 * n + 0.06 * Math.random(), { f0: 110, f1: 40, cut0: 2200, cut1: 150, dur: 1.1, crack: !1, gain: 0.55 });
}
// Winter assault: a crowd of voices shouting "U-raaa!" (sawtooth voices through two vowel formants, u -> r -> a)
function soundUra() {
  const e = audioReady();
  if (!e) return;
  const t = e.currentTime + 0.05,
    n = sFilter(e, "lowpass", 3800),
    i = e.createGain();
  ((i.gain.value = 3.2), n.connect(i).connect(audioOut));
  for (let o = 0; o < 16; o++) {
    const r = t + 0.35 * Math.random(),
      a = 105 + 85 * Math.random(),
      l = 1.7 + 0.4 * Math.random(),
      s = e.createOscillator(),
      c = e.createOscillator(),
      d = e.createGain(),
      u = e.createGain();
    ((s.type = "sawtooth"),
      s.frequency.setValueAtTime(a, r),
      s.frequency.linearRampToValueAtTime(1.18 * a, r + 0.5),
      s.frequency.linearRampToValueAtTime(1.12 * a, r + l),
      (c.frequency.value = 5 + 2 * Math.random()),
      (d.gain.value = 3 + 3 * Math.random()),
      c.connect(d).connect(s.frequency),
      u.gain.setValueAtTime(1e-4, r),
      u.gain.exponentialRampToValueAtTime(0.12, r + 0.08),
      u.gain.linearRampToValueAtTime(0.12, r + 0.22),
      u.gain.linearRampToValueAtTime(0.04, r + 0.26),
      u.gain.linearRampToValueAtTime(0.12, r + 0.3),
      u.gain.linearRampToValueAtTime(0.05, r + 0.33),
      u.gain.linearRampToValueAtTime(0.13, r + 0.38),
      u.gain.setValueAtTime(0.13, r + l - 0.35),
      u.gain.exponentialRampToValueAtTime(1e-4, r + l),
      s.connect(u));
    for (const [h, f, p] of [
      [320, 760, 6],
      [800, 1150, 7],
    ]) {
      const m = sFilter(e, "bandpass", h, p);
      (m.frequency.setValueAtTime(h, r),
        m.frequency.setValueAtTime(h, r + 0.22),
        m.frequency.linearRampToValueAtTime(f, r + 0.38),
        u.connect(m).connect(n));
    }
    (c.start(r), s.start(r), c.stop(r + l + 0.05), s.stop(r + l + 0.05));
  }
  const o = sNoise(e, t, 2.2),
    r = sFilter(e, "bandpass", 1200, 1),
    a = e.createGain();
  (sEnv(a, t, 0.1, 0.08, 1.9), o.connect(r).connect(a).connect(n));
}
// A panzer column on the move (Panzer III and IV): the Maybach petrol V12, firing six times a turn of
// the crankshaft with small differences between cylinders, revving up and changing gear; the steel
// track links clattering over the sprocket and the road wheels, the heavy slap of the track, the
// squeal of the idlers and the rumble of the hull. The column comes closer, passes and goes away.
let rollingUntil = 0;
// ---------------------------------------------------------------- Recorded tanks
// A real tank, cut from a film on Wikimedia Commons: the original Maybach V12 of Tiger 131 at Bovington,
// starting and then running hard. Only parts with no human voice in them are used.
const RECORDINGS = {
  run: "audio/panzer_tiger_run.wav",
  tigerStart: "audio/panzer_tiger_start.wav",
  // a Ju 87 diving, its siren rising to the scream: cut from a 1940 film on Wikimedia Commons ("Ju 87 Stuka attack")
  stuka: "audio/stuka_dive.wav",
  // the AM-38 engine of an Il-2 running at about 2,100 rpm: cut from the 1943 Soviet Air Force research institute
  // film «Эксплоатация самолета ИЛ-2» on Wikimedia Commons
  shturmovik: "audio/il2_engine.wav",
  // the Soviet artillery preparation of 6 December 1941, the morning of the counter-offensive: twelve seconds of
  // gunfire with no voice or music in them, cut from the 1942 film «Разгром немецких войск под Москвой»
  // (L. Varlamov and I. Kopalin) on Wikimedia Commons
  sovietGuns: "audio/soviet_barrage_1941.wav",
};
let panzerEnginesTurn = 0;
// Loaded once per audio context, as soon as the sound is woken up by a click
function loadRecordings(ctx) {
  if (!ctx || ctx.recordings) return;
  ctx.recordings = {};
  for (const name in RECORDINGS)
    fetch(RECORDINGS[name])
      .then(function (response) {
        return response.ok ? response.arrayBuffer() : Promise.reject();
      })
      .then(function (data) {
        return ctx.decodeAudioData(data);
      })
      .then(function (buffer) {
        ctx.recordings[name] = buffer;
      })
      .catch(function () {});
}
// Part of a recording played as a column passing by: it swells, holds and fades away
function playPass(ctx, buffer, t0, length, level, options) {
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    tone = ctx.createBiquadFilter(),
    rate = options.rate || 1,
    span = Math.min(length * rate, buffer.duration - 0.05),
    offset = void 0 !== options.offset ? options.offset : Math.random() * Math.max(0, buffer.duration - span);
  ((source.buffer = buffer),
    (source.playbackRate.value = rate),
    (tone.type = "lowpass"),
    (tone.frequency.value = options.muffle || 16e3),
    gain.gain.setValueAtTime(0.06 * level, t0),
    gain.gain.exponentialRampToValueAtTime(level, t0 + options.fadeIn),
    gain.gain.setValueAtTime(level, t0 + Math.max(options.fadeIn, length - options.fadeOut)),
    gain.gain.exponentialRampToValueAtTime(0.03 * level, t0 + length),
    gain.gain.linearRampToValueAtTime(0, t0 + length + 0.05),
    source.connect(tone).connect(gain).connect(audioOut),
    source.start(t0, offset, span));
}
// German panzers: the Maybach engine of Tiger 131; the first column to move in a turn starts its engines first
function soundPanzer(ctx, t0, winter, mud) {
  if (ctx.currentTime < rollingUntil) return;
  loadRecordings(ctx);
  const recordings = ctx.recordings;
  if (!recordings.run) return soundPanzerSynth(ctx, t0, winter, mud);
  let start = t0;
  (recordings.tigerStart &&
    panzerEnginesTurn !== currentTurn.turn &&
    ((panzerEnginesTurn = currentTurn.turn),
    playPass(ctx, recordings.tigerStart, t0, 3.6, 0.8, { offset: 0, fadeIn: 0.05, fadeOut: 1.2 }),
    (start = t0 + 1.4)),
    playPass(ctx, recordings.run, start, 3.4, 1.1, {
      fadeIn: 0.7,
      fadeOut: 1.1,
      rate: mud ? 0.88 : 1,
      // deep mud and snow swallow the clatter of the tracks
      muffle: winter ? 3500 : mud ? 2500 : 16e3,
    }),
    (rollingUntil = start + 3));
}
// The engine as one turn of the crankshaft: strong firing orders (6, 12, 18...), weaker orders in
// between (uneven cylinders), falling off above about 1.5 kHz. Built once per audio context.
function engineWave(ctx) {
  if (ctx.engineWave) return ctx.engineWave;
  const n = 64,
    real = new Float32Array(n),
    imag = new Float32Array(n);
  let seed = 11;
  const next = function () {
    return ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
  };
  for (let k = 1; k < n; k++) {
    const amp = (k % 6 === 0 ? 1 : k % 3 === 0 ? 0.35 : 0.16 + 0.1 * next()) / (1 + Math.pow(k / 20, 2)),
      phase = 2 * Math.PI * next();
    ((real[k] = amp * Math.cos(phase)), (imag[k] = amp * Math.sin(phase)));
  }
  return (ctx.engineWave = ctx.createPeriodicWave(real, imag));
}
// One metallic hit: a short burst of noise and a few inharmonic rings, as of steel on steel
function addPing(x, sr, start, amp, freqs, decay) {
  const i0 = Math.floor(start * sr),
    len = Math.min(Math.floor(5 * decay * sr), x.length - i0),
    fall = Math.exp(-1 / (decay * sr)),
    clickFall = Math.exp(-1 / (0.0012 * sr)),
    rings = freqs.map(function (f, j) {
      return { c: Math.cos((2 * Math.PI * f) / sr), s: Math.sin((2 * Math.PI * f) / sr), re: 1, im: 0, w: 1 / (j + 1.5) };
    });
  let env = amp,
    click = 1;
  for (let k = 0; k < len; k++) {
    let s = click > 0.01 ? (2 * Math.random() - 1) * click : 0;
    for (const r of rings) {
      const re = r.re * r.c - r.im * r.s;
      ((r.im = r.re * r.s + r.im * r.c), (r.re = re), (s += r.im * r.w));
    }
    ((x[i0 + k] += env * s), (env *= fall), (click *= clickFall));
  }
}
// The tracks, written sample by sample: link clicks speeding up as the column gets under way, the slap
// of the track every few links, two or three squeals of the idlers (more in the frost)
function trackBuffer(ctx, duration, winter, mud) {
  const sr = ctx.sampleRate,
    buf = ctx.createBuffer(1, Math.floor(duration * sr), sr),
    x = buf.getChannelData(0);
  let t = 0.04,
    link = 0;
  for (; t < duration - 0.05; link++) {
    const speed = Math.min(1, t / 0.9),
      rate = (mud ? 11 : 16) + (mud ? 5 : 9) * speed;
    (addPing(x, sr, t, (0.1 + 0.16 * Math.random()) * (0.55 + 0.45 * speed), [2100 + 500 * Math.random(), 3400 + 600 * Math.random(), 5200 + 800 * Math.random()], 0.004 + 0.004 * Math.random()),
      link % 5 === 0 &&
        addPing(x, sr, t + 0.004, 0.34 * (0.6 + 0.4 * speed), [650 + 250 * Math.random(), 1150 + 250 * Math.random(), 1900], mud ? 0.012 : 0.02),
      (t += (1 / rate) * (0.8 + 0.4 * Math.random())));
  }
  for (let q = 0; q < (winter ? 3 : 2); q++) {
    const start = 0.5 + Math.random() * (duration - 1.3),
      length = 0.2 + 0.3 * Math.random(),
      f0 = 1600 + 1000 * Math.random(),
      i0 = Math.floor(start * sr);
    let phase = 0;
    for (let k = 0; k < length * sr && i0 + k < x.length; k++) {
      const tt = k / sr,
        f = f0 * (1 + 0.025 * Math.sin(2 * Math.PI * 9 * tt) + 0.06 * (tt / length));
      phase += (2 * Math.PI * f) / sr;
      x[i0 + k] += 0.05 * Math.pow(Math.sin((Math.PI * tt) / length), 2) * (Math.sin(phase) + 0.35 * Math.sin(2 * phase));
    }
  }
  return buf;
}
function soundPanzerSynth(ctx, t0, winter, mud) {
  if (ctx.currentTime < rollingUntil) return;
  const duration = 3;
  rollingUntil = t0 + duration - 0.5;
  // distance: the sound swells as the column comes closer, the high notes open up, then it goes away
  const out = ctx.createGain(),
    near = function (filter, far, close) {
      (filter.frequency.setValueAtTime(far, t0),
        filter.frequency.linearRampToValueAtTime(close, t0 + 1.1),
        filter.frequency.setValueAtTime(close, t0 + 1.7),
        filter.frequency.linearRampToValueAtTime(far, t0 + duration));
    };
  (out.gain.setValueAtTime(0.08, t0),
    out.gain.exponentialRampToValueAtTime(1, t0 + 0.9),
    out.gain.setValueAtTime(1, t0 + 1.6),
    out.gain.exponentialRampToValueAtTime(0.06, t0 + duration - 0.15),
    out.gain.linearRampToValueAtTime(0, t0 + duration),
    out.connect(audioOut));
  const engineTone = sFilter(ctx, "lowpass", 600, 0.6),
    body = sFilter(ctx, "peaking", 140, 1.2);
  ((body.gain.value = 6), near(engineTone, 450, 1500), engineTone.connect(body).connect(out));
  // two engines a little apart in revs, so that they beat against each other
  for (const [rpm, level] of [
    [1800, 1],
    [1950, 0.65],
  ]) {
    const turn = (rpm / 60) * (mud ? 1.12 : 1),
      engine = ctx.createOscillator(),
      wobble = ctx.createOscillator(),
      wobbleDepth = ctx.createGain(),
      gain = ctx.createGain();
    (engine.setPeriodicWave(engineWave(ctx)),
      engine.frequency.setValueAtTime(0.7 * turn, t0),
      engine.frequency.linearRampToValueAtTime(turn, t0 + 0.8),
      engine.frequency.setValueAtTime(turn, t0 + 1.35),
      // a change of gear: the revs drop, then climb again
      engine.frequency.linearRampToValueAtTime(0.74 * turn, t0 + 1.5),
      engine.frequency.linearRampToValueAtTime(0.97 * turn, t0 + 2.3),
      (wobble.frequency.value = 5 + 2 * Math.random()),
      (wobbleDepth.gain.value = 0.012 * turn),
      wobble.connect(wobbleDepth).connect(engine.frequency),
      (gain.gain.value = 0.3 * level),
      engine.connect(gain).connect(engineTone),
      engine.start(t0),
      wobble.start(t0),
      engine.stop(t0 + duration),
      wobble.stop(t0 + duration));
    // the exhaust: noise beating at the engine's own rhythm
    const exhaust = sNoise(ctx, t0, duration),
      exhaustBand = sFilter(ctx, "bandpass", 380, 0.9),
      pulse = ctx.createGain(),
      pulseDepth = ctx.createGain();
    ((exhaust.loop = !0),
      (pulseDepth.gain.value = 0.5),
      engine.connect(pulseDepth).connect(pulse.gain),
      exhaust.connect(exhaustBand).connect(pulse),
      (pulse.gain.value = 0.45 * level),
      pulse.connect(engineTone));
  }
  // the hull and the ground: a deep uneven rumble
  const rumble = sNoise(ctx, t0, duration),
    rumbleTone = sFilter(ctx, "lowpass", 85, 0.7),
    rumbleGain = ctx.createGain();
  ((rumble.loop = !0), (rumbleGain.gain.value = 2.2), rumble.connect(rumbleTone).connect(rumbleGain).connect(out));
  // the tracks
  const tracks = ctx.createBufferSource(),
    tracksLow = sFilter(ctx, "highpass", 250, 0.7),
    tracksTone = sFilter(ctx, "lowpass", 3e3, 0.7),
    tracksGain = ctx.createGain();
  const season = winter ? "winter" : mud ? "mud" : "dry";
  ctx.trackBuffers || (ctx.trackBuffers = {});
  const pool = ctx.trackBuffers[season] || (ctx.trackBuffers[season] = []);
  pool.length < 3 && pool.push(trackBuffer(ctx, duration + 0.3, winter, mud));
  ((tracks.buffer = pool[Math.floor(Math.random() * pool.length)]),
    (tracks.playbackRate.value = 0.94 + 0.12 * Math.random()),
    near(tracksTone, winter ? 1800 : 2600, winter ? 5e3 : 7500),
    (tracksGain.gain.value = 1.4),
    tracks.connect(tracksLow).connect(tracksTone).connect(tracksGain).connect(out),
    tracks.start(t0));
}
// Snow under the boots. A footstep on packed snow is a roll from heel to toe of about a third of a
// second, in which the snow breaks in hundreds of tiny cracks (written here grain by grain, denser when
// the weight comes down), over the soft thud of the boot. A few variants are written once per audio
// context and played a little faster or slower, so that no two steps sound the same.
function snowStepBuffer(ctx) {
  const sr = ctx.sampleRate,
    length = 0.4,
    n = Math.floor(length * sr),
    buf = ctx.createBuffer(1, n, sr),
    x = buf.getChannelData(0),
    // the weight on the snow: the heel strikes, the sole rolls, the toe pushes off
    weight = function (t) {
      return t < 0.012
        ? t / 0.012
        : t < 0.08
          ? 1 - (0.4 * (t - 0.012)) / 0.068
          : t < 0.2
            ? 0.6 + 0.15 * Math.sin(((t - 0.08) / 0.12) * Math.PI)
            : Math.max(0, 0.6 * (1 - (t - 0.2) / 0.16));
    };
  // the cracks: a random rain of grains, each a tiny burst of noise of 0.5 to 3 ms
  for (let t = 0; t < 0.36; ) {
    const w = weight(t);
    if ((t += -Math.log(1 - Math.random()) / (250 + 2600 * w)) >= 0.36) break;
    const amp = w * Math.pow(Math.random(), 2.2),
      i0 = Math.floor(t * sr),
      d = Math.floor((5e-4 + 0.0025 * Math.random()) * sr);
    for (let k = 0; k < d && i0 + k < n; k++) x[i0 + k] += amp * (2 * Math.random() - 1) * (1 - k / d);
  }
  // soften it: no rumble under 350 Hz and no hiss over 3.5 kHz (one-pole filters, twice on the top)
  const hp = Math.exp((-2 * Math.PI * 350) / sr),
    lp = 1 - Math.exp((-2 * Math.PI * 3500) / sr);
  let y = 0,
    xp = 0,
    l1 = 0,
    l2 = 0;
  for (let k = 0; k < n; k++) {
    ((y = hp * (y + x[k] - xp)), (xp = x[k]), (l1 += lp * (y - l1)), (l2 += lp * (l1 - l2)), (x[k] = l2));
  }
  // the boot coming down: a short, deep and muffled thud
  const thud = 1 - Math.exp((-2 * Math.PI * 140) / sr);
  let a = 0,
    b = 0;
  for (let k = 0; k < Math.floor(0.12 * sr); k++) {
    const t = k / sr,
      v = (2 * Math.random() - 1) * Math.exp(-t / 0.035) * Math.min(1, t / 0.004);
    ((a += thud * (v - a)), (b += thud * (a - b)), (x[k] += 6 * b));
  }
  return buf;
}
function soundSnowMarch(ctx, t0) {
  ctx.snowSteps ||
    (ctx.snowSteps = [0, 1, 2, 3].map(function () {
      return snowStepBuffer(ctx);
    }));
  // deep snow: a slower pace, about 95 a minute, the column still in step
  for (let n = 0; n < 6; n++) {
    const start = t0 + 0.63 * n,
      loud = n % 2 ? 0.75 : 1;
    for (let e = 0; e < 3; e++) {
      const step = ctx.createBufferSource(),
        gain = ctx.createGain();
      ((step.buffer = ctx.snowSteps[(n + e) % ctx.snowSteps.length]),
        (step.playbackRate.value = 0.9 + 0.2 * Math.random()),
        (gain.gain.value = (0 === e ? 1 : 0.55) * loud * SNOW_STEP_LEVEL),
        step.connect(gain).connect(audioOut),
        step.start(start + 0.014 * e + 0.008 * Math.random()));
    }
  }
}
const SNOW_STEP_LEVEL = 0.6;
// Movement: marching boots (crunching snow in winter), tank engines and tracks, or galloping hooves
let marchingUntil = 0;
function soundMove(e) {
  const t = audioReady();
  if (!t) return;
  const n = performance.now();
  if (n - lastMoveSound < 250) return;
  lastMoveSound = n;
  const i = t.currentTime + 0.05,
    o = isWinterTurn();
  if ("tank" === e.type) soundPanzer(t, i, o, 3 === currentTurn.turn || 4 === currentTurn.turn);
  else if ("cavalry" === e.type)
    for (let e = 0; e < 4; e++)
      for (const n of [0, 0.09, 0.19]) {
        const r = i + 0.42 * e + n,
          a = sNoise(t, r, 0.05),
          l = sFilter(t, "bandpass", o ? 500 : 1100, 1.5),
          s = t.createGain();
        (sEnv(s, r, 0.002, o ? 1.2 : 1.8, 0.05), a.connect(l).connect(s).connect(audioOut));
      }
  else {
    // Infantry marching in step: the boots of the column land together, left-right at about 115 paces
    // a minute (a spread of a few hundredths of a second would turn each pace into a gallop). A new
    // column does not start while one is still marching, so that the paces never overlap.
    if (t.currentTime < marchingUntil) return;
    // in winter the column trudges through the snow
    if (o) return ((marchingUntil = i + 0.63 * 6), void soundSnowMarch(t, i));
    marchingUntil = i + 0.52 * 6;
    for (let n = 0; n < 6; n++) {
      const r = i + 0.52 * n,
        loud = n % 2 ? 0.7 : 1;
      for (let e = 0; e < 3; e++) {
        const s = r + 0.008 * e + 0.004 * Math.random(),
          // the heel: a dull thump
          a = sNoise(t, s, 0.12),
          l = sFilter(t, "lowpass", 340, 0.8),
          g = t.createGain(),
          // the sole: grit on the road
          c = sNoise(t, s + 0.01, 0.07),
          f = sFilter(t, "bandpass", 2300, 0.9),
          h = t.createGain();
        (sEnv(g, s, 0.004, 2.2 * loud, 0.1),
          a.connect(l).connect(g).connect(audioOut),
          sEnv(h, s + 0.01, 0.004, 0.3 * loud, 0.06),
          c.connect(f).connect(h).connect(audioOut));
      }
    }
  }
}
// The artillery of the attacking side opens each battle; in winter the Russian infantry charges with a "Ura!"
function soundBattle(e) {
  if (!e || !e.attackingUnits || !e.attackingUnits.length) return;
  if ("german" === e.attackingUnits[0].army) return void soundGermanArtillery();
  (e.attackingUnits.some(function (e) {
    return "shock" === e.type;
  })
    ? soundKatyusha()
    : soundSovietGuns(),
    isWinterTurn() && setTimeout(soundUra, 900));
}
// ---------------------------------------------------------------- Manpower and losses
// Rule 1.0: a German corps is about 25,000 soldiers, a Russian army about 40,000. The 1st Shock Army is
// larger, a Guards cavalry corps smaller. A unit has two steps: each step lost is half of its men.
const MEN = { german: 25e3, soviet: 4e4, shock: 5e4, cavalry: 15e3 };
let casualties = { german: 0, soviet: 0 },
  // the casualties when the current phase began: the battle table shows only what was lost since
  phaseLossStart = { german: 0, soviet: 0 },
  battleSnapshot = null,
  lossesTimer = null;
// a unit with a figure of its own from the sources (unit.men: the Yermakov and Kostenko Operational Groups) has it
function unitMen(e) {
  const own = e && (unitById(e.id) || e).men;
  if (own) return own;
  return "soviet" === e.army
    ? "shock" === e.type
      ? MEN.shock
      : "cavalry" === e.type
        ? MEN.cavalry
        : MEN.soviet
    : MEN.german;
}
function unitSteps(e) {
  return e && e.position ? ("full" === e.strength ? 2 : 1) : 0;
}
function currentMen(e) {
  return (unitSteps(e) * unitMen(e)) / 2;
}
function snapshotBattle(e) {
  return e.attackingUnits
    .concat([e.defendingUnit])
    .map(function (e) {
      const t = b4mUnits[b4mUnitsIndex(e)];
      return t ? { id: t.id, steps: unitSteps(t) } : null;
    })
    .filter(Boolean);
}
function battleLossesSince(e) {
  const t = { german: 0, soviet: 0 };
  if (e)
    for (const n of e) {
      const i = b4mUnits[b4mUnitsIndex(n)];
      i && (t[i.army] += (Math.max(0, n.steps - unitSteps(i)) * unitMen(i)) / 2);
    }
  return t;
}
function finalizeBattleLosses() {
  if (!battleSnapshot) return;
  const e = battleLossesSince(battleSnapshot);
  ((casualties.german += e.german), (casualties.soviet += e.soviet), (battleSnapshot = null), refreshLossesDisplay());
}
function currentLosses() {
  const e = battleLossesSince(battleSnapshot);
  return { german: casualties.german + e.german, soviet: casualties.soviet + e.soviet };
}
function fmtMen(e) {
  return Math.round(e).toLocaleString("en-US");
}
function lossesText() {
  const e = currentLosses();
  return (
    "Losses: German " +
    fmtMen(e.german) +
    ", Russian " +
    fmtMen(e.soviet) +
    (e.german > 0 && e.soviet > 0
      ? " · ratio German : Russian = 1 : " + (e.soviet / e.german).toFixed(1)
      : "")
  );
}
function refreshLossesDisplay() {
  const e = document.getElementById("combat_losses");
  if (!e) return;
  const t = currentLosses(),
    n = t.german - phaseLossStart.german,
    i = t.soviet - phaseLossStart.soviet;
  e.innerText = n + i > 0 ? "Lost in these battles: German " + fmtMen(n) + ", Russian " + fmtMen(i) : "";
}
// ---------------------------------------------------------------- Weather and seasons
// Typical weather around Moscow at the date of each turn in 1941
const WEATHER = {
  1: "Cool and dry, around +5 °C",
  2: "First snow on 7 October, around 0 °C",
  3: "Rain and deep mud (rasputitsa), around +3 °C",
  4: "Mud and frosty nights, around 0 °C",
  5: "The ground freezes hard, around -8 °C",
  6: "Snow and frost, around -10 °C",
  7: "Hard frost, around -15 °C",
  8: "Severe frost and deep snow, -25 to -35 °C",
  9: "Deep snow, around -20 °C",
};
// ---------------------------------------------------------------- The map: three sets of art, each with a winter
// The same hexes drawn three ways, from the game's own hex data (the rules are the same on all of them):
//  soviet  - after the topographic maps of the Red Army General Staff, 1937-1941: layer tints and brown
//            contours, the mixed-wood signs, the black-and-white railway, the Soviet lines in red
//  german  - after the Deutsche Heereskarte, Osteuropa 1:300 000, of the Generalstab des Heeres: the German
//            spellings (Wjasma, Moshaisk, Moskau), the Soviet positions in red as the enemy
//  painted - the country as a reconnaissance aircraft saw it
// Against the computer the map is the staff map of the side you play; two players at one screen get the painted
// one. The choice in the Layers bar overrides it. From turn 6, when the snow lies, the winter map comes in.
const MAP_ART_STYLES = ["soviet", "german", "painted"],
  MAP_SNOW_FROM = 6;
let mapArtChoice = "auto";
try {
  mapArtChoice = window.localStorage.getItem("b4mMapArt") || "auto";
} catch (e) {}
function mapArtStyle() {
  if (MAP_ART_STYLES.indexOf(mapArtChoice) > -1) return mapArtChoice;
  return "soviet" === playAIAs ? "german" : "german" === playAIAs ? "soviet" : "painted";
}
function mapArtSeason() {
  return currentTurn && currentTurn.turn >= MAP_SNOW_FROM ? "winter" : "autumn";
}
// The six maps are loaded in the background soon after the game starts, one after the other (the season in play
// first), so that switching the map later is at once. A map not loaded yet replaces the old one only when it has
// arrived: until then the old map stays and the Layers bar says that the new one is loading.
const mapArtLoads = {};
function mapArtSrc(style, season) {
  return "img/map_" + style + "_" + season + ".webp";
}
function loadMapArt(src) {
  if (!mapArtLoads[src]) {
    const im = new Image();
    im.decoding = "async";
    mapArtLoads[src] = new Promise(function (ok) {
      // loaded is enough; the decoding is started too, but not waited for (a hidden page may never finish it)
      im.onload = function () {
        (im.decode && im.decode().catch(function () {}), ok(!0));
      };
      im.onerror = function () {
        (delete mapArtLoads[src], ok(!1));
      };
    });
    im.src = src;
  }
  return mapArtLoads[src];
}
function preloadMapArt() {
  const season = mapArtSeason(),
    other = "autumn" === season ? "winter" : "autumn",
    list = [mapArtSrc(mapArtStyle(), season)];
  MAP_ART_STYLES.forEach(function (s) {
    list.push(mapArtSrc(s, season));
  });
  MAP_ART_STYLES.forEach(function (s) {
    list.push(mapArtSrc(s, other));
  });
  list.reduce(function (chain, src) {
    return chain.then(function () {
      return loadMapArt(src);
    });
  }, Promise.resolve());
}
function mapLoadingNote(on, text) {
  let note = document.getElementById("map_loading");
  const select = document.getElementById("layer_map");
  if (!note && select) ((note = document.createElement("span")), (note.id = "map_loading"), select.parentNode.appendChild(note));
  note && ((note.textContent = on ? text || L(" loading the map…", " 地图加载中…") : ""), (note.style.display = on ? "inline" : "none"));
}
let mapArtSlow = 0;
function applyMapArt() {
  const map = document.getElementById("map");
  if (!map) return;
  const src = mapArtSrc(mapArtStyle(), mapArtSeason()),
    select = document.getElementById("layer_map");
  select && (select.value = mapArtChoice);
  // the charts take their terrain samples from the map: they are drawn once it has loaded
  const show = function () {
    (map.getAttribute("src") !== src && map.setAttribute("src", src),
      map.complete && map.naturalWidth ? drawBoardCharts() : map.addEventListener("load", drawBoardCharts, { once: !0 }));
  };
  clearTimeout(mapArtSlow);
  if (map.getAttribute("src") === src) return (mapLoadingNote(!1), void show());
  mapArtSlow = setTimeout(function () {
    mapLoadingNote(!0);
  }, 250);
  loadMapArt(src).then(function (loaded) {
    // a newer request has taken over: its own timer and note
    if (src !== mapArtSrc(mapArtStyle(), mapArtSeason())) return;
    clearTimeout(mapArtSlow);
    if (!loaded)
      return void (mapLoadingNote(!0, L(" the map could not be loaded, it will be tried again online", " 地图加载失败，联网后会自动重试")), window.addEventListener("online", applyMapArt, { once: !0 }));
    (mapLoadingNote(!1), show());
  });
}
// ---------------------------------------------------------------- The reference charts on the board
// The game draws its own charts from its rules (the numbers are the constants of the code above), in the language
// of the interface and in the look of the side you play: a staff table of the Red Army (Russian headings), of the
// German army (German headings), or, for two players at one screen, a neutral table in the manner of a NATO field
// manual. The terrain samples are cut from the map in use, so they look like the hexes on the board.
// They stand to the right of the map in two sheets: terrain and combat; air power, fatigue and the turns.
// (js/mapdata.js: boardSplit is where the hexes end and the charts begin, chartTop where the charts begin)
const CHART_W = 1120,
  // the height of a chart sheet as drawn (most of it shows below the top of the charts, CHART_A.y)
  CHART_SHEET_H = 1400,
  CHART_A = { x: B4M_MAP.boardSplit + 12, y: B4M_MAP.chartTop },
  CHART_B = { x: CHART_A.x + CHART_W + 18, y: B4M_MAP.chartTop },
  BOARD_WIDTH = CHART_B.x + CHART_W + 20;
// The map's canvases are drawn at the resolution of the screen, so that the counters and the charts stay sharp on
// high-density displays: the canvas has more pixels than its size on the page, and its drawing is scaled to match.
function screenScale() {
  return Math.max(1, Math.min(3, window.devicePixelRatio || 1));
}
// The map is large (js/mapdata.js, image; the board canvas also holds the charts beside it), so the resolution of its
// canvases is capped by area: no canvas may pass 16 777 216 pixels (4096 × 4096, the limit of iOS Safari) and all the
// canvases of the map together (the board, six layers of the map's size, the two chart sheets) stay within
// CANVAS_BUDGET_PIXELS, about 256 MB of memory (iOS Safari gives the canvases of a page a quarter of the device's
// memory). One scale for all of them: the screen's, lowered only as far as these limits require (tools/geo/canvas_check.js).
const CANVAS_MAX_PIXELS = 16777216,
  CANVAS_BUDGET_PIXELS = 67e6,
  MAP_LAYER_CANVASES = 6;
function mapCanvasAreas() {
  const W = Math.max(window.innerWidth || 0, B4M_MAP.image.w, BOARD_WIDTH),
    w = B4M_MAP.image.w,
    h = B4M_MAP.image.h,
    a = [W * h, CHART_W * CHART_SHEET_H, CHART_W * CHART_SHEET_H];
  for (let i = 0; i < MAP_LAYER_CANVASES; i++) a.push(w * h);
  return a;
}
function canvasScale() {
  const a = mapCanvasAreas(),
    total = a.reduce(function (s, x) {
      return s + x;
    }, 0),
    r = Math.min(screenScale(), Math.sqrt(CANVAS_MAX_PIXELS / Math.max.apply(null, a)), Math.sqrt(CANVAS_BUDGET_PIXELS / total));
  // three decimals, cut down: the rounding of the canvas sizes then never takes a canvas over the limit
  return Math.floor(1000 * r) / 1000;
}
function sizeCanvas(c, w, h) {
  const r = canvasScale();
  return ((c.width = Math.round(w * r)), (c.height = Math.round(h * r)), (c.style.width = w + "px"), (c.style.height = h + "px"), c.getContext("2d").setTransform(r, 0, 0, r, 0, 0), c);
}
// ---------------------------------------------------------------- The combat results table (second edition)
// (research/combat_table_v2.md, DECISIONS 2026-12-01, second draft.) One table for the whole game: the chart beside the
// map, the slip of the battle panel and the resolution all read it. The columns are the ratio of combat strength
// (attack ÷ defence) after the shifts, the rows the die from 1 to 6: the higher the roll, the better for the attacker.
// "*": the defender is routed as well, if it retreats.
const CRT_COLUMNS = ["1:2", "1:1", "3:2", "2:1", "3:1", "4:1", "6:1"],
  // the least ratio of each column; the last two (9:1, 12:1) are beyond the table and only offset shifts to the left
  CRT_THRESHOLDS = [0.5, 1, 1.5, 2, 3, 4, 6, 9, 12],
  // by column, the results of the die 1 to 6
  CRT_RESULTS = [
    ["AL", "AL", "AL", "NE", "NE", "DR"],
    ["AL", "NE", "NE", "EX", "DR", "DR"],
    ["AL", "NE", "EX", "DR", "DR", "DRL"],
    ["NE", "EX", "EX", "DR", "DR", "DRL"],
    ["EX", "DR", "DR", "DRL", "DRL", "DRL"],
    ["DR", "DRL*", "DRL*", "DRL*", "DRL*", "DE"],
    ["DRL*", "DRL*", "DRL*", "DRL*", "DE", "DE"],
  ];
function crtResult(column, die) {
  return CRT_RESULTS[column][die - 1];
}
// the column of a battle by its name ("3:2"), or "—" when it cannot be fought (below 1:2)
function oddsName(b) {
  return b && b.oddsColumn >= 0 ? CRT_COLUMNS[b.oddsColumn] : "—";
}
function oddsCellHtml(b) {
  return b && b.oddsColumn >= 0
    ? oddsName(b)
    : '<span class="odds_none" title="' + L("Below 1:2: this attack cannot be made.", "不到 1:2：不能进攻。") + '">&lt;1:2</span>';
}
// a result as printed in a table: the star of a rout raised
function crtCodeHtml(r) {
  return /\*$/.test(r) ? r.slice(0, -1) + '<span class="crt_star">*</span>' : r;
}
// The look of the table: the staff table of the Red Army (style A) when playing the Russians, the printed table of the
// German army with a typed file heading (style C) when playing the Germans; for two players, the neutral chart
function crtLook() {
  return chartStyle();
}
// The slip of the battle panel: the table with the column of the battle and the row of the die marked, the cell of the
// result circled in pencil (red on the Russian table, blue on the German one)
function crtSlipHtml(column, die) {
  const look = crtLook(),
    head =
      "soviet" === look
        ? '<div class="crt_slip_top"><span>СОВ. СЕКРЕТНО</span><span>Прил. № 3</span></div><div class="crt_slip_head"><div><div class="crt_slip_title">ТАБЛИЦА РЕЗУЛЬТАТОВ БОЯ</div><div class="crt_slip_sub">' +
          L("combat results", "战斗结果表") +
          '</div></div><img class="die_roll" src="img/' + die + '.png" alt="' + die + '" /></div>'
        : "german" === look
          ? '<div class="crt_slip_top"><span>Anlage 3 zum KTB</span><span class="crt_stamp">Geheime Kommandosache</span></div><div class="crt_slip_head"><div><div class="crt_slip_title">Kampfergebnistafel</div><div class="crt_slip_sub">' +
            L("combat results", "战斗结果表") +
            '</div></div><img class="die_roll" src="img/' + die + '.png" alt="' + die + '" /></div>'
          : '<div class="crt_slip_head"><div class="crt_slip_title">' + L("Combat results", "战斗结果表") + '</div><img class="die_roll" src="img/' + die + '.png" alt="' + die + '" /></div>';
  let rows = '<tr><th class="crt_die_head">' + L("Die", "骰点") + "</th>";
  CRT_COLUMNS.forEach(function (c, k) {
    rows += "<th" + (k === column ? ' class="crt_col"' : "") + ">" + c + "</th>";
  });
  rows += "</tr>";
  for (let d = 1; d <= 6; d++) {
    rows += "<tr" + (d === die ? ' class="crt_row"' : "") + '><td class="crt_die">' + d + "</td>";
    for (let k = 0; k < CRT_COLUMNS.length; k++)
      rows += '<td class="' + (k === column ? "crt_col" : "") + (k === column && d === die ? " crt_hit" : "") + '">' + crtCodeHtml(crtResult(k, d)) + "</td>";
    rows += "</tr>";
  }
  return '<div class="crt_slip crt_' + look + '">' + head + '<table class="table_battle_odds">' + rows + "</table></div>";
}
function chartStyle() {
  return "german" === playAIAs ? "soviet" : "soviet" === playAIAs ? "german" : "nato";
}
const CHART_LOOKS = {
  soviet: {
    paper: "#f3ecd8", ink: "#1d1712", head: "#8e1d16", headInk: "#f6d77a", sub: "#e9dcbc", grid: "rgba(110,50,35,0.45)", alt: "rgba(142,29,22,0.05)",
    font: "'Times New Roman', Georgia, serif", headFont: "'Bahnschrift SemiBold Condensed', 'Arial Narrow', Arial", red: "#b3201a",
    titles: { terrain: "ВЛИЯНИЕ МЕСТНОСТИ", combat: "ТАБЛИЦА РЕЗУЛЬТАТОВ БОЯ", air: "АВИАЦИЯ", fatigue: "УТОМЛЕНИЕ ВОЙСК", turns: "ХОД ОПЕРАЦИИ" },
  },
  german: {
    paper: "#f4f4ef", ink: "#111111", head: "#262626", headInk: "#ffffff", sub: "#dcdcd4", grid: "rgba(0,0,0,0.42)", alt: "rgba(0,0,0,0.04)",
    font: "Arial, 'Helvetica Neue', sans-serif", headFont: "Arial, 'Helvetica Neue', sans-serif", red: "#c3261c",
    titles: { terrain: "Geländeeinfluß", combat: "Kampfergebnistafel", air: "Luftlage", fatigue: "Erschöpfung der Truppe", turns: "Zeittafel" },
  },
  nato: {
    paper: "#eceee6", ink: "#1a1d14", head: "#4b5320", headInk: "#ffffff", sub: "#dde2cc", grid: "rgba(40,46,20,0.42)", alt: "rgba(75,83,32,0.06)",
    font: "Arial, 'Helvetica Neue', sans-serif", headFont: "'Arial Narrow', Arial, sans-serif", red: "#b52a1f",
    titles: { terrain: "TERRAIN EFFECTS", combat: "COMBAT RESULTS", air: "AIR POWER", fatigue: "FATIGUE", turns: "TURN RECORD" },
  },
};
const CHART_SUBTITLES = {
  terrain: ["Terrain effects", "地形效果"],
  combat: ["Combat results", "战斗结果"],
  air: ["Air power and interdiction", "空中力量与遮断"],
  fatigue: ["Fatigue", "疲劳"],
  turns: ["The turns", "回合进程"],
};
function chartFont(look, size, bold, italic) {
  return (italic ? "italic " : "") + (bold ? "bold " : "") + size + "px " + look.font + ", 'Microsoft YaHei', 'PingFang SC', sans-serif";
}
// splits a text into lines that fit a width: Chinese character by character, other text word by word
function chartLines(ctx, text, w) {
  const out = [];
  for (const para of String(text).split("\n")) {
    const tokens = para.match(/[⺀-鿿＀-￯]|[^\s⺀-鿿＀-￯]+\s*|\s+/g) || [""];
    let line = "";
    for (const tk of tokens) {
      // a closing mark never begins a line: it stays at the end of the line before
      if (line && ctx.measureText(line + tk).width > w && !/^[，。；：、）」』！？,.;:)]/.test(tk)) (out.push(line.trimEnd()), (line = tk.trimStart()));
      else line += tk;
    }
    out.push(line.trimEnd());
  }
  return out;
}
function chartText(ctx, look, text, x, y, w, size, opts) {
  opts = opts || {};
  ctx.font = chartFont(look, size, opts.bold, opts.italic);
  ctx.fillStyle = opts.color || look.ink;
  ctx.textBaseline = "top";
  ctx.textAlign = opts.align || "left";
  const lines = chartLines(ctx, text, w),
    lh = Math.round(size * 1.22);
  lines.forEach(function (l, i) {
    ctx.fillText(l, "center" === opts.align ? x + w / 2 : x, y + i * lh);
  });
  return lines.length * lh;
}
function chartHead(ctx, look, x, y, w, key) {
  ctx.fillStyle = look.head;
  ctx.fillRect(x, y, w, 30);
  ctx.font = "bold 17px " + look.headFont + ", 'Microsoft YaHei', sans-serif";
  ctx.fillStyle = look.headInk;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(look.titles[key], x + 10, y + 16);
  const sub = L(CHART_SUBTITLES[key][0], CHART_SUBTITLES[key][1]);
  if (sub.toUpperCase() !== look.titles[key].toUpperCase()) {
    ctx.font = chartFont(look, 13);
    ctx.textAlign = "right";
    ctx.fillText(sub, x + w - 10, y + 16);
  }
  return y + 30;
}
// a table: columns widths, a header row, rows of cells (text, or { text, bold, color, align, draw })
function chartTable(ctx, look, x, y, widths, header, rows, size, minH) {
  const pad = 5;
  let yy = y;
  const rowHeight = function (cells, sz) {
    let h = minH || 0;
    cells.forEach(function (c, i) {
      if (c && c.draw) return void (h = Math.max(h, c.h || 0));
      const t = c && "object" == typeof c ? c.text : c;
      ctx.font = chartFont(look, sz, c && "object" == typeof c && c.bold);
      h = Math.max(h, chartLines(ctx, t, widths[i] - 2 * pad).length * Math.round(sz * 1.22) + 2 * pad);
    });
    return h;
  };
  const drawRow = function (cells, sz, bg) {
    const h = rowHeight(cells, sz);
    let xx = x;
    bg && ((ctx.fillStyle = bg), ctx.fillRect(x, yy, widths.reduce((a, b) => a + b, 0), h));
    cells.forEach(function (c, i) {
      if (c && c.draw) c.draw(xx, yy, widths[i], h);
      else {
        const t = c && "object" == typeof c ? c.text : c;
        const th = chartLines((ctx.font = chartFont(look, sz, c && "object" == typeof c && c.bold), ctx), t, widths[i] - 2 * pad).length * Math.round(sz * 1.22);
        chartText(ctx, look, t, xx + pad, yy + (h - th) / 2, widths[i] - 2 * pad, sz, { bold: c && "object" == typeof c && c.bold, color: c && "object" == typeof c && c.color, align: c && "object" == typeof c && c.align });
      }
      xx += widths[i];
    });
    ctx.strokeStyle = look.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, yy + 0.5, widths.reduce((a, b) => a + b, 0) - 1, h);
    xx = x;
    for (let i = 0; i < widths.length - 1; i++) ((xx += widths[i]), ctx.beginPath(), ctx.moveTo(xx + 0.5, yy), ctx.lineTo(xx + 0.5, yy + h), ctx.stroke());
    yy += h;
  };
  header && drawRow(header.map((t) => ({ text: t, bold: !0, align: "center" })), size, look.sub);
  rows.forEach(function (r, i) {
    drawRow(r, size, r.bg || (i % 2 ? look.alt : null));
  });
  return yy;
}
// the sample of a wide water obstacle or of a dam crossing for the chart: the hex the map data name (chartSamples.wide,
// .dam, from full-map talk 19 on), else the first hex in play on every turn that has such an edge (no town on it)
function waterSample(kind) {
  const CS = B4M_MAP.chartSamples;
  if (CS[kind]) return CS[kind];
  const h = b4mGrid.find(function (e) {
    return (
      "off" !== e.terrain &&
      !TURN_OFF_LAND.has(e.x + "," + e.y) &&
      !e.cityId &&
      ("dam" === kind ? !!e.dam : !!e.wide && e.wide.length > 0 && !e.dam)
    );
  });
  return h ? [h.x, h.y] : CS.river;
}
// the way from the centre of a hex to the middle of each side (flat-topped hexes, js/mapdata.js hex)
function hexSideMid(side) {
  const w = B4M_MAP.hex.w,
    h = B4M_MAP.hex.h;
  return { N: [0, -h / 2], S: [0, h / 2], NE: [(3 * w) / 8, -h / 4], SE: [(3 * w) / 8, h / 4], SW: [(-3 * w) / 8, h / 4], NW: [(-3 * w) / 8, -h / 4] }[side];
}
// a hex of the map in use, as a sample of its terrain; with a side, the window moves 0.6 of the way towards it, to show
// what lies on that side (wide water, a dam crossing: chartSamples [x, y, side], as tools/markers.js "x,y+side*0.6")
function chartHexSample(ctx, x, y, w, hx, hy, marks, side) {
  const map = document.getElementById("map"),
    h = grid.get([hx, hy]);
  if (!map || !map.naturalWidth || !h) return;
  const m = side && hexSideMid(side),
    c0 = hexCenterPx(h),
    c = m ? { x: c0.x + 0.6 * m[0], y: c0.y + 0.6 * m[1] } : c0,
    k = w / B4M_MAP.hex.w;
  (ctx.save(), ctx.translate(x, y), ctx.scale(k, k), ctx.beginPath());
  hexCornersPx(h).forEach(function (p, i) {
    i ? ctx.lineTo(p.x - c0.x, p.y - c0.y) : ctx.moveTo(p.x - c0.x, p.y - c0.y);
  });
  (ctx.closePath(), ctx.save(), ctx.clip(), ctx.drawImage(map, c.x + B4M_MAP.ox - 60, c.y - 55, 120, 110, -60, -55, 120, 110));
  if (marks) {
    ctx.beginPath();
    for (let q = 0; q < 10; q++) {
      const a = -Math.PI / 2 + (q * Math.PI) / 5,
        r = q % 2 ? 5 : 12;
      q ? ctx.lineTo(-18 + Math.cos(a) * r, -8 + Math.sin(a) * r) : ctx.moveTo(-18 + Math.cos(a) * r, -8 + Math.sin(a) * r);
    }
    (ctx.closePath(), (ctx.fillStyle = "#d62218"), ctx.fill());
    ((ctx.fillStyle = "#fff"), ctx.fillRect(6, 8, 24, 8), ctx.fillRect(14, 0, 8, 24), (ctx.fillStyle = "#111"), ctx.fillRect(8, 10, 20, 4), ctx.fillRect(16, 2, 4, 20));
  }
  (ctx.restore(), (ctx.lineWidth = 2.4), (ctx.strokeStyle = "rgba(30,26,22,0.8)"), ctx.stroke(), ctx.restore());
}
// The combat results table of chart A, in the look of the side played (research/combat_table_v2.md 6; the samples in
// 兵棋素材\design\combat_table_samples): playing the Russians, the staff table of the Red Army, typed on thin buff paper
// with a red pencil (style A, after the table of forces of the Western Front's "Counter-blow before Moscow", ЦАМО ф.208
// оп.2511 д.1039 л.88); playing the Germans, a printed table of the German army under a typed file heading (style C,
// after the printed tables of the Army High Command and the heading of Directive No. 25, BArch RW 4/530); two players,
// the chart's own table. The block is drawn at x, y, w wide; returns its bottom.
function renderCrtChart(ctx, look, style, x, y, w) {
  const legend = [
      ["NE", L("No effect.", "无效果。")],
      ["AL", L("One attacking unit loses 1 step.", "攻方一支部队损失 1 级。")],
      ["EX", L("The defender loses 1 step and holds its ground; the attackers lose at least as much strength.", "守方损失 1 级、原地不退；攻方至少损失同等战斗力。")],
      ["DR", L("The defender retreats 1 hex.", "守方后撤 1 格。")],
      ["DRL", L("The defender loses 1 step and retreats 2 hexes.", "守方损失 1 级，后撤 2 格。")],
      ["DE", L("The defender is destroyed.", "守方被歼灭。")],
      ["*", L("The defender is routed as well.", "守方同时被击溃。")],
    ],
    sections = [
      [
        L("How to read", "怎样查"),
        !0,
        [
          L("Ratio = attack ÷ defence. Take the column it reaches, not the next.", "战斗力比 = 攻方 ÷ 守方。取不超过它的那一栏。"),
          // the German offensive power (OFFENSIVE_POWER): on the turns it is not ×1
          offensiveTurnsText() ? L("German attacks on " + offensiveTurnsText() + ": the ratio " + offensivePowerText(1) + " (German offensive power).", offensiveTurnsText(!0) + "德军进攻：战斗力比 " + offensivePowerText(1) + "（德军攻势力）。") : null,
          L("Below 1:2: no attack.", "不到 1:2：不能进攻。"),
          L("Shift first, then cap: from 9:1 count one column beyond 6:1, from 12:1 two. After the shifts, at most 6:1.", "先移栏，再封顶：9:1 以上算 6:1 右边一栏，12:1 以上算两栏。移完最高 6:1。"),
          L("Left 1 column each: forest, major city, a fortified line held by the Russians, narrow water. Left 2: wide water, a blown dam, an inundated sector. Moscow's garrison: 1 more.", "左移 1 栏：森林、大城市、苏军守的筑垒地带、窄水障碍。左移 2 栏：宽水障碍、被爆破的坝、淹没地段。莫斯科守军：再左移 1 栏。"),
          L("Right 1 column: partisans guiding a Russian attack.", "右移 1 栏：游击队为苏军进攻带路。"),
          L("Water counts only if every attacker is across it; the least of them counts.", "全部攻方都隔水才算；隔的水不一样时按最少的算。"),
        ],
      ],
      [
        L("Rout", "击溃"),
        !1,
        [
          L("Routed: by a starred result, or a spent defender that retreats.", "被击溃：表里带 * 的结果，或力竭的守方撤退。"),
          L("No zone of control. Cannot attack. Defends at half.", "没有控制区。不能进攻。防守减半。"),
          L("Rallies at the end of its side's turn: in communication and not next to an enemy.", "本方回合结束时收拢：在交通线上、不与敌军相邻。"),
        ],
      ],
      [
        L("Fatigue and losses", "疲劳与损失"),
        !1,
        [
          L("An exhausted attacker fights at half. A spent unit cannot attack and defends at half.", "疲惫的攻方减半。力竭的部队不能进攻，防守减半。"),
          L("On DE or DRL the most exhausted attacker loses 1 step.", "DE、DRL 时，最疲惫的一支攻方损失 1 级。"),
          L("Every battle: +" + FATIGUE.attack + " fatigue to each attacker, +" + FATIGUE.defend + " to the defender (not on NE).", "每次战斗：每支攻方 +" + FATIGUE.attack + " 疲劳，守方 +" + FATIGUE.defend + "（NE 除外）。"),
          L("Germans retreating through or into a partisan hex cannot sweep it: one die per band hex, a roll up to the band's strength costs 1 step. Ending there, they retreat as many more hexes as the band's strength.", "德军撤退经过或停进游击队格时不能清剿：每个游击队格掷 1 骰，点数 ≤ 游击队力量就损失 1 级。停在那里还要再撤退，格数 = 游击队力量。"),
        ],
      ],
    ];
  // for two players: the table of the chart, in its own look
  if ("soviet" !== style && "german" !== style) {
    let yc = chartHead(ctx, look, x, y, w, "combat");
    const cell = function (r) {
      return { text: r, bold: /^(DE|DRL)/.test(r), color: "EX" === r || "AL" === r ? look.red : look.ink, align: "center" };
    };
    const rows = [];
    for (let d = 1; d <= 6; d++)
      rows.push(
        [{ text: String(d), bold: !0, align: "center" }].concat(
          CRT_COLUMNS.map(function (c, k) {
            return cell(crtResult(k, d));
          }),
        ),
      );
    yc = chartTable(ctx, look, x, yc, [45, 50, 50, 50, 50, 50, 50, 50], [L("Die", "骰点")].concat(CRT_COLUMNS), rows, 15, 28) + 8;
    for (const [k, t] of legend) {
      ((ctx.font = "bold 15px " + look.font), (ctx.fillStyle = "EX" === k || "AL" === k ? look.red : look.ink), (ctx.textAlign = "left"), (ctx.textBaseline = "top"), ctx.fillText(k, x + 7, yc));
      yc += Math.max(18, chartText(ctx, look, t, x + 51, yc, w - 59, 14)) + 4;
    }
    for (const [title, numbered, lines] of sections) {
      yc += 6;
      yc += chartText(ctx, look, title, x + 7, yc, w - 14, 14, { bold: !0 }) + 3;
      lines.filter(Boolean).forEach(function (t, i) {
        yc += chartText(ctx, look, (numbered ? i + 1 + ". " : "• ") + t, x + 7, yc, w - 14, 14) + 4;
      });
    }
    return yc;
  }
  // the staff paper: drawn apart, then laid on the sheet with a shadow
  const A = "soviet" === style,
    k = canvasScale(),
    H = 1300,
    pc = document.createElement("canvas");
  ((pc.width = Math.round(w * k)), (pc.height = Math.round(H * k)));
  const c = pc.getContext("2d");
  c.scale(k, k);
  const paper = A ? "#d8d1b3" : "#ece4d3",
    ink = A ? "#2a2723" : "#111111",
    TYPE = "'Courier New', Courier, 'Liberation Mono', 'Nimbus Mono PS'",
    PENCIL = "'Segoe Print', 'Ink Free', 'Bradley Hand', 'Comic Sans MS', cursive",
    // the face of the table: the typewriter (A), the sans-serif of the German printed tables (C)
    face = A ? TYPE + ", FangSong, STFangsong, 'FangSong_GB2312', 'Songti SC', serif" : "'Century Gothic', Futura, 'Avenir Next', 'Trebuchet MS', Arial, 'Microsoft YaHei', 'PingFang SC', sans-serif",
    // the explanations: typed (A), set in a plain sans-serif (C)
    P = Object.assign({}, look, { font: A ? face : "'Microsoft YaHei', 'PingFang SC', 'Noto Sans SC', Arial, sans-serif", ink: ink }),
    put = function (t, px, py, font, align, color) {
      ((c.font = font), (c.fillStyle = color || ink), (c.textAlign = align || "left"), (c.textBaseline = "top"), c.fillText(t, px, py));
      return c.measureText(t).width;
    },
    // a result: the star of a rout raised and smaller
    code = function (r, cx, cy, size, bold) {
      const star = /\*$/.test(r),
        t = star ? r.slice(0, -1) : r,
        f = (bold ? "bold " : "") + size + "px " + face;
      ((c.font = f), (c.fillStyle = ink), (c.textAlign = "left"), (c.textBaseline = "middle"));
      const tw = c.measureText(t).width,
        sw = star ? 0.75 * c.measureText("*").width : 0,
        x0 = cx - (tw + sw) / 2;
      c.fillText(t, x0, cy);
      star && ((c.font = (bold ? "bold " : "") + Math.round(0.8 * size) + "px " + face), c.fillText("*", x0 + tw, cy - 0.3 * size));
    },
    line = function (x1, y1, x2, y2, width, dash) {
      (c.beginPath(), (c.lineWidth = width), (c.strokeStyle = ink), c.setLineDash(dash || []), c.moveTo(x1, y1), c.lineTo(x2, y2), c.stroke(), c.setLineDash([]));
    };
  ((c.fillStyle = paper), c.fillRect(0, 0, w, H));
  let yy;
  if (A) {
    // the punch holes of the file
    c.fillStyle = "#3b3a36";
    for (const hy of [70, 330]) (c.beginPath(), c.arc(8, hy, 3.5, 0, 2 * Math.PI), c.fill());
    put("СОВЕРШЕННО СЕКРЕТНО", 18, 12, "11px " + TYPE);
    put("Экз. № 2", 18, 25, "11px " + TYPE);
    put("Приложение № ", w - 26, 12, "11px " + TYPE, "right");
    put("3", w - 24, 8, "16px " + PENCIL, "left", "#4a4a52");
    const tw = put("ТАБЛИЦА РЕЗУЛЬТАТОВ БОЯ", w / 2, 50, "bold 16px " + TYPE, "center");
    c.fillRect(w / 2 - tw / 2, 69, tw, 1.2);
    put("по соотношению сил и броску кости", w / 2, 76, "12px " + TYPE, "center");
    put(L("(combat results table)", "（战斗结果表）"), w / 2, 92, "13px " + face, "center");
    yy = 114;
  } else {
    put("Anlage 3 zum KTB", 14, 10, "11px " + TYPE);
    put("F.H.Qu., den 5.12.41", w - 14, 10, "11px " + TYPE, "right");
    // the stamp, struck askew
    (c.save(), c.translate(w - 108, 40), c.rotate((-7 * Math.PI) / 180));
    c.font = "15px 'Old English Text MT', 'UnifrakturMaguntia', 'Times New Roman', serif";
    const sw = c.measureText("Geheime Kommandosache").width;
    ((c.lineWidth = 2), (c.strokeStyle = "rgba(150, 30, 25, 0.75)"), c.strokeRect(-sw / 2 - 7, -11, sw + 14, 22));
    ((c.fillStyle = "rgba(150, 30, 25, 0.8)"), (c.textAlign = "center"), (c.textBaseline = "middle"), c.fillText("Geheime Kommandosache", 0, 1), c.restore());
    put("Kampfergebnistafel", w / 2, 64, "bold 20px " + face, "center");
    put("(nach Kräfteverhältnis und Würfelwurf)", w / 2, 89, "bold 12.5px " + face, "center");
    put(L("Combat results table", "战斗结果表"), w / 2, 106, "12.5px " + P.font, "center");
    yy = 128;
  }
  // the table: the die down the left, the columns of the ratio across
  const dieW = A ? 40 : 52,
    colW = A ? 48 : 46,
    tW = dieW + 7 * colW,
    tx = Math.round((w - tW) / 2) + (A ? 4 : 0),
    h1 = A ? 22 : 26,
    h2 = 22,
    rh = 26,
    top = yy,
    bottom = top + h1 + h2 + 6 * rh;
  A && ((c.shadowColor = "rgba(40, 35, 30, 0.6)"), (c.shadowBlur = 0.6));
  if (A) {
    put("С о о т н о ш е н и е   с и л", tx + dieW + (7 * colW) / 2, top + 5, "11.5px " + TYPE, "center");
    put(L("Die", "骰点"), tx + dieW / 2, top + (h1 + h2) / 2 - 7, "12px " + face, "center");
  } else {
    const gx = tx + dieW + (7 * colW) / 2,
      a = put("Kräfteverhältnis ", 0, -50, "bold 11.5px " + face),
      b = put(L("ratio", "战斗力比"), 0, -50, "10px " + P.font);
    (put("Kräfteverhältnis ", gx - (a + b) / 2, top + 7, "bold 11.5px " + face), put(L("ratio", "战斗力比"), gx - (a + b) / 2 + a, top + 8, "10px " + P.font));
    (put("Wurf", tx + 4, top + 12, "bold 11.5px " + face), put(L("die", "骰点"), tx + 4, top + 27, "10px " + P.font));
  }
  CRT_COLUMNS.forEach(function (n, j) {
    put(n, tx + dieW + j * colW + colW / 2, top + h1 + 4, (A ? "13px " : "bold 12px ") + face, "center");
  });
  for (let d = 1; d <= 6; d++) {
    const cy = top + h1 + h2 + (d - 1) * rh + rh / 2;
    ((c.font = "bold 14px " + face), (c.fillStyle = ink), (c.textAlign = "center"), (c.textBaseline = "middle"), c.fillText(String(d), tx + dieW / 2, cy));
    for (let j = 0; j < 7; j++) code(crtResult(j, d), tx + dieW + j * colW + colW / 2, cy, 15, !A && /^(DE|DRL)/.test(crtResult(j, d)));
  }
  ((c.shadowColor = "transparent"), (c.shadowBlur = 0));
  // the rules of the table
  if (A) {
    (c.lineWidth = 1.2), (c.strokeStyle = ink), c.strokeRect(tx, top, tW, bottom - top);
    line(tx + dieW, top, tx + dieW, bottom, 1);
    for (let j = 1; j < 7; j++) line(tx + dieW + j * colW, top + h1, tx + dieW + j * colW, bottom, 1);
    line(tx + dieW, top + h1, tx + tW, top + h1, 1, [4, 3]);
    line(tx, top + h1 + h2, tx + tW, top + h1 + h2, 1.2);
    for (let d = 1; d < 6; d++) line(tx, top + h1 + h2 + d * rh, tx + tW, top + h1 + h2 + d * rh, 1, [1, 2.5]);
  } else {
    line(tx + dieW, top, tx + dieW, bottom, 0.8);
    for (let j = 1; j < 7; j++) line(tx + dieW + j * colW, top + h1, tx + dieW + j * colW, bottom, 0.8);
    line(tx + dieW, top + h1, tx + tW, top + h1, 0.8);
    for (let d = 0; d < 6; d++) line(tx, top + h1 + h2 + d * rh, tx + tW, top + h1 + h2 + d * rh, 0.8);
    ((c.lineWidth = 1.8), (c.strokeStyle = ink), c.strokeRect(tx, top, tW, bottom - top));
  }
  yy = bottom + 12;
  // the notes: what the results mean
  if (A) (put("ПРИМЕЧАНИЯ:", 18, yy, "12px " + TYPE), (yy += 18));
  legend.forEach(function (l, i) {
    const lead = A ? i + 1 + ". " + l[0] + " — " : l[0],
      lw = A ? put(lead, 18, yy, "bold 13px " + face) : (put(lead, 16, yy, "bold 13px " + face), 44);
    yy += Math.max(17, chartText(c, P, l[1], (A ? 18 : 16) + lw, yy, w - (A ? 30 : 28) - lw, 13.5)) + 3;
  });
  // how to read it, the rout, fatigue and losses
  for (const [title, numbered, lines] of sections) {
    yy += 8;
    put(title, A ? 18 : 16, yy, "bold 13.5px " + P.font);
    yy += 19;
    lines.filter(Boolean).forEach(function (t, i) {
      yy += chartText(c, P, (numbered ? i + 1 + ". " : "• ") + t, A ? 18 : 16, yy, w - (A ? 30 : 28), 13.5) + 3;
    });
  }
  // the foot of the page
  yy += 10;
  A ? (put("Отп. 3 экз.", 18, yy, "10.5px " + TYPE, "left", "#3c3933"), put("78", w - 20, yy - 3, "13px " + PENCIL, "right", "#4a4a52")) : put("3 Ausfertigungen  ·  2. Ausfertigung", 16, yy, "10.5px " + TYPE);
  const h = Math.min(H, Math.ceil(yy + 22));
  (ctx.save(), (ctx.shadowColor = "rgba(0, 0, 0, 0.35)"), (ctx.shadowBlur = 6), (ctx.shadowOffsetY = 2), (ctx.fillStyle = paper), ctx.fillRect(x, y, w, h), ctx.restore());
  ctx.drawImage(pc, 0, 0, Math.round(w * k), Math.round(h * k), x, y, w, h);
  return y + h;
}
// Sheet A: the terrain effects and the combat results
function renderChartSheetA(look) {
  const cv = document.createElement("canvas"),
    k = canvasScale();
  ((cv.width = Math.round(CHART_W * k)), (cv.height = Math.round(CHART_SHEET_H * k)));
  const ctx = cv.getContext("2d");
  ctx.scale(k, k);
  ((ctx.fillStyle = look.paper), ctx.fillRect(0, 0, cv.width, cv.height));
  const none = L("No effect", "无影响"),
    // the hexes of the map the samples are cut from (js/mapdata.js, chartSamples)
    CS = B4M_MAP.chartSamples,
    icon = function (at, marks) {
      return {
        h: 50,
        draw: function (x, y, w, h) {
          chartHexSample(ctx, x + w / 2, y + h / 2, 48, at[0], at[1], marks, at[2]);
        },
      };
    },
    // a blown dam or an inundated edge, as in a map legend: a stretch of water with the pencil mark on it
    markIcon = function (kind) {
      return {
        h: 50,
        draw: function (x, y, w, h) {
          (ctx.save(), ctx.translate(x + w / 2, y + h / 2 + ("flood" === kind ? -6 : 4)), ctx.scale(0.8, 0.8));
          ((ctx.strokeStyle = "#4a7fc8"), (ctx.lineWidth = 3), ctx.beginPath(), ctx.moveTo(-30, 0), ctx.lineTo(30, 0), ctx.stroke());
          // (pixels of the chart, not hexes)
          const ends = [-30, 30].map(function (px) {
            return { x: px, y: 0 };
          });
          ("flood" === kind ? drawFloodEdge(ctx, ends) : drawBlownDamEdge(ctx, ends), ctx.restore());
        },
      };
    },
    badge = function (text) {
      return {
        h: 40,
        draw: function (x, y, w, h) {
          ((ctx.font = "bold 20px " + look.headFont), (ctx.fillStyle = look.red), (ctx.textAlign = "center"), (ctx.textBaseline = "middle"), ctx.fillText(text, x + w / 2, y + h / 2));
        },
      };
    };
  // terrain
  let y = chartHead(ctx, look, 0, 0, 700, "terrain");
  const rows = [
    [icon(CS.open), { text: L("Open", "开阔地"), bold: !0 }, none, none, "—"],
    [icon(CS.forest), { text: L("Forest", "森林"), bold: !0 }, L("Counts as 2 hexes (1 in Russian rail movement)", "算 2 格（苏军铁路机动算 1 格）"), L("1 column left (none against ski troops in winter)", "左移 1 栏（冬季对滑雪部队无效）"), L("Cover 1 from aircraft", "对空防护 1")],
    [icon(CS.town), { text: L("Town", "城镇"), bold: !0 }, none, none, L("Replacements come in here. Recovers " + FATIGUE.city + " fatigue a turn; air cover 1; 1 VP", "补充兵员进入地。每回合恢复 " + FATIGUE.city + " 点疲劳；对空防护 1；1 胜利点")],
    [icon(CS.major), { text: L("Major city (Tula, Smolensk)", "大城市（图拉、斯摩棱斯克）"), bold: !0 }, none, L("1 column left; a full-strength defender takes a step loss instead of a DR (not a spent or routed one)", "左移 1 栏；满编守军遇 DR 改为损失 1 级、不撤退（力竭或溃散的除外）"), L("Recovers " + FATIGUE.majorCity + "; air cover 2; 3 VP. Smolensk is the German supply base", "恢复 " + FATIGUE.majorCity + "；对空防护 2；3 胜利点。斯摩棱斯克是德军补给基地")],
    [icon(CS.moscow), { text: L("Moscow", "莫斯科"), bold: !0 }, none, L("2 columns left against the Soviet garrison; a DR has no effect on it. Once taken: an ordinary town, for both sides", "攻击苏军守军左移 2 栏；DR 对守军无效。一旦被攻占：双方都只按普通城镇算"), L("Garrison safe from aircraft, Soviet cover 2 within 2 hexes. Recovers " + FATIGUE.moscow + "; 5 VP. If the Germans take it, it is a ruin for good (no air defence, stocks or depots), and every Soviet unit gains " + FATIGUE.moscowLost + " fatigue a turn until it is retaken", "守军不受空袭，周围 2 格苏军对空防护 2。恢复 " + FATIGUE.moscow + "；5 胜利点。被德军攻占后永久成为废墟（没有防空、储备和仓库），夺回之前苏军全军每回合 +" + FATIGUE.moscowLost + " 疲劳")],
    [icon(CS.line), { text: L("Fortified line", "筑垒地带"), bold: !0 }, L("In a forest: as forest", "底下是森林的：按森林"), L("Soviet defender: 1 column left (not added to a forest). German defender: as the land under it (in a forest 1 column left, none against ski troops in winter)", "苏军守：左移 1 栏（不再叠加森林）。德军守：按底下的地形（森林左移 1 栏，冬季对滑雪部队无效；开阔地不移）"), L("Soviet cover 1. In a forest: cover 1 for both sides; partisans may go in", "苏军对空防护 1。底下是森林的：双方对空防护 1；游击队可以进入")],
    [icon(CS.river), { text: L("Narrow water obstacle", "窄水障碍"), bold: !0 }, none, L("1 column left if all the attackers are across it", "所有进攻部队都隔水时左移 1 栏"), L("Rivers, the canal, reaches of reservoirs under 1 km wide", "河流、运河、宽不到 1 公里的水库段")],
    [icon(waterSample("wide")), { text: L("Wide water obstacle", "宽水障碍"), bold: !0 }, none, L("2 columns left if all the attackers are across it", "所有进攻部队都隔水时左移 2 栏"), L("Reservoirs and lakes over 1 km wide: the Istra reservoir, the Moscow Sea, the Upper Volga lakes", "宽 1 公里以上的水库、湖泊：伊斯特拉水库、莫斯科海、上伏尔加诸湖")],
    [icon(waterSample("dam")), { text: L("Dam crossing", "坝上通道"), bold: !0 }, none, L("Across the dam: 1 column left, as narrow water; 2 once the dam is blown", "经坝上进攻：按窄水障碍左移 1 栏；坝被爆破后左移 2 栏"), L("The road over the Upper Volga, Ivankovo and Istra dams", "上伏尔加闸坝、伊万科沃坝、伊斯特拉坝上的道路")],
    [markIcon("dam"), { text: L("Dam blown", "被爆破的坝"), bold: !0 }, none, L("Across the dam: 2 columns left, as wide water", "经坝上进攻：按宽水障碍左移 2 栏"), L("The crossing is destroyed for good, for both sides. When the enemy comes near, the side holding the dam may blow it (a dispatch asks)", "坝上通道永久毁坏，双方都不能用。敌军接近时，守坝一方可以爆破（文书请示）")],
    [markIcon("flood"), { text: L("Inundated sector", "淹没地段"), bold: !0 }, none, L("2 columns left if all the attackers are across it, while it lasts", "淹没期间，所有进攻部队都隔水时左移 2 栏"), L("Water let out: the canal and the Sestra and Yakhroma plains (Russians, that turn and the next), the Istra reservoir and the Istra below its dam (Germans, in December, that turn)", "放水淹没：运河和谢斯特拉河、亚赫罗马河河漫滩（苏方，当回合和下一回合），伊斯特拉水库和坝下的伊斯特拉河（德方 12 月，当回合）")],
    [icon(CS.rail), { text: L("Railway", "铁路"), bold: !0 }, L("Russian rail movement phase: any number of units", "苏军铁路机动阶段：支数不限"), none, L("German supply: within " + RAILHEAD_RANGE + " hexes of a railhead (" + RAILHEAD_RANGE_MUD + " in the mud): " + railheadsText(), "德军补给：距铁路卸载站 " + RAILHEAD_RANGE + " 格内（泥泞时 " + RAILHEAD_RANGE_MUD + " 格）：" + railheadsText(!0))],
    [icon(CS.marks, !0), { text: L("Star or cross", "红星或十字"), bold: !0 }, none, none, L("Set-up hexes: Russian (star), German (cross)", "初始部署位置：苏军（红星）、德军（十字）")],
    [badge("3–4"), { text: L("Mud", "泥泞"), bold: !0 }, L("1 hex per move outside the rail phase", "铁路机动以外每次只能走 1 格"), L("Panzer attack strength halved", "装甲部队进攻力减半"), L("Game turns 3 and 4", "第 3、4 回合")],
    [badge(WINTER_START + "–9"), { text: L("Winter", "冬季"), bold: !0 }, L("Ski troops cross forests (fortified lines in a forest too) at no extra cost", "滑雪部队穿越森林（含底下是森林的筑垒地带）不额外消耗移动力"), L("Forests, and German-held fortified lines in a forest, give no shift against ski troops", "森林、德军守的林中筑垒地带对滑雪部队不左移"), L("Germans without winter clothing: +" + FATIGUE.winterOutsideCity + " fatigue a turn outside towns, where rest does not offset it, +" + FATIGUE.winterInTown + " in towns, none in major cities", "德军若无冬装：城外每回合 +" + FATIGUE.winterOutsideCity + " 疲劳，且休整不能抵消；城镇里 +" + FATIGUE.winterInTown + "，大城市里不加")],
  ];
  y = chartTable(ctx, look, 0, y, [62, 108, 160, 190, 180], [L("Symbol", "图示"), L("Terrain", "地形"), L("Movement", "移动"), L("Combat", "战斗"), L("Notes", "说明")], rows, 14, 54);
  // combat results: the one table of the game, in the look of the side played
  let yc = renderCrtChart(ctx, look, chartStyle(), 715, 0, 405);
  const used = Math.max(y, yc) + 10;
  const out = document.createElement("canvas");
  ((out.width = CHART_W * k), (out.height = used * k), out.getContext("2d").drawImage(cv, 0, 0));
  // the tables of the sheet, for the help: terrain, combat results
  out.sections = [
    { x: 0, w: 700, h: y + 6 },
    { x: 715, w: 405, h: yc + 4 },
  ];
  return out;
}
// Sheet B: air power, fatigue and the turns
function renderChartSheetB(look) {
  const cv = document.createElement("canvas"),
    k = canvasScale();
  ((cv.width = Math.round(CHART_W * k)), (cv.height = Math.round(CHART_SHEET_H * k)));
  const ctx = cv.getContext("2d");
  ctx.scale(k, k);
  ((ctx.fillStyle = look.paper), ctx.fillRect(0, 0, cv.width, cv.height));
  // air
  let ya = chartHead(ctx, look, 0, 0, 360, "air");
  const rowsA = [];
  for (let t = 1; t <= LAST_TURN; t++) {
    const a = AIR_STRENGTH[t] || { german: 0, soviet: 0 },
      sky = a.german > a.soviet ? L("German", "德军") : a.soviet > a.german ? L("Soviet", "苏军") : L("Contested", "争夺");
    rowsA.push([{ text: String(t), bold: !0, align: "center" }, { text: String(a.german), align: "center" }, { text: String(a.soviet), align: "center" }, { text: sky, align: "center", bold: a.german !== a.soviet }]);
  }
  ya = chartTable(ctx, look, 0, ya, [60, 90, 90, 120], [L("Turn", "回合"), L("German air", "德军空军"), L("Soviet air", "苏军空军"), L("The sky", "制空权")], rowsA, 14, 26);
  ya += 8;
  const airRules = [
    L("A unit that moves in a movement phase (rail and panzer moves too), or retreats after a battle, is bombed on a die roll up to the enemy air strength less its cover. The cover is that of the most exposed hex of its march.", "在移动阶段移动（含铁路和装甲机动）或战后撤退的部队，掷骰点数不超过“敌方空中力量 − 对空防护”即被空袭。对空防护按其行军路线上最暴露的一格计算。"),
    L("Bombed: +" + INTERDICTION_FATIGUE + " fatigue at once.", "被空袭：立即 +" + INTERDICTION_FATIGUE + " 疲劳。"),
    L("Cover 1: forest (a fortified line in a forest too), town; for the Russians also the fortified lines. Cover 2: major city; Russians within 2 hexes of a Soviet Moscow. The Soviet garrison of Moscow cannot be bombed. Once Moscow has fallen it is an ordinary town: cover 1, no air defence around it.", "对空防护 1：森林（含底下是森林的筑垒地带）、城镇；苏军在筑垒地带里也算。对空防护 2：大城市；在苏军控制的莫斯科周围 2 格内的苏军。莫斯科的苏军守军不会被空袭。莫斯科一旦陷落就只算普通城镇：对空防护 1，周围不再有防空。"),
    L("An advance after combat is not exposed.", "战后推进不会遭空袭。"),
  ];
  for (const t of airRules) ya += chartText(ctx, look, "• " + t, 6, ya, 350, 14) + 6;
  // fatigue
  let yf = chartHead(ctx, look, 375, 0, 380, "fatigue");
  const P = FATIGUE.perLevel,
    lv = [
      [0 + "–" + (P - 1), L("Fresh", "精力充沛"), L("Full", "全额"), L("Full", "全额")],
      [P + "–" + (2 * P - 1), L("Tired", "疲劳"), L("Full", "全额"), L("Full", "全额")],
      [2 * P + "–" + (3 * P - 1), L("Exhausted", "疲惫"), L("Half", "一半"), L("Full", "全额")],
      [String(FATIGUE.max), L("Spent", "力竭"), L("Cannot attack", "不能进攻"), L("Half; a retreat routs it", "一半；撤退则溃散")],
    ];
  yf = chartTable(ctx, look, 375, yf, [70, 100, 105, 105], [L("Points", "点数"), L("State", "状态"), L("Attack", "进攻"), L("Defence", "防御")], lv.map((r) => r.map((t, i) => ({ text: t, align: "center", bold: 1 === i }))), 14, 26);
  yf += 8;
  const gain = [
    L("Gains: battle +" + FATIGUE.attack + " (attacker) / +" + FATIGUE.defend + " (defender); bombed +" + INTERDICTION_FATIGUE + "; cut off from its map edge +" + FATIGUE.cutOff + ", +" + FATIGUE.ringed + " more if ringed (a besieged city's stocks hold it to +" + FATIGUE.siegeCutOff + "); Germans near a cut railway +" + FATIGUE.railCut + "; a full sweep of partisans +" + SWEEP_FATIGUE_PER_STRENGTH + " per point of band strength, driving them off +" + DRIVE_OFF_FATIGUE + " (no sweep in a retreat); every Soviet unit +" + FATIGUE.moscowLost + " a turn while Moscow is in German hands; Germans whose depot is taken +" + DEPOT_LOSS_FATIGUE + "; every German unit +" + MOSCOW_LOST_FATIGUE + " when the Russians retake Moscow.", "增加：战斗 +" + FATIGUE.attack + "（攻方）/ +" + FATIGUE.defend + "（守方）；被空袭 +" + INTERDICTION_FATIGUE + "；交通线被切断 +" + FATIGUE.cutOff + "，被合围再 +" + FATIGUE.ringed + "（被围城市有储备物资时只 +" + FATIGUE.siegeCutOff + "）；德军靠近被切断的铁路 +" + FATIGUE.railCut + "；全面清剿游击队每 1 点力量 +" + SWEEP_FATIGUE_PER_STRENGTH + "，驱散 +" + DRIVE_OFF_FATIGUE + "（撤退中不清剿）；莫斯科在德军手中期间，苏军全军每回合 +" + FATIGUE.moscowLost + "；补给仓库被夺，靠它补给的德军 +" + DEPOT_LOSS_FATIGUE + "；莫斯科被苏军夺回，德军全军 +" + MOSCOW_LOST_FATIGUE + "。"),
    L("Recovery each turn, if it did not fight: " + FATIGUE.rest + " at rest, " + FATIGUE.idle + " if it moved; " + FATIGUE.rear + " more in the rear (no enemy within " + FATIGUE.rearDistance + " hexes); in a town of its side " + FATIGUE.city + ", a major city " + FATIGUE.majorCity + ", Moscow " + FATIGUE.moscow + " (a town once it has fallen); Russians supplied from the Moscow depots " + FATIGUE.moscowDepots + " more (none once it has fallen).", "每回合恢复（未参战时）：原地休整 " + FATIGUE.rest + "，移动过 " + FATIGUE.idle + "；在后方（" + FATIGUE.rearDistance + " 格内无敌军）再 " + FATIGUE.rear + "；在己方城镇 " + FATIGUE.city + "，大城市 " + FATIGUE.majorCity + "，莫斯科 " + FATIGUE.moscow + "（陷落后按城镇算）；由莫斯科仓库补给的苏军再 " + FATIGUE.moscowDepots + "（陷落后没有）。"),
    L("No recovery when cut off, raided by partisans, or for Germans beyond railhead range or while Smolensk is lost; in winter, Germans without winter clothing get no rest or rear recovery outside towns. Liberating a town: −" + FATIGUE.liberation + "; taking a German depot: −4 in and next to it; Moscow retaken: −" + MOSCOW_RETAKEN_RELIEF + " for every Soviet unit; Tula relieved: −4 in Tula.", "被切断、遭游击队袭扰时不恢复；德军超出铁路卸载站补给范围或斯摩棱斯克失守时也不恢复；冬季没有冬装的德军在城镇外得不到休整和后方恢复。解放一座城镇：−" + FATIGUE.liberation + "；夺取德军补给仓库：城内和相邻格再 −4；夺回莫斯科：苏军全军 −" + MOSCOW_RETAKEN_RELIEF + "；图拉解围：城内 −4。"),
  ];
  for (const t of gain) yf += chartText(ctx, look, "• " + t, 381, yf, 370, 14) + 6;
  // turns
  let yt = chartHead(ctx, look, 770, 0, 350, "turns");
  const DATES_EN = ["", "2 Oct", "10 Oct", "17 Oct", "1 Nov", "16 Nov", "23 Nov", "1 Dec", "5 Dec", "15 Dec"],
    MUD = L("MUD: 1 hex a move (rail phase apart); panzer attack halved; German supply within " + RAILHEAD_RANGE_MUD + " hexes of a railhead", "泥泞：铁路机动以外每次只走 1 格；装甲部队进攻力减半；德军补给范围缩到铁路卸载站 " + RAILHEAD_RANGE_MUD + " 格内"),
    WINTER = L("WINTER: Germans without winter clothing +" + FATIGUE.winterOutsideCity + " fatigue a turn outside towns (rest does not offset it), +" + FATIGUE.winterInTown + " in towns; ski armies enter a forest (a fortified line in a forest too) for 1 hex, and a forest or a German-held line in a forest gives no shift against them", "冬季：没有冬装的德军城外每回合疲劳 +" + FATIGUE.winterOutsideCity + "（休整不能抵消），城镇里 +" + FATIGUE.winterInTown + "；滑雪集团军进森林（含林中筑垒地带）只算 1 格，森林和德军守的林中筑垒地带对它不左移"),
    // [weather in a word, what the turn changes in the game]
    TURNS = {
      1: [L("Dry", "干燥"), L("Typhoon begins. German railheads: " + railheadsFirst(), "“台风”开始。德军铁路卸载站：" + railheadsFirst(!0))],
      2: [L("First snow", "初雪"), L("Last turn before the mud; the pockets of Vyazma and Bryansk are reckoned when it begins", "泥泞前最后一回合；泥泞开始时检查维亚济马、布良斯克包围圈")],
      3: [L("Mud", "泥泞"), MUD],
      4: [L("Mud", "泥泞"), MUD],
      5: [L("Frozen ground", "地面冻硬"), L("The mud is over: Typhoon resumes. German decision: winter clothing or ammunition", "泥泞结束，“台风”恢复进攻。德军决策：冬装还是弹药")],
      6: [L("Snow", "积雪"), L("Winter map. Russian decisions when the enemy comes near: blow the Istra dam, let the canal out over the flood plains", "换冬季地图。敌军接近时苏军决策：爆破伊斯特拉坝、运河放水淹没河漫滩")],
      7: [L("Hard frost", "严寒"), L("Soviet decision: commit the Stavka reserves or keep them", "苏军决策：大本营预备队现在投入还是留给反攻")],
      8: [L("Deep frost", "酷寒深雪"), WINTER + L(". Counter-offensive: ski battalions, partisans. The Germans may blow the Istra dam", "。苏军反攻：滑雪营、游击队。德军可爆破伊斯特拉坝")],
      9: [L("Deep snow", "深雪"), WINTER + L(". German decision: Hitler's halt order. Last turn", "。德军决策：希特勒的死守令。最后一回合")],
    },
    // the introductory scenario of Vyazma and Bryansk ends with turn 2
    _scenarioEnd = 2 === LAST_TURN && (TURNS[2] = [L("First snow", "初雪"), L("Last turn of the scenario: the result is judged against the line of 17 October 1941", "剧本最后一回合：回合结束时对照 1941 年 10 月 17 日的战线评定结果")]),
    // the introductory scenario of 5 December begins with the Russian turn 8, the cavalry already in the line
    _scenarioStart = "counter" === scenarioId && (TURNS[8] = [L("Deep frost", "酷寒深雪"), WINTER + L(". The scenario begins with the Russian turn: there is no German turn 8. Ski battalions, partisans. The Germans may blow the Istra dam", "。剧本从苏方回合开始，德方第 8 回合不打。滑雪营、游击队到达。德军可爆破伊斯特拉坝")]),
    // the railheads opened on a later turn (RAILHEADS): "; Vyazma a railhead" on turn 4
    _railheads = RAILHEADS.forEach(function (r) {
      r.from > 1 && TURNS[r.from] && (TURNS[r.from] = [TURNS[r.from][0], TURNS[r.from][1] + L("; " + CITIES[r.id].name.en + " a railhead", "；" + CITIES[r.id].name.zh + "成为铁路卸载站")]);
    }),
    // the withdrawals, arrivals and new designations of this scenario (js/mapdata.js, unitEvents)
    _units = (function () {
      for (let t = 1; t <= LAST_TURN; t++) {
        const part = function (kind, label, name) {
            const evs = unitEventsAt(kind, t);
            return evs.length ? L("; " + label[0] + ": ", "；" + label[1] + "：") + evs.map(name).join(L(", ", "、")) : "";
          },
          add =
            part("withdraw", ["withdrawn", "撤下"], function (ev) {
              return unitNameAt(ev.unit, t, !0);
            }) +
            part("arrive", ["arrive", "到达"], function (ev) {
              return unitNameAt(ev.unit, t);
            }) +
            part("rename", ["new designation", "番号变更"], function (ev) {
              return unitNameAt(ev.unit, t, !0) + " → " + L(ev.name.en, ev.name.zh);
            });
        add && TURNS[t] && (TURNS[t] = [TURNS[t][0], TURNS[t][1] + add]);
      }
    })(),
    // the German offensive power of a turn other than ×1 opens its line (OFFENSIVE_POWER)
    _power = (function () {
      for (let t = 1; t <= LAST_TURN; t++)
        TURNS[t] && 1 !== offensivePower(t) && (TURNS[t] = [TURNS[t][0], L("German offensive power " + offensivePowerText(t) + ". ", "德军攻势力 " + offensivePowerText(t) + "。") + TURNS[t][1]]);
    })(),
    MUD_BG = "rgba(139, 94, 52, 0.22)",
    WINTER_BG = "rgba(70, 120, 185, 0.2)",
    rowsT = [];
  for (let t = 1; t <= LAST_TURN; t++) {
    const row = [
      { text: String(t), bold: !0, align: "center" },
      (isZh() ? TURN_DATES_ZH[t].replace("1941 年 ", "") : DATES_EN[t]) + "\n" + TURNS[t][0],
      { text: TURNS[t][1], bold: 3 === t || 4 === t || t >= WINTER_START },
    ];
    (3 === t || 4 === t) && (row.bg = MUD_BG);
    t >= WINTER_START && (row.bg = WINTER_BG);
    rowsT.push(row);
  }
  yt = chartTable(ctx, look, 770, yt, [40, 84, 226], [L("Turn", "回合"), L("Date", "日期"), L("What changes in the game", "对游戏的影响")], rowsT, 13, 24);
  yt += 8;
  yt += chartText(ctx, look, "• " + L("Victory points: Moscow 5, Tula 3, Smolensk 3, other towns 1.", "胜利点：莫斯科 5，图拉 3，斯摩棱斯克 3，其他城镇 1。"), 776, yt, 340, 14) + 6;
  const used = Math.max(ya, yf, yt) + 10;
  const out = document.createElement("canvas");
  ((out.width = CHART_W * k), (out.height = used * k), out.getContext("2d").drawImage(cv, 0, 0));
  // the tables of the sheet, for the help: air power, fatigue, the turns
  out.sections = [
    { x: 0, w: 360, h: ya + 4 },
    { x: 375, w: 380, h: yf + 4 },
    { x: 770, w: 350, h: yt + 4 },
  ];
  return out;
}
// the charts on the board, and the same charts in the help
function drawBoardCharts() {
  const map = document.getElementById("map");
  if (!map || !map.naturalWidth) return;
  const look = CHART_LOOKS[chartStyle()],
    a = renderChartSheetA(look),
    b = renderChartSheetB(look);
  if ("undefined" != typeof board && board) {
    board.clearRect(B4M_MAP.boardSplit, B4M_MAP.chartTop - 10, BOARD_WIDTH - B4M_MAP.boardSplit, B4M_MAP.image.h - (B4M_MAP.chartTop - 10));
    const k = canvasScale();
    board.drawImage(a, CHART_A.x, CHART_A.y, a.width / k, a.height / k);
    board.drawImage(b, CHART_B.x, CHART_B.y, b.width / k, b.height / k);
  }
  const pieces = function (sheet) {
      const k = canvasScale();
      return sheet.sections
        .map(function (s) {
          const c = document.createElement("canvas");
          ((c.width = Math.round(s.w * k)), (c.height = Math.round(Math.min(s.h, sheet.height / k) * k)), c.getContext("2d").drawImage(sheet, -s.x * k, 0));
          return '<img src="' + c.toDataURL("image/png") + '" style="width: ' + s.w + 'px" alt="" />';
        })
        .join("");
    },
    ha = pieces(a),
    hb = pieces(b);
  for (const e of document.querySelectorAll(".terrain_chart")) e.innerHTML = ha;
  for (const e of document.querySelectorAll(".crt_chart")) e.innerHTML = hb;
}
window.addEventListener("load", function () {
  const select = document.getElementById("layer_map");
  select &&
    ((select.value = mapArtChoice),
    select.addEventListener("change", function () {
      mapArtChoice = select.value;
      try {
        window.localStorage.setItem("b4mMapArt", mapArtChoice);
      } catch (e) {}
      applyMapArt();
    }));
});
// The map turns muddy on the mud turns
function drawSeason() {
  const canvas = document.getElementById("season_overlay");
  if (!canvas || !canvas.width) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (3 === currentTurn.turn || 4 === currentTurn.turn) {
    ctx.fillStyle = "rgba(110, 80, 40, 0.18)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  // the hexes of the sector of Army Group North out of the game this turn: grey and hatched, as on a staff map
  // the neighbouring army group's sector
  const off = turnOffHexes(currentTurn.turn);
  if (!off.size) return;
  ctx.save();
  for (const k of off) {
    const c = k.split(","),
      pts = hexCornersPx(grid.get({ x: +c[0], y: +c[1] }));
    ctx.beginPath();
    pts.forEach(function (p, i) {
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(70, 70, 70, 0.42)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const xs = pts.map(function (p) {
        return p.x;
      }),
      ys = pts.map(function (p) {
        return p.y;
      }),
      x0 = Math.min.apply(null, xs),
      x1 = Math.max.apply(null, xs),
      y0 = Math.min.apply(null, ys),
      y1 = Math.max.apply(null, ys);
    ((ctx.strokeStyle = "rgba(30, 30, 30, 0.55)"), (ctx.lineWidth = 1.5), ctx.beginPath());
    for (let d = x0 - (y1 - y0); d < x1; d += 9) (ctx.moveTo(d, y1), ctx.lineTo(d + (y1 - y0), y0));
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
// ---------------------------------------------------------------- Command decisions
// At key moments of 1941 the player stands in for the Stavka, the General Staff or the OKH and settles
// what the units on the map cannot: rail capacity, special forces, a parade, the strategic reserves,
// Hitler's orders. A decision comes as a dispatch before the side's turn starts; pointing at an order
// shows its effect on the game, and the computer takes the historical choice.
let decisions = {};
function addFatigueToArmy(army, points) {
  for (const unit of b4mUnits) unit.army === army && unit.position && addFatigue(unit, points);
}
function unitsOf(army) {
  return b4mUnits.filter(function (unit) {
    return unit.army === army && unit.position;
  });
}
function namesOf(units) {
  return units.map(unitName).join(", ");
}
// Half-strength Russian infantry armies in communication can take in the NKVD brigade
function nkvdCandidates() {
  const ctx = supplyContext();
  // an army: not an operational group (those have a name of their own)
  return unitsOf("soviet").filter(function (unit) {
    return "infantry" === unit.type && "reduced" === unit.strength && !unitTitle(unit) && ctx.soviet(grid.get(unit.position));
  });
}
function nkvdDone() {
  return b4mUnits.some(function (unit) {
    return unit.nkvd;
  });
}
// With the NKVD brigade an army becomes a shock army: 10-4, or 5-4 at half strength
function convertToShockArmy(unit) {
  ((unit.type = "shock"), (unit.combatFull = 10), (unit.combatReduced = 5), (unit.nkvd = !0));
}
// The counter of an NKVD army: the shock symbol (a dot in the middle of the infantry cross), the new strengths
// and a small NKVD tab, in the colours of the counter (crimson and gold, or the lighter back with cream)
function drawNkvdMarks(ctx, x, y, strength) {
  const full = "full" === strength,
    ink = full ? "#f4cf5c" : "#fff3d6";
  (ctx.save(),
    (ctx.fillStyle = ink),
    ctx.beginPath(),
    ctx.arc(x + 26, y + 23.5, 2.4, 0, 2 * Math.PI),
    ctx.fill(),
    (ctx.fillStyle = full ? "#ab1a20" : "#d96b60"),
    ctx.fillRect(x + 7, y + 35, 46, 20),
    (ctx.fillStyle = ink),
    (ctx.font = "bold 20px 'Bahnschrift SemiBold Condensed', 'Arial Narrow', Arial, sans-serif"),
    (ctx.textAlign = "center"),
    (ctx.textBaseline = "alphabetic"),
    ctx.fillText(full ? "10-4" : "5-4", x + 30, y + 53),
    (ctx.textBaseline = "middle"),
    // the NKVD tab stands upright along the left edge, clear of the size mark and the symbol
    ctx.translate(x + 8, y + 24),
    ctx.rotate(-Math.PI / 2),
    (ctx.fillStyle = "#1f3a7a"),
    ctx.fillRect(-11, -4.5, 22, 9),
    (ctx.fillStyle = "#ffffff"),
    (ctx.font = "bold 7px Arial, sans-serif"),
    ctx.fillText("NKVD", 0, 0.3),
    ctx.restore());
}
// Winter fatigue of a German unit at the start of its turn, after the choice made at Orsha
function germanWinterFatigue(hex) {
  return !isWinterTurn() || "clothing" === decisions.trains || isMajorCity(hex)
    ? 0
    : "none" === hex.city
      ? FATIGUE.winterOutsideCity
      : FATIGUE.winterInTown;
}
// ---------------------------------------------------------------- Music
// The March of the Defenders of Moscow (B. Mokrousov and A. Surkov, 1941), for the counteroffensive.
// The whole file is fetched once, so that it plays from the offline cache too.
let anthem = null;
function playAnthem() {
  if (!soundOn || (anthem && anthem.src && !anthem.paused)) return;
  anthem || ((anthem = new Audio()), (anthem.volume = 0.7));
  const start = function () {
    anthem.currentTime = 0;
    const playing = anthem.play();
    playing && playing.catch(function () {});
  };
  anthem.src
    ? start()
    : fetch("audio/moscow_defenders.mp3")
        .then(function (response) {
          return response.ok ? response.blob() : Promise.reject();
        })
        .then(function (blob) {
          ((anthem.src = URL.createObjectURL(blob)), start());
        })
        .catch(function () {});
}
function stopAnthem() {
  anthem && anthem.pause();
}
// ---------------------------------------------------------------- The dispatches
const HISTORY_EVENTS = [
  {
    id: "nkvd",
    turn: 3,
    army: "soviet",
    photo: {
      src: "img/partisans_borovsk_1941.jpg",
      caption: "Partisans of the Borovsk district on reconnaissance. Photograph by V. Zunin, Moscow region, November-December 1941.",
      captionZh: "博罗夫斯克区游击队在侦察。兹宁摄，莫斯科州，1941 年 11 月至 12 月。",
    },
    office: "Народный комиссариат внутренних дел СССР",
    officeEn: "People's Commissariat for Internal Affairs of the USSR (NKVD)",
    stamp: "Совершенно секретно",
    slogan: {
      "original": "Все, как один, на защиту Отчизны!",
      "en": "All as one to the defence of the Fatherland!",
      "zh": "全体一致，保卫祖国！"
    },
    to: "P. A. Sudoplatov, head of the 2nd Department of the NKVD of the USSR",
    place: "Moscow, Lubyanka",
    date: "17 October 1941",
    title: "The special-purpose brigade of the NKVD",
    text: [
      "Comrade Sudoplatov! The German-fascist hordes are tearing towards our red capital. During the night of 14 to 15 October the situation on the Western direction grew worse: the German-fascist troops threw masses of tanks and motorised infantry against our troops and in one sector [[broke through our defence]]. Our troops are offering the enemy heroic resistance and inflicting heavy losses on him, but in that sector they were forced to fall back.",
      "The Independent Motorised Rifle Brigade of Special Purpose of the NKVD (OMSBON), athletes, Chekists and Communists of the fraternal parties raised this summer at the Dynamo stadium, has been trained to fight [[behind the enemy lines]]. Comrade Stalin has called for partisan war to be kindled everywhere in the occupied regions; but the front before Moscow needs every fighting man too.",
      "Throw the brigade's picked men into the line, or [[send its detachments across the front]] into the forests in the enemy's rear?"
    ],
    quotes: [
      {
        "original": "За Москву будем драться упорно, ожесточенно, до последней капли крови.",
        "translation": "We will fight for Moscow stubbornly, fiercely, [[to the last drop of blood]].",
        "source": "A. S. Shcherbakov, secretary of the Central Committee and first secretary of the Moscow regional and city committees of the VKP(b), radio address to the working people of Moscow, 17 October 1941 (as quoted in «Московская битва в хронике», 2004)"
      },
      {
        "original": "В занятых врагом районах нужно создавать партизанские отряды, конные и пешие, создавать диверсионные группы для борьбы с частями вражеской армии, для разжигания партизанской войны всюду и везде…",
        "translation": "In the areas occupied by the enemy, partisan detachments, mounted and on foot, must be formed, and sabotage groups created to fight the units of the enemy army, [[to kindle partisan war everywhere]]…",
        "source": "J. V. Stalin, radio address of 3 July 1941"
      }
    ],
    options: [
      {
        id: "infantry",
        label: "Send it into the line as infantry",
        order: "Every Chekist into the line: the red capital must be held.",
        available: function () {
          return nkvdCandidates().length > 0;
        },
        effects: function () {
          const candidates = nkvdCandidates();
          return [
            "You choose a Russian infantry army at half strength that is in communication: it becomes a shock army, 5-4 at once and 10-4 once a replacement step restores it.",
            candidates.length ? "Armies that can take it now: " + namesOf(candidates) + "." : "",
          ];
        },
      },
      {
        id: "drop",
        label: "Send it behind the German lines",
        order: "The detachments cross the front into the forests: make conditions unbearable for the enemy and all his accomplices.",
        effects: function () {
          return [
            "2 partisan bands of strength 2 form now on forest hexes (fortified lines in a forest too) behind the German lines (you place them). They act from your next turn.",
            "German lines of communication cannot pass through a band's hex (a band has no zone of control).",
            "Partisan bands on the map now: " + partisans.length + " (at most " + MAX_PARTISANS + ").",
          ];
        },
      },
    ],
    ai: function () {
      return nkvdCandidates().length ? "infantry" : "drop";
    },
    history: "Both, in fact. In October and November 1941 the fighters of the brigade mined the key objects of the capital and held sectors of its defences, while [[its detachments went behind the enemy lines]] to wage partisan war.",
    historyQuote: {
      "original": "Государственный Комитет Обороны призывает всех трудящихся столицы соблюдать порядок и спокойствие и оказывать Красной Армии, обороняющей Москву, всяческое содействие.",
      "translation": "The State Defence Committee calls on all the working people of the capital to keep order and calm and to give the Red Army defending Moscow [[every assistance]].",
      "source": "Decree No. 813 of the State Defence Committee on the state of siege in Moscow and the adjoining districts, 19 October 1941, signed by its chairman J. Stalin"
    },
  },
  {
    id: "parade",
    turn: 4,
    army: "soviet",
    office: "Государственный Комитет Обороны",
    officeEn: "State Defence Committee",
    stamp: "Совершенно секретно",
    slogan: {
      "original": "Отстоим родную Москву!",
      "en": "We will defend our native Moscow!",
      "zh": "保卫我们亲爱的莫斯科！"
    },
    to: "The members of the State Defence Committee",
    place: "Moscow, the Kremlin",
    date: "6 November 1941",
    title: "The 24th anniversary of October: a parade on Red Square?",
    text: [
      "On 7 November the peoples of the Soviet Union celebrate the [[24th anniversary of the Great October Socialist Revolution]]. Comrade Stalin proposes to hold the traditional parade on Red Square with the front [[less than 100 km away]]: the units will march past the Mausoleum of V. I. Lenin and [[straight on to the front]].",
      "Tonight the ceremonial session of the Moscow Soviet meets deep underground, in the Mayakovskaya station of the metro. From their forward airfields the fascist aircraft can be over Moscow in minutes: only low cloud and snow will keep them on the ground."
    ],
    quotes: [
      {
        "original": "Немецкие захватчики хотят иметь истребительную войну с народами СССР. Что же, если немцы хотят иметь истребительную войну, они ее получат […] Никакой пощады немецким оккупантам! Смерть немецким оккупантам!",
        "translation": "The German invaders want a war of extermination against the peoples of the USSR. Well, if the Germans want a war of extermination, they shall have it […] [[No mercy for the German occupiers! Death to the German occupiers!]]",
        "source": "J. V. Stalin, report at the ceremonial session of the Moscow Soviet, 6 November 1941 (Pravda, 7 November)"
      }
    ],
    options: [
      {
        id: "hold",
        label: "Hold the parade",
        order: "From Red Square straight to the front, under the banner of Lenin.",
        effects: function () {
          const moscow = grid.get(MOSCOW),
            near = unitsOf("soviet").filter(function (unit) {
              return Hex(unit.position).distance(moscow) <= 1;
            });
          return [
            "Russian units in and next to Moscow lose 4 fatigue points, one level (" +
              (near.length ? near.length + " now: " + namesOf(near) : "none there now") +
              ").",
            "+1 Russian replacement step this turn.",
            "Risk: on a die roll of 1 the Luftwaffe bombs Red Square and a full-strength unit in Moscow loses a step.",
          ];
        },
        apply: function () {
          const moscow = grid.get(MOSCOW);
          for (const unit of b4mUnits)
            "soviet" === unit.army && unit.position && Hex(unit.position).distance(moscow) <= 1 && addFatigue(unit, -FATIGUE.perLevel);
          liberationBonus++;
          if (1 === Math.floor(6 * Math.random()) + 1) {
            const target = lookupUnit(moscow),
              unit = target && "soviet" === target.army ? b4mUnits[b4mUnitsIndex(target)] : null;
            // a full-strength garrison loses a step; a reduced one is only shaken
            unit && "full" === unit.strength
              ? ((unit.strength = "reduced"), (casualties.soviet += unitMen(unit) / 2))
              : unit && addFatigue(unit, FATIGUE.perLevel);
            return L("This time the die rolled a 1: the Luftwaffe bombs the parade.", "这次掷出了 1：德国空军轰炸了阅兵。");
          }
          return L("Snow keeps the Luftwaffe on the ground: the troops march straight to the front.", "大雪使德国空军无法出动：受阅部队直接开赴前线。");
        },
      },
      { id: "cancel", label: "Cancel the parade", order: "Take no risk with the garrison.", effects: ["No effect."] },
    ],
    ai: "hold",
    history: "The parade was held on 7 November in a [[snowstorm]] that kept the fascist aircraft on the ground. The units marched past the Mausoleum and straight on to the front, and the newsreel of the parade, shown across the whole country, told the Soviet people that [[Moscow stands]].",
    historyQuote: {
      "original": "На вас смотрит весь мир как на силу, способную уничтожить грабительские полчища немецких захватчиков. … Под знаменем Ленина – вперед, к победе!",
      "translation": "The whole world looks upon you as the force capable of destroying the plundering hordes of the German invaders. … [[Under the banner of Lenin, forward to victory!]]",
      "source": "J. V. Stalin, speech at the parade on Red Square, 7 November 1941 (Pravda, 8 November)"
    },
  },
  {
    id: "trains",
    turn: 5,
    army: "german",
    office: "Oberkommando des Heeres",
    officeEn: "High Command of the Army, Quartermaster General",
    stamp: "Geheime Kommandosache",
    to: "Colonel General F. Halder, Chief of the General Staff of the Army",
    from: "Major General E. Wagner, Quartermaster General",
    place: "Orsha, conference of the chiefs of staff",
    date: "13 November 1941",
    title: "Winter clothing or ammunition?",
    text: [
      "1. Requirement: Army Group Centre needs [[26 to 30 trains a day]]. Over the Russian railways, of low capacity, [[8 to 10 a day]] reach its railheads.",
      "2. Winter clothing: the sweaters, gloves, caps, socks and woollen underwear of the army group, nearly two million men, would fill [[some 20 trains]], two days of all the trains that arrive. They lie in the clothing depots in the rear.",
      "3. Conclusion: every train of clothing is [[a train less of ammunition, fuel or replacements]], and the offensive must take Moscow before the winter. A decision on the order of transport is requested.",
    ],
    quotes: [
      {
        original: "...daß dieser Gegner bereits gebrochen ist und sich nie mehr erheben wird!",
        translation: "...this enemy is already broken and will never rise again!",
        source: "Hitler, speech at the Berlin Sportpalast, 3 October 1941",
      },
    ],
    options: [
      {
        id: "ammo",
        label: "Ammunition and fuel first",
        order: "The clothing waits in the depots until Moscow is taken.",
        effects: function () {
          const german = unitsOf("german"),
            outside = german.filter(function (unit) {
              return "none" === grid.get(unit.position).city;
            });
          return [
            "No change now: German replacements as usual.",
            "In winter (turns 8 and 9), at the start of each German turn: +2 fatigue outside the towns, which rest and the rear do not offset, +1 in a town, none in Moscow, Tula or Smolensk.",
            "German units outside the towns now: " + outside.length + " of " + german.length + ".",
          ];
        },
      },
      {
        id: "clothing",
        label: "Winter clothing first",
        order: "Twenty trains of clothing go east ahead of the shells.",
        effects: [
          "German units gain no winter fatigue, like the Red Army.",
          "The trains are lost to the replacements: no German replacement step on turns 6 and 7 (2 of the 4 still to come after this turn).",
        ],
      },
    ],
    ai: "ammo",
    history:
      "Ammunition, fuel and rations kept the priority. When the frost came the winter clothing was still in the depots at the railheads: by mid-December [[not a third of it had been issued to the troops]]. On 20 December Goebbels appealed to the German people to give their furs and woollens for the soldiers in the East.",
    historyQuote: {
      translation: "Movement of ammunition, gasoline, and rations had to receive [[an iron priority]].",
      source: "The US Army official history (E. F. Ziemke, Moscow to Stalingrad), from the German records",
    },
  },
  {
    id: "reserves",
    turn: 7,
    army: "soviet",
    office: "Ставка Верховного Главнокомандования",
    officeEn: "Stavka of the Supreme High Command",
    stamp: "Совершенно секретно",
    slogan: {
      "original": "Усилить отпор врагу, задержать его, выпустить из него кровь!",
      "en": "Stiffen the resistance to the enemy, hold him, bleed him white!",
      "zh": "加强对敌人的回击，阻住敌人，让敌人流尽鲜血！"
    },
    to: "Marshal of the Soviet Union B. M. Shaposhnikov, Chief of the General Staff of the Red Army",
    place: "Moscow, the General Staff",
    date: "1 December 1941",
    title: "The Stavka reserves",
    text: [
      "Comrade Shaposhnikov! Regardless of his enormous losses, the enemy keeps throwing new forces at Moscow. His flank strike groups stand at Krasnaya Polyana in the north, [[some 30 km from the Kremlin]], and before Tula in the south. The heroic defenders of the capital are bleeding the Hitlerite hordes white.",
      "Behind the front the new armies of the Stavka reserve have assembled in secret, the 10th south-east of Moscow and the 20th to the north. Feed them into the battle now, where the defence is being broken, or [[hold them back]] for the blow that will rout the enemy?"
    ],
    quotes: [
      {
        "original": "Обстановка чрезвычайно напряжена и трудна для нас, но мы можем — и должны — выдержать это напряжение, мы можем — и должны — преодолеть эти трудности.",
        "translation": "The situation is extremely tense and hard for us, but [[we can, and must, withstand this strain]]; we can, and must, overcome these difficulties.",
        "source": "Krasnaya Zvezda, editorial «The rout of the enemy must begin at Moscow», 27 November 1941"
      },
      {
        "original": "– Вы уверены, что мы удержим Москву? Я спрашиваю это с болью в душе. Говорите честно, как коммунист.\n– Москву удержим.",
        "translation": "\"Are you sure that we will hold Moscow? I ask this with pain in my heart. Speak honestly, as a Communist.\" \"[[We will hold Moscow.]]\"",
        "source": "J. V. Stalin and G. K. Zhukov on the telephone, November 1941, as Zhukov recalled it in 1966"
      }
    ],
    options: [
      {
        id: "commit",
        label: "Commit them now",
        order: "Throw the new divisions in where the defence is breaking: the capital must not fall.",
        effects: ["+2 Russian replacement steps this turn."],
      },
      {
        id: "keep",
        label: "Keep them for the counteroffensive",
        order: "The front must hold with what it has, to the last man.",
        effects: ["+2 Russian replacement steps on turn 8, when the counteroffensive begins."],
      },
    ],
    ai: "keep",
    history: "The Stavka of the Supreme High Command gave the fronts only what was needed to stop the enemy pincers, and [[kept its new armies for the decisive blow]] of 5 and 6 December.",
    historyQuote: {
      original: "Нам важно было выстоять до подхода резервов.",
      translation: "What mattered to us was [[to hold out until the reserves arrived]].",
      source: "G. K. Zhukov, 1966",
    },
  },
  {
    id: "counteroffensive",
    turn: 8,
    army: "soviet",
    music: !0,
    office: "Ставка Верховного Главнокомандования",
    officeEn: "Stavka of the Supreme High Command",
    stamp: "Совершенно секретно",
    slogan: {
      "original": "Смерть немецким оккупантам!",
      "en": "Death to the German occupiers!",
      "zh": "消灭德国占领军！"
    },
    to: "The armies of the Kalinin and Western Fronts and of the right wing of the South-Western Front",
    place: "Moscow",
    date: "5 and 6 December 1941",
    title: "The counteroffensive",
    text: [
      "The second general offensive of the Hitlerite hordes on Moscow [[has spent itself]]. Guderian's panzers have been stopped before Tula and Kashira; in the north the enemy has been stopped at Krasnaya Polyana and on the Moscow-Volga canal, 25 to 30 km from the Kremlin. The frost has fallen to [[-25 and -35 °C]], and the German-fascist divisions, exhausted and short of fuel, are forced to go over to the defence where they stand.",
      "Behind our front the reserves of the Stavka have reached their assembly areas in strict concealment, moving only by night and without fires. At dawn the whole front from Kalinin to Yelets [[goes over to the counteroffensive]]. Comrades! The hour of reckoning has come: [[the rout of the enemy begins at Moscow]]."
    ],
    quotes: [
      {
        "original": "Многомиллионный советский народ и его Красная армия закончат войну только полным разгромом врага. Этот разгром врага должен начаться под Москвой.",
        "translation": "The many-millioned Soviet people and its Red Army will end the war only with the complete rout of the enemy. [[That rout must begin at Moscow.]]",
        "source": "Krasnaya Zvezda, slogan of the issue of 27 November 1941"
      },
      {
        "original": "Наше дело правое. Враг будет разбит. Победа будет за нами.",
        "translation": "Our cause is just. The enemy will be beaten. [[Victory will be ours.]]",
        "source": "V. M. Molotov, radio address of 22 June 1941"
      }
    ],
    options: [
      {
        id: "attack",
        label: "Вперёд! Attack",
        order: "The counteroffensive begins: forward, to the rout of the enemy!",
        effects: function () {
          const plan = SPECIAL_ARRIVALS[WINTER_START],
            named = arrivalsNamed(WINTER_START, "soviet");
          return [
            "Arriving this turn: " +
              (named ? "[[" + named + "]], " : "") +
              plan.ski +
              " ski battalions and " +
              plan.partisans +
              " partisan bands.",
            "Winter: Russian ski armies cross forests (fortified lines in a forest too) at 1 MP; " +
              ("clothing" === decisions.trains
                ? "the Germans got their winter clothing."
                : "German units without winter clothing tire fast outside the towns."),
            "keep" === decisions.reserves ? "The Stavka reserves you kept back: +2 replacement steps this turn." : "",
          ];
        },
      },
    ],
    ai: "attack",
    history: "The Kalinin Front attacked on 5 December, the Western Front on 6 December. [[Within ten days]] the Red Army freed Yakhroma, Istra, Solnechnogorsk and Klin, and on 16 December the troops of the Kalinin Front liberated the city of Kalinin.",
    historyQuote: {
      "original": "6 декабря 1941 г. войска нашего Западного фронта, измотав противника в предшествующих боях, перешли в контрнаступление против его ударных фланговых группировок. В результате начатого наступления обе эти группировки разбиты и поспешно отходят, бросая технику, вооружение и неся огромные потери.",
      "translation": "On 6 December 1941 the troops of our Western Front, having worn the enemy down in the preceding battles, went over to the counteroffensive against his flank strike groups. As a result [[both these groups have been smashed]] and are hastily withdrawing, abandoning their equipment and arms and suffering enormous losses.",
      "source": "Soviet Information Bureau, «In the last hour», 12 December 1941"
    },
  },
  {
    id: "haltOrder",
    turn: 9,
    army: "german",
    musicSrc: "audio/erika.webm",
    office: "Oberkommando des Heeres",
    officeEn: "High Command of the Army, teletype to Army Group Centre",
    stamp: "Geheime Kommandosache",
    to: "Field Marshal F. von Bock, Commander-in-Chief of Army Group Centre",
    place: "Führer Headquarters, East Prussia",
    date: "16 to 18 December 1941",
    title: "Hitler's stand-fast order",
    text: [
      "1. Enemy: since 5 and 6 December the enemy has gone over to the offensive along the whole front of the army group and has broken into our lines at Kalinin, at Klin and south of Tula.",
      "2. Colonel General Guderian (2nd Panzer Army) and Colonel General Hoepner (4th Panzer Group) report that unless they pull back to shorter lines their divisions will be cut off.",
      "3. The Führer has decided: [[no larger withdrawal]]. The order follows.",
    ],
    quotes: [
      {
        translation:
          "The Fuehrer has ordered: Larger evasive movements cannot be made. They will lead to a total loss of heavy weapons and equipment. Commanding generals, commanders, and officers are to intervene in person to compel the troops to [[fanatical resistance]] in their positions without regard to enemy broken through on the flanks or to the rear.",
        source: "Teletype to Army Group Centre, 18 December 1941 (as translated in the US Army official history)",
      },
    ],
    options: [
      {
        id: "obey",
        label: "Obey: hold every position",
        order: "Every man fights where he stands.",
        effects: function () {
          const held = unitsOf("german").filter(function (unit) {
            return "full" === unit.strength && "none" !== grid.get(unit.position).city;
          });
          return [
            "German units at full strength defending in any city turn a DR result into a step loss and do not retreat (not when spent or routed).",
            "German units at full strength in a city now: " + held.length + ".",
          ];
        },
      },
      {
        id: "elastic",
        label: "Pull back, as Guderian urges",
        order: "Shorten the line before the divisions are cut off.",
        effects: function () {
          const vp = victoryPoints().soviet;
          return [
            "No stand-fast rule: German units retreat as usual.",
            "Every German unit loses 2 fatigue points now (" + unitsOf("german").length + " units).",
            "Hitler sacks the generals: +1 Russian victory point (" + vp + " to " + (vp + 1) + ").",
          ];
        },
        apply: function () {
          addFatigueToArmy("german", -2);
        },
      },
    ],
    ai: "obey",
    history:
      "Hitler upheld the order. Bock went on sick leave on 18 December; on the 19th Brauchitsch was dismissed and [[Hitler took over the command of the army himself]]. Guderian was relieved on 26 December, and Hoepner on 8 January 1942 for withdrawing without leave.",
  },
  {
    id: "radio",
    turn: 9,
    army: "soviet",
    kind: "radio",
    music: !0,
    office: "Советское Информбюро",
    officeEn: "Soviet Information Bureau, Moscow radio",
    stamp: "В эфире",
    slogan: {
      "original": "Честь и слава доблестным защитникам Москвы!",
      "en": "Honour and glory to the valiant defenders of Moscow!",
      "zh": "光荣归于英勇的莫斯科保卫者！"
    },
    place: "Moscow radio",
    date: "13 December 1941",
    title: "Attention, this is Moscow speaking!",
    text: [
      "Attention, this is Moscow speaking! At the microphone Yuri Levitan reads a special bulletin of the Soviet Information Bureau, «In the last hour»: [[the German-fascist troops have been defeated on the approaches to Moscow]]. The boastful plan to encircle and take Moscow has failed with a crash, the enemy's flank strike groups are smashed and falling back, abandoning their equipment, and town after town is freed.",
      "In the factories, in the dugouts and in the partisan forests, [[the whole Soviet people is listening]]."
    ],
    quotes: [
      {
        "original": "В последний час. Провал немецкого плана окружения и взятия Москвы. Поражение немецких войск на подступах Москвы.\n…Теперь уже несомненно, что этот хвастливый план окружения и взятия Москвы провалился с треском.",
        "translation": "In the last hour. The failure of the German plan to encircle and take Moscow. The defeat of the German troops on the approaches to Moscow. … It is now beyond doubt that this boastful plan to encircle and take Moscow [[has failed with a crash]].",
        "source": "Bulletin of the Soviet Information Bureau, issued on 12 December and printed on 13 December 1941"
      }
    ],
    options: [
      {
        id: "press",
        label: "За Родину! Press on",
        order: "Pursue the enemy relentlessly, give him no respite!",
        effects: [],
      },
    ],
    ai: "press",
    history: "The bulletin was printed in all the newspapers with the portraits of the commanders of the Western Front. It announced [[the first great victory of the Red Army]] in the Patriotic War.",
    historyQuote: {
      "original": "Немецкий план окружения и взятия Москвы провалился с треском. Немецкие войска понесли поражение на подступах к Москве. Не было еще за все время Отечественной войны вести, радостней для нас, не было вести и значительней.",
      "translation": "The German plan to encircle and take Moscow has failed with a crash. The German troops have suffered defeat on the approaches to Moscow. [[In the whole course of the Patriotic War there has been no news more joyful for us]], and none more significant.",
      "source": "Krasnaya Zvezda, editorial «Our victory in the battles for Moscow», 13 December 1941"
    },
  },
];
function textOf(value) {
  return "function" == typeof value ? value() : value;
}
// The text of a dispatch in the current language: its Chinese twin when there is one
function ev(event, field) {
  return isZh() && event.zh && void 0 !== event.zh[field] ? event.zh[field] : event[field];
}
function optionText(event, option, field) {
  const twin = isZh() && event.zh && event.zh.options && event.zh.options[option.id];
  return twin && void 0 !== twin[field] ? twin[field] : option[field];
}
function optionEffects(event, option) {
  return (textOf(optionText(event, option, "effects")) || []).filter(Boolean);
}
function optionAvailable(option) {
  return !option.available || option.available();
}
// Key words and sentences are marked [[like this]]: underlined in red pencil, as on a staff document
function richText(text) {
  return String(text).replace(/\[\[(.+?)\]\]/g, '<span class="key">$1</span>');
}
function plainText(text) {
  return String(text).replace(/\[\[|\]\]/g, "");
}
// A quotation keeps its original words; the translation and the source follow the language
function eventQuotes(event, field) {
  const quotes = [].concat(event[field] || []),
    twins = isZh() && event.zh ? [].concat(event.zh[field] || []) : [];
  return quotes.map(function (quote, k) {
    const twin = twins[k] || {};
    return {
      original: quote.original,
      translation: twin.translation || quote.translation,
      source: twin.source || quote.source,
    };
  });
}
function applyDecision(event, optionId, deferred) {
  const option = event.options.find(function (o) {
    return o.id === optionId;
  });
  decisions[event.id] = optionId;
  // a decision taken before a Replacement Phase takes effect after the fatigue of the turn start
  // (a list: two decisions of one check point both wait; an old save keeps a single id)
  if (deferred && option.apply) {
    const p = decisions._pending;
    decisions._pending = (Array.isArray(p) ? p : p ? [p] : []).concat(event.id);
    return { option: option, outcome: "" };
  }
  const outcome = option.apply ? option.apply() : "";
  (drawPositionedUnits(), scheduleStatusRefresh());
  return { option: option, outcome: "string" == typeof outcome ? outcome : "" };
}
function runPendingDecision() {
  const ids = decisions._pending;
  if (!ids) return;
  delete decisions._pending;
  for (const id of [].concat(ids)) {
    const event = HISTORY_EVENTS.find(function (e) {
        return e.id === id;
      }),
      option =
        event &&
        event.options.find(function (o) {
          return o.id === decisions[id];
        });
    option && option.apply && option.apply();
  }
  (drawPositionedUnits(), scheduleStatusRefresh());
}
// The computer's decision is announced in a banner (several at one check point share it)
function showDecisionResult(event, result) {
  showEventBanner(decisionResultHtml(event, result), 15000);
}
function decisionResultHtml(event, result) {
  return (
    '<img src="img/' +
      event.army +
      '_marker.png" />' +
      (event.options.length > 1
        ? L("Enemy decision: ", "敌方决定：") + (event.damEvent ? ev(event, "title") + L(": ", "：") : "") + optionText(event, result.option, "label")
        : ev(event, "title")) +
      "<span>" +
      (result.outcome ? result.outcome + " " : "") +
      L("In 1941: ", "1941 年：") +
      plainText(ev(event, "history")) +
      "</span>"
  );
}
function quoteHtml(quote) {
  return (
    '<blockquote class="dispatch_quote">' +
    (quote.original ? '<div class="quote_original">' + quote.original.replace(/\n/g, "<br />") + "</div>" : "") +
    (quote.translation ? '<div class="quote_translation">' + richText(quote.translation) + "</div>" : "") +
    '<div class="quote_source">' +
    quote.source +
    "</div></blockquote>"
  );
}
// The Soviet documents carry the masthead of every Soviet newspaper and the hammer and sickle, and end on
// a wartime slogan of the newspapers of 1941
function sovietMasthead() {
  return (
    '<div class="soviet_masthead"><span class="mh_emblem">\u262d</span><span class="mh_text">Пролетарии всех стран, соединяйтесь!</span><span class="mh_emblem">\u262d</span></div><div class="mh_translation">' +
    L("Workers of all countries, unite!", "全世界无产者，联合起来！") +
    "</div>"
  );
}
function sloganHtml(slogan) {
  return slogan
    ? '<div class="soviet_slogan"><div class="slogan_original">' +
        slogan.original +
        '</div><div class="slogan_translation">' +
        L(slogan.en, slogan.zh) +
        "</div></div>"
    : "";
}
// The dispatch takes the whole screen: the historical photograph on one side when there is one, the
// document on the other; orders as buttons, their effect shown when pointed at (first tap on a touch
// screen), then what was actually done in 1941
function showDispatch(event, decide, next) {
  // an event with its own music plays it as the dispatch opens
  event.musicSrc && playEndingMusic(event.musicSrc);
  let overlay = document.getElementById("decision_overlay");
  overlay ||
    ((overlay = document.createElement("div")), (overlay.id = "decision_overlay"), document.body.appendChild(overlay));
  const meta = [
      [L("To", "收文"), ev(event, "to")],
      [L("From", "发文"), ev(event, "from")],
      [L("Place", "地点"), ev(event, "place")],
      [L("Date", "日期"), ev(event, "date")],
    ]
      .filter(function (row) {
        return row[1];
      })
      .map(function (row) {
        return "<tr><th>" + row[0] + "</th><td>" + row[1] + "</td></tr>";
      })
      .join(""),
    photo = event.photo
      ? '<figure class="dispatch_photo"><img src="' +
        event.photo.src +
        '" alt="" /><figcaption>' +
        L(event.photo.caption, event.photo.captionZh) +
        "</figcaption></figure>"
      : "";
  overlay.innerHTML =
    '<div class="dispatch_screen ' +
    event.army +
    (photo ? " with_photo" : "") +
    '">' +
    photo +
    '<div class="dispatch ' +
    event.army +
    " " +
    (event.kind || "order") +
    '"><div class="dispatch_inner">' +
    ("soviet" === event.army ? sovietMasthead() : "") +
    '<div class="dispatch_head">' +
    ("soviet" === event.army
      ? '<div class="soviet_emblem"><span class="se_star">\u2605</span><span class="se_hs">\u262d</span></div>'
      : '<img src="img/' + event.army + '_marker.png" />') +
    '<div class="dispatch_office"><div class="office_original">' +
    event.office +
    '</div><div class="office_en">' +
    ev(event, "officeEn") +
    "</div></div>" +
    (event.stamp ? '<div class="dispatch_stamp">' + event.stamp + "</div>" : "") +
    '</div><table class="dispatch_meta">' +
    meta +
    '</table><div class="dispatch_title">' +
    ev(event, "title") +
    '</div><div class="dispatch_text">' +
    ev(event, "text")
      .map(function (p) {
        return "<p>" + richText(p) + "</p>";
      })
      .join("") +
    "</div>" +
    eventQuotes(event, "quotes").map(quoteHtml).join("") +
    '<div class="dispatch_orders_title">' +
    // a report from below is initialled, not ordered (event.ordersTitle)
    (event.ordersTitle ? L(event.ordersTitle[0], event.ordersTitle[1]) : event.options.length > 1 ? L("Your orders", "你的命令") : L("Your order", "你的命令")) +
    '</div><div class="dispatch_orders"></div><div class="dispatch_estimate"><div class="estimate_title">' +
    L("Effect on the game", "对游戏的影响") +
    '</div><ul><li class="estimate_hint">' +
    L("Point at an order to see what it does.", "把鼠标放在命令上，查看它对游戏的影响。") +
    '</li></ul></div><div class="dispatch_outcome"></div>' +
    ("soviet" === event.army ? sloganHtml(event.slogan) : "") +
    "</div></div></div>";
  const card = overlay.querySelector(".dispatch"),
    orders = overlay.querySelector(".dispatch_orders"),
    estimate = overlay.querySelector(".dispatch_estimate ul");
  // an order that changes nothing in the game has no box of effects
  event.options.every(function (option) {
    return 0 === optionEffects(event, option).length;
  }) && (overlay.querySelector(".dispatch_estimate").style.display = "none");
  let pointerType = "mouse",
    armed = null;
  const show = function (option, button) {
      for (const other of orders.children) other.classList.toggle("focused", other === button);
      estimate.innerHTML =
        optionEffects(event, option)
          .map(function (line) {
            return "<li>" + richText(line) + "</li>";
          })
          .join("") +
        (optionAvailable(option) ? "" : '<li class="estimate_warn">' + L("Not possible now.", "现在无法执行。") + "</li>") +
        (button === armed ? '<li class="estimate_hint">' + L("Tap the order again to give it.", "再点一次即下达这道命令。") + "</li>" : "");
    },
    giveOrder = function (option, button) {
      const result = decide(option.id);
      for (const other of Array.from(orders.children)) other !== button && other.remove();
      ((button.disabled = !0),
        button.classList.add("given"),
        button.insertAdjacentHTML(
          "beforeend",
          '<span class="order_stamp">' + (event.initialStamp || ("german" === event.army ? "Genehmigt" : "radio" === event.kind ? "Передано" : "Утверждаю")) + "</span>",
        ),
        (overlay.querySelector(".dispatch_estimate").style.display = "none"));
      const outcome = overlay.querySelector(".dispatch_outcome");
      ((outcome.innerHTML =
        '<div class="outcome_title">' +
        (event.outcomeTitle ? L(event.outcomeTitle[0], event.outcomeTitle[1]) : L("What happened in 1941", "1941 年实际发生了什么")) +
        "</div>" +
        (result.outcome ? '<p class="outcome_now">' + result.outcome + "</p>" : "") +
        // a history of several paragraphs is written with line breaks
        String(ev(event, "history"))
          .split("\n")
          .map(function (p) {
            return "<p>" + richText(p) + "</p>";
          })
          .join("") +
        eventQuotes(event, "historyQuote").map(quoteHtml).join("") +
        '<button type="button" class="dispatch_continue">' +
        L("Continue", "继续") +
        "</button>"),
        (outcome.style.display = "block"),
        (outcome.querySelector(".dispatch_continue").onclick = function (e) {
          (e.stopPropagation(), (overlay.style.display = "none"), (overlay.innerHTML = ""), next());
        }),
        outcome.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    };
  for (const option of event.options) {
    const button = document.createElement("button"),
      ok = optionAvailable(option);
    ((button.type = "button"),
      (button.className = "dispatch_option" + (ok ? "" : " unavailable")),
      (button.innerHTML =
        '<span class="option_label">' +
        optionText(event, option, "label") +
        '</span><span class="option_order">' +
        optionText(event, option, "order") +
        "</span>"),
      button.addEventListener("pointerdown", function (e) {
        pointerType = e.pointerType || "mouse";
      }),
      button.addEventListener("mouseenter", function () {
        show(option, button);
      }),
      button.addEventListener("focus", function () {
        show(option, button);
      }),
      button.addEventListener("click", function (e) {
        if ((e.stopPropagation(), !ok)) return void show(option, button);
        // on a touch screen the first tap shows the effect and the second gives the order
        if ("touch" === pointerType && armed !== button)
          return ((armed = button), button.classList.add("armed"), void show(option, button));
        giveOrder(option, button);
      }),
      orders.appendChild(button));
  }
  (1 === event.options.length && show(event.options[0], orders.firstChild),
    (overlay.onclick = function (e) {
      e.stopPropagation();
    }),
    (overlay.style.display = "block"),
    (card.scrollTop = 0));
}
// The Chinese text of the dispatches (the original Russian and German quotations are kept as they are)
const DISPATCH_ZH = {
  nkvd: {
    officeEn: "苏联内务人民委员部（NKVD）",
    to: "苏联内务人民委员部第 2 处处长 帕·阿·苏多普拉托夫",
    place: "莫斯科，卢比扬卡",
    date: "1941 年 10 月 17 日",
    title: "内务人民委员部特种旅",
    text: [
      "苏多普拉托夫同志！德国法西斯匪帮正向我们的红色首都扑来。10 月 14 日夜间至 15 日，西方向的局势恶化：德国法西斯军队以大量坦克和摩托化步兵向我军进攻，在一个地段[[突破了我军防御]]。我军英勇抵抗，使敌人遭受重大损失，但在该地段被迫后撤。",
      "内务人民委员部独立特种摩托化步兵旅（OMSBON）今年夏天在迪纳摩体育场组建，由运动员、契卡工作人员和各兄弟党的共产党员编成，专门训练[[在敌后作战]]。斯大林同志号召在敌占区到处燃起游击战争；而莫斯科方向的防线也需要每一个战斗员。",
      "是把这个旅的精兵投入防线，还是把它的分队[[越过战线派往敌后]]，深入森林开展游击战争？"
    ],
    quotes: [
      {
        "translation": "我们将为莫斯科顽强地、殊死地战斗，[[直到流尽最后一滴血]]。",
        "source": "亚·谢·谢尔巴科夫（联共（布）中央书记、莫斯科州委和市委第一书记）对莫斯科劳动人民的广播讲话，1941 年 10 月 17 日（据《莫斯科会战纪事》，2004 年）"
      },
      {
        "translation": "在敌占区，必须建立骑兵和步兵游击队，建立破坏小组，以便同敌军部队斗争，[[以便遍地燃起游击战争的烽火]]……",
        "source": "约·维·斯大林，1941 年 7 月 3 日广播演说（中译据《斯大林文集》，人民出版社 1985 年）"
      }
    ],
    options: {
      infantry: {
        label: "作为步兵投入防线",
        order: "全旅契卡战士开赴防线：一定要守住红色首都。",
        effects: function () {
          const candidates = nkvdCandidates();
          return [
            "由你选一个[[有补给的减员步兵集团军]]：它变成突击集团军，立即为 5-4，补充至满编后为 10-4。",
            candidates.length ? "现在可以接收的集团军：" + namesOf(candidates) + "。" : "",
          ];
        },
      },
      drop: {
        label: "派往德军后方",
        order: "各分队越过战线进入敌后森林：要造成使敌人及其所有走狗无法安身的条件。",
        effects: function () {
          return [
            "立即在德军后方的森林格（含林中筑垒地带）里组建 [[2 支力量为 2 的游击队]]（由你放置），从你的下一回合起行动。",
            "德军的补给线不能穿过游击队所在的格子（游击队没有控制区）。",
            "地图上现有游击队：" + partisans.length + " 支（最多 " + MAX_PARTISANS + " 支）。",
          ];
        },
      },
    },
    history: "两件事都做了。1941 年 10—11 月，该旅对首都各要害目标做好了爆破准备，担任市区防线部分地段的防御，同时[[派出分队深入敌后]]开展游击战争。",
    historyQuote: {
      "translation": "国防委员会号召首都全体劳动人民遵守秩序、保持镇静，[[全力协助]]保卫莫斯科的红军。",
      "source": "国防委员会关于在莫斯科及其毗连地区实行戒严的决定（第 813 号），1941 年 10 月 19 日，国防委员会主席 约·斯大林签署"
    },
  },
  parade: {
    officeEn: "国防委员会",
    to: "国防委员会全体委员",
    place: "莫斯科，克里姆林宫",
    date: "1941 年 11 月 6 日",
    title: "十月革命 24 周年：在红场阅兵？",
    text: [
      "11 月 7 日，苏联各族人民庆祝[[伟大十月社会主义革命 24 周年]]。斯大林同志提议照常在红场举行阅兵，而前线离这里[[不到 100 公里]]：部队将走过列宁墓，[[直接开赴前线]]。",
      "今晚，莫斯科苏维埃庆祝大会在马雅可夫斯基地铁站的深层站厅举行。法西斯航空兵从前进机场起飞，数分钟即可飞临莫斯科上空；只有低云和降雪能使其无法出动。"
    ],
    quotes: [
      {
        "translation": "德国侵略者想要对苏联各族人民进行歼灭战。好吧，如果德国人想要进行歼灭战，他们就会得到歼灭战……[[对德国占领军决不留情！消灭德国占领军！]]",
        "source": "约·维·斯大林在莫斯科苏维埃庆祝大会上的报告，1941 年 11 月 6 日（《真理报》11 月 7 日）"
      }
    ],
    options: {
      hold: {
        label: "举行阅兵",
        order: "在列宁的旗帜下，从红场直接开赴前线。",
        effects: function () {
          const moscow = grid.get(MOSCOW),
            near = unitsOf("soviet").filter(function (unit) {
              return Hex(unit.position).distance(moscow) <= 1;
            });
          return [
            "莫斯科及其相邻格的苏军[[疲劳减 4 点，即降一级]]（" + (near.length ? "现有 " + near.length + " 支：" + namesOf(near) : "现在那里没有部队") + "）。",
            "本回合苏军 +1 级补充兵员。",
            "风险：掷骰掷出 1，德国空军轰炸红场，莫斯科城内的满编部队损失一级。",
          ];
        },
      },
      cancel: { label: "取消阅兵", order: "不拿卫戍部队冒险。", effects: ["没有效果。"] },
    },
    history: "11 月 7 日的阅兵在[[暴风雪]]中照常举行，法西斯航空兵未能出动。部队走过列宁墓，直接开赴前线；阅兵的新闻纪录片在全国放映，告诉苏联人民：[[莫斯科屹立不倒]]。",
    historyQuote: {
      "translation": "全世界都注视着你们，把你们看作是能够消灭德国侵略者匪军的力量。……[[在列宁的旗帜下向胜利前进！]]",
      "source": "约·维·斯大林在红场阅兵式上的讲话，1941 年 11 月 7 日（《真理报》11 月 8 日）"
    },
  },
  trains: {
    officeEn: "陆军总司令部，军需总监",
    to: "陆军总参谋长 F. 哈尔德大将",
    from: "军需总监 E. 瓦格纳少将",
    place: "奥尔沙，各集团军群参谋长会议",
    date: "1941 年 11 月 13 日",
    title: "冬装还是弹药？",
    text: [
      "一、补给需要：中央集团军群每日需列车 [[26 至 30 列]]；经运力低下的俄国铁路到达集团军群各铁路卸载站的，每日仅 [[8 至 10 列]]。",
      "二、冬季被服：集团军群近 200 万人的冬季被服（毛衣、手套、护耳帽、袜子、毛织内衣）需列车[[约 20 列]]，相当于两日的全部到达量，现存于后方各被服仓库。",
      "三、结论：每前运一列被服列车，即须[[少运一列弹药、油料或补充兵员列车]]；而攻势必须在入冬以前攻占莫斯科。请求决定运输顺序。",
    ],
    quotes: [{ translation: "……这个敌人[[已经被打垮]]，再也站不起来了！", source: "希特勒在柏林体育宫的演讲，1941 年 10 月 3 日" }],
    options: {
      ammo: {
        label: "弹药、油料优先",
        order: "冬季被服暂存仓库，攻占莫斯科后再行前运。",
        effects: function () {
          const german = unitsOf("german"),
            outside = german.filter(function (unit) {
              return "none" === grid.get(unit.position).city;
            });
          return [
            "现在没有变化：德军补充兵照常。",
            "冬季（第 8、9 回合）每个德军回合开始时：[[在城镇外 +2 疲劳，休整和后方恢复都不能抵消]]，在城镇里 +1，在莫斯科、图拉或斯摩棱斯克不加。",
            "现在在城镇外的德军：" + outside.length + " / " + german.length + " 支。",
          ];
        },
      },
      clothing: {
        label: "冬装优先",
        order: "20 列被服列车先于弹药列车前运东线。",
        effects: [
          "德军[[不再有冬季疲劳]]，和红军一样。",
          "这些火车挤占了补充兵的运力：[[第 6、7 回合德军没有补充兵]]（本回合之后剩下的 4 次里少 2 次）。",
        ],
      },
    },
    history: "弹药、油料和给养仍居优先。严寒到来时，冬季被服仍积压在各铁路卸载站的仓库里：至 12 月中旬，[[下发到部队的还不足三分之一]]。12 月 20 日，戈培尔号召德国国民为东线将士捐献皮衣和毛织品。",
    historyQuote: { translation: "弹药、汽油和给养的运输[[必须享有铁定的优先权]]。", source: "美国陆军官方战史（E. F. 齐姆克《从莫斯科到斯大林格勒》），据德方档案" },
  },
  reserves: {
    officeEn: "最高统帅部大本营",
    to: "红军总参谋长 鲍·米·沙波什尼科夫苏联元帅",
    place: "莫斯科，总参谋部",
    date: "1941 年 12 月 1 日",
    title: "大本营预备队",
    text: [
      "沙波什尼科夫同志！敌人不顾惨重损失，继续向莫斯科投入新的兵力。其两翼突击集团北面已进抵克拉斯纳亚波利亚纳，[[距克里姆林宫只有约 30 公里]]，南面已迫近图拉。首都英勇的保卫者正在使希特勒匪帮流尽鲜血。",
      "在前线后方，大本营预备队的新组建集团军已秘密集中：第 10 集团军在莫斯科东南，第 20 集团军在莫斯科以北。是现在就把它们投入防御被突破的地段，还是[[保留下来]]，用于对敌实施歼灭性突击？"
    ],
    quotes: [
      {
        "translation": "形势对我们来说极其紧张、极其困难，但是我们能够而且必须[[经受住这种紧张]]，我们能够而且必须克服这些困难。",
        "source": "《红星报》社论《粉碎敌人必须从莫斯科城下开始》，1941 年 11 月 27 日"
      },
      {
        "translation": "“您有把握守住莫斯科吗？我是怀着痛苦的心情问您的。请您像一个共产党员那样诚实地回答。”“[[莫斯科我们守得住。]]”",
        "source": "1941 年 11 月 约·维·斯大林与 格·康·朱可夫的电话，据朱可夫 1966 年的回忆"
      }
    ],
    options: {
      commit: { label: "现在投入", order: "将新组建各师投入防御被突破的地段：决不让出首都。", effects: ["本回合苏军 [[+2 级补充兵员]]。"] },
      keep: { label: "留给反攻", order: "各方面军以现有兵力坚守，直至最后一人。", effects: ["第 8 回合反攻开始时，苏军 [[+2 级补充兵员]]。"] },
    },
    history: "最高统帅部大本营只给各方面军补充了阻止敌两翼突击集团所必需的兵力，把新组建的集团军[[留给了 12 月 5 日和 6 日的决定性打击]]。",
    historyQuote: { translation: "对我们来说，重要的是[[坚持到预备队赶到]]。", source: "格·康·朱可夫，1966 年" },
  },
  counteroffensive: {
    officeEn: "最高统帅部大本营",
    to: "加里宁方面军、西方面军和西南方面军右翼各集团军",
    place: "莫斯科",
    date: "1941 年 12 月 5 日和 6 日",
    title: "反攻",
    text: [
      "希特勒匪帮对莫斯科的第二次总攻势[[已告衰竭]]。古德里安的坦克在图拉、卡希拉城下被阻；北面之敌被阻于克拉斯纳亚波利亚纳和莫斯科—伏尔加运河一线，距克里姆林宫 25 至 30 公里。气温已降至[[零下 25 至 35 度]]，精疲力竭、油料匮乏的德国法西斯各师被迫就地转入防御。",
      "在我们的战线后方，大本营预备队严格隐蔽，只在夜间行军、不准生火，已进入出发地区。拂晓，从加里宁到叶列茨的整个战线[[转入反攻]]。同志们！清算的时刻到了：[[粉碎敌人，就从莫斯科城下开始]]。"
    ],
    quotes: [
      {
        "translation": "千百万苏联人民和他们的红军，只有彻底粉碎敌人才会结束这场战争。[[粉碎敌人必须从莫斯科城下开始。]]",
        "source": "《红星报》，1941 年 11 月 27 日当期标语"
      },
      {
        "translation": "我们的事业是正义的。敌人一定会被击溃。[[胜利一定属于我们。]]",
        "source": "维·米·莫洛托夫，1941 年 6 月 22 日广播讲话"
      }
    ],
    options: {
      attack: {
        label: "Вперёд！进攻",
        order: "反攻开始：前进，粉碎敌人！",
        effects: function () {
          const plan = SPECIAL_ARRIVALS[WINTER_START],
            named = arrivalsNamed(WINTER_START, "soviet");
          return [
            "本回合到达：" + (named ? "[[" + named + "]]、" : "") + plan.ski + " 个滑雪营和 " + plan.partisans + " 支游击队。",
            "冬季：苏军滑雪集团军穿越森林（含林中筑垒地带）只需 1 点移动力；" +
              ("clothing" === decisions.trains ? "德军已经拿到冬装。" : "没有冬装的德军在城镇外很快就会疲劳。"),
            "keep" === decisions.reserves ? "你留下的大本营预备队：本回合 +2 级补充兵员。" : "",
          ];
        },
      },
    },
    history: "加里宁方面军 12 月 5 日转入进攻，西方面军 12 月 6 日转入反攻。[[十天之内]]，红军解放了亚赫罗马、伊斯特拉、索尔涅奇诺戈尔斯克和克林；12 月 16 日，加里宁方面军部队解放了加里宁市。",
    historyQuote: {
      "translation": "1941 年 12 月 6 日，我西方面军部队在以往的战斗中消耗了敌人之后，对敌人的两翼突击集团转入反攻。反攻的结果，[[这两个集团均被击溃]]，正丢弃技术装备和武器仓皇后退，遭受巨大损失。",
      "source": "苏联情报局公报《最新消息》，1941 年 12 月 12 日"
    },
  },
  haltOrder: {
    officeEn: "陆军总司令部，致中央集团军群电传",
    to: "中央集团军群总司令 F. 冯·博克元帅",
    place: "东普鲁士，元首大本营",
    date: "1941 年 12 月 16 日至 18 日",
    title: "希特勒的死守令",
    text: [
      "一、敌情：敌军自 12 月 5 日、6 日起在集团军群全线转入攻势，已在加里宁、克林和图拉以南突入我军战线。",
      "二、第 2 装甲集团军司令古德里安大将、第 4 装甲集群司令霍普纳大将报告：如不撤至较短防线，各师有被切断之虞。",
      "三、元首决定：[[不准实施较大规模的退却]]。命令如下。",
    ],
    quotes: [
      {
        translation:
          "元首命令：不得实施较大规模的退却。退却将导致重武器和器材全部损失。各司令官、部队长和军官须亲自出面，迫使部队在阵地上[[狂热抵抗]]，不顾已从侧翼和后方突入之敌。",
        source: "1941 年 12 月 18 日发给中央集团军群的电传（据美国陆军官方战史的英译）",
      },
    ],
    options: {
      obey: {
        label: "服从：坚守每一个阵地",
        order: "全体官兵就地坚守。",
        effects: function () {
          const held = unitsOf("german").filter(function (unit) {
            return "full" === unit.strength && "none" !== grid.get(unit.position).city;
          });
          return ["满编德军在任何城市防守时，[[DR 结果改为损失一级、不撤退]]（力竭或溃散的除外）。", "现在城市里的满编德军：" + held.length + " 支。"];
        },
      },
      elastic: {
        label: "按古德里安的建议后撤",
        order: "趁各师尚未被切断，撤至较短的防线。",
        effects: function () {
          const vp = victoryPoints().soviet;
          return [
            "没有死守令：德军照常撤退。",
            "每支德军现在[[减 2 点疲劳]]（共 " + unitsOf("german").length + " 支）。",
            "希特勒撤换将领：[[苏军 +1 胜利点]]（" + vp + " → " + (vp + 1) + "）。",
          ];
        },
      },
    },
    history: "希特勒坚持了这道命令。博克 12 月 18 日因病离职；19 日布劳希奇被解除陆军总司令职务，[[希特勒亲自兼任陆军总司令]]。古德里安 12 月 26 日被解职，霍普纳 1942 年 1 月 8 日因擅自后撤被撤职。",
  },
  radio: {
    officeEn: "苏联情报局，莫斯科广播电台",
    place: "莫斯科广播电台",
    date: "1941 年 12 月 13 日",
    title: "注意，这里是莫斯科！",
    text: [
      "注意，这里是莫斯科！播音员列维坦宣读苏联情报局特别公报《最新消息》：[[德国法西斯军队在莫斯科近郊遭到失败]]。敌人包围和夺取莫斯科的狂妄计划已经彻底破产，其两翼突击集团被击溃，正丢弃技术装备后退，城镇一个接一个获得解放。",
      "在工厂里，在掩蔽部里，在游击队的森林里，[[全体苏联人民都在收听]]。"
    ],
    quotes: [
      {
        "translation": "最新消息。德军包围和夺取莫斯科的计划破产。德军在莫斯科近郊遭到失败。……现在已经毫无疑问，这个狂妄的包围和夺取莫斯科的计划[[已经彻底破产]]。",
        "source": "苏联情报局公报，1941 年 12 月 12 日发布，13 日见报"
      }
    ],
    options: { press: { label: "За Родину！继续进攻", order: "不停顿地追击敌人，不给敌人以喘息之机！", effects: [] } },
    history: "这份公报配上西方面军将领们的照片，刊登在各家报纸上。它宣告了红军在卫国战争中的[[第一次伟大胜利]]。",
    historyQuote: {
      "translation": "德军包围和夺取莫斯科的计划彻底破产了。德军在莫斯科近郊遭到了失败。[[在整个卫国战争中，还没有比这更令我们欢欣的消息]]，也没有比这更重大的消息。",
      "source": "《红星报》社论《我们在莫斯科城下战斗中的胜利》，1941 年 12 月 13 日"
    },
  },
};
for (const event of HISTORY_EVENTS) event.zh = DISPATCH_ZH[event.id];
// Called at the start of replacementPhase and reinforcementPhase: true if the phase must wait for a decision
function gateHistoryEvent(phase, turn, army, deferred) {
  const event = HISTORY_EVENTS.find(function (e) {
    return e.turn === turn && e.army === army && !decisions[e.id];
  });
  if (!event) return !1;
  event.music && playAnthem();
  if (!("" === playAIAs || playAIAs !== army))
    return (showDecisionResult(event, applyDecision(event, textOf(event.ai), deferred)), !1);
  showDispatch(
    event,
    function (optionId) {
      return applyDecision(event, optionId, deferred);
    },
    phase,
  );
  return !0;
}
// Replacement steps added or taken away by the decisions
function decisionReplacements(turn, army) {
  let steps = 0;
  return (
    "soviet" === army
      ? (7 === turn && "commit" === decisions.reserves && (steps += 2),
        8 === turn && "keep" === decisions.reserves && (steps += 2))
      : (6 === turn || 7 === turn) && "clothing" === decisions.trains && (steps -= 1),
    steps
  );
}
// ---------------------------------------------------------------- Dams: demolitions and inundations
// Full-map talk 14 (research/fullmap_dams.md, verified report §2–3; DECISIONS 2026-11-29). These events change the
// rules: the user asked for them, the one exception to "the events only dress the game". The side that holds a dam may
// blow it, or let water out over a flood plain, when the enemy comes near; the computer takes the choice of 1941.
// Two check points: when the chooser's turn starts, and when the enemy's combat phase starts (after its special
// movement, before it announces its battles). An order to hold is asked again at the next check point while the
// conditions hold, and no more once the turns of the event are over. Two more events are dispatches only.
// State, in decisions (saved with the game): dams[dam] and floods[group] (the water obstacles, above); [event id]:
// "blow" once done, or the turn a dispatch was read; damAsked[event id]: the check point it was last asked at;
// damCrossed[dam]: the turn a German unit first stood on the Russian side of the dam.
//   near     a unit of the enemy in this zone of the map (B4M_MAP.zones) ...
//   contact  ... and next to a unit of the chooser
//   guard    the chooser still holds the dam: not blown, no enemy on its side of the dam, none has stood there
//   stand    a unit of the chooser stands on its side of the dam
//   flood    the inundated sector (B4M_MAP.waterGroups) under water for "turns" turns, this one included
//   doc      a dispatch only, to these sides
const DAM_EVENTS = [
  // the Upper Volga dam (Selizharovo), blown in October 1941
  { id: "damUpperVolga", army: "soviet", dam: "dam_upper_volga", from: 2, to: 3, near: "trig_upper_volga_german", guard: !0, ai: "blow" },
  // the bridge section of the Ivankovo dam: prepared for demolition on the Stavka's order of 18 November, never blown
  { id: "damIvankovo", army: "soviet", dam: "dam_ivankovo", from: 1, to: 9, near: "trig_ivankovo_german", guard: !0, ai: "hold" },
  // the Istra dam, 25 November: its crest and piers blown by the sappers of the 16th Army
  { id: "damIstraNov", army: "soviet", dam: "dam_istra", from: 6, to: 9, near: "trig_istra_west", guard: !0, ai: "blow" },
  // the Moscow–Volga Canal let out over the flood plains of the Sestra and the Yakhroma, 23–28 November
  { id: "canalFlood", army: "soviet", flood: "canal_flood", turns: 2, from: 6, to: 7, near: "trig_canal_west_rogachevo", ai: "blow" },
  // the Istra dam blown by the Germans falling back across the reservoir, 11–12 December
  { id: "damIstraDec", army: "german", dam: "dam_istra", flood: "istra_dec_flood", turns: 1, from: 8, to: 9, near: "trig_istra_east", stand: !0, ai: "blow" },
  // dispatches only: the Ivankovo reservoir let out to break its ice (20 November); the Shat dam at Petrovo (11 December)
  { id: "volgaRelease", army: "soviet", doc: ["soviet"], from: 5, to: 7, near: "trig_volga_reservoir" },
  { id: "shatDam", army: "german", doc: ["german", "soviet"], from: 8, to: 9, near: "trig_shat_line", contact: !0 },
];
function unitOn(p, army) {
  const u = lookupUnit(grid.get({ x: p[0], y: p[1] }));
  return !!u && u.army === army;
}
// a German unit placed on the Russian side of a dam that stands has crossed it (drawUnit)
function noteDamCrossing(hex) {
  const dams = B4M_MAP.dams || {};
  for (const id in dams) {
    const s = dams[id].sides;
    if (!s || !s.soviet || damBlown(id) || (decisions.damCrossed && decisions.damCrossed[id])) continue;
    s.soviet.some(function (p) {
      return p[0] === hex.x && p[1] === hex.y;
    }) && ((decisions.damCrossed || (decisions.damCrossed = {}))[id] = currentTurn.turn || 1);
  }
}
function damEventDue(def, turn) {
  if (turn < def.from || turn > def.to || decisions[def.id] || !B4M_MAP.zones[def.near]) return !1;
  const foe = "german" === def.army ? "soviet" : "german",
    D = def.dam ? (B4M_MAP.dams || {})[def.dam] : null;
  if (def.dam && !(D && D.sides)) return !1;
  const near = unitsOf(foe).some(function (u) {
    return (
      inZone(def.near, u.position) &&
      (!def.contact ||
        grid.neighborsOf(grid.get(u.position)).some(function (h) {
          const o = h && lookupUnit(h);
          return !!o && o.army === def.army;
        }))
    );
  });
  if (!near) return !1;
  if (def.guard) {
    if (damBlown(def.dam) || (decisions.damCrossed && decisions.damCrossed[def.dam])) return !1;
    if (
      (D.sides[def.army] || []).some(function (p) {
        return unitOn(p, foe);
      })
    )
      return !1;
  }
  return (
    !def.stand ||
    (D.sides[def.army] || []).some(function (p) {
      return unitOn(p, def.army);
    })
  );
}
// The check point of the dam events: "start" (the chooser's turn starts) or "combat" (the enemy's combat phase
// starts). True if the phase must wait for the player: next() is called again when the dispatch is closed.
function gateDamEvents(point, turn, army, next) {
  const asked = decisions.damAsked || (decisions.damAsked = {}),
    key = turn + "/" + army + "/" + point,
    // the dams the computer blows at this check point, in one banner
    blown = [],
    banner = function () {
      blown.length && showEventBanner(blown.join("<br />"), 15000 + 5000 * (blown.length - 1));
    };
  for (const def of DAM_EVENTS) {
    if (def.army !== army || asked[def.id] === key || !damEventDue(def, turn)) continue;
    asked[def.id] = key;
    if (def.doc) {
      decisions[def.id] = turn;
      const readers = def.doc.filter(function (side) {
        return "" === playAIAs || playAIAs !== side;
      });
      if (!readers.length) continue;
      banner();
      showDispatchChain(
        readers.map(function (side) {
          return damDispatch(def, side, turn);
        }),
        next,
      );
      return !0;
    }
    const event = damDispatch(def, army, turn);
    if ("" !== playAIAs && playAIAs === army) {
      // the computer: the choice of 1941; the enemy sees a dam blown, not one left standing
      const result = applyDamDecision(def, event, def.ai, turn);
      "blow" === def.ai && blown.push(decisionResultHtml(event, result));
      continue;
    }
    showDispatch(
      event,
      function (optionId) {
        return applyDamDecision(def, event, optionId, turn);
      },
      next,
    );
    return !0;
  }
  banner();
  return !1;
}
function showDispatchChain(events, next) {
  const step = function (k) {
    k < events.length
      ? showDispatch(
          events[k],
          function () {
            return { outcome: "" };
          },
          function () {
            step(k + 1);
          },
        )
      : next();
  };
  step(0);
}
function applyDamDecision(def, event, optionId, turn) {
  const option = event.options.find(function (o) {
    return o.id === optionId;
  });
  if ("blow" === optionId) {
    decisions[def.id] = "blow";
    def.dam && !damBlown(def.dam) && ((decisions.dams || (decisions.dams = {}))[def.dam] = { turn: turn, by: def.army });
    def.flood && ((decisions.floods || (decisions.floods = {}))[def.flood] = { from: turn, to: turn + def.turns - 1 });
  }
  (refreshStatusMarkers(), scheduleStatusRefresh());
  return { option: option, outcome: "" };
}
// What an order does, for the box of effects of the dispatch (zh: in Chinese)
function damEffects(def, turn, zh) {
  const D = def.dam ? B4M_MAP.dams[def.dam] : null,
    lines = [];
  D &&
    !damBlown(def.dam) &&
    lines.push(
      zh ? "坝上通道[[永久毁坏，双方都不能再用]]。" : "The road over the dam is destroyed [[for good, for both sides]].",
      D.wide
        ? zh
          ? "经坝上进攻改按宽水障碍：[[左移 2 栏]]（原来按窄水障碍左移 1 栏）。"
          : "An attack across the dam counts as across a wide water obstacle: [[2 columns left]] instead of 1."
        : zh
          ? "经坝上进攻仍按窄水障碍左移 1 栏。"
          : "An attack across the dam still counts as across narrow water: 1 column left.",
    );
  if (def.flood) {
    const to = turn + def.turns - 1,
      when = zh ? (to > turn ? "第 " + turn + "、" + to + " 回合" : "本回合（第 " + turn + " 回合）") : to > turn ? "Turns " + turn + " and " + to : "This turn (turn " + turn + ")",
      sector =
        "canal_flood" === def.flood
          ? zh
            ? "德米特罗夫以北的运河、谢斯特拉河和亚赫罗马河河漫滩"
            : "the canal north of Dmitrov and the flood plains of the Sestra and the Yakhroma"
          : zh
            ? "伊斯特拉水库和坝下的伊斯特拉河"
            : "the Istra reservoir and the Istra below the dam";
    lines.push(
      zh
        ? when + "：" + sector + "成为[[淹没地段]]，按宽水障碍算：全部进攻部队都隔着淹没地段时，战斗力比[[左移 2 栏]]。"
        : when + ": " + sector + " become [[an inundated sector]], a wide water obstacle: [[2 columns left]] if all the attackers are across it.",
      zh ? "有一支进攻部队不隔水，就不左移。" : "If one attacker is not across the water, there is no shift.",
    );
  }
  return lines;
}
function damHoldEffects(def, zh) {
  const D = def.dam ? B4M_MAP.dams[def.dam] : null,
    lines = [];
  def.flood && !D
    ? lines.push(zh ? "不放水：河漫滩不淹没。" : "No water let out: the flood plains stay dry.")
    : D && !damBlown(def.dam)
      ? lines.push(zh ? "坝上通道保留：经坝上进攻按窄水障碍左移 1 栏。" : "The crossing stays: an attack across the dam counts as narrow water, 1 column left.")
      : lines.push(zh ? "不爆破：不淹没。" : "No demolition: nothing is flooded.");
  lines.push(
    zh
      ? "敌军仍在附近时，下一个请示时机（本方回合开始、敌方战斗阶段开始）再请示" + (def.to < 9 ? "，到第 " + def.to + " 回合为止" : "") + "。"
      : "While the enemy stays near, you are asked again at the next check point (your turn starts, the enemy's combat phase starts)" + (def.to < 9 ? ", until turn " + def.to : "") + ".",
  );
  return lines;
}
// The dispatch of a dam event, for this side and turn
function damDispatch(def, side, turn) {
  const date = { en: MOSCOW_FALL_DATES[turn] + " 1941", zh: TURN_DATES_ZH[turn] },
    stavkaOrder = {
      original:
        "В целях создания противотанковых и противопехотных препятствий в направлении Завидово, Конаково, Кимры Ставка ВГК приказала: подготовить мостовую часть Иваньковской плотины к взрыву, а поймы рек Сестра и Яхрома — к затоплению.",
      translation:
        "To create anti-tank and anti-personnel obstacles in the direction of Zavidovo, Konakovo and Kimry the Stavka of the Supreme High Command ordered: [[prepare the bridge section of the Ivankovo dam for demolition]], and the flood plains of the Sestra and the Yakhroma for inundation.",
      source: "Order of the Stavka, 18 November 1941 (as summarised in «Московская битва в хронике фактов и событий», 2004, p. 209)",
    },
    stavkaOrderZh = {
      translation: "为在扎维多沃、科纳科沃、基姆雷方向设置防坦克和防步兵障碍，最高统帅部大本营命令：[[伊万科沃坝的桥段准备爆破]]，谢斯特拉河、亚赫罗马河河漫滩准备淹没。",
      source: "1941 年 11 月 18 日大本营命令（据《莫斯科会战史实编年》2004 年版第 209 页的转述）",
    },
    blow = function (label, order, labelZh, orderZh) {
      return {
        en: { id: "blow", label: label, order: order, effects: damEffects(def, turn) },
        zh: { label: labelZh, order: orderZh, effects: damEffects(def, turn, !0) },
      };
    },
    hold = function (label, order, labelZh, orderZh) {
      return {
        en: { id: "hold", label: label, order: order, effects: damHoldEffects(def) },
        zh: { label: labelZh, order: orderZh, effects: damHoldEffects(def, !0) },
      };
    },
    // an event of two orders: the English text with its Chinese twin
    make = function (en, zh, b, h) {
      return Object.assign(en, { id: def.id, damEvent: !0, options: [b.en, h.en], ai: def.ai, zh: Object.assign(zh, { options: { blow: b.zh, hold: h.zh } }) });
    };
  if ("damUpperVolga" === def.id)
    return make(
      {
        army: "soviet",
        office: "249-я стрелковая дивизия",
        officeEn: "249th Rifle Division",
        stamp: "Секретно",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        to: "Commander of the 417th Independent Sapper Battalion",
        place: "The upper Volga, Selizharovo district",
        date: date.en,
        title: "The Upper Volga dam",
        text: [
          "1. The enemy has come within reach of [[the Upper Volga dam]].",
          "2. The dam is of timber on a stone foundation. [[Its crest is a road across the upper Volga]].",
          "3. Blown, the crossing is lost to the enemy, and to us.",
        ],
        history:
          "In October 1941 the dam was [[blown by units of the Red Army]], by one account the 417th Sapper Battalion of the 249th Rifle Division, so that the enemy could not cross there. From 20 October the Germans held Selizharovo, some 10 km downstream. The dam was rebuilt only in 1943.",
      },
      {
        officeEn: "步兵第 249 师",
        to: "独立工兵第 417 营营长",
        place: "伏尔加河上游，谢利扎罗沃地区",
        date: date.zh,
        title: "上伏尔加闸坝",
        text: ["一、敌已接近[[上伏尔加闸坝]]。", "二、闸坝为石基木坝，[[坝顶是横越伏尔加河上游的通道]]。", "三、闸坝一经爆破，敌我都失去这处通道。"],
        history:
          "1941 年 10 月，闸坝被[[红军部队爆破]]，据一种记载是步兵第 249 师独立工兵第 417 营所为，目的是使敌人无法在此渡河。自 10 月 20 日起，下游约 10 公里的谢利扎罗沃被德军占领。闸坝直到 1943 年才修复。",
      },
      blow("Взорвать! Blow the dam", "Blow the dam: the enemy shall not cross the Volga here.", "Взорвать！爆破闸坝", "爆破闸坝，不让敌人在此渡过伏尔加河。"),
      hold("Keep the crossing", "Keep the charges laid; blow the dam on a further order.", "保留通道", "装药待命，接到下一道命令再爆破。"),
    );
  if ("damIvankovo" === def.id)
    return make(
      {
        army: "soviet",
        office: "Ставка Верховного Главнокомандования",
        officeEn: "Stavka of the Supreme High Command",
        stamp: "Совершенно секретно",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        // the 30th Army, on the reservoir, went over from the Kalinin Front to the Western Front on 17 November
        to: turn >= 3 && turn < 5 ? "Commander of the Kalinin Front" : "Commander of the Western Front",
        place: "Moscow",
        date: date.en,
        title: "The Ivankovo dam",
        text: [
          "1. Enemy units have come within reach of [[the Ivankovo dam]] on the Volga reservoir.",
          "2. The road over the dam is [[our own crossing of the Volga]].",
          "3. Only the bridge section is to be blown. The reservoir is not to be drained.",
        ],
        quotes: turn >= 6 ? [stavkaOrder] : [],
        history:
          "The bridge section was [[mined by the 114th Independent Motorised Engineer Battalion]] and a special platoon. The Germans came no nearer than Zavidovo, 30 to 40 km away, and the dam was [[never blown]]: its road stayed the crossing of the 30th Army.",
        historyQuote: {
          original: "…30-я армия удерживала плацдарм на западном берегу канала Москва — Волга от Иваньковской переправы, у Волжского водохранилища, до Дмитрова включительно.",
          translation: "…the 30th Army held a bridgehead on the western bank of the Moscow–Volga Canal [[from the Ivankovo crossing]], at the Volga reservoir, to Dmitrov inclusive.",
          source: "D. D. Lelyushenko, commander of the 30th Army, as quoted by A. M. Samsonov, «Крах фашистской агрессии 1939–1945», p. 236",
        },
      },
      {
        officeEn: "最高统帅部大本营",
        to: turn >= 3 && turn < 5 ? "加里宁方面军司令员" : "西方面军司令员",
        place: "莫斯科",
        date: date.zh,
        title: "伊万科沃坝",
        text: ["一、敌部队已接近伏尔加水库上的[[伊万科沃坝]]。", "二、坝上道路是[[我军横越伏尔加河的渡场]]。", "三、只准爆破桥段，不准放空水库。"],
        quotes: turn >= 6 ? [stavkaOrderZh] : [],
        history: "坝的桥段由[[独立摩托化工兵第 114 营]]和一个特种排装好了炸药。德军最远只到扎维多沃，离坝 30 至 40 公里，伊万科沃坝[[始终没有爆破]]：坝上的道路一直是第 30 集团军的渡场。",
        historyQuote: {
          translation: "……第 30 集团军守住了莫斯科—伏尔加运河西岸的登陆场，[[从伏尔加水库旁的伊万科沃渡场]]一直到德米特罗夫（含）。",
          source: "第 30 集团军司令员德·达·列柳申科，据亚·米·萨姆索诺夫《法西斯侵略的破产》第 236 页的引文",
        },
      },
      blow("Взорвать! Blow the bridge section", "Blow the bridge section of the dam.", "Взорвать！爆破桥段", "爆破伊万科沃坝的桥段。"),
      hold("Keep our crossing", "Keep the charges laid; blow only if the enemy breaks through to the dam.", "保留渡场", "装药待命，敌人突到坝前再爆破。"),
    );
  if ("damIstraNov" === def.id)
    return make(
      {
        army: "soviet",
        office: "16-я армия",
        officeEn: "16th Army",
        stamp: "Секретно",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        to: "Demolition party at the Istra dam (61st Independent Pontoon-Bridge Battalion)",
        place: "The Istra sector",
        date: date.en,
        title: "The Istra dam",
        text: [
          "1. The enemy has reached [[the western shore of the Istra reservoir]].",
          "2. The dam is ready for demolition. [[Its crest is a road across the reservoir]].",
          "3. Blown, the crossing is lost to the enemy, and to us when we go forward again.",
        ],
        quotes: [
          {
            original: "Чтобы задержать гитлеровцев, командование армии распорядилось открыть водоспуски плотины Истринского водохранилища.",
            translation: "To hold up the Hitlerites, [[the army command ordered the sluices of the Istra reservoir dam to be opened]].",
            source: "«Московская битва в хронике фактов и событий», 2004, p. 217 (25 November 1941)",
          },
        ],
        history:
          "On 25 November, about 15:00, Captain T. Cherevik of the 61st Independent Pontoon-Bridge Battalion, [[cut off from the front and waiting in vain for the signal]], blew the dam himself. The crest and four piers were wrecked; most of the charge did not go off, and the dam held. A German battle group reported some water running out, but no danger of flooding. The Germans took an intact bridge 3 km downstream and crossed the Istra on 26 November.",
        historyQuote: {
          original: "Немецкое командование на несколько часов отложило форсирование Истры.",
          translation: "The German command [[put off the crossing of the Istra for a few hours]].",
          source: "«Московская битва в хронике фактов и событий», 2004, p. 217 (from a captured German document)",
        },
      },
      {
        officeEn: "第 16 集团军",
        to: "伊斯特拉坝爆破组（独立舟桥第 61 营）",
        place: "伊斯特拉地段",
        date: date.zh,
        title: "伊斯特拉坝",
        text: ["一、敌已进抵[[伊斯特拉水库西岸]]。", "二、水坝已做好爆破准备。[[坝顶是横越水库的道路]]。", "三、水坝一经爆破，敌人失去这处通道，我军再度前进时也无法使用。"],
        quotes: [
          {
            translation: "为了迟滞希特勒匪徒，[[集团军首长下令打开伊斯特拉水库大坝的泄水闸]]。",
            source: "《莫斯科会战史实编年》，2004 年，第 217 页（1941 年 11 月 25 日）",
          },
        ],
        history:
          "11 月 25 日约 15 时，独立舟桥第 61 营的季·切列维克上尉[[与方面军失去联络、等不到信号]]，自行起爆。坝顶和四个闸墩被毁；大部分炸药没有起爆，坝体没有垮塌。德军一个战斗群报告：有些水流出，但没有淹没的危险。德军夺取了下游 3 公里处一座完好的桥，26 日渡过伊斯特拉河。",
        historyQuote: {
          translation: "德军指挥部把强渡伊斯特拉河的时间[[推迟了几个小时]]。",
          source: "《莫斯科会战史实编年》，2004 年，第 217 页（据缴获的德军文件）",
        },
      },
      blow("Взорвать! Blow the dam", "Blow the dam: hold the enemy on the Istra.", "Взорвать！爆破水坝", "爆破水坝，把敌人阻止在伊斯特拉河一线。"),
      hold("Keep the crossing", "Keep the charges laid; blow the dam on the signal.", "保留通道", "装药待命，等信号再起爆。"),
    );
  if ("canalFlood" === def.id)
    return make(
      {
        army: "soviet",
        office: "Командующий войсками Западного фронта",
        officeEn: "Commander of the Western Front",
        stamp: "Совершенно секретно",
        slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
        to: "Administration of the Moscow–Volga Canal",
        place: "Perkhushkovo (headquarters of the Western Front)",
        date: date.en,
        title: "Inundate the flood plains of the Sestra and the Yakhroma",
        text: [
          "1. The enemy has come up to [[the Moscow–Volga Canal north of Dmitrov]].",
          "2. Let the water out of the canal into the Sestra and the Yakhroma: [[their flood plains go under water]] in front of the canal.",
          "3. The canal south of Dmitrov and Yakhroma stay as they are.",
        ],
        quotes: [stavkaOrder],
        history:
          "From 23 November the canal staff let water into the Sestra, and from 26 November into the Yakhroma, through outlets No. 51 and 52: [[the Sestra rose 6 m]] and the Yakhroma about 4 m, over a plain 5 to 8 km wide and some 16 km long. North of Dmitrov the canal was sealed off. The Germans crossed it south of the flood, by the bridge at Yakhroma, on 28 November, and were thrown back the next day.",
        historyQuote: {
          original: "…пойма реки Яхрома северо-западнее Дмитрова затоплена водой.",
          translation: "…[[the flood plain of the Yakhroma north-west of Dmitrov is under water]].",
          source: "Report of Army Group Centre, 1 December 1941 (Russian translation in «Московская битва в хронике фактов и событий», 2004, p. 228)",
        },
      },
      {
        officeEn: "西方面军司令员",
        to: "莫斯科—伏尔加运河管理局",
        place: "佩尔胡什科沃（西方面军司令部驻地）",
        date: date.zh,
        title: "淹没谢斯特拉河、亚赫罗马河河漫滩",
        text: ["一、敌已进抵[[德米特罗夫以北的莫斯科—伏尔加运河]]。", "二、从运河向谢斯特拉河、亚赫罗马河放水，[[淹没运河前方的河漫滩]]。", "三、德米特罗夫以南的运河和亚赫罗马不放水。"],
        quotes: [stavkaOrderZh],
        history:
          "自 11 月 23 日起，运河人员向谢斯特拉河放水，26 日起经第 51、52 号泄水口向亚赫罗马河放水：[[谢斯特拉河水位上涨 6 米]]，亚赫罗马河上涨约 4 米，淹没区宽 5 至 8 公里、长约 16 公里。德米特罗夫以北的运河一线被封住。德军在淹没区以南经亚赫罗马的桥梁于 11 月 28 日渡过运河，次日即被击退。",
        historyQuote: {
          translation: "……德米特罗夫西北的[[亚赫罗马河河漫滩已被水淹没]]。",
          source: "中央集团军群 1941 年 12 月 1 日报告（俄译见《莫斯科会战史实编年》2004 年版第 228 页）",
        },
      },
      blow("Затопить! Let the water out", "Inundate the flood plains of the Sestra and the Yakhroma.", "Затопить！放水淹没", "淹没谢斯特拉河、亚赫罗马河河漫滩。"),
      hold("Hold the water back", "Keep the outlets closed for now.", "暂不放水", "泄水口暂不打开。"),
    );
  if ("damIstraDec" === def.id)
    return make(
      {
        army: "german",
        musicSrc: "audio/erika.webm",
        office: "Panzergruppe 4",
        officeEn: "4th Panzer Group, operations section",
        stamp: "Geheime Kommandosache",
        date: date.en,
        title: "Blowing the Istra dam",
        text: [
          "1. Enemy: the Russians have reached [[the eastern shore of the Istra reservoir]].",
          "2. Own troops: the divisions fall back to the western shore of the reservoir and of the Istra. All crossings are to be destroyed.",
          "3. The Istra dam can be blown: [[the reservoir will pour down the Istra below it]].",
        ],
        history:
          "The dam was blown as the Germans fell back across the reservoir, about 11 to 12 December. [[An icy torrent]] ran down the Istra: near Trusovo it was 50 m wide and up to 4 m deep. The whole western shore was mined. On 13 December two Russian rifle divisions forced the reservoir head-on and were thrown back; the mobile groups went round it, and on 15 December the Germans pulled back.",
        historyQuote: {
          original: "При отходе на западный берег Истры и Истринского водохранилища противник уничтожил все переправы, взорвал дамбу водохранилища, и из него хлынул ледяной поток воды, создав огромные трудности для переправы.",
          translation: "Falling back to the western bank of the Istra and the Istra reservoir, the enemy destroyed all the crossings and [[blew up the dam of the reservoir]], and an icy torrent poured out of it, creating enormous difficulties for the crossing.",
          source: "A. M. Samsonov, «Крах фашистской агрессии 1939–1945», p. 243",
        },
      },
      {
        officeEn: "第 4 装甲集群作战处",
        date: date.zh,
        title: "爆破伊斯特拉坝",
        text: ["一、敌情：俄国人已进抵[[伊斯特拉水库东岸]]。", "二、我军：各师退至水库和伊斯特拉河西岸，全部渡场予以破坏。", "三、可以爆破伊斯特拉坝：[[库水将沿坝下的伊斯特拉河奔泻而下]]。"],
        history:
          "德军退过水库时，约在 12 月 11 日至 12 日爆破了水坝。[[一股冰冷的急流]]沿伊斯特拉河奔泻而下：在特鲁索沃附近河宽 50 米、深达 4 米。整个西岸都布了雷。12 月 13 日，苏军两个步兵师正面强渡水库，被打回东岸；快速集群从两翼迂回，德军 15 日开始后撤。",
        historyQuote: {
          translation: "敌人退往伊斯特拉河和伊斯特拉水库西岸时，破坏了所有渡场，[[爆破了水库的大坝]]，冰冷的水流从库中奔涌而出，给渡河造成了极大的困难。",
          source: "亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，第 243 页",
        },
      },
      blow("Sprengen! Blow the dam", "Blow the dam as the last troops cross.", "Sprengen！爆破水坝", "最后的部队过河后爆破水坝。"),
      hold("Leave the dam", "Do not blow the dam for now.", "暂不爆破", "暂不爆破水坝。"),
    );
  // the dispatches only: one order, nothing in the game changes
  if ("volgaRelease" === def.id)
    return {
      id: def.id,
      army: "soviet",
      office: "Штаб Западного фронта",
      officeEn: "Western Front headquarters",
      stamp: "Совершенно секретно",
      slogan: { original: "Наше дело правое. Враг будет разбит. Победа будет за нами!", en: "Our cause is just. The enemy will be beaten. Victory will be ours!", zh: "我们的事业是正义的。敌人一定会被击溃。胜利一定属于我们！" },
      to: "Administration of the Moscow–Volga Canal",
      place: "Perkhushkovo",
      date: date.en,
      title: "Break the ice on the Volga reservoir",
      text: [
        "1. The enemy, attacking from Kalinin, is trying to [[force the Volga reservoir]].",
        "2. The reservoir is under ice. Let the water out through the Ivankovo dam to [[break the ice cover]].",
      ],
      quotes: [
        {
          original: "Командование Западного фронта поставило вопрос о необходимости нарушить прочность ледяного покрова на водохранилище.",
          translation: "The command of the Western Front raised the need [[to break the strength of the ice cover]] on the reservoir.",
          source: "Report of the canal administration «Использование сооружений канала для затопления в период военных действий», 1945 (as quoted at moskva-volga.ru, 2015)",
        },
      ],
      options: [{ id: "ok", label: "Исполнить! Carry out", order: "Let the water out of the Ivankovo reservoir.", effects: [] }],
      history:
        "The water was let out on 20 November, from morning to midnight, at up to 2,000 cubic metres a second. In those days the German 27th Corps tried again and again to cross the Volga reach east of Kalinin: [[every attempt failed]].",
      zh: {
        officeEn: "西方面军司令部",
        to: "莫斯科—伏尔加运河管理局",
        place: "佩尔胡什科沃",
        date: date.zh,
        title: "破坏伏尔加水库的冰层",
        text: ["一、敌从加里宁方向进攻，企图[[强渡伏尔加水库]]。", "二、水库已经封冻。经伊万科沃坝放水，[[破坏冰层]]。"],
        quotes: [
          {
            translation: "西方面军首长提出，必须[[破坏水库冰层的承载力]]。",
            source: "运河管理局报告《战时利用运河设施实施淹没》，1945 年（据 moskva-volga.ru 2015 年的转引）",
          },
        ],
        options: { ok: { label: "Исполнить！执行", order: "从伊万科沃水库放水。", effects: [] } },
        history: "11 月 20 日从早上放水到午夜，最大流量达每秒 2000 立方米。这几天，德军第 27 军一再企图在加里宁以东的伏尔加河段强渡，[[全部失败]]。",
      },
    };
  // the Shat dam at Petrovo, blown by the Germans falling back (11 December): a report up, a summary on the other side
  return "german" === side
    ? {
        id: def.id,
        army: "german",
        musicSrc: "audio/erika.webm",
        office: "Panzerarmeeoberkommando 2",
        officeEn: "2nd Panzer Army, operations section",
        stamp: "Geheime Kommandosache",
        to: "Army Group Centre",
        date: date.en,
        title: "The Shat dam at Petrovo blown",
        text: [
          "1. Enemy: cavalry and infantry are pressing on [[the Shat between Stalinogorsk and Bolokhovo]].",
          "2. Own troops: the army falls back to the line of the Upa and the Shat.",
          "3. To cover the withdrawal, [[the dam on the Shat at Petrovo has been blown]].",
        ],
        ordersTitle: ["Your minute", "你的批示"],
        initialStamp: "Gesehen",
        options: [{ id: "seen", label: "Gesehen · Seen", order: "Noted.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "It did not hold the Russians long: by the end of 12 December General Belov's group was [[across the Shat]] with part of its forces, at Maslovka north-west of Stalinogorsk.",
        zh: {
          officeEn: "第 2 装甲集团军作战处",
          to: "中央集团军群",
          date: date.zh,
          title: "彼得罗沃附近的沙特河水坝已爆破",
          text: ["一、敌情：敌骑兵和步兵正向[[斯大林诺戈尔斯克至博洛霍沃间的沙特河]]进逼。", "二、我军：本集团军退至乌帕河、沙特河一线。", "三、为掩护撤退，[[彼得罗沃附近的沙特河水坝已经爆破]]。"],
          options: { seen: { label: "Gesehen · 已阅", order: "知悉。", effects: [] } },
          history: "这没能长时间挡住俄国人：12 月 12 日日终，别洛夫将军的集群已有一部[[渡过沙特河]]，到达斯大林诺戈尔斯克西北的马斯洛夫卡。",
        },
      }
    : {
        id: def.id,
        army: "soviet",
        office: "Штаб Западного фронта",
        officeEn: "Western Front headquarters, operational summary",
        stamp: "Секретно",
        slogan: { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        place: "Perkhushkovo",
        date: date.en,
        title: "The enemy has blown the dam on the Shat",
        text: [
          "1. Falling back under the blows of our troops, the enemy has [[blown the dam on the Shat at Petrovo]], 12 km east of Bolokhovo.",
          "2. General Belov's group is forcing the Shat towards Stalinogorsk.",
        ],
        quotes: [
          {
            original: "…взорвал плотину на р. Шат (Шать) в районе Петрово (12 км восточнее Болохово). Однако это ему не помогло.",
            translation: "…blew up the dam on the Shat at Petrovo (12 km east of Bolokhovo). [[But this did not help him]].",
            source: "V. D. Sokolovsky (ed.), «Разгром немецко-фашистских войск под Москвой», 1964, pp. 235–236",
          },
        ],
        options: [{ id: "onward", label: "Вперёд! Onward", order: "Force the Shat and keep advancing.", effects: [] }],
        outcomeTitle: ["What happens next", "接下来发生了什么"],
        history: "By the end of 12 December General Belov's group was [[across to the south bank]] with part of its forces and took Maslovka, north-west of Stalinogorsk.",
        zh: {
          officeEn: "西方面军司令部，作战概报",
          place: "佩尔胡什科沃",
          date: date.zh,
          title: "敌人爆破了沙特河上的水坝",
          text: ["一、敌在我军打击下退却时，[[爆破了博洛霍沃以东 12 公里彼得罗沃附近的沙特河水坝]]。", "二、别洛夫将军的集群正向斯大林诺戈尔斯克方向强渡沙特河。"],
          quotes: [
            {
              translation: "……爆破了彼得罗沃附近（博洛霍沃以东 12 公里）沙特河上的水坝。[[但这并没有帮上他的忙]]。",
              source: "瓦·达·索科洛夫斯基主编《莫斯科城下德国法西斯军队的覆灭》，1964 年，第 235—236 页",
            },
          ],
          options: { onward: { label: "Вперёд！前进", order: "强渡沙特河，继续进攻。", effects: [] } },
          history: "12 月 12 日日终，别洛夫将军的集群已有一部[[渡到南岸]]，攻占斯大林诺戈尔斯克西北的马斯洛夫卡。",
        },
      };
}
// The command decisions taken, at the end: the dispatches with a choice, the dams blown and the plains inundated
function decisionsHtml() {
  const taken = HISTORY_EVENTS.filter(function (e) {
    return decisions[e.id] && e.options.length > 1;
  }).concat(
    DAM_EVENTS.filter(function (d) {
      return !d.doc && "blow" === decisions[d.id];
    }).map(function (d) {
      return damDispatch(d, d.army, currentTurn.turn || 1);
    }),
  );
  return taken.length
    ? '<div style="text-align: left;">- ' +
        L("Command decisions: ", "指挥决策：") +
        taken
          .map(function (e) {
            return (
              ev(e, "title") +
              " \u2014 " +
              optionText(
                e,
                e.options.find(function (o) {
                  return o.id === decisions[e.id];
                }),
                "label",
              )
            );
          })
          .join(L("; ", "；")) +
        "</div>"
    : "";
}
function b4mUnitsIndex(e) {
  for (let t = 0; t < b4mUnits.length; t++) if (e.id === b4mUnits[t].id) return t;
  return -1;
}
let b4mSave = null,
  tournamentMode = !1,
  playAIAs = "";
const toNeighborsDirections = ["SE", "S", "SW", "NW", "N", "NE"],
  fromNeighborsDirections = ["NW", "N", "NE", "SE", "S", "SW"];
let canvasBoard,
  board,
  canvasHexHighlights,
  hexHighlights,
  canvasCountersHighlights,
  countersHighlights,
  arrows,
  handleStep0Click,
  handleRedeploymentClick,
  handleCombatAnnounceClick,
  handleMovementClick,
  handleReinforcementClick,
  handleReplacementClick,
  handleSpecialMovementClick;
function cleanAndSaveBeforeNewPhase(e) {
  (finalizeBattleLosses(),
    (phaseLossStart = { german: casualties.german, soviet: casualties.soviet }),
    refreshLossesDisplay());
  (e &&
    ((b4mSave = {}),
    // the grid the game was played on: a save of another map cannot be continued (savedGameUsable)
    (b4mSave.grid = B4M_MAP.id),
    (b4mSave.units = b4mUnits),
    (b4mSave.cities = []),
    grid.forEach(function (e) {
      e &&
        e.city &&
        "none" !== e.city &&
        b4mSave.cities.push({ position: { x: e.x, y: e.y }, control: e.control });
    }),
    (b4mSave.battles = battles.slice()),
    (b4mSave.current_turn = {}),
    (b4mSave.current_turn.turn = currentTurn.turn),
    (b4mSave.current_turn.army = currentTurn.army),
    (b4mSave.current_turn.phase = currentTurn.phase),
    (b4mSave.current_turn.subphase = currentTurn.subphase),
    (b4mSave.followingReinforcement = followingReinforcement),
    (b4mSave.function_name = e),
    (b4mSave.play_ai_as = playAIAs),
    (b4mSave.scenario = scenarioId),
    (b4mSave.partisans = partisans.slice()),
    (b4mSave.liberationBonus = liberationBonus),
    (b4mSave.decisions = JSON.parse(JSON.stringify(decisions))),
    (b4mSave.casualties = { german: casualties.german, soviet: casualties.soviet }),
    (b4mSave.railCuts = railCuts.slice()),
    (b4mSave.cityStocks = JSON.parse(JSON.stringify(cityStocks))),
    (b4mSave.partisanGuides = partisanGuides.slice()),
    (b4mSave.partisanTowns = partisanTowns.slice()),
    (b4mSave.stayBehindPending = stayBehindPending.slice()),
    (b4mSave.stayBehindDone = stayBehindDone.slice()),
    window.localStorage.setItem("b4mSave", JSON.stringify(b4mSave))),
    hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height),
    countersHighlights.clearRect(
      0,
      0,
      canvasCountersHighlights.width,
      canvasCountersHighlights.height,
    ),
    (document.getElementById("canvas_step_reinforcement").style.display = "none"),
    (document.getElementById("step_0").style.display = "none"),
    (document.getElementById("step_redeployment_tournament").style.display = "none"),
    (document.getElementById("step_combat").style.display = "none"),
    (document.getElementById("next_step_combat").style.display = "none"),
    (document.getElementById("step_movement").style.display = "none"),
    (document.getElementById("next_step_movement").style.display = "none"),
    (document.getElementById("step_replacement").style.display = "none"),
    (document.getElementById("undo_replacement").style.display = "none"),
    (document.getElementById("next_step_replacement").style.display = "none"),
    (document.getElementById("step_special_movement").style.display = "none"),
    (document.getElementById("next_step_special_movement").style.display = "none"),
    (document.getElementById("skip_to_movement").checked = !1),
    (document.getElementById("skip_to_resolution").checked = !1),
    (document.getElementById("skip_to_other_player").checked = !1),
    (document.getElementById("skip_to_special_movement").checked = !1),
    (document.getElementById("skip_to_combat").checked = !1),
    (document.getElementById("skip_to_combat_after_redeployment").checked = !1),
    document.removeEventListener("click", handleStep0Click),
    document.removeEventListener("click", handleRedeploymentClick),
    document.removeEventListener("click", handleCombatAnnounceClick),
    document.removeEventListener("click", handleMovementClick),
    document.removeEventListener("click", handleReinforcementClick),
    document.removeEventListener("click", handleReplacementClick),
    document.removeEventListener("click", handleSpecialMovementClick));
}
function indexOfHex(e, t) {
  for (let n = 0; n < t.length; n++) if (e.equals(t[n])) return n;
  return -1;
}
function highlightHex(e, t, n) {
  const i = hexCornersPx(t);
  (e.beginPath(), (e.lineWidth = 0.1), e.moveTo(i[0].x, i[0].y));
  for (let t = 1; t < i.length; t++) e.lineTo(i[t].x, i[t].y);
  (e.lineTo(i[0].x, i[0].y),
    (e.fillStyle = n || "rgba(255, 165, 0, 0.3)"),
    e.closePath(),
    e.fill(),
    e.stroke());
}
// The hexes a unit can move to: on the German staff map a pale gold wash and, inside the hex, a gold rim on a dark
// one; on the other maps the white wash of the original
function highlightMoveHex(e, t) {
  // the white wash of the original reads well on the Red Army and painted maps; only on the pale German staff map
  // does a hex the unit can reach need the gold rim
  if ("german" !== mapArtStyle()) return void highlightHex(e, t, "rgba(255, 255, 255, 0.35)");
  const i = hexCornersPx(t),
    c = hexCenterPx(t),
    path = function (k) {
      e.beginPath();
      i.forEach(function (p, n) {
        const x = c.x + (p.x - c.x) * k,
          y = c.y + (p.y - c.y) * k;
        n ? e.lineTo(x, y) : e.moveTo(x, y);
      });
      e.closePath();
    };
  (e.save(),
    path(0.97),
    (e.fillStyle = "rgba(255, 206, 84, 0.22)"),
    e.fill(),
    path(0.86),
    (e.lineJoin = "round"),
    (e.lineWidth = 4.2),
    (e.strokeStyle = "rgba(40, 30, 10, 0.55)"),
    e.stroke(),
    (e.lineWidth = 2.2),
    (e.strokeStyle = "rgba(255, 196, 50, 0.98)"),
    e.stroke(),
    e.restore());
}
function clearHex(e, t) {
  ((e.globalCompositeOperation = "destination-out"),
    highlightHex(e, t, "black"),
    (e.globalCompositeOperation = "source-over"));
}
function drawUnit(e, t, n, i) {
  if (t.position)
    for (let e = 0; e < b4mUnits.length; e++)
      if (t.id === b4mUnits[e].id) {
        b4mUnits[e].position = { x: t.position.x, y: t.position.y };
        "shock" === b4mUnits[e].type && "setup" !== currentTurn.phase && shockArmyAppears();
        let n = grid.get(t.position);
        "german" === t.army && n && noteDamCrossing(n);
        n &&
          n.city &&
          "none" !== n.city &&
          ("german" === n.control &&
            "soviet" === t.army &&
            "soviet" === currentTurn.army &&
            cityLiberated(n, b4mUnits[e]),
          cityChangedHands(n, n.control, t.army),
          (n.control = t.army),
          "german" === t.army && partisanTowns.length > 0 && drawPartisans());
        break;
      }
  const o = counterArt(t),
    r = "full" === t.strength ? 0 : 120;
  const live = unitById(t.id);
  (e.drawImage(o.img, 120 * o.pos, r, 120, 120, n, i, 60, 60),
    drawArrivalDisc(e, t, n, i),
    t.ski && drawSkiBadge(e, n, i),
    t.nkvd && drawNkvdMarks(e, n, i, t.strength),
    // (a unit off the map, waiting to be rebuilt, is not routed)
    live && live.routed && t.position && drawRoutMark(e, n, i),
    scheduleStatusRefresh());
}
// The picture of a counter on the counter sheets (img/counters_*.png): the unit's own (sheet, pos), or, after an
// arrival or a renaming that gave it a name of its own (u.title), the picture of that name. tools/counters_render.mjs
// draws the sheets from b4mUnits and this table.
const TITLE_ART = {
  s31_vatutin_t3: { sheet: "soviets_groups", pos: 1 },
  s2gc_arrive_t2: { sheet: "soviets_groups", pos: 3 },
  s1gc_arrive_t4: { sheet: "soviets_groups", pos: 4 },
  s2gc_rename_t6: { sheet: "soviets_groups", pos: 5 },
};
function counterArt(t) {
  const u = unitById(t.id) || t,
    a = (u.title && TITLE_ART[u.title]) || u;
  return { img: document.getElementById(a.sheet || ("soviet" === u.army ? "soviets" : "germans")), pos: a.pos };
}
// The turn of arrival in a small yellow disc at the top left (as on the counters of the reinforcements): drawn by the
// game, as the turn differs with the scenario. On a unit that arrives in this scenario while it waits off the map, and
// on one that has arrived in this game (u.arrived).
function drawArrivalDisc(ctx, t, x, y) {
  const u = unitById(t.id) || t,
    turn = u.arrived || (!u.position && !u.absent && arrivalTurnOf(u.id));
  if (!turn) return;
  (ctx.save(),
    ctx.beginPath(),
    ctx.arc(x + 7.5, y + 7.5, 4.5, 0, 2 * Math.PI),
    (ctx.fillStyle = "#f6d24a"),
    ctx.fill(),
    (ctx.fillStyle = "#222222"),
    (ctx.font = "bold 6.5px Arial, sans-serif"),
    (ctx.textAlign = "center"),
    (ctx.textBaseline = "middle"),
    ctx.fillText(String(turn), x + 7.5, y + 7.75),
    ctx.restore());
}
// Draw a unit again where it stands (a new name, a new strength)
function redrawUnit(u) {
  if (!u.position) return;
  const h = grid.get(u.position),
    c = hexCenterPx(h);
  (clearUnit(board, u, c.x - 40, c.y - 40), placeUnitOn(u, h));
}
function clearUnit(e, t, n, i) {
  for (let e = 0; e < b4mUnits.length; e++)
    if (t.id === b4mUnits[e].id) {
      b4mUnits[e].position = null;
      break;
    }
  (e.clearRect(n, i, 80, 80), scheduleStatusRefresh());
}
// Units being animated, and the hexes they are heading to
let unitsMoving = 0,
  pendingDestinations = [],
  queuedProgressClick = null;
function isPendingDestination(e) {
  return pendingDestinations.some(function (t) {
    return t.x === e.x && t.y === e.y;
  });
}
function finishUnitMove(e) {
  tulaCheck(!1);
  ((unitsMoving = Math.max(0, unitsMoving - 1)),
    e &&
      (pendingDestinations = pendingDestinations.filter(function (t) {
        return t !== e;
      })));
  if (0 === unitsMoving && queuedProgressClick) {
    const e = queuedProgressClick;
    ((queuedProgressClick = null), e.click());
  }
}
// A button that moves the game on (next battle, next phase, undo) waits until every unit has stopped moving:
// clicked too early, it is held and clicked again as soon as the last unit arrives
document.addEventListener(
  "click",
  function (e) {
    if (0 === unitsMoving || !e.target || !e.target.closest) return;
    const t = e.target.closest(".next, .next_battle_button");
    t && (e.preventDefault(), e.stopImmediatePropagation(), (queuedProgressClick = t));
  },
  !0,
);
// A unit retreating through a city does not take it: only the hex where the retreat ends counts
function keepCityControl(e, t) {
  const n = grid.get(e),
    i = n && n.control;
  (cityChangeQuiet++, t(), cityChangeQuiet--, n && n.city && "none" !== n.city && (n.control = i));
}
function moveUnit(e, t, n, retreat, chain) {
  // Copy the route now: a caller may later change the objects it passed (resolveNextBattle reuses
  // initialDefendingUnitPosition), which used to send an advancing unit onto the next defender
  t = t.map(function (e) {
    return { x: e.x, y: e.y };
  });
  const s = t.length > 0 ? t[t.length - 1] : null,
    route = t.slice();
  // a German retreat keeps its record across the legs the partisans add to it (see partisanAmbush)
  retreat && "german" === e.army && ((chain = chain || { from: { x: e.position.x, y: e.position.y }, route: [], notes: [] }), (chain.route = chain.route.concat(route)));
  (unitsMoving++, s && pendingDestinations.push(s));
  const mv = b4mUnits[b4mUnitsIndex(e)];
  (mv && (mv.moved = !0), t.length > 0 && soundMove(e));
  // its marks stay with the counter until it stops
  unitDisplayPos[e.id] = { x: e.position.x, y: e.position.y };
  let i = { x: e.position.x, y: e.position.y },
    o = hexCenterPx(Hex(i)),
    r = null;
  setTimeout(function () {
    let a = setInterval(function () {
      if (0 === t.length) {
        (n &&
          countersHighlights.drawImage(
            document.getElementById("check_counter"),
            o.x - 40,
            o.y - 40,
            80,
            80,
          ),
          clearInterval(a),
          delete unitDisplayPos[e.id]);
        // a German unit in retreat does not sweep the band where it ends: it retreats again
        if (!(chain && retreatGoesOn(e, chain))) {
          retreat || "german" !== e.army || partisanSweep(e);
          // the banner of the partisans would hide that of an air attack: the bombing becomes its last line
          const mv = b4mUnits[b4mUnitsIndex(e)],
            bombed = mv && mv.bombed;
          airInterdiction(e, chain ? chain.route : route, retreat);
          chain &&
            (chain.notes.length &&
              mv &&
              mv.bombed !== bombed &&
              chain.notes.push(L("Bombed in its retreat: +" + INTERDICTION_FATIGUE + " fatigue.", "撤退中又遭空袭：疲劳 +" + INTERDICTION_FATIGUE + "。")),
            ambushBanner(chain));
        }
        (refreshStatusMarkers(), finishUnitMove(s));
        return;
      }
      (clearUnit(board, e, o.x - 40, o.y - 40),
        r && r.id !== e.id && drawUnit(board, r, o.x - 30, o.y - 30),
        (i = t.shift()),
        (r = lookupUnit(Hex(i))),
        (o = hexCenterPx(Hex(i))),
        (e.position = { x: i.x, y: i.y }),
        (unitDisplayPos[e.id] = { x: i.x, y: i.y }),
        refreshStatusMarkers(),
        retreat && t.length > 0
          ? keepCityControl(i, function () {
              drawUnit(board, e, o.x - 30, o.y - 30);
            })
          : drawUnit(board, e, o.x - 30, o.y - 30));
      // the partisans fall on a German column in retreat in every band hex it enters; destroyed, it stops there
      chain && !chain.dead && hasPartisan(i) && !partisanAmbush(e, partisanAt(i), chain, 0 === t.length, r) && (t.length = 0);
    }, 300);
  }, 100);
}
function lookupUnit(e) {
  if (e)
    for (const t of b4mUnits)
      if (t.position && e.equals(t.position)) {
        let e = {
          id: t.id,
          pos: t.pos,
          army: t.army,
          type: t.type,
          size: t.size,
          combatFull: t.combatFull,
          combatReduced: t.combatReduced,
          movement: t.movement,
          strength: t.strength,
          sheet: t.sheet,
          ski: t.ski,
          fatigue: t.fatigue,
          nkvd: t.nkvd,
          routed: !!t.routed,
        };
        return (t.position && (e.position = { x: t.position.x, y: t.position.y }), e);
      }
  return null;
}
// In an enemy zone of control: next to an enemy unit. A routed unit has none: the enemy may move and trace its lines of
// communication past it, and retreat next to it.
function isEZOC(e, t) {
  const n = "soviet" === t ? "german" : "soviet";
  for (const t of grid.neighborsOf(e)) {
    const u = lookupUnit(t);
    if (u && u.army === n && !u.routed) return !0;
  }
  return !1;
}
function drawPositionedUnits() {
  (hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height),
    countersHighlights.clearRect(
      0,
      0,
      canvasCountersHighlights.width,
      canvasCountersHighlights.height,
    ),
    board.clearRect(0, 0, canvasBoard.width > B4M_MAP.boardSplit ? B4M_MAP.boardSplit : canvasBoard.width, canvasBoard.height));
  cityChangeQuiet++;
  for (let e = 0; e < b4mUnits.length; e++)
    if (b4mUnits[e].position) {
      let t = Hex(b4mUnits[e].position),
        n = hexCenterPx(t);
      drawUnit(board, b4mUnits[e], n.x - 30, n.y - 30);
    }
  (cityChangeQuiet--, drawPartisans());
}
function drawAvailableUnits(e, t) {
  if (t && t.length > 0) {
    let n = 70 * t.length;
    ((e.width = n > 300 ? n : 300), (e.height = 80));
    let i = e.getContext("2d");
    for (let e = 0; e < t.length; e++)
      for (let n = 0; n < b4mUnits.length; n++)
        if (t[e].id === b4mUnits[n].id) {
          drawUnit(i, b4mUnits[n], 65 * e + 10, 10);
          break;
        }
    const o = document.getElementById("frame");
    i.drawImage(o, 0, 0, 128, 128, 8, 8, 64, 64);
  } else {
    ((e.width = 300), (e.height = 80), e.getContext("2d").clearRect(0, 0, e.width, e.height));
  }
}
// ---------------------------------------------------------------- German offensive power (DECISIONS 2026-12-02)
// research/german_offensive_power_1941.md. For Typhoon Army Group Centre laid in one issue of ammunition and fuel for
// some 300 km of advance, and its panzer groups had been brought back to 50 to 100 per cent of their tanks; within the
// first week the stocks ran down (Panzer Group 3 stood still for want of fuel on 4-5 October), and when the weather
// broke on 9-11 October the supply columns hardly got through. So the opening blow is the strongest: a German attack
// on a turn that begins before 9 October 1941 multiplies its ratio by the power of that period; later, ×1 (the user's
// minimal version, 2 December: "the first turn ×1.5, even ×2, and then always 1"). The periods go by date, not by turn
// number: if the turns are given other dates, the turns follow by themselves. The counters keep their strength and the
// defence is not touched; it is not the fatigue (the wear of the troops) nor the mud (the roads).
// [the first day after the period, its power, why]
const OFFENSIVE_POWER = [
  { before: [1941, 10, 9], p: 2, en: "stocks built up before Typhoon (one issue of ammunition, fuel for some 300 km of advance, the panzer groups refitted)", zh: "“台风”战役发起前的物资储备（弹药一个基数、可供推进约 300 公里的油料，各装甲集群补充了坦克）" },
];
// the day a turn begins, from the dates of the turns in words (MOSCOW_FALL_DATES: "2 October")
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function turnStartDate(turn) {
  const m = /^(\d+) (\w+)/.exec(MOSCOW_FALL_DATES[turn] || "");
  return m ? new Date(1941, MONTH_NAMES.indexOf(m[2]), +m[1]) : null;
}
function dateOf(ymd) {
  return new Date(ymd[0], ymd[1] - 1, ymd[2]);
}
// the period of the offensive power a turn falls in (null: ×1)
function offensivePeriod(turn) {
  const d = turnStartDate(turn || currentTurn.turn);
  return (
    (d &&
      OFFENSIVE_POWER.find(function (o) {
        return d < dateOf(o.before);
      })) ||
    null
  );
}
function offensivePower(turn) {
  const o = offensivePeriod(turn);
  return o ? o.p : 1;
}
// the turns of this scenario with a power other than ×1, in words: "turn 1" / "第 1 回合" (none: "")
function offensiveTurnsText(zh) {
  const ts = [];
  for (let t = 1; t <= LAST_TURN; t++) 1 !== offensivePower(t) && ts.push(t);
  return ts.length ? (zh ? "第 " + ts.join("、") + " 回合" : (ts.length > 1 ? "turns " : "turn ") + ts.join(", ")) : "";
}
// "×1.5" (the power as printed: ×0.75, never ×.75)
function offensivePowerText(turn) {
  return "×" + offensivePower(turn);
}
// the badge of a German attack in the battle panel, and its tooltip
function offensivePowerTip(turn) {
  const o = offensivePeriod(turn);
  return L(
    "German offensive power " + offensivePowerText(turn) + (o ? ", " + o.en : "") + ". A German attack multiplies its ratio by it; the counters keep their strength and the defence is not affected.",
    "德军攻势力 " + offensivePowerText(turn) + (o ? "：" + o.zh : "") + "。德军进攻时，战斗力比乘以这个数；算子战斗力不变，防守不受影响。",
  );
}
function computeBattleOdds() {
  if (battle) {
    let e = grid.get(battle.defendingUnit.position),
      t = [];
    const skiAttack =
      isWinterTurn() &&
      battle.attackingUnits.some(function (e) {
        return e.ski;
      });
    // a fortified line: one column for a Russian defender, not added to the forest under it; a German defender
    // has the land under the line (DECISIONS 2026-11-29, plan B). A forest: one column, none against ski troops
    // in winter, a German-held line in a forest as well.
    "fortification" === e.terrain && "soviet" === battle.defendingUnit.army
      ? t.push("fortification")
      : forestHex(e) && !skiAttack && t.push("forest");
    isMajorCity(e) && t.push("major");
    // water: every attacker must be across it, and the one with the least water counts (one not across: none)
    let water = null,
      waterCols = 3;
    for (const a of battle.attackingUnits) {
      const k = waterKind(e, a.attackFrom),
        c = k ? MODIFIER_COLUMNS[k] || 1 : 0;
      c < waterCols && ((waterCols = c), (water = k));
    }
    water && t.push(water);
    let i = 0,
      f = 0;
    for (const e of battle.attackingUnits) {
      let t = "full" === e.strength ? e.combatFull : e.combatReduced;
      (3 !== currentTurn.turn && 4 !== currentTurn.turn) || "tank" !== e.type || (t /= 2);
      // attacking, a merely tired unit still fights at full strength; an exhausted one at half (a spent one cannot attack)
      const n = t * attackFatigueFactor(e);
      ((f += t - n), (i += n));
    }
    const s =
        "full" === battle.defendingUnit.strength
          ? battle.defendingUnit.combatFull
          : battle.defendingUnit.combatReduced,
      // a spent or a routed defender at half (once, not twice)
      d = s * defenceFactor(battle.defendingUnit);
    // partisans guiding the Red Army around the defender give one column
    battle.partisanBonus =
      battle.attackingUnits.length > 0 &&
      "soviet" === battle.attackingUnits[0].army &&
      partisanGuides.some(function (e) {
        return e.turn === currentTurn.turn && Hex(e).distance(Hex(battle.defendingUnit.position)) <= 1;
      })
        ? 1
        : 0;
    // German attackers fight with the offensive power of the turn (offensivePower): the strength stays that of the
    // counters, the ratio is multiplied
    battle.offensivePower = battle.attackingUnits.length > 0 && "german" === battle.attackingUnits[0].army ? offensivePower() : 1;
    // the ratio of combat strength, and the column it reaches (not more): 0 is 1:2 … 6 is 6:1, 7 and 8 the columns
    // beyond the table (9:1, 12:1); -1 below 1:2
    const ratio = d > 0 ? (i * battle.offensivePower) / d : 99;
    let o = -1;
    for (let k = 0; k < CRT_THRESHOLDS.length; k++) ratio + 1e-9 >= CRT_THRESHOLDS[k] && (o = k);
    ((battle.ratio = ratio),
      (battle.rawColumn = o),
      (battle.attackingStrength = i),
      (battle.defendingStrength = d),
      (battle.attackFatigueLoss = f),
      (battle.defendFatigueLoss = s - d),
      (battle.modifiers = t),
      // the defences of the capital: an attack on the Russian garrison of Moscow loses a second column
      (battle.moscowDefence = "moscow" === e.city && "soviet" === battle.defendingUnit.army && !moscowRuined() ? 1 : 0),
      (battle.modifierColumns = t.reduce(function (s, m) {
        return s + (MODIFIER_COLUMNS[m] || 1);
      }, 0)));
    // the shifts first, then the cap at 6:1; below 1:2 (the ratio itself, or after the shifts) no attack
    const shifted = o - battle.modifierColumns + battle.partisanBonus - battle.moscowDefence;
    battle.oddsColumn = o < 0 || shifted < 0 ? -1 : Math.min(CRT_COLUMNS.length - 1, shifted);
  }
}
function refreshBattles() {
  (hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height),
    countersHighlights.clearRect(
      0,
      0,
      canvasCountersHighlights.width,
      canvasCountersHighlights.height,
    ));
  const e = battles.slice();
  battle && (computeBattleOdds(), e.push(battle));
  for (const t of e) {
    let e = grid.get(t.defendingUnit.position);
    highlightHex(hexHighlights, e);
    let n = grid.neighborsOf(e),
      i = hexCornersPx(e);
    for (let o = 0; o < n.length; o++) {
      let r = lookupUnit(n[o]);
      if (
        r &&
        r.army !== t.defendingUnit.army &&
        t.attackingUnits.filter((e) => e.id === r.id).length > 0
      ) {
        highlightHex(hexHighlights, n[o]);
        let t = i[o],
          r = o < 5 ? i[o + 1] : i[0];
        countersHighlights.drawImage(
          arrows,
          o * arrows.height,
          0,
          arrows.height,
          arrows.height,
          (t.x + r.x) / 2 - arrows.height / 4,
          (t.y + r.y) / 2 - arrows.height / 4,
          arrows.height / 2,
          arrows.height / 2,
        );
      }
    }
  }
  updateDashboardCombat();
}
function updateDashboardCombat() {
  if (
    ((document.getElementById("dashboard_combat").innerHTML = ""), battles.length > 0 || battle)
  ) {
    ("" === playAIAs || playAIAs !== currentTurn.army
      ? (document.getElementById("step_combat_tip").innerText =
          "Upon choosing a defending unit, all compatible attacking units are selected. Adjust the ones taking part in this battle by clicking on them. Then, add each battle to the stack.")
      : (document.getElementById("step_combat_tip").innerText =
          "The enemy is announcing the battles of this turn..."),
      (document.getElementById("skip_combat").style.display = "none"),
      (document.getElementById("skip_to_movement").checked = !1),
      (document.getElementById("skip_announce").style.display = "none"),
      (document.getElementById("next_step_combat").style.display = "none"),
      (document.getElementById("skip_to_resolution").checked = !1),
      (document.getElementById("next_step_resolve_battles").style.display = "none"),
      (document.getElementById("dashboard_combat").innerHTML =
        '<table class="table_battle"></table>'));
    for (let e = 0; e < battles.length; e++) {
      let t = document.createElement("tr");
      t.setAttribute("id", "row" + new Date().getTime() + "_" + e);
      const n =
          '<td class="cell_attackers">' +
          strengthHtml(battles[e].attackingUnits[0].army, battles[e].attackingStrength, battles[e].attackFatigueLoss) +
          "</td>",
        i =
          '<td class="cell_defender">' +
          strengthHtml(battles[e].defendingUnit.army, defenderStrengthOf(battles[e]), battles[e].defendFatigueLoss) +
          "</td>";
      let o = '<td class="cell_modifiers">';
      o += modifiersHtml(battles[e]);
      ((o += "</td>"),
        (t.innerHTML = n + i + o + '<td class="cell_odds">' + oddsCellHtml(battles[e]) + "</td>"));
      let r = document.createElement("td");
      if (
        (r.setAttribute("class", "cell_action"), "" === playAIAs || playAIAs !== currentTurn.army)
      ) {
        let t = document.createElement("i");
        (t.setAttribute("id", new Date().getTime() + "_" + e),
          t.setAttribute("class", "fa fa-minus-circle"),
          t.setAttribute("style", "font-size: 1.4em;"),
          t.setAttribute("aria-hidden", "true"),
          t.addEventListener("click", function (e) {
            e.stopPropagation();
            const t = parseInt(RegExp("[0-9]+_([0-9]+)", "g").exec(this.id)[1]);
            (battles.splice(t, 1), refreshBattles());
          }),
          r.appendChild(t));
      }
      (t.appendChild(r),
        t.addEventListener("click", function (e) {
          if ("announce" !== currentTurn.subphase) return;
          e.stopPropagation();
          const t = "rgba(0, 0, 255, 0.25)",
            n = parseInt(RegExp("row[0-9]+_([0-9]+)", "g").exec(this.id)[1]);
          (refreshBattles(),
            "" !== playAIAs &&
              playAIAs === currentTurn.army &&
              ((document.getElementById("step_combat_tip").innerText =
                "The enemy has announced all the battles for this turn. Click below to highlight each battle or proceed to the resolution."),
              (document.getElementById("step_combat_tip").style.display = "block"),
              (document.getElementById("next_step_resolve_battles").style.display = "block")),
            (document.querySelector(
              ".table_battle > tr:nth-child(" + (n + 1) + ")",
            ).style.backgroundColor = t));
          for (const e of battles[n].attackingUnits)
            highlightHex(hexHighlights, grid.get(e.position), t);
          const i = grid.get(battles[n].defendingUnit.position);
          (highlightHex(hexHighlights, i, t),
            scrollToHex(i));
        }),
        document.getElementById("dashboard_combat").firstChild.appendChild(t));
    }
    if (battle) {
      let e = document.createElement("table");
      (e.setAttribute("class", "table_battle"),
        e.setAttribute("style", "background-color: rgba(255, 255, 255, 0.2)"));
      let t = document.createElement("tr");
      const n =
          '<td class="cell_attackers">' +
          strengthHtml(battle.attackingUnits[0].army, battle.attackingStrength, battle.attackFatigueLoss) +
          "</td>",
        i =
          '<td class="cell_defender">' +
          strengthHtml(battle.defendingUnit.army, defenderStrengthOf(battle), battle.defendFatigueLoss) +
          "</td>";
      let o = '<td class="cell_modifiers">';
      o += modifiersHtml(battle);
      ((o += "</td>"),
        (t.innerHTML = n + i + o + '<td class="cell_odds">' + oddsCellHtml(battle) + "</td>"));
      let r = document.createElement("td");
      if (
        (r.setAttribute("class", "cell_action"), "" === playAIAs || playAIAs !== currentTurn.army)
      ) {
        let e = document.createElement("i");
        (e.setAttribute("id", "add_battle_button"),
          e.setAttribute("class", "fa fa-plus-circle"),
          e.setAttribute("style", "font-size: 1.4em;"),
          e.setAttribute("aria-hidden", "true"),
          r.appendChild(e),
          r.addEventListener("click", function (e) {
            (e.stopPropagation(),
              battle.oddsColumn >= 0 && (battles.push(battle), (battle = null), refreshBattles()));
          }));
      }
      (t.appendChild(r),
        e.appendChild(t),
        document.getElementById("dashboard_combat").appendChild(e));
    } else
      ("" !== playAIAs && playAIAs === currentTurn.army) ||
        ((document.getElementById("skip_announce").style.display = "block"),
        (document.getElementById("skip_to_resolution").onclick = function () {
          ((document.getElementById("next_step_resolve_battles").style.display = this.checked
            ? "block"
            : "none"),
            (document.getElementById("next_step_resolve_battles").onclick = combatResolvePhase));
        }));
  } else
    ((document.getElementById("step_combat").style.display = "block"),
      (document.getElementById("step_combat_tip").innerText =
        "Announce all the battles of this turn: click an enemy unit, and every unit of yours next to it that can attack joins in; click one of them to leave it out or bring it back, then press + (or skip combat and go to the movement phase)."),
      (document.getElementById("step_combat_tip").style.display = "block"),
      (document.getElementById("skip_combat").style.display = "block"),
      (document.getElementById("skip_announce").style.display = "none"),
      (document.getElementById("skip_to_resolution").checked = !1),
      (document.getElementById("next_step_resolve_battles").style.display = "none"));
}
let currentTurn = { turn: 0, army: "german", phase: "", subphase: "" };
function setTurnInfo() {
  // the hexes of the sector of Army Group North out of the game on this turn (before drawSeason shades them)
  applyTurnOff(currentTurn.turn);
  let e = "";
  switch (currentTurn.turn) {
    case 1:
      e = "October 2nd, 1941 - Turn 1/" + LAST_TURN;
      break;
    case 2:
      e = "October 10th, 1941 - Turn 2/" + LAST_TURN;
      break;
    case 3:
      e = "October 17th, 1941 - Turn 3/" + LAST_TURN + " (Mud)";
      break;
    case 4:
      e = "November 1st, 1941 - Turn 4/" + LAST_TURN + " (Mud)";
      break;
    case 5:
      e = "November 16th, 1941 - Turn 5/" + LAST_TURN;
      break;
    case 6:
      e = "November 23rd, 1941 - Turn 6/" + LAST_TURN;
      break;
    case 7:
      e = "December 1st, 1941 - Turn 7/" + LAST_TURN;
      break;
    case 8:
      e = "December 5th, 1941 - Turn 8/" + LAST_TURN + " (Winter)";
      break;
    case 9:
      e = "December 15th, 1941 - Turn 9/" + LAST_TURN + " (Winter)";
      break;
    default:
      console.log("ERROR - Invalid turn: ", currentTurn);
  }
  document.getElementById("turn_info_title").innerText = L(e, turnTitleZh(currentTurn.turn));
  const w = document.getElementById("turn_info_weather");
  (w && (w.innerText = L(WEATHER[currentTurn.turn], WEATHER_ZH[currentTurn.turn]) || ""), drawSeason(), applyMapArt(), refreshAirInfo());
}
function turn1GermanSetupPhase() {
  // the detachments fighting behind the German lines since the summer
  partisans = INITIAL_PARTISANS.map(function (b) {
    return { x: b.x, y: b.y, strength: b.strength, acted: !1 };
  });
  ((currentTurn = { turn: 1, army: "german", phase: "setup", subphase: "" }),
    (document.getElementById("turn_info").style.display = "block"),
    (document.getElementById("layer_toolbar").style.display = "block"),
    setTurnInfo(),
    (document.getElementById("step_0_tip").innerText =
      "german" !== playAIAs
        ? "Set up one full-strength German unit on each hex containing a black cross."
        : "The German army sets up one full-strength unit on each hex containing a black cross."),
    (document.getElementById("step_0").style.display = "block"),
    drawPartisans());
  // One unit on each black cross: the German units on the map on 2 October. Those that arrive (js/mapdata.js,
  // unitEvents) come on their entry hexes: the XLVIII Motorised Corps now, from Rylsk on the southern edge (it is
  // put there for the player and for the computer alike), Higher Command XXXIV on turn 2. A Russian unit that never
  // arrives in this scenario is out of it.
  markAbsentUnits();
  const later = function (u) {
    return "german" === u.army && arrivalTurnOf(u.id) > 0;
  };
  unitEventsAtTurnStart("german");
  for (const ev of unitEventsAt("arrive", 1, "german"))
    document.getElementById("step_0_tip").innerText += L(
      " The " + eventUnitName(ev) + " is already on the map: it comes in on its arrival hex" + (ev.place ? ", at " + ev.place.en : "") + ".",
      eventUnitName(ev) + "已经在图上：它在自己的到达格入场" + (ev.place ? "（" + ev.place.zh + "一带）" : "") + "。",
    );
  let e = document.getElementById("canvas_step_0"),
    t = b4mUnits.filter(function (e) {
      return "german" === e.army && !later(e);
    });
  (drawAvailableUnits(e, t),
    (handleStep0 = function (n, unit) {
      let i = grid.get(n);
      if (i && i.germanStart) {
        let n = hexCenterPx(i),
          o = lookupUnit(i);
        if (o)
          (clearUnit(board, o, n.x - 40, n.y - 40),
            countersHighlights.clearRect(n.x - 40, n.y - 40, 80, 80),
            t.unshift(o),
            drawAvailableUnits(e, t));
        else {
          const k = unit ? t.indexOf(unit) : 0;
          if (k < 0) return;
          let o = t.splice(k, 1)[0];
          ((o.position = { x: i.x, y: i.y }),
            drawUnit(board, o, n.x - 30, n.y - 30),
            countersHighlights.drawImage(
              document.getElementById("delete_counter"),
              n.x - 40,
              n.y - 40,
              80,
              80,
            ),
            drawAvailableUnits(e, t));
        }
      }
      0 === t.length
        ? tournamentMode
          ? ((document.getElementById("next_step_0_tournament").style.display = "block"),
            (document.getElementById("next_step_0_tournament_button").onclick = redeploymentPhase))
          : ((document.getElementById("next_step_0").style.display = "block"),
            (document.getElementById("next_step_0_button").onclick = combatAnnouncePhase))
        : ((document.getElementById("next_step_0").style.display = "none"),
          (document.getElementById("next_step_0_tournament").style.display = "none"));
    }),
    (handleStep0Click = function (e) {
      if ("counters_highlights" === e.target.id) {
        const t = pickHex(e);
        handleStep0(t);
      }
    }));
  if ("german" !== playAIAs) document.addEventListener("click", handleStep0Click);
  else {
    // one of the set-ups of the computer (js/mapdata.js, deploy.aiSetups: the hex of each unit); a unit a second, in the
    // order of the units
    const e = B4M_MAP.deploy.aiSetups[Math.floor(B4M_MAP.deploy.aiSetups.length * Math.random())],
      order = t.filter(function (u) {
        return e[u.id];
      });
    for (let k = 0; k < order.length; k++)
      setTimeout(
        function () {
          const h = { x: e[order[k].id][0], y: e[order[k].id][1] };
          (scrollToHex(grid.get(h), !0), handleStep0(h, order[k]));
        },
        1e3 * (k + 1),
      );
  }
}
let hexSelectedForRedeployment = null;
// the start hex of a Russian reserve army the tournament lets redeploy (js/mapdata.js, deploy.tournamentReserve)
function tournamentReserveStart(id) {
  const u = b4mDefaultUnits.find(function (e) {
    return e.id === id;
  });
  return { x: u.position.x, y: u.position.y };
}
function redeploymentPhase(e) {
  (e && e.stopPropagation(),
    cleanAndSaveBeforeNewPhase("redeploymentPhase"),
    (currentTurn.army = "soviet"),
    (currentTurn.phase = "redeployment"),
    (currentTurn.subphase = ""),
    (document.getElementById("step_redeployment_tournament").style.display = "block"),
    (document.getElementById("next_step_redeployment_tournament").style.display = "none"),
    "" === playAIAs || playAIAs !== currentTurn.army
      ? ((document.getElementById("step_redeployment_tournament_tip").innerText =
          'Redeploy some, none or all three Russian "reserve" armies  located in the highlighted hexes.'),
        (document.getElementById("skip_redeployment_tournament").style.display = "block"),
        (document.getElementById("undo_redeployment_tournament").style.display = "inline-block"))
      : ((document.getElementById("step_redeployment_tournament_tip").innerText = ""),
        (document.getElementById("skip_redeployment_tournament").style.display = "none"),
        (document.getElementById("undo_redeployment_tournament").style.display = "none")),
    (document.getElementById("skip_to_combat_after_redeployment").onclick = function () {
      ((document.getElementById("next_step_redeployment_tournament").style.display = this.checked
        ? "block"
        : "none"),
        (document.getElementById("next_step_redeployment_tournament").onclick =
          combatAnnouncePhase),
        (document.getElementById("undo_redeployment_tournament").style.display = this.checked
          ? "none"
          : "inline-block"));
    }),
    (hexSelectedForRedeployment = null));
  // a Russian unit on the start hex of a reserve army can be redeployed
  const t = B4M_MAP.deploy.tournamentReserve.map(function (id) {
      return tournamentReserveStart(id);
    }),
    n = function () {
      t.forEach(function (e) {
        const t = lookupUnit(Hex(e));
        t &&
          "soviet" === t.army &&
          t.position.x === e.x &&
          t.position.y === e.y &&
          highlightHex(hexHighlights, Hex(e));
      });
    };
  n();
  const i = function (e) {
      "off" === e.terrain ||
        lookupUnit(e) ||
        highlightMoveHex(hexHighlights, e);
    },
    o = function (e) {
      const o = Hex(grid.get(e)),
        r = lookupUnit(o);
      if (hexSelectedForRedeployment) {
        if (
          !lookupUnit(o) &&
          "off" !== o.terrain &&
          inZone("tournament", o)
        ) {
          hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height);
          const e = hexCenterPx(hexSelectedForRedeployment);
          let t = lookupUnit(hexSelectedForRedeployment);
          ((t.position.x = o.x), (t.position.y = o.y), clearUnit(board, t, e.x - 40, e.y - 40));
          const i = hexCenterPx(o);
          (drawUnit(board, t, i.x - 30, i.y - 30),
            countersHighlights.drawImage(
              document.getElementById("check_counter"),
              i.x - 40,
              i.y - 40,
              80,
              80,
            ),
            (hexSelectedForRedeployment = null),
            n());
        }
      } else if (
        (hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height),
        n(),
        o &&
          r &&
          "soviet" === r.army &&
          t.filter(function (e) {
            return r.position.x === e.x && r.position.y === e.y;
          }).length > 0)
      ) {
        hexSelectedForRedeployment = o;
        for (const z of B4M_MAP.zones.tournament) i(grid.get({ x: z[0], y: z[1] }));
      }
    };
  handleRedeploymentClick = function (e) {
    const t = pickHex(e);
    o(t);
  };
  if ("" === playAIAs || playAIAs !== currentTurn.army)
    document.addEventListener("click", handleRedeploymentClick);
  else {
    hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height);
    // the plans of the computer: which reserve army goes where (a city or a named place)
    const e = [
      [],
      [
        ["s16", "vyazma"],
        ["s43", "ai_detchino"],
        ["s30", "ai_khvastovichi"],
      ],
      [["s43", "ai_ilyinskoye"]],
      [
        ["s43", "kaluga"],
        ["s30", "orel"],
      ],
    ][Math.floor(4 * Math.random())].map(function (m) {
      return [tournamentReserveStart(m[0]), spotPos(m[1])];
    });
    if (e.length > 0) {
      document.getElementById("step_redeployment_tournament_tip").innerText =
        "The enemy has decided to redeploy " +
        e.length +
        " unit" +
        (e.length > 1 ? "s" : "") +
        " for this turn.";
      for (let t = 0; t < e.length; t++)
        setTimeout(
          function () {
            (scrollToHex(grid.get(e[t][0])),
              o(e[t][0]),
              o(e[t][1]),
              t === e.length - 1 &&
                ((document.getElementById("next_step_redeployment_tournament").style.display =
                  "block"),
                (document.getElementById("next_step_redeployment_tournament").onclick =
                  combatAnnouncePhase)));
          },
          2e3 * (t + 1),
        );
    } else
      ((document.getElementById("step_redeployment_tournament_tip").innerText =
        "The enemy has decided to not redeploy any unit for this turn."),
        (document.getElementById("next_step_redeployment_tournament").style.display = "block"),
        (document.getElementById("next_step_redeployment_tournament").onclick =
          combatAnnouncePhase));
  }
}
let battles = [],
  battle = null,
  battleResult = "",
  currentBattle = null;
function combatAnnouncePhase(e) {
  e && e.stopPropagation();
  // before the battles are announced, the defender may blow a dam (full-map talk 14); in a tournament the German turn
  // follows the Russian redeployment. A computer turn waits here for a human defender.
  {
    const attacker = tournamentMode && "soviet" === currentTurn.army && "redeployment" === currentTurn.phase ? "german" : currentTurn.army;
    if (gateDamEvents("combat", currentTurn.turn, "german" === attacker ? "soviet" : "german", combatAnnouncePhase)) return;
  }
  (cleanAndSaveBeforeNewPhase("combatAnnouncePhase"),
    tournamentMode &&
      "soviet" === currentTurn.army &&
      "redeployment" === currentTurn.phase &&
      (currentTurn.army = "german"),
    (currentTurn.phase = "combat"),
    (currentTurn.subphase = "announce"),
    (document.querySelector("#step_combat > div.hud_title > img").src =
      "img/" + currentTurn.army + "_turn_hd.png"),
    (document.getElementById("step_combat").style.display = "block"),
    "" === playAIAs || playAIAs !== currentTurn.army
      ? ((document.getElementById("step_combat_tip").innerText =
          "Announce all the battles of this turn: click an enemy unit, and every unit of yours next to it that can attack joins in; click one of them to leave it out or bring it back, then press + (or skip combat and go to the movement phase)."),
        (document.getElementById("skip_combat").style.display = "block"),
        (document.getElementById("skip_to_movement").onclick = function () {
          ((document.getElementById("next_step_combat").style.display = this.checked
            ? "block"
            : "none"),
            (document.getElementById("next_step_combat").onclick = movementPhase));
        }))
      : ((document.getElementById("step_combat_tip").innerText =
          "The enemy is announcing the battles of this turn..."),
        (document.getElementById("skip_combat").style.display = "none")),
    (document.getElementById("step_combat_tip").style.display = "block"));
  const t = function (e, t) {
      for (const n of t) for (const t of n.attackingUnits) if (e.id === t.id) return !0;
      return !1;
    },
    n = function (e) {
      const n = "german" === currentTurn.army ? "soviet" : "german";
      let i = grid.get(e);
      if (!i) return;
      let o = lookupUnit(i),
        r = grid.neighborsOf(i);
      if (
        o &&
        o.army === n &&
        !(function (e, t) {
          for (const n of t) if (e.id === n.defendingUnit.id) return !0;
          return !1;
        })(o, battles)
      ) {
        if (!battle || battle.defendingUnit.id !== o.id) {
          battle = null;
          let e = [];
          for (let i = 0; i < r.length; i++) {
            let o = lookupUnit(r[i]);
            o &&
              o.army !== n &&
              !t(o, battles) &&
              canAttack(o) &&
              ((o.attackFrom = toNeighborsDirections[i]), e.push(o));
          }
          (e.length > 0 && (battle = { attackingUnits: e, defendingUnit: o }), refreshBattles());
        }
      } else {
        if (o && o.army !== n && battle && !t(o, battles) && canAttack(o))
          if (battle.attackingUnits.filter((e) => e.id === o.id).length > 0)
            ((battle.attackingUnits = battle.attackingUnits.filter((e) => e.id !== o.id)),
              0 === battle.attackingUnits.length && (battle = null));
          else {
            let e = !1;
            for (let t = 0; t < r.length; t++) {
              let n = lookupUnit(r[t]);
              if (n && n.id === battle.defendingUnit.id) {
                ((o.attackFrom = fromNeighborsDirections[t]), (e = !0));
                break;
              }
            }
            e ? battle.attackingUnits.push(o) : (battle = null);
          }
        else battle = null;
        refreshBattles();
      }
    };
  handleCombatAnnounceClick = function (e) {
    if ("counters_highlights" === e.target.id) {
      const t = pickHex(e);
      n(t);
    }
  };
  const i = function () {
    const e = "german" === currentTurn.army ? "soviet" : "german";
    let n = [];
    const i = function (i) {
      const o = grid.neighborsOf(Hex(i.position));
      battle = null;
      let r = [];
      for (let i = 0; i < o.length; i++) {
        let a = lookupUnit(o[i]);
        a && a.army !== e && !t(a, n) && canAttack(a) && ((a.attackFrom = toNeighborsDirections[i]), r.push(a));
      }
      // the computer attacks at 2:1 or better (CRT_COLUMNS 3), at 1:1 or better (1) on Moscow and Tula, and within 2
      // hexes of Moscow with two or more attackers; never at 1:2
      (r.length > 0 &&
        ((battle = { attackingUnits: r, defendingUnit: i }),
        computeBattleOdds(),
        (((atCity(i.position, "moscow") ||
          atCity(i.position, "tula")) &&
          battle.oddsColumn >= 1) ||
          (Hex(i.position).distance(spotHex("moscow")) <= 2 &&
            battle.oddsColumn >= 1 &&
            r.length > 1) ||
          battle.oddsColumn >= 3) &&
          n.push(battle)),
        (battle = null));
    };
    // the hexes looked at first: Moscow and its ring, Ryazan, Tula, the line of the Russian armies at the start
    let o = hexAndRing(spotPos("moscow")).concat(
      ["ryazan", "tula", "ai_spas_demensk", "ai_kirov", "ai_dyatkovo"].map(function (id) {
        return spotPos(id);
      }),
    );
    for (const t of o) {
      let n = lookupUnit(Hex(t));
      n && n.army === e && n.position && eastOfLine(n.position, "announce_east") && i(n);
    }
    for (const t of b4mUnits
      .filter(function (t) {
        return (
          t.army === e &&
          t.position &&
          eastOfLine(t.position, "announce_rest_east") &&
          !(function (e, t) {
            for (const n of o) if (n.x === e && n.y === t) return !0;
            return !1;
          })(t.position.x, t.position.y)
        );
      })
      .sort(function (e, t) {
        return t.position.y - e.position.y;
      }))
      i(t);
    return n.map(function (e) {
      return { x: e.defendingUnit.position.x, y: e.defendingUnit.position.y };
    });
  };
  if ("" === playAIAs || playAIAs !== currentTurn.army)
    document.addEventListener("click", handleCombatAnnounceClick);
  else {
    const e = i();
    if (0 === e.length)
      ((document.getElementById("step_combat_tip").innerText =
        "The enemy doesn't announce any battle for this turn and goes straight to the movement phase."),
        (document.getElementById("next_step_combat").style.display = "block"),
        (document.getElementById("next_step_combat").onclick = movementPhase));
    else
      for (let t = 0; t < e.length; t++)
        setTimeout(
          function () {
            // (full-map talk 20) a click on the defender takes every free attacker next to it, so an earlier battle of
            // the list may have taken all the units the computer meant for this one: then there is no battle here (a
            // null in the list stopped the turn: the panel failed and no arrow came)
            (scrollToHex(grid.get(e[t])),
              n(e[t]),
              battle && battles.push(battle),
              (battle = null),
              refreshBattles(),
              t === e.length - 1 &&
                (battles.length > 0
                  ? ((document.getElementById("step_combat_tip").innerText =
                      "The enemy has announced all the battles for this turn. Click below to highlight each battle or proceed to the resolution."),
                    (document.getElementById("next_step_resolve_battles").style.display = "block"),
                    (document.getElementById("next_step_resolve_battles").onclick = combatResolvePhase))
                  : ((document.getElementById("step_combat_tip").innerText =
                      "The enemy doesn't announce any battle for this turn and goes straight to the movement phase."),
                    (document.getElementById("next_step_combat").style.display = "block"),
                    (document.getElementById("next_step_combat").onclick = movementPhase))));
          },
          1500 * (t + 1),
        );
  }
}
let validRetreat = [],
  singleValidRetreat = [],
  currentDefendingUnit = null,
  initialDefendingUnitPosition = { x: -1, y: -1 },
  // the battle whose defender is retreating (its hex is being vacated)
  defenderRetreating = null;
// German control of a Russian city lasts only while the Germans hold it: once a Russian attack has
// eliminated or driven out the German garrison, the city is Russian again at once, even if no Russian
// unit advances into it, and the Germans can no longer bring replacements into it. The Germans, as the
// occupiers, still have to enter a city to take it.
function takeVacatedCity() {
  const e = grid.get(initialDefendingUnitPosition),
    t = currentBattle.attackingUnits.length > 0 ? currentBattle.attackingUnits[0].army : null;
  if (!e || "soviet" !== t || !e.city || "none" === e.city || "german" !== e.control) return;
  const n = b4mUnits[b4mUnitsIndex(currentBattle.defendingUnit)];
  if (n && n.position && n.position.x === e.x && n.position.y === e.y && defenderRetreating !== currentBattle) return;
  (cityChangedHands(e, e.control, "soviet"), (e.control = "soviet"), cityLiberated(e, null));
}
function handleRetreatSelection(e) {
  let t = grid.get(e);
  if (!t) return;
  let n = singleValidRetreat.filter(function (e) {
    return e.equals(t);
  });
  if (n.length > 0) {
    let e = n[0].from.slice();
    (e.push({ x: n[0].x, y: n[0].y }), (defenderRetreating = currentBattle), moveUnit(currentDefendingUnit, e, void 0, !0));
    for (const e of singleValidRetreat) {
      for (const t of e.from)
        (clearHex(hexHighlights, Hex(t)),
          battles.filter(function (e) {
            return Hex(t).equals(e.defendingUnit.position);
          }).length > 0 && highlightHex(hexHighlights, Hex(t)));
      clearHex(hexHighlights, e);
    }
    (clearHex(hexHighlights, Hex(currentDefendingUnit.position)),
      document.removeEventListener("click", handleRetreatSelectionClick),
      "EX" === battleResult ? matchLoss() : advanceAfterCombat());
  }
}
function handleRetreatSelectionClick(e) {
  handleRetreatSelection(pickHex(e));
}
// The retreat of the defender, of hexes (a DR 1, a DRL 2); every hex further from where it stood, and one more where it
// would end in an enemy zone of control or on a unit of its own. Then e() goes on with the battle.
function findRetreat(e, hexes) {
  hexes = hexes || 2;
  const t = grid.get(currentDefendingUnit.position);
  let n = hexCenterPx(t),
    i = document.querySelector(".table_battle div.battle_result");
  validRetreat = [];
  let o = "soviet" === currentDefendingUnit.army ? "german" : "soviet",
    r = grid.neighborsOf(t).filter(function (e) {
      return e && "off" !== e.terrain && (!lookupUnit(e) || lookupUnit(e).army !== o);
    });
  for (const e of r) {
    let n = Hex(e);
    (isEZOC(n, currentDefendingUnit.army) ? (n.cost = 1) : (n.cost = 0), (n.dist = 1), (n.from = []));
    1 === hexes && !lookupUnit(n) && !isEZOC(n, currentDefendingUnit.army) ? validRetreat.push(n) : identifyRetreat(t, n, 1);
  }
  validRetreat.sort(function (e, t) {
    return e.cost - t.cost || e.dist - t.dist;
  });
  // a reduced defender, and one routed before this battle, cannot retreat through an enemy zone of control
  const a = "reduced" === currentDefendingUnit.strength || currentBattle.defenderRouted ? 0 : 1;
  if (validRetreat.length > 0 && validRetreat[0].cost <= a) {
    routDefenderIfDue();
    validRetreat[0].cost > 0 &&
      ((currentDefendingUnit.strength = "reduced"),
      (b4mUnits[b4mUnitsIndex(currentDefendingUnit)].strength = "reduced"),
      clearUnit(board, currentDefendingUnit, n.x - 40, n.y - 40),
      drawUnit(board, currentDefendingUnit, n.x - 30, n.y - 30),
      (i.innerText += " It loses 1 step as it must retreat through an EZOC."));
    let o = validRetreat.filter(function (e) {
      return validRetreat[0].cost === e.cost && validRetreat[0].dist === e.dist;
    });
    if (((singleValidRetreat = []), o.length > 1)) {
      for (const e of o) {
        let n = !1;
        for (const t of singleValidRetreat)
          if (t.x === e.x && t.y === e.y) {
            n = !0;
            break;
          }
        if (!n) {
          singleValidRetreat.push(e);
          let n = hexCenterPx(Hex(e));
          (hexHighlights.setLineDash([10, 10]),
            (hexHighlights.strokeStyle = "rgba(0, 0, 255, 0.3)"),
            (hexHighlights.lineWidth = 7),
            hexHighlights.beginPath());
          const i = hexCenterPx(t);
          // (a retreat of 1 hex goes straight from the battle hex)
          let o = i;
          hexHighlights.moveTo(i.x, i.y);
          for (const t of e.from)
            ((o = hexCenterPx(Hex(t))), hexHighlights.lineTo(o.x, o.y));
          (hexHighlights.lineTo(n.x, n.y),
            hexHighlights.stroke(),
            hexHighlights.beginPath(),
            (hexHighlights.lineWidth = 4),
            hexHighlights.setLineDash([]));
          const r = 20,
            a = n.x - o.x,
            l = n.y - o.y,
            s = Math.atan2(l, a);
          (hexHighlights.moveTo(n.x, n.y),
            hexHighlights.lineTo(
              n.x - r * Math.cos(s - Math.PI / 6),
              n.y - r * Math.sin(s - Math.PI / 6),
            ),
            hexHighlights.moveTo(n.x, n.y),
            hexHighlights.lineTo(
              n.x - r * Math.cos(s + Math.PI / 6),
              n.y - r * Math.sin(s + Math.PI / 6),
            ),
            hexHighlights.stroke());
        }
      }
      "" === playAIAs || playAIAs !== currentTurn.army
        ? ((document.querySelector(".table_battle div.battle_result_action").innerHTML =
            "<strong>Select a valid destination</strong> for the retreat..."),
          document.addEventListener("click", handleRetreatSelectionClick))
        : handleRetreatSelection({ x: o[0].x, y: o[0].y });
    } else {
      let n = validRetreat[0].from.slice();
      (n.push({ x: validRetreat[0].x, y: validRetreat[0].y }),
        (defenderRetreating = currentBattle),
        moveUnit(currentDefendingUnit, n, void 0, !0),
        clearHex(hexHighlights, t),
        e());
    }
  } else
    ((i.innerText += " But there is no valid retreat so it is eliminated."),
      unitById(currentDefendingUnit.id) && (unitById(currentDefendingUnit.id).routed = !1),
      clearUnit(board, currentDefendingUnit, n.x - 40, n.y - 40),
      clearHex(hexHighlights, t),
      e());
}
function identifyRetreat(e, t, n) {
  const i = "soviet" === lookupUnit(e).army ? "german" : "soviet";
  let o = grid.neighborsOf(t).filter(function (t) {
    return (
      t && "off" !== t.terrain && (!lookupUnit(t) || lookupUnit(t).army !== i) && t.distance(e) > n
    );
  });
  for (const i of o) {
    let o = Hex(i);
    ((o.dist = o.distance(e)),
      (o.from = []),
      t.from && t.from.length > 0 && (o.from = t.from.slice()),
      o.from.push({ x: t.x, y: t.y }),
      o.dist === n + 1 &&
        (isEZOC(o, lookupUnit(e).army) ? (o.cost = t.cost + 1) : (o.cost = t.cost),
        o.cost < 2 &&
          (lookupUnit(o) || isEZOC(o, lookupUnit(e).army)
            ? identifyRetreat(e, o, n + 1)
            : validRetreat.push(o))));
  }
}
function handleAdvanceAfterCombat(e) {
  let t = grid.get(e);
  if (!t) return;
  let n = currentBattle.attackingUnits.filter(function (e) {
    return Hex(e.position).equals(t);
  });
  n.length > 0 &&
    b4mUnits[b4mUnitsIndex(n[0])].position &&
    (moveUnit(n[0], [initialDefendingUnitPosition]),
    document.removeEventListener("click", handleAdvanceAfterCombatClick));
}
function handleAdvanceAfterCombatClick(e) {
  handleAdvanceAfterCombat(pickHex(e));
}
// After the losses of an exchange: only a defender destroyed by it leaves its hex, to be advanced into (and a Russian
// town it held is Russian again even if the attackers are all gone: knowledge base review, items 4 and 5)
function exchangeDone() {
  const d = currentDefendingUnit && unitById(currentDefendingUnit.id);
  // (full-map talk 20) the losses are matched: the request to pick attackers goes (it stayed on the panel, and the
  // tutorial, reading it, went on asking for a loss already taken)
  document.querySelector(".table_battle div.battle_result_action").innerHTML = "";
  d && d.position && d.position.x === initialDefendingUnitPosition.x && d.position.y === initialDefendingUnitPosition.y
    ? (document.querySelector(".table_battle div.next_battle_button").style.display = "inline-block")
    : advanceAfterCombat();
}
function advanceAfterCombat() {
  takeVacatedCity();
  // no attacker left to advance
  if (
    !currentBattle.attackingUnits.some(function (u) {
      const v = unitById(u.id);
      return v && v.position;
    })
  )
    return void (document.querySelector(".table_battle div.next_battle_button").style.display = "inline-block");
  if ("" === playAIAs || playAIAs !== currentTurn.army)
    ((document.querySelector(".table_battle div.battle_result_action").innerHTML =
      "<strong>Use the option to advance</strong> into the vacated hex by clicking on the attacking unit, <strong>or continue without</strong>..."),
      document.addEventListener("click", handleAdvanceAfterCombatClick));
  else if (
    "none" !== grid.get(currentBattle.defendingUnit.position).city ||
    Hex(currentBattle.defendingUnit.position).distance(spotHex("moscow")) <= 1 ||
    westOfLine(currentBattle.defendingUnit.position, "advance_west")
  )
    for (const e of currentBattle.attackingUnits.sort(function (e, t) {
      const n = "full" === e.strength ? e.combatFull : e.combatReduced,
        i = "full" === t.strength ? t.combatFull : t.combatReduced;
      return (westOfLine(currentBattle.defendingUnit.position, "advance_west") && e.position.x - t.position.x) || i - n;
    })) {
      const t = grid.get(e.position);
      if (b4mUnits[b4mUnitsIndex(e)].position && !isMajorCity(t)) {
        handleAdvanceAfterCombat(e.position);
        break;
      }
    }
  document.querySelector(".table_battle div.next_battle_button").style.display = "inline-block";
}
function handleMatchLoss(e) {
  let t = grid.get(e);
  if (!t) return;
  let n = -1;
  for (let e = 0; e < currentBattle.attackingUnits.length; e++)
    if (
      Hex(currentBattle.attackingUnits[e].position).equals(t) &&
      !currentBattle.attackingUnits[e].matchedLoss
    ) {
      n = e;
      break;
    }
  if (n > -1) {
    let e = 0,
      t = document.querySelector(".table_battle div.battle_result"),
      i = document.querySelector(".table_battle div.battle_result_action"),
      o = hexCenterPx(Hex(currentBattle.attackingUnits[n].position));
    (clearUnit(board, currentBattle.attackingUnits[n], o.x - 40, o.y - 40),
      "reduced" === currentBattle.attackingUnits[n].strength
        ? ((e = currentBattle.attackingUnits[n].combatReduced),
          (t.innerText += " The selected attacking unit is eliminated during the exchange."))
        : currentBattle.attackingUnits[n].combatFull -
              currentBattle.attackingUnits[n].combatReduced <
            matchLossValue - totalMatchedLoss
          ? ((e = currentBattle.attackingUnits[n].combatFull),
            (t.innerText += " The selected attacking unit is eliminated during the exchange."))
          : ((e =
              currentBattle.attackingUnits[n].combatFull -
              currentBattle.attackingUnits[n].combatReduced),
            (currentBattle.attackingUnits[n].strength = "reduced"),
            (b4mUnits[b4mUnitsIndex(currentBattle.attackingUnits[n])].strength = "reduced"),
            drawUnit(board, currentBattle.attackingUnits[n], o.x - 30, o.y - 30),
            (t.innerText += " The selected attacking unit loses 1 step during the exchange.")),
      (currentBattle.attackingUnits[n].matchedLoss = e),
      (totalMatchedLoss = 0));
    for (const e of currentBattle.attackingUnits)
      e.matchedLoss && (totalMatchedLoss += e.matchedLoss);
    if (totalMatchedLoss >= matchLossValue)
      ((matchLossValue = 0),
        (totalMatchedLoss = 0),
        exchangeDone(),
        document.removeEventListener("click", handleMatchLossClick));
    else {
      let e = matchLossValue - totalMatchedLoss > 1 ? "s" : "";
      i.innerHTML +=
        " with " + (matchLossValue - totalMatchedLoss) + " more point" + e + " to lose...";
    }
  }
}
function handleMatchLossClick(e) {
  handleMatchLoss(pickHex(e));
}
let matchLossValue = 0,
  totalMatchedLoss = 0;
function matchLoss() {
  if (
    ((matchLossValue = currentDefendingUnit.combatFull - currentDefendingUnit.combatReduced),
    "reduced" === currentDefendingUnit.strength &&
      (matchLossValue = currentDefendingUnit.combatReduced),
    1 === currentBattle.attackingUnits.length)
  ) {
    let e = document.querySelector(".table_battle div.battle_result"),
      t = hexCenterPx(Hex(currentBattle.attackingUnits[0].position));
    (clearUnit(board, currentBattle.attackingUnits[0], t.x - 40, t.y - 40),
      "reduced" === currentBattle.attackingUnits[0].strength ||
      currentBattle.attackingUnits[0].combatFull - currentBattle.attackingUnits[0].combatReduced <
        matchLossValue
        ? ((e.innerText += " The attacking unit is eliminated during the exchange."), exchangeDone())
        : ((currentBattle.attackingUnits[0].strength = "reduced"),
          (b4mUnits[b4mUnitsIndex(currentBattle.attackingUnits[0])].strength = "reduced"),
          drawUnit(board, currentBattle.attackingUnits[0], t.x - 30, t.y - 30),
          (e.innerText += " The attacking unit loses 1 step during the exchange."),
          exchangeDone()));
  } else if ("" === playAIAs || playAIAs !== currentTurn.army)
    ((document.querySelector(".table_battle div.battle_result_action").innerHTML =
      "<strong>Select the attacking unit(s) to match the defending unit's loss</strong> (at least " +
      matchLossValue +
      " strength points)..."),
      document.addEventListener("click", handleMatchLossClick));
  else {
    let e = currentBattle.attackingUnits.sort(function (e, t) {
        return (
          ("full" === e.strength ? e.combatFull : e.combatReduced) -
          ("full" === t.strength ? t.combatFull : t.combatReduced)
        );
      }),
      t = [];
    for (const n of e)
      if (atCity(n.position, "moscow") || atCity(n.position, "tula") || atCity(n.position, "ryazan"))
        t.push(n);
      else if ((handleMatchLoss(n.position), 0 === matchLossValue)) break;
    0 !== matchLossValue && handleMatchLoss(t[0].position);
  }
}
function handleAttackingUnitLoss(e) {
  let t = grid.get(e);
  if (!t) return;
  let n = currentBattle.attackingUnits.filter(function (e) {
    return Hex(e.position).equals(t);
  });
  if (n.length > 0) {
    let e = document.querySelector(".table_battle div.battle_result"),
      t = hexCenterPx(Hex(n[0].position));
    (clearUnit(board, n[0], t.x - 40, t.y - 40),
      "reduced" === n[0].strength
        ? (e.innerText += " The attacking unit strength is already reduced so it is eliminated.")
        : ((n[0].strength = "reduced"),
          (b4mUnits[b4mUnitsIndex(n[0])].strength = "reduced"),
          drawUnit(board, n[0], t.x - 30, t.y - 30)),
      // (full-map talk 20) the loss is taken: the request to pick an attacker goes (see exchangeDone)
      (document.querySelector(".table_battle div.battle_result_action").innerHTML = ""),
      (document.querySelector(".table_battle div.next_battle_button").style.display =
        "inline-block"),
      document.removeEventListener("click", handleAttackingUnitLossClick));
  }
}
function handleAttackingUnitLossClick(e) {
  handleAttackingUnitLoss(pickHex(e));
}
function resolveNextBattle(e) {
  (finalizeBattleLosses(),
    e && e.stopPropagation(),
    document.removeEventListener("click", handleAdvanceAfterCombatClick),
    document.removeEventListener("click", handleAttackingUnitLossClick),
    document.removeEventListener("click", handleMatchLossClick),
    document.removeEventListener("click", handleRetreatSelectionClick),
    refreshBattles(),
    (document.getElementById("step_combat").style.display = "block"),
    (document.getElementById("skip_announce").style.display = "none"),
    (document.getElementById("skip_to_resolution").checked = !1),
    (document.getElementById("next_step_resolve_battles").style.display = "none"));
  const t = document.querySelectorAll(".table_battle > tr i");
  for (let e of t) e.parentNode.removeChild(e);
  const n = document.querySelectorAll(".table_battle > tr");
  if (n.length > 0) {
    currentBattle = battles.shift();
    const e = "rgba(0, 0, 255, 0.25)";
    n[0].style.backgroundColor = e;
    for (const t of currentBattle.attackingUnits)
      highlightHex(hexHighlights, grid.get(t.position), e);
    ((currentDefendingUnit = currentBattle.defendingUnit),
      (initialDefendingUnitPosition.x = currentDefendingUnit.position.x),
      (initialDefendingUnitPosition.y = currentDefendingUnit.position.y),
      (battleSnapshot = snapshotBattle(currentBattle)));
    const t = grid.get(currentDefendingUnit.position);
    highlightHex(hexHighlights, t, e);
    let i = hexCenterPx(t);
    scrollToHex(t);
    const o = Math.floor(6 * Math.random()) + 1;
    // (a battle announced before the second edition of the table, in a saved game: its column again)
    if (void 0 === currentBattle.oddsColumn) {
      const keep = battle;
      ((battle = currentBattle), computeBattleOdds(), (battle = keep), currentBattle.oddsColumn < 0 && (currentBattle.oddsColumn = 0));
    }
    let r = document.createElement("tr");
    ((r.innerHTML =
      '<td colspan="5" style="padding-bottom: 20px;">' +
      crtSlipHtml(currentBattle.oddsColumn, o) +
      '<div class="battle_result"></div><div class="battle_result_action"></div><div class="next_battle_button" style="display:none;" onclick="resolveNextBattle(event);">Next <i class="fa fa-arrow-circle-o-right" aria-hidden="true"></i></div></td>'),
      n.length > 1
        ? document.querySelector(".table_battle").insertBefore(r, n[1])
        : document.querySelector(".table_battle").appendChild(r));
    let s = hexBoxPx(t),
      c = document.createElement("div");
    (c.setAttribute("class", "explosion"),
      (c.style.display = "block"),
      (c.style.top = s.y - 10 + "px"),
      (c.style.left = s.x - 10 + "px"),
      document.body.appendChild(c));
    // the result in the table; a star: the defender is routed as well, if it retreats
    const printed = crtResult(currentBattle.oddsColumn, o);
    ((currentBattle.rout = /\*$/.test(printed)), (battleResult = printed.replace("*", "")));
    soundBattle(currentBattle);
    const fatigueOutcome = applyBattleFatigue(battleResult);
    battleResult = fatigueOutcome.result;
    let d = document.querySelector(".table_battle div.battle_result");
    fatigueOutcome.note &&
      d.insertAdjacentHTML("afterend", '<div class="battle_fatigue_note">' + fatigueOutcome.note + "</div>");
    switch (battleResult) {
      case "NE":
        ((d.innerText = "The battle has no effect."),
          (document.querySelector(".table_battle div.next_battle_button").style.display =
            "inline-block"));
        break;
      case "DR":
        // a spent or a routed defender cannot stand fast: it retreats
        ((d.innerText = L("The defending unit retreats 1 hex.", "守方后撤 1 格。")),
          !(
            "full" === currentDefendingUnit.strength &&
            !currentBattle.defenderSpent &&
            !currentBattle.defenderRouted &&
            (isMajorCity(t) ||
              (currentTurn.turn >= HALT_ORDER_TURN &&
                "elastic" !== decisions.haltOrder &&
                "german" === currentDefendingUnit.army &&
                t.city &&
                "none" !== t.city))
          )
            ? findRetreat(advanceAfterCombat, 1)
            : ((currentDefendingUnit.strength = "reduced"),
              (b4mUnits[b4mUnitsIndex(currentDefendingUnit)].strength = "reduced"),
              clearUnit(board, currentDefendingUnit, i.x - 40, i.y - 40),
              drawUnit(board, currentDefendingUnit, i.x - 30, i.y - 30),
              (d.innerText +=
                isMajorCity(t)
                  ? " But it is in a major city, so it takes a step loss instead and doesn't retreat."
                  : " But Hitler's stand-fast order holds it in the city: it takes a step loss instead and doesn't retreat."),
              (document.querySelector(".table_battle div.next_battle_button").style.display =
                "inline-block")));
        break;
      case "DRL":
        ((d.innerText = "The defending unit loses 1 step and is retreated 2 hexes."),
          "reduced" === currentDefendingUnit.strength
            ? ((d.innerText += " But its strength is already reduced so it is eliminated."),
              clearUnit(board, currentDefendingUnit, i.x - 40, i.y - 40),
              clearHex(hexHighlights, t),
              advanceAfterCombat())
            : ((currentDefendingUnit.strength = "reduced"),
              (b4mUnits[b4mUnitsIndex(currentDefendingUnit)].strength = "reduced"),
              clearUnit(board, currentDefendingUnit, i.x - 40, i.y - 40),
              drawUnit(board, currentDefendingUnit, i.x - 30, i.y - 30),
              moscowGarrison()
                ? ((d.innerText += L(" But the garrison of Moscow does not retreat.", "但莫斯科守军不撤退。")),
                  (document.querySelector(".table_battle div.next_battle_button").style.display = "inline-block"))
                : findRetreat(advanceAfterCombat, 2)));
        break;
      case "DE":
        ((d.innerText = "The defending unit is eliminated."),
          clearUnit(board, currentDefendingUnit, i.x - 40, i.y - 40),
          clearHex(hexHighlights, t),
          advanceAfterCombat());
        break;
      case "EX":
        // the defender loses a step and holds its hex; the attackers lose at least as much strength. Only a defender
        // destroyed by it leaves its hex (to advance into)
        ((d.innerText = L("Exchange!", "交换！")),
          "reduced" === currentDefendingUnit.strength
            ? ((d.innerText +=
                " The defending unit strength is already reduced so it is eliminated."),
              clearUnit(board, currentDefendingUnit, i.x - 40, i.y - 40),
              clearHex(hexHighlights, t),
              matchLoss())
            : ((currentDefendingUnit.strength = "reduced"),
              (b4mUnits[b4mUnitsIndex(currentDefendingUnit)].strength = "reduced"),
              clearUnit(board, currentDefendingUnit, i.x - 40, i.y - 40),
              drawUnit(board, currentDefendingUnit, i.x - 30, i.y - 30),
              (d.innerText += L(" The defending unit loses 1 step and holds its ground.", "守方损失 1 级，原地不退。")),
              matchLoss()));
        break;
      case "AL":
        if (
          ((d.innerText = "One attacking unit needs to lose 1 step."),
          1 === currentBattle.attackingUnits.length)
        ) {
          let e = hexCenterPx(Hex(currentBattle.attackingUnits[0].position));
          (clearUnit(board, currentBattle.attackingUnits[0], e.x - 40, e.y - 40),
            "reduced" === currentBattle.attackingUnits[0].strength
              ? (d.innerText +=
                  " The attacking unit strength is already reduced so it is eliminated.")
              : ((currentBattle.attackingUnits[0].strength = "reduced"),
                (b4mUnits[b4mUnitsIndex(currentBattle.attackingUnits[0])].strength = "reduced"),
                drawUnit(board, currentBattle.attackingUnits[0], e.x - 30, e.y - 30)),
            (document.querySelector(".table_battle div.next_battle_button").style.display =
              "inline-block"));
        } else if ("" === playAIAs || playAIAs !== currentTurn.army)
          ((document.querySelector(".table_battle div.battle_result_action").innerHTML =
            "<strong>Select the attacking unit</strong> to be impacted..."),
            document.addEventListener("click", handleAttackingUnitLossClick));
        else {
          handleAttackingUnitLoss(
            currentBattle.attackingUnits.sort(function (e, t) {
              return (
                ("full" === e.strength ? e.combatFull : e.combatReduced) -
                ("full" === t.strength ? t.combatFull : t.combatReduced)
              );
            })[0].position,
          );
        }
        break;
      default:
        console.log("ERROR - Invalid battle result: " + battleResult);
    }
  } else {
    ((document.getElementById("step_combat_tip").innerText = "All battles have been resolved."),
      (document.getElementById("skip_combat").style.display = "none"),
      (document.getElementById("next_step_combat").style.display = "block"),
      (document.getElementById("next_step_combat").onclick = movementPhase));
    for (const e of document.querySelectorAll("div.explosion")) document.body.removeChild(e);
  }
}
function combatResolvePhase(e) {
  (e && e.stopPropagation(),
    cleanAndSaveBeforeNewPhase("combatResolvePhase"),
    (currentTurn.phase = "combat"),
    (currentTurn.subphase = "resolve"),
    (battle = null),
    (document.getElementById("step_combat_tip").style.display = "none"),
    resolveNextBattle(e));
}
function getValidNormalDestinations(e, t, n, i = !0) {
  let o = Hex(e);
  const r = "german" === t ? "soviet" : "german",
    mover = lookupUnit(grid.get(e)),
    isCavalry = !!mover && "cavalry" === mover.type,
    skiInWinter = !!mover && !!mover.ski && isWinterTurn();
  ((o.credit = 3 === currentTurn.turn || 4 === currentTurn.turn ? 1 : n),
    (o.path = []),
    (o.ezocUsed = !1));
  let a = [o],
    l = [o],
    s = [],
    c = 0;
  for (; a.length > 0; ) {
    let e = a.shift();
    (c++, c > 1 && s.push(e));
    for (const n of grid.neighborsOf(e)) {
      let o = Hex(n);
      if (o && "off" !== o.terrain) {
        ((o.credit = e.credit - 1),
          (o.ezocUsed = e.ezocUsed),
          forestHex(o) &&
            3 !== currentTurn.turn &&
            4 !== currentTurn.turn &&
            !skiInWinter &&
            (o.credit > 0 ? o.credit-- : i && (o.credit = -1)));
        let n = lookupUnit(o);
        (n && n.army === r && (o.credit = -1),
          // Cavalry may keep moving after entering its first enemy ZOC hex, but stops at the second one
          isEZOC(o, t) && o.credit > -1 && (isCavalry && !e.ezocUsed ? (o.ezocUsed = !0) : (o.credit = 0)),
          // German units must stop when they enter a partisan hex (and sweep the band there)
          "german" === t && o.credit > 0 && hasPartisan(o) && (o.credit = 0));
        let s = indexOfHex(o, l);
        s < 0
          ? o.credit > -1 &&
            (l.push(o), (o.path = e.path.slice()), o.path.push({ x: e.x, y: e.y }), a.push(o))
          : (o.credit > l[s].credit || (o.credit === l[s].credit && l[s].ezocUsed && !o.ezocUsed)) &&
            ((l[s].credit = o.credit),
            (l[s].ezocUsed = o.ezocUsed),
            (o.path = e.path.slice()),
            o.path.push({ x: e.x, y: e.y }),
            // keep the recorded route in step with the better state, so units animate along the route actually used
            (l[s].path = o.path),
            a.push(o));
      }
    }
  }
  return s;
}
// The computer pulls its routed units out of contact where it can: to a hex it can reach, empty, not next to an enemy
// unit and in communication (the nearest, then towards its own map edge), so that they rally at the end of the turn.
// A routed unit in a town stays there and holds it. The moves go first in the plan (from, to), so the other moves of
// the computer leave those hexes alone.
function aiRoutedFallBack(plan) {
  const army = currentTurn.army,
    ctx = supplyContext(),
    enemyNext = function (h) {
      return grid.neighborsOf(h).some(function (n) {
        const o = n && lookupUnit(n);
        return o && o.army !== army;
      });
    };
  for (const u of b4mUnits) {
    if (u.army !== army || !u.routed || !u.position) continue;
    const h = grid.get(u.position);
    if (!h || (h.city && "none" !== h.city) || !enemyNext(h)) continue;
    const to = getValidNormalDestinations(Hex(h), army, u.movement)
      .filter(function (d) {
        const g = grid.get(d);
        return (
          g &&
          !lookupUnit(g) &&
          !enemyNext(g) &&
          ctx[army](g) &&
          !plan.some(function (p) {
            return p[1].x === d.x && p[1].y === d.y;
          })
        );
      })
      .sort(function (a, b) {
        return h.distance(a) - h.distance(b) || ("soviet" === army ? b.x - a.x : a.x - b.x);
      })[0];
    to && plan.push([{ x: u.position.x, y: u.position.y }, { x: to.x, y: to.y }]);
  }
}
// ---------------------------------------------------------------- The German computer deep in the Russian rear
// (DECISIONS 2026-12-02 ②) Beyond the reach of its railheads, or cut off, a German unit recovers no fatigue. From the
// mud on (a turn beginning on 17 October 1941 or later, AI_DEEP_FROM: by its first day, not a day inside it), the computer sends a unit there only where it does something: into a town
// to take it, next to a Russian-held Moscow or Tula, round Moscow when its lines of communication can be cut, round a
// town its fresh units can take; and only a fresh or tired unit (fatigue below 8). An exhausted unit out there doing
// none of these falls back towards its railheads. (aiDeepGate is set while the German computer plans its moves.)
let aiDeepGate = null;
const AI_DEEP_FATIGUE = 2 * FATIGUE.perLevel,
  AI_DEEP_FROM = [1941, 10, 17];
function aiFreshGerman(u, type) {
  return "german" === u.army && u.position && !u.routed && (u.fatigue || 0) < AI_DEEP_FATIGUE && (!type || type === u.type);
}
// The Russian lines of communication to Moscow if German units stood in every empty hex within 2 of it that a fresh
// German unit (of that type) is near enough to reach: false when even that leaves Moscow in communication
function aiMoscowCanBeCut(type) {
  const { hexes, neighbors } = getCommTopology(),
    m = grid.get(MOSCOW),
    occ = new Map(),
    g = new Set();
  for (const u of b4mUnits) u.position && occ.set(u.position.x + "," + u.position.y, u.army);
  for (const [k, a] of occ) "german" === a && g.add(k);
  const fresh = b4mUnits.filter(function (u) {
    return aiFreshGerman(u, type);
  });
  for (const h of grid.hexesInRange(m, 2)) {
    const k = h && h.x + "," + h.y;
    h && hexes.has(k) && !occ.has(k) &&
      fresh.some(function (u) {
        return Hex(u.position).distance(h) <= u.movement;
      }) &&
      g.add(k);
  }
  // as communicationMap: a hex is open when no German stands in it or next to it; the Russian map edges are the sources
  const open = function (k) {
      return !g.has(k) && !(neighbors.get(k) || []).some(function (n) {
        return g.has(n);
      });
    },
    seen = new Set(),
    todo = [];
  for (const [k, h] of hexes) h.sovietReplacement && open(k) && (seen.add(k), todo.push(k));
  for (; todo.length > 0; )
    for (const n of neighbors.get(todo.shift()) || []) seen.has(n) || !open(n) || (seen.add(n), todo.push(n));
  const mk = m.x + "," + m.y;
  return !(seen.has(mk) || (neighbors.get(mk) || []).some(function (n) {
    return seen.has(n);
  }));
}
// A Russian-held town its fresh German units within 4 hexes could take: empty, or a garrison they outnumber 2 to 1
// (the computer attacks from 2:1), with this turn's offensive power
function aiTownTakeable(town) {
  const d = lookupUnit(town);
  if (!d || "german" === d.army) return !0;
  const def = ("full" === d.strength ? d.combatFull : d.combatReduced) * defenceFactor(d);
  let att = 0;
  for (const u of b4mUnits)
    aiFreshGerman(u) && Hex(u.position).distance(town) <= 4 && (att += ("full" === u.strength ? u.combatFull : u.combatReduced) * attackFatigueFactor(u));
  return att * offensivePower() >= 2 * def;
}
function aiDeepPlan(type) {
  const ctx = supplyContext(),
    heads = germanRailheads(ctx),
    range = railheadRange(),
    moscow = grid.get(MOSCOW),
    cut = !ctx.soviet(moscow),
    canCut = cut || aiMoscowCanBeCut(type),
    taken = {},
    deep = function (p) {
      const h = grid.get(p);
      return !!h && !(turnStartDate(currentTurn.turn) < dateOf(AI_DEEP_FROM)) && (!ctx.german(h) || railheadDistance(h, heads) > range);
    },
    town = function (h) {
      return !!h && h.city && "none" !== h.city && "german" !== h.control;
    },
    besieging = function (h) {
      return ["moscow", "tula"].some(function (id) {
        const c = grid.get(spotHex(id));
        return "soviet" === c.control && 1 === c.distance(h);
      });
    },
    takeable = function (h) {
      const k = h.x + "," + h.y;
      return k in taken ? taken[k] : (taken[k] = aiTownTakeable(h));
    };
  return {
    deep: deep,
    railDistance: function (p) {
      return railheadDistance(grid.get(p), heads);
    },
    // a hex the computer may send a unit to (focus: the hex it is gathering round)
    target: function (p, focus) {
      const h = grid.get(p);
      if (!h || !deep(h)) return !0;
      if ((town(h) && !lookupUnit(h)) || besieging(h)) return !0;
      if (moscow.distance(h) <= 2) return canCut;
      const f = focus && grid.get(focus);
      return !!f && 1 === f.distance(h) && town(f) && takeable(f);
    },
    unitOk: function (u, p) {
      return !deep(p) || ((u.fatigue || 0) < AI_DEEP_FATIGUE && !u.routed);
    },
    // out there, the unit is doing something: holding a town, next to Moscow or Tula, in the ring of a Moscow cut off
    useful: function (p) {
      const h = grid.get(p);
      return (h.city && "none" !== h.city) || besieging(h) || (moscow.distance(h) <= 2 && canCut);
    },
  };
}
// exhausted German units deep in the Russian rear doing nothing there fall back towards their railheads (first in the plan)
function aiDeepFallBack(plan) {
  const gate = aiDeepGate;
  if (!gate) return;
  for (const u of b4mUnits) {
    if ("german" !== u.army || !u.position || u.routed || (u.fatigue || 0) < AI_DEEP_FATIGUE) continue;
    const h = grid.get(u.position);
    if (!gate.deep(h) || gate.useful(h)) continue;
    if (plan.some(function (p) {
        return p[0].x === h.x && p[0].y === h.y;
      }))
      continue;
    const now = gate.railDistance(h),
      to = getValidNormalDestinations(Hex(h), "german", u.movement)
        .filter(function (d) {
          return (
            !lookupUnit(d) &&
            gate.railDistance(d) < now &&
            !plan.some(function (p) {
              return p[1].x === d.x && p[1].y === d.y;
            })
          );
        })
        .sort(function (a, b) {
          return gate.deep(a) - gate.deep(b) || gate.railDistance(a) - gate.railDistance(b) || h.distance(a) - h.distance(b);
        })[0];
    to && plan.push([{ x: h.x, y: h.y }, { x: to.x, y: to.y }]);
  }
}
let hexSelected = null,
  available = [],
  hasMoved = [];
function handleMovement(e, t) {
  let n = Hex(grid.get(e)),
    i = lookupUnit(n);
  if (hexSelected) {
    let e = null;
    for (let t = 0; t < available.length; t++)
      if (n.equals(available[t])) {
        e = Hex(available[t]);
        break;
      }
    if (e) {
      let t = e.path.slice(1);
      t.push({ x: e.x, y: e.y });
      let n = lookupUnit(hexSelected);
      (moveUnit(n, t, !0), hasMoved.push(n));
    }
    ((hexSelected = null),
      (available = []),
      hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height));
  } else {
    let e = !1;
    for (const t of hasMoved) n && i && t.id === i.id && (e = !0);
    // a routed unit makes no special move (panzer or rail): only the ordinary movement
    i && i.routed && "special movement" === currentTurn.phase && (e = !0);
    if (!n || !i || i.army !== currentTurn.army || e)
      return (
        (hexSelected = null),
        (available = []),
        void hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height)
      );
    hexSelected = Hex(n);
    const o = i.movement;
    let r = t(n, currentTurn.army, o);
    for (let e = 0; e < r.length; e++) {
      let t = lookupUnit(grid.get(r[e]));
      (t && t.army === currentTurn.army) ||
        isPendingDestination(r[e]) ||
        (available.push(r[e]), highlightMoveHex(hexHighlights, r[e]));
    }
  }
}
function aiSelectMovesToFocus(e, t, n, i) {
  let o = grid
    .hexesInRange(e, t)
    .filter(function (e) {
      return e && "off" !== e.terrain;
    })
    .map(function (t) {
      return [t, lookupUnit(t), t.distance(e)];
    })
    .sort(function (e, t) {
      let n = e[1] ? 1 : 0,
        i = t[1] ? 1 : 0;
      return "soviet" === currentTurn.army
        ? e[2] - t[2] || n - i || e[0].x - t[0].x || t[0].y - e[0].y
        : e[2] - t[2] || n - i || t[0].x - e[0].x || e[0].y - t[0].y;
    });
  for (const [r, a] of o.entries()) {
    if (a[1] && a[1].army !== currentTurn.army) continue;
    // the German computer deep in the Russian rear only where it does something (aiDeepPlan)
    if (aiDeepGate && !aiDeepGate.target(a[0], e)) continue;
    if (
      n.filter(function (e) {
        return a[0].x === e[1].x && a[0].y === e[1].y;
      }).length > 0
    )
      continue;
    let r = "soviet" === currentTurn.army ? 4 : 6;
    a[0] && forestHex(a[0]) && r--;
    let l = getValidNormalDestinations(a[0], currentTurn.army, r, !1);
    if ("soviet" === currentTurn.army && a[0].rail.length > 0) {
      let e = getValidRailDestinations(a[0], "soviet", 4),
        t = l.slice();
      for (const n of e)
        0 ===
          t.filter(function (e) {
            return n.x === e.x && n.y === e.y;
          }).length && l.push(n);
    }
    let s = l
      .filter(function (t) {
        const n = lookupUnit(t);
        return (
          !!(
            n &&
            n.position &&
            n.army === currentTurn.army &&
            ("soviet" === n.army || n.movement >= r - t.credit || 1 === t.distance(a[0])) &&
            t.distance(e) > a[2] &&
            (e.equals(spotHex("moscow")) ||
              Hex(n.position).distance(spotHex("moscow")) >
                ("german" === currentTurn.army ? 2 : 1)) &&
            (e.equals(spotHex("ryazan")) ||
              Hex(n.position).distance(spotHex("ryazan")) > 1) &&
            (e.equals(spotHex("tula")) || Hex(n.position).distance(spotHex("tula")) > 1)
          ) &&
          (!i || i === n.type) &&
          (!aiDeepGate || aiDeepGate.unitOk(n, a[0]))
        );
      })
      .map(function (e) {
        return lookupUnit(e);
      })
      .sort(function (e, t) {
        const n = "full" === e.strength ? e.combatFull : e.combatReduced;
        return ("full" === t.strength ? t.combatFull : t.combatReduced) - n;
      });
    if (a[1]) {
      if (a[1].army === currentTurn.army && (!i || i === a[1].type)) {
        let i = s.filter(function (e) {
            return (
              "full" === e.strength &&
              0 ===
                n.filter(function (t) {
                  return e.position.x === t[0].x && e.position.y === t[0].y;
                }).length
            );
          }),
          r = getValidNormalDestinations(a[0], currentTurn.army, a[1].movement);
        if ("soviet" === currentTurn.army && a[0].rail.length > 0) {
          let e = getValidRailDestinations(a[0], "soviet", 4),
            t = r.slice();
          for (const n of e)
            0 ===
              t.filter(function (e) {
                return n.x === e.x && n.y === e.y;
              }).length && r.push(n);
        }
        let l = r
          .filter(function (i) {
            return (
              !lookupUnit(i) &&
              i.distance(e) > t &&
              (!aiDeepGate || (aiDeepGate.target(i) && aiDeepGate.unitOk(a[1], i))) &&
              0 ===
                n.filter(function (e) {
                  return i.x === e[1].x && i.y === e[1].y;
                }).length
            );
          })
          .sort(function (t, n) {
            return t.distance(e) - n.distance(e) || n.x - t.x;
          });
        if (
          i.length > 0 &&
          l.length > 0 &&
          ("reduced" === a[1].strength ||
            ("full" === a[1].strength && i[0].combatFull > a[1].combatFull))
        ) {
          (n.push([
            { x: a[0].x, y: a[0].y },
            { x: l[0].x, y: l[0].y },
          ]),
            n.push([i[0].position, { x: a[0].x, y: a[0].y }]));
          for (let e = 0; e < o.length; e++)
            if (o[e][0].x === i[0].position.x && o[e][0].y === i[0].position.y) {
              o[e][1] = null;
              break;
            }
        }
      }
    } else {
      let t = !1;
      for (const e of s)
        if (
          0 ===
          n.filter(function (t) {
            return e.position.x === t[0].x && e.position.y === t[0].y;
          }).length
        ) {
          (n.push([e.position, { x: a[0].x, y: a[0].y }]), (t = !0));
          for (let t = 0; t < o.length; t++)
            if (o[t][0].x === e.position.x && o[t][0].y === e.position.y) {
              o[t][1] = null;
              break;
            }
          break;
        }
      if (!t && a[2] > 0)
        for (const r of grid.neighborsOf(a[0]).filter(function (t) {
          return t && t.distance(e) === a[2];
        })) {
          let e = lookupUnit(r);
          if (
            e &&
            e.position &&
            e.army === currentTurn.army &&
            (!i || i === e.type) &&
            (!aiDeepGate || aiDeepGate.unitOk(e, a[0])) &&
            0 ===
              n.filter(function (t) {
                return e.position.x === t[0].x && e.position.y === t[0].y;
              }).length
          ) {
            (n.push([e.position, { x: a[0].x, y: a[0].y }]), (t = !0));
            for (let t = 0; t < o.length; t++)
              if (o[t][0].x === e.position.x && o[t][0].y === e.position.y) {
                o[t][1] = null;
                break;
              }
            break;
          }
        }
      if (
        !t &&
        1 === a[2] &&
        o[0][1] &&
        o[0][1].army === currentTurn.army &&
        0 ===
          n.filter(function (e) {
            return o[0][1].position.x === e[0].x && o[0][1].position.y === e[0].y;
          }).length
      ) {
        let r = grid
          .neighborsOf(e)
          .map(function (e) {
            return lookupUnit(e);
          })
          .filter(function (e) {
            return (
              e &&
              e.army === currentTurn.army &&
              (!i || i === e.type) &&
              0 ===
                n.filter(function (t) {
                  return e.position.x === t[0].x && e.position.y === t[0].y;
                }).length
            );
          })
          .sort(function (e, t) {
            const n = "full" === e.strength ? e.combatFull : e.combatReduced;
            return ("full" === t.strength ? t.combatFull : t.combatReduced) - n;
          });
        if (r.length > 0) {
          (n.push([o[0][1].position, { x: a[0].x, y: a[0].y }]),
            n.push([r[0].position, o[0][1].position]));
          for (let e = 1; e < o.length; e++)
            if (o[e][0].x === r[0].position.x && o[e][0].y === r[0].position.y) {
              o[e][1] = null;
              break;
            }
          t = !0;
        }
      }
    }
  }
}
function movementPhase(e) {
  (e && e.stopPropagation(),
    cleanAndSaveBeforeNewPhase("movementPhase"),
    (currentTurn.phase = "movement"),
    (currentTurn.subphase = ""),
    (document.querySelector("#step_movement > div.hud_title > img").src =
      "img/" + currentTurn.army + "_turn_hd.png"),
    (document.getElementById("step_movement").style.display = "block"),
    "" === playAIAs || playAIAs !== currentTurn.army
      ? ((document.getElementById("step_movement_tip").innerText =
          "Select all the units you choose to move and their destination in order to conclude the turn."),
        (document.getElementById("skip_movement").style.display = "block"),
        (document.getElementById("undo_movement").style.display = "inline-block"),
        LAST_TURN === currentTurn.turn && "soviet" === currentTurn.army
          ? ((document.getElementById("next_step_movement").style.display = "none"),
            (document.getElementById("skip_to_other_player").onclick = function () {
              ((document.getElementById("next_step_final").style.display = this.checked
                ? "block"
                : "none"),
                (document.getElementById("next_step_final").onclick = finalResults));
            }))
          : ((document.getElementById("next_step_final").style.display = "none"),
            (document.getElementById("skip_to_other_player").onclick = function () {
              ((document.getElementById("next_step_movement").style.display = this.checked
                ? "block"
                : "none"),
                hasReinforcementStep(currentTurn.turn) && "german" === currentTurn.army
                  ? (document.getElementById("next_step_movement").onclick = reinforcementPhase)
                  : (document.getElementById("next_step_movement").onclick = replacementPhase),
                (document.getElementById("undo_movement").style.display = this.checked
                  ? "none"
                  : "inline-block"));
            })))
      : ((document.getElementById("step_movement_tip").innerText = ""),
        (document.getElementById("skip_movement").style.display = "none"),
        (document.getElementById("undo_movement").style.display = "none")),
    (hexSelected = null),
    (available = []),
    (hasMoved = []),
    (handleMovementClick = function (e) {
      handleMovement(pickHex(e), getValidNormalDestinations);
    }));
  "" === playAIAs || playAIAs !== currentTurn.army
    ? document.addEventListener("click", handleMovementClick)
    : ((document.getElementById("step_movement_tip").innerHTML =
        '<i class="fa fa-spinner fa-spin" style="font-size: 2.5em; margin-left: 12px;"></i>'),
      setTimeout(function () {
        const e = (function () {
          let e = [];
          // first, the routed units out of contact (they rally at the end of the turn); then the exhausted Germans deep in
          // the Russian rear doing nothing there (aiDeepPlan)
          aiRoutedFallBack(e);
          "german" === currentTurn.army && ((aiDeepGate = aiDeepPlan()), aiDeepFallBack(e));
          if ("soviet" === currentTurn.army) {
            aiSelectMovesToFocus(spotHex("moscow"), 1, e);
            const t = spotHex("tula"),
              n = lookupUnit(t);
            ((!n ||
              "soviet" === n.army ||
              ("german" === n.army &&
                ("full" === n.strength ? n.combatFull : n.combatReduced) <= 8)) &&
              aiSelectMovesToFocus(t, 1, e),
              aiSelectMovesToFocus(spotHex("ryazan"), 1, e),
              // the full map: Kalinin and Torzhok, on the road to the north-west (AI plan A, 29 November 2026)
              aiSelectMovesToFocus(spotHex("kalinin"), 0, e),
              aiSelectMovesToFocus(spotHex("torzhok"), 0, e),
              aiSelectMovesToFocus(spotHex("ai_zaprudnya"), 0, e),
              aiSelectMovesToFocus(spotHex("ai_yegoryevsk"), 0, e),
              aiSelectMovesToFocus(spotHex("ai_orekhovo_zuyevo"), 0, e),
              aiSelectMovesToFocus(spotHex("ai_yegoryevsk_e"), 0, e));
          } else {
            let t = spotHex("moscow"),
              n = lookupUnit(t);
            currentTurn.turn > 1 &&
              aiSelectMovesToFocus(
                t,
                n && "german" === n.army ? 1 : 2,
                e,
                currentTurn.turn < 5 ? "tank" : null,
              );
            let i = spotHex("tula"),
              o = lookupUnit(i),
              r = spotHex("ryazan");
            currentTurn.turn > 1 &&
              (aiSelectMovesToFocus(r, 1, e),
              (o && "german" === o.army) || aiSelectMovesToFocus(i, 1, e));
            // the full map: Kalinin (taken on 14 October) from turn 2, Torzhok (beyond the boundary of Army Group North
            // until 17 October) from turn 3 (AI plan A, 29 November 2026)
            currentTurn.turn > 1 && aiSelectMovesToFocus(spotHex("kalinin"), 0, e);
            currentTurn.turn > 2 && aiSelectMovesToFocus(spotHex("torzhok"), 0, e);
            for (const n of b4mUnits
              .filter(function (t) {
                return (
                  t.army === currentTurn.army &&
                  t.position &&
                  westOfLine(t.position, "tank_west") &&
                  "tank" === t.type &&
                  0 ===
                    e.filter(function (e) {
                      return t.position.x === e[0].x && t.position.y === e[0].y;
                    }).length
                );
              })
              .sort(function (e, t) {
                return t.position.x - e.position.x;
              })) {
              const i = grid.get(n.position);
              let o = getValidNormalDestinations(i, currentTurn.army, n.movement)
                .filter(function (t) {
                  return (
                    t.x > i.x &&
                    (!aiDeepGate || (aiDeepGate.target(t) && aiDeepGate.unitOk(n, t))) &&
                    (!lookupUnit(t) ||
                      (lookupUnit(t) &&
                        e.filter(function (e) {
                          return t.x === e[0].x && t.y === e[0].y;
                        }).length > 0)) &&
                    0 ===
                      e.filter(function (e) {
                        return t.x === e[1].x && t.y === e[1].y;
                      }).length
                  );
                })
                .sort(function (e, i) {
                  return currentTurn.turn <= 3
                    ? e.distance(t) - i.distance(t) ||
                        i.x - e.x ||
                        (southOfLine(n.position, "mid_row") ? e.y - i.y : i.y - e.y)
                    : i.x - e.x || (southOfLine(n.position, "mid_row") ? e.y - i.y : i.y - e.y);
                });
              o.length > 0 && e.push([n.position, { x: o[0].x, y: o[0].y }]);
            }
            for (const t of b4mUnits
              .filter(function (e) {
                return (
                  "soviet" === e.army &&
                  e.position &&
                  (westOfLine(e.position, "target_west") ||
                    (eastOfLine(e.position, "target_west") && southOfLine(e.position, "target_south")))
                );
              })
              .sort(function (e, t) {
                return t.position.x - e.position.x;
              }))
              aiSelectMovesToFocus(Hex({ x: t.position.x, y: t.position.y }), 1, e);
            (currentTurn.turn > 4 &&
              grid.forEach(function (t) {
                t &&
                  westOfLine(t, "city_target_west") &&
                  t.city &&
                  "soviet" === t.control &&
                  aiSelectMovesToFocus(Hex({ x: t.x, y: t.y }), 0, e);
              }),
              currentTurn.turn > 4 &&
                (aiSelectMovesToFocus(spotHex("ai_verkhovye"), 0, e),
                aiSelectMovesToFocus(spotHex("ai_lipetsk_n"), 0, e)));
          }
          for (const t of b4mUnits
            .filter(function (t) {
              return (
                t.army === currentTurn.army &&
                t.position &&
                westOfLine(t.position, "push_west") &&
                0 ===
                  e.filter(function (e) {
                    return t.position.x === e[0].x && t.position.y === e[0].y;
                  }).length
              );
            })
            .sort(function (e, t) {
              return t.position.x - e.position.x;
            })) {
            const n = grid.get(t.position),
              unit = t;
            let i = getValidNormalDestinations(n, currentTurn.army, t.movement)
              .filter(function (t) {
                return (
                  t.x > n.x &&
                  westOfLine(t, "push_limit") &&
                  (!aiDeepGate || (aiDeepGate.target(t) && aiDeepGate.unitOk(unit, t))) &&
                  (!lookupUnit(t) ||
                    (lookupUnit(t) &&
                      e.filter(function (e) {
                        return t.x === e[0].x && t.y === e[0].y;
                      }).length > 0)) &&
                  0 ===
                    e.filter(function (e) {
                      return t.x === e[1].x && t.y === e[1].y;
                    }).length
                );
              })
              .sort(function (e, n) {
                return n.x - e.x || (southOfLine(t.position, "mid_row") ? e.y - n.y : n.y - e.y);
              });
            i.length > 0 && e.push([t.position, { x: i[0].x, y: i[0].y }]);
          }
          aiDeepGate = null;
          return e;
        })();
        if (0 === e.length)
          document.getElementById("step_movement_tip").innerText =
            "The enemy has chosen to complete the turn without moving any unit.";
        else {
          document.getElementById("step_movement_tip").innerText =
            "The enemy has selected units to move in order to complete this turn.";
          for (let t = 0; t < e.length; t++)
            setTimeout(
              function () {
                (scrollToHex(grid.get(e[t][0])),
                  handleMovement(e[t][0], getValidNormalDestinations),
                  handleMovement(e[t][1], getValidNormalDestinations));
              },
              2100 * (t + 1),
            );
        }
        setTimeout(function () {
          LAST_TURN === currentTurn.turn && "soviet" === currentTurn.army
            ? ((document.getElementById("next_step_movement").style.display = "none"),
              (document.getElementById("next_step_final").style.display = "block"),
              (document.getElementById("next_step_final").onclick = finalResults))
            : ((document.getElementById("next_step_final").style.display = "none"),
              (document.getElementById("next_step_movement").style.display = "block"),
              hasReinforcementStep(currentTurn.turn) && "german" === currentTurn.army
                ? (document.getElementById("next_step_movement").onclick = reinforcementPhase)
                : (document.getElementById("next_step_movement").onclick = replacementPhase));
        }, 2150 * e.length);
      }, 100));
}
let followingReinforcement = !1;
// Russian reinforcements, new partisan bands and partisan operations (one action per band and turn)
const PARTISAN_ACTIONS = [
  { id: "raid", label: "Raid", tip: "Ambush the supply columns of a German unit within 2 hexes: it gains 2 fatigue points for each strength point of the band, and cannot recover any fatigue at the start of the next German turn." },
  { id: "sabotage", label: "Sabotage rail", tip: "Cut the German supply line: blow up the railway in a hex within 1 hex. Only the Russians move by rail in this game, but the German armies lived on the railways for their ammunition, fuel and food. For the next two German turns, German units within 2 hexes of the cut gain +1 fatigue at the start of their turn and cannot recover." },
  { id: "guide", label: "Guide the army", tip: "This turn, Russian attacks on German units within 1 hex of the band gain one odds column." },
  { id: "seize", label: "Rise in a town", tip: "A German-held town within 2 hexes with no German unit in or next to it, if the bands within 2 hexes of it total 3 strength or more: roll a die; up to their total strength (at most 5) the town becomes Russian, otherwise every band taking part loses 1 strength." },
  { id: "move", label: "Move", tip: "Slip through the forests to an empty forest hex (a fortified line in a forest too) within 2 hexes." },
  { id: "recruit", label: "Recruit", tip: "+1 strength (at most 3), only with no German unit within 2 hexes." },
];
function reinforcementPhase(e) {
  e && e.stopPropagation();
  if (gateHistoryEvent(reinforcementPhase, currentTurn.turn, "soviet")) return;
  if (gateDamEvents("start", currentTurn.turn, "soviet", reinforcementPhase)) return;
  // the German turn ends: its routed units out of contact and in communication rally
  "movement" === currentTurn.phase && rallyRouted(currentTurn.army);
  (cleanAndSaveBeforeNewPhase("reinforcementPhase"),
    (currentTurn.army = "soviet"),
    (currentTurn.phase = "replacement"),
    (currentTurn.subphase = "reinforcement"),
    (document.getElementById("step_replacement_count").innerHTML = ""),
    (document.getElementById("skip_replacement").style.display = "none"),
    (document.getElementById("undo_replacement").style.display = "none"),
    (document.getElementById("next_step_replacement").style.display = "none"),
    (document.getElementById("next_step_reinforcement").style.display = "none"),
    (document.getElementById("step_replacement").style.display = "block"),
    (document.querySelector("#step_replacement > div.hud_title > img").src =
      "img/" + currentTurn.army + "_turn_hd.png"));
  const isHuman = "" === playAIAs || playAIAs !== currentTurn.army,
    plan = SPECIAL_ARRIVALS[currentTurn.turn] || {},
    canvas = document.getElementById("canvas_step_reinforcement"),
    tip = document.getElementById("step_replacement_tip"),
    count = document.getElementById("step_replacement_count"),
    nextButton = document.getElementById("next_step_reinforcement");
  isHuman && (document.getElementById("undo_replacement").style.display = "inline-block");
  // Every band may act once in each Russian turn; the help of the guides lasts for this turn only
  for (const e of partisans) ((e.strength = e.strength || 1), (e.acted = !1));
  partisanGuides = partisanGuides.filter(function (e) {
    return e.turn === currentTurn.turn;
  });
  raiseStayBehind();
  // the withdrawals and renamings of this turn, then the units arriving (js/mapdata.js, unitEvents)
  unitEventsAtTurnStart("soviet");
  const arriving = arrivalsDue(currentTurn.turn, "soviet");
  let units = arriving
      .map(function (ev) {
        return unitById(ev.unit);
      })
      .filter(Boolean),
    skiLeft = plan.ski || 0,
    // the NKVD brigade dropped behind the lines forms 2 bands of strength 2
    nkvdDrop = 3 === currentTurn.turn && "drop" === decisions.nkvd,
    partisansLeft = Math.max(0, Math.min((plan.partisans || 0) + (nkvdDrop ? 2 : 0), MAX_PARTISANS - partisans.length)),
    bandStrength = nkvdDrop ? 2 : 1,
    actionChoice = null,
    actionNote = "",
    selectedBand = null;
  const allHexes = function () {
      return b4mGrid.map(function (e) {
        return grid.get({ x: e.x, y: e.y });
      });
    },
    // the hexes the next arriving unit may be put on: its entry hexes, else the nearest that will do (entryHexes)
    unitHexes = function () {
      // (a unit that no hex can take is left off the map: from the next turn it can be rebuilt)
      for (; units.length; units.shift()) {
        const h = entryHexes(units[0]);
        if (h.length) return h;
      }
      return [];
    },
    skiCandidates = function () {
      return b4mUnits.filter(function (e) {
        return (
          "soviet" === e.army &&
          "infantry" === e.type &&
          e.position &&
          !e.ski &&
          isInCommunication(grid.get(e.position), "soviet")
        );
      });
    },
    // behind the German lines: cut off from Russian communication, or farther from Moscow than the German front
    partisanHexes = function () {
      const moscow = grid.get(MOSCOW),
        front = Math.min.apply(
          null,
          germanPositions().map(function (e) {
            return e.distance(moscow);
          }),
        );
      return allHexes().filter(function (e) {
        return (
          forestHex(e) &&
          !lookupUnit(e) &&
          !hasPartisan(e) &&
          !isEZOC(e, "soviet") &&
          (e.distance(moscow) > front + 1 || !isInCommunication(e, "soviet"))
        );
      });
    },
    // the band giving orders: the one clicked on the map, else the first one that has not acted
    actingBand = function () {
      return selectedBand && !selectedBand.acted && partisans.indexOf(selectedBand) > -1
        ? selectedBand
        : partisans.find(function (e) {
            return !e.acted;
          }) || null;
    },
    nkvdStage = function () {
      return 3 === currentTurn.turn && "infantry" === decisions.nkvd && !nkvdDone() && nkvdCandidates().length > 0;
    },
    canRecruit = function (e) {
      return e.strength < PARTISAN_MAX_STRENGTH && 0 === germanUnitsWithin(grid.get(e), 2).length;
    },
    // Hexes an action of the band can target (empty list: the action needs no target, or is not possible)
    actionTargets = function (e, t) {
      const n = grid.get(e);
      return "raid" === t
        ? germanUnitsWithin(n, 2).map(function (e) {
            return grid.get(e.position);
          })
        : "sabotage" === t
          ? allHexes().filter(function (e) {
              const t = lookupUnit(e);
              return (
                e.rail &&
                e.rail.length > 0 &&
                n.distance(e) <= 1 &&
                !(t && "german" === t.army) &&
                !railCuts.some(function (t) {
                  return t.x === e.x && t.y === e.y;
                })
              );
            })
          : "move" === t
            ? allHexes().filter(function (e) {
                return (
                  forestHex(e) &&
                  !lookupUnit(e) &&
                  !partisanAt(e) &&
                  n.distance(e) >= 1 &&
                  n.distance(e) <= 2
                );
              })
            : "seize" === t
              ? allHexes().filter(function (e) {
                  return n.distance(e) <= 2 && risingStrength(e) > 0;
                })
              : [];
    },
    actionPossible = function (e, t) {
      return "recruit" === t
        ? canRecruit(e)
        : "guide" === t || "wait" === t || actionTargets(e, t).length > 0;
    },
    stage = function () {
      return units.length > 0 && unitHexes().length > 0
        ? "units"
        : nkvdStage()
          ? "nkvd"
          : skiLeft > 0 && skiCandidates().length > 0
          ? "ski"
          : partisansLeft > 0 && partisanHexes().length > 0
            ? "partisans"
            : actingBand()
              ? "actions"
              : "done";
    },
    germanPositions = function () {
      return b4mUnits
        .filter(function (e) {
          return "german" === e.army && e.position;
        })
        .map(function (e) {
          return Hex(e.position);
        });
    },
    distanceToGermans = function (e) {
      let t = 99;
      for (const n of germanPositions()) t = Math.min(t, e.distance(n));
      return t;
    },
    hexLabel = function (e) {
      return String(e.x + 1).padStart(2, "0") + String(e.y + 1).padStart(2, "0");
    },
    doAction = function (e, t, n) {
      if ("raid" === t) {
        const t = lookupUnit(n),
          i = b4mUnits[b4mUnitsIndex(t)],
          o = i.fatigue || 0;
        (addFatigue(t, 2 * e.strength),
          // the supply columns are lost: no rest at the start of the next German turn
          (i.raided = currentTurn.turn + 1),
          (actionNote =
            "Partisans ambush the supply columns of the " +
            unitName(t) +
            ": fatigue " +
            o +
            " \u2192 " +
            (i.fatigue || 0) +
            " (" +
            ["fresh", "tired", "exhausted", "spent"][fatigueLevel(i)] +
            "), and it cannot rest next turn."));
      } else
        "sabotage" === t
          ? (railCuts.push({ x: n.x, y: n.y, until: currentTurn.turn + 2 }),
            (actionNote = "Partisans blow up the railway at " + hexLabel(n) + "."))
          : "guide" === t
            ? (partisanGuides.push({ x: e.x, y: e.y, turn: currentTurn.turn }),
              (actionNote = "Partisans will guide the Red Army around " + hexLabel(e) + " this turn."))
            : "move" === t
              ? ((e.x = n.x), (e.y = n.y), (actionNote = "A partisan band moves to " + hexLabel(n) + "."))
              : "recruit" === t
                ? ((e.strength = Math.min(PARTISAN_MAX_STRENGTH, e.strength + 1)),
                  (actionNote = "A partisan band grows to strength " + e.strength + "."))
                : "seize" === t
                  ? (actionNote = announceRising(partisanRising(n)))
                  : (actionNote = "");
      ((e.acted = !0), (actionChoice = null), drawPartisans(), scheduleStatusRefresh(), refresh());
    },
    actionButtons = function (e) {
      count.innerHTML = "";
      const t = document.createElement("div");
      t.className = "partisan_actions";
      for (const n of PARTISAN_ACTIONS) {
        const i = document.createElement("span"),
          o = actionPossible(e, n.id);
        ((i.className = "partisan_action" + (o ? "" : " disabled") + (actionChoice === n.id ? " chosen" : "")),
          (i.innerText = n.label),
          (i.title = n.tip),
          o &&
            (i.onclick = function (t) {
              (t.stopPropagation(),
                "guide" === n.id || "recruit" === n.id || "wait" === n.id
                  ? doAction(e, n.id, null)
                  : ((actionChoice = n.id), refresh()));
            }),
          t.appendChild(i));
      }
      count.appendChild(t);
      const n = document.createElement("div");
      ((n.className = "partisan_hint"),
        (n.innerText = actionChoice
          ? PARTISAN_ACTIONS.find(function (e) {
              return e.id === actionChoice;
            }).tip + " Click a highlighted hex."
          : actionNote),
        count.appendChild(n));
    },
    refresh = function () {
      hexHighlights.clearRect(0, 0, canvasHexHighlights.width, canvasHexHighlights.height);
      const e = stage();
      let t = [];
      if ("units" === e) {
        t = unitHexes();
        const u = units[0],
          ev = arriving.find(function (x) {
            return x.unit === u.id;
          }),
          p = ev ? eventPlace(ev) : "",
          own = (B4M_MAP.entries[u.id] || []).some(function (q) {
            return t.some(function (h) {
              return h.x === q[0] && h.y === q[1];
            });
          });
        ((tip.innerText = isHuman
          ? L(
              "Arriving: the " + unitName(u) + (p ? " at " + p : "") + ". Put it on a highlighted hex." + (own ? "" : " Its arrival hex cannot take it now: the nearest hexes that can are highlighted."),
              "到达：" + unitName(u) + (p ? "，到达地点" + p : "") + "。把它放到亮起的格子上。" + (own ? "" : "它的到达格现在放不下，亮起的是离它最近、能放的格。"),
            )
          : L("The enemy's " + unitName(u) + " arrives" + (p ? " at " + p : "") + ".", "敌方" + unitName(u) + "到达" + p + "。")),
          (count.innerHTML = ""),
          drawAvailableUnits(canvas, units),
          (canvas.style.display = "block"));
      } else if ("nkvd" === e)
        ((t = nkvdCandidates().map(function (e) {
          return grid.get(e.position);
        })),
          (canvas.style.display = "none"),
          (tip.innerText = isHuman
            ? "The NKVD brigade joins the line: click a half-strength infantry army in communication (highlighted). It becomes a shock army, 5-4 now and 10-4 once restored."
            : "The NKVD brigade joins an army in the line."),
          (count.innerHTML = ""));
      else if ("ski" === e)
        ((t = skiCandidates().map(function (e) {
          return grid.get(e.position);
        })),
          (tip.innerText = isHuman
            ? "Ski battalions arrive: select infantry armies in communication to reinforce them (optional). In winter, ski-reinforced armies move through forests (fortified lines in a forest too) at 1 MP per hex and ignore the forest shift when they attack."
            : "The enemy reinforces infantry armies with ski battalions."),
          (count.innerHTML = "Ski battalions left: <strong>" + skiLeft + "</strong>"),
          drawReinforcementTokens(canvas, "ski", skiLeft));
      else if ("partisans" === e)
        ((t = partisanHexes()),
          (tip.innerText = isHuman
            ? (nkvdDrop
                ? "The NKVD detachments cross the front into the German rear: place them as partisan bands of strength 2"
                : "New partisan bands form behind the German lines: place them") +
              " on forest hexes (fortified lines in a forest too) behind the German lines, not next to German units (optional)."
            : nkvdDrop
              ? "The NKVD detachments cross the front into the German rear."
              : "New partisan bands form behind the German lines."),
          (count.innerHTML = "New bands left: <strong>" + partisansLeft + "</strong>"),
          drawReinforcementTokens(canvas, "partisans", partisansLeft));
      else if ("actions" === e) {
        const e = actingBand();
        ((canvas.style.display = "none"),
          highlightHex(hexHighlights, grid.get(e), "rgba(255, 215, 0, 0.55)"),
          partisans.forEach(function (t) {
            t.acted || t === e || highlightHex(hexHighlights, grid.get(t), "rgba(255, 215, 0, 0.22)");
          }),
          (t = actionChoice ? actionTargets(e, actionChoice) : []),
          (tip.innerText = isHuman
            ? "Partisan band at " + hexLabel(e) + " (strength " + e.strength + "): choose its action for this turn. Click another band to give it its orders first; click Next when you are done."
            : "Partisan operations behind the German lines."),
          isHuman ? actionButtons(e) : (count.innerText = actionNote));
      } else
        ((tip.innerText = isHuman
          ? "All the reinforcements have been deployed and the partisans have acted."
          : "The enemy has deployed its reinforcements and its partisans have acted."),
          (count.innerText = actionNote),
          (canvas.style.display = "none"));
      for (const n of t) highlightHex(hexHighlights, n);
      // The arriving units must be placed; everything else is optional for a human player
      (isHuman ? "units" !== e && "nkvd" !== e : "done" === e)
        ? ((followingReinforcement = !0),
          (nextButton.style.display = "block"),
          (nextButton.onclick = replacementPhase))
        : (nextButton.style.display = "none");
    },
    act = function (e) {
      if (!e) return;
      const t = stage(),
        n = hexCenterPx(e);
      if ("units" === t) {
        if (
          !unitHexes().some(function (t) {
            return t.equals(e);
          })
        )
          return;
        placeUnitOn(units.shift(), e);
      } else if ("nkvd" === t) {
        const t = lookupUnit(e);
        if (
          !t ||
          !nkvdCandidates().some(function (e) {
            return e.id === t.id;
          })
        )
          return;
        const i = b4mUnits[b4mUnitsIndex(t)];
        (convertToShockArmy(i),
          drawUnit(board, i, n.x - 30, n.y - 30),
          (actionNote = "The NKVD brigade joins the " + unitName(i) + "."));
      } else if ("ski" === t) {
        const t = lookupUnit(e);
        if (
          !t ||
          !skiCandidates().some(function (e) {
            return e.id === t.id;
          })
        )
          return;
        const i = b4mUnits[b4mUnitsIndex(t)];
        ((i.ski = !0), skiLeft--, drawUnit(board, i, n.x - 30, n.y - 30));
      } else if ("partisans" === t) {
        if (
          !partisanHexes().some(function (t) {
            return t.equals(e);
          })
        )
          return;
        // a new band organises itself: it acts from the next turn on
        (partisans.push({ x: e.x, y: e.y, strength: bandStrength, acted: !0 }), partisansLeft--, drawPartisans(), partisanWarStarts());
      } else {
        if ("actions" !== t) return;
        // clicking another band gives it the orders
        const band = partisanAt(e);
        if (band && !band.acted && band !== actingBand())
          return ((selectedBand = band), (actionChoice = null), void refresh());
        if (!actionChoice) return;
        const n = actingBand();
        if (
          !actionTargets(n, actionChoice).some(function (t) {
            return t.equals(e);
          })
        )
          return;
        return void doAction(n, actionChoice, e);
      }
      refresh();
    };
  if (
    ((handleReinforcementClick = function (e) {
      "counters_highlights" === e.target.id && act(grid.get(pickHex(e)));
    }),
    refresh(),
    isHuman)
  )
    document.addEventListener("click", handleReinforcementClick);
  else {
    const e = {};
    reinforcementAIToken = e;
    const t = function () {
      if (reinforcementAIToken !== e || "reinforcement" !== currentTurn.subphase) return;
      const n = stage();
      let i = null;
      if ("units" === n) {
        const e = unitHexes();
        i = isWinterTurn()
          ? e.sort(function (e, t) {
              return distanceToGermans(e) - distanceToGermans(t);
            })[0]
          : e[0];
      } else if ("nkvd" === n)
        i = nkvdCandidates()
          .map(function (e) {
            return grid.get(e.position);
          })
          .sort(function (e, t) {
            return distanceToGermans(e) - distanceToGermans(t);
          })[0];
      else if ("ski" === n)
        i = skiCandidates()
          .map(function (e) {
            return grid.get(e.position);
          })
          .sort(function (e, t) {
            return distanceToGermans(e) - distanceToGermans(t);
          })[0];
      else if ("partisans" === n) {
        const e = function (e) {
          return germanPositions().filter(function (t) {
            return e.distance(t) <= 3;
          }).length;
        };
        i = partisanHexes().sort(function (t, n) {
          return e(n) - e(t);
        })[0];
      } else if ("actions" === n) {
        // the computer raids the strongest German unit in reach, else cuts a railway, else recruits
        const e = actingBand(),
          n = actionTargets(e, "raid")
            .map(function (e) {
              return lookupUnit(e);
            })
            .sort(function (e, t) {
              return (
                ("full" === t.strength ? t.combatFull : t.combatReduced) -
                ("full" === e.strength ? e.combatFull : e.combatReduced)
              );
            })[0],
          o = actionTargets(e, "sabotage")[0],
          s = actionTargets(e, "seize")[0];
        return (
          s
            ? doAction(e, "seize", s)
            : n
            ? doAction(e, "raid", grid.get(n.position))
            : o
              ? doAction(e, "sabotage", o)
              : doAction(e, canRecruit(e) ? "recruit" : "wait", null),
          void setTimeout(t, 1500)
        );
      }
      i &&
        (scrollToHex(i),
        act(i),
        setTimeout(t, 1500));
    };
    setTimeout(t, 1500);
  }
}
const isInCommunication = function (e, t) {
  let n = Hex(grid.get(e));
  // a hex out of the game this turn (the sector of Army Group North) is in nobody's communication
  if ("off" === n.terrain) return !1;
  if ("soviet" === t ? n.sovietReplacement : n.germanReplacement) return !0;
  // Russian units in or next to a partisan hex are supplied by the partisans
  if ("soviet" === t && nearPartisans(n)) return !0;
  const i = "soviet" === t ? 10 * (B4M_MAP.cols - 1 - n.x) : 10 * n.x,
    o = "german" === t ? "soviet" : "german";
  ((n.credit = i), (n.path = []));
  let r = [n],
    a = [n],
    l = 0;
  for (; r.length > 0; ) {
    let e = r.shift();
    l++;
    const n = "soviet" === t ? e.sovietReplacement : e.germanReplacement,
      i = lookupUnit(e);
    if (l > 1 && n && (!i || i.army === t) && !isEZOC(e, t) && !("german" === t && hasPartisan(e)))
      return !0;
    for (const n of grid.neighborsOf(e)) {
      let i = Hex(n);
      if (i && "off" !== i.terrain) {
        i.credit = e.credit - 1;
        let n = lookupUnit(i);
        (n && n.army === o && (i.credit = -1),
          isEZOC(i, t) && i.credit > -1 && (i.credit = 0),
          // Partisans cut German lines of communication through their own hex only: a band has no zone of control
          "german" === t && hasPartisan(i) && (i.credit = -1));
        let l = indexOfHex(i, a);
        l < 0
          ? i.credit > -1 &&
            (a.push(i), (i.path = e.path.slice()), i.path.push({ x: e.x, y: e.y }), r.push(i))
          : i.credit > a[l].credit &&
            ((a[l].credit = i.credit),
            (i.path = e.path.slice()),
            i.path.push({ x: e.x, y: e.y }),
            r.push(i));
      }
    }
  }
  return !1;
};
function replacementPhase(e) {
  e && e.stopPropagation();
  // the side and turn that are about to start
  const nextArmy = "german" === currentTurn.army || followingReinforcement ? "soviet" : "german",
    nextTurn = "german" === currentTurn.army || followingReinforcement ? currentTurn.turn : currentTurn.turn + 1;
  if (gateHistoryEvent(replacementPhase, nextTurn, nextArmy, !0)) return;
  // the dams the side about to move may blow (full-map talk 14)
  if (gateDamEvents("start", nextTurn, nextArmy, replacementPhase)) return;
  // the turn of the side that has just moved ends: its routed units out of contact and in communication rally
  "movement" === currentTurn.phase && rallyRouted(currentTurn.army);
  (cleanAndSaveBeforeNewPhase("replacementPhase"),
    "german" === currentTurn.army
      ? (currentTurn.army = "soviet")
      : (followingReinforcement ||
          (currentTurn.turn++, setTurnInfo(), (currentTurn.army = "german")),
        (followingReinforcement = !1)),
    (currentTurn.phase = "replacement"),
    (currentTurn.subphase = "standard"),
    processTurnFatigue(currentTurn.army),
    // the German withdrawals and arrivals of this turn (the Russian ones come in the reinforcement step)
    "german" === currentTurn.army && unitEventsAtTurnStart("german"),
    runPendingDecision(),
    (document.getElementById("step_replacement").style.display = "block"),
    (document.getElementById("next_step_reinforcement").style.display = "none"),
    (document.querySelector("#step_replacement > div.hud_title > img").src =
      "img/" + currentTurn.army + "_turn_hd.png"),
    "" === playAIAs || playAIAs !== currentTurn.army
      ? ((document.getElementById("step_replacement_tip").innerText =
          "Place new half-strength units in the eligible area of the map or flip a half-strength unit that is currently on the map over to its full-strength side."),
        (document.getElementById("skip_replacement").style.display = "block"),
        (document.getElementById("undo_replacement").style.display = "inline-block"))
      : ((document.getElementById("step_replacement_tip").innerText =
          "The enemy places new half-strength units in the eligible area of the map or flips half-strength units that are currently on the map over to their full-strength side."),
        (document.getElementById("skip_replacement").style.display = "none"),
        (document.getElementById("undo_replacement").style.display = "none")),
    (document.getElementById("skip_to_special_movement").onclick = function () {
      ((document.getElementById("next_step_replacement").style.display = this.checked
        ? "block"
        : "none"),
        (document.getElementById("next_step_replacement").onclick = specialMovementPhase),
        (document.getElementById("undo_replacement").style.display = this.checked
          ? "none"
          : "inline-block"));
    }));
  let t = 0;
  t =
    "soviet" === currentTurn.army
      ? Math.max(
          0,
          (3 === currentTurn.turn || 4 === currentTurn.turn ? 4 : 5) +
            takeLiberationBonus() +
            decisionReplacements(currentTurn.turn, "soviet"),
        )
      : smolenskBaseLost()
        ? 0
        : Math.max(0, 1 + decisionReplacements(currentTurn.turn, "german"));
  const n = function () {
    const skipBox = document.getElementById("skip_to_special_movement");
    t > 0 &&
      ("" === playAIAs || playAIAs !== currentTurn.army) &&
      ((document.getElementById("next_step_replacement").style.display = skipBox.checked ? "block" : "none"),
      (document.getElementById("next_step_replacement").onclick = specialMovementPhase),
      (document.getElementById("undo_replacement").style.display = skipBox.checked ? "none" : "inline-block"),
      (document.getElementById("skip_replacement").style.display = "block"));
    t > 0
      ? "" === playAIAs || playAIAs !== currentTurn.army
        ? (document.getElementById("step_replacement_count").innerHTML =
            "You have <strong>" +
            t +
            "</strong> replacement step" +
            (t > 1 ? "s" : "") +
            " left to assign.")
        : (document.getElementById("step_replacement_count").innerHTML =
            "The enemy has <strong>" +
            t +
            "</strong> replacement step" +
            (t > 1 ? "s" : "") +
            " left to assign.")
      : ("" === playAIAs || playAIAs !== currentTurn.army
          ? (document.getElementById("step_replacement_count").innerHTML =
              "You have finished assigning your replacements.")
          : (document.getElementById("step_replacement_count").innerHTML =
              "The enemy has finished assigning replacements."),
        (document.getElementById("skip_replacement").style.display = "none"),
        (document.getElementById("next_step_replacement").style.display = "block"),
        (document.getElementById("next_step_replacement").onclick = specialMovementPhase));
  };
  n();
  "soviet" === currentTurn.army &&
    moscowLost() &&
    (document.getElementById("step_replacement_tip").innerText += L(
      " Moscow is in German hands: until it is retaken, every unit of yours gains " + FATIGUE.moscowLost + " fatigue at the start of each of your turns.",
      "莫斯科在德军手中：夺回之前，你的每支部队在每个己方回合开始时 +" + FATIGUE.moscowLost + " 疲劳。",
    ));
  "german" === currentTurn.army &&
    smolenskBaseLost() &&
    (document.getElementById("step_replacement_tip").innerText += L(
      " Smolensk, the supply base of Army Group Centre, is lost or cut off: no German replacements this turn, and no German unit recovers fatigue.",
      "中央集团军群的补给基地斯摩棱斯克失守或被切断：本回合德军没有补充兵，所有德军都不能恢复疲劳。",
    ));
  const i = function () {
    let e = b4mUnits
      .filter(function (e) {
        return (
          // a unit not in the scenario (gone or elsewhere at its date) is never rebuilt
          e.army === currentTurn.army && currentTurn.turn > arrivalTurnOf(e.id) && !e.position && !e.absent
        );
      })
      .sort(function (e, t) {
        // (equal strengths: the lower number first, the operational groups last)
        const num = function (u) {
          const n = parseInt(u.id.replace(/\D/g, ""), 10);
          return isNaN(n) ? 999 : n;
        };
        return ("infantry" === e.type && "tank" === t.type) || "shock" === t.type
          ? 1
          : ("tank" === e.type && "infantry" === t.type) || "shock" === e.type
            ? -1
            : t.combatFull - e.combatFull || num(e) - num(t);
      });
    return 0 === e.length ? null : ((e[0].strength = "reduced"), (e[0].ski = !1), (e[0].fatigue = 0), (e[0].routed = !1), e[0]);
  };
  let o = [];
  i() &&
    (o = b4mGrid
      .filter(function (e) {
        let t = grid.get({ x: e.x, y: e.y }),
          n = !1;
        // (a hex out of the game this turn takes no unit)
        if ("off" === t.terrain) return !1;
        return (
          !("soviet" === currentTurn.army ? t.sovietReplacement : t.germanReplacement) ||
          lookupUnit(t) ||
          isEZOC(t, currentTurn.army) ||
          (t.city && "none" !== t.city && t.control && t.control !== currentTurn.army)
            ? t.city &&
              "none" !== t.city &&
              t.control === currentTurn.army &&
              !lookupUnit(t) &&
              (("soviet" === currentTurn.army && "moscow" === t.city && !moscowRuined()) ||
                isInCommunication(t, currentTurn.army)) &&
              (highlightHex(hexHighlights, t), (n = !0))
            : (highlightHex(hexHighlights, t), (n = !0)),
          n
        );
      })
      .sort(function (e, t) {
        let n = 0;
        switch (e.city) {
          case "moscow":
            n = 3;
            break;
          case "major":
          case "base":
            n = 2;
            break;
          case "normal":
            n = 1;
        }
        let i = 0;
        switch (t.city) {
          case "moscow":
            i = 3;
            break;
          case "major":
          case "base":
            i = 2;
            break;
          case "normal":
            i = 1;
        }
        return i - n || e.y - t.y;
      }));
  // a step can also rest a full-strength unit in communication: it loses all its fatigue
  const restable = function (e) {
    return (
      e.army === currentTurn.army &&
      "full" === e.strength &&
      e.position &&
      (e.fatigue || 0) > 0 &&
      (("soviet" === currentTurn.army && "moscow" === grid.get(e.position).city && !moscowRuined()) ||
        isInCommunication(Hex(e.position), currentTurn.army))
    );
  };
  for (const e of b4mUnits) restable(e) && highlightHex(hexHighlights, Hex(e.position), "rgba(255, 196, 90, 0.35)");
  // every step taken in this phase, in order: a second click on its hex takes it back (the step returns)
  const tipEl = document.getElementById("step_replacement_tip");
  let tipBeforeAllBack = null;
  const placeHexes = o.slice(),
    steps = [],
    stepAt = function (hex) {
      for (let k = steps.length - 1; k >= 0; k--) if (steps[k].x === hex.x && steps[k].y === hex.y) return k;
      return -1;
    },
    clearCheck = function (hex) {
      const c = hexCenterPx(hex);
      countersHighlights.clearRect(c.x - 40, c.y - 40, 80, 80);
    },
    undoStep = function (k) {
      const s = steps.splice(k, 1)[0],
        hex = Hex(grid.get({ x: s.x, y: s.y })),
        c = hexCenterPx(hex),
        u = b4mUnits[s.index];
      clearCheck(hex);
      if ("place" === s.kind) {
        // the unit goes back off the map; the free placement hexes light up again
        (clearUnit(board, u, c.x - 40, c.y - 40), (u.position = null), (u.strength = s.strength), (u.ski = s.ski), (u.fatigue = s.fatigue));
        for (const h of o) clearHex(hexHighlights, Hex(h));
        o = placeHexes.filter(function (h) {
          return !lookupUnit(Hex(grid.get({ x: h.x, y: h.y })));
        });
        for (const h of o) highlightHex(hexHighlights, Hex(h));
        null !== tipBeforeAllBack && ((tipEl.innerText = tipBeforeAllBack), (tipBeforeAllBack = null));
      } else if ("restore" === s.kind) {
        ((u.strength = "reduced"), (u.fatigue = s.fatigue), drawUnit(board, u, c.x - 30, c.y - 30), r.push(u), highlightHex(hexHighlights, hex));
      } else ((u.fatigue = s.fatigue), highlightHex(hexHighlights, hex, "rgba(255, 196, 90, 0.35)"));
      (scheduleStatusRefresh(), t++, n());
    };
  ("" === playAIAs || playAIAs !== currentTurn.army) &&
    (document.getElementById("step_replacement_tip").innerText +=
      (0 === o.length
        ? " No unit of yours is off the map to be rebuilt now, so a step can only restore a half-strength unit in communication or rest a tired full-strength one."
        : "") + " A step spent on a full-strength unit in communication (orange) clears all its fatigue.");
  let r = b4mUnits.filter(function (e) {
    return (
      !(
        e.army !== currentTurn.army ||
        "reduced" !== e.strength ||
        !e.position ||
        !(
          ("soviet" === currentTurn.army && "moscow" === grid.get(e.position).city && !moscowRuined()) ||
          isInCommunication(Hex(e.position), currentTurn.army)
        )
      ) && (highlightHex(hexHighlights, Hex(e.position)), !0)
    );
  });
  const a = function (e) {
    if (e && e.x >= 0 && e.y >= 0 && grid.get(e)) {
      const a = Hex(grid.get(e)),
        l = lookupUnit(a);
      if (a && stepAt(a) > -1) return void undoStep(stepAt(a));
      if (a && t > 0) {
        let e = -1;
        for (let t = 0; t < o.length; t++)
          if (Hex(o[t]).equals(a)) {
            e = t;
            break;
          }
        if (e > -1) {
          let r = i();
          if (r) {
            steps.push({ kind: "place", x: a.x, y: a.y, index: b4mUnitsIndex(r), strength: r.strength, ski: r.ski, fatigue: r.fatigue });
            clearHex(hexHighlights, a);
            let i = hexCenterPx(a);
            ((r.position = { x: a.x, y: a.y }),
              drawUnit(board, r, i.x - 30, i.y - 30),
              countersHighlights.drawImage(
                document.getElementById("check_counter"),
                i.x - 40,
                i.y - 40,
                80,
                80,
              ),
              o.splice(e, 1),
              t--,
              n());
          }
          // the last eliminated unit is back on the map: the placement hexes go out, and the tip says why
          // (out here, i is the function that finds the next unit to rebuild, not the point of the hex)
          if (r && o.length > 0 && !i()) {
            for (const h of o) clearHex(hexHighlights, Hex(h));
            o = [];
            t > 0 &&
              null === tipBeforeAllBack &&
              ("" === playAIAs || playAIAs !== currentTurn.army) &&
              ((tipBeforeAllBack = tipEl.innerText),
              (tipEl.innerText += L(
                " All your eliminated units are back on the map, so no new unit can be placed: the remaining steps can only restore a half-strength unit in communication or rest a tired full-strength one (orange).",
                "被消灭的部队已经全部重建，没有新部队可以放了：剩下的补充兵员只能补充有补给的减员部队，或者让疲劳的满编部队（橙色）休整。",
              )));
          }
        } else if (l && l.army === currentTurn.army) {
          let e = -1;
          for (let t = 0; t < r.length; t++)
            if (Hex(r[t].position).equals(a)) {
              e = t;
              break;
            }
          if (e > -1) {
            steps.push({ kind: "restore", x: a.x, y: a.y, index: b4mUnitsIndex(r[e]), fatigue: b4mUnits[b4mUnitsIndex(r[e])].fatigue || 0 });
            ((r[e].strength = "full"), (b4mUnits[b4mUnitsIndex(r[e])].fatigue = 0), clearHex(hexHighlights, a));
            let i = hexCenterPx(a);
            (drawUnit(board, r[e], i.x - 30, i.y - 30),
              countersHighlights.drawImage(
                document.getElementById("check_counter"),
                i.x - 40,
                i.y - 40,
                80,
                80,
              ),
              r.splice(e, 1),
              t--,
              n());
          } else {
            const e = b4mUnits[b4mUnitsIndex(l)];
            if (e && restable(e)) {
              steps.push({ kind: "rest", x: a.x, y: a.y, index: b4mUnitsIndex(e), fatigue: e.fatigue || 0 });
              ((e.fatigue = 0), clearHex(hexHighlights, a));
              const i = hexCenterPx(a);
              (countersHighlights.drawImage(document.getElementById("check_counter"), i.x - 40, i.y - 40, 80, 80),
                scheduleStatusRefresh(),
                t--,
                n());
            }
          }
        }
      }
    }
  };
  // only clicks on the map count (not on the panel, nor on the charts beyond the grid)
  handleReplacementClick = function (e) {
    if ("counters_highlights" !== e.target.id) return;
    const t = pickHex(e);
    a(t);
  };
  if ("" === playAIAs || playAIAs !== currentTurn.army)
    document.addEventListener("click", handleReplacementClick);
  else {
    const e = (function () {
      let e = [];
      ((isStrategicCityHex = function (e, t) {
        const p = { x: e, y: t };
        if (
          atCity(p, "moscow") ||
          atCity(p, "tula") ||
          (currentTurn.turn > 1 && atCity(p, "ryazan")) ||
          (currentTurn.turn < 4 && atCity(p, "mozhaisk")) ||
          atCity(p, "kalinin") ||
          atCity(p, "torzhok")
        )
          return !0;
      }),
        (isStrategicMoscowAreaHex = function (e, t) {
          return Hex({ x: e, y: t }).distance(spotHex("moscow")) < 2;
        }),
        (isStrategicTulaAreaHex = function (e, t) {
          return Hex({ x: e, y: t }).distance(spotHex("tula")) < 2;
        }),
        (isStrategicRyazanAreaHex = function (e, t) {
          return Hex({ x: e, y: t }).distance(spotHex("ryazan")) < 2;
        }),
        // the railway hexes east of Moscow
        (isStrategicRailwayHex = function (e, t) {
          const p = { x: e, y: t };
          return ["ai_yegoryevsk_e", "ai_orekhovo_zuyevo_e", "ai_kirzhach_e", "ai_zagorsk", "ai_bronnitsy", "ai_berendeyevo"].some(function (id) {
            return atSpot(p, id);
          });
        }),
        "soviet" === currentTurn.army
          ? r.sort(function (e, t) {
              return e.position.x - t.position.x;
            })
          : r.sort(function (e, t) {
              return t.combatFull - e.combatFull || t.position.x - e.position.x;
            }),
        "soviet" === currentTurn.army
          ? o.sort(function (e, t) {
              return e.y - t.y;
            })
          : o.sort(function (e, t) {
              return t.x - e.x;
            }));
      for (const n of r) {
        if (e.length === t) break;
        isStrategicCityHex(n.position.x, n.position.y) &&
          0 ===
            e.filter(function (e) {
              return n.position.x === e.x && n.position.y === e.y;
            }).length &&
          e.push({ x: n.position.x, y: n.position.y });
      }
      for (const n of o) {
        if (e.length === t) break;
        isStrategicCityHex(n.x, n.y) &&
          0 ===
            e.filter(function (e) {
              return n.x === e.x && n.y === e.y;
            }).length &&
          e.push({ x: n.x, y: n.y });
      }
      for (const n of r) {
        if (e.length === t) break;
        isStrategicMoscowAreaHex(n.position.x, n.position.y) &&
          0 ===
            e.filter(function (e) {
              return n.position.x === e.x && n.position.y === e.y;
            }).length &&
          e.push({ x: n.position.x, y: n.position.y });
      }
      for (const n of r) {
        if (e.length === t) break;
        isStrategicTulaAreaHex(n.position.x, n.position.y) &&
          0 ===
            e.filter(function (e) {
              return n.position.x === e.x && n.position.y === e.y;
            }).length &&
          e.push({ x: n.position.x, y: n.position.y });
      }
      for (const n of r) {
        if (e.length === t) break;
        isStrategicRyazanAreaHex(n.position.x, n.position.y) &&
          0 ===
            e.filter(function (e) {
              return n.position.x === e.x && n.position.y === e.y;
            }).length &&
          e.push({ x: n.position.x, y: n.position.y });
      }
      if ("soviet" === currentTurn.army) {
        for (const n of r) {
          if (e.length === t) break;
          isStrategicRailwayHex(n.position.x, n.position.y) &&
            0 ===
              e.filter(function (e) {
                return n.position.x === e.x && n.position.y === e.y;
              }).length &&
            e.push({ x: n.position.x, y: n.position.y });
        }
        for (const n of o) {
          if (e.length === t) break;
          isStrategicRailwayHex(n.x, n.y) &&
            0 ===
              e.filter(function (e) {
                return n.x === e.x && n.y === e.y;
              }).length &&
            e.push({ x: n.x, y: n.y });
        }
      }
      let n = i(),
        a =
          "german" === currentTurn.army &&
          r.length > 0 &&
          "infantry" === r[0].type &&
          n &&
          "tank" === n.type;
      if ("soviet" === currentTurn.turn || !a)
        for (const n of r) {
          if (e.length === t) break;
          0 ===
            e.filter(function (e) {
              return n.position.x === e.x && n.position.y === e.y;
            }).length && e.push({ x: n.position.x, y: n.position.y });
        }
      for (const n of o) {
        if (e.length === t) break;
        0 ===
          e.filter(function (e) {
            return n.x === e.x && n.y === e.y;
          }).length && e.push({ x: n.x, y: n.y });
      }
      return e;
    })();
    if (0 === e.length) ((t = 0), n());
    else
      for (let i = 0; i < e.length; i++)
        setTimeout(
          function () {
            (scrollToHex(grid.get(e[i])),
              a(e[i]),
              i === e.length - 1 && t > 0 && ((t = 0), n()));
          },
          1e3 * (i + 1),
        );
  }
}
function getValidRailDestinations(e, t, n) {
  let i = Hex(e),
    o = [];
  // a routed unit makes no rail move
  const mover = lookupUnit(grid.get(e));
  if (mover && mover.routed) return o;
  if (i.rail && i.rail.length > 0) {
    const e = "german" === t ? "soviet" : "german";
    ((i.credit = n), (i.path = []));
    let r = [i],
      a = [i],
      l = 0;
    for (; r.length > 0; ) {
      let n = r.shift();
      (l++, l > 1 && o.push(n));
      let i = grid.neighborsOf(n),
        s = [];
      for (const e of n.rail) s.push(i[toNeighborsDirections.indexOf(e)]);
      for (const i of s) {
        let o = Hex(i);
        if (o && "off" !== o.terrain) {
          o.credit = n.credit - 1;
          let i = lookupUnit(o);
          (i && i.army === e && (o.credit = -1), isEZOC(o, t) && o.credit > -1 && (o.credit = 0));
          let l = indexOfHex(o, a);
          l < 0
            ? o.credit > -1 &&
              (a.push(o), (o.path = n.path.slice()), o.path.push({ x: n.x, y: n.y }), r.push(o))
            : o.credit > a[l].credit &&
              ((a[l].credit = o.credit),
              (o.path = n.path.slice()),
              o.path.push({ x: n.x, y: n.y }),
              r.push(o));
        }
      }
    }
  }
  return o;
}
function getValidPanzerDestinations(e, t, n) {
  const i = lookupUnit(e);
  return i && "german" === i.army && "tank" === i.type && !i.routed ? getValidNormalDestinations(e, t, n) : [];
}
function specialMovementPhase(e) {
  (e && e.stopPropagation(),
    cleanAndSaveBeforeNewPhase("specialMovementPhase"),
    (currentTurn.phase = "special movement"),
    (currentTurn.subphase = ""),
    (document.getElementById("step_special_movement").style.display = "block"),
    (document.querySelector("#step_special_movement > div.hud_title > img").src =
      "img/" + currentTurn.army + "_turn_hd.png"));
  const t =
    "soviet" === currentTurn.army
      ? "All units that begin this phase on a rail line may move along it."
      : "All armor/panzer units may move.";
  ("" === playAIAs || playAIAs !== currentTurn.army
    ? ((document.getElementById("step_special_movement_tip").innerText =
        t + " Select the ones you choose to move and their destination."),
      (document.getElementById("skip_special_movement").style.display = "block"),
      (document.getElementById("skip_to_combat").onclick = function () {
        ((document.getElementById("next_step_special_movement").style.display = this.checked
          ? "block"
          : "none"),
          (document.getElementById("next_step_special_movement").onclick = combatAnnouncePhase),
          (document.getElementById("undo_special_movement").style.display = this.checked
            ? "none"
            : "inline-block"));
      }),
      (document.getElementById("undo_special_movement").style.display = "inline-block"))
    : ((document.getElementById("step_special_movement_tip").innerText = ""),
      (document.getElementById("skip_special_movement").style.display = "none"),
      (document.getElementById("undo_special_movement").style.display = "none")),
    (hexSelected = null),
    (available = []),
    (hasMoved = []),
    (handleSpecialMovementClick = function (e) {
      const t = pickHex(e);
      "soviet" === currentTurn.army
        ? handleMovement(t, getValidRailDestinations)
        : handleMovement(t, getValidPanzerDestinations);
    }));
  "" === playAIAs || playAIAs !== currentTurn.army
    ? document.addEventListener("click", handleSpecialMovementClick)
    : ((document.getElementById("step_special_movement_tip").innerHTML =
        '<i class="fa fa-spinner fa-spin" style="font-size: 2.5em; margin-left: 12px;"></i>'),
      setTimeout(function () {
        const e =
          "soviet" === currentTurn.army
            ? (function () {
                let e = [];
                const t = function (t) {
                    let n = b4mUnits
                        .filter(function (e) {
                          return (
                            "german" === e.army && e.position && Hex(e.position).distance(t) < 2
                          );
                        })
                        .sort(function (e, n) {
                          const i = "full" === e.strength ? e.combatFull : e.combatReduced,
                            o = "full" === n.strength ? n.combatFull : n.combatReduced;
                          return Hex(e.position).distance(t) - Hex(n.position).distance(t) || i - o;
                        }),
                      i = [];
                    for (const o of n) {
                      let n = [],
                        r = [];
                      const a = grid.get(o.position),
                        l = grid.neighborsOf(a);
                      for (const e of l) {
                        if (!e) continue;
                        let a = !1;
                        for (const t of i)
                          if (e.x === t.x && e.y === t.y) {
                            a = !0;
                            break;
                          }
                        if (!a && (i.push(e), e && e.rail.length > 0 && !lookupUnit(e))) {
                          let i = getValidRailDestinations(e, "soviet", 4)
                            .filter(function (e) {
                              let n = lookupUnit(e);
                              return (
                                n &&
                                "soviet" === n.army &&
                                Hex(n.position).distance(t) > Hex(o.position).distance(t) &&
                                Hex(n.position).distance(spotHex("moscow")) > 1
                              );
                            })
                            .sort(function (e, t) {
                              const n = lookupUnit(e),
                                i = lookupUnit(t),
                                o = "full" === n.strength ? n.combatFull : n.combatReduced;
                              return ("full" === i.strength ? i.combatFull : i.combatReduced) - o;
                            });
                          i.length > 0 && (n.push(e), r.push(i));
                        }
                      }
                      for (let t = 0; t < r.length; t++)
                        for (const i of r[t]) {
                          isInCoords = !1;
                          for (const t of e)
                            if (i.x === t[0].x && i.y === t[0].y) {
                              isInCoords = !0;
                              break;
                            }
                          if (!isInCoords) {
                            e.push([
                              { x: i.x, y: i.y },
                              { x: n[t].x, y: n[t].y },
                            ]);
                            break;
                          }
                        }
                    }
                  },
                  n = function (t, n) {
                    let i = Hex(t),
                      o = lookupUnit(i),
                      r = Hex(n),
                      a = lookupUnit(r);
                    o &&
                      "soviet" === o.army &&
                      0 ===
                        e.filter(function (e) {
                          return i.x === e[0].x && i.y === e[0].y;
                        }).length &&
                      !a &&
                      0 ===
                        e.filter(function (e) {
                          return r.x === e[1].x && r.y === e[1].y;
                        }).length &&
                      e.push([t, n]);
                  };
                (t(spotHex("moscow")),
                  n(spotPos("ai_yegoryevsk_e"), spotPos("ai_yegoryevsk")),
                  n(spotPos("ai_berendeyevo"), spotPos("ai_zagorsk")),
                  n(spotPos("ai_kirzhach_e"), spotPos("ai_kirzhach")),
                  n(spotPos("ai_orekhovo_zuyevo_e"), spotPos("ai_orekhovo_zuyevo")),
                  t(spotHex("ryazan")),
                  t(spotHex("tula")));
                for (const t of b4mUnits
                  .filter(function (t) {
                    return (
                      t.army === currentTurn.army &&
                      t.position &&
                      westOfLine(t.position, "push_west") &&
                      0 ===
                        e.filter(function (e) {
                          return t.position.x === e[0].x && t.position.y === e[0].y;
                        }).length
                    );
                  })
                  .sort(function (e, t) {
                    return t.position.x - e.position.x;
                  })) {
                  const n = grid.get(t.position);
                  let i = getValidRailDestinations(n, currentTurn.army, t.movement)
                    .filter(function (t) {
                      return (
                        t.x > n.x &&
                        westOfLine(t, "push_limit") &&
                        (!lookupUnit(t) ||
                          (lookupUnit(t) &&
                            e.filter(function (e) {
                              return t.x === e[0].x && t.y === e[0].y;
                            }).length > 0)) &&
                        0 ===
                          e.filter(function (e) {
                            return t.x === e[1].x && t.y === e[1].y;
                          }).length
                      );
                    })
                    .sort(function (e, n) {
                      return n.x - e.x || (southOfLine(t.position, "mid_row") ? e.y - n.y : n.y - e.y);
                    });
                  i.length > 0 && e.push([t.position, { x: i[0].x, y: i[0].y }]);
                }
                return e;
              })()
            : (function () {
                let e = [],
                  t = spotHex("moscow"),
                  n = lookupUnit(t);
                aiDeepGate = aiDeepPlan("tank");
                (aiSelectMovesToFocus(t, n && "german" === n.army ? 1 : 2, e, "tank"),
                  aiSelectMovesToFocus(spotHex("tula"), 1, e, "tank"),
                  aiSelectMovesToFocus(spotHex("ryazan"), 1, e, "tank"));
                for (const t of b4mUnits
                  .filter(function (t) {
                    return (
                      t.army === currentTurn.army &&
                      "tank" === t.type &&
                      t.position &&
                      westOfLine(t.position, "push_west") &&
                      0 ===
                        e.filter(function (e) {
                          return t.position.x === e[0].x && t.position.y === e[0].y;
                        }).length
                    );
                  })
                  .sort(function (e, t) {
                    return t.position.x - e.position.x;
                  })) {
                  const n = grid.get(t.position),
                    unit = t;
                  let i = getValidNormalDestinations(n, currentTurn.army, t.movement)
                    .filter(function (t) {
                      return (
                        t.x > n.x &&
                        westOfLine(t, "push_limit") &&
                        (!aiDeepGate || (aiDeepGate.target(t) && aiDeepGate.unitOk(unit, t))) &&
                        (!lookupUnit(t) ||
                          (lookupUnit(t) &&
                            e.filter(function (e) {
                              return t.x === e[0].x && t.y === e[0].y;
                            }).length > 0)) &&
                        0 ===
                          e.filter(function (e) {
                            return t.x === e[1].x && t.y === e[1].y;
                          }).length
                      );
                    })
                    .sort(function (e, n) {
                      return n.x - e.x || (southOfLine(t.position, "mid_row") ? e.y - n.y : n.y - e.y);
                    });
                  i.length > 0 && e.push([t.position, { x: i[0].x, y: i[0].y }]);
                }
                aiDeepGate = null;
                return e;
              })();
        if (0 === e.length)
          document.getElementById("step_special_movement_tip").innerText =
            t + " But the enemy has decided not to use this capability during this phase.";
        else {
          document.getElementById("step_special_movement_tip").innerText = t;
          for (let t = 0; t < e.length; t++)
            setTimeout(
              function () {
                (scrollToHex(grid.get(e[t][1])),
                  handleMovement(
                    e[t][0],
                    "soviet" === currentTurn.army
                      ? getValidRailDestinations
                      : getValidNormalDestinations,
                  ),
                  handleMovement(
                    e[t][1],
                    "soviet" === currentTurn.army
                      ? getValidRailDestinations
                      : getValidNormalDestinations,
                  ));
              },
              2e3 * (t + 1),
            );
        }
        setTimeout(function () {
          ((document.getElementById("next_step_special_movement").style.display = "block"),
            (document.getElementById("next_step_special_movement").onclick = combatAnnouncePhase));
        }, 2050 * e.length);
      }, 100));
}
function finalResults(e) {
  (e && e.stopPropagation(),
    cleanAndSaveBeforeNewPhase("finalResults"),
    (currentTurn.phase = "game over"),
    (currentTurn.subphase = ""),
    (document.getElementById("final_results").style.display = "block"));
  let t = "",
    n = "",
    i = "",
    o = "",
    r = 0;
  for (const e of grid)
    if (e && e.city && "moscow" === e.city) {
      i = e.control;
      break;
    }
  // victory points compared with the historical result
  {
    const e = standardResult();
    ((t = e.title), (n = e.text));
  }
  ((document.querySelector("#final_results > div.hud_title").innerHTML = t),
    (document.getElementById("final_results_tip").innerHTML = n + "<br /><br />" + lossesText() + "."));
  // the result on the whole screen, in the paper of the side at the table, with its music
  const pockets = pocketsAtEnd(),
    plain = String(t).replace(/<[^>]+>/g, "").trim(),
    lossesLine =
      (isZh() ? zhText(lossesText()) + "。" : lossesText() + ".") +
      (pockets
        ? L(" The pockets of Vyazma and Bryansk: the Red Army has lost as much as the seven armies cut off in October 1941.", "维亚济马—布良斯克包围圈：苏军的损失已经和 1941 年 10 月被围的 7 个集团军一样多。")
        : "");
  showEnding(standardGrade(), plain, standardResult().details + "<br /><br />" + lossesLine);
}
// ---------------------------------------------------------------- The end of the game, on the whole screen
// The result is announced in the paper of the side at the table (for two players at one screen, the side that
// came out ahead): the Soviet Information Bureau or the communiqué of the Wehrmacht High Command, with its music.
// The campaign and the counter-blow of 5 December end on 15 December 1941 (the campaign earlier, if Moscow falls), and
// share their papers: a short after-action report in five paragraphs with no headings, as for Vyazma and Bryansk —
// what was freed, lost and held (endingFacts), what it cost us and the enemy (endingCosts, then the line of the grade),
// what the high command decides now, and what that brings for the war after it. The grade is measured against what
// the Red Army held on 15 December 1941, but the paper never compares itself with "1941". Every line is true of any
// game that ends with its grade; a decision for a result that did not happen is the one the command of the time would
// take on it. Sources (Samsonov, ch. 7, pp. 237–253): the Soviet Information Bureau of 12 and 13 December (1,434 tanks,
// 5,416 lorries and 575 guns taken or destroyed from 16 November to 10 December); the German command believed to the
// last day that the Red Army had no reserves left; Hitler's order of 16 December: the troops to defend their positions
// "with fanatical stubbornness"; by early January 1942 Army Group Centre thrown back 100 to 250 km, the plan of a
// "lightning" war buried before Moscow, 39 divisions brought east from other countries; the Stavka's letter of 10
// January 1942 on the enemy's hope to hold over the winter and attack in the spring (p. 253). Directive No. 39 of 8
// December 1941 (OKW): the winter forces the Eastern army to stop all larger attacks and go over to the defence.
// When the German player has pulled back as Guderian urged (decisions.haltOrder "elastic"), the decision of the paper
// says so ("elastic") in place of the stand-fast order.
const HALT_ORDER_QUOTE = {
  original: "…заставить войска с фанатическим упорством оборонять занимаемые позиции…",
  translation: ["…to make the troops defend the positions they hold [[with fanatical stubbornness]]…", "……迫使部队[[以狂热的顽强]]坚守现有阵地……"],
  source: ["Order of Hitler's headquarters to Army Group Centre, 16 December 1941 (Russian text quoted by A. M. Samsonov, ch. 7)", "希特勒大本营给中央集团军群的命令，1941 年 12 月 16 日（俄译见萨姆索诺夫第 7 章）"],
};
const DIRECTIVE_39_QUOTE = {
  translation: ["The severe winter weather which has come surprisingly early in the East, and the consequent difficulties in bringing up supplies, compel us [[to abandon immediately all major offensive operations and to go over to the defensive]].", "东线出人意料地提早到来的严冬，以及由此造成的补给困难，迫使我们[[立即放弃一切较大规模的进攻，转入防御]]。"],
  source: ["Directive No. 39 of the Wehrmacht High Command, 8 December 1941 (English translation)", "国防军最高统帅部第 39 号指令，1941 年 12 月 8 日（据英译本）"],
};
const ELASTIC_DECISION = ["As Guderian urged, the army group has pulled back to shorter lines before its divisions were cut off; the Führer takes it as disobedience, and [[the generals will be called to account]].", "集团军群按古德里安的建议，赶在各师被切断之前撤至较短的战线；元首视之为违抗命令，[[有关将领将被追究]]。"];
const ENDING_TEXTS = {
  soviet: {
    germanDecisive: {
      title: ["The enemy has broken into the capital", "敌人攻入了首都"],
      lead: ["Moscow is in the hands of the enemy. [[The war is not over: the Soviet people will take Moscow back!]]", "莫斯科落入了敌手。[[战争还没有结束：苏联人民一定会把莫斯科夺回来！]]"],
      ours: ["The defenders of the capital fought for every street, and [[their blood was not shed in vain]].", "首都的保卫者为每一条街道战斗，[[他们的血没有白流]]。"],
      theirs: ["The enemy holds the city, but he has paid for it with whole divisions, and [[he holds it among ruins and in the frost]].", "敌人占着这座城市，却为它赔上了整整的师，[[而他守着的是一片废墟和严寒]]。"],
      decision: ["The State Defence Committee has decided: behind a new front east of the city the reserves of the Stavka gather, and [[the country raises new armies to take the capital back]].", "国防委员会决定：在城东的新战线后面集结大本营预备队，[[全国组建新的集团军，准备夺回首都]]。"],
      outlook: ["The junction of the railways and the depots of the fronts are in the enemy's hands, and our armies are supplied by roundabout lines; the enemy winters in the capital. The government is in Kuibyshev, and [[the whole country will go on fighting]].", "首都的铁路枢纽和各方面军的仓库落入敌手，我军只能绕道补给；敌人在首都过冬。政府已经在古比雪夫，[[全国的斗争不会停止]]。"],
    },
    germanMajor: {
      title: ["Stubborn fighting before the capital", "首都城下的顽强战斗"],
      lead: ["Moscow stands, but the enemy keeps his lines close to it: [[the counter-offensive has come to a halt]].", "莫斯科屹立不倒，可敌人仍在近旁守着阵地：[[反攻陷入了停顿]]。"],
      ours: ["Our troops attacked again and again through the deep snow, and [[many divisions have lost more than half their men]].", "我军在深雪中反复冲击，[[许多师减员过半]]。"],
      theirs: ["The enemy has lost heavily before Moscow, and [[his divisions are freezing in the open]], but he has held.", "敌人在莫斯科城下损失惨重，[[他的各师在野外受冻]]，可他守住了。"],
      decision: ["The Stavka forbids a single step back before the capital and gathers its new armies behind it: [[the next blow must be stronger]].", "大本营下令在首都前面一步也不许后退，把新组建的集团军集结在后面：[[下一次打击必须更有力]]。"],
      outlook: ["The enemy keeps his lines a few dozen kilometres from Moscow and has the breathing space he wanted: he winters there, gathers his forces and [[will attack Moscow again in the spring]], from close at hand. The capital stays a front-line city.", "敌人在离莫斯科只有几十公里的地方守住了阵地，得到了他想要的喘息：他在这里过冬、集结兵力，[[春天将从近在咫尺的出发阵地再攻莫斯科]]。首都仍是前线城市。"],
    },
    germanWin: {
      title: ["The counter-offensive is held up", "反攻受阻"],
      lead: ["Our troops fight fiercely in the snow, but [[the enemy's flank groupings have not been smashed]].", "我军在雪地里激烈战斗，但[[敌人的两翼突击集团还没有被粉碎]]。"],
      ours: ["Our troops stormed the enemy's strongpoints again and again through the deep snow: [[every village was paid for in blood]].", "我军在深雪里一次次冲击敌人的支撑点：[[每一个村庄都是用鲜血换来的]]。"],
      theirs: ["The enemy has left guns and vehicles in the snow, but [[he has found his footing near Moscow]].", "敌人丢下了大批火炮和车辆，可[[还是在莫斯科近郊站住了脚]]。"],
      decision: ["The Stavka orders the fronts to keep attacking and [[not to let the enemy build his winter positions]].", "大本营命令各方面军继续进攻，[[不让敌人在此构筑冬季阵地]]。"],
      outlook: ["The enemy has dug in near Moscow. He lasts out the winter there, brings up his reserves and [[goes over to the offensive again in the spring]]: the threat to the capital is not removed.", "敌人在莫斯科近郊站稳了脚跟，在那里熬过冬天、调来预备队，[[春天重新转入进攻]]：首都的威胁没有解除。"],
    },
    historical: {
      title: ["The enemy's plan to take Moscow has failed", "敌人夺取莫斯科的计划破产了"],
      lead: ["The enemy's offensive on the capital has failed: [[the German plan to encircle and take Moscow has collapsed]].", "敌人对首都的进攻失败了：[[德军包围和夺取莫斯科的计划破产了]]。"],
      ours: ["Our troops attack day and night in the frost and the deep snow, and [[drive the enemy back from the capital step by step]].", "我军在严寒和深雪里不分昼夜地进攻，[[一步一步把敌人赶离首都]]。"],
      theirs: ["The fascist hordes are falling back in haste, [[leaving behind tanks, guns and thousands of their dead]].", "法西斯匪帮仓皇后撤，[[丢下了坦克、火炮和成千上万具尸体]]。"],
      decision: ["The Stavka orders the fronts to pursue without a pause, to give the enemy no time to stand on the lines behind him, and [[to widen the counter-offensive into a general offensive]].", "大本营命令各方面军不停顿地追击，不让敌人在后方的阵地上站稳，[[把反攻扩大为全线进攻]]。"],
      quote: {
        original: "6 декабря 1941 г. войска нашего Западного фронта, измотав противника в предшествующих боях, перешли в контрнаступление против его ударных фланговых группировок. В результате начатого наступления обе эти группировки разбиты и поспешно отходят, бросая технику, вооружение и неся огромные потери.",
        translation: ["On 6 December 1941 the troops of our Western Front, having worn the enemy down in the preceding battles, went over to the counter-offensive against his flank strike groups. As a result [[both these groups have been smashed]] and are hastily withdrawing, abandoning their equipment and arms and suffering enormous losses.", "1941 年 12 月 6 日，我西方面军部队在此前的战斗中消耗了敌人以后，向敌人的两翼突击集团转入反攻。反攻开始以后，[[这两个集团都被击溃了]]，正在丢下技术装备和武器仓皇后撤，遭受了巨大的损失。"],
        source: ["Soviet Information Bureau, «In the last hour», 12 December 1941", "苏联情报局《最新消息》，1941 年 12 月 12 日"],
      },
      // (the towns of Kalinin and Kaluga, freed on 16 and 30 December 1941, are named only if the enemy still holds them
      // when this game ends: on the full map either may be in our hands already, or never have been lost)
      outlook: function () {
        const still = ["kalinin", "kaluga"].filter(function (id) {
            return "soviet" !== grid.get(cityPos(id)).control;
          }),
          en = still.map(function (id) {
            return CITIES[id].name.en;
          }),
          zh = still.map(function (id) {
            return CITIES[id].name.zh;
          });
        return [
          "By early January 1942 Army Group Centre is thrown back 100 to 250 km from the capital; the Moscow and Tula regions" + (en.length ? ", " + en.join(" and ") + (en.length > 1 ? " are" : " is") : " are") + " freed. Fascist Germany has suffered its first great defeat of the Second World War, and [[the plan of a “lightning” war is buried before Moscow]]; to fill the gaps the enemy must bring 39 divisions from other countries.",
          "到 1942 年 1 月初，“中央”集团军群被赶离首都 100 至 250 公里，莫斯科州和图拉州" + (zh.length ? "、" + zh.join("和") : "") + "获得解放。法西斯德国遭到了第二次世界大战中的第一次重大失败，[[“闪电战”计划被埋葬在莫斯科郊外]]；为了堵住缺口，敌人不得不从其他国家调来 39 个师。",
        ];
      },
    },
    sovietWin: {
      title: ["The enemy has been routed", "敌人被击溃了"],
      lead: ["The Red Army has won the battle before Moscow: [[the German plan to take the capital has failed completely]].", "红军打赢了莫斯科城下的会战：[[德军夺取首都的计划彻底破产]]。"],
      ours: ["Our soldiers pursue the enemy through snow up to their waists, and [[neither the frost nor tiredness stops them]].", "战士们踏着齐腰深的雪追击敌人，[[严寒和疲劳都挡不住他们]]。"],
      theirs: ["Leaving tanks, guns and lorries behind, the enemy [[has been driven out of the lines where he meant to winter]].", "敌人丢下坦克、火炮和汽车，[[从准备过冬的阵地上被赶了出来]]。"],
      decision: ["The Stavka orders the fronts to pursue without a pause and to cut the enemy's roads of retreat with cavalry and ski troops: [[he must not be let go]].", "大本营命令各方面军不停顿地追击，用骑兵和滑雪部队切断敌人的退路：[[决不让敌人逃脱]]。"],
      quote: {
        original: "С 16 ноября по 10 декабря захвачено и уничтожено, без учета действий авиации: танков — 1434, автомашин — 5416, орудий — 575.",
        translation: ["From 16 November to 10 December, not counting the work of the air force, [[1,434 tanks, 5,416 lorries and 575 guns]] have been taken or destroyed.", "从 11 月 16 日到 12 月 10 日，不算空军的战果，[[缴获和击毁坦克 1434 辆、汽车 5416 辆、火炮 575 门]]。"],
        source: ["Soviet Information Bureau: “The failure of the German plan to encircle and take Moscow”, 13 December 1941 («Заря Востока», 14 December 1941)", "苏联情报局《德军包围和夺取莫斯科的计划破产》，1941 年 12 月 13 日（《东方曙光报》12 月 14 日）"],
      },
      outlook: ["The enemy does not get the breathing space he counted on: he must spend his reserves before the spring. [[His spring offensive against Moscow has lost its starting line.]]", "敌人没有得到他指望的喘息：他不得不在春天以前耗掉预备队。[[他春天再攻莫斯科的出发阵地丢掉了。]]"],
    },
    sovietDecisive: {
      title: ["The rout of the Germans before Moscow", "德军在莫斯科城下的覆灭"],
      lead: ["The enemy's offensive on Moscow has ended in a crushing defeat: [[the myth of the invincible Hitlerite army is broken]].", "敌人对莫斯科的攻势遭到了惨败：[[希特勒军队不可战胜的神话被打破了]]。"],
      ours: ["Our soldiers pursue day and night without rest, and [[the frost cannot stop them]].", "战士们日夜追击，顾不上休息，[[严寒挡不住他们]]。"],
      theirs: ["The enemy is fleeing through the snow, and [[whole divisions of the “invincible” army have been broken up]].", "敌人在雪地里溃逃，[[“不可战胜”的军队一个个师被打散]]。"],
      decision: ["The Stavka widens the counter-offensive into a general offensive: the Western and Kalinin Fronts and the right wing of the South-Western Front strike together, [[to smash Army Group Centre before it can stand]].", "大本营把反攻扩大为全线进攻：西方面军、加里宁方面军和西南方面军右翼一齐出击，[[要在“中央”集团军群站稳以前把它打垮]]。"],
      outlook: ["The main forces of the enemy on the Moscow direction are broken. He has neither the troops nor the lines for an offensive in the spring, and to stop the gaps he must strip [[his garrisons in the West and his armies in North Africa]].", "敌人在莫斯科方向的主力被打垮了，春天既没有兵力也没有阵地再发动进攻；为了堵住缺口，他只能从[[西欧的守备部队和北非的军队]]里抽调兵力。"],
    },
  },
  german: {
    germanDecisive: {
      title: ["Moscow has been taken", "莫斯科已被攻占"],
      lead: ["Moscow has been taken and held: [[the Soviet capital is in German hands]].", "莫斯科已被攻占并守住：[[苏联首都已在德军手中]]。"],
      ours: ["The victory has used up the last fighting strength of the divisions: [[many battalions are down to a few dozen men]].", "这一胜利耗尽了各师最后的战斗力：[[许多营只剩数十人]]。"],
      theirs: ["The Russian counter-attacks to retake the capital have been smashed before the city.", "俄国人夺回首都的反攻在城下被粉碎。"],
      decision: ["The high command holds what it has won: the army group winters in Moscow, holding the city and the railway junction, and [[in the spring the attack goes on eastwards from here]].", "统帅部巩固既得战果：集团军群在莫斯科越冬，扼守城市和铁路枢纽，[[春季由此继续向东进攻]]。"],
      outlook: ["The Russian fronts have lost the railway junction and the depots that supplied them. The city is a ruin and its people are left to hunger, and [[the war in the East goes on]].", "俄国人的各方面军失去了铁路枢纽和后方仓库。城市已成废墟，居民被弃于饥荒之中，[[东线战争仍在继续]]。"],
    },
    germanMajor: {
      title: ["The Russian attack has been beaten off", "俄国人的进攻已被击退"],
      lead: ["The Russian winter offensive has broken down before the positions of Army Group Centre, but [[Moscow has not been taken]].", "敌军冬季攻势在中央集团军群阵地前失败，但[[莫斯科未能拿下]]。"],
      ours: ["The frost and the fighting have worn the divisions down hard, and [[the losses to frostbite rise every day]].", "严寒和战斗使各师严重消耗，[[冻伤减员与日俱增]]。"],
      theirs: ["The Russians threw in fresh divisions and ski troops, and [[bled them white before our lines]].", "敌军投入了新锐师和滑雪部队，[[在我军阵地前伤亡殆尽]]。"],
      decision: ["The high command stops all larger attacks and goes over to the winter defence, as Directive No. 39 orders: the army group holds its lines 25 to 40 km from the Kremlin, and [[waits for the spring]].", "统帅部按第 39 号指令停止一切较大规模的进攻，转入冬季防御：集团军群固守距克里姆林宫 25 至 40 公里的阵地，[[等待春季]]。"],
      quote: DIRECTIVE_39_QUOTE,
      outlook: ["In the spring the divisions, filled up again, [[attack Moscow once more from an excellent starting line]].", "春季各师补充完毕后，[[将从这一有利的出发阵地再次进攻莫斯科]]。"],
    },
    germanWin: {
      title: ["The front has held", "战线已经稳住"],
      lead: ["Army Group Centre has held its positions in the frost, but [[Moscow has not been taken]].", "中央集团军群在严寒中守住了阵地，但[[莫斯科未能拿下]]。"],
      ours: ["Guns and lorries are frozen fast in the snow, and [[the losses to frostbite rise every day]].", "火炮和车辆冻结在雪中无法开动，[[冻伤减员与日俱增]]。"],
      theirs: ["The Russians threw in fresh divisions and ski troops in numbers, but [[could not break our front]].", "俄国人投入了大批新锐师和滑雪部队，[[但未能突破我军战线]]。"],
      decision: ["The high command stops all larger attacks and goes over to the winter defence, as Directive No. 39 orders: [[the troops hold the front where they stand]] and wait for the spring.", "统帅部按第 39 号指令停止一切较大规模的进攻，转入冬季防御：[[部队就地固守]]，等待春季。"],
      quote: DIRECTIVE_39_QUOTE,
      elastic: ELASTIC_DECISION,
      outlook: ["The front stays close to Moscow. The troops winter on it, and [[the spring offensive will start from here]]; the price is paid in frostbite by the divisions in the open.", "战线距莫斯科仍然不远。部队在此越冬，[[春季攻势将由此发起]]；代价是野外各师大量冻伤减员。"],
    },
    historical: {
      title: ["Going over to the winter defence before Moscow", "莫斯科城下转入冬季防御"],
      lead: ["The offensive on Moscow has failed. The divisions, worn out and frostbitten, [[go over to the defence]].", "对莫斯科的攻势失败了。各师精疲力竭、冻伤累累，[[转入防御]]。"],
      ours: ["The divisions fall back through the snow, [[abandoning guns and vehicles]], and the losses to frostbite rise every day.", "各师在雪中节节后撤，[[大批火炮和车辆被遗弃]]，冻伤减员与日俱增。"],
      theirs: ["The Russians threw in fresh armies that, by our reckoning, they no longer had, and [[came out of the forests on skis, in white]].", "俄国人投入了我方判断其已不再拥有的新锐集团军，[[身着白色伪装服、踏着滑雪板从森林中突击]]。"],
      decision: ["The Führer forbids any larger withdrawal: the commanders are to make the troops [[defend their positions with fanatical stubbornness]], even with the enemy in their flanks and rear, until reinforcements come from the West.", "元首禁止大规模后撤：各级指挥官须迫使部队[[以狂热的顽强坚守阵地]]，即使敌人已出现在侧翼和后方，直至援兵从西线调到。"],
      quote: HALT_ORDER_QUOTE,
      elastic: ELASTIC_DECISION,
      outlook: ["By early January 1942 the army group stands 100 to 250 km from Moscow. The war in the East cannot be won in one campaign: the commander-in-chief of the army is dismissed, Hitler takes command of the army himself, and [[39 divisions come east from the other theatres]] to hold the front.", "至 1942 年 1 月初，集团军群已被逐退至距莫斯科 100 至 250 公里处。东线战争已不可能在一个战局内结束：陆军总司令被解职，希特勒亲自兼任陆军总司令，[[从其他战场向东线调来 39 个师]]以稳定战线。"],
    },
    sovietWin: {
      title: ["The front is giving way", "战线正在后退"],
      lead: ["Guns and vehicles are left in the snow: [[the army group is fighting for its life]].", "火炮和车辆被遗弃在雪地中：[[集团军群正为生存而战]]。"],
      ours: ["The retreat has become a struggle through the snow: [[guns and lorries are left in rows along the roads]], and many battalions are down to a few dozen men.", "撤退已成为雪地中的挣扎：[[成排的火炮和汽车被遗弃在路旁]]，许多营只剩数十人。"],
      theirs: ["The Russian cavalry and ski troops go round behind us and [[cut one road of retreat after another]].", "俄国人的骑兵和滑雪部队迂回到我军后方，[[切断了一条又一条退路]]。"],
      decision: ["The Führer forbids any larger withdrawal: the troops are to [[defend their positions with fanatical stubbornness]], even with the enemy in their flanks and rear.", "元首禁止大规模后撤：部队须[[以狂热的顽强坚守阵地]]，即使敌人已出现在侧翼和后方。"],
      quote: HALT_ORDER_QUOTE,
      elastic: ELASTIC_DECISION,
      outlook: ["The army group has been driven from the lines where it meant to winter, and with them from the starting line of its spring offensive on Moscow. [[The East can only be held with divisions taken from the other fronts.]]", "集团军群被逐出了准备越冬的阵地，春季再攻莫斯科的出发阵地也随之丢失。[[东线只能靠从其他战场抽调的师来稳定。]]"],
    },
    sovietDecisive: {
      title: ["Rout in the snow", "雪地中的溃败"],
      lead: ["The army group has been beaten before Moscow. [[What befell Napoleon in 1812 has befallen the army group.]]", "集团军群在莫斯科城下被击败。[[1812 年拿破仑的遭遇，落到了集团军群头上。]]"],
      ours: ["The army group is falling back in disorder through the snow, and [[whole divisions have been broken up]].", "集团军群在雪地中溃退，[[成建制的师被打散]]。"],
      theirs: ["The Russian attacks come on wave after wave, and [[their losses do not stop them]].", "俄国人的进攻一波接一波，[[伤亡并不能阻止他们]]。"],
      decision: ["The Führer forbids any withdrawal: the troops are to [[hold where they stand with fanatical stubbornness]]. Where the line has already broken, the order can only be carried out at the cost of whole units.", "元首禁止任何后撤：部队须[[以狂热的顽强就地坚守]]。在战线已被突破的地段，执行这道命令只能以成建制的覆灭为代价。"],
      quote: HALT_ORDER_QUOTE,
      elastic: ELASTIC_DECISION,
      outlook: ["The centre of the Eastern Front is giving way. In 1942 the question is no longer the attack on Moscow, but [[whether the army group can be saved at all]].", "东线中央正在崩溃。1942 年面临的问题已不是进攻莫斯科，而是[[集团军群能否保全]]。"],
    },
  },
};
// the music of the endings: the Red Army's complete victory, its narrow victory, the historical result, its defeat;
// the German victory and defeat (a file that is not there is simply not played)
function endingMusic(paper, grade, won) {
  return "soviet" === paper
    ? "sovietDecisive" === grade
      ? "audio/defenders_hoi4.webm"
      : "sovietWin" === grade
        ? "audio/nightingales.webm"
        : "historical" === grade
          ? "audio/rzhev.webm"
          : "audio/dark_night.webm"
    : won
      ? "audio/ss_feindesland.mp3"
      : "historical" === grade
        ? "audio/lili_marleen.webm"
        : "sovietWin" === grade
          ? "audio/moorsoldaten.webm"
          : "audio/rising_sun_blues.mp3";
}
let endingAudio = null;
// Georgia Turner's field recording of 1937 is much quieter than the others: it is raised through the audio graph,
// with a limiter for the clicks of the disc
const QUIET_RECORDINGS = { rising_sun_blues: 3 };
function playEndingMusic(src) {
  (stopAnthem(), endingAudio && endingAudio.pause());
  if (!soundOn || !src) return;
  endingAudio = new Audio();
  endingAudio.dataset.src = src;
  const quiet = Object.keys(QUIET_RECORDINGS).find(function (k) {
      return src.indexOf(k) > -1;
    }),
    ctx = quiet ? audioReady() : null;
  endingAudio.volume = quiet ? 1 : 0.75;
  if (ctx)
    try {
      const source = ctx.createMediaElementSource(endingAudio),
        gain = ctx.createGain(),
        limiter = ctx.createDynamicsCompressor();
      ((gain.gain.value = QUIET_RECORDINGS[quiet]),
        (limiter.threshold.value = -6),
        (limiter.ratio.value = 12),
        (limiter.attack.value = 0.003),
        (limiter.release.value = 0.2),
        source.connect(gain),
        gain.connect(limiter),
        limiter.connect(ctx.destination));
    } catch (e) {}
  fetch(src)
    .then(function (response) {
      return response.ok ? response.blob() : Promise.reject();
    })
    .then(function (blob) {
      endingAudio.src = URL.createObjectURL(blob);
      const playing = endingAudio.play();
      playing && playing.catch(function () {});
    })
    .catch(function () {});
}
function standardGrade() {
  const e = victoryPoints(),
    t = historicalSovietVP(LAST_TURN),
    i = null === t ? 0 : e.soviet - t;
  return "german" === grid.get(MOSCOW).control
    ? "germanDecisive"
    : i >= 3
      ? "sovietDecisive"
      : i >= 1
        ? "sovietWin"
        : 0 === i
          ? "historical"
          : i >= -2
            ? "germanWin"
            : "germanMajor";
}
function showEnding(grade, resultLabel, details) {
  const paper = "" !== playAIAs ? ("soviet" === playAIAs ? "german" : "soviet") : 0 === grade.indexOf("german") ? "german" : "soviet",
    won = 0 === grade.indexOf(paper) || ("historical" === grade && "soviet" === paper),
    T = ((SCENARIO_ENDING_TEXTS[scenarioId] || ENDING_TEXTS)[paper] || ENDING_TEXTS[paper])[grade] || ENDING_TEXTS[paper][grade],
    soviet = "soviet" === paper,
    // a lost game does not look like a victory: the searchlights over the Kremlin only when the capital is saved,
    // otherwise the Muscovites digging the defence lines, and the paper in the grey of mourning (css .lost)
    photo = soviet
      ? won
        ? '<figure class="dispatch_photo"><img src="img/splash_kremlin_1941.jpg" alt="" /><figcaption>' +
          L("Searchlights and tracer over the Kremlin, 1941", "1941 年，克里姆林宫上空的探照灯和曳光弹") +
          "</figcaption></figure>"
        : '<figure class="dispatch_photo"><img src="img/splash_digging_1941.jpg" alt="" /><figcaption>' +
          L("Muscovites dig the defence lines before the capital, autumn 1941", "1941 年秋，莫斯科市民在首都近郊修筑防线") +
          "</figcaption></figure>"
      : "",
    // what happened in the game played (the towns, the losses), when the scenario tells it
    // an ending written as an after-action report (an object) tells the losses in its own paragraphs
    report = !Array.isArray(T),
    facts = SCENARIO_ENDING_FACTS[scenarioId] ? SCENARIO_ENDING_FACTS[scenarioId](paper, report) : ["", ""],
    title = report ? T.title : T[0],
    // what the result brings for the war after it (the third line of an ending text), told as a fact, with no heading
    body = report
      ? endingReportHtml(T, facts, paper)
      : "<p>" + richText(L(facts[0] + T[1][0], facts[1] + T[1][1])) + "</p>" + (T[2] ? '<p class="ending_outlook">' + richText(L(T[2][0], T[2][1])) + "</p>" : "");
  let overlay = document.getElementById("decision_overlay");
  overlay || ((overlay = document.createElement("div")), (overlay.id = "decision_overlay"), document.body.appendChild(overlay));
  overlay.innerHTML =
    '<div class="dispatch_screen ' +
    paper +
    (photo ? " with_photo" : "") +
    (won ? "" : " lost") +
    '">' +
    photo +
    '<div class="dispatch ' +
    paper +
    (soviet ? " radio" : " order") +
    " ending" +
    (won ? "" : " lost") +
    '"><div class="dispatch_inner">' +
    (soviet ? sovietMasthead() : "") +
    '<div class="dispatch_head">' +
    (soviet ? '<div class="soviet_emblem"><span class="se_star">★</span><span class="se_hs">☭</span></div>' : '<img src="img/german_marker.png" />') +
    '<div class="dispatch_office"><div class="office_original">' +
    (soviet ? "Советское Информбюро" : "Oberkommando der Wehrmacht") +
    '</div><div class="office_en">' +
    (soviet ? L("Soviet Information Bureau, Moscow radio", "苏联情报局，莫斯科广播电台") : L("Wehrmacht High Command: the daily communiqué", "德国国防军最高统帅部：每日公报")) +
    '</div></div><div class="dispatch_stamp">' +
    (soviet ? (won ? "В последний час" : "Сообщение") : won ? "Sondermeldung" : "Wehrmachtbericht") +
    '</div></div><table class="dispatch_meta"><tr><th>' +
    L("Date", "日期") +
    "</th><td>" +
    (scenarioOf(scenarioId).endDate
      ? L(scenarioOf(scenarioId).endDate[0], scenarioOf(scenarioId).endDate[1])
      : L(MOSCOW_FALL_DATES[LAST_TURN] + " 1941", TURN_DATES_ZH[LAST_TURN])) +
    "</td></tr><tr><th>" +
    L("Result", "结果") +
    "</th><td>" +
    resultLabel +
    '</td></tr></table><div class="dispatch_title">' +
    L(title[0], title[1]) +
    '</div><div class="dispatch_text">' +
    body +
    '<div class="ending_details">' +
    details +
    "</div></div>" +
    (soviet
      ? sloganHtml(
          won
            ? { original: "Наше дело правое — победа будет за нами!", en: "Our cause is just: victory will be ours! (J. V. Stalin)", zh: "我们的事业是正义的——胜利必将属于我们！（约·维·斯大林）" }
            : { original: "Смерть немецким оккупантам!", en: "Death to the German occupiers!", zh: "消灭德国占领军！" },
        )
      : "") +
    '<div class="ending_buttons"><button type="button" class="dispatch_continue ending_closing">' +
    L("Closing scene ▶", "片尾 ▶") +
    '</button><button type="button" class="dispatch_continue ending_new">' +
    L("New game", "新游戏") +
    '</button><button type="button" class="dispatch_continue ending_map">' +
    L("Look at the map", "查看地图") +
    "</button></div></div></div></div>";
  overlay.style.display = "block";
  overlay.querySelector(".ending_new").onclick = function () {
    newGame();
  };
  overlay.querySelector(".ending_closing").onclick = function () {
    showClosingScene(paper);
  };
  overlay.querySelector(".ending_map").onclick = function () {
    ((overlay.style.display = "none"), (overlay.innerHTML = ""));
  };
  (playEndingMusic(endingMusic(paper, grade, won)), endingAchievements(grade));
}
// ---------------------------------------------------------------- The name, the languages, the scenarios, the menus
// The game is called «Before Moscow: Frozen Dead, Scorched Earth» (咫尺莫斯科：凌骸焦土): a neutral place name, and
// the winter as both sides and the people between them paid for it.
const GAME_NAME = { en: ["Before Moscow", "Frozen Dead, Scorched Earth"], zh: ["咫尺莫斯科", "凌骸焦土"] };
function gameName(part) {
  return (GAME_NAME[lang] || GAME_NAME.en)[part];
}
// The languages of the interface, in the order of the language screen. The texts of the game come from L(en, zh) and
// the dictionaries of the Chinese interface (ZH_WORDS …); a new language (Russian, German …) is added here, with its
// own column in L() and its own dictionaries, and appears on the language screen by itself.
const LANGS = [
  { code: "zh", name: "简体中文", sub: "Chinese" },
  { code: "en", name: "English", sub: "英语" },
];
function setLanguageCode(code) {
  lang = LANGS.some(function (l) {
    return l.code === code;
  })
    ? code
    : "en";
  try {
    window.localStorage.setItem("b4mLang", lang);
  } catch (e) {}
  applyLanguage();
}
// Three scenarios (their cards and briefings, on the papers of 1941, are in js/briefings.js). The two introductory ones teach one side each: the Germans close the pockets of Vyazma and
// Bryansk (turns 1 and 2), the Russians strike back before Moscow (turns 8 and 9, from 5 December). The campaign is the
// whole battle. A scenario not ready yet is shown, but cannot be started.
const SCENARIOS = [
  {
    id: "typhoon",
    kind: "intro",
    side: "german",
    lastTurn: 2,
    endDate: ["17 October 1941", "1941 年 10 月 17 日"],
    ready: !0,
    title: ["Vyazma and Bryansk", "维亚济马—布良斯克合围"],
    dates: ["2–17 October 1941 · turns 1–2 · Germans", "1941 年 10 月 2 日至 17 日 · 第 1—2 回合 · 德军"],
  },
  {
    id: "counter",
    kind: "intro",
    side: "soviet",
    lastTurn: 9,
    ready: !0,
    // the game begins with the Russian turn 8 (startCounterScenario); its fatigue is that of the set-up
    start: startCounterScenario,
    opening: { turn: 8, army: "soviet" },
    title: ["The counter-blow before Moscow", "莫斯科城下的反突击"],
    dates: ["5–15 December 1941 · turns 8–9 · Russians", "1941 年 12 月 5 日至 15 日 · 第 8—9 回合 · 苏军"],
  },
  {
    id: "campaign",
    kind: "campaign",
    lastTurn: 9,
    ready: !0,
    title: ["The Battle of Moscow", "莫斯科会战"],
    dates: ["2 October – 15 December 1941 · nine turns", "1941 年 10 月 2 日至 12 月 15 日 · 九个回合"],
  },
];
let scenarioId = "campaign",
  helpAfterBriefing = !1;
function scenarioOf(id) {
  return (
    SCENARIOS.find(function (s) {
      return s.id === id;
    }) || SCENARIOS[SCENARIOS.length - 1]
  );
}
function setScenario(id) {
  const s = scenarioOf(id);
  ((scenarioId = s.id), (LAST_TURN = s.lastTurn));
}
// The first turn of a scenario that begins in the middle of the battle: the fatigue of its set-up is what the units
// show when that turn begins, so the settlement at its start leaves it as it is (processTurnFatigue)
function scenarioOpening(army) {
  const o = scenarioOf(scenarioId).opening;
  return !!o && o.turn === currentTurn.turn && o.army === army;
}
// ---- The introductory scenario of 5 December 1941
// The positions: research/geo/units/counter_t8.json (the German positions read off the situation map of Army Group
// Centre for 5 December, the Russian ones from the texts; research/dec5_final.md, part B), set on the hexes by
// tools/geo/build_map.js. The 20th Army stands at Krasnaya Polyana, next to the XLVI and LVI Motorised Corps; the 2nd
// Guards Cavalry Corps stands in the second line behind the 16th Army. Full or reduced strength and the fatigue at the
// start of the Russian turn 8: research/dec5_strength.md (a unit is reduced only below a third of its strength; the
// rest of the wear is fatigue). [x, y, strength, fatigue]. Not in the scenario, because they no longer existed or had
// left the front: s19, s24, s32, g8, and the Yermakov Operational Group; the Kostenko Operational Group arrives on turn
// 8. Moscow, Tula, Ryazan and Torzhok are Russian, every other city German; Tula is half encircled, not cut off.
// js/mapdata.js, deploy.counter: units {id: [x, y, strength, fatigue]}, soviet [the ids of the cities in Russian hands]
const COUNTER_START = B4M_MAP.deploy.counter;
// The game of 5 December starts as a game saved at the end of the German turn 8: the Russian turn 8 begins with its
// reinforcement step (the Kostenko Operational Group, the counteroffensive order, the ski battalions and the new
// partisan bands). The two bands fighting since the summer are behind the German lines, on the forest hexes the map
// gives them (deploy.partisans: the same two as on 2 October); the stay-behind groups of the towns lost in October are
// not shown on their own. The 1st Shock Army has been in the line since late November (it came on turn 6; its order
// is not shown again); the Germans took no decision about winter clothing.
function startCounterScenario() {
  const units = JSON.parse(JSON.stringify(b4mDefaultUnits)).map(function (u) {
    const p = COUNTER_START.units[u.id];
    // (a unit not set up is out of the scenario, unless it arrives in it: the Kostenko Operational Group on turn 8)
    return Object.assign(u, p ? { position: { x: p[0], y: p[1] }, strength: p[2], fatigue: p[3] } : { position: null, absent: !arrivalTurnOf(u.id) }, { fought: !1, moved: !1, ski: !1 });
  });
  b4mSave = {
    grid: B4M_MAP.id,
    units: units,
    cities: b4mGrid
      .filter(function (h) {
        return h.city && "none" !== h.city;
      })
      .map(function (h) {
        return { position: { x: h.x, y: h.y }, control: COUNTER_START.soviet.indexOf(h.cityId) > -1 ? "soviet" : "german" };
      }),
    battles: [],
    current_turn: { turn: WINTER_START, army: "german", phase: "movement", subphase: "" },
    followingReinforcement: !1,
    function_name: "reinforcementPhase",
    play_ai_as: playAIAs,
    scenario: "counter",
    partisans: INITIAL_PARTISANS.map(function (b) {
      return { x: b.x, y: b.y, strength: b.strength, acted: !1 };
    }),
    liberationBonus: 0,
    // the dams on 5 December: the Upper Volga dam blown in October, the Istra dam on 25 November, the canal let out
    // on turns 6 and 7 (over); the Ivankovo dam stands, and the Germans may still blow the Istra dam (full-map talk 14)
    decisions: {
      shockArmy: 6,
      dams: { dam_upper_volga: { turn: 3, by: "soviet" }, dam_istra: { turn: 6, by: "soviet" } },
      floods: { canal_flood: { from: 6, to: 7 } },
      damUpperVolga: "blow",
      damIstraNov: "blow",
      canalFlood: "blow",
      volgaRelease: 5,
    },
    casualties: { german: 0, soviet: 0 },
    railCuts: [],
    cityStocks: fullCityStocks(function (id) {
      return COUNTER_START.soviet.indexOf(id) > -1;
    }),
    partisanGuides: [],
    partisanTowns: [],
    stayBehindPending: [],
    stayBehindDone: Object.keys(STAY_BEHIND),
  };
  continueFromSave();
}
// The briefing of an introductory scenario, when it begins: the order of the time on three sheets (the order and its
// map, the notes, the result), one thing to a sheet (js/briefings.js, SCENARIO_PAPERS)
function showScenarioBriefing() {
  const s = scenarioOf(scenarioId),
    paper = SCENARIO_PAPERS[s.id],
    B = paper && paper.brief;
  if (!B) return;
  const box = document.createElement("div"),
    su = "soviet" === B.side,
    T = function (t) {
      return L(t[0], t[1]);
    },
    next = '<button type="button" class="st_act st_next' + (su ? "" : " blue") + '">' + L("Next page →", "下一页 →") + "</button>",
    skip = '<button type="button" class="st_skip">' + L("Skip the briefing and start", "跳过简报，直接开始") + "</button>",
    tabs = [L("Order", "命令"), L("Notes", "须知"), L("Result", "胜负")];
  let page = 0;
  box.id = "scenario_briefing";
  const close = function () {
      (box.remove(),
        document.removeEventListener("keydown", keys, !0),
        helpAfterBriefing && ((helpAfterBriefing = !1), (document.getElementById("help_content").style.display = "flex")));
    },
    render = function () {
      let body;
      if (0 === page)
        body =
          '<div class="st_page"><div class="st_txt"><div class="st_mission st_zh">' + T(B.mission) + '</div><div class="st_tasks st_zh">' +
          B.tasks.map(function (t, i) {
            return '<div><span class="st_typed">' + (i + 1) + (su ? ". " : ".) ") + "</span>" + T(t) + "</div>";
          }).join("") +
          "</div>" + (B.situation ? '<div class="st_situation st_zh">' + T(B.situation) + "</div>" : "") +
          (B.note ? '<div class="st_note">' + T(B.note) + "</div>" : "") + '<div class="st_fill" style="flex: 1;"></div><div class="st_foot">' + next + skip + "</div></div>" +
          '<div class="st_mapcol"><div class="st_mapbox">' + briefMapSvg(B.map) + '</div><div class="st_legend st_zh">' + T(B.legend) + "</div></div></div>";
      else if (1 === page)
        body =
          '<div class="st_page st_col"><div class="st_h2 st_zh">' + L("NOTES", "须 知") + "<small>" + (su ? "Памятка" : "Merkblatt") + '</small></div><div class="st_zh">' +
          B.steps.map(function (t, i) {
            return '<div class="st_step"><span class="n st_typed">' + (i + 1) + '.)</span><div><div class="ph">' + L(t[0], t[2]) + "</div>" + L(t[1], t[3]) + "</div></div>";
          }).join("") +
          '</div><div class="st_fn st_zh">' + T(B.footnote) + '</div><div class="st_margin2">' + T(B.tip) + '</div><div class="st_fill" style="flex: 1;"></div><div class="st_foot">' + next + skip + "</div></div>";
      else
        body =
          '<div class="st_page st_col"><div class="st_h2 st_zh">' + L("RESULT", "胜 负") + "<small>" + T(B.resultAt) + '</small></div><div class="st_lead st_zh">' + T(B.lead) + '</div><div class="st_tbl st_zh">' +
          B.table.map(function (r) {
            return '<div class="r ' + (r[4] || "") + '"><span>' + L(r[0], r[2]) + '</span><span class="dots"></span><span>' + L(r[1], r[3]) + "</span></div>";
          }).join("") +
          '</div><div class="st_rules st_zh">' + T(B.rules) + '</div><div class="st_fill" style="flex: 1;"></div><div class="st_foot"><button type="button" class="st_act st_go" style="font-size: 26px;">' + L("To your orders", "开始作战") + "</button></div></div>";
      box.innerHTML =
        '<div class="st_stage"><div class="st_order st_paper st_holes' + (su ? " su" : "") + (0 === page ? " st_p1" : "") + '" role="dialog" aria-modal="true" aria-label="' + L(s.title[0], s.title[1]) + '"><div class="st_tabs">' +
        tabs.map(function (t, i) {
          return '<button type="button" data-page="' + i + '" class="' + (i === page ? "on" : "") + '">' + (i + 1) + " " + t + "</button>";
        }).join("") +
        '</div><div class="st_kopf st_typed"><div>' + B.head[0] + '</div><div class="r">' + B.head[1] + '</div><span class="st_stamp ' + (su ? "st_stamp_su" : "st_stamp_fr") + '">' + B.stamp + "</span></div>" +
        '<div class="st_otitle"><div class="o st_typed">' + B.title[0] + '</div><div class="t st_zh">' + paperTitle(B.title) + "</div></div>" + body + '<div class="st_pageno st_typed">- ' + (page + 1) + " -</div></div></div>";
      fitStages();
      const go = box.querySelector(".st_next, .st_go");
      go && go.focus({ preventScroll: !0 });
    },
    keys = function (e) {
      "ArrowRight" === e.key || "PageDown" === e.key
        ? (e.preventDefault(), page < 2 && (page++, render()))
        : "ArrowLeft" === e.key || "PageUp" === e.key
          ? (e.preventDefault(), page > 0 && (page--, render()))
          : "Escape" === e.key && (e.preventDefault(), close());
    };
  (box.addEventListener("click", function (e) {
    const t = e.target.closest("button");
    t && (t.dataset.page ? ((page = +t.dataset.page), render()) : t.classList.contains("st_next") ? ((page = Math.min(2, page + 1)), render()) : (t.classList.contains("st_go") || t.classList.contains("st_skip")) && close());
  }),
    document.addEventListener("keydown", keys, !0),
    document.body.appendChild(box),
    render());
}
// ---- the stages of the papers: on a wide screen each title screen and the briefing are laid out on 1440 × 900 and
// scaled to the window; on a phone (or a very low window) the papers follow each other and the screen scrolls
function fitStages() {
  const w = window.innerWidth,
    h = window.innerHeight,
    wide = w > 800 && h > 500,
    k = Math.min(w / 1440, h / 900);
  for (const st of document.querySelectorAll(".st_stage")) st.style.transform = wide ? "translate(" + ((w - 1440 * k) / 2).toFixed(1) + "px, " + ((h - 900 * k) / 2).toFixed(1) + "px) scale(" + k.toFixed(4) + ")" : "";
}
window.addEventListener("resize", fitStages);
// ---- the title screens are not silent: the artillery of the winter of 1941 as a loop under the papers, cut from the
// films of the time (the 1942 film «Разгром немецких войск под Москвой» and «Die Deutsche Wochenschau» 585 and 588:
// 兵棋素材/img_out/amb_说明.md). It starts with the first click, as browsers want, and stops when a game begins.
let menuAmbience = null,
  menuAmbienceBuffer = null;
function startMenuAmbience() {
  if (!soundOn || menuAmbience || !document.getElementById("splash_title")) return;
  const ctx = audioReady();
  if (!ctx) return;
  const play = function (buffer) {
    if (menuAmbience || !soundOn || !document.getElementById("splash_title")) return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    ((source.buffer = buffer),
      (source.loop = !0),
      (source.loopEnd = Math.min(buffer.duration, 48)),
      gain.gain.setValueAtTime(1e-4, ctx.currentTime),
      gain.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 3),
      source.connect(gain).connect(audioOut || ctx.destination),
      source.start(),
      (menuAmbience = { source: source, gain: gain }));
  };
  menuAmbienceBuffer
    ? play(menuAmbienceBuffer)
    : fetch("audio/menu_ambience_1941.webm")
        .then(function (response) {
          return response.ok ? response.arrayBuffer() : Promise.reject();
        })
        .then(function (data) {
          return ctx.decodeAudioData(data);
        })
        .then(function (buffer) {
          ((menuAmbienceBuffer = buffer), play(buffer));
        })
        .catch(function () {});
}
function stopMenuAmbience() {
  if (!menuAmbience || !audioCtx) return;
  const a = menuAmbience,
    t = audioCtx.currentTime;
  ((menuAmbience = null), a.gain.gain.cancelScheduledValues(t), a.gain.gain.setValueAtTime(Math.max(1e-4, a.gain.gain.value), t), a.gain.gain.exponentialRampToValueAtTime(1e-4, t + 1.2));
  try {
    a.source.stop(t + 1.3);
  } catch (e) {}
}
// ---- behind the papers runs a loop of the 1942 film: Moscow as a fortress. It runs unless the switch “Film” has
// stopped it (remembered); stopped, the still of the searchlights stays. The key was renamed in 1.10.49, so that the
// film and the sound start switched on again for everyone (the user: both should be on by default).
function menuFilmOn() {
  let v = null;
  try {
    v = window.localStorage.getItem("b4mMenuFilm2");
  } catch (e) {}
  return null === v || "1" === v;
}
function playMenuFilm(on) {
  const film = document.getElementById("menu_film");
  if (!film) return;
  if (on && menuFilmOn()) {
    film.style.display = "";
    film.getAttribute("src") || film.setAttribute("src", "video/menu_moscow_1941.webm");
    const p = film.play();
    p && p.catch && p.catch(function () {});
  } else (film.pause(), (film.style.display = on ? "" : "none"));
}
// the main action of the main menu is circled in red pencil (the game to continue when there is one)
function stRandom(a) {
  return function () {
    a |= 0;
    a = (a + 1831565813) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function stHandLoop(cx, cy, rx, ry, seed) {
  const r = stRandom(seed),
    a0 = r() * Math.PI * 2,
    sweep = Math.PI * 2 * (1.06 + 0.08 * r());
  let d = "";
  for (let i = 0; i <= 28; i++) {
    const a = a0 + (sweep * i) / 28,
      k = 1 + 0.06 * (r() - 0.5);
    d += (i ? " L" : "M") + (cx + Math.cos(a) * rx * k).toFixed(1) + "," + (cy + Math.sin(a) * ry * k).toFixed(1);
  }
  return d;
}
function menuPrimary() {
  const cont = document.getElementById("next_continue_button"),
    fresh = document.getElementById("menu_new_button");
  if (!cont || !fresh) return;
  const primary = "none" !== cont.style.display ? cont : fresh;
  for (const b of [cont, fresh]) {
    b.classList.toggle("st_primary", b === primary);
    const old = b.querySelector(".st_loop");
    old && old.remove();
  }
  primary.insertAdjacentHTML("beforeend", '<svg class="st_loop" viewBox="0 0 230 66" aria-hidden="true"><path d="' + stHandLoop(112, 33, 106, 26, 4) + '" filter="url(#st_pencil)" style="fill: none; stroke: #b0302a; stroke-width: 2.6;"/></svg>');
}
// ---- the screens of the title
// Two players at one screen is closed while it is reorganised for the new map (DECISIONS 2026-12-01): every entry to it
// stays where it was, greyed, under a red stamp, with a line saying why; a click or the mouse resting on it says the same.
// The game for two is all still there: to open it again, set HOTSEAT_CLOSED to false.
const HOTSEAT_CLOSED = !0,
  HOTSEAT_STAMP = ["Reorganising", "整编中"],
  HOTSEAT_NOTE = ["Two-player games are being reorganised for the new map and are not open yet.", "双人对战正随新地图整编，暂不开放。"];
// an entry of the contents of the file for two players: as it is, or closed
function hotseatEntryHtml(button) {
  if (!HOTSEAT_CLOSED) return button;
  const note = L(HOTSEAT_NOTE[0], HOTSEAT_NOTE[1]);
  return (
    '<span class="hotseat_closed" title="' + note + '">' +
    button.replace('scen_go"', 'scen_go closed" aria-disabled="true"') +
    '<span class="st_stamp closed_stamp" aria-hidden="true">' + L(HOTSEAT_STAMP[0], HOTSEAT_STAMP[1]) + '</span><span class="closed_note">' + note + "</span></span>"
  );
}
// a click on a closed entry: the line under it says again why
function hotseatClosedHint(note) {
  note && (note.classList.remove("flash"), void note.offsetWidth, note.classList.add("flash"));
}
// the button of the campaign for two players at one screen
function hotseatEntry() {
  HOTSEAT_CLOSED ? hotseatClosedHint(document.getElementById("next_solitaire_note")) : startGame();
}
let menuScreen = "";
function menuText() {
  const set = function (id, text) {
    const e = document.getElementById(id);
    e && (e.textContent = text);
  };
  (menuHeading(),
    (document.title = gameName(0) + (isZh() ? "：" : ": ") + gameName(1)),
    set("next_continue_button", L("Continue the game", "继续游戏")),
    set("menu_old_save_head", L("The records of the old map cannot be continued.", "旧版地图的作战记录不能继续。")),
    set("menu_old_save_do", L("Start a new game.", "请开新局。")),
    set("menu_new_button", L("New game", "新游戏")),
    set("achievements_button", L("Achievements", "成就")),
    set("menu_kb_button", L("Rules library", "规则知识库")),
    set("menu_lang_button", "中文 · English"),
    set("menu_scenarios_prompt", L("CONTENTS OF THE FILE", "卷 内 目 录")),
    set("next_solitaire_button", L("Two players at one screen", "双人轮流")),
    set("menu_sound", L("Sound", "声音")),
    set("menu_newscap", MENU_DESK.newsCaption),
    set("menu_film_switch", L("Film", "影片")));
  const solo = document.getElementById("next_solitaire_button");
  HOTSEAT_CLOSED &&
    solo &&
    (solo.classList.add("closed"),
    solo.setAttribute("aria-disabled", "true"),
    (solo.title = L(HOTSEAT_NOTE[0], HOTSEAT_NOTE[1])),
    solo.insertAdjacentHTML("beforeend", '<span class="st_stamp closed_stamp" aria-hidden="true">' + L(HOTSEAT_STAMP[0], HOTSEAT_STAMP[1]) + "</span>"),
    set("next_solitaire_note", L(HOTSEAT_NOTE[0], HOTSEAT_NOTE[1])));
  for (const b of document.querySelectorAll(".menu_back")) b.textContent = L("← Back", "← 返回");
  const sound = document.getElementById("menu_sound");
  sound && sound.classList.toggle("on", soundOn);
  const news = document.getElementById("menu_news");
  news && ((news.style.backgroundImage = "url(" + MENU_DESK.news + ")"), news.setAttribute("aria-label", L(MENU_DESK.newsLabel[0], MENU_DESK.newsLabel[1])));
  const filmSwitch = document.getElementById("menu_film_switch");
  filmSwitch && filmSwitch.classList.toggle("on", menuFilmOn());
  for (const print of MENU_DESK.prints) {
    const e = document.getElementById(print.id);
    e &&
      ((e.querySelector("i").style.backgroundImage = "url(" + print.src + ")"),
      (e.querySelector(".st_printcap").textContent = print.caption),
      e.setAttribute("aria-label", L(print.label[0], print.label[1])));
  }
  menuPrimary();
  const sides = [
    ["next_human_vs_soviet_button", "Play Germany", "扮演德军"],
    ["next_human_vs_german_button", "Play the Soviet Union", "扮演苏军"],
  ];
  for (const s of sides) {
    const e = document.getElementById(s[0]);
    e && ((e.querySelector(".side_label").textContent = L(s[1], s[2])), (e.querySelector(".side_sub").textContent = L("against the computer", "对战电脑")));
  }
  const list = document.getElementById("menu_lang_list");
  list &&
    (list.innerHTML = LANGS.map(function (l) {
      return '<button type="button" class="st_lang_button' + (l.code === lang ? " current" : "") + '" data-lang="' + l.code + '"><span>' + l.name + "</span><small>" + l.sub + "</small></button>";
    }).join(""));
  // the scenarios, as the entries of the inventory of the file: the intention of the time (SCENARIO_PAPERS)
  const cards = document.getElementById("scenario_cards");
  cards &&
    (cards.innerHTML = SCENARIOS.map(function (s, k) {
      const paper = SCENARIO_PAPERS[s.id] || {},
        mark = s.side ? '<img src="img/' + s.side + '_marker.png" alt="" />' : "";
      let ops;
      s.ready
        ? "campaign" === s.kind
          ? (ops = '<button type="button" class="st_act scen_go" data-scen="campaign" data-mode="campaign">' + L("Open the campaign", "进入会战") + "</button>")
          : (ops =
              '<button type="button" class="st_act scen_go' + ("german" === s.side ? " blue" : "") + '" data-scen="' + s.id + '" data-mode="ai">' +
              L("german" === s.side ? "Play Germany against the computer" : "Play the Soviet Union against the computer", "german" === s.side ? "扮演德军（对战电脑）" : "扮演苏军（对战电脑）") +
              "</button>" +
              hotseatEntryHtml('<button type="button" class="st_box scen_go" data-scen="' + s.id + '" data-mode="hotseat">' + L("Two players at one screen", "双人轮流") + "</button>"))
        : (ops = '<div class="st_pending">' + L(s.pending[0], s.pending[1]) + "</div>");
      return (
        '<div class="st_entry">' + (0 === k ? '<div class="st_randstrich"></div><div class="st_randnote">' + L("Start<br>here", "新手<br>从这里<br>开始") + "</div>" : "") +
        '<div class="st_no st_typed">' + (k + 1) + '.</div><div><div class="st_t st_zh">' + mark + L(s.title[0], s.title[1]) + '</div><div class="st_par st_typed">(' +
        ("intro" === s.kind ? L("Introductory scenario", "入门剧本") : L("Campaign", "完整剧本")) + " · " + L(s.dates[0], s.dates[1]) + ')</div><div class="st_text st_zh">' +
        (paper.card ? L(paper.card[0], paper.card[1]) : "") + '</div><div class="st_learn st_zh">' + (paper.learn ? L("You learn: ", "学会：") + L(paper.learn[0], paper.learn[1]) : "") +
        '</div><div class="st_ops st_zh">' + ops + '</div></div><div class="st_pr">' +
        (paper.print ? '<div class="st_print" title="' + L(paper.print[1], paper.print[2]) + '"><i style="background-image: url(' + paper.print[0] + ');"></i></div>' : "") + "</div></div>"
      );
    }).join(""));
}
// the big title: the name of the game on the menus, the name of the battle over the campaign
function menuHeading() {
  const main = document.getElementById("splash_main"),
    band = document.getElementById("splash_band");
  if (!main || !band) return;
  "campaign" === menuScreen
    ? ((main.textContent = L("The Battle of Moscow", "莫斯科会战")), (band.textContent = "Битва за Москву · 1941"))
    : ((main.textContent = gameName(0)), (band.textContent = gameName(1)));
  const cover = document.getElementById("cover_main");
  cover &&
    ((cover.textContent = gameName(0)),
    (document.getElementById("cover_sub").textContent = gameName(1)),
    (document.getElementById("cover_other").textContent = isZh() ? "BEFORE MOSCOW · FROZEN DEAD, SCORCHED EARTH" : "咫尺莫斯科 · 凌骸焦土"));
}
function showMenu(screen) {
  menuScreen = screen;
  for (const id of ["lang", "main", "scenarios", "campaign"]) {
    const e = document.getElementById("menu_" + id);
    e && e.classList.toggle("on", id === screen);
  }
  menuHeading();
  const campaign = "campaign" === screen;
  playMenuFilm(!campaign);
  // the chronicle of the autumn of 1941 runs only behind the campaign
  if (campaign) splashScenes.length ? splashGoTo(splashChapter, 0) : startSplashChronicle();
  else {
    clearTimeout(splashSceneTimer);
    for (const s of splashScenes) (s.el.classList.remove("on"), s.video && s.video.pause());
  }
  ((document.getElementById("splash_title").dataset.screen = screen), fitStages());
  const first = document.querySelector("#menu_" + screen + " .st_primary, #menu_" + screen + " .scen_go, #menu_" + screen + " .st_lang_button.current");
  first && first.focus({ preventScroll: !0 });
}
function startScenario(id, mode) {
  setScenario(id);
  "campaign" === id ? showMenu("campaign") : ("ai" === mode ? ("german" === scenarioOf(id).side ? startGameVsSovietAI() : startGameVsGermanAI()) : startGame(), setTimeout(showScenarioBriefing, 700));
}
function initMenu() {
  if (!document.getElementById("splash_title")) return;
  document.getElementById("splash_title").addEventListener("click", function (e) {
    const t = e.target.closest("[data-lang], [data-to], .scen_go, #menu_new_button, #menu_lang_button, #menu_sound, #menu_film_switch");
    if (!t) return;
    if ("menu_sound" === t.id) return (setSound(!soundOn), void menuText());
    if ("menu_film_switch" === t.id) {
      try {
        window.localStorage.setItem("b4mMenuFilm2", menuFilmOn() ? "0" : "1");
      } catch (e) {}
      return (playMenuFilm("campaign" !== menuScreen), void menuText());
    }
    t.dataset.lang
      ? (setLanguageCode(t.dataset.lang), menuText(), showMenu("main"))
      : t.dataset.to
        ? showMenu(t.dataset.to)
        : "menu_new_button" === t.id
          ? showMenu("scenarios")
          : "menu_lang_button" === t.id
            ? showMenu("lang")
            : t.classList.contains("closed")
              ? hotseatClosedHint(t.parentNode.querySelector(".closed_note"))
              : startScenario(t.dataset.scen, t.dataset.mode);
  });
  let chosen = null;
  try {
    chosen = window.localStorage.getItem("b4mLang");
  } catch (e) {}
  (menuText(), showMenu(chosen ? "main" : "lang"));
}
// The results of the introductory scenario Vyazma and Bryansk (turns 1 and 2). The grade is measured against what the
// Russians held on 17 October 1941 (Moscow, Tula, Ryazan, Mozhaisk, Klin, Yelets, Torzhok, Kursk: js/mapdata.js,
// sovietAt; the Germans broke into Mozhaisk on the 18th), but
// the paper of 17 October tells only what happened in the game (endingFacts), the line of the grade and what the result
// brings for the war after it. In 1941 (Samsonov, ch. 7, pp. 218-219, 226): the armies surrounded at Vyazma tied down
// 28 enemy divisions and won the time to man the Mozhaisk line; from 20 October Moscow was under a state of siege;
// Typhoon resumed in mid-November, on frozen ground.
const SCENARIO_ENDING_TEXTS = {
  typhoon: {
    // Each grade is a short after-action report in five paragraphs, with no headings: what was taken and held (the
    // facts of the game, endingFacts), what it cost us and what it cost the enemy (the losses of the game, endingCosts,
    // then the line of the grade), what the high command decides now, and what that brings. Every line is true of any
    // game that ends with its grade. The decisions are those of 7–17 October 1941 (Samsonov, ch. 7, pp. 213–220: Hitler's
    // radio speech of 3 October, Halder's diary of 4 October, the OKH directive of 12 October, the Völkischer Beobachter
    // of 13 October, the order of the army group of 14 October; the Western Front under Zhukov from 10 October, eleven
    // rifle divisions, sixteen tank brigades and more than forty artillery regiments sent to the Mozhaisk line; the
    // government offices sent to Kuibyshev on 15 October, Stalin and the Stavka staying in Moscow), or for a result that
    // did not happen the decision the command of the time would take on it.
    german: {
      germanDecisive: {
        title: ["Moscow has been taken", "莫斯科已被攻占"],
        lead: ["The panzer spearheads broke into Moscow ahead of the autumn rains and held it: [[the Bolshevik capital is in our hands]].", "装甲先头部队赶在秋雨之前突入莫斯科并守住了它：[[布尔什维克的首都已在我军手中]]。"],
        ours: ["The spearheads are far ahead of the infantry, their flanks and supply routes exposed, and [[the fighting strength of the divisions is spent]].", "先头部队远离步兵主力，侧翼和补给线暴露在外，[[各师战斗力已消耗殆尽]]。"],
        theirs: ["The Russian fronts west of Moscow have broken up, and the government and the factories are being moved east.", "莫斯科以西的敌军各方面军已经瓦解，苏联政府和工厂正向东撤离。"],
        decision: ["The high command keeps to the directive of 12 October: no capitulation is accepted, and the army does not feed the population. The army group winters in Moscow, and [[in the spring the attack goes on eastwards from here]].", "统帅部按 10 月 12 日的指示处置：不接受投降，不负担城内居民的给养。集团军群在莫斯科越冬，[[春季由此继续向东进攻]]。"],
        outlook: ["The Russian fronts have lost the railway junction of Moscow and the depots behind them: [[the war in the East goes on, but the Russians have lost their centre]].", "俄国人的各方面军失去了莫斯科铁路枢纽和后方仓库：[[东线战争仍将继续，但俄国人已经失去了中枢]]。"],
      },
      germanMajor: {
        title: ["The Russian front has collapsed", "俄国人的战线已经崩溃"],
        lead: ["The motorised corps have broken through on both wings: [[the Russian front west of Moscow is torn open]].", "摩托化军在两翼实现突破：[[莫斯科以西的敌军战线已被撕开]]。"],
        ours: ["The divisions have marched and fought for two weeks without rest; the infantry lags far behind the panzers, and [[the fuel comes up in fits and starts]].", "各师连续行军作战两周，未得休整；步兵远远落在装甲部队之后，[[油料补给时断时续]]。"],
        theirs: ["The Russians threw in every unit at hand against our panzers, to no avail: [[their reserves are used up]].", "敌军投入手头全部兵力阻击我装甲部队，未能奏效：[[其预备队已经耗尽]]。"],
        decision: ["The high command gives the Russians no respite: the motorised corps pursue along the main roads at once, [[without waiting for the infantry or for the roads to dry]].", "统帅部不给敌人喘息之机：摩托化军立即沿公路干线追击，[[不待步兵跟进，也不待道路干燥]]。"],
        quote: {
          original: "Враг уже разбит и никогда больше не восстановит своих сил.",
          translation: ["The enemy is already beaten and will never recover his strength again.", "敌人已被击溃，再也无法恢复元气。"],
          source: ["Hitler on the radio, 3 October 1941 (Russian text quoted by A. M. Samsonov, ch. 7)", "希特勒 1941 年 10 月 3 日广播讲话（俄译见萨姆索诺夫第 7 章）"],
        },
        outlook: ["The mud slows the pursuit but cannot stop it: [[the Russians have no time to build a new front west of Moscow]].", "泥泞迟滞了追击，但阻止不了它：[[俄国人已来不及在莫斯科以西重建防线]]。"],
      },
      germanWin: {
        title: ["The breakthrough has succeeded", "突破成功"],
        lead: ["The Wehrmacht communiqué announces the towns taken one by one, and [[the road to Moscow seems open]].", "国防军公报逐一宣布攻占的城市，[[通往莫斯科的道路似已打开]]。"],
        ours: ["The victory has worn the divisions down: the panzers are short of fuel, the infantry of boots and horses, and [[since 7 October rain and snow have been turning the roads to mud]].", "胜利也使各师严重消耗：装甲部队缺油料，步兵缺靴子和马匹；[[10 月 7 日以来，雨雪正使道路陷于泥泞]]。"],
        theirs: ["The Russians resisted to the last at every village and crossroads, and [[tied down forces meant for the Moscow direction]].", "敌军在每个村庄、每个路口都抵抗到底，[[牵制了原定用于莫斯科方向的兵力]]。"],
        decision: ["The high command orders the pursuit: by the order of 14 October the army group is to encircle Moscow from the south, the west and the north while its wings push on to Kalinin and Tula, and [[its forces spread ever thinner]].", "统帅部下令追击：按 10 月 14 日的命令，集团军群从南、西、北三面合围莫斯科，两翼同时向加里宁和图拉推进，[[兵力随之越来越分散]]。"],
        quote: {
          original: "На обширном фронте маршируют и катятся на восток наступающие немецкие части. Нет слов для описания размеров советского поражения!",
          translation: ["On a vast front the attacking German units march and roll eastwards. [[There are no words to describe the size of the Soviet defeat!]]", "在宽大的正面上，进攻的德军部队正向东挺进。[[苏军失败的规模之大，非笔墨所能形容！]]"],
          source: ["«Völkischer Beobachter», 13 October 1941 (Russian text quoted by A. M. Samsonov, ch. 7)", "《人民观察家报》1941 年 10 月 13 日（俄译见萨姆索诺夫第 7 章）"],
        },
        outlook: ["The pursuit bogs down in the mud. The Russians use the time to bring reserves to the Mozhaisk line, and [[Moscow must wait for a second offensive]].", "追击陷入泥泞。俄国人利用这段时间向莫扎伊斯克防线调集预备队，[[莫斯科只能留待第二次攻势]]。"],
      },
      historical: {
        title: ["The pockets are closed; Moscow is not yet taken", "合围战告捷，莫斯科仍未拿下"],
        lead: ["The Russians still bar the roads to Moscow, and [[the roads are sinking into mud]].", "敌军仍扼守着通往莫斯科的道路，[[而道路正陷于泥泞]]。"],
        ours: ["After two weeks of battle the divisions are exhausted and their losses mount; [[in the mud the infantry cannot keep up with the panzers, and the panzers wait for fuel]].", "两周作战之后，各师疲惫不堪，减员日增；[[道路泥泞，步兵跟不上装甲部队，装甲部队又等不到油料]]。"],
        theirs: ["The Russians did not lay down their arms: the encircled troops fought on and [[held our infantry divisions for days]].", "俄国人并未放下武器：被合围的部队仍在战斗，[[将我步兵师牵制了数日]]。"],
        decision: ["The high command does not wait for the roads to dry: on 14 October it orders the pursuit, to encircle Moscow from three sides, with the wings turning off to Kalinin and Tula. The Führer has ruled again that [[no capitulation of Moscow is to be accepted]].", "统帅部不待道路干燥：10 月 14 日下令追击，从三面合围莫斯科，两翼分别转向加里宁和图拉。元首再次决定：[[莫斯科即使投降，也不予接受]]。"],
        quote: {
          original: "Фюрер вновь решил, что капитуляция Москвы не должна быть принята, даже если она будет предложена противником.",
          translation: ["The Führer has decided again that [[a capitulation of Moscow is not to be accepted]], even if the enemy offers it.", "元首再次决定：[[不接受莫斯科投降]]，即使敌人提出投降，也不予接受。"],
          source: ["Directive of the Army High Command to Army Group Centre, 12 October 1941 (Russian text quoted by A. M. Samsonov, ch. 7)", "陆军总司令部给中央集团军群的指示，1941 年 10 月 12 日（俄译见萨姆索诺夫第 7 章）"],
        },
        outlook: ["The pursuing forces spread out and bog down in the mud, and the Russians strengthen the Mozhaisk line behind them. [[Only in mid-November, when the ground freezes, can the offensive be resumed.]]", "追击兵力越拉越散，又陷于泥泞；俄国人乘机加强了莫扎伊斯克防线。[[直到 11 月中旬地面封冻，攻势才得以恢复。]]"],
      },
      sovietWin: {
        title: ["The Russians have held", "俄国人守住了战线"],
        lead: ["The Russian front has not been broken, and [[the decisive battle has not been won]].", "敌军战线没有被击破，[[决战没有取胜]]。"],
        ours: ["The motorised corps have spent their striking power against a stubborn Russian front; [[the divisions are worn out, and the season of mud is coming]].", "摩托化军在敌军的顽强抵抗面前耗尽了突击力；[[各师疲惫不堪，而泥泞季节即将到来]]。"],
        theirs: ["The Russians paid for every town they held, but [[their armies west of Moscow are intact]].", "俄国人为守住每一座城市付出了代价，但[[其莫斯科以西的集团军依然完整]]。"],
        decision: ["The high command still orders the advance on Moscow as if the Russian front had been broken, and [[the army group goes into the mud with no decisive victory behind it]].", "统帅部仍按敌军战线已被击破的判断，下令向莫斯科进军；[[集团军群未取得决定性胜利，便陷入了泥泞]]。"],
        quote: {
          original: "Противник перед фронтом группы армий разбит. Остатки отступают, переходя местами в контратаки. Группа армий преследует противника.",
          translation: ["The enemy before the front of the army group is beaten. Its remnants are falling back, counter-attacking in places. [[The army group is pursuing the enemy.]]", "集团军群当面之敌已被击溃，其残部正在退却，局部仍有反冲击。[[集团军群正在追击敌人。]]"],
          source: ["Order of Army Group Centre, 14 October 1941 (Russian text quoted by A. M. Samsonov, ch. 7)", "中央集团军群命令，1941 年 10 月 14 日（俄译见萨姆索诺夫第 7 章）"],
        },
        outlook: ["As the season of mud begins, the army group faces an unbroken Russian front, and [[Moscow is much further away than the communiqués say]].", "集团军群进入泥泞季节时，面对的是一条完整的敌军战线，[[莫斯科远比公报所说的遥远]]。"],
      },
      sovietDecisive: {
        title: ["The offensive has stalled", "攻势受阻"],
        lead: ["The panzer pincers could not tear the Russian front open, and [[the season of mud is coming]].", "装甲钳形攻势未能撕开敌军战线，[[而泥泞季节即将到来]]。"],
        ours: ["The panzer divisions have fought for two weeks against the Russian defences with heavy losses: [[the striking power meant for Moscow has been spent on the way]].", "装甲师在敌军防线前苦战两周，伤亡惨重：[[用于进攻莫斯科的突击力在半途已经耗尽]]。"],
        theirs: ["The Russians fell back only where they had to and counter-attacked wherever they could; [[their armies west of Moscow have not been beaten]].", "俄国人只在被迫时后退，一有机会即行反击；[[其莫斯科以西的集团军未被击溃]]。"],
        decision: ["The high command halts the offensive: the army group goes over to the defence where it stands, brings up fuel and ammunition, and [[attacks again once the ground freezes]].", "统帅部下令停止进攻：集团军群就地转入防御，前送油料和弹药，[[待地面封冻后再发起进攻]]。"],
        quote: {
          original: "Операция «Тайфун» развивается почти классически.",
          translation: ["Operation Typhoon is going almost by the textbook.", "“台风”行动的进展几乎是教科书式的。"],
          source: ["Halder's diary, 4 October 1941 (Russian text quoted by A. M. Samsonov, ch. 7)", "哈尔德日记，1941 年 10 月 4 日（俄译见萨姆索诺夫第 7 章）"],
        },
        outlook: ["The first blow of Typhoon has missed. [[The army group must begin again, in the mud, against a front that holds.]]", "“台风”的第一击落空了。[[集团军群只能在泥泞中，面对一条坚固的战线重新开始。]]"],
      },
    },
    soviet: {
      germanDecisive: {
        title: ["The enemy has broken into the capital", "敌人攻入了首都"],
        lead: ["The fronts before Moscow have been broken and the enemy holds the capital. [[The war is not over: the Soviet people will take Moscow back!]]", "莫斯科前面的各方面军被突破，敌人占领了首都。[[战争还没有结束：苏联人民一定会把莫斯科夺回来！]]"],
        ours: ["The armies of the Western direction fought to the last man at the gates of the capital: [[their blood was not shed in vain]].", "西方向的各集团军在首都城下战斗到最后一人：[[他们的血没有白流]]。"],
        theirs: ["The Hitlerite hordes have paid for Moscow with mountains of their dead, and [[every street of it will cost them dearer still]].", "希特勒匪帮为莫斯科付出了堆积如山的尸体，[[这座城市的每一条街道，还要让他们付出更大的代价]]。"],
        decision: ["The State Defence Committee has decided: the government offices and the foreign missions go to Kuibyshev, the factories go east, and [[behind a new front the country raises new armies]].", "国防委员会决定：政府机关和外国使团迁往古比雪夫，工厂东迁；[[全国在新的战线后面组建新的集团军]]。"],
        outlook: ["The capital is in the enemy's hands, but not the country: [[the whole Soviet people will fight on until the invaders are driven out]].", "首都落入敌手，但国家没有：[[全体苏联人民将继续战斗，直到把侵略者赶出去]]。"],
      },
      germanMajor: {
        title: ["Heavy fighting on the Western direction", "西方向激战"],
        lead: ["Our fronts fall back in heavy fighting, and [[the enemy is close to the capital]].", "我们的各方面军在激战中后退，[[敌人逼近了首都]]。"],
        ours: ["Whole armies have been cut off and fight on in the enemy's rear, [[breaking out in small groups through the forests]].", "一个个集团军被切断后仍在敌人后方战斗，[[分成小股穿过森林突围]]。"],
        theirs: ["The enemy advances over the bodies of his own soldiers: [[every kilometre costs him dear]].", "敌人踏着自己士兵的尸体前进：[[每前进一公里，都要付出沉重的代价]]。"],
        decision: ["The Stavka throws every reserve it has to the capital: cadets, militia, NKVD divisions and the divisions coming from the east go into the Mozhaisk line. On 15 October the State Defence Committee sends the government offices to Kuibyshev; [[Comrade Stalin and the Stavka stay in Moscow]].", "大本营把一切能动用的预备队调往首都：军校学员、民兵、内务人民委员部的师和从东方开来的师，一齐开上莫扎伊斯克防线。10 月 15 日，国防委员会决定把政府机关迁往古比雪夫；[[斯大林同志和大本营留在莫斯科]]。"],
        outlook: ["The enemy is at the gates of the capital. Moscow prepares to fight in its streets, and [[the whole city goes out to dig its defences]].", "敌人到了首都门前。莫斯科准备在街道上战斗，[[全城的人都出去修筑工事]]。"],
      },
      germanWin: {
        title: ["The situation on the Western direction is grave", "西方向局势危急"],
        lead: ["Our troops fall back fighting: [[every day they hold is a day won for the defence of Moscow]].", "我军边打边退：[[多坚持一天，就为保卫莫斯科多赢得一天]]。"],
        ours: ["Many units cut off by the enemy fight on in his rear, and [[their stubbornness holds his divisions fast]].", "许多部队被切断后仍在敌后战斗，[[他们的顽强拖住了敌人的一个个师]]。"],
        theirs: ["The enemy has bought each town with heavy losses in men and tanks, and [[his offensive is losing its force]].", "敌人为每一座城市都付出了大量人员和坦克的代价，[[其攻势正在衰竭]]。"],
        decision: ["The Stavka has joined the Western and the Reserve Fronts under General of the Army Zhukov, and is bringing eleven rifle divisions, sixteen tank brigades and more than forty artillery regiments to the Mozhaisk line: [[a new front is being built before the capital]].", "大本营把西方面军和预备队方面军合并，交给朱可夫大将指挥，正把 11 个步兵师、16 个坦克旅和 40 多个炮兵团调上莫扎伊斯克防线：[[首都前面正在筑起一道新的战线]]。"],
        outlook: ["The enemy is nearer the capital, but before it a new front is closing. [[Moscow will be defended.]]", "敌人离首都更近了，可首都前面的新战线正在合拢。[[莫斯科一定守得住。]]"],
      },
      historical: {
        title: ["Time bought with blood", "用鲜血换来的时间"],
        lead: ["The armies of the Western direction have paid for time with their blood: [[the road to the capital has not been opened]].", "西方向的各集团军用鲜血换来了时间：[[通往首都的路没有被打开]]。"],
        ours: ["At Vyazma and Bryansk our troops fought to the end: [[they held down the enemy's divisions]], and the time they won is the time the capital needed.", "在维亚济马和布良斯克城下，我们的部队战斗到了最后：[[他们拖住了敌人的一个个师]]，他们赢得的时间，正是首都最需要的时间。"],
        theirs: ["The fascist hordes have strewn the roads to Moscow with their dead and their burnt-out tanks, and [[the “decisive battle” Hitler promised has not destroyed the Red Army]].", "法西斯匪帮在通往莫斯科的路上留下了遍地尸体和烧毁的坦克，[[希特勒许诺的“决战”没有消灭红军]]。"],
        decision: ["The Stavka has put the Western Front under General of the Army Zhukov. Eleven rifle divisions, sixteen tank brigades and more than forty artillery regiments are going into the Mozhaisk line, and until they come [[cadets, militia and NKVD troops hold the roads]].", "大本营把西方面军交给朱可夫大将指挥。11 个步兵师、16 个坦克旅和 40 多个炮兵团正开上莫扎伊斯克防线；主力到来以前，[[军校学员、民兵和内务人民委员部部队先守住各条大路]]。"],
        outlook: ["The enemy's offensive is sinking into the mud, and behind it the Mozhaisk line fills up day by day: [[the road to the capital is barred again]].", "敌人的进攻正陷进泥泞，莫扎伊斯克防线却一天天充实起来：[[通往首都的路重新被堵住了]]。"],
      },
      sovietWin: {
        title: ["The enemy is held", "敌人被挡住了"],
        lead: ["Our troops have held their ground: [[the enemy's plan is failing]].", "我军守住了阵地：[[敌人的计划正在破产]]。"],
        ours: ["The fighting has been fierce, but [[our armies before Moscow have kept their line]].", "战斗异常激烈，但[[我们在莫斯科前面的集团军守住了战线]]。"],
        theirs: ["The enemy has thrown his tanks at our positions again and again, and [[they burn before our trenches]].", "敌人一次又一次把坦克投向我军阵地，[[它们在我军堑壕前燃烧]]。"],
        decision: ["The Stavka holds the line before Moscow with the troops in it and keeps its fresh divisions gathering behind the capital: [[the reserves are kept for the decisive blow to come]].", "大本营以现有部队坚守莫斯科前面的战线，把新锐师集结在首都后方：[[预备队留待今后的决定性打击]]。"],
        outlook: ["The enemy has not broken our armies before the winter. The mud has come, and [[the front before Moscow has not been opened]].", "敌人没能在入冬前打垮我们的集团军。泥泞来了，[[莫斯科前面的战线没有被打开]]。"],
      },
      sovietDecisive: {
        title: ["The enemy's offensive has failed", "敌人的进攻失败了"],
        lead: ["The fascist pincers have been broken: [[the road to Moscow is barred]].", "法西斯的钳形攻势被打破了：[[通往莫斯科的路被堵死了]]。"],
        ours: ["Our troops stood firm and struck back wherever the enemy broke in: [[the front stands]].", "我军顽强坚守，敌人在哪里突入，就在哪里反击：[[战线屹立不动]]。"],
        theirs: ["The enemy's panzer groups have bled white before our lines, and [[his “decisive battle” has come to nothing]].", "敌人的装甲集群在我们的防线前流尽了血，[[他的“决战”落空了]]。"],
        decision: ["The Stavka orders the fronts to strike at the flanks of the enemy groupings that have broken in, and [[to give the invaders no rest]].", "大本营命令各方面军向突入的敌军集团侧翼实施反突击，[[不给侵略者喘息的机会]]。"],
        outlook: ["Our armies before Moscow stand unbroken. [[The enemy must begin again in the mud, against a front that holds.]]", "我们在莫斯科前面的集团军没有被打垮。[[敌人只能在泥泞里，对着一条守得住的战线重新开始。]]"],
      },
    },
  },
  // The counter-blow before Moscow (turns 8 and 9) ends on 15 December 1941, as the campaign does, and shares its
  // papers (ENDING_TEXTS); only the facts of the game (since 5 December) are its own
  counter: ENDING_TEXTS,
};
// What happened in the game, told by the paper that announces the result: the towns freed and lost since the start of
// the scenario and the enemy's losses in men. [english, chinese]
function endingFacts(paper, startSoviet, since, noLosses) {
  const soviet = "soviet" === paper,
    key = function (h) {
      return h.x + "," + h.y;
    },
    // (in the order of the city table: Moscow, Tula, Ryazan first, the towns of the full map last)
    order = Object.keys(CITIES),
    cities = b4mGrid
      .filter(function (h) {
        return h.city && "none" !== h.city;
      })
      .sort(function (a, b) {
        return order.indexOf(a.cityId) - order.indexOf(b.cityId);
      })
      .map(function (h) {
        return grid.get({ x: h.x, y: h.y });
      }),
    freed = cities.filter(function (h) {
      return startSoviet.indexOf(key(h)) < 0 && "soviet" === h.control;
    }),
    lost = cities.filter(function (h) {
      return startSoviet.indexOf(key(h)) > -1 && "soviet" !== h.control;
    }),
    held = cities.filter(function (h) {
      return startSoviet.indexOf(key(h)) > -1 && "soviet" === h.control;
    }),
    en = function (list) {
      const n = list.map(function (h) {
        return CITY_NAMES[key(h)];
      });
      return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n[0];
    },
    zh = function (list) {
      return list
        .map(function (h) {
          return CITY_NAMES_ZH[key(h)];
        })
        .join("、");
    },
    // a long list of towns still held is shortened to the great cities and a number
    heldEn = function (verb) {
      if (held.length <= 4) return en(held) + (held.length > 1 ? verb[1] : verb[0]);
      const big = held.filter(function (h) {
        return "moscow" === h.city || "major" === h.city;
      });
      return (big.length ? big.map(function (h) {
        return CITY_NAMES[key(h)];
      }).join(", ") + " and " + (held.length - big.length) + " other towns" : held.length + " towns") + verb[1];
    },
    heldZh = function (tail) {
      if (held.length <= 4) return zh(held) + tail;
      const big = held.filter(function (h) {
        return "moscow" === h.city || "major" === h.city;
      });
      return (big.length ? big.map(function (h) {
        return CITY_NAMES_ZH[key(h)];
      }).join("、") + "等 " + held.length + " 座城市" : held.length + " 座城市") + tail;
    },
    losses = currentLosses(),
    enemyLost = soviet ? losses.german : losses.soviet,
    e = [],
    z = [];
  soviet
    ? (freed.length && (e.push("Our troops have liberated " + en(freed) + "."), z.push("我军解放了" + zh(freed) + "。")),
      lost.length && (e.push("The enemy has occupied " + en(lost) + "."), z.push("敌人占领了" + zh(lost) + "。")),
      held.length && (e.push(heldEn([" remains in our hands.", " remain in our hands."])), z.push(heldZh("仍在我们手中。"))),
      !noLosses && enemyLost > 0 && (e.push("In these battles the enemy has lost " + fmtMen(enemyLost) + " men."), z.push("敌人在这些战斗中损失了 " + fmtMen(enemyLost) + " 人。")))
    : (lost.length && (e.push("Our troops have taken " + en(lost) + "."), z.push("我军攻占了" + zh(lost) + "。")),
      freed.length && (e.push("The Russians have retaken " + en(freed) + "."), z.push("俄国人夺回了" + zh(freed) + "。")),
      held.length && (e.push(heldEn([" is still in Russian hands.", " are still in Russian hands."])), z.push(heldZh("仍在俄国人手中。"))),
      !noLosses && enemyLost > 0 && (e.push("The Russians have lost " + fmtMen(enemyLost) + " men."), z.push("敌军损失 " + fmtMen(enemyLost) + " 人。")));
  // the first sentence says since when
  // ("Our troops …" and "The enemy …" go on in lower case; a town's name keeps its capital)
  e.length && (e[0] = since[0] + ", " + (/^(Our|The) /.test(e[0]) ? e[0].charAt(0).toLowerCase() + e[0].slice(1) : e[0]));
  z.length && (z[0] = since[1] + "，" + z[0]);
  return [e.join(" ") + " ", z.join("")];
}
// What the battle cost each side, as the paper of that side tells it: the losses of the game in round figures, and as
// many corps (25,000 men) or armies (40,000) as that is, the units of the game. [english, chinese] for us and the enemy
function endingCosts(paper) {
  const soviet = "soviet" === paper,
    l = currentLosses(),
    men = function (n) {
      const r = n >= 1e4 ? Math.round(n / 1e3) * 1e3 : Math.round(n / 100) * 100;
      return ["some " + fmtMen(r), r >= 1e4 ? "约 " + +(r / 1e4).toFixed(1) + " 万" : "约 " + fmtMen(r) + " "];
    },
    formations = function (n, army) {
      const k = Math.round((n / ("soviet" === army ? MEN.soviet : MEN.german)) * 2) / 2,
        w = Math.floor(k),
        half = k > w,
        en = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
        zh = ["", "一", "两", "三", "四", "五", "六", "七", "八", "九", "十"],
        wEn = w > 10 ? String(w) : en[w],
        wZh = w > 10 ? String(w) : zh[w];
      if (k < 0.5) return null;
      return "soviet" === army
        ? [(w ? wEn + (half ? " and a half" : "") + (k > 1 ? " armies" : " army") : "half an army"), (w ? wZh + "个" + (half ? "半" : "") : "半个") + "集团军"]
        : [(w ? wEn + (half ? " and a half" : "") : "half a") + " corps at full strength", (w ? wZh + "个" + (half ? "半" : "") : "半个") + "满编军"];
    },
    ourArmy = soviet ? "soviet" : "german",
    theirArmy = soviet ? "german" : "soviet",
    ours = soviet ? l.soviet : l.german,
    theirs = soviet ? l.german : l.soviet,
    om = men(ours),
    tm = men(theirs),
    of = formations(ours, ourArmy),
    tf = formations(theirs, theirArmy),
    as = function (f) {
      return f ? [", as many men as " + f[0], "，相当于" + f[1]] : ["", ""];
    },
    oa = as(of),
    ta = as(tf);
  return {
    ours: ours < 100
      ? ["", ""]
      : soviet
        ? ["We have paid dearly: " + om[0] + " Red Army commanders and men killed, wounded or missing" + oa[0] + ". ", "我军付出了沉重的代价：" + om[1] + "名红军指战员阵亡、负伤或失踪" + oa[1] + "。"]
        : ["In this battle the army group has lost " + om[0] + " men" + oa[0] + ". ", "集团军群在这次战役中损失" + om[1] + "人" + oa[1] + "。"],
    theirs: theirs < 100
      ? ["", ""]
      : soviet
        ? ["The enemy has lost " + tm[0] + " men" + ta[0] + ". ", "敌人损失了" + tm[1] + "人" + ta[1] + "。"]
        : ["The Russians have lost " + tm[0] + " men" + ta[0] + ". ", "敌军损失" + tm[1] + "人" + ta[1] + "。"],
  };
}
// An ending told as an after-action report: five short paragraphs with no headings (what was taken and held, our cost,
// the enemy's cost, the decision of the high command with a document of the time, what it brings)
function endingReportHtml(T, facts, paper) {
  const c = endingCosts(paper),
    // (an outlook may depend on the towns held when the game ends)
    outlook = "function" === typeof T.outlook ? T.outlook() : T.outlook,
    // the German player who pulled back as Guderian urged (the stand-fast decision of turn 9)
    elastic = !!T.elastic && "elastic" === decisions.haltOrder,
    p = function (a, b) {
      return "<p>" + richText(L(a[0] + b[0], a[1] + b[1])) + "</p>";
    };
  return (
    p(facts, T.lead) +
    p(c.ours, T.ours) +
    p(c.theirs, T.theirs) +
    p(["", ""], elastic ? T.elastic : T.decision) +
    (T.quote && !elastic ? quoteHtml({ original: T.quote.original, translation: L(T.quote.translation[0], T.quote.translation[1]), source: L(T.quote.source[0], T.quote.source[1]) }) : "") +
    '<p class="ending_outlook">' + richText(L(outlook[0], outlook[1])) + "</p>"
  );
}
// the cities the Russians held when the scenario began: on 2 October 1941 (the data of the map) or on 5 December
const OPENING_SOVIET_CITIES = b4mGrid
  .filter(function (h) {
    return h.city && "none" !== h.city && "soviet" === h.control;
  })
  .map(function (h) {
    return h.x + "," + h.y;
  });
const SCENARIO_ENDING_FACTS = {
  typhoon: function (paper, noLosses) {
    return endingFacts(paper, OPENING_SOVIET_CITIES, ["Since 2 October", "10 月 2 日以来"], noLosses);
  },
  counter: function (paper, noLosses) {
    return endingFacts(paper, COUNTER_START.soviet.map(cityKey), ["Since 5 December", "12 月 5 日以来"], noLosses);
  },
  campaign: function (paper, noLosses) {
    return endingFacts(paper, OPENING_SOVIET_CITIES, ["Since 2 October", "10 月 2 日以来"], noLosses);
  },
};
// ---------------------------------------------------------------- The closing scene
// After the result, as at the end of a film: the newsreels of the side at the table run without their sound, the
// ending music goes on, and the titles roll over them: the films, the music, the recordings, the pictures and the
// sources of the game. The Soviet footage is cut from «Разгром немецких войск под Москвой» (1942): the counter-
// offensive in the snow, the cavalry, the liberated towns. The German footage is cut from «Die Deutsche Wochenschau»
// Nr. 585 and 588 (November and December 1941): the advance, the mud, the panzers in the snow, the burning villages,
// the columns of prisoners; the burned-in subtitles and the mark of the copy are cropped away.
const CLOSING_FILMS = { soviet: "video/ending_soviet_1941.webm", german: "video/ending_german_1941.webm" };
const CLOSING_CREDITS = [
  [
    ["Films", "影像"],
    [
      ["«Разгром немецких войск под Москвой» (Moscow Strikes Back), Central Studio of Documentary Films, 1942, directed by L. Varlamov and I. Kopalin: the Soviet closing scene, the title screen and the Soviet artillery", "《莫斯科城下德军的覆灭》，中央新闻纪录片制片厂，1942 年，列·瓦尔拉莫夫、伊·科帕林导演：苏方片尾影像、开场画面、苏军炮声"],
      ["«Die Deutsche Wochenschau» Nr. 585 and 588, November and December 1941: the German closing scene", "《德意志新闻周报》第 585、588 期，1941 年 11—12 月：德方片尾影像"],
      ["Photographs of 1941 on the title screen and in the dispatches", "开场画面和文书里的 1941 年新闻照片"],
    ],
  ],
  [
    ["Music", "音乐"],
    [
      ["«Песня защитников Москвы» — B. Mokrousov, A. Surkov, recording of 1941; and the Hearts of Iron IV arrangement", "《莫斯科保卫者之歌》——鲍·莫克罗乌索夫曲，阿·苏尔科夫词，1941 年录音；《钢铁雄心 4》改编版"],
      ["«По долинам и по взгорьям» — Red Army Song and Dance Ensemble, 1939", "《远东游击队之歌》——红军歌舞团，1939 年"],
      ["«Марш артиллеристов» — T. Khrennikov, V. Gusev", "《炮兵进行曲》——吉·赫连尼科夫曲，维·古谢夫词"],
      ["«Соловьи» — V. Solovyov-Sedoi, A. Fatyanov", "《夜莺》——瓦·索洛维约夫-谢多伊曲，阿·法季亚诺夫词"],
      ["«Я убит подо Ржевом» — A. Tvardovsky, Ivan Karpov", "《我在勒热夫城下阵亡》——亚·特瓦尔多夫斯基词，伊万·卡尔波夫曲"],
      ["«Тёмная ночь» — N. Bogoslovsky, V. Agatov; Mark Bernes, 1943", "《黑夜》——尼·博戈斯洛夫斯基曲，弗·阿加托夫词；马克·别尔涅斯演唱，1943 年"],
      ["„Lili Marleen“ — N. Schultze, H. Leip; Lale Andersen, 1939", "《莉莉·玛莲》——N. 舒尔策曲，H. 莱普词；拉莉·安德森演唱，1939 年"],
      ["„Russlandlied“, 1941", "《俄罗斯之歌》，1941 年"],
      ["„Erika“ — Herms Niel", "《Erika》——赫姆斯·尼尔"],
      ["„SS marschiert in Feindesland“", "《SS marschiert in Feindesland》"],
      ["„Nach Ostland laßt uns reiten“, „Nach Ostland geht der Ritt“", "《Nach Ostland laßt uns reiten》《Nach Ostland geht der Ritt》"],
      ["„Himno de la División Azul“", "《Himno de la División Azul》"],
      ["„Die Moorsoldaten“ — Ernst Busch, 1938", "《沼泽地士兵》——恩斯特·布希演唱，1938 年"],
      ["“The Rising Sun Blues” — Georgia Turner, 1937", "《日升之屋》——佐治亚·特纳演唱，1937 年录音"],
    ],
  ],
  [
    ["Recordings", "录音"],
    [
      ["The Maybach engine of Tiger 131 at the Tank Museum, Bovington", "博文顿坦克博物馆虎式 131 号的迈巴赫发动机"],
      ["A Ju 87 diving with its siren, from a film of 1940", "斯图卡（Ju 87）开着警报俯冲，取自 1940 年影片"],
      ["The AM-38 engine of an Il-2, from «Эксплоатация самолета ИЛ-2», Air Force Research Institute, 1943", "伊尔-2 的 AM-38 发动机，取自苏联空军科学研究所 1943 年影片《伊尔-2 飞机的使用》"],
    ],
  ],
  [
    ["Pictures", "图片"],
    [
      ["The decorations of the achievements: photographs on Wikimedia Commons", "成就的勋章和奖章：维基共享资源上的照片"],
      ["The three maps: after the Red Army General Staff map of 1941, the Deutsche Heereskarte and air photographs", "三套地图：仿 1941 年苏军总参谋部地图、德军陆军地图和航空照片"],
    ],
  ],
  [
    ["Sources", "史料"],
    [
      ["A. M. Samsonov, «Крах фашистской агрессии 1939–1945», Moscow: Nauka, 1980", "亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，莫斯科：科学出版社，1980 年"],
      ["B. M. Shaposhnikov (ed.), «Разгром немецких войск под Москвой», General Staff, 1943", "鲍·米·沙波什尼科夫主编《莫斯科城下德军的覆灭》，总参谋部，1943 年"],
      ["G. K. Zhukov, «Воспоминания и размышления»; K. K. Rokossovsky, «Солдатский долг»", "格·康·朱可夫《回忆与思考》；康·康·罗科索夫斯基《军人的天职》"],
      ["The communiqués of the Soviet Information Bureau and of the Wehrmacht; «Красная звезда», 1941", "苏联情报局公报和德国国防军公报；《红星报》，1941 年"],
      ["F. Halder, war diary; H. Guderian, G. Blumentritt (in Russian translation)", "F. 哈尔德的战时日记；H. 古德里安、G. 布卢门特里特的回忆（俄译本）"],
    ],
  ],
];
function showClosingScene(paper) {
  let box = document.getElementById("closing_scene");
  box && box.remove();
  box = document.createElement("div");
  box.id = "closing_scene";
  const soviet = "soviet" === paper,
    roll =
      '<div class="closing_title">' +
      gameName(0) +
      "<small>" +
      gameName(1) +
      "</small></div>" +
      (soviet
        ? '<div class="closing_motto"><div>Вечная слава героям, павшим в боях за свободу и независимость нашей Родины!</div><div>' +
          L("Eternal glory to the heroes who fell fighting for the freedom and independence of our Motherland!", "在为祖国的自由和独立而进行的战斗中牺牲的英雄们永垂不朽！") +
          "</div></div>"
        : "") +
      CLOSING_CREDITS.map(function (s) {
        return (
          '<div class="closing_section"><h3>' +
          L(s[0][0], s[0][1]) +
          "</h3>" +
          s[1]
            .map(function (i) {
              return "<p>" + L(i[0], i[1]) + "</p>";
            })
            .join("") +
          "</div>"
        );
      }).join("") +
      '<div class="closing_end">' +
      (soviet ? "Конец" : "Ende") +
      "<small>" +
      L("The End", "终") +
      "</small></div>";
  box.innerHTML =
    '<video class="closing_film" muted playsinline autoplay preload="auto"></video><div class="closing_shade"></div><div class="closing_roll">' +
    roll +
    '</div><button type="button" class="closing_close">' +
    L("Close", "关闭") +
    " ✕</button>";
  document.body.appendChild(box);
  const film = box.querySelector(".closing_film"),
    rollEl = box.querySelector(".closing_roll"),
    close = function () {
      (box.remove(), document.removeEventListener("keydown", onKey));
    },
    onKey = function (e) {
      "Escape" === e.key && close();
    };
  // the film starts again when it ends (it has no length of its own to loop on); with no film, a black screen
  ((film.onerror = function () {
    film.style.display = "none";
    const still = document.createElement("div");
    ((still.className = "closing_film closing_still"),
      (still.style.backgroundImage = "url(" + (soviet ? "img/splash_kremlin_1941.jpg" : "img/menu_poster.jpg") + ")"),
      film.after(still));
  }),
    film.addEventListener("ended", function () {
      ((film.currentTime = 0), film.play().catch(function () {}));
    }),
    // a wide film (the newsreel, cropped to the cinema shape) is letterboxed on a narrow screen, not cut to pieces
    film.addEventListener("loadedmetadata", function () {
      film.classList.toggle("wide", film.videoWidth / film.videoHeight > 1.6);
    }),
    (film.src = CLOSING_FILMS[paper] || ""),
    film.play && film.play().catch(function () {}));
  // the titles roll at an even pace, about 40 pixels a second, and stop on the last card
  const h = rollEl.scrollHeight,
    travel = h + window.innerHeight * 0.5;
  (rollEl.style.setProperty("--roll-from", window.innerHeight + "px"),
    rollEl.style.setProperty("--roll-to", -(h - window.innerHeight * 0.55) + "px"),
    (rollEl.style.animationDuration = Math.round(travel / 40) + "s"),
    rollEl.classList.add("rolling"),
    (box.querySelector(".closing_close").onclick = close),
    document.addEventListener("keydown", onKey));
}
function newGame() {
  (window.localStorage.removeItem("b4mSave"), window.location.reload(!0));
}
// A game saved on another map cannot be continued: its hexes are not those of this map (the saves of the old map of
// 14 × 11 hexes have no "grid" at all). The save stays in the browser until a new game overwrites it; the title says
// why there is no "Continue the game" (#menu_old_save).
function savedGameState() {
  let s = null;
  try {
    s = JSON.parse(window.localStorage.getItem("b4mSave"));
  } catch (e) {}
  return s ? (s.grid === B4M_MAP.id ? "usable" : "old") : "none";
}
function showSavedGameState() {
  const st = savedGameState(),
    cont = document.getElementById("next_continue_button"),
    note = document.getElementById("menu_old_save");
  (cont && (cont.style.display = "usable" === st ? "" : "none"), note && (note.style.display = "old" === st ? "" : "none"), menuPrimary());
}
function continueGame() {
  if ("usable" !== savedGameState()) return showSavedGameState();
  ((b4mSave = JSON.parse(window.localStorage.getItem("b4mSave"))), setScenario(b4mSave.scenario || "campaign"), startGame());
}
function startGameVsSovietAI() {
  ((playAIAs = "soviet"), startGame());
}
function startGameVsGermanAI() {
  ((playAIAs = "german"), startGame());
}
function continueFromSave() {
  b4mUnits = b4mSave.units.slice();
  // a save keeps the figures of each unit; those of the Guards cavalry corps were lowered from 6-3 to 4-2 (v1.10.41),
  // so a saved cavalry corps takes the figures of the game as it is now (only they: an army that took in the NKVD
  // brigade changes its own figures in the game)
  // The same for the figures changed by the full map (the VI Corps 6-3 and the XXVII Corps 7-3 from turn 1): every unit
  // takes the figures, name and counter of the game as it is now, except an army that took in the NKVD brigade
  b4mUnits = b4mUnits.map(function (u) {
    const d = b4mDefaultUnits.find(function (e) {
      return e.id === u.id;
    });
    if (!d) return u;
    const k = Object.assign({}, u, { name: d.name, label: d.label, men: d.men, pos: d.pos, sheet: d.sheet });
    for (const f of ["name", "label", "men", "sheet"]) void 0 === k[f] && delete k[f];
    return u.nkvd ? k : Object.assign(k, { combatFull: d.combatFull, combatReduced: d.combatReduced, movement: d.movement });
  });
  for (const e of b4mDefaultUnits)
    b4mUnits.some(function (t) {
      return t.id === e.id;
    }) || b4mUnits.push(JSON.parse(JSON.stringify(e)));
  partisans = (b4mSave.partisans || []).map(function (e) {
    return { x: e.x, y: e.y, strength: e.strength || 1, acted: !!e.acted };
  });
  ((railCuts = (b4mSave.railCuts || []).slice()), (partisanGuides = (b4mSave.partisanGuides || []).slice()));
  b4mSave.cityStocks && (cityStocks = JSON.parse(JSON.stringify(b4mSave.cityStocks)));
  partisanTowns = (b4mSave.partisanTowns || []).slice();
  stayBehindPending = (b4mSave.stayBehindPending || []).slice();
  stayBehindDone = (b4mSave.stayBehindDone || []).slice();
  liberationBonus = b4mSave.liberationBonus || 0;
  decisions = b4mSave.decisions ? JSON.parse(JSON.stringify(b4mSave.decisions)) : {};
  casualties = b4mSave.casualties ? { german: b4mSave.casualties.german || 0, soviet: b4mSave.casualties.soviet || 0 } : { german: 0, soviet: 0 };
  for (const e of b4mSave.cities) {
    let t = grid.get(e.position);
    t && t.city && "none" !== t.city && (t.control = e.control);
  }
  ((battles = b4mSave.battles.slice()),
    (currentTurn.turn = b4mSave.current_turn.turn),
    (currentTurn.army = b4mSave.current_turn.army),
    (currentTurn.phase = b4mSave.current_turn.phase),
    (currentTurn.subphase = b4mSave.current_turn.subphase),
    (followingReinforcement = b4mSave.followingReinforcement),
    (playAIAs = b4mSave.play_ai_as),
    (document.getElementById("turn_info").style.display = "block"),
    (document.getElementById("layer_toolbar").style.display = "block"),
    setTurnInfo(),
    cityChangeQuiet++,
    drawPositionedUnits(),
    cityChangeQuiet--,
    window[b4mSave.function_name]());
}
function restartPhase(e) {
  (e && e.stopPropagation(), (b4mSave = JSON.parse(window.localStorage.getItem("b4mSave"))), continueFromSave());
}
let hudOffset = { x: 0, y: 0 };
function setHudOffset(e, t) {
  const n = Array.from(document.querySelectorAll(".hud")).find(
    (e) => e.getClientRects().length > 0,
  );
  if (n) {
    const i = n.getBoundingClientRect(),
      o = i.left - hudOffset.x,
      r = i.top - hudOffset.y,
      a = document.documentElement;
    ((e = Math.max(-o, Math.min(e, a.clientWidth - o - i.width))),
      (t = Math.max(-r, Math.min(t, a.clientHeight - r - 40))));
  }
  hudOffset = { x: e, y: t };
  const i = document.querySelector(".hud_container");
  (i.style.setProperty("--hud-dx", e + "px"), i.style.setProperty("--hud-dy", t + "px"));
}
function initHudDrag() {
  const e = document.querySelector(".hud_container");
  let t = null,
    n = 0;
  (e.addEventListener("pointerdown", function (e) {
    const n = e.target.closest(".hud_title");
    n &&
      e.isPrimary &&
      0 === e.button &&
      (e.preventDefault(),
      n.setPointerCapture(e.pointerId),
      (t = {
        pointerX: e.clientX,
        pointerY: e.clientY,
        offsetX: hudOffset.x,
        offsetY: hudOffset.y,
        moved: !1,
      }));
  }),
    e.addEventListener("pointermove", function (e) {
      if (!t) return;
      const n = e.clientX - t.pointerX,
        i = e.clientY - t.pointerY;
      (!t.moved && Math.abs(n) < 4 && Math.abs(i) < 4) ||
        ((t.moved = !0), setHudOffset(t.offsetX + n, t.offsetY + i));
    }));
  const i = function (e) {
    t &&
      (t.moved ||
        "pointerup" !== e.type ||
        (e.timeStamp - n < 400 ? (setHudOffset(0, 0), (n = 0)) : (n = e.timeStamp)),
      (t = null));
  };
  (e.addEventListener("pointerup", i),
    e.addEventListener("pointercancel", i),
    e.addEventListener("dragstart", function (e) {
      e.target.closest(".hud_title") && e.preventDefault();
    }),
    window.addEventListener("resize", function () {
      setHudOffset(hudOffset.x, hudOffset.y);
    }));
}
function startGame() {
  (document.getElementById("next_solitaire_button").removeEventListener("click", startGame),
    document
      .getElementById("next_human_vs_soviet_button")
      .removeEventListener("click", startGameVsSovietAI),
    document
      .getElementById("next_human_vs_german_button")
      .removeEventListener("click", startGameVsGermanAI),
    document.getElementById("next_continue_button").removeEventListener("click", continueGame),
    document.getElementById("help_menu").addEventListener(
      "click",
      function () {
        document.getElementById("help_content").style.display = "flex";
      },
      !0,
    ),
    document.getElementById("achievements_menu").addEventListener("click", openAchievements, !0),
    document.getElementById("help_close").addEventListener(
      "click",
      function (e) {
        (e.preventDefault(), (document.getElementById("help_content").style.display = "none"));
      },
      !0,
    ),
    initHudDrag(),
    window.innerWidth < 1e3 &&
      ((document.getElementById("help_content").style.width = "100%"),
      (document.getElementById("help_content").style.height = "100%")),
    // the help opens by itself in the first game; after the briefing when a scenario has one
    window.localStorage.getItem("b4mStart") ||
      (SCENARIO_PAPERS[scenarioId] && SCENARIO_PAPERS[scenarioId].brief ? (helpAfterBriefing = !0) : (document.getElementById("help_content").style.display = "flex"),
      window.localStorage.setItem("b4mStart", new Date().toISOString())),
    document.getElementById("turn_info").addEventListener("click", function (e) {
      if ((e.stopPropagation(), "block" === document.getElementById("turn_report").style.display)) {
        ((document.getElementById("turn_report").innerHTML = ""),
          (document.getElementById("turn_report").style.display = "none"),
          (document.getElementById("turn_info").style.height = "auto"));
        let e = document.getElementById("cities_highlights");
        (e
          .getContext("2d")
          .clearRect(
            0,
            0,
            document.getElementById("map").width,
            document.getElementById("map").height,
          ),
          document.body.removeChild(e));
      } else {
        document.getElementById("turn_info").style.height = "auto";
        let e = document.createElement("canvas");
        (e.setAttribute("id", "cities_highlights"),
          document.body.appendChild(e),
          (e.width = document.getElementById("map").width),
          (e.height = document.getElementById("map").height));
        let t = e.getContext("2d"),
          n = grid.get(MOSCOW),
          i = n.control;
        highlightHex(t, n, "rgb(0, 0, 0, 0.4)");
        let o = document.getElementById(i + "_marker"),
          r = hexCenterPx(n);
        t.drawImage(o, r.x - 15, r.y - 15, 30, 30);
        let a = 0;
        grid.forEach(function (e) {
          if (e && e.city && "moscow" !== e.city && "german" === e.control) {
            (a++, highlightHex(t, e, "rgb(0, 0, 0, 0.4)"));
            let n = document.getElementById(e.control + "_marker"),
              i = hexCenterPx(e);
            t.drawImage(n, i.x - 15, i.y - 15, 30, 30);
          }
        });
        let l = 0;
        (grid.forEach(function (e) {
          if (e && e.city && "moscow" !== e.city && "soviet" === e.control) {
            (l++, highlightHex(t, e, "rgb(0, 0, 0, 0.4)"));
            let n = document.getElementById(e.control + "_marker"),
              i = hexCenterPx(e);
            t.drawImage(n, i.x - 15, i.y - 15, 30, 30);
          }
        }),
          (document.getElementById("turn_report").innerHTML +=
            '<div style="text-align: left; margin-top: 20px; margin-bottom: 5px;">- Army in control of Moscow: <img src="img/' +
            i +
            '_marker.png"></img><div>'),
          (document.getElementById("turn_report").innerHTML +=
            '<div style="text-align: left;">- Other cities: <img src="img/german_marker.png"></img> ' +
            a +
            '<img src="img/soviet_marker.png"></img> ' +
            l +
            "<div>"),
          (document.getElementById("turn_report").innerHTML += turnReportExtra()),
          (document.getElementById("turn_report").style.display = "block"));
      }
    }),
    (document.body.style.overflow = "visible"));
  stopMenuAmbience();
  let e = document.getElementById("splash_title");
  document.body.removeChild(e);
  let t = document.getElementById("splash_background");
  if (
    (document.body.removeChild(t),
    (canvasBoard = document.getElementById("board")),
    // the panels at the top right stand beside the hexes, over the charts, on a window wide enough for that
    (document.querySelector(".hud_content").style.maxWidth = B4M_MAP.boardSplit + 350 + "px"),
    sizeCanvas(canvasBoard, Math.max(window.innerWidth, document.getElementById("map").width, BOARD_WIDTH), document.getElementById("map").height),
    (board = canvasBoard.getContext("2d")),
    (canvasHexHighlights = document.getElementById("hex_highlights")),
    sizeCanvas(canvasHexHighlights, document.getElementById("map").width, document.getElementById("map").height),
    (hexHighlights = canvasHexHighlights.getContext("2d")),
    (canvasCountersHighlights = document.getElementById("counters_highlights")),
    sizeCanvas(canvasCountersHighlights, document.getElementById("map").width, document.getElementById("map").height),
    sizeCanvas(document.getElementById("season_overlay"), document.getElementById("map").width, document.getElementById("map").height),
    sizeCanvas(document.getElementById("partisan_markers"), document.getElementById("map").width, document.getElementById("map").height),
    sizeCanvas(document.getElementById("status_markers"), document.getElementById("map").width, document.getElementById("map").height),
    (countersHighlights = canvasCountersHighlights.getContext("2d")),
    true)
  )
    applyMapArt();
  ((arrows = document.getElementById("arrows_counter")),
    (document.getElementById("help_menu").style.display = "block"),
    (document.getElementById("achievements_menu").style.display = "block"),
    setTimeout(preloadMapArt, 1500),
    startReadyMarkers(),
    b4mSave
      ? continueFromSave()
      : scenarioOf(scenarioId).start
        ? scenarioOf(scenarioId).start()
        : (drawPositionedUnits(), turn1GermanSetupPhase(board, hexHighlights, countersHighlights)));
}
// ---------------------------------------------------------------- Title screen: the autumn of 1941
// Four steps before the battle, each told with the words of the time in the original language (a Sovinformburo
// communiqué, Hitler's order of the day) and in A. M. Samsonov's history «Крах фашистской агрессии 1939–1945»
// (Наука, 1980), with a translation and the source under each. Behind the panel: photographs of 1941 and two
// pieces of the 1942 film «Разгром немецких войск под Москвой» (the defence lines; searchlights and guns over Moscow).
const SAMSONOV_EN = "A. M. Samsonov, «Крах фашистской агрессии 1939–1945» (The Collapse of Fascist Aggression), Moscow: Nauka, 1980, ch. ",
  SAMSONOV_ZH = "亚·米·萨姆索诺夫《法西斯侵略的破产（1939—1945）》，莫斯科：科学出版社，1980 年，第 ",
  SPLASH_CHRONICLE = [
    {
      head: ["I · Kiev · September 1941", "一 · 基辅合围 · 1941 年 9 月"],
      scenes: [{ img: "img/splash_kiev_tachanka_1941.jpg", dur: 8 }, { img: "img/splash_kiev_mortar_1941.jpg", dur: 8 }],
      quotes: [
        {
          orig: "«После многодневных, ожесточенных боев наши войска оставили Киев.»",
          en: "After many days of fierce fighting our troops have abandoned Kiev.",
          zh: "经过多日激烈战斗，我军撤出了基辅。",
          src: ["Sovinformburo, evening communiqué of 21 September 1941", "苏联情报局晚间公报，1941 年 9 月 21 日"],
        },
        {
          orig: "«А когда ей в поддержку были повернуты 2-я полевая армия и 2-я танковая группа, то это более чем на месяц задержало наступление немецко-фашистских войск на Москву.»",
          en: "And when the 2nd Army and the 2nd Panzer Group were turned south to support it, this held up the German-fascist offensive on Moscow for more than a month.",
          zh: "而当第 2 集团军和第 2 装甲集群被调去支援它（南方集团军群）时，德国法西斯军队对莫斯科的进攻因此推迟了一个多月。",
          src: [SAMSONOV_EN + "4", SAMSONOV_ZH + "4 章"],
        },
      ],
    },
    {
      head: ["II · Yelnya · September 1941", "二 · 耶利尼亚反突击 · 1941 年 9 月"],
      scenes: [{ img: "img/splash_yelnya_1941.jpg", dur: 8 }, { img: "img/splash_yelnya_women_1941.jpg", dur: 8 }],
      quotes: [
        {
          orig: "«Остатки дивизий противника поспешно отходят в западном направлении. Наши войска заняли город Ельня.»",
          en: "The remnants of the enemy divisions are hastily withdrawing to the west. Our troops have taken the town of Yelnya.",
          zh: "敌各师残部正仓皇向西撤退。我军占领了耶利尼亚城。",
          src: ["Sovinformburo, evening communiqué of 8 September 1941", "苏联情报局晚间公报，1941 年 9 月 8 日"],
        },
        {
          orig: "«В пламени борьбы родились первые гвардейские соединения Красной Армии.»",
          en: "In the flame of battle the first Guards formations of the Red Army were born.",
          zh: "在战斗的烈火中，红军第一批近卫兵团诞生了。",
          src: [SAMSONOV_EN + "4", SAMSONOV_ZH + "4 章"],
        },
      ],
    },
    {
      head: ["III · The defence lines · July–November 1941", "三 · 修筑防线 · 1941 年 7—11 月"],
      scenes: [{ video: "video/splash_lines_1941.webm", dur: 21 }, { img: "img/splash_moats_1941.jpg", dur: 8 }, { img: "img/splash_digging_1941.jpg", dur: 8 }],
      quotes: [
        {
          orig: "«…на строительстве ржевско-вяземской линии обороны ежедневно работало 300 — 400 тыс. человек. <…> За два месяца здесь было отрыто 2250 км противотанковых рвов и эскарпов…»",
          en: "…300 to 400 thousand people worked every day on building the Rzhev–Vyazma defence line. <…> In two months 2,250 km of anti-tank ditches and escarpments were dug here…",
          zh: "……每天有 30 万至 40 万人在修筑勒热夫—维亚济马防线。〈……〉两个月里，这里挖出了 2250 公里防坦克壕和崖壁……",
          src: [SAMSONOV_EN + "7", SAMSONOV_ZH + "7 章"],
        },
        {
          orig: "«Трудящиеся Москвы проделали поистине гигантскую работу. Достаточно сказать, что объем выполненных земляных работ был в два раза больше, чем при строительстве Днепрогэса.»",
          en: "The working people of Moscow did truly gigantic work. Suffice it to say that the volume of earth they moved was twice that of the building of the Dnieper hydroelectric station.",
          zh: "莫斯科劳动人民完成了真正巨大的工程。只需指出一点：完成的土方量是修建第聂伯河水电站时的两倍。",
          src: [
            "P. A. Artemyev, in 1941 commander of the Moscow Military District and of the Moscow garrison, in «Битва за Москву» (The Battle for Moscow), Moscow, 1966",
            "帕·阿·阿尔捷米耶夫（1941 年任莫斯科军区司令员、莫斯科卫戍司令），文集《莫斯科会战》，莫斯科工人出版社，1966 年",
          ],
        },
      ],
    },
    {
      head: ["IV · Typhoon · 2 October 1941", "四 · “台风”来临 · 1941 年 10 月 2 日"],
      scenes: [{ video: "video/splash_pvo_1941.webm", dur: 20 }, { img: "img/splash_kremlin_1941.jpg", dur: 8 }, { img: "img/splash_moskva_hotel_1941.jpg", dur: 8 }],
      quotes: [
        {
          orig: "„Heute ist nun der Beginn der letzten großen Entscheidungsschlacht dieses Jahres.“",
          en: "Today, then, is the beginning of the last great decisive battle of this year.",
          zh: "今天，今年最后一场伟大的决战就此开始。",
          src: ["Hitler, order of the day to the soldiers of the Eastern Front, 2 October 1941", "希特勒《告东线将士书》，1941 年 10 月 2 日"],
        },
        {
          orig: "«Главные силы группы армий «Центр» перешли в наступление 2 октября, действуя против Западного и Резервного фронтов. Запланированное врагом наступление на Москву началось.»",
          en: "The main forces of Army Group Centre went over to the offensive on 2 October, against the Western and Reserve Fronts. The offensive on Moscow that the enemy had planned had begun.",
          zh: "10 月 2 日，中央集团军群主力转入进攻，矛头指向西方面军和预备队方面军。敌人策划的对莫斯科的进攻开始了。",
          src: [SAMSONOV_EN + "7", SAMSONOV_ZH + "7 章"],
        },
      ],
    },
  ];
let splashChapter = 0,
  splashSceneIndex = 0,
  splashSceneTimer = null,
  splashScenes = [];
function splashText(s) {
  return String(s).replace(/[&<>]/g, function (m) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m];
  });
}
function renderSplashChronicle() {
  const box = document.getElementById("splash_chronicle");
  if (!box) return;
  const ch = SPLASH_CHRONICLE[splashChapter];
  // what the panel is: the events that led up to the battle the game begins with
  let html =
    '<div class="chron_kicker">' + splashText(L("The story so far · before the battle", "前情提要 · 会战打响之前")) + "</div>" +
    '<div class="chron_head">' + splashText(L(ch.head[0], ch.head[1])) + "</div>";
  for (const q of ch.quotes)
    html +=
      '<div class="chron_quote"><div class="chron_orig">' + splashText(q.orig) + '</div><div class="chron_trans">' +
      splashText(L(q.en, q.zh)) + '</div><div class="chron_src">— ' + splashText(L(q.src[0], q.src[1])) + "</div></div>";
  html += '<div class="chron_dots">';
  SPLASH_CHRONICLE.forEach(function (c, k) {
    html += '<span class="chron_dot' + (k === splashChapter ? " on" : "") + '" data-chapter="' + k + '">' + ["I", "II", "III", "IV"][k] + "</span>";
  });
  box.innerHTML = html + "</div>";
  fitSplashChronicle();
}
// a long step on a small screen: make the type smaller until the whole step fits in the panel
function fitSplashChronicle() {
  const box = document.getElementById("splash_chronicle");
  if (!box) return;
  let s = 1;
  box.style.setProperty("--cs", s);
  while (box.scrollHeight > box.clientHeight + 1 && s > 0.62) box.style.setProperty("--cs", (s -= 0.04));
}
window.addEventListener("resize", fitSplashChronicle);
// a film paused while the page was hidden goes on when it is shown again
document.addEventListener("visibilitychange", function () {
  if ("visible" !== document.visibilityState) return;
  for (const s of splashScenes)
    if (s.video && s.el.classList.contains("on") && s.video.paused) {
      const p = s.video.play();
      p && p.catch && p.catch(function () {});
    }
});
function splashGoTo(chapter, scene) {
  if (!document.getElementById("splash_background")) return void clearTimeout(splashSceneTimer);
  clearTimeout(splashSceneTimer);
  const newChapter = chapter !== splashChapter || !document.getElementById("splash_chronicle").innerHTML;
  splashChapter = chapter;
  splashSceneIndex = scene;
  const box = document.getElementById("splash_chronicle");
  if (newChapter) {
    box.classList.add("fade");
    setTimeout(function () {
      renderSplashChronicle();
      box.classList.remove("fade");
    }, box.innerHTML ? 800 : 0);
  }
  const want = SPLASH_CHRONICLE[chapter].scenes[scene];
  let next = null;
  for (const s of splashScenes) {
    const on = s.def === want;
    s.el.classList.toggle("on", on);
    if (on && s.video) {
      try {
        s.video.currentTime = 0;
      } catch (e) {}
      const p = s.video.play();
      p && p.catch && p.catch(function () {});
    } else if (s.video && !on) setTimeout(function () { s.el.classList.contains("on") || s.video.pause(); }, 1700);
    if (on) next = s;
  }
  // the photographs zoom slowly: restart the animation for this showing
  if (next && !next.video) {
    next.el.classList.remove("on");
    void next.el.offsetWidth;
    next.el.classList.add("on");
  }
  // load the film of the following scene in good time
  const following = splashFollowing(chapter, scene);
  const nextDef = SPLASH_CHRONICLE[following[0]].scenes[following[1]];
  for (const s of splashScenes) if (s.def === nextDef && s.video && "auto" !== s.video.preload) (s.video.preload = "auto"), s.video.load();
  splashSceneTimer = setTimeout(function () {
    splashGoTo(following[0], following[1]);
  }, 1e3 * want.dur);
}
// the chapters play once, I to IV, and the story stops at the last one (Typhoon, where the game begins): its
// pictures go on in turn behind it
function splashFollowing(chapter, scene) {
  return scene + 1 < SPLASH_CHRONICLE[chapter].scenes.length
    ? [chapter, scene + 1]
    : chapter + 1 < SPLASH_CHRONICLE.length
      ? [chapter + 1, 0]
      : [chapter, 0];
}
function startSplashChronicle() {
  const stage = document.getElementById("splash_scenes");
  if (!stage) return;
  for (const ch of SPLASH_CHRONICLE)
    for (const def of ch.scenes) {
      const el = document.createElement("div");
      el.className = "splash_scene " + (def.video ? "film" : "photo");
      let video = null;
      if (def.video) {
        video = document.createElement("video");
        video.muted = true;
        video.setAttribute("muted", "");
        video.playsInline = true;
        video.setAttribute("playsinline", "");
        video.preload = "none";
        video.src = def.video;
        el.appendChild(video);
      } else el.style.backgroundImage = "url(" + def.img + ")";
      stage.appendChild(el);
      splashScenes.push({ def: def, el: el, video: video });
    }
  document.getElementById("splash_chronicle").addEventListener("click", function (e) {
    const dot = e.target.closest(".chron_dot");
    dot && splashGoTo(+dot.dataset.chapter, 0);
  });
  splashGoTo(0, 0);
}
window.addEventListener("load", function () {
  (initMenu(),
  setTimeout(function () {
    scrollTo(0, 0);
  }, 100),
    showSavedGameState(),
    document.getElementById("next_continue_button").addEventListener("click", continueGame, !0),
    document.getElementById("next_solitaire_button").addEventListener("click", hotseatEntry, !0),
    document.getElementById("achievements_button").addEventListener("click", openAchievements, !0),
    document
      .getElementById("next_human_vs_soviet_button")
      .addEventListener("click", startGameVsSovietAI, !0),
    document
      .getElementById("next_human_vs_german_button")
      .addEventListener("click", startGameVsGermanAI, !0),
    // the tournament rules are gone: forget a choice made in an older version
    window.localStorage.removeItem("b4mTournamentMode"));
});
// ---------------------------------------------------------------- Chinese interface
// The game writes its interface in English. In Chinese mode every text it shows is translated as it
// appears on the page (whole labels, then sentences, then sentences with numbers and names), and put back
// in English when the switch goes back. Names, dates, the weather and the chronicle are written in
// Chinese at the source; the dispatches and the help have a Chinese twin of their own.
// the Chinese names of the cities by their "x,y" key (js/mapdata.js)
const CITY_NAMES_ZH = cityTable(function (c) {
  return c.name.zh;
});
function cityNameOf(key, fallbackEn, fallbackZh) {
  return L(CITY_NAMES[key] || fallbackEn, CITY_NAMES_ZH[key] || fallbackZh);
}
const WEATHER_ZH = {
  1: "凉爽干燥，约 +5 °C",
  2: "10 月 7 日初雪，约 0 °C",
  3: "雨水和深泥（泥泞季），约 +3 °C",
  4: "泥泞，夜间结霜，约 0 °C",
  5: "地面冻硬，约 -8 °C",
  6: "下雪结冰，约 -10 °C",
  7: "严寒，约 -15 °C",
  8: "酷寒深雪，-25 至 -35 °C",
  9: "深雪，约 -20 °C",
};
const CHRONICLE_ZH = {
  1: "1941 年 10 月 2 日。“台风”行动开始。希特勒《告东线将士书》：“今天，今年最后一场伟大的决战就此开始。”",
  2: "10 月 3 日：希特勒在柏林体育宫讲话中宣称，敌人“已经被打垮，再也站不起来了”。10 月 7 日：国防军最高统帅部的一道指令规定，即使莫斯科提出投降，也不予接受。",
  3: "10 月中旬。秋季的泥泞拖慢了一切行动。苏联历史学家强调，泥泞对双方同样不利，并没有决定这场会战。",
  4: "11 月初。德军已在多处突破莫扎伊斯克防线，在泥泞中被阻于沃洛科拉姆斯克以东、纳罗-福明斯克、阿列克辛和图拉一线；11 月 7 日，红军在红场举行阅兵。",
  5: "11 月 15 日至 16 日。德军从西北和南面恢复对莫斯科的进攻。",
  6: "11 月下旬。德军先头部队逼近莫斯科，大本营则在前线后方集结预备队。",
  7: "12 月初。德军攻势在莫斯科城下达到顶点；各师筋疲力尽，补给短缺。",
  8: "12 月 5 日至 6 日。红军转入反攻。罗科索夫斯基回忆：深雪和严寒使部队很难离开道路机动，撤退的德军烧毁了每一个村庄。部队只在夜间行军，气温零下 28 至 35 度。",
  9: "12 月 16 日。希特勒的死守令：中央集团军群不得大规模后撤，军官们要让部队“以狂热的顽强”坚守阵地。撤退的德军身后留下一片废墟：伊斯特拉被烧毁，新耶路撒冷修道院被炸毁。",
};
const TURN_DATES_ZH = ["", "1941 年 10 月 2 日", "1941 年 10 月 10 日", "1941 年 10 月 17 日", "1941 年 11 月 1 日", "1941 年 11 月 16 日", "1941 年 11 月 23 日", "1941 年 12 月 1 日", "1941 年 12 月 5 日", "1941 年 12 月 15 日"];
function turnTitleZh(turn) {
  return (
    TURN_DATES_ZH[turn] +
    " · 第 " +
    turn +
    "/" +
    LAST_TURN +
    " 回合" +
    (3 === turn || 4 === turn ? "（泥泞）" : turn >= WINTER_START ? "（冬季）" : "")
  );
}
function unitNameZh(e, bare) {
  const own = unitTitle(e, bare);
  if (own) return own.zh;
  const t = parseInt(e.id.replace(/\D/g, ""), 10);
  return "soviet" === e.army
    ? e.nkvd
      ? "第 " + t + " 集团军（NKVD）"
      : "shock" === e.type
        ? "突击第 " + t + " 集团军"
        : "cavalry" === e.type
          ? "近卫骑兵第 " + t + " 军"
          : "第 " + t + " 集团军"
    : "第 " + t + ("tank" === e.type ? " 摩托化军" : " 军");
}
// Whole labels: a text that is exactly one of these
const ZH_WORDS = {
  "Battle for Moscow": "莫斯科战役",
  "Continue Game": "继续游戏",
  "The Battle of Moscow": "莫斯科会战",
  "Play Germany": "扮演德军",
  "Play the Soviet Union": "扮演苏军",
  "against the computer": "对战电脑",
  "Map": "地图",
  "Your side's staff map": "随阵营（己方总参谋部地图）",
  "Red Army General Staff": "苏军总参谋部地图",
  "German General Staff": "德军总参谋部地图",
  "Painted landscape": "写实地景",
  "Solitaire / Hotseat": "单人 / 双人轮流",
  Achievements: "成就",
  "Play with": "使用",
  "Tournament Rules": "锦标赛规则",
  Layers: "图层",
  Supply: "补给",
  Fatigue: "疲劳",
  Men: "兵力",
  Sound: "声音",
  "Setting Up": "部署",
  Undo: "撤销",
  Next: "下一场",
  Continue: "继续",
  Close: "关闭",
  "New Game": "新游戏",
  "To Combat Phase": "进入战斗阶段",
  "To Russian Redeployment Phase": "进入苏军重新部署阶段",
  "Redeployment Phase": "重新部署阶段",
  "No more redeployment needed": "不再重新部署",
  "To German Combat Phase": "进入德军战斗阶段",
  "Combat Phase": "战斗阶段",
  "Go straight to movement phase": "直接进入移动阶段",
  "No more battle to announce": "不再宣布战斗",
  "To Battles Resolution": "进入战斗结算",
  "To Movement Phase": "进入移动阶段",
  "Movement Phase": "移动阶段",
  "No more movement required": "不再移动",
  "To Other Player Turn": "进入对方回合",
  "To Final Results": "查看最终结果",
  "Replacement Phase": "补充阶段",
  "No more replacement needed": "不再补充",
  "To Standard Replacement Phase": "进入常规补充阶段",
  "To Special Movement Phase": "进入特殊移动阶段",
  "Special Movement Phase": "特殊移动阶段",
  "No more special movement needed": "不再进行特殊移动",
  Raid: "伏击",
  "Sabotage rail": "破坏铁路",
  "Guide the army": "为大军带路",
  "Rise in a town": "城中起义",
  Move: "转移",
  Recruit: "扩编",
  "Exchange!": "交换！",
  "The Historical Result": "历史结果",
  "German Decisive Victory!": "德军决定性胜利！",
  "Russian Decisive Victory!": "苏军决定性胜利！",
  "Russian Victory!": "苏军胜利！",
  "German Victory!": "德军胜利！",
  "German Major Victory!": "德军重大胜利！",
  "Russian Major Victory!": "苏军重大胜利！",
  "Russian Minor Victory!": "苏军小胜！",
  "German Minor Victory!": "德军小胜！",
  City: "城市",
};
// Sentences, translated wherever they appear (the longest first)
const ZH_PHRASES = [
  ["Show the units cut off from their map edge (key S)", "显示交通线被切断的部队（S 键）"],
  ["Show unit fatigue (key F)", "显示部队疲劳（F 键）"],
  ["Show the estimated manpower of each unit (key P)", "显示每支部队的估计兵力（P 键）"],
  ["Sound effects on or off (key M)", "开关音效（M 键）"],
  ["Set up one full-strength German unit on each hex containing a black cross.", "在每个画有黑十字的格子里布置一支满编德军部队。"],
  ["The German army sets up one full-strength unit on each hex containing a black cross.", "德军在每个画有黑十字的格子里布置一支满编部队。"],
  ['Redeploy some, none or all three Russian "reserve" armies  located in the highlighted hexes.', "重新部署位于高亮格子里的三个苏军“预备”集团军：可以部署其中一部分、全部，或者都不部署。"],
  ["The enemy has decided to not redeploy any unit for this turn.", "敌方决定本回合不重新部署任何部队。"],
  ["Upon choosing a defending unit, all compatible attacking units are selected. Adjust the ones taking part in this battle by clicking on them. Then, add each battle to the stack.", "选择一个防守部队后，所有能参加进攻的部队都会被选中。点击它们可以调整参加这场战斗的部队，然后把每场战斗加入列表。"],
  ["The enemy is announcing the battles of this turn...", "敌方正在宣布本回合的战斗……"],
  ["The enemy has announced all the battles for this turn. Click below to highlight each battle or proceed to the resolution.", "敌方已宣布本回合的所有战斗。点击下方可以高亮每场战斗，或者进入结算。"],
  ["Announce all the battles of this turn: click an enemy unit, and every unit of yours next to it that can attack joins in; click one of them to leave it out or bring it back, then press + (or skip combat and go to the movement phase).", "宣告本回合的全部战斗：点要进攻的敌军，相邻且能进攻的己方部队会自动编入；点其中一支可以撤出，再点一次重新编入，然后按 +（也可以跳过战斗，直接进入移动阶段）。"],
  ["The enemy doesn't announce any battle for this turn and goes straight to the movement phase.", "敌方本回合不宣布任何战斗，直接进入移动阶段。"],
  [" It loses 1 step as it must retreat through an EZOC.", "它必须穿过敌方控制区撤退，因此损失 1 级。"],
  ["Select a valid destination", "选择一个可以撤退到的格子"],
  [" for the retreat...", "……"],
  [" But there is no valid retreat so it is eliminated.", "但它无路可退，因此被消灭。"],
  ["Use the option to advance", "可以推进"],
  [" into the vacated hex by clicking on the attacking unit, ", "：点击一支进攻部队，让它进入空出来的格子，"],
  ["or continue without", "或者不推进，直接继续"],
  [" The selected attacking unit is eliminated during the exchange.", "选中的进攻部队在交换中被消灭。"],
  [" The selected attacking unit loses 1 step during the exchange.", "选中的进攻部队在交换中损失 1 级。"],
  [" The attacking unit is eliminated during the exchange.", "进攻部队在交换中被消灭。"],
  [" The attacking unit loses 1 step during the exchange.", "进攻部队在交换中损失 1 级。"],
  ["Select the attacking unit(s) to match the defending unit's loss", "选择进攻部队，抵消防守部队的损失"],
  [" The attacking unit strength is already reduced so it is eliminated.", "进攻部队已经减员，因此被消灭。"],
  ["The battle has no effect.", "这场战斗没有结果。"],
  [" But it is in a major city, so it takes a step loss instead and doesn't retreat.", "但它在大城市里，因此改为损失 1 级，不撤退。"],
  [" But Hitler's stand-fast order holds it in the city: it takes a step loss instead and doesn't retreat.", "但希特勒的死守令把它钉在城里：改为损失 1 级，不撤退。"],
  ["The defending unit loses 1 step and is retreated 2 hexes.", "防守部队损失 1 级，并后撤 2 格。"],
  [" But its strength is already reduced so it is eliminated.", "但它已经减员，因此被消灭。"],
  ["The defending unit is eliminated.", "防守部队被消灭。"],
  [" The defending unit strength is already reduced so it is eliminated.", "防守部队已经减员，因此被消灭。"],
  ["One attacking unit needs to lose 1 step.", "一支进攻部队必须损失 1 级。"],
  ["Select the attacking unit", "选择受影响的进攻部队"],
  [" to be impacted...", "……"],
  ["All battles have been resolved.", "所有战斗都已结算。"],
  ["Select all the units you choose to move and their destination in order to conclude the turn.", "选择你要移动的部队和它们的目的地，以结束本回合。"],
  ["The enemy has chosen to complete the turn without moving any unit.", "敌方选择不移动任何部队，结束本回合。"],
  ["The enemy has selected units to move in order to complete this turn.", "敌方已选好要移动的部队，以结束本回合。"],
  ["Ambush the supply columns of a German unit within 2 hexes: it gains 2 fatigue points for each strength point of the band, and cannot recover any fatigue at the start of the next German turn.", "伏击 2 格内一支德军部队的补给车队：游击队每有 1 点力量，它就增加 2 点疲劳，并且在下一个德军回合开始时不能恢复疲劳。"],
  ["Cut the German supply line: blow up the railway in a hex within 1 hex. Only the Russians move by rail in this game, but the German armies lived on the railways for their ammunition, fuel and food. For the next two German turns, German units within 2 hexes of the cut gain +1 fatigue at the start of their turn and cannot recover.", "切断德军补给线：炸毁 1 格内某个格子的铁路。本游戏中只有苏军能沿铁路移动，但德军靠铁路运送弹药、燃料和口粮。在接下来的两个德军回合里，被炸点 2 格内的德军部队在回合开始时 +1 疲劳，并且不能恢复。"],
  ["This turn, Russian attacks on German units within 1 hex of the band gain one odds column.", "本回合苏军进攻该游击队 1 格内的德军部队时，战斗力比右移 1 栏。"],
  ["A German-held town within 2 hexes with no German unit in or next to it, if the bands within 2 hexes of it total 3 strength or more: roll a die; up to their total strength (at most 5) the town becomes Russian, otherwise every band taking part loses 1 strength.", "2 格内一座德军控制、城里及相邻格都没有德军的城镇，且该城 2 格内的游击队力量合计 3 点或以上时：掷一个骰子，点数不超过游击队总力量（最多算 5）时城镇变为苏军控制，否则每支参加的游击队损失 1 点力量。"],
  ["Slip through the forests to an empty forest hex (a fortified line in a forest too) within 2 hexes.", "穿过森林，转移到 2 格内的空森林格（含林中筑垒地带）。"],
  ["+1 strength (at most 3), only with no German unit within 2 hexes.", "+1 力量（最多 3），只有 2 格内没有德军时才行。"],
  [" Click a highlighted hex.", "点击一个高亮的格子。"],
  ["The NKVD brigade joins the line: click a half-strength infantry army in communication (highlighted). It becomes a shock army, 5-4 now and 10-4 once restored.", "NKVD 旅投入防线：点击一个有补给的减员步兵集团军（已高亮）。它变成突击集团军，现在是 5-4，补充至满编后是 10-4。"],
  ["The NKVD brigade joins an army in the line.", "NKVD 旅加入了前线的一个集团军。"],
  ["Ski battalions arrive: select infantry armies in communication to reinforce them (optional). In winter, ski-reinforced armies move through forests (fortified lines in a forest too) at 1 MP per hex and ignore the forest shift when they attack.", "滑雪营到达：选择有补给的步兵集团军进行加强（可选）。冬季里，滑雪加强的集团军穿越森林（含林中筑垒地带）每格只需 1 点移动力，进攻时森林不再使战斗力比左移。"],
  ["The enemy reinforces infantry armies with ski battalions.", "敌方用滑雪营加强了步兵集团军。"],
  ["The NKVD detachments cross the front into the German rear: place them as partisan bands of strength 2 on forest hexes (fortified lines in a forest too) behind the German lines, not next to German units (optional).", "NKVD 分队越过战线进入德军后方：把它们作为力量 2 的游击队，放到德军后方、不与德军相邻的森林格（含林中筑垒地带）里（可选）。"],
  ["New partisan bands form behind the German lines: place them on forest hexes (fortified lines in a forest too) behind the German lines, not next to German units (optional).", "新的游击队在德军后方组建：把它们放到德军后方、不与德军相邻的森林格（含林中筑垒地带）里（可选）。"],
  ["The NKVD detachments cross the front into the German rear.", "NKVD 分队越过战线进入德军后方。"],
  ["New partisan bands form behind the German lines.", "新的游击队在德军后方组建。"],
  ["Partisan operations behind the German lines.", "游击队在德军后方行动。"],
  ["All the reinforcements have been deployed and the partisans have acted.", "增援已全部部署，游击队也已行动。"],
  ["The enemy has deployed its reinforcements and its partisans have acted.", "敌方已部署增援，它的游击队也已行动。"],
  ["Place new half-strength units in the eligible area of the map or flip a half-strength unit that is currently on the map over to its full-strength side.", "在地图上的可放置区域放下新的减员部队，或者把地图上的减员部队翻回满编面。"],
  ["The enemy places new half-strength units in the eligible area of the map or flips half-strength units that are currently on the map over to their full-strength side.", "敌方在地图上放下新的减员部队，或者把地图上的减员部队翻回满编面。"],
  ["You have finished assigning your replacements.", "你已经分配完补充兵。"],
  ["The enemy has finished assigning replacements.", "敌方已经分配完补充兵。"],
  [" No unit of yours is off the map to be rebuilt now, so a step can only restore a half-strength unit in communication or rest a tired full-strength one.", "现在你没有被消灭、可以重建的部队，所以补充兵员只能补充有补给的减员部队，或者让疲劳的满编部队休整。"],
  [" A step spent on a full-strength unit in communication (orange) clears all its fatigue.", "一级补充兵员用在有补给的满编部队上（橙色），可以清除它的全部疲劳。"],
  ["All units that begin this phase on a rail line may move along it.", "本阶段开始时位于铁路上的所有部队可以沿铁路移动。"],
  ["All armor/panzer units may move.", "所有装甲部队可以移动。"],
  [" Select the ones you choose to move and their destination.", "选择你要移动的部队和它们的目的地。"],
  [" But the enemy has decided not to use this capability during this phase.", "但敌方决定本阶段不使用这个能力。"],
  ["+1 Russian replacement step next turn · the liberators shake off some fatigue", "下回合苏军 +1 级补充兵员 · 解放城市的部队疲劳降一级"],
  ["The German Army took Moscow and held it to the end of the game.", "德军攻占了莫斯科，并一直守到游戏结束。"],
  ["The counteroffensive went far beyond what the Red Army achieved in 1941.", "这次反攻的战果远远超过了红军在 1941 年的实际成就。"],
  ["The Red Army did better than in 1941.", "红军打得比 1941 年更好。"],
  ["The front stands where it stood in December 1941: Moscow is saved, but the Germans still hold most of the cities.", "战线停在 1941 年 12 月的位置：莫斯科得救了，但德军仍占着大部分城市。"],
  ["The Wehrmacht held more than it did in 1941.", "德国国防军守住的比 1941 年更多。"],
  ["The Wehrmacht held far more than it did in 1941.", "德国国防军守住的远比 1941 年多。"],
  ["The battle of Moscow destroyed the myth of the Wehrmacht's invincibility. Yet, as Marshal Vasilevsky wrote, the general offensive of the winter of 1942 did not completely destroy any of the main German groupings.", "莫斯科会战打破了德国国防军不可战胜的神话。但正如华西列夫斯基元帅所写，1942 年冬季的总攻并没有彻底消灭任何一个德军主要集团。"],
  [", while the Red Army still controls Tula.", "，而红军仍控制着图拉。"],
  [", and the city is in communication, while the German Army controls Tula.", "，且该城在交通线上，而德军控制着图拉。"],
  [", and both cities are in communication.", "，且两城都在交通线上。"],
  [", but either or both cities are not in communication.", "，但其中一座或两座城市不在交通线上。"],
  [", while the Red Army still controls Moscow, but Moscow is not in communication.", "，而红军仍控制着莫斯科，但莫斯科不在交通线上。"],
  ["- Army in control of Moscow: ", "- 控制莫斯科的一方："],
  ["- Other cities: ", "- 其他城市："],
  ["- Victory points: ", "- 胜利点："],
];
// Sentences with numbers and names
const ZH_LEVELS = { fresh: "精力充沛", tired: "疲劳", exhausted: "疲惫", spent: "力竭" };
const ZH_PATTERNS = [
  [/You have <strong>(\d+)<\/strong> replacement steps? left to assign\./g, "你还有 <strong>$1</strong> 级补充兵员可以分配。"],
  [/The enemy has <strong>(\d+)<\/strong> replacement steps? left to assign\./g, "敌方还有 <strong>$1</strong> 级补充兵员可以分配。"],
  [/Ski battalions left: <strong>(\d+)<\/strong>/g, "剩余滑雪营：<strong>$1</strong>"],
  [/New bands left: <strong>(\d+)<\/strong>/g, "剩余可组建的游击队：<strong>$1</strong>"],
  [/ \(at least (\d+) strength points\)\.\.\./g, "（至少 $1 点兵力）……"],
  [/ with (\d+) more points? to lose\.\.\./g, "，还要再损失 $1 点……"],
  [/Partisan band at (\d{4}) \(strength (\d)\): choose its action for this turn\. Click another band to give it its orders first; click Next when you are done\./g, "位于 $1 的游击队（力量 $2）：选择它本回合的行动。也可以先点击另一支游击队给它下令；完成后点下方按钮继续。"],
  [/Partisans ambush the supply columns of the (.+?): fatigue (\d+) → (\d+) \((fresh|tired|exhausted|spent)\), and it cannot rest next turn\./g, function (m, u, a, b, l) { return "游击队伏击了" + u + "的补给车队：疲劳 " + a + " → " + b + "（" + ZH_LEVELS[l] + "），它下回合不能休整。"; }],
  [/Partisans blow up the railway at (\d{4})\./g, "游击队炸毁了 $1 的铁路。"],
  [/Partisans will guide the Red Army around (\d{4}) this turn\./g, "本回合游击队将在 $1 一带为红军带路。"],
  [/A partisan band moves to (\d{4})\./g, "一支游击队转移到 $1。"],
  [/A partisan band grows to strength (\d)\./g, "一支游击队扩编到力量 $1。"],
  [/Die roll (\d) \((\d) or less needed\): the partisans rise and take (.+?)! \+1 Russian replacement step\./g, "掷骰 $1（需要 $2 或更小）：游击队起义，夺取了$3！苏军 +1 级补充兵员。"],
  [/Die roll (\d) \((\d) or less needed\): the rising in (.+?) is crushed; every band taking part loses 1 strength\./g, "掷骰 $1（需要 $2 或更小）：$3的起义被镇压，每支参加的游击队损失 1 点力量。"],
  [/([^>]+?) taken by the partisans!/g, "$1被游击队夺取！"],
  [/The rising in ([^<]+?) is crushed/g, "$1的起义被镇压"],
  [/([^>]+?) liberated!/g, "$1解放了！"],
  [/The NKVD brigade joins the (.+?)\./g, "NKVD 旅加入了$1。"],
  [/Lost in these battles: German ([\d,]+), Russian ([\d,]+)/g, "本轮战斗损失：德军 $1 人，苏军 $2 人"],
  [/Losses: German ([\d,]+), Russian ([\d,]+)/g, "损失：德军 $1 人，苏军 $2 人"],
  [/ · ratio German : Russian = 1 : ([\d.]+)/g, " · 战损比 德军 : 苏军 = 1 : $1"],
  [/ \(historically the Red Army held (\d+) at the end of the game\)/g, "（1941 年同期红军实际为 $1 点）"],
  [/Victory points at the end of Game Turn (\d+): /g, "第 $1 回合结束时的胜利点："],
  [/Russians (\d+), Germans (\d+)/g, "苏军 $1，德军 $2"],
  [/The enemy has decided to redeploy (.+?) for this turn\./g, "敌方决定本回合重新部署$1。"],
  [/Exhausted attackers pay for the victory: the (.+?) loses 1 step\. /g, "疲惫的进攻部队为胜利付出了代价：$1损失 1 级。"],
  [/ ?([^.>]+?) is eliminated\. /g, "$1被消灭。"],
  [/The German Army wins (<strong>)?(\d) points?(<\/strong>)? because it controls Moscow and Tula at the end of Game Turn (\d+)/g, "德军得 $1$2 分$3，因为它在第 $4 回合结束时控制着莫斯科和图拉"],
  [/The German Army wins (<strong>)?(\d) points?(<\/strong>)? because it controls Moscow at the end of Game Turn (\d+)/g, "德军得 $1$2 分$3，因为它在第 $4 回合结束时控制着莫斯科"],
  [/The German Army wins (<strong>)?(\d) points?(<\/strong>)? because it controls Tula at the end of Game Turn (\d+)/g, "德军得 $1$2 分$3，因为它在第 $4 回合结束时控制着图拉"],
  [/The Red Army wins (<strong>)?(\d) points?(<\/strong>)? because it controls Moscow and Tula at the end of Game Turn (\d+)/g, "红军得 $1$2 分$3，因为它在第 $4 回合结束时控制着莫斯科和图拉"],
  [/The Red Army wins (<strong>)?(\d) points?(<\/strong>)? because it controls Moscow at the end of Game Turn (\d+)/g, "红军得 $1$2 分$3，因为它在第 $4 回合结束时控制着莫斯科"],
  [/The Germans get an extra point because they have 12 or more Panzer steps on the map at the end of the game, bringing their total to (<strong>)?(\d+) points(<\/strong>)?\./g, "游戏结束时德军在地图上有 12 级或更多装甲部队，多得 1 分，总分 $1$2 分$3。"],
  [/Although they lost, the Germans get (<strong>)?1 point(<\/strong>)? because they have 12 or more Panzer steps on the map at the end of the game\./g, "虽然输了，但游戏结束时德军在地图上有 12 级或更多装甲部队，得 $11 分$2。"],
  [/The Red Army gets an extra point because the Germans have 7 or fewer Panzer steps on the map at the end of the game, bringing the Red Army's total to (<strong>)?(\d+) points(<\/strong>)?\./g, "游戏结束时德军在地图上的装甲部队不超过 7 级，红军多得 1 分，总分 $1$2 分$3。"],
  [/Although they lost, the Red Army gets (<strong>)?1 point(<\/strong>)? because the Germans have 7 or fewer Panzer steps on the map at the end of the game\./g, "虽然输了，但游戏结束时德军在地图上的装甲部队不超过 7 级，红军得 $11 分$2。"],
  [/: (\d+) German, (\d+) Russian cut off/g, "：$1 支德军、$2 支苏军被切断"],
];
const ZH_PHRASE_LIST = ZH_PHRASES.slice().sort(function (a, b) {
  return b[0].length - a[0].length;
});
function zhText(s) {
  const t = s.trim();
  if (!t || !/[A-Za-z]{2}/.test(t)) return s;
  if (Object.prototype.hasOwnProperty.call(ZH_WORDS, t)) return s.replace(t, ZH_WORDS[t]);
  let r = s;
  for (const [a, b] of ZH_PHRASE_LIST) r.indexOf(a) > -1 && (r = r.split(a).join(b));
  for (const [a, b] of ZH_PATTERNS) r = r.replace(a, b);
  return r;
}
// What has been translated, to put the English back when the switch goes back
let zhChanges = [];
const ZH_INLINE = /^(STRONG|B|I|EM|SPAN|IMG|BR|S|SMALL|U)$/;
function zhSkip(e) {
  return !e || /^(SCRIPT|STYLE|CANVAS|TEXTAREA|INPUT)$/.test(e.nodeName) || (e.closest && e.closest("#decision_overlay, .help_zh, #help_body, #help_toc, #splash_chronicle, #splash_title, #scenario_briefing"));
}
function zhTranslate(root) {
  if (!isZh() || !root || zhSkip(root.nodeType === 3 ? root.parentNode : root)) return;
  if (3 === root.nodeType) {
    const t = zhText(root.nodeValue);
    t !== root.nodeValue && (zhChanges.push([root, "text", root.nodeValue, t]), (root.nodeValue = t));
    return;
  }
  if (1 !== root.nodeType) return;
  root.title && /[A-Za-z]{3}/.test(root.title) && ((t) => t !== root.title && (zhChanges.push([root, "title", root.title, t]), (root.title = t)))(zhText(root.title));
  // a short sentence with inline marks (a number in bold, an icon) is translated as a whole
  const kids = Array.from(root.children);
  if (kids.length && kids.length < 8 && root.innerHTML.length < 1500 && kids.every(function (k) { return ZH_INLINE.test(k.nodeName) && !k.children.length && !k.id && !k.onclick; })) {
    const html = root.innerHTML,
      t = zhText(html);
    if (t !== html) return (zhChanges.push([root, "html", html, t]), void (root.innerHTML = t));
  }
  for (const k of Array.from(root.childNodes)) zhTranslate(k);
}
function zhRevert() {
  for (let k = zhChanges.length - 1; k >= 0; k--) {
    const [node, kind, before, after] = zhChanges[k];
    if (!node.isConnected) continue;
    "text" === kind ? node.nodeValue === after && (node.nodeValue = before) : "title" === kind ? node.title === after && (node.title = before) : node.innerHTML === after && (node.innerHTML = before);
  }
  zhChanges = [];
}
const zhObserver = new MutationObserver(function (records) {
  if (!isZh()) return;
  zhChanges.length > 4000 && (zhChanges = zhChanges.filter(function (c) { return c[0].isConnected; }));
  for (const r of records)
    "characterData" === r.type
      ? zhTranslate(r.target)
      : "attributes" === r.type
        ? zhTranslate(r.target)
        : (r.addedNodes.forEach(zhTranslate), r.target.children && r.target.children.length < 8 && zhTranslate(r.target));
});
// The switch: the whole page, the help, the turn bar and the map labels follow it
function applyLanguage() {
  document.documentElement.lang = isZh() ? "zh-CN" : "en";
  const box = document.getElementById("layer_zh");
  box && (box.checked = isZh());
  for (const e of document.querySelectorAll(".help_zh")) e.style.display = isZh() ? "" : "none";
  for (const id of ["help_toc", "help_body"]) {
    const e = document.getElementById(id);
    e && (e.style.display = isZh() ? "none" : "");
  }
  isZh() ? zhTranslate(document.body) : zhRevert();
  currentTurn && currentTurn.turn && document.getElementById("turn_info_title") && setTurnInfo();
  "function" == typeof refreshStatusMarkers && refreshStatusMarkers();
  renderSplashChronicle();
  "function" == typeof menuText && document.getElementById("splash_title") && menuText();
  // the charts are written in the language of the interface
  "undefined" != typeof board && board && drawBoardCharts();
}
function setLanguage(value) {
  lang = value ? "zh" : "en";
  try {
    window.localStorage.setItem("b4mLang", lang);
  } catch (e) {}
  applyLanguage();
}
window.addEventListener("load", function () {
  const box = document.getElementById("layer_zh");
  box &&
    box.addEventListener("change", function () {
      setLanguage(box.checked);
    });
  const close = document.getElementById("help_close_zh");
  close &&
    close.addEventListener("click", function (e) {
      (e.preventDefault(), (document.getElementById("help_content").style.display = "none"));
    });
  // the Chinese lists of the help
  const d = document.getElementById("help_decisions_list_zh");
  d &&
    (d.innerHTML =
      "<ul>" +
      HISTORY_EVENTS.map(function (e) {
        const z = e.zh || {};
        return "<li><strong>第 " + e.turn + " 回合，" + ("german" === e.army ? "德军" : "苏军") + "</strong>：" + (z.title || e.title) + "（" + (z.to || z.officeEn || e.to || e.officeEn) + "，" + (z.date || e.date) + "）</li>";
      }).join("") +
      "</ul>");
  const c = document.getElementById("help_chronicle_list_zh");
  c &&
    (c.innerHTML = Object.keys(CHRONICLE_ZH)
      .map(function (k) {
        return "<p><strong>第 " + k + " 回合</strong>：" + CHRONICLE_ZH[k] + "</p>";
      })
      .join(""));
  zhObserver.observe(document.body, { childList: !0, subtree: !0, characterData: !0, attributes: !0, attributeFilter: ["title"] });
  applyLanguage();
});
