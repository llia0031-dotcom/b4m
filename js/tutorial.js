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

const TUT_FORMAT = 1; // the lesson saves of an older format are not offered again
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
// the points of the towns, as the map data gives them: "Moscow 5, Tula and Smolensk 3, any other town 1"
function tutPointsText() {
  const by = {};
  for (const id of Object.keys(B4M_MAP.cities)) {
    const c = B4M_MAP.cities[id],
      v = c.vp || 1;
    v > 1 && (by[v] = by[v] || []).push(c.name);
  }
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
// the points the Russians held at the end of the scenario in 1941 (the grade of the result is measured against them)
function tutHistoricalPoints() {
  return historicalSovietVP(LAST_TURN);
}
function tutFigures(u) {
  return ("full" === u.strength ? u.combatFull : u.combatReduced) + "-" + u.movement;
}
// the battle the active side could announce against an enemy unit now (the rules of combatAnnouncePhase), with its odds
function tutTry(def) {
  const own = currentTurn.army,
    h = grid.get(def.position),
    nb = grid.neighborsOf(h),
    atk = [];
  for (let i = 0; i < nb.length; i++) {
    const u = lookupUnit(nb[i]);
    u && u.army === own && !tutInBattles(u) && fatigueLevel(u) < 3 && ((u.attackFrom = toNeighborsDirections[i]), atk.push(u));
  }
  if (!atk.length) return null;
  const keep = battle;
  battle = { attackingUnits: atk, defendingUnit: def };
  computeBattleOdds();
  const r = { def: def, atk: atk, odds: battle.battleOdds || 0 };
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
function tutClosestTo(hexes, to, n) {
  return hexes
    .slice()
    .sort(function (a, b) {
      return Hex(a).distance(Hex(to)) - Hex(b).distance(Hex(to));
    })
    .slice(0, n);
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

// ---- the lessons. A step: do (the order, one line), why (one line), rings (the target, red pencil), blue (the units
// taking part), els (the buttons to press, framed), gate (true: only a click on a ring, or on gateHexes, reaches the
// map), ack (a reading step: done when "Got it" is pressed), done(ctx), skip(ctx), enter(ctx), ctx (a step that says what
// the game asks for now, once for each kind), watch (shown in the computer's turn too)
const TUT_KB = function (zh, en) {
  return [en, zh];
};
const TUTORIALS = {
  typhoon: {
    side: "german",
    head: "MERKBLATT",
    lessons: [
      {
        title: ["Setting up", "部署"],
        from: 100,
        to: 100,
        learned: [
          ["The black crosses are the start line of 2 October.", "黑十字格是 10 月 2 日的出发阵地。"],
          ["12-6 on a counter: combat strength 12, movement 6.", "算子上的 12-6：战斗力 12，移动力 6。"],
          ["Placed one wrong? Click it to pick it up again.", "放错了就点它，拿起来重放。"],
        ],
        kb: "3.8",
        steps: [
          {
            enter: function (c) {
              c.base = tutPlaced();
            },
            do: ["Click a <b>black cross</b> to set up your first corps.", "点一个<b>黑十字格</b>，放下第一个军。"],
            why: ["The black crosses are your start line.", "黑十字格就是出发阵地。"],
            rings: function () {
              return tutEmptyCrosses().slice(0, 1);
            },
            gate: !0,
            gateHexes: tutEmptyCrosses,
            done: function (c) {
              return tutPlaced() > c.base;
            },
          },
          {
            enter: function (c) {
              c.unit = tutLastPlaced();
            },
            ack: !0,
            do: function (c) {
              return c.unit
                ? ["This is the <b>" + tutName(c.unit) + "</b>: " + tutFigures(c.unit) + ".", "这是<b>" + tutName(c.unit) + "</b>：" + tutFigures(c.unit) + "。"]
                : ["The figures on a counter: strength and movement.", "算子上的数字：战斗力和移动力。"];
            },
            why: ["First figure: combat strength. Second: hexes it can move in a turn.", "前一个数是战斗力，后一个是每回合能走几格。"],
            rings: function (c) {
              return c.unit && tutOn(c.unit) ? [tutHexOf(c.unit)] : [];
            },
          },
          {
            enter: function (c) {
              c.base = tutPlaced();
            },
            do: ["Set up <b>two more</b> corps.", "再放<b>两个</b>军。"],
            why: ["Placed one wrong? Click it to pick it up again.", "放错了就点它，拿起来重放。"],
            rings: function () {
              return tutEmptyCrosses().slice(0, 2);
            },
            gate: !0,
            gateHexes: function () {
              return tutEmptyCrosses().concat(tutUnitsOf("german").map(tutHexOf));
            },
            done: function (c) {
              return tutPlaced() >= Math.min(c.base + 2, tutCrosses().length);
            },
          },
          {
            enter: function () {
              tutAutoButton(!0);
            },
            exit: function () {
              tutAutoButton(!1);
            },
            do: ["Press <b>Set up the rest</b>.", "按<b>其余自动布置</b>。"],
            why: ["The other corps go on the free crosses.", "其余的军放到空着的黑十字上。"],
            els: function () {
              return tutEls("#tut_autodeploy");
            },
            done: function () {
              return 0 === tutEmptyCrosses().length;
            },
          },
          {
            do: ["Press <b>To Combat Phase</b>.", "按<b>进入战斗阶段</b>。"],
            why: ["In this game you fight first, then move.", "这个游戏先打仗，后移动。"],
            els: function () {
              return tutEls("#next_step_0_button");
            },
          },
        ],
      },
      tutAnnounceLesson(),
      tutResolveLesson(106),
      {
        title: ["Movement", "移动"],
        from: 107,
        to: 107,
        learned: [
          ["The lit hexes are where a unit can go this turn.", "亮起的格子是部队这回合能到的地方。"],
          ["Entering an enemy zone of control stops the unit.", "进入敌方控制区就要停下。"],
          ["Undo starts the phase again.", "“撤销”让本阶段从头再来。"],
        ],
        kb: "5.1",
        steps: [
          {
            enter: function (c) {
              // the motorised corps that can drive deepest: the one whose best destination is nearest to Moscow
              const tanks = tutUnitsOf("german").filter(function (u) {
                return "tank" === u.type && !tutMoved(u);
              });
              let best = null,
                near = 1e9;
              for (const u of tanks) {
                const d = tutDestinations(u),
                  f = Math.min.apply(null, [1e9].concat(d.map(tutToMoscow)));
                f < near && ((near = f), (best = u));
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
            why: ["The hexes that light up are where it can go this turn.", "亮起的格子是它这回合能到的地方。"],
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
            do: ["Click a <b>lit hex</b> to drive into the gap.", "点一个<b>亮格</b>，把它开进缺口。"],
            why: function (c) {
              const m = c.unit ? c.unit.movement : 6;
              return ["A motorised corps moves " + m + " hexes: go deep.", "摩托化军能走 " + m + " 格，往纵深插。"];
            },
            rings: function (c) {
              return tutForward(c.unit, available, 3);
            },
            gate: !0,
            gateHexes: function () {
              return available.map(function (h) {
                return { x: h.x, y: h.y };
              });
            },
            done: function (c) {
              return !!c.unit && tutMoved(c.unit);
            },
            back: function () {
              return !hexSelected;
            },
          },
          {
            enter: function (c) {
              // the Soviet army nearest to the corps just moved (where the player looks), else the middle one from west to east
              const s = tutUnitsOf("soviet").sort(function (a, b) {
                  return tutLon(a.position) - tutLon(b.position);
                }),
                m = tutUnit(tutMem().mover),
                near = m && tutOn(m)
                  ? s.slice().sort(function (a, b) {
                      return Hex(grid.get(a.position)).distance(Hex(grid.get(m.position))) - Hex(grid.get(b.position)).distance(Hex(grid.get(m.position)));
                    })[0]
                  : null;
              c.unit = near || s[Math.floor(s.length / 2)] || s[0];
            },
            skip: function (c) {
              return !c.unit;
            },
            ack: !0,
            do: ["Round each Soviet army: its <b>zone of control</b>.", "每个苏军集团军周围 6 格是它的<b>控制区</b>。"],
            why: ["A unit entering it must stop there.", "部队开进去就必须停下。"],
            rings: function (c) {
              return [tutHexOf(c.unit)];
            },
            blueRings: function (c) {
              return tutRing(c.unit);
            },
          },
          {
            do: ["Move the others yourself. Then tick <b>No more movement required</b> and press the arrow.", "其他部队自己走。走完勾<b>不再移动</b>，再按箭头。"],
            why: ["A wrong move? Undo starts the phase again.", "走错了按“撤销”，本阶段从头来。"],
            els: function () {
              return tutEls(tutShown("next_step_movement") ? "#next_step_movement" : "#skip_movement");
            },
          },
        ],
      },
      {
        title: ["The Soviet turn", "苏军回合"],
        noReplay: !0,
        from: 150,
        to: 199,
        learned: [
          ["The computer plays the Russians.", "电脑替苏军走。"],
          ["Its attacks are rolled like yours.", "它的进攻也照样掷骰。"],
        ],
        kb: "3.2",
        steps: [
          {
            watch: !0,
            do: ["The computer plays the <b>Soviet turn</b>. Watch.", "电脑替苏军走<b>苏军回合</b>。你看着就行。"],
            why: ["When an arrow appears in the panel, press it to go on.", "面板出现箭头按钮时，点它往下走。"],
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
          ["The Germans get 1 replacement step a turn.", "德军每回合 1 级补充兵员。"],
          ["Special movement: only the motorised corps move.", "特殊移动：只有摩托化军能动。"],
          ["Cut off from its map edge, a unit gains 3 fatigue a turn.", "断了交通线的部队每回合疲劳 +3。"],
        ],
        kb: "5.3",
        steps: [
          {
            at: [203, 203],
            enter: function (c) {
              c.base = tutReduced("german");
            },
            skip: function () {
              return 0 === tutReduced("german");
            },
            do: ["Click a <b>lit reduced corps</b> to restore it.", "点一个亮着的<b>减员军</b>，把它补成满编。"],
            why: ["The Germans get 1 step a turn.", "德军每回合只有 1 级补充兵员。"],
            rings: function () {
              return tutUnitsOf("german")
                .filter(function (u) {
                  return "reduced" === u.strength && isInCommunication(grid.get(u.position), "german");
                })
                .map(tutHexOf)
                .slice(0, 3);
            },
            done: function (c) {
              return tutReduced("german") < c.base;
            },
          },
          {
            at: [203, 203],
            do: ["Press <b>To Special Movement Phase</b>.", "按<b>进入特殊移动阶段</b>。"],
            why: ["Steps not spent are lost.", "没用完的补充兵员作废。"],
            els: tutArrows,
          },
          {
            at: [204, 204],
            enter: function (c) {
              c.tanks = tutUnitsOf("german").filter(function (u) {
                return "tank" === u.type && !tutMoved(u);
              });
            },
            skip: function (c) {
              return !c.tanks.length;
            },
            do: ["Only the <b>motorised corps</b> move now. Click one.", "现在只有<b>摩托化军</b>能动。点一个。"],
            why: ["This is the special movement phase.", "这是特殊移动阶段。"],
            rings: function (c) {
              return c.tanks.filter(function (u) {
                return !tutMoved(u);
              }).map(tutHexOf).slice(0, 4);
            },
            gate: !0,
            done: function (c) {
              const u = hexSelected && lookupUnit(grid.get(hexSelected));
              return !!u && "tank" === u.type && ((tutMem().mover = u.id), !0);
            },
          },
          {
            at: [204, 204],
            enter: function (c) {
              c.unit = tutUnit(tutMem().mover);
            },
            do: ["Drive it <b>behind</b> the Soviet armies.", "把它开到苏军<b>背后</b>。"],
            why: ["A unit cut off gains 3 fatigue a turn, 5 if surrounded.", "断了交通线的部队每回合疲劳 +3，被合围 +5。"],
            rings: function () {
              const a = available.map(function (h) {
                  return { x: h.x, y: h.y };
                }),
                b = tutBehind(a, "german");
              return tutDeepest(b.length ? b : a, "german", 3);
            },
            gate: !0,
            gateHexes: function () {
              return available.map(function (h) {
                return { x: h.x, y: h.y };
              });
            },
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
            why: ["It shows the Soviet units cut off.", "它标出哪些苏军被切断了。"],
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
            do: ["Move the other motorised corps yourself, then go on to combat.", "其余摩托化军自己走，然后进入战斗阶段。"],
            why: ["Tick the box in the panel, then press the arrow.", "先勾面板里的选项，再按箭头。"],
            els: function () {
              return tutEls(tutShown("next_step_special_movement") ? "#next_step_special_movement" : "#skip_special_movement");
            },
          },
        ],
      },
      {
        title: ["Closing the ring", "合拢包围圈"],
        from: 205,
        to: 99998,
        learned: [
          ["Attack the armies cut off first.", "先打被切断的苏军。"],
          ["The turn bar shows who holds the towns.", "回合栏能看城市归属和点数。"],
        ],
        kb: "14.1",
        steps: [
          {
            do: ["Announce and fight this turn's battles <b>yourself</b>.", "这一回合的战斗<b>自己</b>宣布、结算。"],
            why: ["Attack the armies cut off first.", "先打被切断的苏军。"],
            els: tutArrows,
            done: function () {
              return tutPos() >= 207;
            },
          },
          {
            do: ["Click the <b>turn bar</b> at the top.", "点上方的<b>回合栏</b>。"],
            why: ["It shows the towns each side holds and their points.", "它列出双方各占哪些城市、多少点。"],
            els: function () {
              return tutEls("#turn_info");
            },
            done: function () {
              return tutShown("turn_report");
            },
          },
          {
            ack: !0,
            // the grade: fewer Russian points than they held in 1941 at the end of the scenario is a German victory
            do: function () {
              const n = tutHistoricalPoints() - 1;
              return ["Leave the Russians <b>" + n + " points or fewer</b> when turn " + LAST_TURN + " ends, and you win.", "第 " + LAST_TURN + " 回合结束时苏军只剩 <b>" + n + " 点或更少</b>，你就赢。"];
            },
            why: tutPointsText,
            els: function () {
              return tutEls("#turn_info");
            },
          },
          {
            at: [205, 207],
            do: ["Make your last moves, then end your turn.", "走完最后的移动，结束你的回合。"],
            why: ["Then the Russians play their turn 2, and the result comes.", "然后苏军走第 2 回合，接着结算胜负。"],
            els: tutArrows,
            done: function () {
              return !1;
            },
          },
          {
            watch: !0,
            at: [250, 99998],
            do: ["The computer plays the last <b>Soviet turn</b>. Watch.", "电脑走最后的<b>苏军回合</b>。你看着就行。"],
            why: ["When it ends, the result comes.", "它走完就结算胜负。"],
            els: tutArrows,
            done: function () {
              return !1;
            },
          },
        ],
      },
    ],
    end: [
      ["You have learned set-up, combat, movement, the motorised drive and supply.", "你学会了部署、战斗、移动、摩托化军穿插和交通线。"],
      ["Next: «The counter-blow before Moscow» (the Russians, winter and fatigue), or the whole battle.", "下一步：打“莫斯科城下的反突击”（苏方，教冬季和疲劳），或者完整会战。"],
    ],
  },
  counter: {
    side: "soviet",
    head: "ПАМЯТКА",
    lessons: [
      {
        title: ["Ski battalions and partisans", "滑雪营和游击队"],
        from: 852,
        to: 852,
        learned: [
          ["Ski armies cross forests at 1 MP a hex in winter.", "滑雪集团军冬天穿林每格 1 点移动力。"],
          ["Attacking a forest with skis: no shift.", "带滑雪营进攻森林不左移。"],
          ["New bands go into the forests behind the German lines.", "新游击队放在德军后方的森林里。"],
        ],
        kb: "12.8",
        steps: [
          {
            enter: function (c) {
              c.base = tutSki();
            },
            skip: function () {
              return !tutStage("ski");
            },
            do: ["Click a <b>lit infantry army</b> to give it a ski battalion.", "点一个亮着的<b>步兵集团军</b>，给它加强滑雪营。"],
            why: ["In winter it crosses forests at 1 MP a hex.", "冬天穿林每格只要 1 点移动力。"],
            rings: function () {
              return tutSkiCandidates().slice(0, 1);
            },
            done: function (c) {
              return tutSki() > c.base;
            },
          },
          {
            skip: function () {
              return !tutStage("ski");
            },
            do: ["Give the <b>other battalions</b> out the same way.", "把<b>其余滑雪营</b>照样分出去。"],
            why: ["Attacking a forest, a ski army takes no shift.", "带滑雪营进攻森林，兵力比不左移。"],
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
            do: ["Click a <b>lit forest hex</b> to place a new band.", "点一个亮着的<b>森林格</b>，放下新游击队。"],
            why: ["Only behind the German lines, not next to a German unit.", "只能放在德军后方、不挨着德军的地方。"],
            rings: function (c) {
              return c.lit || (c.lit = tutLit().slice(0, 1));
            },
            done: function (c) {
              return partisans.length > c.base || !tutStage("partisans");
            },
          },
          {
            skip: function () {
              return !tutStage("partisans");
            },
            do: ["Place the <b>other band</b> too.", "把<b>另一支</b>也放下。"],
            why: ["A new band acts from the next turn on.", "新游击队下回合才行动。"],
            done: function () {
              return !tutStage("partisans");
            },
          },
        ],
      },
      {
        title: ["Partisan operations", "游击队行动"],
        from: 852,
        to: 852,
        when: function () {
          return tutStage("actions");
        },
        learned: [
          ["Each band acts once a turn.", "每支游击队每回合行动一次。"],
          ["A raid: +2 fatigue a strength point, and no rest next turn.", "伏击：每 1 点力量让德军疲劳 +2，下回合也不能恢复。"],
          ["Hover over an action to read what it does.", "鼠标停在行动上能看它的作用。"],
        ],
        kb: "9.5.4",
        steps: [
          {
            enter: function (c) {
              c.act = ["raid", "sabotage", "guide"].find(function (id) {
                const b = tutActionButton(id);
                return b && !b.classList.contains("disabled");
              });
              c.base = tutActed();
              tutMem().act = c.act;
            },
            skip: function (c) {
              return !tutStage("actions") || !c.act;
            },
            do: function (c) {
              return {
                raid: ["Press <b>Raid</b>.", "按<b>伏击</b>。"],
                sabotage: ["Press <b>Sabotage rail</b>.", "按<b>破坏铁路</b>。"],
                guide: ["Press <b>Guide the army</b>.", "按<b>为大军带路</b>。"],
              }[c.act];
            },
            why: function (c) {
              return {
                raid: ["The band ambushes a German corps' supply columns.", "游击队伏击德军一个军的补给车队。"],
                sabotage: ["Blown rails: the Germans near them gain fatigue for two turns.", "炸断铁路：附近的德军两个回合里疲劳上升、不能恢复。"],
                guide: ["This turn your attacks next to the band gain one odds column.", "本回合苏军进攻它旁边的德军，兵力比右移 1 栏。"],
              }[c.act];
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
            enter: function (c) {
              c.base = tutActed();
            },
            skip: function (c) {
              return !tutStage("actions") || "guide" === tutMem().act || !tutMem().act;
            },
            do: ["Click a <b>lit target</b>.", "点一个亮着的<b>目标</b>。"],
            why: function () {
              return "raid" === tutMem().act ? ["Each strength point of the band: +2 fatigue.", "游击队每 1 点力量让它疲劳 +2。"] : ["The railway in that hex is cut.", "那一格的铁路就被炸断。"];
            },
            rings: function (c) {
              return (
                c.lit ||
                (c.lit = tutLit()
                  .filter(function (h) {
                    return !partisans.some(function (b) {
                      return tutSame(b, h);
                    });
                  })
                  .slice(0, 2))
              );
            },
            done: function (c) {
              return tutActed() > c.base || !tutStage("actions");
            },
          },
          {
            do: ["Give the <b>other bands</b> their orders, then press the arrow.", "<b>其余游击队</b>自己选，选完按箭头。"],
            why: ["Hover over an action to read what it does.", "鼠标停在行动上能看它的作用。"],
            els: function () {
              return tutEls("#next_step_reinforcement");
            },
          },
        ],
      },
      {
        title: ["Replacements", "补充兵员"],
        from: 853,
        to: 853,
        learned: [
          ["A step restores a reduced army or rests a tired full-strength unit.", "一级补充兵员补满一个减员集团军，或让一支疲劳的满编部队休整。"],
          ["Either way its fatigue goes to 0.", "两样都让疲劳清零。"],
        ],
        kb: "12.3",
        steps: [
          {
            do: ["Tick <b>Fatigue</b> in the layer bar (key F).", "勾上图层栏的<b>疲劳</b>（F 键）。"],
            why: ["Every unit shows its fatigue points.", "每支部队会显示疲劳点数。"],
            els: function () {
              const e = document.getElementById("layer_fatigue");
              return e ? [e.parentNode] : [];
            },
            done: function () {
              return tutLayer("layer_fatigue");
            },
          },
          {
            enter: function (c) {
              c.base = tutReduced("soviet");
            },
            skip: function () {
              return 0 === tutReduced("soviet");
            },
            do: ["Click a <b>lit reduced army</b> to restore it.", "点一个亮着的<b>减员集团军</b>，把它补成满编。"],
            why: ["Restored, its fatigue also goes to 0.", "补满的同时疲劳清零。"],
            rings: function () {
              return tutUnitsOf("soviet")
                .filter(function (u) {
                  return "reduced" === u.strength && isInCommunication(grid.get(u.position), "soviet");
                })
                .sort(function (a, b) {
                  return (b.fatigue || 0) - (a.fatigue || 0);
                })
                .slice(0, 2)
                .map(tutHexOf);
            },
            done: function (c) {
              return tutReduced("soviet") < c.base;
            },
          },
          {
            enter: function (c) {
              c.tired = tutTiredFull();
            },
            skip: function (c) {
              return !c.tired.length;
            },
            do: ["Click an <b>orange</b> full-strength unit to rest it.", "点一个<b>橙色</b>的满编部队，让它休整。"],
            why: ["Rest clears all its fatigue.", "休整清除它的全部疲劳。"],
            rings: function (c) {
              return c.tired
                .map(function (t) {
                  return tutUnit(t.id);
                })
                .filter(function (u) {
                  return u && tutOn(u) && (u.fatigue || 0) > 0;
                })
                .sort(function (a, b) {
                  return (b.fatigue || 0) - (a.fatigue || 0);
                })
                .slice(0, 1)
                .map(tutHexOf);
            },
            done: function (c) {
              return c.tired.some(function (u) {
                return 0 === (tutUnit(u.id).fatigue || 0);
              });
            },
          },
          {
            do: ["Spend the <b>other steps</b> yourself.", "<b>剩下的</b>补充兵员自己分。"],
            why: ["Steps not spent are lost.", "没用完的作废。"],
            els: tutArrows,
          },
        ],
      },
      {
        title: ["Moving by rail", "铁路机动"],
        from: 854,
        to: 854,
        learned: [
          ["Only units on a rail line move, along the line.", "只有在铁路上的部队能沿铁路机动。"],
          ["Use it to bring armies to the attack.", "用它把集团军运到突击方向上。"],
        ],
        kb: "5.4",
        steps: [
          {
            enter: function (c) {
              c.base = hasMoved.length;
            },
            do: ["Click a unit <b>on a railway</b>.", "点一支<b>在铁路上</b>的部队。"],
            why: ["Only these move now, along the line: 1 MP a hex, up to its movement.", "现在只有它们能动：沿铁路每格 1 点移动力，最多走满移动力。"],
            rings: function () {
              return tutOnRail().slice(0, 2).map(tutHexOf);
            },
            gate: !0,
            gateHexes: function () {
              return tutOnRail().map(tutHexOf);
            },
            done: function () {
              return !!hexSelected;
            },
            skip: function () {
              return !tutOnRail().length;
            },
          },
          {
            enter: function (c) {
              c.base = hasMoved.length;
            },
            do: ["Click a <b>lit hex</b> to move it.", "点一个<b>亮格</b>，把它运过去。"],
            why: ["Bring it towards the attack.", "运到突击方向上。"],
            rings: function () {
              return tutTowardEnemy(available, "soviet", 2);
            },
            gate: !0,
            gateHexes: function () {
              return available.map(function (h) {
                return { x: h.x, y: h.y };
              });
            },
            done: function (c) {
              return hasMoved.length > c.base;
            },
            back: function () {
              return !hexSelected;
            },
          },
          {
            do: ["Move the others or not; then go on to combat.", "其他部队调不调都行；然后进入战斗阶段。"],
            why: ["Tick the box in the panel, then press the arrow.", "先勾面板里的选项，再按箭头。"],
            els: function () {
              return tutEls(tutShown("next_step_special_movement") ? "#next_step_special_movement" : "#skip_special_movement");
            },
          },
        ],
      },
      tutAnnounceLesson(!0),
      tutResolveLesson(856),
      {
        title: ["Cavalry", "骑兵"],
        from: 857,
        to: 857,
        learned: [
          ["Guards cavalry passes one enemy zone of control.", "近卫骑兵能穿过一个敌方控制区格。"],
          ["It stops in the second one.", "进入第二个才停。"],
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
            why: ["It may pass one German zone of control; it stops in the second.", "骑兵能穿过一个德军控制区格，进入第二个才停。"],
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
            do: ["Click a <b>lit hex</b> behind the Germans.", "点一个德军<b>背后的亮格</b>。"],
            why: ["Cut their roads back to the west.", "切断他们往西的退路。"],
            rings: function () {
              const a = available.map(function (h) {
                  return { x: h.x, y: h.y };
                }),
                b = tutBehind(a, "soviet");
              return tutDeepest(b.length ? b : a, "soviet", 3);
            },
            gate: !0,
            gateHexes: function () {
              return available.map(function (h) {
                return { x: h.x, y: h.y };
              });
            },
            done: function (c) {
              return !!c.unit && tutMoved(c.unit);
            },
            back: function () {
              return !hexSelected;
            },
          },
          {
            do: ["Move the others yourself. Then tick <b>No more movement required</b> and press the arrow.", "其他部队自己走。走完勾<b>不再移动</b>，再按箭头。"],
            why: ["The German turn 9 comes next.", "接下来是德方第 9 回合。"],
            els: function () {
              return tutEls(tutShown("next_step_movement") ? "#next_step_movement" : "#skip_movement");
            },
          },
        ],
      },
      {
        title: ["Turn 9", "第 9 回合"],
        noReplay: !0,
        from: 900,
        to: 99998,
        learned: [["The result comes when turn 9 ends.", "第 9 回合结束就结算胜负。"]],
        kb: "14.3",
        steps: [
          {
            watch: !0,
            at: [900, 949],
            do: ["The computer plays the <b>German turn</b>. Watch.", "电脑替德军走<b>德方回合</b>。你看着就行。"],
            why: ["When an arrow appears in the panel, press it to go on.", "面板出现箭头按钮时，点它往下走。"],
            els: tutArrows,
            done: function () {
              return !1;
            },
          },
          {
            at: [950, 99998],
            do: ["Click the <b>turn bar</b> at the top.", "点上方的<b>回合栏</b>。"],
            why: ["It shows the towns each side holds and their points.", "它列出双方各占哪些城市、多少点。"],
            els: function () {
              return tutEls("#turn_info");
            },
            done: function () {
              return tutShown("turn_report");
            },
          },
          {
            at: [950, 99998],
            ack: !0,
            // the grade: as many Russian points as in 1941 at the end of the scenario is the historical result, more a victory
            do: function () {
              const n = tutHistoricalPoints();
              return ["Hold <b>" + n + " points</b> and you equal history; every town you retake on top is a victory.", "守住 <b>" + n + " 点</b>就和史实持平；在这之外每收复一座城，就是红军的胜利。"];
            },
            why: tutPointsText,
            els: function () {
              return tutEls("#turn_info");
            },
          },
          {
            at: [950, 99998],
            do: ["Play your turn 9 <b>yourself</b>.", "第 9 回合<b>自己</b>打。"],
            why: ["The result comes when it ends.", "打完就结算胜负。"],
            els: tutArrows,
            done: function () {
              return !1;
            },
          },
        ],
      },
    ],
    end: [
      ["You have learned the winter rules: ski battalions, partisans, replacements, rail, fatigue and cavalry.", "你学会了冬季的打法：滑雪营、游击队、补充兵员、铁路机动、疲劳和骑兵。"],
      ["Next: the whole battle, from 2 October to 15 December.", "下一步：完整会战，从 10 月 2 日打到 12 月 15 日。"],
    ],
  },
};
// ---- the two lessons on combat, the same for both sides
function tutAnnounceLesson(soviet) {
  return {
    title: ["Announcing the battles", "宣布战斗"],
    from: soviet ? 855 : 105,
    to: soviet ? 855 : 105,
    learned: [
      ["Click an enemy unit: your units next to it join in.", "点敌军，相邻的己方部队自动编入。"],
      ["Odds: attack ÷ defence, rounded down, at most 6:1.", "兵力比：进攻力 ÷ 防守力，向下取整，最高 6:1。"],
      ["Defender in forest, in a major city or (Russian) in a fortified line, or every attacker across a river: one column left.", "守方在森林、大城市或（苏军）筑垒地带里，或全部隔河进攻：左移一栏。"],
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
          return ["Click the <b>" + tutName(c.def) + "</b>.", "点<b>" + tutName(c.def) + "</b>。"];
        },
        why: function (c) {
          return soviet && (c.def.fatigue || 0) >= 8
            ? ["It is " + fatigueLevelName(c.def.fatigue) + ": fatigue " + c.def.fatigue + ".", "它已经" + fatigueLevelName(c.def.fatigue) + "：疲劳 " + c.def.fatigue + " 点。"]
            : ["Your units next to it that can attack join in by themselves.", "相邻、能进攻的己方部队会自动编入。"];
        },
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
        ack: !0,
        skip: function () {
          return !battle;
        },
        do: function () {
          const a = Math.round(battle.attackingStrength * 10) / 10,
            d = defenderStrengthOf(battle);
          return ["Attack " + a + " against defence " + d + ": odds <b>" + battle.battleOdds + ":1</b>.", "进攻 " + a + " 对防守 " + d + "：兵力比 <b>" + battle.battleOdds + ":1</b>。"];
        },
        why: ["Divided and rounded down, at most 6:1; a forest or a major city shifts it one column left.", "相除后向下取整，最高 6:1；守方在森林、大城市里，左移一栏。"],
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
      soviet && {
        ack: !0,
        skip: function () {
          return !battle;
        },
        do: ["German fatigue <b>8 or more</b>: it attacks at half strength.", "德军疲劳 <b>8 点以上</b>：进攻只有一半兵力。"],
        why: ["At 12 it is broken: no attack, and half strength in defence.", "到 12 点就崩溃：不能进攻，防守也减半。"],
        els: function () {
          const e = document.getElementById("layer_fatigue");
          return e ? [e.parentNode] : [];
        },
        rings: function () {
          return battle ? [tutHexOf(battle.defendingUnit)] : [];
        },
      },
      {
        enter: function (c) {
          c.n = battle ? battle.attackingUnits.length : 0;
          c.out = !1;
        },
        skip: function (c) {
          return c.n < 2;
        },
        do: function (c) {
          return c.out
            ? ["Click it <b>again</b> to bring it back.", "<b>再点一次</b>，把它编回来。"]
            : ["Click one of your <b>attacking units</b> to leave it out.", "点一个<b>编入的部队</b>，把它撤出。"];
        },
        why: ["The odds change. Spare units can fight another battle.", "兵力比跟着变。多出来的部队可以打别的仗。"],
        rings: function () {
          const t = battle && tutTry(battle.defendingUnit);
          return t ? t.atk.map(tutHexOf) : [];
        },
        gate: !0,
        gateHexes: function () {
          const t = battle && tutTry(battle.defendingUnit);
          return t ? t.atk.map(tutHexOf) : [];
        },
        done: function (c) {
          const n = battle ? battle.attackingUnits.length : 0;
          n < c.n && (c.out = !0);
          return c.out && n >= c.n;
        },
      },
      {
        do: ["Press <b>⊕</b> to add the battle to the list.", "按 <b>⊕</b>，把这场战斗加入列表。"],
        why: ["Announce all the battles first; they are rolled afterwards.", "先宣布全部战斗，之后才逐场掷骰。"],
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
          c.list = tutTargets();
        },
        skip: function (c) {
          return !c.list.length;
        },
        do: ["Announce <b>one more</b> battle yourself.", "自己再宣布<b>一场</b>。"],
        why: function (c) {
          return soviet && tutForestTarget(c.list)
            ? ["A German corps in a forest: attack it with a ski army, and there is no shift.", "森林里的德军：用带滑雪营的集团军打，兵力比不左移。"]
            : ["Pick a high odds battle: low odds often achieve nothing.", "挑兵力比高的打：兵力比低，常常没有结果。"];
        },
        rings: function (c) {
          return c.list.slice(0, 4).map(function (t) {
            return tutHexOf(t.def);
          });
        },
        done: function (c) {
          return battles.length > c.base;
        },
      },
      {
        do: function () {
          return tutShown("next_step_resolve_battles")
            ? ["Press <b>To Battles Resolution</b>.", "按<b>进入战斗结算</b>。"]
            : ["More battles, or tick <b>No more battle to announce</b>.", "还想打就接着宣布；打完勾<b>不再宣布战斗</b>。"];
        },
        why: ["Then the dice decide, one battle after another.", "然后逐场掷骰。"],
        els: function () {
          return tutEls(tutShown("next_step_resolve_battles") ? "#next_step_resolve_battles" : "#skip_announce");
        },
      },
    ].filter(Boolean),
  };
}
function tutResolveLesson(at) {
  return {
    title: ["Resolving the battles", "战斗结算"],
    from: at,
    to: at,
    learned: [
      ["Column: the odds. Row: the die.", "战果表：列是兵力比，行是骰子点数。"],
      ["You choose where the defender retreats, and who advances.", "守方退到哪一格、谁推进，由你来选。"],
    ],
    kb: "6.4",
    steps: [
      {
        ack: !0,
        skip: function () {
          return !document.querySelector(".die_roll");
        },
        do: ["The <b>die</b> is rolled. Find your column and row.", "<b>骰子</b>已经掷了。找到你的那一栏、那一行。"],
        why: ["Column: the odds. Row: the die. Where they meet is the result.", "列是兵力比，行是骰子点数，交叉处就是结果。"],
        els: function () {
          return tutEls(".die_roll", ".table_battle_odds");
        },
      },
      {
        ctx: tutResolveContext,
        do: function () {
          return tutShown("next_step_combat")
            ? ["All rolled. Press <b>To Movement Phase</b>.", "全部结算完。按<b>进入移动阶段</b>。"]
            : tutNextBattle()
              ? ["Press <b>Next</b> for the next battle.", "按<b>下一场</b>，结算下一场战斗。"]
              : ["The battles are rolled one after another.", "战斗逐场结算。"];
        },
        why: ["Each kind of result is explained the first time it comes.", "每种结果第一次出现时会解释。"],
        els: function () {
          return tutShown("next_step_combat") ? tutEls("#next_step_combat") : tutNextBattle() ? [tutNextBattle()] : [];
        },
      },
    ],
  };
}
// what the game asks for now in the resolution of a battle (each kind explained once in a game)
// the result first, then what to do about it; each kind is explained once in a game
function tutResolveContext() {
  const act = document.querySelector(".table_battle div.battle_result_action"),
    t = act ? act.textContent : "",
    r = battleResult;
  if (!currentBattle || !r || !document.querySelector(".table_battle div.battle_result")) return [];
  const atk = currentBattle.attackingUnits.filter(tutOn).map(tutHexOf),
    out = [],
    res = tutResultCard(r);
  res && out.push(res);
  /retreat|撤退到/i.test(t)
    ? out.push({
        key: "retreat",
        do: ["Choose where the defender <b>retreats</b>: click a lit hex.", "选守方<b>退到哪一格</b>：点一个亮格。"],
        why: ["Through your zone of control it loses one more step.", "退路穿过你的控制区，它还要再损失 1 级。"],
      })
    : /advance|推进/i.test(t)
      ? !tutAdvanced() && out.push({
          key: "advance",
          do: ["<b>Advance</b>: click an attacking unit, or press Next.", "<b>推进</b>：点一支进攻部队；不推进就按“下一场”。"],
          why: ["Advancing takes the hex and cuts the way back.", "推进能占格、切断退路。"],
          rings: atk,
          els: function () {
            return tutEls(".table_battle div.next_battle_button");
          },
        })
      : /match|抵消|impacted|受影响/i.test(t) &&
        out.push({
          key: "loss",
          do: ["Choose the <b>attacking unit</b> that takes the loss.", "选一支<b>进攻部队</b>承受损失。"],
          why: ["Pick the one you can spare most.", "挑最不要紧的那支。"],
          rings: atk,
        });
  return out;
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
  const res = {
    DE: ["The defender is <b>destroyed</b>.", "守方被<b>消灭</b>。", "Its hex is free to advance into.", "空出来的格子可以推进。"],
    DRL: ["The defender loses a step and <b>retreats</b> 2 hexes.", "守方损失 1 级，并<b>后撤</b> 2 格。", "A reduced unit that loses again is destroyed.", "已经减员的部队再损失就被消灭。"],
    DR: ["The defender <b>retreats</b> 2 hexes.", "守方<b>后撤</b> 2 格。", "A full-strength defender of a major city loses a step instead and stays.", "满编守方在大城市里改为损失 1 级、原地不动。"],
    EX: ["<b>Exchange</b>: the defender loses a step and retreats.", "<b>交换</b>：守方损失 1 级并后撤。", "Your attackers lose at least the strength of its reduced side.", "你的进攻部队也要损失战斗力，至少等于守方减员一面的数值。"],
    AL: ["The attack fails: an attacker <b>loses a step</b>.", "进攻失利：一支进攻部队<b>损失 1 级</b>。", "Low odds make it likelier.", "兵力比越低越容易出现。"],
    NE: ["<b>No effect.</b>", "<b>没有结果。</b>", "Common at 1:1 and 2:1.", "兵力比 1:1、2:1 时常见。"],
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
function tutTiredFull() {
  return tutUnitsOf("soviet")
    .filter(function (u) {
      return "full" === u.strength && (u.fatigue || 0) > 0;
    })
    .map(function (u) {
      return { id: u.id };
    });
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
      e && "german" === e.army && (v = Math.max(v, "forest" === n.terrain ? 2 : 1));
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
    return "forest" === grid.get(t.def.position).terrain;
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

// ---- the "Set up the rest" button of the set-up lesson: the free crosses get the next units, as clicks on them would
function tutAutoButton(show) {
  let b = document.getElementById("tut_autodeploy");
  if (!show) return void (b && b.remove());
  if (b) return;
  const panel = document.getElementById("step_0");
  if (!panel) return;
  b = document.createElement("div");
  b.id = "tut_autodeploy";
  b.className = "tut_btn st_typed";
  b.textContent = L("Set up the rest", "其余自动布置");
  b.addEventListener("click", function (e) {
    e.stopPropagation();
    for (const h of tutEmptyCrosses()) handleStep0(h);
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
  // only a lesson that begins with its phase (the save is of that moment), and not one where the computer plays
  if (!save || L0[i].noReplay || (i > 0 && L0[i - 1].from === L0[i].from)) return;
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
    head =
      '<div class="tut_head st_typed"><span>' + T.head + " · " + L("Tutorial", "教程") + "</span><span>" + L("Lesson " + (li + 1) + " ", "第 " + (li + 1) + " 课 ") + tutText(lesson.title) + (n > 1 ? " · " + (si + 1) + "/" + n : "") + "</span></div>",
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
    '<div class="tut_head st_typed"><span>' + T.head + " · " + L("Tutorial", "教程") + "</span><span>" + L("Lesson " + (li + 1) + " done", "第 " + (li + 1) + " 课 完成") + "</span></div>" +
    '<div class="tut_do st_zh">' + tutText(les.title) + '<span class="tut_stamp st_hand">' + L("done", "已学会") + "</span></div>" +
    '<ul class="tut_list st_zh">' + les.learned.map(function (t) {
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
  s.key ? ((tut.seen[s.key] = 1), tutSave()) : (tutRun.ctx.acked = !0);
  tutTick();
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
  tutRun.wrong = L("First click what the red pencil marks.", "先点红铅笔圈出的地方。");
  tutRun.card = "";
  v && (v.card.classList.remove("tut_shake"), void v.card.offsetWidth, v.card.classList.add("tut_shake"));
  tutTick();
  tutRun.errors >= 3 && ((tutRun.errors = 0), tutHint());
}

// ---- drawing a step: the slip near the target, the rings, the arrow from the slip to the target
function tutDraw(html, rings, blue, els) {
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
    B = blue.map(tutScreen);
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
  else if (R.length) {
    const p = R[0];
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
      ex = tx > sx ? tx - (R.length ? R[0].r * 1.15 : 4) : tx + (R.length ? R[0].r * 1.15 : 4),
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
    const was = tut.started[tut.lesson];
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
    if (!s) return void ((tut.summary = tut.lesson), tut.lesson++, (tut.step = 0), tutLeaveStep(), tutSave(), tutTick());
    const at = s.at || [les.from, les.to];
    if (p > at[1]) {
      tutLeaveStep();
      tut.step++;
      continue;
    }
    if (p < at[0]) return void tutHide();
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
    // a step that needs its unit selected first goes back one step when the selection is dropped
    if (s.back && s.back(c) && tut.step > 0 && les.steps[tut.step - 1].gate) {
      tutLeaveStep();
      tut.step--;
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
    v = x || { do: s.do, why: s.why, els: s.els, rings: xs.length && !tutAdvanced() ? xs[xs.length - 1].rings : null };
  }
  const val = function (f) {
      return "function" === typeof f ? f(c) || [] : f || [];
    },
    rings = val(v.rings).filter(function (h) {
      return h && grid.get(h);
    }),
    blue = val(v.blueRings).filter(function (h) {
      return h && grid.get(h);
    }),
    els = val(v.els);
  tutRun.shown = { key: v.key, rings: rings, els: els, ack: !!v.ack };
  tutRun.gate = s.gate && !s.ctx ? (s.gateHexes ? s.gateHexes(c) : rings) : null;
  tutDraw(tutCardHtml(v, c, les, li, si, s.ctx ? n : n), rings, blue, els);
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
            return '<button type="button" class="tut_lesson" data-scen="' + scen + '" data-lesson="' + i + '" title="' + tutText(TUTORIALS[scen].lessons[i].title) + '">' + (i + 1) + "</button>";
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
    i = ls.findIndex(function (l) {
      return l.from <= p && p <= l.to;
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
