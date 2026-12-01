// 地图数据（旧地图 old14x11：14 列 × 11 行，147 格）。游戏（b4m.js）的格子、城市、版式、部署和简报要图的投影都从这里读，
// 规则代码里不再写死格号。
// 本文件由完整地图实现方案的对话 1—3 从 b4m.js、briefings.js 原有的数据手工转出，数值一个没改；格心经纬度取自
// research/geo/legacy_hex_ll.json，部署的经纬度另存在 research/geo/units/legacy_deploy.json（落格脚本的后备）。从对话 12（新格网）起改由 tools/geo/build_map.js 生成，那时文件头会写“不要手改”。
// 字段说明见 research/fullmap_impl_plan.md 第二节第 4 条；改了这里要跑 node tools/geo/check_old_map.js 和 bump_version.py。
//
// 坐标约定：平顶六角格，奇数列高半格（offset 1）；x 向东、y 向南，从 0 起；邻格顺序 SE、S、SW、NW、N、NE；
// river（隔水的格边）、rail（铁路经过的格边）一条边两侧的格子都登记；方向的算法见 research/hex_geometry.md。
// hexes 里没写的字段取默认值：terrain "off"、city "none"、river []、rail []、germanStart false、control null；
// 没列出的格子（奇数列第 0 行）按 "off" 算，图外的邻格也靠它过滤。
window.B4M_MAP = {
  // 格网编号，存档比对用：只在格网几何变了时改，地形数据变了不改
  id: "old14x11",
  source: { made: "2026-11-30", by: "手工转出（对话 1）", geo: "a723cd9" },
  cols: 14,
  rows: 11,
  // 每格的像素尺寸（宽、高）和格网原点（新格网是 0, −50.95）
  hex: { w: 114.55, h: 101.9, origin: { x: 0, y: 0 } },
  // 画布在页面上左移 6 像素（css/b4m.css 里画布的 left: 6px），底图的像素 = 格子像素 + ox
  ox: 6,
  // 底图 img/map_*.webp 的尺寸
  image: { w: 1600, h: 1139 },
  // 同一张画布上格区和图表区的分界（x），图表从 chartTop 起
  boardSplit: 1250,
  chartTop: 290,
  // 格网的投影参数（旧格网不是按投影铺的，没有）
  proj: null,
  // 经纬度 → 底图像素（简报要图的箭头和地名按经纬度存，js/briefings.js 经 project 换成像素）。旧地图的底图不是按投影画的：
  // 用印在图上的 33 个城镇作仿射拟合（经度、纬度 → 1600×1139 底图像素），再按距离反比加权改正残差，所以路线正好穿过
  // 图上印的城镇（兵棋素材/design/routes/calc_routes.py）。towns 是 [纬度, 经度, 图上印的 x, y]。原在 js/briefings.js（对话 3 搬来）
  imageFit: {
    ax: [136.49658070245417, 16.546817826437533, -5146.284305428063],
    ay: [12.255860386587003, -249.70447436289933, 13710.452830517163],
    towns: [
      [56.25, 34.3167, 492, 108], [55.8333, 34.2833, 465, 191], [55.55, 35, 548, 251], [55.2107, 34.2912, 494, 312], [54.9167, 33.3, 335, 381],
      [54.7828, 32.0453, 150, 418], [54.5667, 33.1667, 296, 484], [53.95, 32.8833, 230, 668], [53.2425, 34.3667, 406, 870], [52.9686, 36.0694, 666, 922],
      [53.2783, 36.575, 735, 840], [54.1, 35.35, 547, 621], [54.7444, 35.2297, 550, 447], [54.55, 36.2833, 666, 516], [54.9667, 35.8667, 624, 412],
      [55.0167, 36.4667, 709, 408], [55.5167, 36.0333, 663, 318], [55.5269, 35.8211, 622, 299], [56.0333, 35.95, 673, 168], [56.3339, 36.7125, 803, 100],
      [55.9167, 36.8667, 806, 206], [56.1833, 36.9833, 842, 141], [56.35, 37.5333, 918, 105], [55.7558, 37.6178, 922, 255], [55.3833, 36.7667, 768, 332],
      [54.9167, 37.4, 868, 454], [54.5, 37.0667, 816, 555], [54.2, 37.6167, 922, 668], [54.35, 38.2667, 1011, 640], [54.0333, 38.2667, 978, 717],
      [54.8333, 38.15, 985, 486], [55.0833, 38.7833, 1066, 401], [54.63, 39.7425, 1181, 516],
    ],
  },
  project: function (lat, lon) {
    const F = window.B4M_MAP.imageFit,
      affine = function (la, lo) {
        return [F.ax[0] * lo + F.ax[1] * la + F.ax[2], F.ay[0] * lo + F.ay[1] * la + F.ay[2]];
      },
      p = affine(lat, lon);
    let w = 0,
      sx = 0,
      sy = 0;
    for (const t of F.towns) {
      const q = affine(t[0], t[1]),
        d2 = (t[0] - lat) * (t[0] - lat) + (t[1] - lon) * 0.57 * ((t[1] - lon) * 0.57) + 1e-4,
        k = 1 / (d2 * d2);
      ((w += k), (sx += k * (t[2] - q[0])), (sy += k * (t[3] - q[1])));
    }
    return [p[0] + sx / w, p[1] + sy / w];
  },
  hexes: [
    { x: 0, y: 0, terrain: "open", germanReplacement: true, lat: 56.28755, lon: 30.97068 },
    { x: 0, y: 1, terrain: "open", rail: ["NW", "NE"], germanReplacement: true, lat: 55.83717, lon: 31.11353 },
    { x: 0, y: 2, terrain: "open", germanStart: true, germanReplacement: true, lat: 55.39319, lon: 31.24906 },
    { x: 0, y: 3, terrain: "open", germanStart: true, germanReplacement: true, lat: 54.97087, lon: 31.37475 },
    { x: 0, y: 4, terrain: "open", river: ["S", "SE"], rail: ["NW", "NE"], germanReplacement: true, lat: 54.58838, lon: 31.47448 },
    { x: 0, y: 5, terrain: "open", river: ["N"], germanStart: true, germanReplacement: true, lat: 54.2381, lon: 31.5528 },
    { x: 0, y: 6, terrain: "open", germanReplacement: true, lat: 53.89378, lon: 31.63832 },
    { x: 0, y: 7, terrain: "open", germanReplacement: true, lat: 53.54221, lon: 31.74293 },
    { x: 0, y: 8, terrain: "forest", germanReplacement: true, lat: 53.1791, lon: 31.85713 },
    { x: 0, y: 9, terrain: "open", rail: ["SW", "NE"], germanReplacement: true, lat: 52.80424, lon: 31.96872 },
    { x: 0, y: 10, terrain: "open", germanReplacement: true, lat: 52.41976, lon: 32.07408 },
    { x: 1, y: 1, terrain: "forest", rail: ["SW", "SE"], germanStart: true, lat: 56.0935, lon: 31.68411 },
    { x: 1, y: 2, terrain: "forest", germanStart: true, lat: 55.63553, lon: 31.80881 },
    { x: 1, y: 3, terrain: "forest", germanStart: true, lat: 55.19121, lon: 31.92949 },
    { x: 1, y: 4, terrain: "open", city: "base", river: ["S"], rail: ["SW", "S", "SE"], germanStart: true, control: "german", cityId: "smolensk", lat: 54.78286, lon: 32.04527 },
    { x: 1, y: 5, terrain: "open", river: ["NW", "N", "NE"], rail: ["N", "SE"], germanStart: true, lat: 54.43136, lon: 32.12229 },
    { x: 1, y: 6, terrain: "open", germanStart: true, lat: 54.09313, lon: 32.19615 },
    { x: 1, y: 7, terrain: "forest", lat: 53.74824, lon: 32.29458 },
    { x: 1, y: 8, terrain: "forest", lat: 53.39019, lon: 32.41398 },
    { x: 1, y: 9, terrain: "forest", rail: ["SW", "SE"], germanStart: true, lat: 53.01815, lon: 32.5285 },
    { x: 1, y: 10, terrain: "forest", germanStart: true, lat: 52.6337, lon: 32.63093 },
    { x: 2, y: 0, terrain: "forest", lat: 56.36381, lon: 32.2659 },
    { x: 2, y: 1, terrain: "open", rail: ["NW", "NE"], lat: 55.89901, lon: 32.37952 },
    { x: 2, y: 2, terrain: "open", lat: 55.43382, lon: 32.4721 },
    { x: 2, y: 3, terrain: "open", lat: 55.00469, lon: 32.57357 },
    { x: 2, y: 4, terrain: "open", river: ["SW", "S", "SE"], rail: ["NW", "NE", "SE"], germanStart: true, lat: 54.63398, lon: 32.67824 },
    { x: 2, y: 5, terrain: "open", river: ["N", "NE", "SE"], rail: ["NW", "S"], germanStart: true, lat: 54.29122, lon: 32.76778 },
    { x: 2, y: 6, terrain: "open", city: "normal", river: ["NE"], rail: ["N", "SE"], germanStart: true, control: "german", cityId: "roslavl", lat: 53.94936, lon: 32.85696 },
    { x: 2, y: 7, terrain: "forest", lat: 53.59614, lon: 32.9813 },
    { x: 2, y: 8, terrain: "forest", germanStart: true, lat: 53.22895, lon: 33.10038 },
    { x: 2, y: 9, terrain: "open", rail: ["NW", "NE"], germanStart: true, lat: 52.8455, lon: 33.19857 },
    { x: 2, y: 10, terrain: "forest", lat: 52.45117, lon: 33.28389 },
    { x: 3, y: 1, terrain: "forest", rail: ["SW", "SE"], lat: 56.17975, lon: 32.97978 },
    { x: 3, y: 2, terrain: "open", lat: 55.69557, lon: 33.05155 },
    { x: 3, y: 3, terrain: "open", river: ["SE"], lat: 55.22391, lon: 33.093 },
    { x: 3, y: 4, terrain: "open", river: ["S", "SE", "NE"], rail: ["SW", "NE"], germanStart: true, lat: 54.8284, lon: 33.20813 },
    { x: 3, y: 5, terrain: "forest", river: ["NW", "N", "SW"], rail: ["NW", "SE"], lat: 54.48163, lon: 33.34474 },
    { x: 3, y: 6, terrain: "open", river: ["NW", "SW", "S"], germanStart: true, lat: 54.13618, lon: 33.46313 },
    { x: 3, y: 7, terrain: "open", river: ["N", "NE", "SE"], rail: ["NW", "SE", "NE"], germanStart: true, lat: 53.78818, lon: 33.57458 },
    { x: 3, y: 8, terrain: "forest", river: ["NE", "SE"], germanStart: true, lat: 53.42963, lon: 33.68844 },
    { x: 3, y: 9, terrain: "forest", river: ["NE", "SE"], rail: ["SW", "NE"], germanStart: true, lat: 53.05139, lon: 33.77949 },
    { x: 3, y: 10, terrain: "open", river: ["NE"], germanStart: true, lat: 52.65562, lon: 33.84946 },
    { x: 4, y: 0, terrain: "fortification", lat: 56.45887, lon: 33.58561 },
    { x: 4, y: 1, terrain: "fortification", rail: ["NW", "NE"], lat: 55.98816, lon: 33.71015 },
    { x: 4, y: 2, terrain: "fortification", river: ["S", "SE"], lat: 55.45919, lon: 33.67487 },
    { x: 4, y: 3, terrain: "fortification", river: ["SW", "NW", "N", "SE"], rail: ["SW", "NE"], lat: 55.00197, lon: 33.70492 },
    { x: 4, y: 4, terrain: "fortification", river: ["S", "SE", "NE", "NW"], lat: 54.64853, lon: 33.91379 },
    { x: 4, y: 5, terrain: "fortification", river: ["N"], rail: ["NE", "S", "NW", "SE"], lat: 54.30949, lon: 34.08815 },
    { x: 4, y: 6, terrain: "fortification", river: ["SW"], rail: ["N", "S", "SW", "NE"], lat: 53.96375, lon: 34.19904 },
    { x: 4, y: 7, terrain: "open", river: ["NW", "SW"], rail: ["NW", "S", "N"], lat: 53.60902, lon: 34.28618 },
    { x: 4, y: 8, terrain: "open", city: "normal", river: ["NW", "SW"], rail: ["N", "SW", "S", "SE", "NE"], control: "soviet", cityId: "bryansk", lat: 53.24265, lon: 34.36663 },
    { x: 4, y: 9, terrain: "forest", river: ["NW", "SW"], rail: ["N", "S"], lat: 52.84861, lon: 34.41628 },
    { x: 4, y: 10, terrain: "forest", rail: ["N", "S"], lat: 52.44907, lon: 34.47239 },
    { x: 5, y: 1, terrain: "open", city: "normal", rail: ["SW", "S", "SE"], control: "soviet", cityId: "rzhev", lat: 56.26558, lon: 34.32788 },
    { x: 5, y: 2, terrain: "open", rail: ["N", "S"], lat: 55.75585, lon: 34.44056 },
    { x: 5, y: 3, terrain: "open", city: "normal", river: ["NW", "S"], rail: ["SW", "N", "SE", "S"], control: "soviet", cityId: "vyazma", lat: 55.21062, lon: 34.28606 },
    { x: 5, y: 4, terrain: "forest", river: ["SW", "NW", "N", "NE", "SE"], rail: ["N", "S"], lat: 54.8425, lon: 34.5206 },
    { x: 5, y: 5, terrain: "open", river: ["NW", "NE"], rail: ["N", "SW"], lat: 54.48795, lon: 34.75043 },
    { x: 5, y: 6, terrain: "open", rail: ["NW", "SE", "SW"], lat: 54.13653, lon: 34.85994 },
    { x: 5, y: 7, terrain: "open", lat: 53.77553, lon: 34.89978 },
    { x: 5, y: 8, terrain: "open", rail: ["SW", "NE"], lat: 53.40391, lon: 34.93078 },
    { x: 5, y: 9, terrain: "open", rail: ["NW", "SE"], lat: 53.02054, lon: 34.96633 },
    { x: 5, y: 10, terrain: "open", lat: 52.62887, lon: 35.01427 },
    { x: 6, y: 0, terrain: "forest", lat: 56.50564, lon: 34.95226 },
    { x: 6, y: 1, terrain: "forest", rail: ["NW", "SE"], lat: 56.04723, lon: 35.12722 },
    { x: 6, y: 2, terrain: "forest", river: ["S", "SE"], lat: 55.57706, lon: 35.25362 },
    { x: 6, y: 3, terrain: "forest", river: ["SW", "N"], rail: ["NW", "NE", "S"], lat: 55.16058, lon: 35.3244 },
    { x: 6, y: 4, terrain: "open", river: ["NW", "SW", "S"], rail: ["N", "SE"], lat: 54.71938, lon: 35.47253 },
    { x: 6, y: 5, terrain: "open", river: ["N", "NE"], lat: 54.32049, lon: 35.57239 },
    { x: 6, y: 6, terrain: "open", rail: ["S", "NE", "NW", "SE"], lat: 53.9521, lon: 35.54695 },
    { x: 6, y: 7, terrain: "forest", rail: ["SW", "N"], lat: 53.569, lon: 35.51016 },
    { x: 6, y: 8, terrain: "open", lat: 53.18037, lon: 35.50327 },
    { x: 6, y: 9, terrain: "open", rail: ["NW", "NE"], lat: 52.79617, lon: 35.54075 },
    { x: 6, y: 10, terrain: "open", lat: 52.41503, lon: 35.6145 },
    { x: 7, y: 1, terrain: "fortification", river: ["NE", "SE"], lat: 56.30116, lon: 35.71499 },
    { x: 7, y: 2, terrain: "fortification", river: ["NE", "S"], rail: ["NW", "NE"], lat: 55.89567, lon: 35.90472 },
    { x: 7, y: 3, terrain: "fortification", city: "normal", river: ["NW", "N", "NE"], rail: ["SW", "NE"], control: "soviet", cityId: "mozhaisk", lat: 55.51853, lon: 36.01666 },
    { x: 7, y: 4, terrain: "fortification", lat: 55.00468, lon: 36.12096 },
    { x: 7, y: 5, terrain: "fortification", city: "normal", river: ["SW", "S"], rail: ["S", "NE", "NW", "SE"], control: "soviet", cityId: "kaluga", lat: 54.53341, lon: 36.26632 },
    { x: 7, y: 6, terrain: "forest", river: ["N", "NE", "SE"], rail: ["N", "SW"], lat: 54.15215, lon: 36.19491 },
    { x: 7, y: 7, terrain: "open", river: ["NE", "SE"], rail: ["NW", "SE"], lat: 53.76612, lon: 36.103 },
    { x: 7, y: 8, terrain: "open", river: ["NE", "SE"], lat: 53.36107, lon: 36.05783 },
    { x: 7, y: 9, terrain: "open", city: "normal", river: ["NE", "SE"], rail: ["SW", "NE"], control: "soviet", cityId: "orel", lat: 52.96862, lon: 36.0695 },
    { x: 7, y: 10, terrain: "open", river: ["NE", "SE"], lat: 52.59435, lon: 36.14865 },
    { x: 8, y: 0, terrain: "forest", river: ["SW"], rail: ["NW", "SE"], lat: 56.52643, lon: 36.25563 },
    { x: 8, y: 1, terrain: "forest", river: ["NW", "SW"], rail: ["SW", "SE"], lat: 56.11236, lon: 36.398 },
    { x: 8, y: 2, terrain: "open", river: ["SW", "S", "SE"], rail: ["SW", "SE"], lat: 55.71958, lon: 36.52807 },
    { x: 8, y: 3, terrain: "open", river: ["S", "NE", "SE", "N"], rail: ["S", "NE"], lat: 55.26574, lon: 36.61524 },
    { x: 8, y: 4, terrain: "forest", river: ["N", "NE"], rail: ["SW", "N"], lat: 54.79908, lon: 36.72351 },
    { x: 8, y: 5, terrain: "forest", river: ["SW", "S", "SE"], rail: ["NW", "SE"], lat: 54.40313, lon: 36.7246 },
    { x: 8, y: 6, terrain: "open", river: ["SW", "NW", "N"], lat: 54.01556, lon: 36.65023 },
    { x: 8, y: 7, terrain: "open", river: ["S", "SW", "NW"], rail: ["NW", "SE"], lat: 53.60048, lon: 36.62521 },
    { x: 8, y: 8, terrain: "open", river: ["N", "NE", "SE", "NW", "SW"], rail: ["SW", "NE"], lat: 53.18202, lon: 36.64512 },
    { x: 8, y: 9, terrain: "open", river: ["NE", "NW", "SW"], lat: 52.79682, lon: 36.71431 },
    { x: 8, y: 10, terrain: "open", river: ["NW"], lat: 52.41807, lon: 36.80727 },
    { x: 9, y: 1, terrain: "fortification", river: ["NE", "SE"], rail: ["NW", "S"], lat: 56.33453, lon: 36.88659 },
    { x: 9, y: 2, terrain: "fortification", river: ["NE", "SE", "S"], rail: ["NW", "N", "SE"], lat: 55.92887, lon: 37.0115 },
    { x: 9, y: 3, terrain: "fortification", river: ["NE", "SW", "NW", "N"], rail: ["NW", "SW", "NE"], lat: 55.51296, lon: 37.10761 },
    { x: 9, y: 4, terrain: "fortification", river: ["SW", "S", "NW"], lat: 55.07362, lon: 37.16771 },
    { x: 9, y: 5, terrain: "open", river: ["N", "NE", "SE", "S"], lat: 54.67907, lon: 37.16345 },
    { x: 9, y: 6, terrain: "open", river: ["NW", "N"], rail: ["NW", "SE"], lat: 54.30379, lon: 37.10768 },
    { x: 9, y: 7, terrain: "open", lat: 53.8971, lon: 37.1536 },
    { x: 9, y: 8, terrain: "open", river: ["SW"], rail: ["SW", "NE", "NW"], lat: 53.46508, lon: 37.25299 },
    { x: 9, y: 9, terrain: "open", river: ["NW", "SW"], lat: 53.04455, lon: 37.3287 },
    { x: 9, y: 10, terrain: "open", sovietReplacement: true, lat: 52.64387, lon: 37.4072 },
    { x: 10, y: 0, terrain: "open", river: ["SW"], rail: ["S", "N"], sovietReplacement: true, lat: 56.56328, lon: 37.50505 },
    { x: 10, y: 1, terrain: "fortification", river: ["SW", "NW"], rail: ["S", "NE", "N"], lat: 56.15801, lon: 37.54661 },
    { x: 10, y: 2, terrain: "open", city: "moscow", river: ["S", "SW", "NW"], rail: ["N", "NE", "SE", "S", "SW", "NW"], control: "soviet", cityId: "moscow", lat: 55.75072, lon: 37.61756 },
    { x: 10, y: 3, terrain: "fortification", river: ["N", "NE"], rail: ["S", "N", "SE"], lat: 55.31502, lon: 37.68325 },
    { x: 10, y: 4, terrain: "fortification", river: ["SW", "S", "SE"], rail: ["S", "N"], lat: 54.91756, lon: 37.68571 },
    { x: 10, y: 5, terrain: "fortification", river: ["NW", "N"], rail: ["S", "N"], lat: 54.56894, lon: 37.59986 },
    { x: 10, y: 6, terrain: "fortification", city: "major", rail: ["S", "N", "SE", "NW"], control: "soviet", cityId: "tula", lat: 54.20022, lon: 37.61709 },
    { x: 10, y: 7, terrain: "open", rail: ["N", "SW"], lat: 53.77477, lon: 37.8695 },
    { x: 10, y: 8, terrain: "open", lat: 53.32915, lon: 37.97748 },
    { x: 10, y: 9, terrain: "open", lat: 52.89817, lon: 38.04386 },
    { x: 10, y: 10, terrain: "open", sovietReplacement: true, lat: 52.48407, lon: 38.10994 },
    { x: 11, y: 1, terrain: "forest", rail: ["SW", "SE", "NE"], sovietReplacement: true, lat: 56.35472, lon: 38.19627 },
    { x: 11, y: 2, terrain: "open", rail: ["SW", "SE"], lat: 55.93917, lon: 38.22989 },
    { x: 11, y: 3, terrain: "fortification", river: ["SW", "S"], rail: ["NW", "S", "SE"], lat: 55.50908, lon: 38.27308 },
    { x: 11, y: 4, terrain: "open", river: ["S", "SE", "NE", "N"], rail: ["N", "SE", "NW", "S"], lat: 55.09543, lon: 38.29921 },
    { x: 11, y: 5, terrain: "open", river: ["N", "NW"], rail: ["N", "S", "SE"], lat: 54.75183, lon: 38.25453 },
    { x: 11, y: 6, terrain: "open", rail: ["N", "S"], lat: 54.44322, lon: 38.17132 },
    { x: 11, y: 7, terrain: "open", rail: ["N", "NW", "SE"], lat: 54.05612, lon: 38.44962 },
    { x: 11, y: 8, terrain: "open", lat: 53.6088, lon: 38.62356 },
    { x: 11, y: 9, terrain: "open", lat: 53.16122, lon: 38.69505 },
    { x: 11, y: 10, terrain: "open", sovietReplacement: true, lat: 52.72825, lon: 38.74956 },
    { x: 12, y: 0, terrain: "open", rail: ["SW", "NE"], sovietReplacement: true, lat: 56.53339, lon: 38.86741 },
    { x: 12, y: 1, terrain: "open", rail: ["NW", "NE"], lat: 56.11235, lon: 38.8999 },
    { x: 12, y: 2, terrain: "forest", rail: ["NW", "NE"], lat: 55.6797, lon: 38.93356 },
    { x: 12, y: 3, terrain: "open", river: ["S", "SW"], rail: ["NW", "NE"], lat: 55.24686, lon: 38.96506 },
    { x: 12, y: 4, terrain: "open", river: ["NW", "N", "NE"], rail: ["NW", "SE"], lat: 54.86438, lon: 38.97851 },
    { x: 12, y: 5, terrain: "open", rail: ["NW", "S"], lat: 54.55005, lon: 38.94008 },
    { x: 12, y: 6, terrain: "open", rail: ["N", "S"], lat: 54.22978, lon: 39.00001 },
    { x: 12, y: 7, terrain: "open", rail: ["N", "NW", "NE"], lat: 53.8328, lon: 39.20443 },
    { x: 12, y: 8, terrain: "open", lat: 53.40036, lon: 39.32598 },
    { x: 12, y: 9, terrain: "open", lat: 52.96532, lon: 39.39108 },
    { x: 12, y: 10, terrain: "open", sovietReplacement: true, lat: 52.53836, lon: 39.44043 },
    { x: 13, y: 1, terrain: "open", rail: ["SW", "SE"], sovietReplacement: true, lat: 56.28723, lon: 39.58832 },
    { x: 13, y: 2, terrain: "open", rail: ["SW", "SE"], sovietReplacement: true, lat: 55.85432, lon: 39.62399 },
    { x: 13, y: 3, terrain: "open", rail: ["SW", "SE"], sovietReplacement: true, lat: 55.4181, lon: 39.66428 },
    { x: 13, y: 4, terrain: "forest", river: ["SW", "S"], sovietReplacement: true, lat: 55.00029, lon: 39.70838 },
    { x: 13, y: 5, terrain: "open", city: "normal", river: ["N"], rail: ["NW", "S"], sovietReplacement: true, control: "soviet", cityId: "ryazan", lat: 54.63009, lon: 39.74241 },
    { x: 13, y: 6, terrain: "open", rail: ["N", "S"], sovietReplacement: true, lat: 54.32059, lon: 39.74127 },
    { x: 13, y: 7, terrain: "open", rail: ["SW", "N"], sovietReplacement: true, lat: 53.98098, lon: 39.82502 },
    { x: 13, y: 8, terrain: "open", sovietReplacement: true, lat: 53.59158, lon: 39.94102 },
    { x: 13, y: 9, terrain: "open", sovietReplacement: true, lat: 53.17643, lon: 40.02271 },
    { x: 13, y: 10, terrain: "open", sovietReplacement: true, lat: 52.75513, lon: 40.07676 },
  ],
  // 城市：先后就是文字里列举的先后（“莫斯科、图拉和梁赞”）。name 中英俄德；kind 同格子的 city；vp 胜利点；
  // stockCap 城市储备上限（null 是没有储备）；sovietAt 当年第 2、9 回合结束时是否在苏军手里（结局对照）；
  // railhead 德军铁路卸载站 {from 从第几回合起, base 是否补给基地}；depot 是补给仓库（补给图层写“补给仓库 · 铁路卸载站”）；
  // stayBehind 城市失守时进林子的留守游击队的力量（null 是没有）
  cities: {
    moscow: { name: { en: "Moscow", zh: "莫斯科", ru: "Москва", de: "Moskau" }, kind: "moscow", vp: 5, stockCap: 4, sovietAt: { "2": true, "9": true }, railhead: null, depot: false, stayBehind: null },
    tula: { name: { en: "Tula", zh: "图拉", ru: "Тула", de: "Tula" }, kind: "major", vp: 3, stockCap: 3, sovietAt: { "2": true, "9": true }, railhead: null, depot: false, stayBehind: null },
    ryazan: { name: { en: "Ryazan", zh: "梁赞", ru: "Рязань", de: "Rjasan" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": true, "9": true }, railhead: null, depot: false, stayBehind: null },
    smolensk: { name: { en: "Smolensk", zh: "斯摩棱斯克", ru: "Смоленск", de: "Smolensk" }, kind: "base", vp: 3, stockCap: null, sovietAt: { "2": false, "9": false }, railhead: { from: 1, base: true }, depot: false, stayBehind: null },
    roslavl: { name: { en: "Roslavl", zh: "罗斯拉夫利", ru: "Рославль", de: "Roslawl" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": false, "9": false }, railhead: { from: 1, base: false }, depot: true, stayBehind: null },
    bryansk: { name: { en: "Bryansk", zh: "布良斯克", ru: "Брянск", de: "Brjansk" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": false, "9": false }, railhead: null, depot: false, stayBehind: 2 },
    rzhev: { name: { en: "Rzhev", zh: "勒热夫", ru: "Ржев", de: "Rshew" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": false, "9": false }, railhead: null, depot: false, stayBehind: 1 },
    vyazma: { name: { en: "Vyazma", zh: "维亚济马", ru: "Вязьма", de: "Wjasma" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": false, "9": false }, railhead: { from: 4, base: false }, depot: false, stayBehind: 1 },
    mozhaisk: { name: { en: "Mozhaisk", zh: "莫扎伊斯克", ru: "Можайск", de: "Moshaisk" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": true, "9": false }, railhead: null, depot: false, stayBehind: 1 },
    kaluga: { name: { en: "Kaluga", zh: "卡卢加", ru: "Калуга", de: "Kaluga" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": false, "9": false }, railhead: null, depot: false, stayBehind: null },
    orel: { name: { en: "Orel", zh: "奥廖尔", ru: "Орёл", de: "Orel" }, kind: "normal", vp: 1, stockCap: null, sovietAt: { "2": false, "9": false }, railhead: null, depot: false, stayBehind: null },
  },
  // 城市以外的地名锚点，电脑 AI 用（对话 2），{id: {x, y, lat, lon}}；经纬度是旧格格心，源数据 research/geo/ai_anchors.geojson
  places: {
    ai_zaprudnya: { x: 10, y: 0, lat: 56.56328, lon: 37.50505 },
    ai_yegoryevsk: { x: 12, y: 3, lat: 55.24686, lon: 38.96506 },
    ai_orekhovo_zuyevo: { x: 12, y: 2, lat: 55.6797, lon: 38.93356 },
    ai_yegoryevsk_e: { x: 13, y: 3, lat: 55.4181, lon: 39.66428 },
    ai_orekhovo_zuyevo_e: { x: 13, y: 2, lat: 55.85432, lon: 39.62399 },
    ai_kirzhach_e: { x: 13, y: 1, lat: 56.28723, lon: 39.58832 },
    ai_kirzhach: { x: 12, y: 1, lat: 56.11235, lon: 38.8999 },
    ai_zagorsk: { x: 11, y: 1, lat: 56.35472, lon: 38.19627 },
    ai_berendeyevo: { x: 12, y: 0, lat: 56.53339, lon: 38.86741 },
    ai_bronnitsy: { x: 11, y: 3, lat: 55.50908, lon: 38.27308 },
    ai_verkhovye: { x: 9, y: 10, lat: 52.64387, lon: 37.4072 },
    ai_lipetsk_n: { x: 12, y: 9, lat: 52.96532, lon: 39.39108 },
    ai_spas_demensk: { x: 4, y: 5, lat: 54.30949, lon: 34.08815 },
    ai_kirov: { x: 4, y: 6, lat: 53.96375, lon: 34.19904 },
    ai_dyatkovo: { x: 4, y: 7, lat: 53.60902, lon: 34.28618 },
    ai_detchino: { x: 8, y: 4, lat: 54.79908, lon: 36.72351 },
    ai_khvastovichi: { x: 6, y: 7, lat: 53.569, lon: 35.51016 },
    ai_ilyinskoye: { x: 7, y: 4, lat: 55.00468, lon: 36.12096 },
  },
  // 电脑 AI 的阈值线（对话 2），源数据 research/geo/ai_lines.json：col 是线以东的第一列，row 是线以南的第一行
  lines: {
    announce_east: { col: 4 }, // 旧 x >= 4
    announce_rest_east: { col: 2 }, // 旧 x >= 2
    advance_west: { col: 9 }, // 旧 x <= 8
    tank_west: { col: 8 }, // 旧 x < 8
    push_west: { col: 9 }, // 旧 x < 9
    push_limit: { col: 11 }, // 旧 x <= 10
    mid_row: { row: 5 }, // 旧 y > 4
    target_west: { col: 9 }, // 旧 x < 9
    target_south: { row: 6 }, // 旧 y >= 6
    city_target_west: { col: 9 }, // 旧 x < 9
  },
  // 格子集合 {名字: [[x, y], …]}（炸坝触发区等新格网起填）
  zones: {
    // 锦标赛模式苏军预备集团军可以调去的格（对话 2；源数据 research/geo/ai_lines.json 的 tournament_east 以东），先后就是高亮的先后
    tournament: [
      [3, 1], [3, 2], [4, 0], [4, 1], [4, 2],
      [5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6], [5, 7], [5, 8], [5, 9], [5, 10],
      [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [6, 9], [6, 10],
      [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [7, 8], [7, 9], [7, 10],
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 6], [8, 7], [8, 8], [8, 9], [8, 10],
      [9, 1], [9, 2], [9, 3], [9, 4], [9, 5], [9, 6], [9, 7], [9, 8], [9, 9], [9, 10],
      [10, 0], [10, 1], [10, 2], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [10, 8], [10, 9], [10, 10],
      [11, 1], [11, 2], [11, 3], [11, 4], [11, 5], [11, 6], [11, 7], [11, 8], [11, 9], [11, 10],
      [12, 0], [12, 1], [12, 2], [12, 3], [12, 4], [12, 5], [12, 6], [12, 7], [12, 8], [12, 9], [12, 10],
      [13, 1], [13, 2], [13, 3], [13, 4], [13, 5], [13, 6], [13, 7], [13, 8], [13, 9], [13, 10],
    ],
  },
  // 图表 A 的地形样图取哪一格 [x, y]：开阔地、森林、城镇、大城市、莫斯科、防线、河流、铁路、初始部署标记
  chartSamples: { open: [11, 8], forest: [1, 8], town: [7, 9], major: [10, 6], moscow: [10, 2], line: [7, 4], river: [6, 4], rail: [5, 2], marks: [11, 8] },
  // 增援入场格 {部队 id 或类别: [[x, y], …]}（新格网起填；旧地图上苏军增援进带 sovietReplacement 的格）
  entries: {},
  deploy: {
    // 10 月 2 日（完整会战和维亚济马—布良斯克）苏军开局 {部队 id: [x, y, 强弱, 疲劳]}；德军由玩家或电脑摆进带黑十字的格子（germanStart）。
    // 没列出的部队开局不在图上（后到的增援）；疲劳 0 不写进部队（和原来一样）
    campaign: {
      s3: [2, 0, "reduced", 0],
      s5: [2, 1, "reduced", 0],
      s10: [2, 2, "reduced", 0],
      s13: [2, 3, "reduced", 0],
      s16: [4, 2, "reduced", 0],
      s19: [3, 5, "reduced", 0],
      s20: [4, 5, "reduced", 0],
      s24: [4, 6, "reduced", 0],
      s29: [4, 7, "reduced", 0],
      s30: [5, 8, "reduced", 0],
      s32: [4, 8, "reduced", 0],
      s33: [4, 9, "reduced", 0],
      s40: [4, 10, "reduced", 0],
      s43: [7, 3, "reduced", 0],
    },
    // 开局游击队（两个 10 月 2 日开始的剧本共用）：克林齐游击队（布良斯克以西）、“阿列克谢”游击队（斯摩棱斯克州和加里宁州交界）
    partisans: [
      { x: 0, y: 8, strength: 2 },
      { x: 0, y: 0, strength: 2 },
    ],
    // 12 月 5 日“莫斯科城下的反突击”：units {部队 id: [x, y, 强弱, 苏方第 8 回合开始时的疲劳]}，没列出的不在图上；
    // soviet 是在苏军手里的城市 id，其余城市归德军（依据见 b4m.js 的 COUNTER_START 注释、research/dec5_final.md B 部分）
    counter: {
      units: {
        s30: [10, 0, "full", 2],
        s1sh: [10, 1, "full", 2],
        s16: [10, 2, "full", 7],
        s20: [11, 2, "full", 1],
        s5: [9, 3, "reduced", 5],
        s2gc: [10, 3, "reduced", 5],
        s33: [9, 4, "reduced", 6],
        s43: [10, 4, "reduced", 5],
        s49: [10, 5, "reduced", 5],
        s50: [10, 6, "reduced", 6],
        s1gc: [11, 5, "full", 6],
        s10: [12, 5, "full", 1],
        s3: [11, 8, "reduced", 5],
        s13: [11, 9, "reduced", 5],
        g41: [8, 0, "reduced", 9],
        g56: [9, 1, "reduced", 8],
        g46: [9, 2, "full", 9],
        g5: [8, 1, "full", 8],
        g40: [7, 2, "full", 9],
        g9: [8, 2, "full", 8],
        g7: [7, 3, "full", 5],
        g20: [8, 3, "full", 9],
        g57: [7, 4, "reduced", 5],
        g12: [8, 4, "full", 4],
        g13: [9, 5, "full", 5],
        g42: [9, 6, "full", 8],
        g24: [11, 6, "reduced", 9],
        g53: [11, 7, "reduced", 8],
        g47: [12, 6, "reduced", 8],
        g35: [10, 8, "reduced", 6],
        g34: [11, 10, "full", 7],
      },
      soviet: ["moscow", "tula", "ryazan"],
    },
    // 电脑执德方时第 1 回合的 4 套摆法 {部队 id: [x, y]}，随机取一套；按 b4mUnits 里德军的先后每秒摆一个
    aiSetups: [
      {
        g24: [3, 6], g41: [3, 7], g57: [3, 8], g46: [3, 4], g47: [2, 4], g56: [2, 5], g40: [1, 4], g48: [1, 3],
        g23: [1, 1], g35: [1, 2], g7: [3, 9], g8: [3, 10], g9: [2, 6], g5: [1, 5], g13: [1, 6], g20: [0, 2],
        g27: [0, 3], g53: [2, 8], g6: [2, 9], g12: [0, 5], g34: [1, 9], g42: [1, 10],
      },
      {
        g24: [3, 8], g41: [3, 7], g57: [3, 6], g46: [2, 5], g47: [2, 4], g56: [3, 4], g40: [1, 4], g48: [1, 3],
        g23: [1, 2], g35: [1, 1], g7: [3, 10], g8: [3, 9], g9: [2, 9], g5: [2, 8], g13: [2, 6], g20: [1, 6],
        g27: [1, 5], g53: [0, 5], g6: [0, 3], g12: [0, 2], g34: [1, 9], g42: [1, 10],
      },
      {
        g24: [1, 1], g41: [1, 2], g57: [1, 3], g46: [1, 4], g47: [2, 4], g56: [3, 4], g40: [3, 6], g48: [3, 7],
        g23: [3, 8], g35: [3, 9], g7: [3, 10], g8: [2, 9], g9: [2, 8], g5: [2, 6], g13: [2, 5], g20: [1, 6],
        g27: [1, 5], g53: [0, 2], g6: [0, 3], g12: [0, 5], g34: [1, 9], g42: [1, 10],
      },
      {
        g24: [3, 6], g41: [3, 9], g57: [3, 10], g46: [3, 4], g47: [2, 4], g56: [1, 1], g40: [3, 7], g48: [3, 8],
        g23: [1, 3], g35: [1, 2], g7: [1, 4], g8: [2, 5], g9: [2, 8], g5: [2, 9], g13: [2, 6], g20: [1, 6],
        g27: [1, 5], g53: [0, 2], g6: [0, 3], g12: [0, 5], g34: [1, 9], g42: [1, 10],
      },
    ],
    // 锦标赛模式可以调动的苏军预备集团军（对话 2）：它们开局格上的苏军部队可以调走（第 1 回合调动时就是它们自己）
    tournamentReserve: ["s16", "s30", "s43"],
  },
  dams: {},
  waterGroups: {},
};
