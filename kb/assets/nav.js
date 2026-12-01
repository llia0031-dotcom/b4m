/* 规则知识库的章节清单 · The chapters of the rules library
 *
 * The only list of pages of the library: the left navigation, the previous / next cards, the cross references
 * (<a class="x">6.2</a> → 06-combat.html#6.2), the search and the validator (tools/check_kb.py) all read it.
 * A new page is added here, in reading order, with the same file name in zh/ and en/.
 *
 * n     the chapter number (rules) or letter (the other pages). A rule number starts with it: 6.2 is in "6",
 *       R2 in "R", SC1 in "SC". Published numbers never change.
 * file  the file name, identical in zh/ and en/ (lower case, hyphens).
 * part  learn | rules | ref | bg
 */
window.KB = {
  version: "0.9.12",
  updated: "2026-12-01",
  name: { zh: "咫尺莫斯科：凌骸焦土", en: "Before Moscow: Frozen Dead, Scorched Earth" },
  short: { zh: "咫尺莫斯科", en: "Before Moscow" },
  library: { zh: "规则知识库", en: "Rules Library" },
  parts: [
    { id: "learn", zh: "入门", en: "Learn" },
    { id: "rules", zh: "规则", en: "Rules" },
    { id: "ref", zh: "参考", en: "Reference" },
    { id: "bg", zh: "背景", en: "Background" }
  ],
  chapters: [
    { n: "0", file: "00-howto.html", part: "learn", zh: "使用说明", en: "How to Use" },
    { n: "1", file: "01-start.html", part: "learn", zh: "快速入门", en: "Getting Started" },
    { n: "SC", file: "scenarios.html", part: "learn", zh: "剧本", en: "Scenarios" },

    { n: "2", file: "02-map-units.html", part: "rules", zh: "地图、部队与基本概念", en: "Map, Units and Concepts" },
    { n: "3", file: "03-sequence.html", part: "rules", zh: "回合顺序", en: "Sequence of Play" },
    { n: "4", file: "04-zoc.html", part: "rules", zh: "控制区", en: "Zones of Control" },
    { n: "5", file: "05-movement.html", part: "rules", zh: "移动", en: "Movement" },
    { n: "6", file: "06-combat.html", part: "rules", zh: "战斗", en: "Combat" },
    { n: "7", file: "07-supply-fatigue.html", part: "rules", zh: "补给与疲劳", en: "Supply and Fatigue" },
    { n: "8", file: "08-weather.html", part: "rules", zh: "天气：泥泞与冬季", en: "Weather: Mud and Winter" },
    { n: "9", file: "09-special-units.html", part: "rules", zh: "特种部队", en: "Special Units" },
    { n: "10", file: "10-air.html", part: "rules", zh: "航空兵", en: "Air Power" },
    { n: "11", file: "11-cities.html", part: "rules", zh: "城市与莫斯科", en: "Cities and Moscow" },
    { n: "12", file: "12-replacements.html", part: "rules", zh: "补充兵员与增援", en: "Replacements and Reinforcements" },
    { n: "13", file: "13-decisions-events.html", part: "rules", zh: "指挥决策与事件", en: "Command Decisions and Events" },
    { n: "14", file: "14-victory.html", part: "rules", zh: "胜负判定", en: "Victory" },

    { n: "R", file: "r-charts.html", part: "ref", zh: "图表", en: "Charts" },
    { n: "G", file: "glossary.html", part: "ref", zh: "术语表", en: "Glossary" },
    { n: "Q", file: "faq.html", part: "ref", zh: "常见问题", en: "FAQ" },
    { n: "V", file: "changelog.html", part: "ref", zh: "修订记录", en: "Changelog" },

    { n: "D", file: "design-notes.html", part: "bg", zh: "设计说明", en: "Designer's Notes" },
    { n: "H", file: "history.html", part: "bg", zh: "战役背景", en: "Historical Background" },
    { n: "S", file: "sources.html", part: "bg", zh: "史料与出处", en: "Sources and Credits" }
  ]
};

/* KB.find("6.2") → { chapter, id } ; KB.find("7") → { chapter, id: null } ; unknown → null.
 * Rule numbers: 6, 6.2, 6.2.1 (three levels at most). Letter pages: R, R2, SC1, Q3, V0.9.0. */
window.KB.find = function (ref) {
  ref = String(ref || "").replace(/^\s+|\s+$/g, "");
  var m = /^([1-9]?\d)((?:\.[1-9]?\d){0,2})$/.exec(ref) || /^([A-Z]{1,2})((?:[1-9]?\d)(?:\.[1-9]?\d){0,2})?$/.exec(ref);
  if (!m) return null;
  for (var i = 0; i < window.KB.chapters.length; i++) {
    var c = window.KB.chapters[i];
    if (c.n === m[1]) return { chapter: c, id: m[2] ? ref : null };
  }
  return null;
};

/* KB.link("6.2", "en") → "en/06-combat.html#6.2", relative to kb/ (for the game: "kb/" + KB.link(…)). */
window.KB.link = function (ref, lang) {
  var f = window.KB.find(ref);
  if (!f) return null;
  return (lang === "en" ? "en" : "zh") + "/" + f.chapter.file + (f.id ? "#" + f.id : "");
};
