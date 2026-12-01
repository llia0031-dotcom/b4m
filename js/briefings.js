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
    learn: ["zones of control, odds, the special movement of the motorised corps", "控制区、兵力比、摩托化军特殊移动"],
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
        "Blue: the directions of attack the order sets; the pincers are to close at Vyazma and Bryansk.",
        "蓝：命令规定的突击方向；钳形在维亚济马、布良斯克合拢。",
      ],
      steps: [
        ["Two turns only", "The game is settled when turn 2 ends.", "只有 2 个回合", "第 2 回合结束就结算胜负。"],
        ["Turn 1 · set-up", "Put one German corps on each black cross: your start line.", "第 1 回合 · 部署", "把 22 个军各放到一个黑十字格上：这就是出发阵地。"],
        ["Turn 1 · combat", "Attack the Soviet line and open gaps.", "第 1 回合 · 战斗", "进攻苏军防线，打开缺口。"],
        ["Turn 1 · movement", "Drive into the gaps. A unit entering an enemy zone of control* must stop.", "第 1 回合 · 移动", "部队冲进缺口。一进入敌方控制区*就必须停下。"],
        ["Turn 2 · special movement", "Only the motorised corps move. Go round behind the Soviet armies and close the ring.", "第 2 回合 · 特殊移动", "只有摩托化军能动。从两翼绕到苏军背后，合拢包围圈。"],
        ["Turn 2 · combat, movement", "Destroy the armies inside the ring and take the towns.", "第 2 回合 · 战斗、移动", "歼灭圈内苏军，占领城市。"],
      ],
      footnote: ["* Zone of control: the 6 hexes round a unit.", "* 控制区：每支部队周围的 6 个格子。"],
      tip: ["The panel at the top right always says which phase it is.", "右上角的面板会写出现在是哪个阶段。"],
      resultAt: ["settled when turn 2 ends", "第 2 回合结束时结算"],
      lead: [
        "Take <u>5 towns</u> and you equal 17 October 1941; take more and you win.",
        "拿下 <u>5 座城</u>，就和 1941 年 10 月 17 日的史实持平；拿得更多，你就赢。",
      ],
      table: [
        ["Soviet town points", "Result", "苏军手里的城市点数", "结果", "hd"],
        ["7 or fewer", "major German victory", "7 点或更少", "德军大胜"],
        ["8–9", "German victory", "8—9 点", "德军胜"],
        ["10", "as in 1941", "10 点", "和史实一样", "hist"],
        ["11–12", "Soviet victory", "11—12 点", "苏军胜"],
        ["13 or more", "major Soviet victory", "13 点或更多", "苏军大胜"],
        ["Moscow taken", "decisive German victory", "占领莫斯科", "德军决定性胜利", "end"],
      ],
      rules: [
        "The 5 towns the Germans took by 17 October 1941: Vyazma, Bryansk, Rzhev, Kaluga, Orel.<br>Points: Moscow 5, Tula 3, any other town 1. The Russians start with 15 and held 10 on 17 October.",
        "史实上拿下的 5 座城：维亚济马、布良斯克、勒热夫、卡卢加、奥廖尔。<br>点数：莫斯科 5，图拉 3，其他每座 1。开局苏军 15 点；10 月 17 日只剩 10 点。",
      ],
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
      mission: [
        "Smash the striking groups of Army Group Centre on both flanks of the capital and lift the direct threat to Moscow: in the north towards <u>Klin – Solnechnogorsk – Istra</u>, in the south towards <u>Uzlovaya – Bogoroditsk</u>.",
        "在首都两翼粉碎“中央”集团军群的突击集团，解除对莫斯科的直接威胁：北面打<u>克林—索尔涅奇诺戈尔斯克—伊斯特拉</u>，南面直插<u>乌兹洛瓦亚—博戈罗季茨克</u>。",
      ],
      // the tasks of the plan and of the directive of 3 December as Sokolovsky (1964, pp. 181–184) quotes them: only what
      // could be written on 3 December, nothing of the game (turns, hexes, rules: they go on the sheet of notes)
      tasks: [
        ["30th and 1st Shock Armies: outflank Klin from the north-west and from the south, encircle and destroy the Klin group, take Klin.", "第 30 集团军、突击第 1 集团军：从西北、南面两路迂回克林，合围并歼灭克林集团，夺取克林。"],
        ["20th Army: the main blow with its left flank, along Khimki – Solnechnogorsk. 16th Army: on the morning of 7 December, take Kryukovo; main forces on Istra.", "第 20 集团军：以左翼沿希姆基—索尔涅奇诺戈尔斯克方向实施主要突击。第 16 集团军：12 月 7 日晨转入反攻，夺取克留科沃，主力向伊斯特拉方向进攻。"],
        ["10th Army and Belov's group: strike on Stalinogorsk and Uzlovaya, into Guderian's flank and rear.", "第 10 集团军、别洛夫集群：向斯大林诺戈尔斯克、乌兹洛瓦亚突击，直插古德里安的侧后。"],
        ["50th Army: from 8 December, strike south on Shchekino. 5th, 33rd, 43rd and 49th Armies: attack with limited aims and pin down the enemy facing them.", "第 50 集团军：12 月 8 日起向南突击谢基诺。第 5、第 33、第 43、第 49 集团军：以有限目标进攻，牢牢牵制当面之敌。"],
      ],
      // the enemy as the plan names him (p. 181: “обе ударные группировки противника”; the counter-offensive “без паузы”)
      situation: [
        "<b>The enemy</b>: the two striking groups of Army Group Centre stand before the capital, the Klin – Solnechnogorsk group in the north and Guderian's 2nd Panzer Army in the south. Go over from the defence to the counter-offensive without a pause. <b>Destroy the German invaders!</b>",
        "<b>敌情</b>：“中央”集团军群的两个突击集团逼近首都：北面是克林—索尔涅奇诺戈尔斯克集团，南面是古德里安的第 2 装甲集团军。由防御直接转入反攻，不作间歇。<b>消灭德国侵略者！</b>",
      ],
      // p. 184: “план … был утвержден Ставкой Верховного Главнокомандования”
      note: ["The front's plan of 30 November has been approved by the Supreme Command.", "方面军 11 月 30 日的计划，已经最高统帅部大本营批准。"],
      map: "counter",
      // what the plan sets, not what happened (DECISIONS 2026-11-30)
      legend: [
        "Red: the directions of attack the plan sets, and their objectives.",
        "红：计划规定的突击方向和目标。",
      ],
      steps: [
        ["Turn 8 · you move first", "The Germans have no turn 8; then come their turn 9 and yours.", "第 8 回合 · 你先走", "德方没有第 8 回合；之后是德方和你的第 9 回合。"],
        ["Each of your turns", "Reinforcements → replacements → rail moves → combat → movement. You fight before you move.", "你每回合的顺序", "增援 → 补充兵员 → 铁路机动 → 战斗 → 移动。先打仗，后移动。"],
        ["Reinforcements", "Turn 8: 3 ski battalions and 2 new partisan bands. Turn 9: 1 new band.", "增援", "第 8 回合：3 个滑雪营、2 支新游击队。第 9 回合：1 支新游击队。"],
        ["Second line", "The 20th Army and the 2nd Guards Cavalry Corps cannot attack in turn 8.", "第二梯队", "第 20 集团军和近卫骑兵第 2 军第 8 回合打不了仗。"],
        ["The enemy is worn out", "A German corps at fatigue* 8–11 attacks at half strength; at 12 it cannot attack. Outside the towns the frost adds 2 fatigue a turn.", "敌人已经疲惫", "疲劳*8—11 的德军进攻只有一半兵力，12 不能进攻；在城镇以外，严寒每回合再加 2 疲劳。"],
      ],
      footnote: ["* Fatigue: it rises with fighting, with being cut off and with the frost; the higher it is, the weaker the unit.", "* 疲劳：打仗、交通线被切断、严寒都会让它上升；越高，部队越打不动。"],
      tip: ["The panel at the top right always says which phase it is.", "右上角的面板会写出现在是哪个阶段。"],
      resultAt: ["settled when turn 9 ends", "第 9 回合结束时结算"],
      lead: [
        "Hold <u>Moscow, Tula and Ryazan</u> and you equal 15 December 1941; every town you retake on top of them is a victory.",
        "守住<u>莫斯科、图拉、梁赞</u>，就和 1941 年 12 月 15 日的史实持平；在这之外每收复一座城，就是红军的胜利。",
      ],
      table: [
        ["Soviet town points", "Result", "苏军手里的城市点数", "结果", "hd"],
        ["12 or more", "major Soviet victory", "12 点或更多", "苏军大胜"],
        ["10–11", "Soviet victory", "10—11 点", "苏军胜"],
        ["9", "as in 1941", "9 点", "和史实一样", "hist"],
        ["7–8", "German victory", "7—8 点", "德军胜"],
        ["6 or fewer", "major German victory", "6 点或更少", "德军大胜"],
        ["Moscow lost", "decisive German victory", "莫斯科失守", "德军决定性胜利", "end"],
      ],
      rules: [
        "Points: Moscow 5, Tula 3, any other town 1. On 15 December 1941 the Red Army held Moscow, Tula and Ryazan: 9 points.",
        "点数：莫斯科 5，图拉 3，其他每座 1。1941 年 12 月 15 日红军手里是莫斯科、图拉、梁赞，共 9 点。",
      ],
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
// The directions of attack the order sets, from where it sends each army to its objective (DECISIONS 2026-11-30: the
// map of an order shows the order, not what happened), drawn as a staff officer of 1941 drew them: a broad arrow in
// coloured pencil, outlined and hatched. The maps of the routes as they happened (兵棋素材/design/routes/routes.json)
// are kept in 兵棋素材/design/brief_maps_v1. Both armies drew the Germans in blue and the Russians in red (German
// H.Dv. 272: own forces blue, the enemy red; Soviet maps: own red, enemy blue). A map may have a front ({pts, color,
// shift}) and pockets; these two have none. [latitude, longitude]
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
  ryazan: [54.63, 39.7425],
  // the orders' own places: Shostka, Khimki and Skhodnya, where the 16th Army stood east of Kryukovo (Wikipedia); “south of Bely” is a point picked on the map for the order's
  // words (inferred)
  shostka: [51.8667, 33.4833], khimki: [55.8892, 37.445], skhodnya: [55.95, 37.3], southOfBely: [55.6, 33.05],
};
const BRIEF_MAPS = {
  typhoon: {
    image: "img/map_german_autumn.webp",
    view: [110, 20, 900, 1119],
    own: "#2b3a7a",
    enemy: "#b0302a",
    // the orders of 16 and 26 September (routes.md 1.1): Panzer Group 3 from the Dukhovshchina area, through south of
    // Bely, across the Vyazma – Rzhev road on Vyazma; Panzer Group 4 along the Roslavl – Moscow road, north by
    // Spas-Demensk on Vyazma; Panzer Group 2 from the Shostka area through Sevsk and Kromy on Orel, and at Bryansk with
    // the 2nd Army. No front, no pockets, no dates: nothing the order could not know.
    pockets: [],
    arrows: [
      { pts: ["dukhovshchina", "southOfBely", "vyazma"], w: 26, trim: 26 },
      { pts: ["roslavl", "yekimovichi", "spasDemensk", "vyazma"], w: 26, trim: 26 },
      { pts: ["shostka", "sevsk", "kromy", "orel"], w: 26, trim: 20 },
      { pts: ["sevsk", "bryansk"], w: 18, trim: 20 },
      { pts: ["zhukovka", "bryansk"], w: 16, trim: 20 },
    ],
    // [place, dx, dy, English, Chinese, class]
    labels: [
      ["kanyutino", -74, -32, "Pz.Gr. 3", "第3装甲集群", "own"],
      ["yekimovichi", -60, 50, "Pz.Gr. 4", "第4装甲集群", "own"],
      ["dmitrovsk", 0, 57, "Pz.Gr. 2", "第2装甲集群", "own"],
      ["zhukovka", -79, -42, "2. Armee", "第2集团军", "own small"],
    ],
    // the names in Chinese under the German names of the map
    towns: [["vyazma", 33, "维亚济马"], ["bryansk", 35, "布良斯克"], ["rzhev", 57, "勒热夫"], ["kaluga", 44, "卡卢加"], ["orel", -37, "奥廖尔"], ["moscow", 45, "莫斯科"], ["mozhaisk", 27, "莫扎伊斯克"]],
  },
  counter: {
    image: "img/map_soviet_winter.webp",
    view: [600, -10, 640, 830],
    own: "#b0302a",
    enemy: "#2b3a7a",
    // the plan of 30 November and the directive of 3 December (Sokolovsky 1964, pp. 181–184): 30th Army round Klin
    // from the north-west, 1st Shock Army from the south; 20th Army along Khimki – Solnechnogorsk; 16th Army by Kryukovo
    // on Istra; 50th Army on Shchekino; Belov on Stalinogorsk (Novomoskovsk) and Uzlovaya; 10th Army by Mikhailov on
    // Uzlovaya. The 13th Army belongs to the South-Western Front, not to this plan. No front, no dates.
    pockets: [],
    arrows: [
      { pts: ["konakovo", "yamuga", "klin"], w: 22, trim: 18 },
      { pts: ["yakhroma", "klin"], w: 22, trim: 18 },
      { pts: ["khimki", "solnechnogorsk"], w: 14, trim: 10 },
      { pts: ["skhodnya", "kryukovo", "istra"], w: 14, trim: 6 },
      { pts: ["tula", "shchekino"], w: 14, trim: 10 },
      { pts: ["kashira", "venev", "stalinogorsk"], w: 20, trim: 18 },
      { pts: ["fyodorovskoye", "mikhailov", "uzlovaya"], w: 22, trim: 18 },
    ],
    labels: [
      ["konakovo", 20, 40, "30 A", "第30集团军", "own"],
      ["yakhroma", 34, -6, "1 Ud. A", "突击第1集团军", "own"],
      ["khimki", 50, -30, "20 A", "第20集团军", "own"],
      ["kryukovo", -170, 74, "16 A", "第16集团军", "own"],
      ["tula", -185, 40, "50 A", "第50集团军", "own small"],
      ["kashira", 18, -14, "Belov", "别洛夫集群", "own"],
      ["mikhailov", -60, 80, "10 A", "第10集团军", "own"],
    ],
    towns: [["klin", 30, "克林"], ["istra", 30, "伊斯特拉"], ["moscow", 45, "莫斯科"], ["tula", 36, "图拉"], ["mikhailov", 30, "米哈伊洛夫"], ["ryazan", 36, "梁赞"]],
  },
};
function briefPoint(p) {
  return B4M_MAP.project.apply(B4M_MAP, "string" === typeof p ? BRIEF_PLACES[p] : p);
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
// a broad arrow: a band (outline, paper, hatching) along the route and a solid head
function briefArrow(a, color) {
  const pts = a.pts.map(briefPoint);
  if (a.trim) {
    const q = pts[pts.length - 2], r = pts[pts.length - 1], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
    pts[pts.length - 1] = [r[0] - ((r[0] - q[0]) / l) * a.trim, r[1] - ((r[1] - q[1]) / l) * a.trim];
  }
  const W = a.w * 1.45, S = briefSmooth(pts, 12), n = S.length - 1, head = W * 1.7;
  let acc = 0, k = n;
  for (let j = n; j > 0; j--) if (((acc += Math.hypot(S[j][0] - S[j - 1][0], S[j][1] - S[j - 1][1])), acc >= head)) { k = j - 1; break; }
  const f = function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); },
    body = "M" + S.slice(0, k + 1).map(f).join(" L"),
    tip = S[n], base = S[k];
  let tx = tip[0] - base[0], ty = tip[1] - base[1];
  const l = Math.hypot(tx, ty) || 1;
  ((tx /= l), (ty /= l));
  const hw = 0.95 * W, head1 = [base[0] - ty * hw, base[1] + tx * hw], head2 = [base[0] + ty * hw, base[1] - tx * hw];
  return (
    '<g filter="url(#st_pencil)"><path d="' + body + '" style="fill:none;stroke:' + color + ";stroke-width:" + (W + 8) + ';stroke-linejoin:round"/>' +
    '<path d="' + body + '" style="fill:none;stroke:#efe9d6;stroke-width:' + W + ';stroke-linejoin:round"/>' +
    '<path d="' + body + '" style="fill:none;stroke:url(#st_hatch_' + (color === BRIEF_MAPS.typhoon.own ? "blue" : "red") + ");stroke-width:" + W + ';stroke-linejoin:round"/>' +
    '<path d="M' + f(head1) + " L" + f(tip) + " L" + f(head2) + ' Z" style="fill:' + color + ";stroke:" + color + ';stroke-width:3;stroke-linejoin:round"/></g>'
  );
}
function briefMapSvg(key) {
  const M = BRIEF_MAPS[key],
    own = M.own,
    enemy = M.enemy,
    lineColor = M.front && "enemy" === M.front.color ? enemy : own,
    poly = function (list, shift) {
      return "M" + list.map(function (p) { const q = briefPoint(p); return (q[0] + shift[0]).toFixed(1) + "," + (q[1] + shift[1]).toFixed(1); }).join(" L");
    };
  let g = "";
  // the front: a line with short strokes on the side of the enemy of whoever holds it
  if (M.front) {
    const front = poly(M.front.pts, M.front.shift);
    g += '<g filter="url(#st_pencil)"><path d="' + front + '" style="fill:none;stroke:' + lineColor + ';stroke-width:5"/>' +
      '<path d="' + front + '" style="fill:none;stroke:' + lineColor + ';stroke-width:16;stroke-dasharray:3 12;opacity:.8" transform="translate(-7,0)"/></g>';
  }
  for (const p of M.pockets) g += '<path d="' + poly(p, [0, 0]) + ' Z" filter="url(#st_pencil)" style="fill:url(#st_hatch_red);stroke:' + enemy + ';stroke-width:3.5;stroke-dasharray:12 7"/>';
  for (const a of M.arrows) g += briefArrow(a, own);
  for (const t of M.labels) {
    const q = briefPoint(t[0]);
    g += '<text x="' + (q[0] + t[1]).toFixed(0) + '" y="' + (q[1] + t[2]).toFixed(0) + '" class="bm_l ' + t[5] + '" style="fill:' + ("front" === t[5] ? lineColor : "pocket" === t[5] ? enemy : own) + '">' + L(t[3], t[4]) + "</text>";
  }
  if (isZh())
    for (const t of M.towns) {
      const q = briefPoint(t[0]);
      g += '<text x="' + q[0].toFixed(0) + '" y="' + (q[1] + t[1]).toFixed(0) + '" class="bm_t">' + t[2] + "</text>";
    }
  return (
    '<svg viewBox="' + M.view.join(" ") + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + L("Map of the operation", "作战要图") + '">' +
    '<rect x="-400" y="-400" width="2400" height="2000" style="fill:#e4dcb4"/>' +
    '<image href="' + M.image + '" x="0" y="0" width="' + B4M_MAP.image.w + '" height="' + B4M_MAP.image.h + '" style="filter:sepia(.3) contrast(.92) brightness(1.03)"/>' +
    '<rect x="-400" y="-400" width="2400" height="2000" style="fill:rgba(246,243,232,.3)"/>' +
    g + "</svg>"
  );
}
// the aspect of a briefing map (its column is as wide as the map needs)
function briefMapAspect(key) {
  const v = BRIEF_MAPS[key].view;
  return v[2] / v[3];
}
