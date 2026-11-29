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
    "《共青团真理报》1942 年 1 月 13 日：“希特勒的野蛮匪徒休想掩盖他们在雅斯纳亚波利亚纳的罪行”",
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
      label: ["Staritsa: the school burned by the Germans, 2 January 1942 (photo B. Vdovenko)", "斯塔里察：被德军烧毁的学校，1942 年 1 月 2 日（B. 弗多文科摄）"],
    },
    {
      id: "menu_print_church",
      src: "img/new_jerusalem_1942.jpg",
      caption: "Истра. Развалины Ново-Иерусалимского монастыря, взорванного немецко-фашистскими захватчиками при отступлении. Фото С. Иванова-Аллилуева (Фотохроника ТАСС).",
      label: [
        "Istra: the ruins of the New Jerusalem Monastery, blown up by the Germans as they fell back (photo S. Ivanov-Alliluev, TASS)",
        "伊斯特拉：新耶路撒冷修道院的废墟，德军撤退时炸毁（С. 伊万诺夫—阿利卢耶夫摄，塔斯社）",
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
    learn: ["zones of control, odds, special panzer movement", "控制区、兵力比、装甲军特殊移动"],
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
      tasks: [
        ["Panzer Group 3: from Dukhovshchina, break through south of Bely and turn on Vyazma.", "装甲第 3 集群：从杜霍夫希纳出发，在别雷以南突破，转向维亚济马。"],
        ["Panzer Group 4: from Roslavl, break through along the Warsaw highway and, by Yukhnov, go north to Vyazma.", "装甲第 4 集群：从罗斯拉夫利沿华沙公路突破，经尤赫诺夫，北上维亚济马。"],
        ["Panzer Group 2: two days earlier, on 30 September, through Sevsk to Orel, then back to close the ring at Bryansk with the 2nd Army.", "装甲第 2 集群：9 月 30 日先发，经谢夫斯克攻奥廖尔，回头会同第 2 集团军合围布良斯克。"],
      ],
      note: ["Only two turns: from turn 3 the autumn rain turns the roads to mud, and units move one hex at a time.", "只有两个回合：第 3 回合起秋雨成泥，每次只能走 1 格。"],
      map: "typhoon",
      legend: [
        "Blue: the German advance as it happened, 30 September – 12 October. Red: the Soviet front on 1 October and the three pockets.",
        "蓝：德军实际推进路线（9 月 30 日—10 月 12 日）。红：10 月 1 日苏军前沿和三个包围圈。",
      ],
      steps: [
        ["Turn 1 · set-up", "Put one German corps on each black cross: your start line.", "第 1 回合 · 部署", "把 22 个军各放到一个黑十字格上：这就是出发阵地。"],
        ["Turn 1 · combat", "Attack the Soviet line and open gaps.", "第 1 回合 · 战斗", "进攻苏军防线，打开缺口。"],
        ["Turn 1 · movement", "Drive into the gaps. A unit entering an enemy zone of control* must stop.", "第 1 回合 · 移动", "部队冲进缺口。一进入敌方控制区*就必须停下。"],
        ["Turn 2 · special movement", "Only the panzer corps move. Go round behind the Soviet armies and close the ring.", "第 2 回合 · 特殊移动", "只有装甲军能动。从两翼绕到苏军背后，合拢包围圈。"],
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
      head: ["Штаб Западного фронта", "30 ноября 1941 г.<br>Контрнаступление: 6.12.41"],
      stamp: "Сов. секретно",
      title: ["ПЛАН КОНТРНАСТУПЛЕНИЯ", "The counter-offensive · the plan in brief", "反攻计划 · 要点"],
      mission: [
        "Smash the striking groups of Army Group Centre on both flanks of the capital and lift the direct threat to Moscow: in the north towards <u>Klin – Solnechnogorsk – Istra</u>, in the south towards <u>Uzlovaya – Bogoroditsk</u>.",
        "在首都两翼粉碎“中央”集团军群的突击集团，解除对莫斯科的直接威胁：北面打<u>克林—索尔涅奇诺戈尔斯克—伊斯特拉</u>，南面直插<u>乌兹洛瓦亚—博戈罗季茨克</u>。",
      ],
      tasks: [
        ["30th and 1st Shock Armies: outflank Klin from the north and the south, encircle it and take it.", "第 30 集团军、突击第 1 集团军：从北、南两面迂回，合围并夺取克林。"],
        ["20th and 16th Armies: strike towards Solnechnogorsk and Istra.", "第 20、第 16 集团军：向索尔涅奇诺戈尔斯克、伊斯特拉突击。"],
        ["10th Army and Belov's group: from Mikhailov and Kashira on Uzlovaya and Bogoroditsk, into Guderian's flank and rear.", "第 10 集团军、别洛夫集群：从米哈伊洛夫、卡希拉向乌兹洛瓦亚、博戈罗季茨克，直插古德里安的侧后。"],
      ],
      situation: [
        "<b>The enemy</b>: since 16 November he has lost more than 155,000 men and some 800 tanks, and has been stopped 25 to 40 km from Moscow, on the line Kalinin – Yakhroma – Kryukovo – Naro-Fominsk – west of Tula – Mikhailov – Yelets. <b>Destroy the German invaders!</b>",
        "<b>敌情</b>：11 月 16 日以来，敌人损失 15.5 万余人、约 800 辆坦克，被阻止在离莫斯科 25—40 公里的加里宁—亚赫罗马—克留科沃—纳罗-福明斯克—图拉以西—米哈伊洛夫—叶列茨一线。<b>消灭德国侵略者！</b>",
      ],
      note: ["You move first: the game begins with your turn 8; the Germans have no turn 8.", "你先走：本局从你的第 8 回合开始，德方没有第 8 回合。"],
      map: "counter",
      legend: [
        "Red: the Soviet attacks as they happened, 6–16 December. Blue: the German front on 5 December (the towns Samsonov names).",
        "红：苏军实际突击路线（12 月 6—16 日）。蓝：12 月 5 日德军前沿（萨姆索诺夫列出的地点）。",
      ],
      steps: [
        ["Turn 8 · you move first", "The Germans have no turn 8; then come their turn 9 and yours.", "第 8 回合 · 你先走", "德方没有第 8 回合；之后是德方和你的第 9 回合。"],
        ["Each of your turns", "Reinforcements → replacements → rail moves → combat → movement. You fight before you move.", "你每回合的顺序", "增援 → 补充兵员 → 铁路机动 → 战斗 → 移动。先打仗，后移动。"],
        ["Reinforcements", "Turn 8: 3 ski battalions and 2 new partisan bands. Turn 9: 1 new band.", "增援", "第 8 回合：3 个滑雪营、2 支新游击队。第 9 回合：1 支新游击队。"],
        ["Second line", "The 20th Army and the 2nd Guards Cavalry Corps cannot attack in turn 8.", "第二梯队", "第 20 集团军和近卫骑兵第 2 军第 8 回合打不了仗。"],
        ["The enemy is worn out", "A German corps at fatigue* 8–11 attacks at half strength; at 12 it cannot attack. Outside the towns the frost adds 2 fatigue a turn.", "敌人已经疲惫", "疲劳*8—11 的德军进攻只有一半兵力，12 不能进攻；在城镇以外，严寒每回合再加 2 疲劳。"],
      ],
      footnote: ["* Fatigue: it rises with fighting, with being cut off and with the frost; the higher it is, the weaker the unit.", "* 疲劳：打仗、断了补给、严寒都会让它上升；越高，部队越打不动。"],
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
// Affine fit (longitude, latitude → pixels of the 1600×1139 map images) of the 33 towns printed on the map, corrected by
// their residuals (inverse distance), so that a route passes exactly through a printed town (兵棋素材/design/routes/
// calc_routes.py). The routes below are stored in latitude and longitude: a new map only needs new numbers here.
const MAP_PROJECTION = {
  ax: [136.49658070245417, 16.546817826437533, -5146.284305428063],
  ay: [12.255860386587003, -249.70447436289933, 13710.452830517163],
  // [latitude, longitude, x, y where the town is printed]
  towns: [
    [56.25, 34.3167, 492, 108], [55.8333, 34.2833, 465, 191], [55.55, 35.0, 548, 251], [55.2107, 34.2912, 494, 312], [54.9167, 33.3, 335, 381],
    [54.7828, 32.0453, 150, 418], [54.5667, 33.1667, 296, 484], [53.95, 32.8833, 230, 668], [53.2425, 34.3667, 406, 870], [52.9686, 36.0694, 666, 922],
    [53.2783, 36.575, 735, 840], [54.1, 35.35, 547, 621], [54.7444, 35.2297, 550, 447], [54.55, 36.2833, 666, 516], [54.9667, 35.8667, 624, 412],
    [55.0167, 36.4667, 709, 408], [55.5167, 36.0333, 663, 318], [55.5269, 35.8211, 622, 299], [56.0333, 35.95, 673, 168], [56.3339, 36.7125, 803, 100],
    [55.9167, 36.8667, 806, 206], [56.1833, 36.9833, 842, 141], [56.35, 37.5333, 918, 105], [55.7558, 37.6178, 922, 255], [55.3833, 36.7667, 768, 332],
    [54.9167, 37.4, 868, 454], [54.5, 37.0667, 816, 555], [54.2, 37.6167, 922, 668], [54.35, 38.2667, 1011, 640], [54.0333, 38.2667, 978, 717],
    [54.8333, 38.15, 985, 486], [55.0833, 38.7833, 1066, 401], [54.63, 39.7425, 1181, 516],
  ],
};
function mapAffine(lat, lon) {
  const a = MAP_PROJECTION.ax, b = MAP_PROJECTION.ay;
  return [a[0] * lon + a[1] * lat + a[2], b[0] * lon + b[1] * lat + b[2]];
}
function mapProject(lat, lon) {
  const p = mapAffine(lat, lon);
  let w = 0, sx = 0, sy = 0;
  for (const t of MAP_PROJECTION.towns) {
    const q = mapAffine(t[0], t[1]),
      d2 = (t[0] - lat) * (t[0] - lat) + (t[1] - lon) * 0.57 * ((t[1] - lon) * 0.57) + 1e-4,
      k = 1 / (d2 * d2);
    ((w += k), (sx += k * (t[2] - q[0])), (sy += k * (t[3] - q[1])));
  }
  return [p[0] + sx / w, p[1] + sy / w];
}

// ---------------------------------------------------------------- the briefing maps
// The routes day by day of 兵棋素材/design/routes/routes.json (each point there with its date and source), drawn as a
// staff officer of 1941 drew them: a broad arrow in coloured pencil, outlined and hatched. Both armies drew the Germans
// in blue and the Russians in red (German H.Dv. 272: own forces blue, the enemy red; Soviet maps: own red, enemy blue).
// [latitude, longitude]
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
};
const BRIEF_MAPS = {
  typhoon: {
    image: "img/map_german_autumn.webp",
    view: [110, 20, 900, 1119],
    own: "#2b3a7a",
    enemy: "#b0302a",
    // the Soviet front on 1 October 1941 (routes.md 2.2: the line ran just west of these places)
    front: { pts: ["andreapol", "zharkovsky", "yartsevo", "yelnya", "yekimovichi", "snopot", "zhukovka", "pochep", "pogar", "glukhov"], color: "enemy", shift: [-8, 0] },
    pockets: [
      ["kholmZh", "vyazma", "spasDemensk", "yelnya", "dorogobuzh"],
      ["pochep", [52.8271, 34.4994], [52.3161, 34.0759], "pogar"],
      [[53.6004, 34.3336], "khvastovichi", [53.1167, 34.9833], "bryansk"],
    ],
    arrows: [
      { pts: ["dukhovshchina", "kanyutino", "kholmZh", "vyazma"], w: 26, trim: 26 },
      { pts: ["roslavl", "snopot", "kirov", "mosalsk", "yukhnov", "vyazma"], w: 26, trim: 26 },
      { pts: ["yekimovichi", "spasDemensk", "vyazma"], w: 18, trim: 26 },
      { pts: ["glukhov", "khinel", "sevsk", "dmitrovsk", "kromy", "orel", "mtsensk"], w: 26 },
      { pts: ["yampol", "sevsk", "lokot", "bryansk"], w: 22, trim: 20 },
      { pts: ["zhukovka", "bryansk"], w: 16, trim: 20 },
    ],
    // [place, dx, dy, English, Chinese, class]
    labels: [
      ["kanyutino", -74, -32, "Pz.Gr. 3", "装甲第3集群", "own"],
      ["kirov", -41, -21, "Pz.Gr. 4", "装甲第4集群", "own"],
      ["dmitrovsk", 0, 57, "Pz.Gr. 2", "装甲第2集群", "own"],
      ["zhukovka", -79, -42, "2. Armee", "第2集团军", "own small"],
      ["vyazma", 26, -26, "7 Oct", "10月7日会师", "date"],
      ["orel", 34, 38, "3 Oct", "10月3日", "date"],
      ["bryansk", -34, 70, "6 Oct", "10月6日", "date"],
      ["dorogobuzh", 60, 39, "Vyazma pocket", "维亚济马圈", "pocket"],
      ["pogar", 60, 50, "pocket 9 Oct", "南圈 10月9日", "pocket"],
      ["khvastovichi", 17, 46, "pocket 12 Oct", "北圈 10月12日", "pocket"],
      ["yelnya", -146, 76, "front 1 Oct", "10月1日苏军前沿", "front"],
    ],
    // the names in Chinese under the German names of the map
    towns: [["vyazma", 33, "维亚济马"], ["bryansk", 35, "布良斯克"], ["rzhev", 57, "勒热夫"], ["kaluga", 44, "卡卢加"], ["orel", -37, "奥廖尔"], ["moscow", 45, "莫斯科"], ["mozhaisk", 27, "莫扎伊斯克"]],
  },
  counter: {
    image: "img/map_soviet_winter.webp",
    view: [600, -10, 640, 1100],
    own: "#b0302a",
    enemy: "#2b3a7a",
    // the German front on 5 December 1941, through the places Samsonov names (round Tula drawn by the map)
    front: { pts: ["kalinin", "yakhroma", "lobnya", "kryukovo", "zvenigorod", "naroFominsk", "aleksin", [54.2, 37.45], [54.07, 37.62], [54.2, 37.86], "mordves", "mikhailov", "yepifan", "yelets"], color: "enemy", shift: [0, 0] },
    pockets: [],
    arrows: [
      { pts: ["konakovo", "yamuga", "klin"], w: 22, trim: 18 },
      { pts: ["yakhroma", "klin"], w: 22, trim: 18 },
      { pts: ["krasnayaPolyana", "solnechnogorsk", "kuznetsovo"], w: 20 },
      { pts: ["kryukovo", "istra", "novopetrovskoye"], w: 22 },
      { pts: ["tula", "yasnayaPolyana", "shchekino"], w: 14 },
      { pts: ["kashira", "mordves", "venev", "stalinogorsk", "uzlovaya", "dedilovo"], w: 20 },
      { pts: ["fyodorovskoye", "mikhailov", "yepifan", "bogoroditsk"], w: 22 },
      { pts: ["maslovo", "yelets", "kazaki", "verkhovye"], w: 20 },
    ],
    labels: [
      ["konakovo", 20, 40, "30 A", "第30集团军", "own"],
      ["yakhroma", 34, -6, "1 Ud. A", "突击第1集团军", "own"],
      ["krasnayaPolyana", 40, 26, "20 A", "第20集团军", "own"],
      ["kryukovo", -170, 74, "16 A", "第16集团军", "own"],
      ["tula", 20, 52, "50 A", "第50集团军", "own small"],
      ["kashira", 18, -14, "Belov", "别洛夫集群", "own"],
      ["mikhailov", 6, -20, "10 A", "第10集团军", "own"],
      ["yelets", 16, 40, "13 A", "第13集团军", "own"],
      ["klin", -10, -26, "15 Dec", "12月15日", "date"],
      ["stalinogorsk", -96, 20, "11 Dec", "12月11日", "date"],
      ["yelets", -70, -16, "9 Dec", "12月9日", "date"],
      ["naroFominsk", -150, 10, "front 5 Dec", "12月5日德军前沿", "front"],
    ],
    towns: [["klin", 30, "克林"], ["istra", 30, "伊斯特拉"], ["moscow", 45, "莫斯科"], ["tula", 36, "图拉"], ["mikhailov", 30, "米哈伊洛夫"], ["yelets", 30, "叶列茨"], ["ryazan", 36, "梁赞"]],
  },
};
function briefPoint(p) {
  return mapProject.apply(null, "string" === typeof p ? BRIEF_PLACES[p] : p);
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
    lineColor = "enemy" === M.front.color ? enemy : own,
    poly = function (list, shift) {
      return "M" + list.map(function (p) { const q = briefPoint(p); return (q[0] + shift[0]).toFixed(1) + "," + (q[1] + shift[1]).toFixed(1); }).join(" L");
    };
  let g = "";
  // the front: a line with short strokes on the side of the enemy of whoever holds it
  const front = poly(M.front.pts, M.front.shift);
  g += '<g filter="url(#st_pencil)"><path d="' + front + '" style="fill:none;stroke:' + lineColor + ';stroke-width:5"/>' +
    '<path d="' + front + '" style="fill:none;stroke:' + lineColor + ';stroke-width:16;stroke-dasharray:3 12;opacity:.8" transform="translate(-7,0)"/></g>';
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
    '<image href="' + M.image + '" x="0" y="0" width="1600" height="1139" style="filter:sepia(.3) contrast(.92) brightness(1.03)"/>' +
    '<rect x="-400" y="-400" width="2400" height="2000" style="fill:rgba(246,243,232,.3)"/>' +
    g + "</svg>"
  );
}
// the aspect of a briefing map (its column is as wide as the map needs)
function briefMapAspect(key) {
  const v = BRIEF_MAPS[key].view;
  return v[2] / v[3];
}
