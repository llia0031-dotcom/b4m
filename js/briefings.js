// The papers of the title screens, 1941: the scenarios as entries of a file inventory, each with the intention of its
// time taken from the orders, and the briefing of an introductory scenario as an order on three sheets (the order and
// its map, the notes, the result). Research: 兵棋素材/design/routes/routes.md (the orders, the routes day by day, with
// their sources) and research/dec5_final.md B.7 (Samsonov). Loaded before b4m.js; L() and isZh() come from there.

// ---------------------------------------------------------------- the papers on the desk of the main menu
// A newspaper of the time with three photographs pinned on it: «Комсомольская правда», 13 January 1942, page 3
// (Yasnaya Polyana after the Germans; Wikimedia Commons scan); the gallows of Volokolamsk (TASS print, Akademie der
// Künste, Berlin, Heartfield estate JH 6751); the school of Staritsa burned by the Germans (B. Vdovenko, 2 January 1942,
// Museum Berlin-Karlshorst 205644); the ruins of the New Jerusalem Monastery at Istra, blown up by the Germans in
// December 1941 (S. Ivanov-Alliluev, 1942, Фотохроника ТАСС; pastvu.com 413071). The captions are in Russian, as the
// papers of the time printed them, whatever the language of the game; [en, zh] is what a screen reader says. The other
// layouts the player was shown (兵棋素材/design/menu_photo_samples) are kept for a later change.
const MENU_DESK = {
  news: "img/kp_1942_01_13.jpg",
  newsCaption: "«Комсомольская правда», 13 января 1942 г., стр. 3",
  newsLabel: [
    "«Komsomolskaya Pravda», 13 January 1942: “The Hitlerite vandals shall not hide their crimes at Yasnaya Polyana”",
    "《共青团真理报》1942 年 1 月 13 日：“希特勒的野蛮匪徒休想掩盖他们在雅斯纳亚·波良纳的罪行”",
  ],
  prints: [
    {
      id: "menu_print_gallows",
      src: "img/volokolamsk_1941.jpg",
      caption: "Волоколамск. Восемь человек, повешенных немецко-фашистскими захватчиками. На доске надпись: «Так будет всем, кто помогает Красной Армии и партизанам». Фото ТАСС.",
      label: ["Volokolamsk: eight people hanged by the Germans (TASS)", "沃洛科拉姆斯克：被德军绞死的八个人（塔斯社照片）"],
    },
    {
      id: "menu_print_school",
      src: "img/staritsa_1942.jpg",
      caption: "Старица. Здание школы, сожжённое немецкими оккупантами. 2 января 1942 г. Фото Б. Вдовенко.",
      label: ["Staritsa: the school burned by the Germans, 2 January 1942 (photo B. Vdovenko)", "斯塔里察：被德军烧毁的学校，1942 年 1 月 2 日（弗多文科摄）"],
    },
    {
      id: "menu_print_church",
      src: "img/new_jerusalem_1942.jpg",
      caption: "Истра. Развалины Ново-Иерусалимского монастыря, взорванного немецко-фашистскими захватчиками при отступлении. Фото С. Иванова-Аллилуева (Фотохроника ТАСС).",
      label: [
        "Istra: the ruins of the New Jerusalem Monastery, blown up by the Germans as they fell back (photo S. Ivanov-Alliluev, TASS)",
        "伊斯特拉：新耶路撒冷修道院的废墟，德军撤退时炸毁（谢·伊万诺夫-阿利卢耶夫摄，塔斯社）",
      ],
    },
  ],
};

// ---------------------------------------------------------------- the result sheet, from the city table
// The points of the towns, the towns the Red Army held when a game of 1941 ended (sovietAt: the end of turn 2, 17
// October; of turn 9, mid-December) and the towns it holds when the scenario begins all come from js/mapdata.js, so
// the sheet follows the map (full-map talk 17). The grades are those of the game (b4m.js, standardGrade): the Russian
// points against those of 1941, 3 or more fewer a major German victory, 1 or 2 fewer a German one, the same the result
// of 1941, 1 or 2 more a Soviet victory, 3 or more a major one; Moscow lost ends it at once.
const BRIEF_CITY_IDS = Object.keys(B4M_MAP.cities),
  // the towns the Russians hold on 2 October 1941 (the control on the map) and on 5 December (deploy.counter)
  BRIEF_START = {
    typhoon: B4M_MAP.hexes
      .filter(function (h) {
        return h.cityId && "soviet" === h.control;
      })
      .map(function (h) {
        return h.cityId;
      }),
    counter: B4M_MAP.deploy.counter.soviet,
  },
  // the German corps the player sets up on turn 1: one to a black cross
  BRIEF_SETUP_CORPS = B4M_MAP.hexes.filter(function (h) {
    return h.germanStart;
  }).length;
function briefPoints(ids) {
  return ids.reduce(function (s, id) {
    return s + B4M_MAP.cities[id].vp;
  }, 0);
}
// the names of the towns in the order of the city table: [english, chinese]
function briefTowns(ids) {
  const ordered = BRIEF_CITY_IDS.filter(function (id) {
      return ids.indexOf(id) > -1;
    }),
    en = ordered.map(function (id) {
      return B4M_MAP.cities[id].name.en;
    });
  return [
    en.length > 1 ? en.slice(0, -1).join(", ") + " and " + en[en.length - 1] : en[0] || "",
    ordered
      .map(function (id) {
        return B4M_MAP.cities[id].name.zh;
      })
      .join("、"),
  ];
}
// "Moscow 5, Tula 3, Smolensk 3, any other town 1"
function briefPointList() {
  const big = BRIEF_CITY_IDS.filter(function (id) {
    return B4M_MAP.cities[id].vp > 1;
  });
  return [
    big.map(function (id) {
      return B4M_MAP.cities[id].name.en + " " + B4M_MAP.cities[id].vp;
    }).join(", ") + ", any other town 1",
    big.map(function (id) {
      return B4M_MAP.cities[id].name.zh + " " + B4M_MAP.cities[id].vp;
    }).join("，") + "，其他每座 1",
  ];
}
// key: typhoon (the Germans play, turn 2) or counter (the Russians play, turn 9)
function briefResultSheet(key) {
  const turn = "typhoon" === key ? 2 : 9,
    start = BRIEF_START[key],
    then = BRIEF_CITY_IDS.filter(function (id) {
      return B4M_MAP.cities[id].sovietAt[turn];
    }),
    h = briefPoints(then),
    s = briefPoints(start),
    pl = briefPointList(),
    // the rows from the German side up (typhoon) or from the Russian side down (counter)
    rows = [
      [h - 3 + " or fewer", "major German victory", h - 3 + " 点或更少", "德军大胜"],
      [h - 2 + "–" + (h - 1), "German victory", h - 2 + "—" + (h - 1) + " 点", "德军胜"],
      [String(h), "as in 1941", h + " 点", "和史实一样", "hist"],
      [h + 1 + "–" + (h + 2), "Soviet victory", h + 1 + "—" + (h + 2) + " 点", "苏军胜"],
      [h + 3 + " or more", "major Soviet victory", h + 3 + " 点或更多", "苏军大胜"],
    ],
    // where the points of the start fall if nothing changes
    startGrade = s <= h - 3 ? 0 : s < h ? 1 : s === h ? 2 : s <= h + 2 ? 3 : 4;
  if ("typhoon" === key) {
    const taken = start.filter(function (id) {
        return then.indexOf(id) < 0;
      }),
      t = briefTowns(taken);
    return {
      lead: [
        "Take <u>" + taken.length + " towns</u> and you equal 17 October 1941; take more and you win.",
        "拿下 <u>" + taken.length + " 座城</u>，就和 1941 年 10 月 17 日的史实持平；拿得更多，你就赢。",
      ],
      table: [["Soviet town points", "Result", "苏军手里的城市点数", "结果", "hd"]].concat(rows, [["Moscow taken", "decisive German victory", "占领莫斯科", "德军决定性胜利", "end"]]),
      rules: [
        "The " + taken.length + " towns the Germans took by 17 October 1941: " + t[0] + ".<br>Points: " + pl[0] + ". The Russians start with " + s + " and held " + h + " on 17 October.",
        "史实上拿下的 " + taken.length + " 座城：" + t[1] + "。<br>点数：" + pl[1] + "。开局苏军 " + s + " 点；10 月 17 日只剩 " + h + " 点。",
      ],
    };
  }
  const hold = briefTowns(start.filter(function (id) {
      return then.indexOf(id) > -1;
    })),
    retake = briefTowns(then.filter(function (id) {
      return start.indexOf(id) < 0;
    })),
    all = briefTowns(then),
    // the start falls short of 1941: say what it means
    short = [
      ["Retake nothing and it is a major German victory.", "一座城也不收复，就是德军大胜。"],
      ["Retake nothing and it is a German victory.", "一座城也不收复，就是德军胜。"],
      ["", ""],
      ["", ""],
      ["", ""],
    ][startGrade];
  return {
    lead: retake[0]
      ? [
          "Hold <u>" + hold[0] + "</u> and retake <u>" + retake[0] + "</u>, and you equal mid-December 1941; every town you retake on top of them is a victory.",
          "守住<u>" + hold[1] + "</u>，再收复<u>" + retake[1] + "</u>，就和 1941 年 12 月中旬的史实持平；在这之外每收复一座城，就是红军的胜利。",
        ]
      : [
          "Hold <u>" + hold[0] + "</u> and you equal mid-December 1941; every town you retake on top of them is a victory.",
          "守住<u>" + hold[1] + "</u>，就和 1941 年 12 月中旬的史实持平；在这之外每收复一座城，就是红军的胜利。",
        ],
    table: [["Soviet town points", "Result", "苏军手里的城市点数", "结果", "hd"]].concat(rows.slice().reverse(), [["Moscow lost", "decisive German victory", "莫斯科失守", "德军决定性胜利", "end"]]),
    rules: [
      "Points: " + pl[0] + ".<br>You start with " + s + ". In mid-December 1941 the Red Army held " + all[0] + ": " + h + " points." + (short[0] ? "<br>" + short[0] : ""),
      "点数：" + pl[1] + "。<br>开局苏军 " + s + " 点。1941 年 12 月中旬红军手里是" + all[1] + "，共 " + h + " 点。" + (short[1] ? "<br>" + short[1] : ""),
    ],
  };
}

// ---------------------------------------------------------------- the scenarios on paper
// card: the intention of the time, in one or two sentences (who, from where, where to, to do what);
// brief: the three sheets of the briefing. Written for a reader with ADHD (CLAUDE.md): the order first, one thing to
// a sheet, numbered steps, short lines, terms explained.
const SCENARIO_PAPERS = {
  typhoon: {
    card: [
      "Panzer Groups 3 and 4 break through from Dukhovshchina and Roslavl and meet behind Vyazma; Panzer Group 2 swings round through Orel and closes the ring at Bryansk with the 2nd Army. Destroy what is inside first, then pursue towards Moscow.",
      "第 3、第 4 装甲集群从杜霍夫希纳和罗斯拉夫利两路突破，在维亚济马背后会师；第 2 装甲集群经奥廖尔迂回，会同第 2 集团军合围布良斯克。先歼灭圈内之敌，再向莫斯科追击。",
    ],
    learn: ["zones of control, odds, the special movement of the motorised corps", "控制区、战斗力比、摩托化军特殊移动"],
    print: ["img/scen_typhoon_1941.jpg", "German infantry attacking, autumn 1941 («Die Deutsche Wochenschau»)", "德军步兵进攻，1941 年秋（《德意志新闻周报》画面）"],
    brief: {
      side: "german",
      head: ["Oberkommando der Heeresgruppe Mitte<br>Abt. Ia", "26. 9. 1941<br>Angriff: 2. 10. 1941, 5.30 Uhr"],
      stamp: "Geheime Kommandosache!",
      title: ["UNTERNEHMEN „TAIFUN“", "Operation Typhoon · the orders in brief", "台风行动 · 命令要点"],
      mission: [
        "Encircle and destroy the Soviet armies east of Smolensk in a double envelopment at <u>Vyazma</u> and <u>Bryansk</u>; only then pursue towards Moscow.",
        "以双重包围，在<u>维亚济马</u>和<u>布良斯克</u>合围并歼灭斯摩棱斯克以东的苏军；歼灭以后，才向莫斯科追击。",
      ],
      // the tasks as the orders of 16 and 26 September set them (兵棋素材/design/routes/routes.md 1.1; the infantry:
      // Bock's directive of 16 September, Московская битва в хронике, 2004, note 865): only what the order could know
      // when it was written, nothing of the game (turns, hexes, rules: they go on the sheet of notes). No margin note.
      tasks: [
        ["Panzer Group 3, with the 9th Army: from the Dukhovshchina area, break through south of Bely, cut the Vyazma – Rzhev road and turn on Vyazma.", "第 3 装甲集群会同第 9 集团军：从杜霍夫希纳地区出发，在别雷以南突破，切断维亚济马—勒热夫公路，转向维亚济马。"],
        ["Panzer Group 4, with the 4th Army: break through along the Roslavl – Moscow road, turn north by Spas-Demensk and cut the Smolensk – Moscow highway at Vyazma.", "第 4 装甲集群会同第 4 集团军：沿罗斯拉夫利—莫斯科公路突破，经斯帕斯-杰缅斯克北转，在维亚济马切断斯摩棱斯克—莫斯科公路。"],
        ["Panzer Group 2: two days earlier, on 30 September, from the Shostka area through Sevsk and Kromy on Orel; with the 2nd Army, destroy the enemy round Bryansk.", "第 2 装甲集群：提前两天，9 月 30 日从绍斯特卡地区出发，经谢夫斯克、克罗梅向奥廖尔；会同第 2 集团军，歼灭布良斯克地区之敌。"],
        ["The infantry divisions: pin down the Soviet forces facing them.", "各步兵师：牵制当面苏军。"],
      ],
      map: "typhoon",
      // what the order sets, not what happened (DECISIONS 2026-11-30)
      legend: [
        "Blue pencil: directions of attack ordered; rings: pincers close.",
        "蓝铅笔：命令规定的突击方向；蓝圈：钳形合拢处。",
      ],
      steps: [
        ["Two turns only", "The game is settled when turn 2 ends.", "只有 2 个回合", "第 2 回合结束就结算胜负。"],
        // (the XLVIII Motorised Corps comes in by itself on turn 1, Higher Command XXXIV on turn 2: js/mapdata.js, unitEvents)
        ["Turn 1 · set-up", "Put the " + BRIEF_SETUP_CORPS + " German corps on the " + BRIEF_SETUP_CORPS + " black crosses, one to each: your start line. The XLVIII Motorised Corps is already on the map: it comes in at the south edge, near Rylsk.", "第 1 回合 · 部署", "把 " + BRIEF_SETUP_CORPS + " 个军各放到一个黑十字格上：这就是出发阵地。第 48 摩托化军已经在图上：它从南缘雷利斯克一带入场。"],
        // (the German offensive power of turn 1, b4m.js OFFENSIVE_POWER: written out, this file is read before b4m.js)
        ["Turn 1 · combat", "Attack the Soviet line and open gaps. This turn the German offensive power is ×2: the ratio of every attack is doubled.", "第 1 回合 · 战斗", "进攻苏军防线，打开缺口。本回合德军攻势力 ×2：每次进攻，战斗力比乘 2。"],
        ["Turn 1 · movement", "Drive into the gaps. A unit entering an enemy zone of control* must stop.", "第 1 回合 · 移动", "部队冲进缺口。一进入敌方控制区*就必须停下。"],
        ["Turn 2 · new units", "Your turn: Higher Command XXXIV comes in near Rylsk. Russian turn: the 49th Army (Kaluga), the 5th Army (Mozhaisk) and the Dovator Cavalry Group (Volokolamsk) arrive.", "第 2 回合 · 双方到达", "德方回合开始：第 34 高级指挥部在雷利斯克一带入场。苏方回合开始：第 49 集团军（卡卢加）、第 5 集团军（莫扎伊斯克）、多瓦托尔骑兵集群（沃洛科拉姆斯克）到达。"],
        ["Turn 2 · special movement", "Only the motorised corps move. Go round behind the Soviet armies and close the ring.", "第 2 回合 · 特殊移动", "只有摩托化军能动。从两翼绕到苏军背后，合拢包围圈。"],
        ["Turn 2 · combat, movement", "Destroy the armies inside the ring and take the towns.", "第 2 回合 · 战斗、移动", "歼灭圈内苏军，占领城市。"],
      ],
      footnote: ["* Zone of control: the 6 hexes round a unit.", "* 控制区：每支部队周围的 6 个格子。"],
      tip: ["The panel at the top right always says which phase it is.", "右上角的面板会写出现在是哪个阶段。"],
      resultAt: ["settled when turn 2 ends", "第 2 回合结束时结算"],
      // lead, table, rules: from the city table (briefResultSheet, above)
      ...briefResultSheet("typhoon"),
    },
  },
  counter: {
    card: [
      "On the right, four armies strike towards Klin, Solnechnogorsk and Istra to smash the northern German group; on the left, the 10th Army and Belov's cavalry strike towards Uzlovaya and Bogoroditsk into Guderian's flank and rear.",
      "右翼四个集团军向克林、索尔涅奇诺戈尔斯克、伊斯特拉突击，粉碎德军北面集团；左翼第 10 集团军和别洛夫集群向乌兹洛瓦亚、博戈罗季茨克，直插古德里安的侧后。",
    ],
    learn: ["winter, fatigue, ski troops, cavalry", "冬季、疲劳、滑雪部队、骑兵"],
    print: ["img/scen_counter_1941.jpg", "Soviet cavalry charging in the snow, December 1941 (the 1942 film «Разгром немецких войск под Москвой»)", "苏军骑兵在雪原上冲锋，1941 年 12 月（1942 年纪录片《莫斯科城下德军的覆灭》画面）"],
    brief: {
      side: "soviet",
      // dated 3 December: the plan of 30 November (approved by the Stavka) as the front's directive of 3 December set it
      // for the right wing. The plan of 30 November itself still had the attack on 3–4 December (its explanatory note, as
      // Вестник МГИМО quotes it) and no task for Kryukovo, so a sheet of 30 November could not carry these tasks
      // (Sokolovsky 1964, pp. 180–184: the right wing by the directive of 3 December, the left wing by the plan)
      head: ["Штаб Западного фронта", "3 декабря 1941 г.<br>Контрнаступление: 6.12.41"],
      stamp: "Сов. секретно",
      title: ["ПЛАН КОНТРНАСТУПЛЕНИЯ", "The counter-offensive · the plan in brief", "反攻计划 · 要点"],
      // the task of the plan in its own words (Sokolovsky 1964, pp. 180–181): strikes in the directions of Klin –
      // Solnechnogorsk and Istra to smash the enemy's northern grouping (“северную группировку”) on the right wing, strikes
      // on Uzlovaya and Bogoroditsk into the flank and rear of the 2nd Panzer Army to smash his southern grouping
      // (“южную группировку”) on the left wing; the situation below names the same two groupings
      mission: [
        "Strike in the directions of <u>Klin – Solnechnogorsk</u> and <u>Istra</u> to smash the enemy's northern grouping on the right wing of the front, and towards <u>Uzlovaya and Bogoroditsk</u>, into the flank and rear of his 2nd Panzer Army, to smash his southern grouping on the left wing.",
        "以<u>克林—索尔涅奇诺戈尔斯克</u>方向和<u>伊斯特拉</u>方向的突击，粉碎方面军右翼当面的敌北部集团；以向<u>乌兹洛瓦亚、博戈罗季茨克</u>的突击，打击敌第 2 装甲集团军的翼侧和后方，粉碎其南部集团。",
      ],
      // the tasks of the plan and of the directive of 3 December as Sokolovsky (1964, pp. 181–184) quotes them: only what
      // could be written on 3 December, nothing of the game (turns, hexes, rules: they go on the sheet of notes)
      tasks: [
        ["30th and 1st Shock Armies: outflank Klin from the north-west and from the south, encircle and destroy the Klin group, take Klin.", "第 30 集团军、突击第 1 集团军：从西北、南面两路迂回克林，合围并歼灭克林集团，夺取克林。"],
        ["20th Army: the main blow with its left flank, along Khimki – Solnechnogorsk. 16th Army: on the morning of 7 December, take Kryukovo; main forces on Istra.", "第 20 集团军：以左翼沿希姆基—索尔涅奇诺戈尔斯克方向实施主要突击。第 16 集团军：12 月 7 日晨转入反攻，夺取克留科沃，主力向伊斯特拉方向进攻。"],
        ["10th Army and Belov's group: strike on Stalinogorsk and Uzlovaya, into Guderian's flank and rear.", "第 10 集团军、别洛夫集群：向斯大林诺戈尔斯克、乌兹洛瓦亚突击，直插古德里安的侧后。"],
        ["50th Army: from 8 December, strike south on Shchekino. 5th, 33rd, 43rd and 49th Armies: attack with limited aims and pin down the enemy facing them.", "第 50 集团军：12 月 8 日起向南突击谢基诺。第 5、第 33、第 43、第 49 集团军：以有限目标进攻，牢牢牵制当面之敌。"],
      ],
      // the enemy as the plan names him (p. 181: “обе ударные группировки противника”, the northern and the southern; the
      // counter-offensive “без паузы”); where they stood (Samsonov, ch. 7: Guderian took Uzlovaya and Stalinogorsk on 21
      // November and, held at Kashira, went round Tula from the north-east; the northern grouping before Klin, Solnechnogorsk
      // and Kryukovo)
      situation: [
        "<b>The enemy</b>: his northern grouping (3rd and 4th Panzer Groups) has come up on the capital from the north-west, to the line Klin – Solnechnogorsk – Kryukovo; his southern grouping (Guderian's 2nd Panzer Army) holds Stalinogorsk and Uzlovaya and is going round Tula from the north-east. Go over from the defence to the counter-offensive without a pause. <b>Destroy the German invaders!</b>",
        "<b>敌情</b>：敌北部集团（第 3、第 4 装甲集群）从西北逼近首都，进至克林—索尔涅奇诺戈尔斯克—克留科沃一线；南部集团（古德里安的第 2 装甲集团军）占领斯大林诺戈尔斯克、乌兹洛瓦亚，正从东北迂回图拉。由防御直接转入反攻，不作间歇。<b>消灭德国侵略者！</b>",
      ],
      // p. 184: “план … был утвержден Ставкой Верховного Главнокомандования”
      note: ["The front's plan of 30 November has been approved by the Supreme Command.", "方面军 11 月 30 日的计划，已经最高统帅部大本营批准。"],
      map: "counter",
      // what the plan sets, not what happened (DECISIONS 2026-11-30)
      legend: [
        "Red pencil: directions of attack planned; rings: the objectives.",
        "红铅笔：计划规定的突击方向；红圈：目标。",
      ],
      steps: [
        ["Turn 8 · you move first", "The Germans have no turn 8; then come their turn 9 and yours.", "第 8 回合 · 你先走", "德方没有第 8 回合；之后是德方和你的第 9 回合。"],
        ["Each of your turns", "Reinforcements → replacements → rail moves → combat → movement. You fight before you move.", "你每回合的顺序", "增援 → 补充兵员 → 铁路机动 → 战斗 → 移动。先打仗，后移动。"],
        ["Reinforcements", "Turn 8: the Kostenko Operational Group (at Kastornoye), 3 ski battalions and 2 new partisan bands. Turn 9: 1 new band.", "增援", "第 8 回合：科斯坚科战役集群（卡斯托尔诺耶）、3 个滑雪营、2 支新游击队。第 9 回合：1 支新游击队。"],
        // a matter of where it stands, not a rule: it is next to no German unit, and its railway runs into the zones of
        // control at the hexes of the armies in front of it (full-map talk 17)
        ["Second line", "The 2nd Guards Cavalry Corps stands behind the 16th Army, next to no German unit. To attack in turn 8 it must go up by rail into a hex at the front that an army has left by rail first; otherwise it moves up and attacks in turn 9.", "第二梯队", "近卫骑兵第 2 军在第 16 集团军身后，不挨着德军。要它第 8 回合就打仗，得先用铁路机动把前沿的一个集团军调开，再让它沿铁路开进空出来的格；否则移动上去，第 9 回合再打。"],
        ["The enemy is worn out", "A German corps at fatigue* 8–11 attacks at half strength; at 12 it cannot attack. Outside the towns the frost adds 2 fatigue a turn.", "敌人已经疲惫", "疲劳*8—11 的德军进攻只有一半兵力，12 不能进攻；在城镇以外，严寒每回合再加 2 疲劳。"],
      ],
      footnote: ["* Fatigue: it rises with fighting, with being cut off and with the frost; the higher it is, the weaker the unit.", "* 疲劳：打仗、交通线被切断、严寒都会让它上升；越高，部队越打不动。"],
      tip: ["The panel at the top right always says which phase it is.", "右上角的面板会写出现在是哪个阶段。"],
      resultAt: ["settled when turn 9 ends", "第 9 回合结束时结算"],
      // lead, table, rules: from the city table (briefResultSheet, above)
      ...briefResultSheet("counter"),
    },
  },
  campaign: {
    card: [
      "Germany: before the winter, deal the enemy “a last mighty blow”. The Soviet Union: defend the capital on the lines 100–120 km west of Moscow; from 20 October Moscow is under a state of siege.",
      "德方：在冬季到来之前，给敌人“最后一次巨大的打击”。苏方：在莫斯科以西 100—120 公里一线保卫首都；10 月 20 日起，莫斯科实行戒严。",
    ],
    learn: ["all the rules, command decisions, partisans", "全部规则、指挥决策、游击队"],
    print: ["img/splash_kremlin_1941.jpg", "Searchlights and anti-aircraft fire over the Kremlin, 1941", "1941 年克里姆林宫上空的探照灯和高射炮火"],
  },
};
// the heading in the language of the reader: [the original, English, Chinese]
function paperTitle(t) {
  return isZh() ? t[2] : t[1];
}

// ---------------------------------------------------------------- latitude and longitude on the map images
// The routes and places below are stored in latitude and longitude; js/mapdata.js turns them into pixels of the map
// images (B4M_MAP.project), so a new map only needs its own map data.

// ---------------------------------------------------------------- the briefing maps
// The map on the order's sheet is the board map of the side that gives the order (DECISIONS 2026-12-01): the Russians'
// winter map of the Soviet General Staff, the Germans' autumn map of the German General Staff, cut to the places the
// order names. On it the directions of attack the order sets are drawn as a staff officer drew them in coloured pencil,
// from where it sends each formation to its objective, and nothing the order could not know: no front, no pockets, no
// dates (DECISIONS 2026-11-30). Own forces red on the Soviet map: a broad arrow of two pencil edges with hatching
// between them, as on the West Front's plan of the counter-offensive of 30 November 1941 (ЦАМО ф.28 оп.11627 д.988а);
// blue on the German one (H.Dv. 272: own forces blue): an edge and a light wash (inferred: the German start map of
// Typhoon, д.281, has no arrows). An objective gets two pencil rings; a formation its number beside the start of its own
// arrow, with the abbreviation of the time (30 А, Pz.Gr. 3); a place its name in Chinese or English beside the name the
// map prints, and only the places the order names. The samples the user chose and the code they came from:
// 兵棋素材/design/brief_maps_v4 (out/, v4.js, p_counter.js, p_typhoon.js); the old maps of the actual routes are kept
// in 兵棋素材/design/brief_maps_v1. [latitude, longitude]
const BRIEF_PLACES = {
  dukhovshchina: [55.1908, 32.406], kanyutino: [55.5338, 33.2504], kholmZh: [55.5139, 33.4886], vyazma: [55.2107, 34.2912],
  roslavl: [53.95, 32.8833], snopot: [53.8893, 33.673], kirov: [54.0833, 34.3], mosalsk: [54.4873, 34.979], yukhnov: [54.7444, 35.2297],
  yekimovichi: [54.1121, 33.293], spasDemensk: [54.4098, 34.019], glukhov: [51.6783, 33.9093], khinel: [51.9749, 34.2178], sevsk: [52.156, 34.4946],
  dmitrovsk: [52.5055, 35.1415], kromy: [52.6897, 35.7675], orel: [52.9686, 36.0694], mtsensk: [53.2783, 36.575], yampol: [51.9481, 33.7785],
  lokot: [52.5617, 34.5775], bryansk: [53.2425, 34.3667], zhukovka: [53.533, 33.7321], dorogobuzh: [54.9167, 33.3], pogar: [52.5543, 33.2637],
  khvastovichi: [53.4659, 35.0893], yelnya: [54.5667, 33.1667], andreapol: [56.6468, 32.2653], zharkovsky: [55.8479, 32.2627],
  yartsevo: [55.0662, 32.6884], pochep: [52.9288, 33.4544], rzhev: [56.25, 34.3167], kaluga: [54.55, 36.2833], moscow: [55.7558, 37.6178],
  mozhaisk: [55.5167, 36.0333], konakovo: [56.7126, 36.779], yamuga: [56.3918, 36.6634], klin: [56.3339, 36.7125], yakhroma: [56.2833, 37.4833],
  krasnayaPolyana: [56.0229, 37.428], solnechnogorsk: [56.1833, 36.9833], kuznetsovo: [56.1274, 36.6493], kryukovo: [55.975, 37.1667],
  istra: [55.9167, 36.8667], novopetrovskoye: [55.9942, 36.4714], kashira: [54.8333, 38.15], mordves: [54.58, 38.22], venev: [54.35, 38.2667],
  stalinogorsk: [54.0333, 38.2667], uzlovaya: [53.9791, 38.1601], dedilovo: [53.9775, 37.9299], fyodorovskoye: [54.3936, 39.4621],
  mikhailov: [54.2333, 39.0333], yepifan: [53.8267, 38.5522], bogoroditsk: [53.7667, 38.1333], maslovo: [52.7747, 38.4613], yelets: [52.6167, 38.4667],
  kazaki: [52.6237, 38.2704], verkhovye: [52.8106, 37.2391], tula: [54.2, 37.6167], yasnayaPolyana: [54.0762, 37.5263], shchekino: [54.0045, 37.5179],
  kalinin: [56.8578, 35.9219], lobnya: [56.0128, 37.4744], zvenigorod: [55.7297, 36.8556], naroFominsk: [55.3833, 36.7667], aleksin: [54.5, 37.0667],
  ryazan: [54.63, 39.7425], smolensk: [54.7826, 32.0453], bely: [55.8333, 32.9333],
  // the orders' own places: Shostka, Khimki and Skhodnya, where the 16th Army stood east of Kryukovo (Wikipedia); “south of Bely” is a point picked on the map for the order's
  // words (inferred)
  shostka: [51.8667, 33.4833], khimki: [55.8892, 37.445], skhodnya: [55.95, 37.3], southOfBely: [55.6, 33.05],
};
// The map on the sheet is BRIEF_MAP_W × BRIEF_MAP_H pixels of the 1440 × 900 page (on a phone it keeps its shape). Each
// map: the side; its image, cut from the board map drawn twice as large without the start marks
// (兵棋素材/design/brief_maps_v4/crop_game.py) to its window, the pixels of the board map [x, y, width, height]; the
// arrows (the points of the route, a place or [latitude, longitude] for a bend of the pencil; w the width, trim and from
// how far the head stops short of the last point and the tail starts after the first, in pixels of the sheet); the places
// and the formations: the place they belong to, the name [zh, en], obj for an objective (ringed, r the radius), dx, dy from
// the place to the writing and size, in pixels of the sheet, anchor where the writing hangs, lead a pencil line back to the
// place (lx, ly where it leaves the writing); sub the abbreviation of the time; E what changes in English.
const BRIEF_MAP_W = 540,
  BRIEF_MAP_H = 690;
const BRIEF_MAPS = {
  // the orders of 16 and 26 September (routes.md 1.1): Panzer Group 3 with the 9th Army from the Dukhovshchina area,
  // through south of Bely, across the Vyazma – Rzhev road on Vyazma; Panzer Group 4 with the 4th Army along the Roslavl –
  // Moscow road, north by Spas-Demensk on Vyazma; Panzer Group 2 from the Shostka area through Sevsk and Kromy on Orel, and
  // at Bryansk with the 2nd Army
  typhoon: {
    side: "german",
    image: "img/brief_typhoon.webp",
    view: [92, 222, 902, 1152],
    arrows: [
      { pts: ["dukhovshchina", "southOfBely", "vyazma"], w: 10, trim: 16 },
      { pts: ["roslavl", "yekimovichi", "spasDemensk", "vyazma"], w: 10, trim: 16 },
      { pts: ["shostka", "sevsk", "kromy", "orel"], w: 10, trim: 14 },
      { pts: ["sevsk", "bryansk"], w: 7, trim: 16 },
      { pts: ["zhukovka", "bryansk"], w: 7, trim: 16 },
    ],
    places: [
      { at: "vyazma", zh: "维亚济马", en: "Vyazma", obj: 1, dx: 18, dy: 8 },
      { at: "bryansk", zh: "布良斯克", en: "Bryansk", obj: 1, dx: 18, dy: 26 },
      { at: "smolensk", zh: "斯摩棱斯克", en: "Smolensk", dx: -23, dy: 26 },
      { at: "moscow", zh: "莫斯科", en: "Moscow", dx: -4, dy: -12, anchor: "end", size: 17 },
      { at: "dukhovshchina", zh: "杜霍夫希纳", en: "Dukhovshchina", dx: 10, dy: 15 },
      { at: "bely", zh: "别雷", en: "Bely", dx: -12, dy: 5, anchor: "end" },
      { at: "rzhev", zh: "勒热夫", en: "Rzhev", dx: -11, dy: 4, anchor: "end" },
      { at: "roslavl", zh: "罗斯拉夫利", en: "Roslavl", dx: 0, dy: 26, anchor: "middle" },
      { at: "spasDemensk", zh: "斯帕斯-杰缅斯克", en: "Spas-Demensk", dx: 14, dy: 14 },
      { at: "shostka", zh: "绍斯特卡", en: "Shostka", dx: -12, dy: 5, anchor: "end" },
      { at: "sevsk", zh: "谢夫斯克", en: "Sevsk", dx: 9, dy: 20 },
      { at: "kromy", zh: "克罗梅", en: "Kromy", dx: 8, dy: 17 },
      { at: "orel", zh: "奥廖尔", en: "Orel", dx: 6, dy: -16 },
    ],
    armies: [
      { at: "dukhovshchina", zh: "第3装甲集群", en: "Panzer Group 3", sub: "Pz.Gr. 3", dx: -12, dy: 35, size: 17, E: { dx: -15, size: 14.5 } },
      { at: "dukhovshchina", zh: "会同第9集团军", en: "with 9th Army", sub: "9. Armee", dx: -12, dy: 48, size: 13 },
      { at: "roslavl", zh: "第4装甲集群", en: "Panzer Group 4", sub: "Pz.Gr. 4", dx: -76, dy: 45, size: 17 },
      { at: "roslavl", zh: "会同第4集团军", en: "with 4th Army", sub: "4. Armee", dx: -76, dy: 58, size: 13 },
      { at: "zhukovka", zh: "第2集团军", en: "2nd Army", sub: "2. Armee", dx: 40, dy: 8, size: 17, lead: 1, lx: -3, ly: -5 },
      { at: "shostka", zh: "第2装甲集群", en: "Panzer Group 2", sub: "Pz.Gr. 2", dx: 8, dy: 21, size: 17 },
    ],
  },
  // the plan of 30 November and the directive of 3 December (Sokolovsky 1964, pp. 181–184): the 30th Army round Klin from
  // the north-west, the 1st Shock Army from the south; the 20th Army along Khimki – Solnechnogorsk; the 16th Army by
  // Kryukovo on Istra; the 50th Army on Shchekino; Belov on Stalinogorsk (Novomoskovsk); the 10th Army by Mikhailov on
  // Stalinogorsk and Uzlovaya (routes.md 1.2). The 13th Army belongs to the South-Western Front, not to this plan.
  counter: {
    side: "soviet",
    image: "img/brief_counter.webp",
    view: [598, 128, 620, 792],
    // bends of the pencil picked on this map: the 30th comes on Klin from the north; the 20th keeps east of Kryukovo, by
    // Lobnya; the 16th goes through the true Kryukovo (its sign is moved off the middle of its hex); the 10th comes on
    // Uzlovaya below Stalinogorsk, where Belov's arrow ends
    arrows: [
      { pts: ["konakovo", [56.5244, 36.759], "klin"], w: 8, trim: 15, from: 6 },
      { pts: ["yakhroma", "klin"], w: 8, trim: 15, from: 4 },
      { pts: ["khimki", [56.1614, 37.2092], "solnechnogorsk"], w: 6.5, trim: 13, from: 9 },
      { pts: ["skhodnya", BRIEF_PLACES.kryukovo, "istra"], w: 6.5, trim: 13 },
      { pts: ["tula", "shchekino"], w: 6, trim: 12, from: 10 },
      { pts: ["kashira", "venev", "stalinogorsk"], w: 8, trim: 13 },
      { pts: ["fyodorovskoye", "mikhailov", [53.9371, 38.5424], "uzlovaya"], w: 8, trim: 11 },
    ],
    places: [
      { at: "klin", zh: "克林", en: "Klin", obj: 1, r: 12, dx: -16, dy: 5, anchor: "end" },
      { at: "solnechnogorsk", zh: "索尔涅奇诺戈尔斯克", en: "Solnechnogorsk", obj: 1, r: 10, dx: -52, dy: 24, anchor: "end", size: 15, lead: 1, lx: 3, ly: -5 },
      { at: "kryukovo", zh: "克留科沃", en: "Kryukovo", obj: 1, r: 9, dx: -16, dy: 18, anchor: "end", size: 14, E: { dy: 17 } },
      { at: "istra", zh: "伊斯特拉", en: "Istra", obj: 1, r: 10, dx: -14, dy: 22, anchor: "end" },
      { at: "khimki", zh: "希姆基", en: "Khimki", dx: 8, dy: 19, size: 14 },
      { at: "moscow", zh: "莫斯科", en: "Moscow", dx: 60, dy: 42, anchor: "middle", size: 17 },
      { at: "tula", zh: "图拉", en: "Tula", dx: -23, dy: 48, anchor: "end" },
      { at: "shchekino", zh: "谢基诺", en: "Shchekino", obj: 1, r: 9, dx: -40, dy: 5, anchor: "end" },
      { at: "stalinogorsk", zh: "斯大林诺戈尔斯克", en: "Stalinogorsk", obj: 1, r: 8, dx: -22, dy: -42, anchor: "end", lead: 1, lx: 2, ly: -5 },
      { at: "uzlovaya", zh: "乌兹洛瓦亚", en: "Uzlovaya", obj: 1, r: 8, dx: -40, dy: 52, anchor: "end", lead: 1, lx: 2, ly: -6 },
      { at: "bogoroditsk", zh: "博戈罗季茨克", en: "Bogoroditsk", obj: 1, r: 10, dx: 28, dy: 23 },
    ],
    armies: [
      { at: "konakovo", zh: "第30集团军", en: "30th Army", sub: "30 А", dx: 23, dy: 21 },
      { at: "yakhroma", zh: "突击第1集团军", en: "1st Shock Army", sub: "1 Уд. А", dx: 14, dy: 6 },
      { at: "khimki", zh: "第20集团军", en: "20th Army", sub: "20 А", dx: 52, dy: 26 },
      { at: "skhodnya", zh: "第16集团军", en: "16th Army", sub: "16 А", dx: -112, dy: 68 },
      { at: "tula", zh: "第50集团军", en: "50th Army", sub: "50 А", dx: -16, dy: -10, anchor: "end" },
      { at: "kashira", zh: "别洛夫集群", en: "Belov's group", sub: "гр. Белова", dx: 16, dy: -6, E: { dx: 12 } },
      { at: "fyodorovskoye", zh: "第10集团军", en: "10th Army", sub: "10 А", dx: -8, dy: -14, anchor: "end" },
    ],
  },
};
// where the full map (v1.11.15) prints the sign of a place, in pixels of the board map, when that is not on the true
// place: a town of the game keeps its sign inside its hex, a small place is moved off the middle of a hex or out of a
// town (tools/maprender.js, townSites and placeSites); rings and arrows go to the sign the reader sees (Khimki's sign is
// moved out of Moscow: the 20th Army's arrow starts there and bends north of the Kryukovo ring, clear of the printed names)
const BRIEF_SIGNS = {
  moscow: [907.4, 401.2], klin: [814.4, 256.3], tula: [918.5, 805.7], kryukovo: [838, 326], khimki: [860.5, 334], shchekino: [884, 834], venev: [997, 735],
  vyazma: [426.2, 515.9], bryansk: [423.6, 1007.8], rzhev: [473.7, 261.4], smolensk: [138.6, 580.8], roslavl: [225.5, 816.9], spasDemensk: [376, 718],
};
// the pencils: own colour, the light wash of it, the pencil for names that are not objectives, the slant of the hatching
const BRIEF_PENS = {
  soviet: { own: "#c8102e", wash: "rgba(200,16,46,", ink: "#3a3436", slant: -40 },
  german: { own: "#1e46aa", wash: "rgba(30,70,170,", ink: "#2e2a26", slant: 35 },
};
// a place (its sign on the map, else its true place) or [latitude, longitude], in pixels of the board map
function briefPoint(p) {
  return "string" === typeof p ? BRIEF_SIGNS[p] || B4M_MAP.project.apply(B4M_MAP, BRIEF_PLACES[p]) : B4M_MAP.project.apply(B4M_MAP, p);
}
// Catmull–Rom through the points, so that a route bends as a pencil does
function briefSmooth(pts, per) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(function (j) {
        return 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      }));
    }
  }
  return (out.push(pts[pts.length - 1]), out);
}
function briefF(n) {
  return n.toFixed(1);
}
// a broad arrow along the smoothed route S, w wide: its outline (the two edges round a head of 2.2 w) and its head; the
// tail a little narrower, as a pencil starts
function briefArrowShape(S, w, head) {
  const n = S.length - 1, f = function (q) { return briefF(q[0]) + "," + briefF(q[1]); };
  let acc = 0, k = n;
  for (let j = n; j > 0; j--) if (((acc += Math.hypot(S[j][0] - S[j - 1][0], S[j][1] - S[j - 1][1])), acc >= head)) { k = j - 1; break; }
  const body = S.slice(0, k + 1), le = [], ri = [];
  for (let i = 0; i < body.length; i++) {
    const a = body[Math.max(0, i - 1)], b = body[Math.min(body.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, ww = (w / 2) * (0 === i ? 0.7 : 1);
    le.push([body[i][0] - ty * ww, body[i][1] + tx * ww]);
    ri.push([body[i][0] + ty * ww, body[i][1] - tx * ww]);
  }
  const tip = S[n], base = body[body.length - 1], bb = body[Math.max(0, body.length - 3)], l = Math.hypot(base[0] - bb[0], base[1] - bb[1]) || 1, tx = (base[0] - bb[0]) / l, ty = (base[1] - bb[1]) / l, hw = 1.1 * w,
    h1 = [base[0] - ty * hw, base[1] + tx * hw], h2 = [base[0] + ty * hw, base[1] - tx * hw];
  return {
    outline: "M" + le.map(f).join(" L") + " L" + f(h1) + " L" + f(tip) + " L" + f(h2) + " L" + ri.slice().reverse().map(f).join(" L") + " Z",
    head: "M" + f(h1) + " L" + f(tip) + " L" + f(h2) + " Z",
  };
}
// the map of an order: the window of the board map with the pencil work on it, as an <svg> that fills its box
function briefMapSvg(key) {
  const M = BRIEF_MAPS[key], pen = BRIEF_PENS[M.side], su = "soviet" === M.side, v = M.view, s = v[2] / BRIEF_MAP_W, id = "bm_" + key, zh = isZh(), f = briefF,
    hatch = function (n, step, width) {
      return '<pattern id="' + id + n + '" width="' + f(step * s) + '" height="' + f(step * s) + '" patternUnits="userSpaceOnUse" patternTransform="rotate(' + pen.slant + ')"><line x1="0" y1="0" x2="0" y2="' + f(step * s) + '" style="stroke:' + pen.own + ";stroke-width:" + f(width * s) + ';opacity:.9"/></pattern>';
    };
  let g =
    "<defs>" + (su ? hatch("h", 5, 1.7) + hatch("H", 3, 1.5) : "") +
    '<filter id="' + id + 'f" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="' + (0.09 / s).toFixed(3) + '" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="' + f(1.8 * s) + '" xChannelSelector="R" yChannelSelector="G"/></filter></defs>' +
    '<rect x="' + v[0] + '" y="' + v[1] + '" width="' + v[2] + '" height="' + v[3] + '" style="fill:#ece8dc"/><image href="' + M.image + '" x="' + v[0] + '" y="' + v[1] + '" width="' + v[2] + '" height="' + v[3] + '" preserveAspectRatio="none"/>';
  // the arrows: on the Soviet map two edges with hatching between them, the head hatched closer; on the German an edge
  // and a wash, the head darker; a white rim keeps them clear of the map under them
  for (const a of M.arrows) {
    const pts = a.pts.map(briefPoint), n = pts.length - 1;
    if (a.trim) {
      const q = pts[n - 1], r = pts[n], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      pts[n] = [r[0] - ((r[0] - q[0]) / l) * a.trim * s, r[1] - ((r[1] - q[1]) / l) * a.trim * s];
    }
    if (a.from) {
      const q = pts[0], r = pts[1], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
      pts[0] = [q[0] + ((r[0] - q[0]) / l) * a.from * s, q[1] + ((r[1] - q[1]) / l) * a.from * s];
    }
    const w = a.w * s, sh = briefArrowShape(briefSmooth(pts, 14), w, 2.1 * w),
      edge = function (width, opacity, dx, dy) {
        return '<path d="' + sh.outline + '" style="fill:none;stroke:' + pen.own + ";stroke-width:" + f(width * s) + ";stroke-linejoin:round;opacity:" + opacity + '" transform="translate(' + f(dx * s) + "," + f(dy * s) + ')"/>';
      };
    g +=
      '<g class="bm_arrow" filter="url(#' + id + 'f)"><path d="' + sh.outline + '" style="fill:none;stroke:rgba(255,255,255,.6);stroke-width:' + f(5 * s) + ';stroke-linejoin:round"/>' +
      (su
        ? '<path d="' + sh.outline + '" style="fill:' + pen.wash + '.10)"/><path d="' + sh.outline + '" style="fill:url(#' + id + 'h)"/><path d="' + sh.head + '" style="fill:' + pen.wash + '.35)"/><path d="' + sh.head + '" style="fill:url(#' + id + 'H)"/>' + edge(2.4, 1, 0, 0) + edge(0.9, 0.55, 1, -0.8)
        : '<path d="' + sh.outline + '" style="fill:' + pen.wash + '.30)"/><path d="' + sh.head + '" style="fill:' + pen.wash + '.62)"/>' + edge(2.4, 1, 0, 0) + edge(0.9, 0.5, -0.9, 0.9)) +
      "</g>";
  }
  // the objectives: two pencil rings, not quite on each other
  for (const t of M.places) {
    if (!t.obj) continue;
    const q = briefPoint(t.at), r = (t.r || 13) * s;
    g +=
      '<g class="bm_ring" filter="url(#' + id + 'f)" style="fill:none;stroke:' + pen.own + '"><ellipse cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" rx="' + f(r) + '" ry="' + f(0.9 * r) + '" style="stroke-width:' + f(2.2 * s) + '"/>' +
      '<ellipse cx="' + f(q[0] + 1.2 * s) + '" cy="' + f(q[1] - 0.8 * s) + '" rx="' + f(1.06 * r) + '" ry="' + f(0.94 * r) + '" transform="rotate(-12 ' + f(q[0]) + " " + f(q[1]) + ')" style="stroke-width:' + f(s) + ';opacity:.7"/></g>';
  }
  // the writing, in pencil: the name (in Chinese or English) with a white rim, the abbreviation of the time beside it
  const word = function (t0, color, dflt) {
    const t = zh || !t0.E ? t0 : Object.assign({}, t0, t0.E), size = t.size || dflt, q = briefPoint(t.at), x = q[0] + t.dx * s, y = q[1] + t.dy * s;
    let h = "";
    if (t.lead) {
      const lx = undefined !== t.lx ? x + t.lx * s : x, ly = undefined !== t.ly ? y + t.ly * s : y - 0.35 * size * s;
      h += '<path class="bm_lead" d="M' + f(lx) + "," + f(ly) + " L" + f(q[0]) + "," + f(q[1]) + '" style="fill:none;stroke:' + color + ";stroke-width:" + f(1.1 * s) + ';opacity:.85"/>';
    }
    return (
      h + '<text class="bm_w" x="' + f(x) + '" y="' + f(y) + '" style="font-size:' + f(size * s) + "px;fill:" + color + ";stroke-width:" + f(3.6 * s) + "px;text-anchor:" + (t.anchor || "start") + '">' + (zh ? t.zh : t.en) +
      (t.sub ? '<tspan class="bm_sub" dx="' + f(4 * s) + '" style="font-size:' + f(0.72 * size * s) + 'px">' + t.sub + "</tspan>" : "") + "</text>"
    );
  };
  for (const t of M.places) g += word(t, t.obj ? pen.own : pen.ink, 16);
  for (const t of M.armies) g += word(t, pen.own, 19);
  return '<svg viewBox="' + v.join(" ") + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + L("Map of the operation", "作战要图") + '">' + g + "</svg>";
}
