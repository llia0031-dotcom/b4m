// ---------------------------------------------------------------- The interactive tutorials (research/tutorial_design.md)
// The two introductory scenarios teach the game while it is played: a typed slip clipped to the map (the staff memo of
// 1941, style A chosen by the user on 30 November 2026) says what to do now, in one line, and why, in another; the
// target is ringed in red pencil, the units taking part in blue. Only the right click goes through while a step waits
// for it; the step is done when the state of the game says so (a battle in the list, a unit moved, a phase passed), so
// the tutorial never changes the rules or the dice. Targets are picked by rule when the step begins, never by the
// number of a hex: the units by their place on the board, the towns by their id (js/mapdata.js, B4M_MAP.cities), east
// and west by the longitude of the hexes, near and far by the distance to Moscow, the hexes the game lights by its
// highlights canvas. So a new map leaves the lessons as they are (what to check again then: research/tutorial_design.md,
// section 11).
// The game is not changed: this file reads its state (currentTurn, battles, battle, b4mUnits, hexSelected...) every
// quarter of a second and catches the clicks before the game does (a listener in the capture phase of the window).
// Loaded after b4m.js (index.html); the save of the tutorial is in localStorage (b4mTutorial, b4mTutLessons).

const TUT_FORMAT = 2; // the lesson saves of an older format are not offered again (2: the script of 1 December 2026)
const TUT_ALWAYS_OPEN = "#tut_card, #layer_toolbar, #help_menu, #help_content, #turn_info, #achievements_menu, #achievements_panel, #decision_overlay, #sweep_choice, #scenario_briefing, #event_banner, .next_battle_button, [id^='undo_']";

let tut = null, // the state of the tutorial (saved): { on, scen, lesson, step, seen, started, summary, done }
  tutRun = { key: "", entered: !1, ctx: {}, errors: 0, view: null, timer: 0, card: "", resume: !1 };

// ---- where the game is, as one number: turn × 100, the Russian half + 50, then the phase in its order
const TUT_PHASE = { setup: 0, redeployment: 1, "special movement": 4, movement: 7 };
function tutPos() {
  if (!currentTurn || !currentTurn.turn) return -1;
  if ("game over" === currentTurn.phase) return 99999;
  let p = TUT_PHASE[currentTurn.phase];
  "replacement" === currentTurn.phase && (p = "reinforcement" === currentTurn.subphase ? 2 : 3);
  "combat" === currentTurn.phase && (p = "resolve" === currentTurn.subphase ? 6 : 5);
  return currentTurn.turn * 100 + ("soviet" === currentTurn.army ? 50 : 0) + (p || 0);
}
function tutAiTurn() {
  return "" !== playAIAs && playAIAs === currentTurn.army;
}
function tutText(t, c) {
  return "function" === typeof t ? tutText(t(c), c) : t ? L(t[0], t[1]) : "";
}
// ---- the board
function tutOn(u) {
  return !!u && !!u.position && !u.absent;
}
function tutHexOf(u) {
  return { x: u.position.x, y: u.position.y };
}
function tutSame(a, b) {
  return !!a && !!b && a.x === b.x && a.y === b.y;
}
function tutUnitsOf(army) {
  return b4mUnits.filter(function (u) {
    return u.army === army && tutOn(u);
  });
}
function tutInBattles(u) {
  return battles.some(function (b) {
    return b.defendingUnit.id === u.id || b.attackingUnits.some(function (a) {
      return a.id === u.id;
    });
  });
}
function tutName(u) {
  return u ? unitName(u) : "";
}
// where a hex lies: its longitude and latitude (js/mapdata.js), so that "east" and "north" do not depend on how the
// columns and rows of a map are numbered
function tutLon(h) {
  const x = h && grid.get(h);
  return x && null != x.lon ? x.lon : h ? h.x : 0;
}
function tutLat(h) {
  const x = h && grid.get(h);
  return x && null != x.lat ? x.lat : h ? -h.y : 0;
}
// the distance of a hex to Moscow (by its city id)
function tutToMoscow(h) {
  return Hex(grid.get(h)).distance(Hex(cityHex("moscow")));
}
// the points of the towns, as the map data gives them: "Moscow 5, Tula and Smolensk 3, any other town 1" (only the towns
// army holds now, when it is given)
function tutPointsText(army) {
  const by = {};
  for (const id of Object.keys(B4M_MAP.cities)) {
    const c = B4M_MAP.cities[id],
      v = c.vp || 1,
      h = army && CITY_POS[id] ? cityHex(id) : null;
    if (army && (!h || h.control !== army)) continue;
    v > 1 && (by[v] = by[v] || []).push(c.name);
  }
  if (!Object.keys(by).length) return ["Every town 1 point.", "每座城 1 点。"];
  const vs = Object.keys(by)
      .map(Number)
      .sort(function (a, b) {
        return b - a;
      }),
    part = function (zh) {
      return vs
        .map(function (v) {
          const ns = by[v].map(function (n) {
            return zh ? n.zh : n.en;
          });
          return zh ? ns.join("、") + (ns.length > 1 ? "各 " : " ") + v + " 点" : ns.join(" and ") + " " + v;
        })
        .join(zh ? "，" : ", ");
    };
  return [part(!1) + ", any other town 1.", part(!0) + "，其他每座城 1 点。"];
}
// the names of the towns an army holds now, in the order of the city table: [english, chinese]
function tutTownsHeld(army) {
  const ids = Object.keys(B4M_MAP.cities).filter(function (id) {
      const h = CITY_POS[id] ? cityHex(id) : null;
      return h && h.control === army;
    }),
    en = ids.map(function (id) {
      return B4M_MAP.cities[id].name.en;
    });
  return [
    en.length > 1 ? en.slice(0, -1).join(", ") + " and " + en[en.length - 1] : en[0] || "",
    ids
      .map(function (id) {
        return B4M_MAP.cities[id].name.zh;
      })
      .join("、"),
  ];
}
// the points the Russians held at the end of the scenario in 1941 (the grade of the result is measured against them)
function tutHistoricalPoints() {
  return historicalSovietVP(LAST_TURN);
}
// the battle the active side could announce against an enemy unit now (the rules of combatAnnouncePhase), with its odds
function tutTry(def) {
  const own = currentTurn.army,
    h = grid.get(def.position),
    nb = grid.neighborsOf(h),
    atk = [];
  for (let i = 0; i < nb.length; i++) {
    const u = lookupUnit(nb[i]);
    u && u.army === own && !tutInBattles(u) && canAttack(u) && ((u.attackFrom = toNeighborsDirections[i]), atk.push(u));
  }
  if (!atk.length) return null;
  const keep = battle;
  battle = { attackingUnits: atk, defendingUnit: def };
  computeBattleOdds();
  // odds: the column of the combat results table (CRT_COLUMNS: 0 is 1:2, 1 is 1:1 … 6 is 6:1), -1 below 1:2
  const r = { def: def, atk: atk, odds: battle.oddsColumn };
  battle = keep;
  return r;
}
function tutTargets() {
  const foe = "german" === currentTurn.army ? "soviet" : "german";
  return tutUnitsOf(foe)
    .filter(function (u) {
      return !tutInBattles(u);
    })
    .map(tutTry)
    .filter(function (t) {
      // 1:1 or better: the tutorial does not teach attacks at 1:2
      return t && t.odds >= 1;
    })
    .sort(function (a, b) {
      // the best odds, then the most attackers, the most tired defender, the northernmost
      return b.odds - a.odds || b.atk.length - a.atk.length || (b.def.fatigue || 0) - (a.def.fatigue || 0) || tutLat(b.def.position) - tutLat(a.def.position);
    });
}
// the destinations of a unit in the movement phase, as the game computes them
function tutDestinations(u) {
  const h = Hex(grid.get(u.position));
  return getValidNormalDestinations(h, u.army, u.movement).filter(function (d) {
    const o = lookupUnit(grid.get(d));
    return !(o && o.army === u.army);
  });
}
// the six hexes round a unit (its zone of control)
function tutRing(u) {
  return grid.neighborsOf(grid.get(u.position)).filter(Boolean).map(function (h) {
    return { x: h.x, y: h.y };
  });
}
// "behind" the enemy: farther from Moscow than an adjacent enemy unit (the Germans attack towards Moscow, the Russians away from it)
function tutBehind(hexes, own) {
  const foe = "german" === own ? "soviet" : "german";
  return hexes.filter(function (d) {
    const dh = grid.get(d),
      dd = tutToMoscow(dh);
    return grid.neighborsOf(dh).some(function (n) {
      const e = n && lookupUnit(n);
      return e && e.army === foe && ("german" === own ? tutToMoscow(n) > dd : tutToMoscow(n) < dd);
    });
  });
}
// the deepest of these hexes: nearest to Moscow for the Germans, farthest from it for the Russians striking west
function tutDeepest(hexes, own, n) {
  const sign = "soviet" === own ? -1 : 1;
  return hexes
    .map(function (h) {
      return { x: h.x, y: h.y, d: tutToMoscow(h) };
    })
    .sort(function (a, b) {
      return sign * (a.d - b.d);
    })
    .slice(0, n)
    .map(function (h) {
      return { x: h.x, y: h.y };
    });
}
// the destinations that bring a unit nearest to Moscow (the Germans) or farthest from it (the Russians striking west)
function tutForward(u, hexes, n) {
  const sign = u && "soviet" === u.army ? -1 : 1,
    here = u && u.position ? tutToMoscow(u.position) : 99,
    all = hexes.map(function (h) {
      return { x: h.x, y: h.y, d: tutToMoscow(h) };
    }),
    fwd = all.filter(function (h) {
      return sign * (here - h.d) > 0;
    });
  return (fwd.length ? fwd : all)
    .sort(function (a, b) {
      return sign * (a.d - b.d);
    })
    .slice(0, n)
    .map(function (h) {
      return { x: h.x, y: h.y };
    });
}
// the destinations nearest to the enemy (where the attack will be)
function tutTowardEnemy(hexes, own, n) {
  const foe = tutUnitsOf("german" === own ? "soviet" : "german").map(function (u) {
      return Hex(grid.get(u.position));
    }),
    near = function (h) {
      const x = Hex(grid.get(h));
      return Math.min.apply(
        null,
        [99].concat(
          foe.map(function (f) {
            return x.distance(f);
          })
        )
      );
    };
  return hexes
    .map(function (h) {
      return { x: h.x, y: h.y, d: near(h) };
    })
    .sort(function (a, b) {
      return a.d - b.d;
    })
    .slice(0, n)
    .map(function (h) {
      return { x: h.x, y: h.y };
    });
}
function tutLayer(id) {
  const e = document.getElementById(id);
  return !!e && e.checked;
}
function tutShown(id) {
  const e = "string" === typeof id ? document.getElementById(id) : id;
  return !!e && e.getClientRects().length > 0 && "hidden" !== getComputedStyle(e).visibility;
}
function tutEls() {
  const r = [];
  for (const s of arguments) {
    const e = "string" === typeof s ? document.querySelector(s) : s;
    e && tutShown(e) && r.push(e);
  }
  return r;
}

// ---- the lessons (research/tutorial_script_v2.md, the script the user approved on 1 December 2026). A step: do (the
// order or the result, one line), why (one line: the reason, how to play it), rings (the target, red pencil), blueRings
// (the units taking part, or what the step is about), near (hexes the slip stands by, without a ring), els (the buttons
// to press, framed), gate (true: only a click on a ring, or on gateHexes, reaches the map), wrong (what a wrong click is
// told), ack (a reading step: done when "Got it" is pressed), done(ctx), skip(ctx), when() (wait, hidden, until it is
// true), enter(ctx), exit(ctx), at ([from, to]: where the game must be), back (go back backSteps steps, to the click that
// selected the unit, when the selection is dropped), ctx (a step that says what the game asks for now, once for each
// kind), watch (shown in the computer's turn too). A lesson: intro (the aim, before lesson 1: no number, no replay, no
// summary), noSummary, noReplay, when().
// the motorised corps of each panzer group on 2 October 1941 and where the order of 26 September sent the group in
// (the place is a key of BRIEF_PLACES, js/briefings.js: the briefing's own map of the order)
const TUT_GROUPS = [
  // (the XLVIII Motorised Corps is not set up: it comes in by itself near Rylsk on turn 1, full-map talk 15)
  { place: "shostka", units: ["g24", "g47"], group: ["Panzer Group 2", "第 2 装甲集群"], wing: ["southern", "南翼"], from: ["Shostka", "绍斯特卡"] },
  { place: "roslavl", units: ["g40", "g46", "g57"], group: ["Panzer Group 4", "第 4 装甲集群"], wing: ["central", "中央"], from: ["Roslavl", "罗斯拉夫利"] },
  { place: "dukhovshchina", units: ["g41", "g56"], group: ["Panzer Group 3", "第 3 装甲集群"], wing: ["northern", "北翼"], from: ["Dukhovshchina", "杜霍夫希纳"] },
];
// the ends of the phases: first the box to tick, then the arrow it brings up
const TUT_GO = {
  movement: { box: "skip_movement", arrows: ["next_step_movement", "next_step_final"], tick: ["No more movement required", "不再移动"] },
  special: { box: "skip_special_movement", arrows: ["next_step_special_movement"], tick: ["No more special movement needed", "不再进行特殊移动"] },
  replacement: { box: "skip_replacement", arrows: ["next_step_replacement"], tick: ["No more replacement needed", "不再补充"] },
  announce: { box: "skip_announce", arrows: ["next_step_resolve_battles"], tick: ["No more battle to announce", "不再宣布战斗"] },
};
const TUT_ARROW_NAMES = {
  next_step_0_button: ["To Combat Phase", "进入战斗阶段"],
  next_step_movement: ["To Other Player Turn", "进入对方回合"],
  next_step_final: ["To Final Results", "查看最终结果"],
  next_step_special_movement: ["To Combat Phase", "进入战斗阶段"],
  next_step_replacement: ["To Special Movement Phase", "进入特殊移动阶段"],
  next_step_resolve_battles: ["To Battles Resolution", "进入战斗结算"],
  next_step_combat: ["To Movement Phase", "进入移动阶段"],
  next_step_reinforcement: ["To Standard Replacement Phase", "进入常规补充阶段"],
};
function tutGoArrow(kind) {
  return TUT_GO[kind].arrows.find(tutShown) || null;
}
function tutGoEls(kind) {
  const a = tutGoArrow(kind);
  return tutEls("#" + (a || TUT_GO[kind].box));
}
// the line of a step that ends a phase: "Tick ..." until the box is ticked, then "Press ..." (first: what to do before
// the box is ticked, when there is something else to say)
function tutGoDo(kind, first) {
  const a = tutGoArrow(kind),
    g = TUT_GO[kind];
  return a
    ? ["Press <b>" + TUT_ARROW_NAMES[a][0] + "</b>.", "按<b>" + TUT_ARROW_NAMES[a][1] + "</b>。"]
    : first || ["Tick <b>" + g.tick[0] + "</b>.", "勾<b>" + g.tick[1] + "</b>。"];
}
const TUTORIALS = {
  typhoon: {
    side: "german",
    head: "MERKBLATT",
    lessons: [
      {
        intro: !0,
        noReplay: !0,
        noSummary: !0,
        title: ["Your aim", "本局目标"],
        from: 100,
        to: 100,
        steps: [
          {
            ack: !0,
            do: function () {
              const n = tutHistoricalPoints() - 1;
              return [
                "<b>Your aim</b>: when turn " + LAST_TURN + " ends, the Soviet town points are down to <b>" + n + " or fewer</b>.",
                "<b>本局目标</b>：第 " + LAST_TURN + " 回合结束时，苏军城市点数降到 <b>" + n + " 点或更少</b>。",
              ];
            },
            why: [
              "How: the motorised corps break in behind the Soviet armies and close the rings at Vyazma and Bryansk; the infantry follows, and entering a Soviet town takes it.",
              "打法：摩托化军楔入苏军侧后，在维亚济马、布良斯克合围；步兵军跟进，开进苏军城市就夺取它。",
            ],
            rings: function () {
              return tutCityRings(["vyazma", "bryansk"]);
            },
            els: function () {
              return tutEls("#turn_info");
            },
          },
        ],
      },
      {
        title: ["Setting up", "部署"],
        from: 100,
        to: 100,
        learned: [
          ["The motorised corps go to the three sectors of attack of the order.", "摩托化军集中在命令规定的三个突击地域。"],
          ["12-6 on a counter: combat strength 12, movement 6.", "算子上的 12-6：战斗力 12，移动力 6。"],
          ["Full strength on the front, reduced on the back.", "正面是满编，背面是减员。"],
        ],
        kb: "3.8",
        steps: [
          tutPlaceStep(!0),
          {
            enter: function (c) {
              c.unit = tutLastPlaced();
            },
            ack: !0,
            do: function (c) {
              const u = c.unit,
                f = u ? u.combatFull : 12,
                m = u ? u.movement : 6;
              return [
                "<b>" + f + "-" + m + "</b>: combat strength " + f + ", movement " + m + " points (1 a hex in open ground, 2 in forest).",
                "<b>" + f + "-" + m + "</b>：战斗力 " + f + "，移动力 " + m + " 点（开阔地每格 1 点，森林 2 点）。",
              ];
            },
            why: [
              "The front of a counter is full strength; one <b>step</b> lost turns it over (reduced), another destroys it.",
              "算子正面是满编；损失 1 <b>级</b>就翻到背面（减员），再损失就被消灭。",
            ],
            rings: function (c) {
              return c.unit && tutOn(c.unit) ? [tutHexOf(c.unit)] : [];
            },
          },
          tutPlaceStep(!1),
          {
            enter: function () {
              tutAutoButton(!0);
            },
            exit: function () {
              tutAutoButton(!1);
            },
            do: ["Press <b>Set up the rest as ordered</b>.", "点<b>按命令布置其余部队</b>。"],
            why: [
              "The other motorised corps go to their groups' sectors, the infantry along the whole line; click a corps to pick it up again.",
              "其余摩托化军进各自的突击地域，步兵军沿全线展开；放错的点它就能拿起来重放。",
            ],
            els: function () {
              return tutEls("#tut_autodeploy");
            },
            done: function () {
              return 0 === tutEmptyCrosses().length;
            },
          },
          {
            do: ["Press <b>To Combat Phase</b>.", "按<b>进入战斗阶段</b>。"],
            why: [
              "In turn 1 you fight straight after setting up: open the gaps first, then drive through them in the movement phase.",
              "第 1 回合部署完直接战斗：先打开突破口，移动阶段再从突破口向纵深发展。",
            ],
            els: function () {
              return tutEls("#next_step_0_button");
            },
          },
        ],
      },
      tutAnnounceLesson(),
      tutResolveLesson(106),
      {
        title: ["Movement and zones of control", "移动和控制区"],
        from: 107,
        to: 107,
        learned: [
          ["The lit hexes are where a unit can go.", "亮格是部队这回合能到的地方。"],
          ["Entering an enemy zone of control stops a unit.", "进入敌方控制区必须停下。"],
          ["Entering or passing through an enemy town takes it.", "开进或经过敌方城市就夺取它。"],
        ],
        kb: "4.2",
        steps: [
          {
            enter: function (c) {
              // the motorised corps with the most hexes behind the Soviet armies among its destinations, then the one
              // that drives nearest to Moscow
              let best = null,
                score = -1,
                near = 1e9;
              for (const u of tutUnitsOf("german")) {
                if ("tank" !== u.type || tutMoved(u)) continue;
                const d = tutDestinations(u),
                  b = tutBehind(d, "german").length,
                  f = Math.min.apply(null, [1e9].concat(d.map(tutToMoscow)));
                (b > score || (b === score && f < near)) && ((best = u), (score = b), (near = f));
              }
              c.unit = best;
              tutMem().mover = best && best.id;
            },
            skip: function (c) {
              return !c.unit;
            },
            do: function (c) {
              return ["Click the <b>" + tutName(c.unit) + "</b>.", "点<b>" + tutName(c.unit) + "</b>。"];
            },
            why: ["The lit hexes are where it can go this turn.", "亮格是它这回合能到的地方。"],
            rings: function (c) {
              return [tutHexOf(c.unit)];
            },
            gate: !0,
            done: function (c) {
              return !!hexSelected && tutSame(hexSelected, c.unit.position);
            },
          },
          {
            enter: function (c) {
              // the Soviet unit nearest to the corps selected
              const m = tutUnit(tutMem().mover);
              c.unit =
                m && tutOn(m)
                  ? tutUnitsOf("soviet").sort(function (a, b) {
                      return Hex(grid.get(a.position)).distance(Hex(grid.get(m.position))) - Hex(grid.get(b.position)).distance(Hex(grid.get(m.position)));
                    })[0]
                  : null;
            },
            skip: function (c) {
              return !c.unit || !!tut.seen.zoc;
            },
            exit: function () {
              tut.seen.zoc = 1;
            },
            ack: !0,
            do: ["The lit hexes stop round the Soviet units: their <b>zones of control</b>.", "亮格到苏军周围就到头了：那是<b>控制区</b>。"],
            why: [
              "The 6 hexes round every unit are its zone of control; entering an enemy zone stops your unit.",
              "每支部队周围 6 格是它的控制区；我军一进入敌方控制区就必须停下。",
            ],
            rings: function (c) {
              return [tutHexOf(c.unit)];
            },
            blueRings: function (c) {
              return tutRing(c.unit);
            },
          },
          {
            enter: function (c) {
              c.unit = tutUnit(tutMem().mover);
            },
            do: function (c) {
              return c.behind
                ? ["Click a lit hex in a red ring: break in <b>behind</b> the Soviet armies.", "点红圈里的亮格：楔入苏军<b>侧后</b>。"]
                : ["Click a lit hex in a red ring: drive into the depth.", "点红圈里的亮格，向纵深突击。"];
            },
            why: function (c) {
              return c.behind
                ? ["There it cuts their <b>line of communication</b> (the supply line to their map edge).", "在这里切断苏军的<b>交通线</b>（到本方地图边缘的补给线）。"]
                : ["Next turn, in the special movement, it gets behind them from here.", "下回合特殊移动时，再从这里插到苏军侧后。"];
            },
            rings: function (c) {
              const a = tutAvailable(),
                b = tutBehind(a, "german");
              c.behind = b.length > 0;
              return b.length ? tutDeepest(b, "german", 3) : tutForward(c.unit, a, 3);
            },
            gate: !0,
            gateHexes: tutAvailable,
            wrong: ["Not a lit hex: it cannot get there.", "这一格不在亮格里：它走不到。"],
            done: function (c) {
              return !!c.unit && tutMoved(c.unit);
            },
            back: function () {
              return !hexSelected;
            },
            backSteps: 2,
          },
          {
            do: function (c) {
              return tutGoArrow("movement")
                ? tutGoDo("movement")
                : c.cities && c.cities.length
                  ? ["Move the others as you see fit: <b>entering a Soviet town takes it</b>.", "其余部队自行调动：<b>开进苏军城市就夺取它</b>。"]
                  : ["Move the others as you see fit: the infantry follows the motorised corps towards the towns.", "其余部队自行调动：步兵军跟进摩托化军，向苏军城市推进。"];
            },
            why: function () {
              return tutGoArrow("movement")
                ? ["The Soviet turn comes next.", "接下来是苏军回合。"]
                : ["Then tick “No more movement required” and press the arrow; Undo starts the phase again.", "调动完毕勾“不再移动”，再按箭头；调错了按“撤销”重来。"];
            },
            rings: function (c) {
              return (c.cities = tutReachableCities("german", 3, c));
            },
            els: function () {
              return tutGoEls("movement");
            },
          },
        ],
      },
      {
        title: ["The Soviet turn", "苏军回合"],
        noReplay: !0,
        noSummary: !0,
        from: 150,
        to: 199,
        steps: [
          {
            watch: !0,
            do: ["<b>The Soviet turn</b>: the computer commands the Russians; you only press the <b>arrow</b> in the panel.", "<b>苏军回合</b>：电脑指挥苏军，你只需按面板上的<b>箭头</b>。"],
            why: ["It stops after each phase until you press it.", "电脑每走完一个阶段就停下，等你按箭头继续。"],
            els: tutArrows,
            done: function () {
              return !1;
            },
          },
        ],
      },
      {
        title: ["Replacements and the motorised drive", "补充兵员和摩托化军穿插"],
        from: 203,
        to: 204,
        learned: [
          ["Special movement: before combat, only the motorised corps move.", "特殊移动：战斗之前只有摩托化军能动。"],
          ["Cut off: 3 fatigue a turn, 2 more if completely surrounded.", "断了交通线：每回合疲劳 +3，完全合围再 +2。"],
          ["The supply layer frames the units cut off in red.", "补给图层用红框标出被切断的部队。"],
        ],
        kb: "5.3",
        steps: [
          tutReplacementStep("german"),
          {
            at: [203, 203],
            do: function () {
              return tutGoDo("replacement");
            },
            why: ["Unused steps are lost.", "没用完的补充兵员作废。"],
            els: function () {
              return tutGoEls("replacement");
            },
          },
          {
            at: [204, 204],
            enter: function (c) {
              // the motorised corps that can get behind the Soviet armies, the most hexes there first
              c.tanks = tutUnitsOf("german")
                .filter(function (u) {
                  return "tank" === u.type && !tutMoved(u);
                })
                .map(function (u) {
                  return { u: u, b: tutBehind(tutPanzerDestinations(u), "german").length };
                })
                .sort(function (a, b) {
                  return b.b - a.b;
                });
            },
            skip: function (c) {
              return !c.tanks.length;
            },
            do: ["<b>Special movement</b>: only the motorised corps move. Click one in a red ring.", "<b>特殊移动</b>：只有摩托化军能动。点红圈里的一个。"],
            why: ["They move once more before combat: close the ring first, then fight.", "它在战斗之前多走一次：先合拢包围圈，再战斗。"],
            rings: function (c) {
              const best = c.tanks.filter(function (t) {
                return t.b > 0 && !tutMoved(t.u);
              });
              return (best.length ? best : c.tanks).slice(0, 4).map(function (t) {
                return tutHexOf(t.u);
              });
            },
            gate: !0,
            gateHexes: function (c) {
              return c.tanks
                .filter(function (t) {
                  return !tutMoved(t.u);
                })
                .map(function (t) {
                  return tutHexOf(t.u);
                });
            },
            wrong: ["Only the motorised corps move now: click one in a red ring.", "现在只有摩托化军能动：点红圈里的一个。"],
            done: function () {
              const u = hexSelected && lookupUnit(grid.get(hexSelected));
              return !!u && "tank" === u.type && ((tutMem().mover = u.id), !0);
            },
          },
          {
            at: [204, 204],
            enter: function (c) {
              c.unit = tutUnit(tutMem().mover);
            },
            do: ["Click a lit hex in a red ring: get <b>behind</b> the Soviet armies and close the ring.", "点红圈里的亮格：插到苏军<b>侧后</b>，合拢包围圈。"],
            why: [
              "Cut off, a unit gains 3 <b>fatigue</b> at the start of each of its turns, 2 more if completely surrounded; the higher, the weaker.",
              "被切断交通线的部队，从它的下个回合开始每回合<b>疲劳</b> +3，完全合围再 +2；疲劳越高越打不动。",
            ],
            rings: function () {
              const a = tutAvailable(),
                b = tutBehind(a, "german");
              return tutDeepest(b.length ? b : a, "german", 3);
            },
            gate: !0,
            gateHexes: tutAvailable,
            wrong: ["Not a lit hex: it cannot get there.", "这一格不在亮格里：它走不到。"],
            done: function (c) {
              return !!c.unit && tutMoved(c.unit);
            },
            back: function () {
              return !hexSelected;
            },
          },
          {
            at: [204, 204],
            do: ["Tick <b>Supply</b> in the layer bar (key S).", "勾上图层栏的<b>补给</b>（S 键）。"],
            why: ["Units cut off are framed in red.", "被切断的部队会用红框标出。"],
            els: function () {
              const e = document.getElementById("layer_supply");
              return e ? [e.parentNode] : [];
            },
            done: function () {
              return tutLayer("layer_supply");
            },
          },
          {
            at: [204, 204],
            enter: function (c) {
              c.cut = tutCutOff("soviet");
            },
            ack: !0,
            do: function (c) {
              const n = c.cut.length;
              return n
                ? ["<b>" + n + "</b> Soviet unit" + (n > 1 ? "s" : "") + " in red frames " + (n > 1 ? "are" : "is") + " cut off.", "红框里的 <b>" + n + " 支</b>苏军已被切断。"]
                : ["No Soviet unit is cut off yet: drive another motorised corps behind them.", "还没有苏军被切断：再调一个摩托化军插到它们侧后。"];
            },
            why: ["Dashed: cut off; solid: completely surrounded.", "虚线框：断了交通线；实线框：完全合围。"],
            rings: function (c) {
              return c.cut.slice(0, 4).map(tutHexOf);
            },
          },
          {
            at: [204, 204],
            do: function () {
              return tutGoDo("special", ["Move the other motorised corps; then tick <b>No more special movement needed</b>.", "其余摩托化军自行调动；完毕勾<b>不再进行特殊移动</b>。"]);
            },
            why: function () {
              return tutGoArrow("special") ? ["Combat comes next.", "接下来是战斗。"] : ["The infantry cannot move in this phase.", "步兵军这个阶段不能动。"];
            },
            els: function () {
              return tutGoEls("special");
            },
          },
        ],
      },
      {
        title: ["Closing the ring and taking the towns", "合拢包围圈和占城"],
        from: 205,
        to: 99998,
        learned: [
          ["Attack the units inside the ring first.", "先打合围圈里的苏军。"],
          ["Take the towns in the last move: the turn bar shows the points.", "最后一次移动占城；回合栏显示双方点数。"],
        ],
        kb: "14.1",
        steps: [
          {
            at: [205, 206],
            do: ["Announce and fight this turn's battles yourself: first the Soviet units <b>inside the ring</b> (red rings).", "本回合的战斗自行宣布、结算：先打红圈里<b>合围圈中</b>的苏军。"],
            why: [
              "A unit completely surrounded must retreat through a zone of control: at full strength it loses one more step, reduced it is destroyed.",
              "完全合围的部队撤退要穿过控制区：满编的多损 1 级，减员的就被消灭。",
            ],
            rings: function () {
              return tutInRing().slice(0, 4).map(tutHexOf);
            },
            els: function () {
              return tutGoArrow("announce") ? tutGoEls("announce") : tutArrows();
            },
            done: function () {
              return tutPos() >= 207;
            },
          },
          {
            at: [207, 207],
            do: ["Click the <b>turn bar</b> at the top to check the points.", "点上方的<b>回合栏</b>，核对双方点数。"],
            why: function () {
              const n = tutHistoricalPoints() - 1;
              return ["Your aim: " + n + " Soviet points or fewer when turn " + LAST_TURN + " ends.", "目标：第 " + LAST_TURN + " 回合结束时苏军只剩 " + n + " 点或更少。"];
            },
            els: function () {
              return tutEls("#turn_info");
            },
            done: function () {
              return tutShown("turn_report");
            },
          },
          {
            at: [207, 207],
            ack: !0,
            do: function () {
              const have = victoryPoints().soviet,
                more = have - (tutHistoricalPoints() - 1);
              return more > 0
                ? ["The Russians hold <b>" + have + " points</b>: take <b>" + more + " more</b>.", "苏军现在 <b>" + have + " 点</b>：还要再夺取 <b>" + more + " 点</b>。"]
                : ["The Russians hold <b>" + have + " points</b>: you have reached your aim. Hold these towns.", "苏军现在 <b>" + have + " 点</b>：已经达到目标，守住这些城市。"];
            },
            why: function () {
              return tutPointsText("soviet");
            },
            els: function () {
              return tutEls("#turn_info");
            },
          },
          {
            at: [207, 207],
            do: function (c) {
              return tutGoArrow("movement")
                ? tutGoDo("movement")
                : c.cities && c.cities.length
                  ? ["<b>Take the towns</b>: move units into the Soviet towns in red rings.", "<b>占城</b>：把部队开进红圈里的苏军城市。"]
                  : ["No Soviet town is within reach this turn: hold those you have taken.", "这回合够不着苏军城市：守住已经夺取的。"];
            },
            why: function () {
              return tutGoArrow("movement")
                ? ["Then the Russians play their turn 2, and the result comes.", "然后苏军走第 2 回合，接着结算胜负。"]
                : ["This is your last move; then tick “No more movement required” and press the arrow.", "这是最后一次移动；完毕勾“不再移动”，再按箭头。"];
            },
            rings: function (c) {
              return (c.cities = tutReachableCities("german", 3, c));
            },
            els: function () {
              return tutGoEls("movement");
            },
            done: function () {
              return !1;
            },
          },
          {
            watch: !0,
            at: [250, 99998],
            do: ["The last <b>Soviet turn</b>: the computer commands; you only press the arrow.", "最后的<b>苏军回合</b>：电脑指挥苏军，你只需按面板上的箭头。"],
            why: ["The result comes when it ends.", "它走完就结算胜负。"],
            els: tutArrows,
            done: function () {
              return !1;
            },
          },
        ],
      },
    ],
    end: [
      ["You have learned set-up, announcing and resolving battles, zones of control, breaking in, encircling and taking towns.", "你学会了：部署、宣布战斗、结算、控制区、楔入侧后、合围、占城。"],
      ["Next: the Soviet scenario «The counter-blow before Moscow» (winter, fatigue, partisans), or the whole battle.", "下一步：苏方入门剧本“莫斯科城下的反突击”（冬季、疲劳、游击队），或完整会战。"],
    ],
  },
  counter: {
    side: "soviet",
    head: "ПАМЯТКА",
    lessons: [
      {
        intro: !0,
        noReplay: !0,
        noSummary: !0,
        title: ["Your aim", "本局目标"],
        from: 852,
        to: 852,
        when: function () {
          return tutStage("ski") || tutStage("partisans");
        },
        steps: [
          {
            ack: !0,
            // (the towns the Russians hold when the scenario begins, from the map: Moscow, Tula, Ryazan, Torzhok)
            do: function () {
              const held = tutTownsHeld("soviet");
              return [
                "<b>Your aim</b>: hold " + held[0] + " and <b>retake</b> the towns the Germans hold.",
                "<b>本局目标</b>：守住" + held[1] + "，再<b>收复</b>德军占领的城市。",
              ];
            },
            why: function () {
              const n = tutHistoricalPoints();
              return [
                n + " points when turn " + LAST_TURN + " ends equals history; every town retaken beyond it is a victory.",
                "第 " + LAST_TURN + " 回合结束时 " + n + " 点和史实持平；每多收复一座城就是胜利。",
              ];
            },
            rings: function () {
              return tutNearestTowns("german", "soviet", 2);
            },
            els: function () {
              return tutEls("#turn_info");
            },
          },
          {
            do: ["Tick <b>Fatigue</b> in the layer bar (key F): the Germans are worn out.", "勾上图层栏的<b>疲劳</b>（F 键）：德军已经疲惫。"],
            why: [
              "At fatigue 8–11 they attack at half strength but defend in full; at 12 they are <b>spent</b>: no attack, half strength in defence.",
              "疲劳 8—11 点进攻减半、防守照旧；到 12 点<b>力竭</b>：不能进攻，防守减半。",
            ],
            els: function () {
              const e = document.getElementById("layer_fatigue");
              return e ? [e.parentNode] : [];
            },
            done: function () {
              return tutLayer("layer_fatigue");
            },
          },
        ],
      },
      {
        title: ["Ski battalions and partisans", "滑雪营和游击队"],
        from: 852,
        to: 852,
        learned: [
          ["Skis: no forest shift in the attack, 1 MP a forest hex in winter.", "滑雪营：进攻森林不左移，冬季穿林每格 1 点。"],
          ["New bands go into the forests behind the German lines and raid from the next turn, within 2 hexes.", "新游击队放在德军后方的森林里，下回合起伏击 2 格以内的德军。"],
        ],
        kb: "12.8",
        steps: [
          {
            enter: function (c) {
              c.base = tutSki();
              c.unit = tutSkiCandidates()[0] || null;
            },
            skip: function (c) {
              return !tutStage("ski") || !c.unit;
            },
            do: function (c) {
              const u = c.unit && lookupUnit(grid.get(c.unit)),
                n = tutName(u);
              return tutFacesForest(c.unit)
                ? ["Click the <b>" + n + "</b> to give it a ski battalion: the Germans facing it are in a forest.", "点<b>" + n + "</b>加强滑雪营：它当面的德军在森林里。"]
                : ["Click the <b>" + n + "</b> to give it a ski battalion.", "点<b>" + n + "</b>加强滑雪营。"];
            },
            why: function (c) {
              return tutFacesForest(c.unit)
                ? ["A forest usually shifts the odds (attack against defence) <b>one column left</b>; with skis it does not.", "森林本来让战斗力比（进攻力比防守力）在战果表上<b>左移一栏</b>；带滑雪营进攻就不左移。"]
                : ["Skis: 1 MP a forest hex in winter, and no forest shift when attacking.", "滑雪营：冬季穿林每格 1 点移动力，进攻森林里的德军战斗力比不左移。"];
            },
            rings: function (c) {
              return [c.unit];
            },
            done: function (c) {
              return tutSki() > c.base;
            },
          },
          {
            skip: function () {
              return !tutStage("ski");
            },
            do: function () {
              const n = tutStageCount();
              return [
                "The other " + (n ? n + " " : "") + "battalions: to armies facing forests, the same way.",
                "其余" + (n ? n + " 个" : "") + "滑雪营：同样加强给当面有森林的集团军。",
              ];
            },
            why: [
              "The 4 in “8-4” on a counter is its <b>movement</b> (points a turn); with skis a forest hex costs 1 in winter instead of 2.",
              "算子上“8-4”的 4 是<b>移动力</b>（每回合能用的点数）；带滑雪营冬季穿林每格 1 点，平时 2 点。",
            ],
            rings: function () {
              return tutSkiCandidates().slice(0, 2);
            },
            done: function () {
              return !tutStage("ski");
            },
          },
          {
            enter: function (c) {
              c.base = partisans.length;
            },
            skip: function () {
              return !tutStage("partisans");
            },
            do: ["Click the forest hex in the red ring to place a new <b>partisan band</b>: next turn it raids from here.", "点红圈里的森林格，放下新<b>游击队</b>：下回合从这里伏击。"],
            why: [
              "Partisans ambush supply columns behind the lines and add fatigue at once; they reach Germans within 2 hexes.",
              "游击队在德军后方伏击补给车队，当场给德军加疲劳；只能伏击 2 格以内的德军。",
            ],
            rings: function (c) {
              return c.lit || (c.lit = tutRaidSpots(tutLit()).slice(0, 1));
            },
            done: function (c) {
              return partisans.length > c.base || !tutStage("partisans");
            },
          },
          {
            skip: function () {
              return !tutStage("partisans");
            },
            do: ["Place the other band too.", "把另一支也放下。"],
            why: [
              "New bands act from next turn; only in forests behind the German lines, not next to a German unit.",
              "新游击队从下回合起行动；只能放在德军后方、不与德军相邻的森林里。",
            ],
            rings: function (c) {
              return c.lit || (c.lit = tutRaidSpots(tutLit()).slice(0, 1));
            },
            done: function () {
              return !tutStage("partisans");
            },
          },
        ],
      },
      {
        title: ["The bands already behind the lines", "已有游击队的行动"],
        from: 852,
        to: 852,
        when: function () {
          return tutStage("actions");
        },
        learned: [
          ["Each band acts once a turn.", "每支游击队每回合行动一次。"],
          ["Far from the Germans, recruit: a raid adds 2 fatigue per strength point.", "离德军远就扩编：伏击的威力是力量 × 2。"],
        ],
        kb: "9.5.4",
        steps: tutBandSteps(!1).concat([
          {
            do: ["Give the other bands their orders, then press <b>To Standard Replacement Phase</b>.", "其余游击队自行下令，然后按<b>进入常规补充阶段</b>。"],
            why: ["Each band acts once a turn; pick an action and the panel says what it does.", "每支游击队每回合行动一次；点了行动，面板下方会写出它的作用。"],
            els: function () {
              return tutEls("#next_step_reinforcement");
            },
          },
        ]),
      },
      {
        title: ["Replacements and rest", "补充兵员和休整"],
        from: 853,
        to: 853,
        learned: [
          ["A step restores a reduced unit, or rests a tired full-strength one.", "1 级补回减员部队，或让疲劳的满编部队休整。"],
          ["Either way its fatigue goes to 0; a unit cut off can have neither.", "两样都让疲劳清零；被切断的部队不能补、不能休整。"],
        ],
        kb: "12.3",
        steps: [
          tutReplacementStep("soviet"),
          {
            enter: function (c) {
              c.unit = tutRestCandidate("soviet");
              c.f = c.unit ? c.unit.fatigue || 0 : 0;
            },
            skip: function (c) {
              return !c.unit || !tutStageCount();
            },
            do: function (c) {
              return [
                "Click the <b>" + tutName(c.unit) + "</b> (orange) to rest it: fatigue " + c.f + " → 0.",
                "点<b>" + tutName(c.unit) + "</b>（橙色）休整：疲劳 " + c.f + " → 0。",
              ];
            },
            why: function (c) {
              return c.f >= 8
                ? ["At 8 or more it attacks at half strength, and on a DE or DRL one exhausted attacker loses a step: rest the armies that will attack.", "疲劳 8 点以上进攻减半，打出 DE、DRL 时疲惫部队里还有一支要损失 1 级：主攻部队先休整。"]
                : ["Each battle adds 1 fatigue: a few more fights take it to 8, exhausted, attacking at half strength. Rest the armies that will lead the attack.", "每打一仗疲劳 +1：再打几仗就到 8 点疲惫，进攻减半。主攻部队先休整。"];
            },
            rings: function (c) {
              return c.unit && tutOn(c.unit) ? [tutHexOf(c.unit)] : [];
            },
            done: function (c) {
              const u = c.unit && tutUnit(c.unit.id);
              return !u || 0 === (u.fatigue || 0);
            },
          },
          {
            do: function () {
              return tutGoDo("replacement", ["Assign the other steps as you see fit.", "剩下的补充兵员自行分配。"]);
            },
            why: function () {
              return tutGoArrow("replacement")
                ? ["Rail movement comes next.", "接下来是铁路机动。"]
                : ["When they are spent, press the arrow; to stop early, tick “No more replacement needed” first. Unused steps are lost.", "用完就按箭头；不想用了，先勾“不再补充”再按箭头，没用完的作废。"];
            },
            els: function () {
              return tutGoEls("replacement");
            },
          },
        ],
      },
      {
        title: ["Moving by rail", "铁路机动"],
        from: 854,
        to: 854,
        learned: [
          ["Only units on a rail line at the start of the phase move, along the line.", "只有阶段开始时在铁路上的部队能铁路机动。"],
          ["It comes before combat: bring the armies up to the attack.", "它在战斗之前：用它把集团军输送到突击方向。"],
        ],
        kb: "5.4",
        steps: [
          {
            enter: function (c) {
              c.all = tutOnRail();
              c.best = c.all.filter(function (u) {
                return tutTowardEnemy(tutRailDestinations(u), "soviet", 1).some(function (h) {
                  return tutNextToEnemy(h, "soviet");
                });
              });
            },
            skip: function (c) {
              return !c.all.length;
            },
            do: ["<b>Rail movement</b>: click a unit on a railway in a red ring.", "<b>铁路机动</b>：点红圈里在铁路上的部队。"],
            why: ["The panel calls it the special movement phase: only units on a railway at its start move.", "面板上叫“特殊移动阶段”：只有阶段开始时在铁路上的部队能动。"],
            rings: function (c) {
              return (c.best.length ? c.best : c.all)
                .filter(function (u) {
                  return !tutMoved(u);
                })
                .slice(0, 2)
                .map(tutHexOf);
            },
            gate: !0,
            gateHexes: function (c) {
              return c.all.map(tutHexOf);
            },
            wrong: ["Only the units on a railway move now: click one in a red ring.", "现在只有铁路上的部队能动：点红圈里的一支。"],
            done: function () {
              return !!hexSelected;
            },
          },
          {
            enter: function (c) {
              c.base = hasMoved.length;
            },
            do: ["Click a lit hex in a red ring to bring it up to the Germans.", "点红圈里的亮格，输送到德军当面。"],
            why: ["1 MP a hex along the line, up to its movement; it stops on entering an enemy zone of control.", "沿铁路每格 1 点移动力，最多走满移动力；进入敌方控制区就停。"],
            rings: function () {
              const a = tutAvailable(),
                n = a.filter(function (h) {
                  return tutNextToEnemy(h, "soviet");
                });
              return n.length ? n.slice(0, 2) : tutTowardEnemy(a, "soviet", 2);
            },
            gate: !0,
            gateHexes: tutAvailable,
            wrong: ["Not a lit hex: it cannot get there by rail.", "这一格不在亮格里：沿铁路到不了。"],
            done: function (c) {
              return hasMoved.length > c.base;
            },
            back: function () {
              return !hexSelected;
            },
          },
          {
            do: function () {
              return tutGoDo("special", ["Move the others by rail or not; then tick <b>No more special movement needed</b>.", "其余部队输送与否自行决定；完毕勾<b>不再进行特殊移动</b>。"]);
            },
            why: ["Combat comes next: units brought up to the Germans can attack this turn.", "先输送，下一阶段才战斗：运到德军跟前的部队本回合就能进攻。"],
            els: function () {
              return tutGoEls("special");
            },
          },
        ],
      },
      tutAnnounceLesson(!0),
      tutResolveLesson(856),
      {
        title: ["The cavalry raid and the towns", "骑兵穿插和收复城市"],
        from: 857,
        to: 857,
        learned: [
          ["Cavalry passes one enemy zone of control hex more.", "骑兵能多穿过一个控制区格。"],
          ["Behind the enemy it cuts his line of communication.", "插到敌后切断交通线。"],
          ["Entering a town the enemy holds retakes it.", "开进敌占城市就收复它。"],
        ],
        kb: "5.6",
        steps: [
          {
            enter: function (c) {
              c.unit = tutUnitsOf("soviet").find(function (u) {
                return "cavalry" === u.type && !tutMoved(u);
              });
              c.unit && (tutMem().mover = c.unit.id);
            },
            skip: function (c) {
              return !c.unit;
            },
            do: function (c) {
              return ["Click the <b>" + tutName(c.unit) + "</b>.", "点<b>" + tutName(c.unit) + "</b>。"];
            },
            why: [
              "Cavalry may pass one German <b>zone of control</b> hex (the 6 hexes round an enemy unit) and stops in the second: it reaches farther than infantry.",
              "骑兵能穿过一个德军<b>控制区</b>格（敌军周围 6 格），到第二个才停：亮格比步兵多。",
            ],
            rings: function (c) {
              return [tutHexOf(c.unit)];
            },
            gate: !0,
            done: function (c) {
              return !!hexSelected && tutSame(hexSelected, c.unit.position);
            },
          },
          {
            enter: function (c) {
              c.unit = tutUnit(tutMem().mover);
            },
            do: function (c) {
              return c.town
                ? ["Click <b>" + c.town[0] + "</b> in the red ring: the cavalry rides in and retakes it.", "点红圈里的<b>" + c.town[1] + "</b>：骑兵开进就收复它。"]
                : ["Click a lit hex in a red ring: get <b>behind</b> the Germans.", "点红圈里的亮格：插到德军<b>侧后</b>。"];
            },
            why: function (c) {
              return c.town
                ? ["Every town retaken counts in the points.", "每收复一座城都算点数。"]
                : ["It cuts their <b>line of communication</b> (the supply line to their western map edge): from their next turn they gain 3 fatigue a turn.", "切断德军<b>交通线</b>（到德方地图西缘的补给线）：从德方下个回合起每回合疲劳 +3。"];
            },
            rings: function (c) {
              const a = tutAvailable(),
                t = tutTownsIn(a, "german");
              if (t.length) {
                const h = grid.get(t[0]);
                c.town = [CITY_NAMES[h.x + "," + h.y] || "the town", tutCityZh(h)];
                return [t[0]];
              }
              c.town = null;
              const b = tutBehind(a, "soviet");
              return tutDeepest(b.length ? b : a, "soviet", 3);
            },
            gate: !0,
            gateHexes: tutAvailable,
            wrong: ["Not a lit hex: it cannot get there.", "这一格不在亮格里：它走不到。"],
            done: function (c) {
              return !!c.unit && tutMoved(c.unit);
            },
            back: function () {
              return !hexSelected;
            },
          },
          {
            do: function (c) {
              return tutGoArrow("movement")
                ? tutGoDo("movement")
                : c.cities && c.cities.length
                  ? ["Move the others as you see fit: <b>entering a town the Germans hold retakes it</b>.", "其余部队自行调动：<b>开进德军占领的城市就收复它</b>。"]
                  : ["Move the others as you see fit: close in on the towns the Germans hold, to retake them next turn.", "其余部队自行调动：向德军占领的城市推进，下回合收复。"];
            },
            why: function () {
              return tutGoArrow("movement")
                ? ["The German turn 9 comes next.", "接下来是德方第 9 回合。"]
                : ["Then tick “No more movement required” and press the arrow; Undo starts the phase again.", "调动完毕勾“不再移动”，再按箭头；调错了按“撤销”重来。"];
            },
            rings: function (c) {
              return (c.cities = tutReachableCities("soviet", 3, c));
            },
            els: function () {
              return tutGoEls("movement");
            },
          },
        ],
      },
      {
        title: ["Turn 9 and the raids", "第 9 回合和伏击"],
        noReplay: !0,
        from: 900,
        to: 99998,
        learned: [
          ["A raid adds 2 fatigue per strength point, at once.", "伏击：游击队力量 × 2 点疲劳，当场生效。"],
          ["A spent German defends at half strength and cannot stand fast.", "力竭的德军防守减半，也不能死守城市。"],
        ],
        kb: "9.5.4",
        steps: [
          {
            watch: !0,
            at: [900, 949],
            do: ["<b>The German turn 9</b>: the computer commands; you only press the arrow.", "<b>德方第 9 回合</b>：电脑指挥德军，你只需按面板上的箭头。"],
            why: ["Germans cut off now gain fatigue, and more of them are spent.", "被切断的德军这时开始加疲劳，更多德军会力竭。"],
            els: tutArrows,
            done: function () {
              return !1;
            },
          },
          {
            at: [952, 952],
            when: function () {
              return tutStage("partisans") || tutStage("ski");
            },
            do: ["Place this turn's new band: click a lit forest hex.", "放下本回合的新游击队：点一个亮着的森林格。"],
            why: ["Near the Germans, so that it can raid next turn.", "放在德军附近，下回合就能伏击。"],
            rings: function (c) {
              return c.lit || (c.lit = tutRaidSpots(tutLit()).slice(0, 1));
            },
            done: function () {
              return !tutStage("partisans") && !tutStage("ski");
            },
          },
        ]
          .concat(tutBandSteps(!0))
          .concat([
            {
              at: [952, 952],
              when: function () {
                return tutStage("actions");
              },
              do: ["Give the other bands their orders, then press <b>To Standard Replacement Phase</b>.", "其余游击队自行下令，然后按<b>进入常规补充阶段</b>。"],
              why: ["Each band acts once a turn.", "每支游击队每回合行动一次。"],
              els: function () {
                return tutEls("#next_step_reinforcement");
              },
            },
            {
              at: [952, 99998],
              do: ["Click the <b>turn bar</b> at the top to check the points.", "点上方的<b>回合栏</b>，核对双方点数。"],
              why: function () {
                const n = tutHistoricalPoints();
                return ["Your aim: hold " + n + " points; every town retaken beyond it is a victory.", "目标：守住 " + n + " 点；每多收复一座城就是胜利。"];
              },
              els: function () {
                return tutEls("#turn_info");
              },
              done: function () {
                return tutShown("turn_report");
              },
            },
            {
              at: [952, 99998],
              skip: function () {
                return !tutStandFast();
              },
              ack: !0,
              do: [
                "<b>Stand fast</b>: from turn 9 a full-strength German garrison does not retreat on a DR; it loses a step instead.",
                "<b>死守令</b>：从第 9 回合起，城里的满编德军遇 DR 不撤，改为损失 1 级。",
              ],
              why: ["To clear a town you need a DRL or DE; a spent garrison retreats on a DR too, and an EX destroys a reduced one.", "要逐出守军：打出 DRL、DE；力竭的守军遇 DR 也要撤退，减员的守军遇 EX 就被消灭。"],
            },
            {
              at: [952, 99998],
              do: function () {
                const u = tutUnit(tutMem().raided),
                  spent = u && tutOn(u) && fatigueLevel(u) >= 3;
                return spent
                  ? ["Command turn 9 yourself: first the spent <b>" + tutName(u) + "</b>, then retake the towns.", "第 9 回合自行指挥：先打力竭的<b>" + tutName(u) + "</b>，再收复城市。"]
                  : ["Command turn 9 yourself: the most tired Germans first, then retake the towns.", "第 9 回合自行指挥：先打疲劳最高的德军，再收复城市。"];
              },
              why: ["The result comes when it ends.", "打完就结算胜负。"],
              rings: function () {
                const u = tutUnit(tutMem().raided);
                return u && tutOn(u) && fatigueLevel(u) >= 3 ? [tutHexOf(u)] : [];
              },
              els: tutArrows,
              done: function () {
                return !1;
              },
            },
          ]),
      },
    ],
    end: [
      ["You have learned ski battalions, partisan raids, replacements and rest, rail movement, attacking spent enemies, cavalry raids and retaking towns.", "你学会了：滑雪营、游击队伏击、补充和休整、铁路机动、打力竭之敌、骑兵穿插、收复城市。"],
      ["Next: the whole battle, from 2 October to 15 December.", "下一步：完整会战，从 10 月 2 日打到 12 月 15 日。"],
    ],
  },
};
// ---- steps used more than once
// set-up: the next corps (the motorised corps come first in the order of the units) into its panzer group's sector
function tutPlaceStep(first) {
  return {
    enter: function (c) {
      c.base = tutPlaced();
      c.unit = tutNextToPlace();
      c.group = tutGroupOf(c.unit);
    },
    skip: function (c) {
      return !c.unit;
    },
    do: function (c) {
      const n = tutName(c.unit),
        g = c.group;
      return first || !g
        ? ["Click a black cross in a red ring to set up the <b>" + n + "</b>.", "点红圈里的黑十字，放下<b>" + n + "</b>。"]
        : ["Now the <b>" + n + "</b>: in the " + g.wing[0] + " red ring.", "再放<b>" + n + "</b>：" + g.wing[1] + "红圈里。"];
    },
    why: function (c) {
      const g = c.group;
      return g
        ? first
          ? ["It belongs to " + g.group[0] + ": the order sends it in on the " + g.wing[0] + " wing, from " + g.from[0] + ".", "它属" + g.group[1] + "：按命令从" + g.wing[1] + g.from[1] + "方向突击。"]
          : ["It belongs to " + g.group[0] + ", attacking from " + g.from[0] + ".", "它属" + g.group[1] + "，从" + g.from[1] + "方向突击。"]
        : ["The motorised corps go where they can attack at once.", "摩托化军放在接敌的黑十字上。"];
    },
    rings: function (c) {
      return tutGroupCrosses(c.group, 3);
    },
    els: function () {
      return tutEls("#canvas_step_0");
    },
    gate: !0,
    wrong: function (c) {
      const n = tutName(c.unit),
        g = c.group;
      return g
        ? ["The " + n + " goes into the " + g.wing[0] + " red ring.", n + "要放在" + g.wing[1] + "红圈里。"]
        : ["Set it up on a cross in a red ring.", "放在红圈里的黑十字上。"];
    },
    done: function (c) {
      return tutPlaced() > c.base;
    },
  };
}
// the replacement step of a side: restore a reduced unit (in supply, next to the enemy, the most tired first), or, when
// none is reduced, rest a tired full-strength one
function tutReplacementStep(army) {
  const german = "german" === army;
  return {
    at: german ? [203, 203] : [853, 853],
    enter: function (c) {
      c.n = tutStageCount();
      const r = tutUnitsOf(army)
        .filter(function (u) {
          return "reduced" === u.strength && isInCommunication(grid.get(u.position), army);
        })
        .sort(function (a, b) {
          return tutNextToEnemy(tutHexOf(b), army) - tutNextToEnemy(tutHexOf(a), army) || (b.fatigue || 0) - (a.fatigue || 0);
        });
      c.unit = r[0] || null;
      c.rest = !c.unit && german ? tutRestCandidate(army) : null;
      c.base = tutReduced(army);
      c.f = c.rest ? c.rest.fatigue || 0 : 0;
    },
    skip: function (c) {
      return !c.n || (!c.unit && !c.rest);
    },
    do: function (c) {
      const n = c.n,
        head = german ? "" : "You have " + n + " replacement step" + (n > 1 ? "s" : "") + ". ",
        headZh = german ? "" : "本回合 <b>" + n + " 级</b>补充兵员。";
      return c.unit
        ? [head + "Click the <b>" + tutName(c.unit) + "</b> to bring it back to full strength.", headZh + "点<b>" + tutName(c.unit) + "</b>补回满编。"]
        : ["Click the <b>" + tutName(c.rest) + "</b> (orange) to rest it: fatigue " + c.f + " → 0.", "点<b>" + tutName(c.rest) + "</b>（橙色）休整：疲劳 " + c.f + " → 0。"];
    },
    why: function (c) {
      return c.unit
        ? german
          ? ["The Germans get 1 step a turn: it turns a reduced unit back to its front, and its fatigue goes to 0.", "德军每回合只有 1 级补充兵员：把减员部队翻回正面（满编），疲劳同时清零。"]
          : ["The front of a counter is full strength, the back reduced; one step turns it back and clears its fatigue.", "算子正面是满编、背面是减员；1 级补充兵员把它翻回正面，疲劳同时清零。"]
        : ["No corps is reduced: a step can also rest a tired full-strength unit.", "这回合没有减员的军：1 级补充兵员也可以让疲劳的满编部队休整。"];
    },
    rings: function (c) {
      const u = c.unit || c.rest;
      return u && tutOn(u) ? [tutHexOf(u)] : [];
    },
    done: function (c) {
      if (c.unit) return tutReduced(army) < c.base;
      const u = c.rest && tutUnit(c.rest.id);
      return !u || 0 === (u.fatigue || 0);
    },
  };
}
// the orders of a partisan band: in turn 8 the bands far behind the lines (recruit, or move closer), in turn 9 the
// bands placed in turn 8 (raid, and push a German unit to breaking point)
function tutBandSteps(raid) {
  const at = raid ? [952, 952] : [852, 852],
    when = function () {
      return tutStage("actions");
    },
    LABEL = {
      raid: ["Raid", "伏击"],
      recruit: ["Recruit", "扩编"],
      move: ["Move", "转移"],
      sabotage: ["Sabotage rail", "破坏铁路"],
      guide: ["Guide the army", "为大军带路"],
    };
  return [
    // turn 9: a band that can reach a German unit, if the band acting first cannot
    raid && {
      at: at,
      when: when,
      enter: function (c) {
        const a = tutActingBand();
        c.band = a && !tutCanRaid(a) ? tutRaidBands()[0] || null : null;
      },
      skip: function (c) {
        return !c.band;
      },
      do: ["Click the band in the red ring: it can raid.", "点红圈里的游击队：它能伏击。"],
      why: ["The band you placed last turn is within 2 hexes of the Germans.", "上回合放下的游击队离德军不到 2 格。"],
      rings: function (c) {
        return [{ x: c.band.x, y: c.band.y }];
      },
      gate: !0,
      done: function (c) {
        return tutSame(tutActingBand(), c.band) || !!c.band.acted;
      },
    },
    {
      at: at,
      when: when,
      enter: function (c) {
        c.band = tutActingBand();
        c.act = (raid ? ["raid"] : ["raid", "recruit", "move", "sabotage", "guide"]).find(function (id) {
          const b = tutActionButton(id);
          return b && !b.classList.contains("disabled");
        });
        c.base = tutActed();
        tutMem().act = c.act;
      },
      skip: function (c) {
        return !c.act || !c.band;
      },
      do: function (c) {
        const l = LABEL[c.act];
        return c.act === (raid ? "raid" : "")
          ? ["The band you placed last turn (blue ring): press <b>Raid</b>.", "上回合放下的游击队（蓝圈）：按<b>伏击</b>。"]
          : {
              raid: ["The band in the blue ring acts first: press <b>Raid</b>.", "蓝圈里这支游击队先行动：按<b>伏击</b>。"],
              recruit: ["The band in the blue ring is too far from the Germans to raid: press <b>Recruit</b>.", "蓝圈里这支游击队离德军太远，伏击不到：按<b>扩编</b>。"],
              move: ["The band in the blue ring is too far to raid: press <b>Move</b> to slip closer.", "蓝圈里这支游击队离德军太远：按<b>转移</b>，向德军靠近。"],
              sabotage: ["Press <b>" + l[0] + "</b>.", "按<b>" + l[1] + "</b>。"],
              guide: ["Press <b>" + l[0] + "</b>.", "按<b>" + l[1] + "</b>。"],
            }[c.act];
      },
      why: function (c) {
        const s = c.band ? c.band.strength || 1 : 1;
        return {
          raid: ["Strength " + s + ": the German unit it hits gains " + 2 * s + " fatigue at once and cannot recover next turn.", "力量 " + s + "：被伏击的德军当场疲劳 +" + 2 * s + "，下回合也不能恢复。"],
          recruit: ["Strength " + s + " → " + (s + 1) + "; a raid adds 2 fatigue per strength point.", "力量 " + s + " → " + (s + 1) + "；伏击的威力是力量 × 2 点疲劳。"],
          move: ["Through the forests to an empty forest hex within 2 hexes.", "穿过森林，移到 2 格内的空森林格。"],
          sabotage: ["German units within 2 hexes of the cut gain 1 fatigue at the start of each of their next two turns, and cannot recover.", "炸点 2 格内的德军，之后两个德军回合开始时疲劳 +1、不能恢复。"],
          guide: ["This turn, attacks on the Germans in or next to the band's hex shift one column right.", "本回合进攻这支游击队所在格及相邻格的德军，战斗力比右移一栏。"],
        }[c.act];
      },
      blueRings: function (c) {
        return c.band ? [{ x: c.band.x, y: c.band.y }] : [];
      },
      els: function (c) {
        return tutEls(tutActionButton(c.act));
      },
      done: function (c) {
        const b = tutActionButton(c.act);
        return (!!b && b.classList.contains("chosen")) || tutActed() > c.base;
      },
    },
    {
      at: at,
      when: when,
      enter: function (c) {
        c.base = tutActed();
      },
      skip: function () {
        const a = tutMem().act;
        return !a || "recruit" === a || "guide" === a;
      },
      do: function (c) {
        const a = tutMem().act;
        if ("raid" === a) {
          const t = tutRaidTarget(c);
          return t && t.to >= FATIGUE.max
            ? ["Click the <b>" + tutName(t.u) + "</b>: raided, its fatigue goes " + t.from + " → <b>" + FATIGUE.max + ", spent</b>.", "点<b>" + tutName(t.u) + "</b>：伏击后疲劳 " + t.from + " → <b>" + FATIGUE.max + "，力竭</b>。"]
            : t
              ? ["Click the <b>" + tutName(t.u) + "</b>: the most tired (" + t.from + " → " + t.to + ").", "点<b>" + tutName(t.u) + "</b>：它疲劳最高（" + t.from + " → " + t.to + "）。"]
              : ["Click a lit target.", "点一个亮着的目标。"];
        }
        return "move" === a ? ["Click the lit forest hex in the red ring.", "点红圈里的亮着的森林格。"] : ["Click the railway hex in the red ring.", "点红圈里的铁路格。"];
      },
      why: function (c) {
        const a = tutMem().act,
          t = "raid" === a ? tutRaidTarget(c) : null;
        return "raid" === a
          ? t && t.to >= FATIGUE.max
            ? ["A spent unit defends at half strength, cannot stand fast in a town, and a retreat routs it: attack it this turn.", "力竭的德军防守减半、不能死守城市，一撤退就被击溃：这回合就打它。"]
            : ["At 12 it is spent: no attack, half strength in defence.", "疲劳到 12 点就力竭：不能进攻、防守减半。"]
          : "move" === a
            ? ["Closer to the Germans, it can raid them later.", "靠近德军，以后才能伏击。"]
            : ["The stretch with the most Germans within 2 hexes.", "挑周围 2 格内德军最多的一段。"];
      },
      rings: function (c) {
        const a = tutMem().act;
        if ("raid" === a) {
          const t = tutRaidTarget(c);
          return t ? [tutHexOf(t.u)] : tutLit().slice(0, 2);
        }
        const lit = tutLit().filter(function (h) {
          return !partisans.some(function (b) {
            return tutSame(b, h);
          });
        });
        return "move" === a ? tutRaidSpots(lit).slice(0, 1) : tutRailSpots(lit).slice(0, 1);
      },
      done: function (c) {
        const r = tutActed() > c.base || !tutStage("actions");
        if (r && "raid" === tutMem().act && c.target) tutMem().raided = c.target.u.id;
        return r;
      },
    },
  ].filter(Boolean);
}
// ---- the two lessons on combat, the same for both sides
function tutAnnounceLesson(soviet) {
  return {
    title: ["Announcing the battles", "宣布战斗"],
    from: soviet ? 855 : 105,
    to: soviet ? 855 : 105,
    learned: soviet
      ? [
          ["Click an enemy unit: your units next to it join in; strength the column does not need can fight elsewhere.", "点敌军，相邻我军自动编入；栏位用不上的兵力留给别的战斗。"],
          ["Odds: attack ÷ defence; take the column it reaches, 1:2 to 6:1; below 1:2 no attack.", "战斗力比：进攻力 ÷ 防守力，取不超过它的那一栏（1:2 到 6:1）；不到 1:2 不能宣布。"],
          ["Exhaustion weakens the attack only; a spent or routed unit defends at half strength.", "疲惫只削弱进攻；力竭或溃散才削弱防守。"],
        ]
      : [
          ["Click an enemy unit: your units next to it join in; strength the column does not need can fight elsewhere.", "点敌军，相邻我军自动编入；栏位用不上的兵力留给别的战斗。"],
          ["Odds: attack ÷ defence; take the column it reaches, 1:2 to 6:1; below 1:2 no attack.", "战斗力比：进攻力 ÷ 防守力，取不超过它的那一栏（1:2 到 6:1）；不到 1:2 不能宣布。"],
          // the German offensive power of turn 1, the turn of this lesson (b4m.js, OFFENSIVE_POWER), when it is not ×1 (the
          // lessons are built when the page loads: the turn is named, not read)
          1 !== offensivePower(1)
            ? ["On turn 1 the German offensive power is " + offensivePowerText(1) + ": the ratio of every German attack is multiplied by it first, then the column is taken.", "第 1 回合德军攻势力 " + offensivePowerText(1) + "：德军每次进攻，战斗力比先乘以它，再取栏。"]
            : null,
          ["Defender in a forest (a German one in a forested fortified line too), in a major city or (Russian) in a fortified line: one column left each.", "守方在森林（德军守林中筑垒地带也算）、大城市、（苏军）筑垒地带里：各左移一栏。"],
          ["Every attacker across water: a narrow obstacle one column left, a wide one (a blown dam, an inundated sector too) two.", "全部隔水进攻：窄水障碍左移一栏，宽水障碍（被爆破的坝、淹没地段也算）左移两栏。"],
        ],
    kb: "6.2",
    steps: [
      {
        enter: function (c) {
          const t = tutTargets()[0];
          c.def = t && t.def;
          tutMem().def = c.def && c.def.id;
          c.def && scrollToHex(grid.get(c.def.position));
        },
        skip: function (c) {
          return !c.def;
        },
        do: function (c) {
          return ["Click the <b>" + tutName(c.def) + "</b>: against it you get the best odds on the front.", "点<b>" + tutName(c.def) + "</b>：对它能打出全线最高的战斗力比。"];
        },
        why: ["Click an enemy unit: your units next to it that can attack join in (blue rings).", "点敌军，相邻、能进攻的我军各部自动编入（蓝圈）。"],
        rings: function (c) {
          return [tutHexOf(c.def)];
        },
        blueRings: function (c) {
          const t = tutTry(c.def);
          return t ? t.atk.map(tutHexOf) : [];
        },
        gate: !0,
        done: function (c) {
          return !!battle && battle.defendingUnit.id === c.def.id;
        },
      },
      {
        enter: function () {
          const s = tutSpare(soviet);
          tutMem().spare = s ? s.u.id : null;
          tutMem().spareTired = !!s && s.tired;
          tutMem().odds = battle ? battle.oddsColumn : -1;
        },
        ack: !0,
        skip: function () {
          return !battle;
        },
        do: function () {
          const a = Math.round(battle.attackingStrength * 10) / 10,
            d = Math.round(defenderStrengthOf(battle) * 10) / 10,
            n = battle.attackingUnits.length,
            // a German attack: the offensive power of the turn multiplies the attack (b4m.js, offensivePower)
            p = battle.offensivePower && 1 !== battle.offensivePower ? offensivePowerText() : "";
          return [
            n + " unit" + (n > 1 ? "s" : "") + " joined: odds <b>" + oddsName(battle) + "</b> (attack " + a + (p ? " " + p + " offensive power" : "") + " against defence " + d + ").",
            "编入 " + n + " 支：战斗力比 <b>" + oddsName(battle) + "</b>（进攻 " + a + (p ? " " + p + " 攻势力" : "") + " 对防守 " + d + "）。",
          ];
        },
        why: function () {
          return tutOddsWhy(soviet);
        },
        els: function () {
          return tutEls(tutPendingCell("td.cell_odds"));
        },
        blueRings: function () {
          return battle ? battle.attackingUnits.map(tutHexOf) : [];
        },
        rings: function () {
          return battle ? [tutHexOf(battle.defendingUnit)] : [];
        },
      },
      {
        enter: function (c) {
          c.unit = tutUnit(tutMem().spare);
          c.odds = tutMem().odds;
        },
        skip: function (c) {
          return !battle || !c.unit;
        },
        do: function (c) {
          const n = tutName(c.unit);
          const o = oddsName({ oddsColumn: c.odds });
          return tutMem().spareTired
            ? ["Leave out the exhausted <b>" + n + "</b>: the odds stay " + o + ".", "撤出疲惫的<b>" + n + "</b>：战斗力比仍是 " + o + "。"]
            : ["The <b>" + n + "</b> is spare: click it out, the odds stay " + o + ".", "<b>" + n + "</b>是多余的：点它撤出，战斗力比仍是 " + o + "。"];
        },
        why: function () {
          return tutMem().spareTired
            ? ["It attacks at half strength, and on a DE or DRL one exhausted attacker loses a step.", "它进攻只按一半算；打出 DE、DRL 时，疲惫部队里还有一支要损失 1 级。"]
            : ["Without it the column stays the same: its strength is wasted here. Keep it for another battle.", "少了它栏位不变，它的兵力在这里白费；把它留给下一场战斗。"];
        },
        rings: function (c) {
          return c.unit && tutOn(c.unit) ? [tutHexOf(c.unit)] : [];
        },
        gate: !0,
        wrong: function (c) {
          return ["Leaving out another lowers the odds: click the " + tutName(c.unit) + " in the red ring.", "撤出别的会降低战斗力比：点红圈里的" + tutName(c.unit) + "。"];
        },
        done: function (c) {
          return (
            !battle ||
            (!battle.attackingUnits.some(function (a) {
              return a.id === c.unit.id;
            }) &&
              battle.oddsColumn >= c.odds)
          );
        },
      },
      {
        do: ["Press <b>⊕</b> to add the battle to this turn's list.", "按 <b>⊕</b>，把这场战斗列入本回合战斗。"],
        why: ["Announce all the battles first; they are rolled one by one afterwards.", "先宣布本回合全部战斗，然后逐场掷骰结算。"],
        els: function () {
          const b = document.getElementById("add_battle_button");
          return b ? [b.parentNode] : [];
        },
        done: function () {
          const id = tutMem().def;
          return battles.some(function (b) {
            return b.defendingUnit.id === id;
          });
        },
      },
      {
        enter: function (c) {
          c.base = battles.length;
          const spare = tutUnit(tutMem().spare),
            list = tutTargets();
          // a target next to the unit kept back first
          c.list = spare && tutOn(spare)
            ? list.slice().sort(function (a, b) {
                return tutNextTo(b.def, spare) - tutNextTo(a.def, spare);
              })
            : list;
          c.spare = spare && tutOn(spare) && list.some(function (t) {
            return tutNextTo(t.def, spare);
          }) ? spare : null;
        },
        skip: function (c) {
          return !c.list.length;
        },
        do: ["Announce one more: click an enemy unit in a red ring.", "再宣布一场：点红圈里的一支敌军。"],
        why: function (c) {
          return soviet && tutForestTarget(c.list)
            ? ["A German corps in a forest: attack it with a ski army, and there is no shift.", "森林里的德军：用带滑雪营的集团军打，战斗力比不左移。"]
            : c.spare
              ? ["The " + tutName(c.spare) + " you kept back can fight this one.", "刚撤出的" + tutName(c.spare) + "可以打这一场。"]
              : ["Pick high odds: at 1:1 half the rolls fail; from 3:1 every roll hurts the defender.", "挑战斗力比高的：1:1 时一半掷骰不是没战果就是攻方受挫；3:1 以上每一骰都打得动守方。"];
        },
        rings: function (c) {
          return c.list.slice(0, 3).map(function (t) {
            return tutHexOf(t.def);
          });
        },
        done: function (c) {
          return battles.length > c.base;
        },
      },
      {
        do: function () {
          return tutGoDo("announce", ["Announce more if you wish; then tick <b>No more battle to announce</b>.", "还想打就接着宣布；宣布完毕勾<b>不再宣布战斗</b>。"]);
        },
        why: function () {
          return tutGoArrow("announce") ? ["The battles are then rolled one by one.", "然后逐场掷骰结算。"] : ["Each unit fights once a turn.", "每支部队每回合只参加一场战斗。"];
        },
        els: function () {
          return tutGoEls("announce");
        },
      },
    ],
  };
}
// the second line of the odds: why they are what they are
function tutOddsWhy(soviet) {
  const def = battle.defendingUnit,
    f = def.fatigue || 0,
    lv = fatigueLevel(def),
    mods = (battle.modifiers || []).slice(),
    // (the water obstacles of the full map: narrow (river), wide, a dam crossing, an inundated sector; b4m.js, computeBattleOdds)
    NAMES = {
      forest: ["in a forest", "在森林里"],
      fortification: ["in a fortified line", "在筑垒地带里"],
      major: ["in a major city", "在大城市里"],
      river: ["across a narrow water obstacle from every attacker", "全部隔窄水障碍进攻"],
      wide: ["across a wide water obstacle from every attacker", "全部隔宽水障碍进攻"],
      dam: ["behind a dam crossing", "在坝上通道对岸"],
      flood: ["behind an inundated sector", "在淹没地段对岸"],
    };
  if (isRouted(def)) return ["It is <b>routed</b>: it defends at half strength and has no zone of control.", "它已<b>溃散</b>：防守按一半算，也没有控制区。"];
  if (soviet && lv >= 3) return ["It is <b>spent</b>: it defends at half strength, and if it retreats it is routed.", "它已<b>力竭</b>：防守按一半算；一撤退就被击溃。"];
  if (soviet && lv >= 2)
    return unitSupplyStatus(def) && !unitSupplyStatus(def).ok
      ? ["Fatigue " + f + " and cut off: it defends in full; at the start of its turn it gains 3 more, and at 12 it is spent and defends at half.", "它疲劳 " + f + "、已被切断：防守照旧；德方回合开始时再 +3，到 12 就力竭，防守减半。"]
      : ["Fatigue " + f + ": it <b>defends in full</b>, only its attack is halved; it is weakened in defence only when spent at 12.", "它疲劳 " + f + "：<b>防守照旧</b>，只有进攻减半；到 12 点力竭才削弱防守。"];
  if (mods.length || battle.moscowDefence) {
    const m = mods.filter(function (k) {
        return NAMES[k];
      }),
      cols = (null != battle.modifierColumns ? battle.modifierColumns : mods.length) + (battle.moscowDefence || 0);
    return [
      "The defender " + (m.length ? m.map((k) => NAMES[k][0]).join(" and ") : "holds Moscow") + ": " + cols + " column" + (cols > 1 ? "s" : "") + " <b>left</b> on the table.",
      "守方" + (m.length ? m.map((k) => NAMES[k][1]).join("、") : "守莫斯科") + "：战果表<b>左移 " + cols + " 栏</b>。",
    ];
  }
  if (!tutMem().spare && battle.attackingUnits.length > 1) {
    const w = tutBestWithoutOne();
    if (w < battle.oddsColumn)
      return w < 0
        ? [
            "None can be spared: without any one of them the odds fall below 1:2 and there is no attack. To leave a unit out, click it.",
            "每一支都不能少：撤出任何一支，战斗力比就不到 1:2，打不成；不想让哪支参战，点它就撤出。",
          ]
        : [
            "None can be spared: without any one of them the odds fall to " + CRT_COLUMNS[w] + ". To leave a unit out, click it.",
            "每一支都不能少：撤出任何一支，战斗力比就降到 " + CRT_COLUMNS[w] + "；不想让哪支参战，点它就撤出。",
          ];
  }
  // a German attack: the offensive power of the turn (the stocks laid in for Typhoon: the turns before 9 October 1941)
  if (battle.offensivePower && 1 !== battle.offensivePower)
    return [
      "Odds = attack " + offensivePowerText() + " (the German offensive power of this turn) ÷ defence; take the column it reaches, at most 6:1.",
      "战斗力比 = 进攻力 " + offensivePowerText() + "（本回合德军攻势力）÷ 防守力，取不超过它的那一栏，最高 6:1。",
    ];
  return ["Odds = attack ÷ defence; take the column it reaches, at most 6:1. The further right, the better the result.", "战斗力比 = 进攻力 ÷ 防守力，取不超过它的那一栏，最高 6:1。越往右，战果越好。"];
}
// the odds of the battle being announced without one of its attackers: its column (CRT_COLUMNS), -1 below 1:2
function tutOddsOf(def, atk) {
  if (!atk.length) return -1;
  const keep = battle;
  battle = { attackingUnits: atk, defendingUnit: def };
  computeBattleOdds();
  const r = battle.oddsColumn;
  battle = keep;
  return r;
}
function tutBestWithoutOne() {
  const b = battle;
  return Math.max.apply(
    null,
    [-1].concat(
      b.attackingUnits.map(function (u) {
        return tutOddsOf(
          b.defendingUnit,
          b.attackingUnits.filter(function (a) {
            return a.id !== u.id;
          })
        );
      })
    )
  );
}
// an attacker the battle can do without: the odds stay as they are without it (an exhausted one first for the Russians,
// else the strongest, to be used elsewhere)
function tutSpare(soviet) {
  const b = battle;
  if (!b || b.attackingUnits.length < 2) return null;
  const odds = b.oddsColumn,
    c = b.attackingUnits
      .filter(function (u) {
        return (
          tutOddsOf(
            b.defendingUnit,
            b.attackingUnits.filter(function (a) {
              return a.id !== u.id;
            })
          ) >= odds
        );
      })
      .map(function (u) {
        const v = tutUnit(u.id) || u;
        return { u: v, tired: !!soviet && fatigueLevel(v) >= 2, s: "full" === v.strength ? v.combatFull : v.combatReduced };
      })
      .sort(function (a, b) {
        return b.tired - a.tired || b.s - a.s;
      });
  return c[0] || null;
}
function tutResolveLesson(at) {
  return {
    title: ["Resolving the battles", "战斗结算"],
    from: at,
    to: at,
    learned: [
      ["The table: the column is the odds, the row the die; the higher the roll, the better for the attacker.", "战果表：列是战斗力比，行是骰点；骰点越大，对攻方越好。"],
      ["You choose where the defender retreats, and who advances.", "撤到哪一格、谁推进，由你来选。"],
      ["Advancing costs no movement; into a town, it takes the town.", "推进不耗移动力，进城就占城。"],
    ],
    kb: "6.4",
    steps: [
      {
        ctx: tutResolveContext,
        do: function () {
          return tutShown("next_step_combat")
            ? ["All rolled. Press <b>To Movement Phase</b>.", "全部结算完毕。按<b>进入移动阶段</b>。"]
            : tutNextBattle()
              ? ["Press <b>Next</b> for the next battle.", "按<b>下一场</b>，结算下一场战斗。"]
              : ["Wait for this battle to finish.", "等这一场结算完。"];
        },
        why: function () {
          return tutShown("next_step_combat")
            ? "german" === TUTORIALS[tut.scen].side
              ? ["Now drive through the gaps you opened.", "移动阶段：从打开的突破口向纵深发展。"]
              : ["Then the movement: the pursuit.", "接下来是移动：追击。"]
            : ["Battles are rolled in the order announced.", "战斗按宣布的先后逐场结算。"];
        },
        els: function () {
          return tutShown("next_step_combat") ? tutEls("#next_step_combat") : tutNextBattle() ? [tutNextBattle()] : [];
        },
      },
    ],
  };
}
// what the game asks for now in the resolution of a battle: the first battle (the die, the table and its result), the
// result, then what to do about it; each kind is explained once in a game
function tutResolveContext() {
  const act = document.querySelector(".table_battle div.battle_result_action"),
    t = act ? act.textContent : "",
    r = battleResult;
  if (!currentBattle || !r || !document.querySelector(".table_battle div.battle_result")) return [];
  const german = "german" === TUTORIALS[tut.scen].side,
    where = { x: initialDefendingUnitPosition.x, y: initialDefendingUnitPosition.y },
    near = grid.get(where) ? [where] : [],
    atk = currentBattle.attackingUnits
      .filter(tutOn)
      .sort(function (a, b) {
        // who should advance: the motorised corps for the Germans, the cavalry and the ski armies for the Russians
        const k = function (u) {
          return german ? ("tank" === u.type ? 1 : 0) : "cavalry" === u.type || u.ski ? 1 : 0;
        };
        return k(b) - k(a);
      })
      .map(tutHexOf),
    out = [];
  if (!tut.seen.dice) out.push(tutDiceCard(r, near));
  else {
    const res = tutResultCard(r);
    res && ((res.near = near), out.push(res));
  }
  // a town back in Russian hands by the battle (its garrison destroyed or driven out)
  const h = grid.get(where);
  !german &&
    h &&
    h.city &&
    "none" !== h.city &&
    "soviet" === h.control &&
    "german" === currentBattle.defendingUnit.army &&
    out.push({
      key: "liberated",
      ack: !0,
      near: near,
      do: ["<b>" + (CITY_NAMES[where.x + "," + where.y] || "The town") + " is retaken</b>: its German garrison is gone, so the town is ours at once.", "<b>" + tutCityZh(h) + "收复</b>：城里的德军被消灭或赶走，城市立即回到我军手里。"],
      why: ["It earns a replacement step next turn; a unit moving in also loses 4 fatigue.", "下回合多 1 级补充兵员；部队开进城还能疲劳 −4。"],
    });
  if (/retreat|撤退到/i.test(t)) {
    const opts = "undefined" !== typeof singleValidRetreat ? singleValidRetreat : [];
    out.push({
      key: "retreat",
      near: near,
      do: ["Choose where the defender <b>retreats</b>: click a lit hex" + (opts.length > 1 ? " in a red ring" : "") + ".", "选守方<b>撤到哪一格</b>：点一个" + (opts.length > 1 ? "红圈里的" : "") + "亮格。"],
      why: ["Where several retreats are equally good, you choose: push it out of the gap, or into your ring.", "几条退路一样好时由你选：挑让它让开突破口、或退进你包围圈的那格。"],
      rings: opts.length > 1
        ? opts.map(function (o) {
            return { x: o.x, y: o.y };
          })
        : null,
    });
  } else if (/advance|推进/i.test(t)) {
    if (!tutAdvanced()) {
      const town = h && h.city && "none" !== h.city && h.control !== currentBattle.attackingUnits[0].army;
      out.push({
        key: "advance",
        near: near,
        do: ["<b>Advance</b>: click an attacker to take the empty hex, or press Next.", "<b>推进</b>：点一支进攻部队，进占空出的格子；不推进就按“下一场”。"],
        why: german
          ? ["Advancing costs no movement: push a motorised corps in, and it drives on from here in the movement phase" + (town ? "; it is a town: advancing into it takes it." : "."), "推进不耗移动力：推摩托化军，移动阶段它从这里继续突进" + (town ? "；这是城市：推进进去就夺取它。" : "。")]
          : ["Advancing costs no movement: push the cavalry or a ski army in, and it pursues from here in the movement phase" + (town ? "; it is a town: advancing into it retakes it." : "."), "推进不耗移动力：推骑兵或滑雪集团军，移动阶段从这里继续追击" + (town ? "；这是城市：推进进去就收复它。" : "。")],
        rings: atk,
        els: function () {
          return tutEls(".table_battle div.next_battle_button");
        },
      });
    }
  } else if (/match|抵消|impacted|受影响/i.test(t))
    out.push({
      key: "loss",
      near: near,
      do: ["Choose the <b>attacker</b> that takes the loss.", "选一支<b>进攻部队</b>承受损失。"],
      why: german
        ? ["Pick a full-strength infantry corps: it only turns over; a reduced unit would be destroyed, and the motorised corps are needed for the drive.", "挑满编的步兵军：只翻到减员面；减员的再损失就被消灭，摩托化军留着突进。"]
        : ["Pick a full-strength army: it only turns over; a reduced unit would be destroyed.", "挑满编的集团军：只翻到减员面；减员的再损失就被消灭。"],
      // (full-map talk 20) only the attackers that can still take the loss (an exchange may need more than one, and a
      // unit that has taken its share no longer counts), the one the slip advises first: full strength, then infantry
      rings: currentBattle.attackingUnits
        .filter(function (u) {
          return tutOn(u) && !u.matchedLoss;
        })
        .sort(function (a, b) {
          const k = function (u) {
            return ("full" === u.strength ? 0 : 2) + ("infantry" === u.type ? 0 : 1);
          };
          return k(a) - k(b);
        })
        .map(tutHexOf),
    });
  return out;
}
// the first battle: the die, the table and the result, on one slip
function tutDiceCard(r, near) {
  const img = document.querySelector(".table_battle img.die_roll"),
    m = img && /(\d)\.png/.exec(img.getAttribute("src") || ""),
    die = m ? +m[1] : 0,
    odds = oddsName(currentBattle),
    cell = die ? document.querySelector(".table_battle_odds td.crt_hit") : null,
    shown = cell ? cell.textContent.trim().replace("*", "") : r,
    NAME = {
      DE: ["DE: the defender is destroyed", "DE：守方被消灭"],
      DRL: ["DRL: the defender loses a step and retreats 2 hexes", "DRL：守方损失 1 级并后撤 2 格"],
      DR: ["DR: the defender retreats 1 hex", "DR：守方后撤 1 格"],
      EX: ["EX: an exchange (the defender loses a step and holds its hex; you give up attackers too)", "EX：交换（守方损失 1 级、原地不退，你也要拿进攻部队抵消）"],
      AL: ["AL: the attack fails (an attacker of your choice loses a step)", "AL：进攻失利（你选一支进攻部队损失 1 级）"],
      NE: ["NE: no effect", "NE：没有战果"],
    }[r] || [r, r],
    star = currentBattle.rout ? [" The star: if it retreats, it is routed as well.", "带 *：它一撤退就同时被击溃。"] : ["", ""];
  return {
    key: "dice",
    also: "r_" + r,
    ack: !0,
    near: near,
    do:
      shown !== r
        ? ["You rolled <b>" + die + "</b>: the table says " + shown + ", but the garrison of Moscow does not retreat: <b>" + NAME[0] + "</b>.", "掷出 <b>" + die + "</b>：表上是 " + shown + "，莫斯科守军寸步不退，改为 <b>" + NAME[1] + "</b>。"]
        : ["You rolled <b>" + die + "</b>: column " + odds + ", row " + die + ", result <b>" + NAME[0] + "</b>." + star[0], "掷出 <b>" + die + "</b>：" + odds + " 栏第 " + die + " 行，战果 <b>" + NAME[1] + "</b>。" + star[1]],
    why: ["The table: the column is the odds, the row the die; the circled cell is the result.", "战果表：列是战斗力比，行是骰点，圈出的交叉格就是战果。"],
    els: function () {
      return tutEls(".table_battle img.die_roll", ".table_battle_odds");
    },
  };
}
// an attacking unit already stands where the defender stood
function tutAdvanced() {
  return (
    !!currentBattle &&
    currentBattle.attackingUnits.some(function (u) {
      return tutOn(u) && tutSame(u.position, initialDefendingUnitPosition);
    })
  );
}
function tutResultCard(r) {
  const standFast = "german" === (currentBattle && currentBattle.defendingUnit.army) && currentTurn.turn >= HALT_ORDER_TURN && "elastic" !== decisions.haltOrder,
    res = {
      DE: ["<b>DE</b>: the defender is destroyed.", "<b>DE</b>：守方被消灭。", "Its hex is free to advance into.", "格子空出来，可以推进。"],
      DRL: ["<b>DRL</b>: the defender loses a step and retreats 2 hexes.", "<b>DRL</b>：守方损失 1 级，再后撤 2 格。", "A reduced defender is destroyed.", "已经减员的守方就被消灭。"],
      DR: standFast
        ? ["<b>DR</b>: the defender retreats 1 hex.", "<b>DR</b>：守方后撤 1 格。", "From turn 9 a full-strength German garrison of a town stands fast and loses a step instead, unless it is spent or routed.", "从第 9 回合起，城里的满编德军死守不撤，改为损失 1 级；力竭或溃散的不能死守。"]
        : ["<b>DR</b>: the defender retreats 1 hex.", "<b>DR</b>：守方后撤 1 格。", "A full-strength defender of a major city (Tula, Smolensk) stays and loses a step instead, unless it is spent or routed.", "满编守方在大城市（图拉、斯摩棱斯克）里不撤，改为损失 1 级；力竭或溃散的不能坚守。"],
      EX: ["<b>EX</b>: the defender loses a step and holds its hex.", "<b>EX</b> 交换：守方损失 1 级，原地不退。", "You give up attackers too, at least the strength of its reduced side; you advance only if it is destroyed.", "你也要挑进攻部队承受损失，至少抵消守方减员一面的战斗力；守方没被消灭就不能推进。"],
      AL: ["<b>AL</b>: an attacker of your choice loses a step.", "<b>AL</b> 进攻失利：选一支进攻部队损失 1 级。", "It comes on low rolls, at 3:2 and below.", "只在 3:2 及以下掷出小点时出现。"],
      NE: ["<b>NE</b>: no effect.", "<b>NE</b>：没有战果。", "It comes only at 2:1 and below.", "只在 2:1 及以下出现。"],
    }[r];
  return res
    ? {
        key: "r_" + r,
        ack: !0,
        do: [res[0], res[1]],
        why: [res[2], res[3]],
        els: function () {
          return tutEls(".table_battle div.battle_result");
        },
      }
    : null;
}

// ---- small readers
// the hexes a selected unit can go to (the game's lit hexes), as plain {x, y}
function tutAvailable() {
  return available.map(function (h) {
    return { x: h.x, y: h.y };
  });
}
// the towns by their id (js/mapdata.js), held by army
function tutCityIds() {
  return Object.keys(B4M_MAP.cities).filter(function (id) {
    return !!CITY_POS[id] && !!cityHex(id);
  });
}
function tutCityRings(ids) {
  return ids
    .filter(function (id) {
      return !!CITY_POS[id];
    })
    .map(function (id) {
      return { x: CITY_POS[id].x, y: CITY_POS[id].y };
    });
}
function tutCityZh(h) {
  const id = tutCityIds().find(function (k) {
    return CITY_POS[k].x === h.x && CITY_POS[k].y === h.y;
  });
  return id ? B4M_MAP.cities[id].name.zh : "城市";
}
function tutTownsHeldBy(army) {
  return tutCityIds()
    .map(cityHex)
    .filter(function (h) {
      return h.control === army;
    })
    .map(function (h) {
      return { x: h.x, y: h.y };
    });
}
// the towns held by holder nearest to the units of near
function tutNearestTowns(holder, near, n) {
  const us = tutUnitsOf(near).map(function (u) {
    return Hex(grid.get(u.position));
  });
  return tutTownsHeldBy(holder)
    .map(function (h) {
      const x = Hex(grid.get(h));
      return { x: h.x, y: h.y, d: Math.min.apply(null, [99].concat(us.map((u) => x.distance(u)))) };
    })
    .sort(function (a, b) {
      return a.d - b.d;
    })
    .slice(0, n)
    .map(function (h) {
      return { x: h.x, y: h.y };
    });
}
// among hexes, the empty towns the enemy (holder) holds
function tutTownsIn(hexes, holder) {
  const towns = tutTownsHeldBy(holder);
  return hexes.filter(function (h) {
    return (
      !lookupUnit(grid.get(h)) &&
      towns.some(function (t) {
        return tutSame(t, h);
      })
    );
  });
}
// the enemy towns the units of army not moved yet can reach in this phase (cached until a unit moves)
function tutReachableCities(army, n, c) {
  const k = hasMoved.length + ":" + tutPos();
  if (c && c.citiesKey === k) return c.citiesList;
  const foe = "german" === army ? "soviet" : "german",
    out = [];
  if (tutTownsHeldBy(foe).length)
    for (const u of tutUnitsOf(army)) {
      if (tutMoved(u)) continue;
      for (const t of tutTownsIn(tutDestinations(u), foe)) out.some((o) => tutSame(o, t)) || out.push({ x: t.x, y: t.y });
    }
  c && ((c.citiesKey = k), (c.citiesList = out.slice(0, n)));
  return out.slice(0, n);
}
// a hex next to an enemy unit of own
function tutNextToEnemy(h, own) {
  const x = h && grid.get(h);
  return (
    !!x &&
    grid.neighborsOf(x).some(function (n) {
      const e = n && lookupUnit(n);
      return !!e && e.army !== own;
    })
  );
}
function tutNextTo(a, b) {
  return !!a && !!b && !!a.position && !!b.position && 1 === Hex(grid.get(a.position)).distance(Hex(grid.get(b.position)));
}
// the units of army cut off from their map edge, those completely surrounded first
function tutCutOff(army) {
  return tutUnitsOf(army)
    .map(function (u) {
      return { u: u, s: unitSupplyStatus(u) };
    })
    .filter(function (x) {
      return x.s && !x.s.ok;
    })
    .sort(function (a, b) {
      return !!b.s.ringed - !!a.s.ringed;
    })
    .map(function (x) {
      return x.u;
    });
}
// the Soviet units inside the ring the Germans can attack: completely surrounded first, then cut off
function tutInRing() {
  return tutCutOff("soviet").filter(function (u) {
    return tutNextToEnemy(tutHexOf(u), "soviet");
  });
}
// the destinations of a motorised corps in the special movement, and of a unit moving by rail
function tutPanzerDestinations(u) {
  return getValidPanzerDestinations(Hex(grid.get(u.position)), u.army, u.movement).filter(function (d) {
    const o = lookupUnit(grid.get(d));
    return !(o && o.army === u.army);
  });
}
function tutRailDestinations(u) {
  return getValidRailDestinations(Hex(grid.get(u.position)), u.army, u.movement).filter(function (d) {
    const o = lookupUnit(grid.get(d));
    return !(o && o.army === u.army);
  });
}
// set-up: the panzer group of a motorised corps, the free black crosses next to the Russians (where the corps can attack
// at once), the nearest of them to where the order sent its group in
function tutGroupOf(u) {
  return u
    ? TUT_GROUPS.find(function (g) {
        return g.units.indexOf(u.id) >= 0;
      }) || null
    : null;
}
function tutFrontCrosses() {
  const e = tutEmptyCrosses(),
    f = e.filter(function (h) {
      return tutNextToEnemy(h, "german");
    });
  return f.length ? f : e;
}
function tutKm(h, ll) {
  const x = grid.get(h);
  if (!x || null == x.lat || !ll) return 0;
  return Math.hypot((x.lon - ll[1]) * Math.cos((x.lat * Math.PI) / 180), x.lat - ll[0]);
}
function tutGroupCrosses(g, n) {
  const ll = g && "undefined" !== typeof BRIEF_PLACES ? BRIEF_PLACES[g.place] : null,
    cs = tutFrontCrosses();
  return (ll
    ? cs.slice().sort(function (a, b) {
        return tutKm(a, ll) - tutKm(b, ll);
      })
    : cs
  ).slice(0, n);
}
// (a unit that arrives later in the scenario has no position yet and is not set up: Higher Command XXXIV, turn 2)
function tutToSetUp(u) {
  return "german" === u.army && !u.position && !u.absent && !(arrivalTurnOf(u.id) > 0);
}
function tutNextToPlace() {
  return b4mUnits.find(tutToSetUp) || null;
}
// "Set up the rest as ordered": each motorised corps to the nearest free front-line cross of its group, then the rest
function tutDeployAsOrdered() {
  for (const u of b4mUnits.filter((x) => tutToSetUp(x) && tutGroupOf(x))) {
    const h = tutGroupCrosses(tutGroupOf(u), 1)[0];
    h && handleStep0(h, u);
  }
  for (const u of b4mUnits.filter(tutToSetUp)) {
    const h = tutEmptyCrosses()[0];
    h && handleStep0(h, u);
  }
  for (const h of tutEmptyCrosses()) handleStep0(h);
}
// the Russian army that faces a German unit in a forest
function tutFacesForest(h) {
  const x = h && grid.get(h);
  return (
    !!x &&
    grid.neighborsOf(x).some(function (n) {
      const e = n && lookupUnit(n);
      return !!e && "german" === e.army && forestHex(n);
    })
  );
}
// the number the panel gives for the step the game is in (replacement steps, ski battalions or bands left)
function tutStageCount() {
  const e = document.getElementById("step_replacement_count"),
    m = e && /(\d+)/.exec(e.textContent || "");
  return m ? +m[1] : 0;
}
// a full-strength unit in supply to rest: next to the enemy, the most tired first
function tutRestCandidate(army) {
  return (
    tutUnitsOf(army)
      .filter(function (u) {
        return "full" === u.strength && (u.fatigue || 0) > 0 && isInCommunication(grid.get(u.position), army);
      })
      .sort(function (a, b) {
        return tutNextToEnemy(tutHexOf(b), army) - tutNextToEnemy(tutHexOf(a), army) || (b.fatigue || 0) - (a.fatigue || 0);
      })[0] || null
  );
}
// partisans: the hexes from which a band can reach the most (and the most tired) Germans within 2 hexes; railways with the
// most Germans within 2 hexes
function tutGermansWithin(h, d) {
  const x = Hex(grid.get(h));
  return tutUnitsOf("german").filter(function (u) {
    return x.distance(Hex(grid.get(u.position))) <= d;
  });
}
function tutRaidSpots(hexes) {
  const score = function (h) {
    const g = tutGermansWithin(h, 2);
    return g.length * 100 + Math.max.apply(null, [0].concat(g.map((u) => u.fatigue || 0)));
  };
  return hexes.slice().sort(function (a, b) {
    return score(b) - score(a);
  });
}
function tutRailSpots(hexes) {
  return hexes.slice().sort(function (a, b) {
    return tutGermansWithin(b, 2).length - tutGermansWithin(a, 2).length;
  });
}
// the band whose orders the panel asks for ("Partisan band at 0109 ..."; the game keeps it to itself)
function tutActingBand() {
  if (!tutStage("actions")) return null;
  const tip = (document.getElementById("step_replacement_tip") || {}).textContent || "",
    m = /(\d{2})(\d{2})/.exec(tip);
  if (!m) return null;
  const x = +m[1] - 1,
    y = +m[2] - 1;
  return (
    partisans.find(function (b) {
      return b.x === x && b.y === y;
    }) || null
  );
}
function tutCanRaid(b) {
  return !!b && !b.acted && tutGermansWithin(b, 2).length > 0;
}
function tutRaidBands() {
  return partisans.filter(tutCanRaid);
}
// the German unit to raid among the lit targets: one the raid leaves spent (12) and the Russians can attack, else the most tired
function tutRaidTarget(c) {
  if (c.target && tutOn(c.target.u)) return c.target;
  const band = tutActingBand(),
    s = band ? band.strength || 1 : 1,
    ts = tutLit()
      .map(function (h) {
        return lookupUnit(grid.get(h));
      })
      .filter(function (u) {
        return !!u && "german" === u.army;
      })
      .map(function (u) {
        const f = u.fatigue || 0;
        return { u: tutUnit(u.id) || u, from: f, to: Math.min(FATIGUE.max, f + 2 * s), hit: tutNextToEnemy(tutHexOf(u), "german") };
      })
      .sort(function (a, b) {
        return (b.to >= FATIGUE.max && b.hit) - (a.to >= FATIGUE.max && a.hit) || b.to - a.to;
      });
  return ts.length ? (c.target = ts[0]) : null;
}
// Hitler's stand-fast order holds the German garrisons this turn
function tutStandFast() {
  return currentTurn.turn >= HALT_ORDER_TURN && "elastic" !== decisions.haltOrder;
}
// the hexes the game has lit for the player (its highlights canvas), whatever rule lit them: the tutorial points at
// them without knowing the rule
function tutLit() {
  const cv = document.getElementById("hex_highlights");
  if (!cv) return [];
  const k = cv.width / (cv.offsetWidth || cv.width),
    g = cv.getContext("2d"),
    out = [];
  for (const h of b4mGrid) {
    const p = hexCenterPx(grid.get(h)),
      q = hexCornersPx(grid.get(h))[0],
      r = Math.hypot(q.x - p.x, q.y - p.y) * 0.5;
    // the centre may hold a counter's shadow; look a little off it as well
    const pts = [[p.x, p.y], [p.x - r, p.y], [p.x + r, p.y]];
    if (
      pts.some(function (t) {
        return g.getImageData(Math.round(t[0] * k), Math.round(t[1] * k), 1, 1).data[3] > 20;
      })
    )
      out.push({ x: h.x, y: h.y });
  }
  return out;
}
// the arrows of the panel the player presses to go on (in the computer's turn too)
function tutArrows() {
  const b = tutNextBattle();
  return b
    ? [b]
    : tutEls.apply(
        null,
        ["next_step_reinforcement", "next_step_replacement", "next_step_special_movement", "next_step_resolve_battles", "next_step_combat", "next_step_movement", "next_step_final"].filter(tutShown).map(function (id) {
          return "#" + id;
        })
      ).slice(0, 1);
}
function tutNextBattle() {
  const b = document.querySelector(".table_battle div.next_battle_button");
  return b && tutShown(b) ? b : null;
}
function tutCrosses() {
  return b4mGrid.filter(function (h) {
    return h.germanStart;
  });
}
function tutEmptyCrosses() {
  return tutCrosses()
    .filter(function (h) {
      return !lookupUnit(grid.get(h));
    })
    .map(function (h) {
      return { x: h.x, y: h.y };
    });
}
function tutPlaced() {
  return tutCrosses().length - tutEmptyCrosses().length;
}
function tutLastPlaced() {
  const us = tutUnitsOf("german");
  return us.length ? us[us.length - 1] : null;
}
function tutUnit(id) {
  return (
    b4mUnits.find(function (u) {
      return u.id === id;
    }) || null
  );
}
function tutMoved(u) {
  return hasMoved.some(function (m) {
    return m.id === u.id;
  });
}
function tutReduced(army) {
  return tutUnitsOf(army).filter(function (u) {
    return "reduced" === u.strength;
  }).length;
}
function tutSki() {
  return b4mUnits.filter(function (u) {
    return u.ski;
  }).length;
}
// the armies that may take a ski battalion, the most useful first: next to a German corps in a forest, then next to any
function tutSkiCandidates() {
  const score = function (u) {
    let v = 0;
    for (const n of grid.neighborsOf(grid.get(u.position))) {
      const e = n && lookupUnit(n);
      e && "german" === e.army && (v = Math.max(v, forestHex(n) ? 2 : 1));
    }
    return v;
  };
  return tutUnitsOf("soviet")
    .filter(function (u) {
      return "infantry" === u.type && !u.ski && isInCommunication(grid.get(u.position), "soviet");
    })
    .sort(function (a, b) {
      return score(b) - score(a);
    })
    .map(tutHexOf);
}
// the step of the Russian reinforcements the game is in (its panel says it)
function tutStage(s) {
  if ("replacement" !== currentTurn.phase || "reinforcement" !== currentTurn.subphase) return !1;
  const c = document.getElementById("step_replacement_count"),
    t = c ? c.textContent : "";
  return "actions" === s ? !!document.querySelector(".partisan_actions") : "ski" === s ? /Ski|滑雪/.test(t) : /band|游击/.test(t) && !document.querySelector(".partisan_actions");
}
function tutActionButton(id) {
  const a = PARTISAN_ACTIONS.find(function (x) {
    return x.id === id;
  });
  if (!a) return null;
  return (
    Array.from(document.querySelectorAll(".partisan_action")).find(function (e) {
      return e.textContent === a.label || e.textContent === (ZH_WORDS[a.label] || "");
    }) || null
  );
}
function tutActed() {
  return partisans.filter(function (b) {
    return b.acted;
  }).length;
}
// the Russian units that may move by rail now: on a railway, not moved yet, with somewhere to go
function tutOnRail() {
  return tutUnitsOf("soviet").filter(function (u) {
    const h = grid.get(u.position);
    return h.rail && h.rail.length > 0 && !tutMoved(u) && getValidRailDestinations(h, "soviet", u.movement).length > 0;
  });
}
function tutForestTarget(list) {
  return list.some(function (t) {
    return forestHex(grid.get(t.def.position));
  });
}
function tutPendingCell(sel) {
  const ts = document.querySelectorAll("#dashboard_combat table.table_battle");
  return ts.length ? ts[ts.length - 1].querySelector(sel) : null;
}
// lesson memory (the unit picked in one step and moved in the next)
function tutMem() {
  return tutRun.mem || (tutRun.mem = {});
}

// ---- the "Set up the rest as ordered" button of the set-up lesson: the motorised corps to their groups' sectors, the
// infantry on the other crosses, as clicks on them would (tutDeployAsOrdered)
function tutAutoButton(show) {
  let b = document.getElementById("tut_autodeploy");
  if (!show) return void (b && b.remove());
  if (b) return;
  const panel = document.getElementById("step_0");
  if (!panel) return;
  b = document.createElement("div");
  b.id = "tut_autodeploy";
  b.className = "tut_btn st_typed";
  b.textContent = L("Set up the rest as ordered", "按命令布置其余部队");
  b.addEventListener("click", function (e) {
    e.stopPropagation();
    tutDeployAsOrdered();
  });
  panel.insertBefore(b, document.getElementById("next_step_0"));
}

// ---- the state, saved with the game
function tutSave() {
  try {
    localStorage.setItem("b4mTutorial", JSON.stringify(tut));
  } catch (e) {}
}
function tutLoad() {
  try {
    tut = JSON.parse(localStorage.getItem("b4mTutorial") || "null");
  } catch (e) {
    tut = null;
  }
}
function tutStart(scen, on) {
  tut = { on: !!on && !!TUTORIALS[scen], scen: scen, lesson: 0, step: 0, seen: {}, started: {}, summary: null, done: !1 };
  tutRun = Object.assign(tutRun, { key: "", entered: !1, ctx: {}, errors: 0, mem: {} });
  tutSave();
}
function tutMapSig() {
  return TUT_FORMAT + ":" + b4mGrid.length;
}
function tutLessonSaves() {
  try {
    const s = JSON.parse(localStorage.getItem("b4mTutLessons") || "{}");
    return s.sig === tutMapSig() ? s : { sig: tutMapSig() };
  } catch (e) {
    return { sig: tutMapSig() };
  }
}
// the game as it was when a lesson began: the save the game wrote at the start of that phase
function tutKeepLesson(i) {
  const L0 = TUTORIALS[tut.scen].lessons,
    save = localStorage.getItem("b4mSave");
  // only a lesson that begins with its phase (the save is of that moment; the aim before it changes nothing in the game),
  // and not one where the computer plays
  if (!save || L0[i].noReplay || (i > 0 && L0[i - 1].from === L0[i].from && !L0[i - 1].intro)) return;
  const s = tutLessonSaves();
  s[tut.scen] = s[tut.scen] || {};
  s[tut.scen][i] = save;
  try {
    localStorage.setItem("b4mTutLessons", JSON.stringify(s));
  } catch (e) {}
}
// back to the beginning of a lesson: its save becomes the game's, and the page opens it again
function tutReplay(scen, i) {
  const s = tutLessonSaves()[scen];
  if (!s || !s[i]) return;
  localStorage.setItem("b4mSave", s[i]);
  const keepSeen = tut && tut.scen === scen ? tut.seen : {};
  tutStart(scen, !0);
  tut.lesson = i;
  tut.seen = keepSeen;
  tutSave();
  try {
    sessionStorage.setItem("b4mTutResume", "1");
    localStorage.setItem("b4mStart", localStorage.getItem("b4mStart") || new Date().toISOString());
  } catch (e) {}
  location.reload();
}

// ---- the slip and the pencil
function tutView() {
  if (tutRun.view) return tutRun.view;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "tut_pencil";
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<defs><marker id="tut_ar" markerWidth="12" markerHeight="12" refX="9" refY="6" orient="auto"><path d="M0 1 L10 6 L0 11" fill="none" stroke="#b0302a" stroke-width="2.4"/></marker>' +
    '<marker id="tut_ab" markerWidth="12" markerHeight="12" refX="9" refY="6" orient="auto"><path d="M0 1 L10 6 L0 11" fill="none" stroke="#2b3a7a" stroke-width="2.2"/></marker></defs><g></g>';
  const card = document.createElement("div");
  card.id = "tut_card";
  card.className = "st_paper";
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-live", "polite");
  card.addEventListener("click", tutCardClick);
  document.body.appendChild(svg);
  document.body.appendChild(card);
  return (tutRun.view = { svg: svg, g: svg.querySelector("g"), card: card });
}
function tutHide() {
  const v = tutRun.view;
  v && ((v.card.style.display = "none"), (v.g.innerHTML = ""));
  tutFrame([]);
  tutRun.shown = null;
}
// a pencil line round a point, with a small wobble
function tutWobble(cx, cy, rx, ry, seed) {
  let d = "";
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2.15 + seed,
      r = 1 + 0.04 * Math.sin(i * 1.7 + seed * 3);
    d += (i ? "L" : "M") + (cx + Math.cos(a) * rx * r).toFixed(1) + " " + (cy + Math.sin(a) * ry * r).toFixed(1);
  }
  return d;
}
// a hex of the map on the screen
function tutScreen(h) {
  const c = document.getElementById("counters_highlights"),
    r = c.getBoundingClientRect(),
    k = r.width / (c.offsetWidth || r.width || 1), // the canvases are drawn at the pixel ratio of the screen, the map is not
    hx = grid.get(h),
    p = hexCenterPx(hx),
    q = hexCornersPx(hx)[0];
  return { x: r.left + p.x * k, y: r.top + p.y * k, r: Math.hypot(q.x - p.x, q.y - p.y) * k };
}
function tutFrame(els) {
  for (const e of document.querySelectorAll(".tut_frame")) els.indexOf(e) < 0 && e.classList.remove("tut_frame");
  for (const e of els) e.classList.add("tut_frame");
}
function tutCardHtml(s, c, lesson, li, si, n) {
  const T = TUTORIALS[tut.scen],
    zh = isZh(),
    canReplay = !!(tutLessonSaves()[tut.scen] || {})[li],
    no = tutLessonNo(tut.scen, li),
    head =
      '<div class="tut_head st_typed"><span>' + T.head + " · " + L("Tutorial", "教程") + "</span><span>" + (no ? L("Lesson " + no + " ", "第 " + no + " 课 ") : "") + tutText(lesson.title) + (n > 1 ? L(" · step " + si, " · 第 " + si + " 步") : "") + "</span></div>",
    clip = '<svg class="tut_clip" width="22" height="54" aria-hidden="true"><path d="M6 46 V8 a5 5 0 0 1 10 0 V40 a3 3 0 0 1 -6 0 V12" fill="none" stroke="#6d6a66" stroke-width="2.2"/></svg>',
    why = tutRun.wrong ? '<span class="tut_wrong">' + tutRun.wrong + "</span>" : tutText(s.why, c),
    ops =
      '<div class="tut_ops st_typed">' +
      (s.ack ? '<button type="button" class="tut_ok" data-tut="ok">' + L("Got it", "知道了") + "</button>" : "") +
      '<button type="button" data-tut="hint">' + L("Hint", "提 示") + "</button>" +
      (canReplay ? '<button type="button" data-tut="again">' + L("Restart lesson", "重来本课") + "</button>" : "") +
      '<button type="button" data-tut="skip">' + L("Skip lesson", "跳过本课") + "</button>" +
      '<button type="button" class="tut_x" data-tut="quit">' + L("Quit tutorial ×", "退出教程 ×") + "</button></div>";
  return clip + head + '<div class="tut_do st_zh">' + tutText(s.do, c) + '</div><div class="tut_why st_zh">' + why + "</div>" + ops + (zh ? "" : "");
}
function tutSummaryHtml(li) {
  const T = TUTORIALS[tut.scen],
    les = T.lessons[li],
    kb = les.kb || "";
  return (
    '<svg class="tut_clip" width="22" height="54" aria-hidden="true"><path d="M6 46 V8 a5 5 0 0 1 10 0 V40 a3 3 0 0 1 -6 0 V12" fill="none" stroke="#6d6a66" stroke-width="2.2"/></svg>' +
    '<div class="tut_head st_typed"><span>' + T.head + " · " + L("Tutorial", "教程") + "</span><span>" + L("Lesson " + tutLessonNo(tut.scen, li) + " done", "第 " + tutLessonNo(tut.scen, li) + " 课 完成") + "</span></div>" +
    '<div class="tut_do st_zh">' + tutText(les.title) + '<span class="tut_stamp st_hand">' + L("done", "已学会") + "</span></div>" +
    '<ul class="tut_list st_zh">' + les.learned.filter(Boolean).map(function (t) {
      return "<li>" + tutText(t) + "</li>";
    }).join("") + "</ul>" +
    (kb ? '<div class="tut_why st_zh">' + L("The rules: knowledge base ", "细则：知识库 ") + '<a href="' + tutKbHref(les.kb) + '" target="_blank" rel="noopener">' + kb + "</a></div>" : "") +
    '<div class="tut_ops st_typed"><button type="button" class="tut_ok" data-tut="go">' + L("Continue", "继 续") + '</button><button type="button" class="tut_x" data-tut="quit">' + L("Quit tutorial ×", "退出教程 ×") + "</button></div>"
  );
}
function tutEndHtml() {
  const T = TUTORIALS[tut.scen];
  return (
    '<svg class="tut_clip" width="22" height="54" aria-hidden="true"><path d="M6 46 V8 a5 5 0 0 1 10 0 V40 a3 3 0 0 1 -6 0 V12" fill="none" stroke="#6d6a66" stroke-width="2.2"/></svg>' +
    '<div class="tut_head st_typed"><span>' + T.head + " · " + L("Tutorial", "教程") + "</span><span>" + L("The end", "完") + "</span></div>" +
    '<div class="tut_do st_zh">' + L("Tutorial complete", "教程完成") + '<span class="tut_stamp st_hand">' + L("done", "已学会") + "</span></div>" +
    '<ul class="tut_list st_zh">' + T.end.map(function (t) {
      return "<li>" + tutText(t) + "</li>";
    }).join("") + "</ul>" +
    '<div class="tut_ops st_typed"><button type="button" class="tut_ok" data-tut="close">' + L("Close", "关 闭") + "</button></div>"
  );
}
// the section of the knowledge base, in the language of the reader (its sections carry their number as their id)
function tutKbHref(kb) {
  const ch = String(kb).split(".")[0],
    file = {
      2: "02-map-units",
      3: "03-sequence",
      4: "04-zoc",
      5: "05-movement",
      6: "06-combat",
      7: "07-supply-fatigue",
      9: "09-special-units",
      12: "12-replacements",
      14: "14-victory",
    }[ch],
    dir = "kb/" + (isZh() ? "zh" : "en") + "/";
  return file ? dir + file + ".html" + (String(kb).indexOf(".") > 0 ? "#" + kb : "") : dir + "index.html";
}
function tutCardClick(e) {
  const b = e.target.closest("[data-tut]");
  if (!b) return;
  e.stopPropagation();
  const w = b.getAttribute("data-tut");
  "ok" === w
    ? tutAck()
    : "hint" === w
      ? tutHint()
      : "again" === w
        ? tutReplay(tut.scen, tut.lesson)
        : "skip" === w
          ? tutSkipLesson()
          : "quit" === w
            ? ((tut.on = !1), tutSave(), tutHide())
            : "go" === w
              ? ((tut.summary = null), tutSave(), tutTick())
              : "close" === w && ((tut.on = !1), (tut.done = !0), tutSave(), tutHide());
}
function tutAck() {
  const s = tutRun.shown;
  if (!s) return;
  // a card of the battle seen (and the result it also explained), or a reading step done
  s.key ? ((tut.seen[s.key] = 1), s.also && (tut.seen[s.also] = 1), tutSave()) : (tutRun.ctx.acked = !0);
  tutTick();
}
// the number a lesson shows: the aim before lesson 1 has none
function tutLessonNo(scen, li) {
  const ls = TUTORIALS[scen].lessons;
  return ls[0] && ls[0].intro ? li : li + 1;
}
function tutHint() {
  const v = tutRun.view,
    s = tutRun.shown;
  if (!s) return;
  s.rings && s.rings.length && scrollToHex(grid.get(s.rings[0]));
  s.els && s.els.length && s.els[0].scrollIntoView({ block: "nearest" });
  v && (v.svg.classList.remove("tut_flash"), void v.svg.offsetWidth, v.svg.classList.add("tut_flash"));
  for (const e of s.els || []) e.classList.remove("tut_flash"), void e.offsetWidth, e.classList.add("tut_flash");
}
function tutSkipLesson() {
  tut.summary = null;
  tut.lesson++;
  tut.step = 0;
  tutRun.key = "";
  tutSave();
  tutTick();
}
function tutWrong() {
  const v = tutRun.view;
  tutRun.errors++;
  tutPing();
  // what this step says to a wrong click; else the name of the unit in the one red ring
  const s = tutRun.shown || {},
    one = s.rings && 1 === s.rings.length ? lookupUnit(grid.get(s.rings[0])) : null;
  tutRun.wrong = s.wrong
    ? tutText(s.wrong, tutRun.ctx)
    : one
      ? L("First click the " + tutName(one) + " in the red ring.", "先点红圈里的" + tutName(one) + "。")
      : L("First click what the red pencil marks.", "先点红铅笔圈出的地方。");
  tutRun.card = "";
  v && (v.card.classList.remove("tut_shake"), void v.card.offsetWidth, v.card.classList.add("tut_shake"));
  tutTick();
  tutRun.errors >= 3 && ((tutRun.errors = 0), tutHint());
}

// ---- drawing a step: the slip near the target, the rings, the arrow from the slip to the target
function tutDraw(html, rings, blue, els, near) {
  const v = tutView(),
    W = window.innerWidth,
    H = window.innerHeight,
    narrow = W < 800;
  html !== tutRun.card && ((v.card.innerHTML = html), (tutRun.card = html));
  v.card.style.display = "block";
  v.svg.setAttribute("width", W);
  v.svg.setAttribute("height", H);
  tutFrame(els);
  const R = rings.map(tutScreen),
    B = blue.map(tutScreen),
    // the slip stands by the first ring, else by the hex it is about (the battle), else by the first framed button
    A = R.length ? R : (near || []).map(tutScreen);
  let g = "";
  B.forEach(function (p, i) {
    g += '<path d="' + tutWobble(p.x, p.y, p.r * 0.86, p.r * 0.78, 0.8 + i) + '" fill="none" stroke="#2b3a7a" stroke-width="2.4" stroke-dasharray="7 5" opacity="0.85"/>';
  });
  R.length &&
    B.length &&
    B.forEach(function (p) {
      const t = R[0],
        dx = t.x - p.x,
        dy = t.y - p.y,
        d = Math.hypot(dx, dy) || 1;
      g += '<path d="M' + (p.x + (dx / d) * p.r * 0.8).toFixed(1) + " " + (p.y + (dy / d) * p.r * 0.8).toFixed(1) + " L " + (t.x - (dx / d) * t.r * 1.05).toFixed(1) + " " + (t.y - (dy / d) * t.r * 1.05).toFixed(1) + '" fill="none" stroke="#2b3a7a" stroke-width="2.2" marker-end="url(#tut_ab)"/>';
    });
  R.forEach(function (p, i) {
    g += '<path d="' + tutWobble(p.x, p.y, p.r * 1.02, p.r * 0.94, 0.3 + i * 1.3) + '" fill="none" stroke="#b0302a" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>';
    g += '<path d="' + tutWobble(p.x + 1, p.y - 1, p.r * 1.12, p.r * 1.03, 1.9 + i) + '" fill="none" stroke="#b0302a" stroke-width="1.6" opacity="0.6"/>';
  });
  // where the slip goes: beside the first ring, or left of the first framed button, or at the bottom left
  const cw = Math.min(narrow ? W - 16 : 380, W - 16),
    ch = v.card.offsetHeight || 170,
    hud = Array.from(document.querySelectorAll(".hud")).find(function (e) {
      return e.getClientRects().length > 0;
    }),
    hr = hud ? hud.getBoundingClientRect() : null;
  let x, y, tx, ty;
  v.card.style.width = cw + "px";
  if (narrow) ((x = 8), (y = H - ch - 8));
  else if (A.length) {
    const p = A[0];
    tx = p.x;
    ty = p.y;
    x = p.x + p.r * 1.6 + 30;
    const right = hr && p.y + 80 > hr.top && p.y - 80 < hr.bottom ? hr.left - 12 : W - 12;
    x + cw > right && (x = p.x - p.r * 1.6 - 30 - cw);
    y = p.y - 40;
  } else if (els.length) {
    const r = els[0].getBoundingClientRect();
    tx = r.left;
    ty = r.top + r.height / 2;
    x = Math.min(r.left, hr ? hr.left : r.left) - cw - 40;
    y = r.top - 30;
    x < 8 && ((x = Math.max(8, r.left - 20)), (y = r.bottom + 30), (tx = r.left + r.width / 2), (ty = r.bottom));
  } else ((x = 24), (y = H - ch - 24));
  x = Math.max(8, Math.min(x, W - cw - 8));
  y = Math.max(46, Math.min(y, H - ch - 8));
  v.card.style.left = x + "px";
  v.card.style.top = y + "px";
  // the red arrow from the slip
  if (null != tx && !narrow) {
    const sx = tx > x + cw / 2 ? x + cw - 6 : x + 6,
      sy = Math.max(y + 20, Math.min(ty, y + ch - 20)),
      ex = tx > sx ? tx - (A.length ? A[0].r * 1.15 : 4) : tx + (A.length ? A[0].r * 1.15 : 4),
      mx = (sx + ex) / 2;
    g += '<path d="M' + sx.toFixed(1) + " " + sy.toFixed(1) + " C " + mx.toFixed(1) + " " + (sy + 8).toFixed(1) + " " + mx.toFixed(1) + " " + (ty - 6).toFixed(1) + " " + ex.toFixed(1) + " " + ty.toFixed(1) + '" fill="none" stroke="#b0302a" stroke-width="2.6" marker-end="url(#tut_ar)"/>';
  }
  v.g.innerHTML = g;
}

// ---- the heart: every quarter of a second, the step the game is at
// a game just started from the inventory: its briefing comes a moment later (startScenario), and the slip waits for it
// rather than showing for that moment under it
function tutBriefingDue() {
  if (!tutRun.briefDue) return !1;
  if (document.getElementById("scenario_briefing")) return (tutRun.briefDue = 0), !1;
  return Date.now() < tutRun.briefDue || ((tutRun.briefDue = 0), !1);
}
function tutBlocked() {
  return (
    tutBriefingDue() ||
    !!document.getElementById("scenario_briefing") ||
    !!document.getElementById("splash_title") ||
    tutShown("decision_overlay") ||
    tutShown("sweep_choice") ||
    tutShown("help_content") ||
    tutShown("achievements_panel") ||
    tutShown("closing_scene") ||
    !!document.querySelector(".dispatch:not(.tut_none)") && Array.from(document.querySelectorAll(".dispatch")).some(tutShown)
  );
}
function tutTick() {
  tutReopenButtons();
  if (!tut || !tut.on || tut.done || tut.scen !== scenarioId || !TUTORIALS[tut.scen] || tutPos() < 0) return void tutHide();
  if (tutBlocked()) return void tutHide();
  const T = TUTORIALS[tut.scen],
    p = tutPos();
  // a lesson finished: its summary, until "Continue"
  if (null != tut.summary) return void (tutRun.shown = { summary: !0 }, tutDraw(tutSummaryHtml(tut.summary), [], [], []), tutExit());
  if (99999 === p) return void (tutRun.shown = { end: !0 }, tutDraw(tutEndHtml(), [], [], []), tutExit());
  // the lessons the game has gone past
  for (; tut.lesson < T.lessons.length && T.lessons[tut.lesson].to < p; ) {
    const was = tut.started[tut.lesson] && !T.lessons[tut.lesson].noSummary;
    T.lessons[tut.lesson].intro && (tut.seen.intro = 1);
    tutLeaveStep();
    tut.lesson++;
    tut.step = 0;
    if (was) return void ((tut.summary = tut.lesson - 1), tutSave(), tutTick());
  }
  if (tut.lesson >= T.lessons.length) return void tutHide();
  const les = T.lessons[tut.lesson];
  // a lesson sharing its phase with the one before waits for its own moment (the partisans act after the reinforcements)
  if (p < les.from || (les.when && !tut.started[tut.lesson] && !les.when())) return void tutHide();
  if (!tut.started[tut.lesson]) ((tut.started[tut.lesson] = 1), tutKeepLesson(tut.lesson), (tutRun.mem = {}), tutSave());
  // the step: skip the ones that do not apply, pass the ones done
  for (;;) {
    const s = les.steps[tut.step];
    if (!s)
      return void (
        les.intro && (tut.seen.intro = 1),
        (tut.summary = les.noSummary ? null : tut.lesson),
        tut.lesson++,
        (tut.step = 0),
        tutLeaveStep(),
        tutSave(),
        tutTick()
      );
    const at = s.at || [les.from, les.to];
    if (p > at[1]) {
      tutLeaveStep();
      tut.step++;
      continue;
    }
    if (p < at[0]) return void tutHide();
    // a step waiting for its moment within the phase (the partisans act after the new bands are placed); one whose
    // moment has passed with its work done goes on
    if (s.when && !s.when()) {
      let gone = !1;
      try {
        gone = !s.ack && !!s.done && !!s.done(tutRun.key === tut.scen + ":" + tut.lesson + ":" + tut.step ? tutRun.ctx : {});
      } catch (e) {}
      if (!gone) return void tutHide();
      tutLeaveStep();
      tut.step++;
      continue;
    }
    const key = tut.scen + ":" + tut.lesson + ":" + tut.step;
    if (tutRun.key !== key) {
      tutRun.key = key;
      tutRun.ctx = {};
      tutRun.errors = 0;
      tutRun.wrong = "";
      tutRun.card = "";
      if (s.skip && !s.enter && s.skip(tutRun.ctx)) {
        tut.step++;
        tutRun.key = "";
        continue;
      }
      try {
        s.enter && s.enter(tutRun.ctx);
      } catch (e) {
        console.log("tutorial step", key, e);
      }
      if (s.skip && s.skip(tutRun.ctx)) {
        tutLeaveStep();
        tut.step++;
        continue;
      }
      tutSave();
    }
    const c = tutRun.ctx;
    let finished = !1;
    try {
      finished = s.ack ? !!c.acked : s.done ? !!s.done(c) : !1;
    } catch (e) {
      finished = !0;
    }
    if (finished) {
      tutLeaveStep();
      tut.step++;
      tutSave();
      continue;
    }
    // a step that needs its unit selected first goes back to the click that selected it when the selection is dropped
    const back = tut.step - (s.backSteps || 1);
    if (s.back && s.back(c) && back >= 0 && les.steps[back].gate) {
      tutLeaveStep();
      tut.step = back;
      continue;
    }
    if (tutAiTurn() && !s.watch) return void tutHide();
    tutShow(s, c, les, tut.lesson, tut.step, les.steps.length);
    return;
  }
}
function tutLeaveStep() {
  const T = TUTORIALS[tut.scen],
    les = T && T.lessons[tut.lesson],
    s = les && les.steps[tut.step];
  s && s.exit && s.exit(tutRun.ctx);
  tutRun.key = "";
  tutRun.wrong = "";
}
function tutExit() {
  tutRun.gate = null;
}
function tutPing() {}
function tutShow(s, c, les, li, si, n) {
  // a step that explains what the game asks for at this moment (the resolution of a battle): the first card not seen
  // yet; a card that needs no "Got it" counts as seen once the player has done what it asked
  let v = s;
  if (s.ctx) {
    const xs = s.ctx(),
      x = xs.find(function (k) {
        return !tut.seen[k.key];
      });
    tutRun.lastCtx && (!x || x.key !== tutRun.lastCtx) && !tutRun.lastAck && ((tut.seen[tutRun.lastCtx] = 1), tutSave());
    tutRun.lastCtx = x ? x.key : "";
    tutRun.lastAck = !!x && !!x.ack;
    v = x || { do: s.do, why: s.why, els: s.els, rings: xs.length && !tutAdvanced() ? xs[xs.length - 1].rings : null, near: xs.length ? xs[0].near : null };
  }
  // the steps shown in this lesson, counted (the ones skipped are not)
  (tutRun.noLesson !== li || tutRun.noScen !== tut.scen) && ((tutRun.noLesson = li), (tutRun.noScen = tut.scen), (tutRun.no = 0), (tutRun.noKey = ""));
  tutRun.noKey !== tutRun.key && ((tutRun.noKey = tutRun.key), tutRun.no++);
  const val = function (f) {
      return "function" === typeof f ? f(c) || [] : f || [];
    },
    rings = val(v.rings).filter(function (h) {
      return h && grid.get(h);
    }),
    blue = val(v.blueRings).filter(function (h) {
      return h && grid.get(h);
    }),
    els = val(v.els),
    near = val(v.near).filter(function (h) {
      return h && grid.get(h);
    });
  tutRun.shown = { key: v.key, also: v.also, rings: rings, els: els, ack: !!v.ack, wrong: v.wrong };
  tutRun.gate = s.gate && !s.ctx ? (s.gateHexes ? s.gateHexes(c) : rings) : null;
  tutDraw(tutCardHtml(v, c, les, li, tutRun.no, n), rings, blue, els, near);
}
// clicks: while a step waits for a hex, only that hex reaches the game
function tutClick(e) {
  if (!tut || !tut.on || !tutRun.gate || !tutRun.shown) return;
  if (e.target.closest && e.target.closest(TUT_ALWAYS_OPEN)) return;
  if ("counters_highlights" !== e.target.id) return;
  const h = pickHex(e);
  if (
    h &&
    tutRun.gate.some(function (g) {
      return tutSame(g, h);
    })
  )
    return void (tutRun.wrong && ((tutRun.wrong = ""), (tutRun.card = "")));
  e.stopImmediatePropagation();
  e.preventDefault();
  tutWrong();
}

// ---- the inventory of the file: a tick box under each introductory scenario, and the lessons already learned
function tutMenu() {
  const cards = document.getElementById("scenario_cards");
  if (!cards) return;
  for (const scen of Object.keys(TUTORIALS)) {
    const go = cards.querySelector('.scen_go[data-scen="' + scen + '"][data-mode="ai"]');
    if (!go || go.parentNode.querySelector(".tut_pick")) continue;
    let off = !1;
    try {
      off = "1" === localStorage.getItem("b4mTutOff_" + scen);
    } catch (e) {}
    const box = document.createElement("div"),
      saves = tutLessonSaves()[scen] || {},
      learned = Object.keys(saves)
        .map(Number)
        .sort(function (a, b) {
          return a - b;
        });
    box.className = "tut_pick";
    box.innerHTML =
      '<label class="st_typed"><input type="checkbox" class="tut_toggle" data-scen="' + scen + '"' + (off ? "" : " checked") + "> " + L("With the tutorial (recommended)", "带教程（推荐）") + "</label>" +
      (learned.length
        ? '<div class="tut_lessons st_typed">' + L("Play a lesson again: ", "重玩学过的课：") +
          learned.map(function (i) {
            return '<button type="button" class="tut_lesson" data-scen="' + scen + '" data-lesson="' + i + '" title="' + tutText(TUTORIALS[scen].lessons[i].title) + '">' + tutLessonNo(scen, i) + "</button>";
          }).join("") + "</div>"
        : "");
    go.parentNode.appendChild(box);
  }
}
// the help (the question mark) can open the tutorial again, in an introductory scenario against the computer, at the
// lesson of the phase the game is in
function tutCanReopen() {
  const T = TUTORIALS[scenarioId],
    p = tutPos();
  return !!T && "" !== playAIAs && playAIAs !== T.side && p >= 0 && p < 99999 && (!tut || tut.scen !== scenarioId || !tut.on || tut.done);
}
function tutReopenButtons() {
  const show = tutCanReopen();
  for (const b of document.querySelectorAll(".tut_reopen")) b.style.display = show ? "" : "none";
  for (const n of document.querySelectorAll(".tut_reopen_none")) n.style.display = show ? "none" : "";
}
function tutReopen() {
  if (!tutCanReopen()) return;
  tut && tut.scen === scenarioId ? ((tut.on = !0), (tut.done = !1)) : tutStart(scenarioId, !0);
  tutAfterLoad();
  tutRun.key = "";
  tutSave();
  document.getElementById("help_content").style.display = "none";
  tutTick();
}
function tutMenuClick(e) {
  const t = e.target;
  if (!t.closest) return;
  if (t.closest(".tut_reopen")) return void (e.preventDefault(), e.stopPropagation(), tutReopen());
  const tog = t.closest(".tut_toggle");
  if (tog) {
    try {
      tog.checked ? localStorage.removeItem("b4mTutOff_" + tog.getAttribute("data-scen")) : localStorage.setItem("b4mTutOff_" + tog.getAttribute("data-scen"), "1");
    } catch (x) {}
    return;
  }
  const les = t.closest(".tut_lesson");
  if (les) return void (e.stopPropagation(), tutReplay(les.getAttribute("data-scen"), +les.getAttribute("data-lesson")));
  const go = t.closest(".scen_go");
  if (go) {
    const scen = go.getAttribute("data-scen"),
      box = document.querySelector('.tut_toggle[data-scen="' + scen + '"]'),
      on = "ai" === go.getAttribute("data-mode") && !!TUTORIALS[scen] && (!box || box.checked);
    tutStart(scen, on);
    // the briefing of the scenario opens a moment after the game (at most 3 seconds is waited for it)
    tutRun.briefDue = on && "undefined" !== typeof SCENARIO_PAPERS && SCENARIO_PAPERS[scen] && SCENARIO_PAPERS[scen].brief ? Date.now() + 3e3 : 0;
    // with the tutorial, the help does not open by itself in the first game
    if (on)
      try {
        localStorage.getItem("b4mStart") || localStorage.setItem("b4mStart", new Date().toISOString());
      } catch (x) {}
  }
}

// A save opened (Continue, Undo, a lesson again) starts its phase from the beginning: the tutorial goes back to the first
// lesson of that phase, at its first step
function tutAfterLoad() {
  if (!tut || !tut.on || tut.scen !== scenarioId || !TUTORIALS[tut.scen]) return;
  const p = tutPos(),
    ls = TUTORIALS[tut.scen].lessons,
    // the aim before lesson 1 is not read twice
    i = ls.findIndex(function (l) {
      return l.from <= p && p <= l.to && !(l.intro && tut.seen.intro);
    });
  if (i < 0) return;
  tutLeaveStep();
  tut.lesson = i;
  tut.step = 0;
  tut.summary = null;
  for (const k of Object.keys(tut.started)) +k >= i && delete tut.started[k];
  tutRun.mem = {};
  tutSave();
}

// ---- start
(function () {
  tutLoad();
  if ("function" === typeof continueFromSave) {
    const load = continueFromSave;
    continueFromSave = function () {
      const r = load.apply(this, arguments);
      tutAfterLoad();
      return r;
    };
  }
  window.addEventListener("click", tutClick, !0);
  document.addEventListener("click", tutMenuClick, !0);
  window.addEventListener("scroll", function () {
    tutRun.shown && tutTick();
  }, { passive: !0 });
  window.addEventListener("resize", function () {
    tutRun.shown && tutTick();
  });
  const watchMenu = function () {
    const cards = document.getElementById("scenario_cards");
    cards && (tutMenu(), new MutationObserver(tutMenu).observe(cards, { childList: !0 }));
  };
  "loading" === document.readyState ? document.addEventListener("DOMContentLoaded", watchMenu) : watchMenu();
  tutRun.timer = setInterval(tutTick, 250);
  // back to the beginning of a lesson: the page was opened again on its save
  let resume = !1;
  try {
    resume = "1" === sessionStorage.getItem("b4mTutResume");
    resume && sessionStorage.removeItem("b4mTutResume");
  } catch (e) {}
  resume &&
    window.addEventListener("load", function () {
      setTimeout(function () {
        "function" === typeof continueGame && localStorage.getItem("b4mSave") && continueGame();
      }, 300);
    });
})();
