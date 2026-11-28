/* 规则知识库 · 咫尺莫斯科：凌骸焦土 — all the behaviour of the library, without a framework.
 *
 * A content page holds only <main class="doc"> (and an optional <footer class="doc-foot">). This script draws
 * around it the header (name, search, 中|EN, colours, back to the game), the left navigation from nav.js, the
 * “on this page” column, the previous / next cards; and inside it the copy-link buttons of the rules, the cross
 * references <a class="x">6.2</a> with their previews, the term tooltips <a class="t" href="glossary.html#zoc">,
 * the landing highlight, the search (Ctrl K or /), the scrolling tables and the figure zoom.
 * Load it in <head> after nav.js, without defer: it sets the colour scheme before the page is drawn.
 */
(function () {
  "use strict";

  var KB = window.KB || { version: "0", updated: "", name: { zh: "", en: "" }, parts: [], chapters: [] };
  if (!KB.find) KB.find = function () { return null; };
  var doc = document;
  var root = doc.documentElement;
  var LANG = /^en/i.test(root.getAttribute("lang") || "") ? "en" : "zh";
  var OTHER = LANG === "zh" ? "en" : "zh";

  // ---------------------------------------------------------------- storage (every access in try/catch)
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) {
    try { if (v === null || v === undefined) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch (e) { /* private mode */ }
  }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* full or blocked */ } }

  // ---------------------------------------------------------------- colour scheme, at once
  var THEME_KEY = "kbTheme";
  function storedTheme() { var v = lsGet(THEME_KEY); return v === "light" || v === "dark" ? v : "auto"; }
  function applyTheme(v) { if (v === "light" || v === "dark") root.setAttribute("data-theme", v); else root.removeAttribute("data-theme"); }
  applyTheme(storedTheme());

  // ---------------------------------------------------------------- words
  var S = {
    zh: {
      skip: "跳到正文", menu: "章节目录", search: "搜索", searchPh: "搜索规则、术语或规则号",
      back: "回到游戏", home: "知识库首页", onPage: "本页", onPageInline: "本页目录",
      print: "打印本章", copyPage: "复制本页链接", copiedPage: "已复制本页链接",
      copyRule: "复制 {0} 的链接", copied: "已复制 {0} 的链接", copyFail: "无法复制：请复制地址栏里的链接",
      rule: "规则 ", open: "打开 {0}", openGl: "在术语表中打开", prev: "上一章", next: "下一章",
      ver: "规则版本 {0} · {1} 修订", changelog: "修订记录", rev: "{0} 修订", revTitle: "本条在 {0} 版修订，见修订记录",
      themeAuto: "配色：跟随系统", themeLight: "配色：亮色", themeDark: "配色：暗色", themeNext: "点击切换",
      langLabel: "语言", toOther: "English version",
      loading: "正在载入……", pvFail: "无法载入预览。", pvNone: "找不到 {0}。", pvFile: "直接双击打开文件时无法预览：请用本地服务器浏览知识库。",
      related: "相关规则：", close: "关闭",
      sIdx: "正在建立索引……", sNone: "没有找到“{0}”。", sJump: "跳到 {0}", sRecent: "最近搜索",
      sHint: ["↑ ↓ 选择", "回车 打开", "Esc 关闭"], sEmpty: "输入中文、英文或规则号（如 6.2）。",
      sFile: "直接双击打开文件时只能搜索本页：请用本地服务器浏览知识库。", sPartial: "有 {0} 页没能读取，结果可能不全。",
      zoom: "放大图片", missing: "规则号 {0} 不存在", crumbs: "位置", pager: "上一章和下一章", toc: "本页小节",
      latestNone: "暂无修订记录。"
    },
    en: {
      skip: "Skip to the content", menu: "Chapters", search: "Search", searchPh: "Search rules, terms or a rule number",
      back: "Back to the game", home: "Library home", onPage: "On this page", onPageInline: "On this page",
      print: "Print this chapter", copyPage: "Copy the page link", copiedPage: "Link to this page copied",
      copyRule: "Copy the link to {0}", copied: "Link to {0} copied", copyFail: "Could not copy: copy the address bar instead",
      rule: "Rule ", open: "Open {0}", openGl: "Open in the glossary", prev: "Previous", next: "Next",
      ver: "Rules version {0} · revised {1}", changelog: "Changelog", rev: "revised {0}", revTitle: "Revised in version {0}: see the changelog",
      themeAuto: "Colours: follow the system", themeLight: "Colours: light", themeDark: "Colours: dark", themeNext: "click to change",
      langLabel: "Language", toOther: "中文版",
      loading: "Loading…", pvFail: "The preview could not be loaded.", pvNone: "{0} not found.", pvFile: "Previews do not work on pages opened straight from the disk: serve the library from a local web server.",
      related: "Rules: ", close: "Close",
      sIdx: "Building the index…", sNone: "Nothing found for “{0}”.", sJump: "Go to {0}", sRecent: "Recent searches",
      sHint: ["↑ ↓ to choose", "Enter to open", "Esc to close"], sEmpty: "Type a word, a term or a rule number (e.g. 6.2).",
      sFile: "Pages opened straight from the disk can only search themselves: serve the library from a local web server.", sPartial: "{0} pages could not be read: the results may be incomplete.",
      zoom: "Enlarge the picture", missing: "There is no rule {0}", crumbs: "You are here", pager: "Previous and next chapters", toc: "Sections of this page",
      latestNone: "No changes recorded yet."
    }
  };
  function t(k) {
    var s = S[LANG][k] !== undefined ? S[LANG][k] : S.zh[k];
    for (var i = 1; i < arguments.length; i++) s = String(s).split("{" + (i - 1) + "}").join(arguments[i]);
    return s;
  }

  var ICON = {
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 13.4a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1M13.4 10.6a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.1-1.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    light: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="4.5" cy="6" r="1.5" fill="currentColor"/><circle cx="4.5" cy="12" r="1.5" fill="currentColor"/><circle cx="4.5" cy="18" r="1.5" fill="currentColor"/></svg>'
  };

  // ---------------------------------------------------------------- small helpers
  function el(tag, attrs, html) {
    var e = doc.createElement(tag);
    if (attrs) for (var k in attrs) if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function clean(s) { return String(s || "").replace(/\s+/g, " ").replace(/^ | $/g, ""); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function chapterOf(file) {
    for (var i = 0; i < KB.chapters.length; i++) if (KB.chapters[i].file === file) return KB.chapters[i];
    return null;
  }
  function partOf(id) {
    for (var i = 0; i < KB.parts.length; i++) if (KB.parts[i].id === id) return KB.parts[i];
    return null;
  }
  function isRuleNumber(id) { return /^[1-9]?\d(\.[1-9]?\d){0,2}$/.test(id); }
  function hashId() {
    var h = location.hash.slice(1);
    try { return decodeURIComponent(h); } catch (e) { return h; }
  }
  function topH() { var h = doc.querySelector(".kb-top"); return h ? h.offsetHeight : 0; }
  function isTyping(n) { return n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)); }
  function firstHeading(sec) {
    for (var c = sec.firstElementChild; c; c = c.nextElementSibling) if (/^H[1-6]$/.test(c.tagName)) return c;
    return null;
  }
  function directChild(sec, sel) {
    for (var c = sec.firstElementChild; c; c = c.nextElementSibling) if (c.matches(sel)) return c;
    return null;
  }
  function headingTitle(h) {
    if (!h) return "";
    var c = h.cloneNode(true);
    each(c.querySelectorAll(".rn, .kb-link, .kb-rev, .en-name"), function (n) { n.parentNode.removeChild(n); });
    return clean(c.textContent);
  }
  function headingNumber(h, fallback) { var r = h && h.querySelector(".rn"); return r ? clean(r.textContent) : fallback || ""; }
  function currentFile() {
    var seg = location.pathname.split("/");
    var f = seg[seg.length - 1] || "";
    try { f = decodeURIComponent(f); } catch (e) { /* keep */ }
    return f || "index.html";
  }
  function onFrame(fn) { var busy = false; return function () { if (busy) return; busy = true; window.requestAnimationFrame(function () { busy = false; fn(); }); }; }

  var FILE = currentFile();
  var CH = chapterOf(FILE);
  var MAIN = null;
  var SECTIONS = [];      // {id, n, title, depth, el}
  lsSet("kbLang", LANG);

  // ---------------------------------------------------------------- cross references
  // a page that nav.js does not list (a template) points at its own rules
  function isLocal(f) { return f.chapter.file === FILE || (!CH && f.id && !!doc.getElementById(f.id)); }
  function refHref(ref) {
    var f = KB.find(ref);
    if (!f) return null;
    if (isLocal(f)) return f.id ? "#" + f.id : "#" + (MAIN ? MAIN.id : "main");
    return f.chapter.file + (f.id ? "#" + f.id : "");
  }
  function resolveRefs(scope) {
    each(scope.querySelectorAll("a.x"), function (a) {
      var ref = clean(a.getAttribute("data-r") || a.textContent);
      var href = refHref(ref);
      if (!href) {
        a.classList.add("kb-missing");
        a.setAttribute("title", t("missing", ref));
        return;
      }
      a.setAttribute("href", href);
      a.setAttribute("data-ref", ref);
    });
  }

  // ---------------------------------------------------------------- copying
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (ok, fail) {
      var ta = el("textarea", { readonly: "", style: "position:fixed;top:0;left:0;opacity:0;" });
      ta.value = text;
      doc.body.appendChild(ta);
      ta.select();
      var done = false;
      try { done = doc.execCommand("copy"); } catch (e) { done = false; }
      doc.body.removeChild(ta);
      if (done) ok(); else fail(new Error("copy"));
    });
  }
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = el("div", { class: "kb-toast", role: "status", "aria-live": "polite" }); doc.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2200);
  }
  function pageUrl() { return location.href.split("#")[0]; }

  // ---------------------------------------------------------------- the frame
  var menuBtn = null, navEl = null, navScrim = null, langLink = null;

  function themeLabel(v) { return t(v === "light" ? "themeLight" : v === "dark" ? "themeDark" : "themeAuto") + "（" + t("themeNext") + "）"; }
  function themeInner(v, withText) {
    return ICON[v] + (withText ? '<span class="lbl">' + esc(t(v === "light" ? "themeLight" : v === "dark" ? "themeDark" : "themeAuto")) + "</span>" : "");
  }
  function themeButton(withText) {
    var v = storedTheme();
    var b = el("button", { type: "button", class: "kb-icon-btn kb-theme", "aria-label": themeLabel(v), title: themeLabel(v), "data-text": withText ? "1" : null }, themeInner(v, withText));
    b.addEventListener("click", function () {
      var order = ["auto", "light", "dark"];
      var next = order[(order.indexOf(storedTheme()) + 1) % 3];
      lsSet(THEME_KEY, next === "auto" ? null : next);
      applyTheme(next);
      each(doc.querySelectorAll(".kb-theme"), function (x) {
        x.innerHTML = themeInner(next, x.getAttribute("data-text") === "1");
        x.setAttribute("aria-label", themeLabel(next));
        x.setAttribute("title", themeLabel(next));
      });
    });
    return b;
  }
  function backLink() {
    return el("a", { class: "kb-icon-btn kb-back", href: "../../index.html", title: t("back"), "aria-label": t("back") }, ICON.back + '<span class="lbl">' + esc(t("back")) + "</span>");
  }
  function otherHref(id) {
    return "../" + OTHER + "/" + FILE + (id ? "#" + id : "");
  }
  function updateLangHref(id) { if (langLink) langLink.setAttribute("href", otherHref(id || hashId() || "")); }

  function buildHeader() {
    var top = el("header", { class: "kb-top" });
    menuBtn = el("button", { type: "button", class: "kb-icon-btn kb-menu-btn", "aria-controls": "kb-nav", "aria-expanded": "false", "aria-label": t("menu"), title: t("menu") }, ICON.menu);
    menuBtn.addEventListener("click", function () { if (doc.body.classList.contains("kb-nav-open")) closeNav(); else openNav(); });
    top.appendChild(menuBtn);

    var brand = el("a", { class: "kb-brand", href: "index.html" },
      '<span class="kb-brand-name">' + esc(KB.name[LANG] || "") + "</span>" +
      '<span class="kb-brand-sub">' + esc((KB.library && KB.library[LANG]) || "") + "</span>" +
      '<span class="kb-brand-short">' + esc(((KB.short && KB.short[LANG]) || "") + " · " + ((KB.library && KB.library[LANG]) || "")) + "</span>" +
      '<span class="kb-brand-tiny">' + esc((KB.short && KB.short[LANG]) || "") + "</span>");
    top.appendChild(brand);

    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
    var sb = el("button", { type: "button", class: "kb-search-btn", "aria-label": t("search") + "（" + (mac ? "⌘" : "Ctrl") + " K）" },
      ICON.search + '<span class="ph">' + esc(t("searchPh")) + "</span><kbd>" + (mac ? "⌘ K" : "Ctrl K") + "</kbd>");
    sb.addEventListener("click", function () { openSearch(); });
    top.appendChild(sb);

    var tools = el("div", { class: "kb-tools" });
    var si = el("button", { type: "button", class: "kb-icon-btn kb-search-icon", "aria-label": t("search"), title: t("search") }, ICON.search);
    si.addEventListener("click", function () { openSearch(); });
    tools.appendChild(si);

    var lang = el("nav", { class: "kb-lang", "aria-label": t("langLabel") + " · Language" });
    var zhItem = LANG === "zh" ? '<span aria-current="true" lang="zh-CN">中</span>' : null;
    var enItem = LANG === "en" ? '<span aria-current="true" lang="en">EN</span>' : null;
    langLink = el("a", { href: otherHref(hashId()), hreflang: OTHER === "zh" ? "zh-CN" : "en", lang: OTHER === "zh" ? "zh-CN" : "en", title: t("toOther") }, OTHER === "zh" ? "中" : "EN");
    langLink.addEventListener("click", function () {
      lsSet("kbLang", OTHER);
      updateLangHref(hashId() || (activeItem ? activeItem.id : ""));
    });
    if (LANG === "zh") { lang.innerHTML = zhItem + '<span class="sep" aria-hidden="true"></span>'; lang.appendChild(langLink); }
    else { lang.appendChild(langLink); lang.insertAdjacentHTML("beforeend", '<span class="sep" aria-hidden="true"></span>' + enItem); }
    tools.appendChild(lang);
    tools.appendChild(themeButton());
    tools.appendChild(backLink());
    top.appendChild(tools);
    return top;
  }

  function navLinkHtml(c) {
    return '<span class="n">' + esc(c.n) + '</span><span class="tt">' + esc(c[LANG]) + "</span>";
  }
  function buildNav() {
    navEl = el("nav", { class: "kb-nav", id: "kb-nav", "aria-label": t("menu") });
    var home = el("a", { class: "kb-nav-home", href: "index.html" }, esc(t("home")));
    if (FILE === "index.html") home.setAttribute("aria-current", "page");
    navEl.appendChild(home);
    KB.parts.forEach(function (p) {
      var part = el("section", { class: "kb-nav-part" });
      part.appendChild(el("h2", null, esc(p[LANG])));
      var ol = el("ol");
      KB.chapters.forEach(function (c) {
        if (c.part !== p.id) return;
        var li = el("li");
        var a = el("a", { href: c.file }, navLinkHtml(c));
        if (c.file === FILE) {
          a.setAttribute("aria-current", "page");
          li.className = "is-current";
        }
        li.appendChild(a);
        ol.appendChild(li);
      });
      part.appendChild(ol);
      navEl.appendChild(part);
    });
    var extra = el("div", { class: "kb-nav-extra" });
    extra.appendChild(themeButton(true));
    extra.appendChild(backLink());
    navEl.appendChild(extra);
    navEl.addEventListener("click", function (e) { if (e.target.closest("a") && window.innerWidth < 1200) closeNav(); });
    return navEl;
  }
  function openNav() {
    doc.body.classList.add("kb-nav-open");
    menuBtn.setAttribute("aria-expanded", "true");
    if (!navScrim) {
      navScrim = el("div", { class: "kb-scrim kb-nav-scrim" });
      navScrim.addEventListener("click", closeNav);
    }
    doc.body.appendChild(navScrim);
    var cur = navEl.querySelector('[aria-current="page"]') || navEl.querySelector("a");
    if (cur) setTimeout(function () { cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: "nearest" }); }, 30);
  }
  function closeNav() {
    if (!doc.body.classList.contains("kb-nav-open")) return;
    doc.body.classList.remove("kb-nav-open");
    menuBtn.setAttribute("aria-expanded", "false");
    if (navScrim && navScrim.parentNode) navScrim.parentNode.removeChild(navScrim);
  }

  function crumbs() {
    if (!CH) return null;
    var p = partOf(CH.part);
    return el("nav", { class: "kb-crumbs", "aria-label": t("crumbs") },
      '<a href="index.html">' + esc(t("home")) + '</a><span class="sep" aria-hidden="true">›</span>' +
      (p ? "<span>" + esc(p[LANG]) + '</span><span class="sep" aria-hidden="true">›</span>' : "") +
      '<span aria-current="page">' + esc(CH.n + " " + CH[LANG]) + "</span>");
  }

  function pager() {
    var list = KB.chapters, i = -1;
    for (var k = 0; k < list.length; k++) if (list[k].file === FILE) i = k;
    var prev = i > 0 ? list[i - 1] : null;
    var next = i + 1 < list.length ? list[i + 1] : null;
    if (FILE !== "index.html" && i === -1) return null;
    var nav = el("nav", { class: "kb-pager", "aria-label": t("pager") });
    if (prev) nav.appendChild(el("a", { class: "kb-prev", href: prev.file, rel: "prev" }, '<span class="lbl">← ' + esc(t("prev")) + '</span><span class="tt"><span class="n">' + esc(prev.n) + "</span>" + esc(prev[LANG]) + "</span>"));
    if (next) nav.appendChild(el("a", { class: "kb-next", href: next.file, rel: "next" }, '<span class="lbl">' + esc(t("next")) + ' →</span><span class="tt"><span class="n">' + esc(next.n) + "</span>" + esc(next[LANG]) + "</span>"));
    return nav;
  }
  function versionHtml() {
    return esc(t("ver", KB.version, KB.updated)) + ' · <a href="changelog.html">' + esc(t("changelog")) + "</a>";
  }

  // ---------------------------------------------------------------- sections, the table of contents, the scroll spy
  function collectSections(main) {
    var out = [];
    each(main.querySelectorAll("section[id]"), function (sec) {
      var h = firstHeading(sec);
      if (!h || h.tagName === "H1") return;
      var depth = 0;
      for (var p = sec.parentElement; p && p !== main; p = p.parentElement) if (p.matches("section[id]")) depth++;
      if (depth > 1) return;
      out.push({ id: sec.id, n: headingNumber(h, ""), title: headingTitle(h), depth: depth, el: sec, head: h });
    });
    return out;
  }
  function tocList() {
    var ol = el("ol", { class: "kb-toc-list" });
    var last = null;
    SECTIONS.forEach(function (s) {
      var li = el("li");
      li.appendChild(el("a", { href: "#" + s.id, "data-id": s.id }, (s.n ? '<span class="n">' + esc(s.n) + "</span>" : "") + "<span>" + esc(s.title) + "</span>"));
      if (s.depth === 0 || !last) { ol.appendChild(li); last = li; }
      else {
        var sub = last.querySelector("ol");
        if (!sub) { sub = el("ol"); last.appendChild(sub); }
        sub.appendChild(li);
      }
    });
    return ol;
  }
  var activeItem = null;
  function spy() {
    if (!SECTIONS.length) return;
    var y = topH() + 28, cur = null;
    for (var i = 0; i < SECTIONS.length; i++) {
      if (SECTIONS[i].head.getBoundingClientRect().top - y <= 0) cur = SECTIONS[i];
      else break;
    }
    var se = doc.scrollingElement || root;
    if (se.scrollTop + window.innerHeight >= se.scrollHeight - 4 && se.scrollTop > 0) cur = SECTIONS[SECTIONS.length - 1];
    if (cur === activeItem) return;
    activeItem = cur;
    var top = cur;
    if (cur && cur.depth > 0) for (var k = SECTIONS.indexOf(cur); k >= 0; k--) if (SECTIONS[k].depth === 0) { top = SECTIONS[k]; break; }
    each(doc.querySelectorAll(".kb-toc-list a.is-active, .kb-nav-sec a.is-active"), function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
    if (!cur) return;
    each(doc.querySelectorAll('.kb-toc-list a[data-id="' + cssEsc(cur.id) + '"]'), function (a) { a.classList.add("is-active"); a.setAttribute("aria-current", "location"); });
    each(doc.querySelectorAll('.kb-nav-sec a[data-id="' + cssEsc(top.id) + '"]'), function (a) { a.classList.add("is-active"); });
    if (!location.hash) updateLangHref(cur.id);
    var aside = doc.querySelector(".kb-toc");
    var act = aside && aside.querySelector("a.is-active");
    if (act && aside.scrollHeight > aside.clientHeight) {
      var r = act.getBoundingClientRect(), ar = aside.getBoundingClientRect();
      if (r.top < ar.top + 40 || r.bottom > ar.bottom - 40) aside.scrollTop += r.top - ar.top - ar.height / 2;
    }
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/["\\]/g, "\\$&"); }

  // ---------------------------------------------------------------- landing highlight
  function land(id) {
    if (!id) return;
    var target = doc.getElementById(id);
    if (!target || target === MAIN) return;
    target.classList.remove("kb-land");
    void target.offsetWidth;
    target.classList.add("kb-land");
    clearTimeout(target._kbLand);
    target._kbLand = setTimeout(function () { target.classList.remove("kb-land"); }, 2000);
  }
  function jumpToHash() {
    var id = hashId();
    if (!id) return;
    var target = doc.getElementById(id);
    if (!target) return;
    try { target.scrollIntoView({ block: "start", behavior: "instant" }); } catch (e) { target.scrollIntoView(true); }
    land(id);
  }

  // ---------------------------------------------------------------- the rules: tidy numbers, copy links, revision badges
  function tidyHeadings(main) {
    each(main.querySelectorAll("h1 > .rn, h2 > .rn, h3 > .rn, h4 > .rn"), function (rn) {
      var n = rn.nextSibling;
      if (n && n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/^\s+/, "");
    });
  }
  function ruleTools(main) {
    each(main.querySelectorAll("section.rule[id]"), function (sec) {
      var h = firstHeading(sec);
      if (!h) return;
      var id = sec.id;
      var rev = sec.getAttribute("data-rev");
      if (rev) h.appendChild(el("a", { class: "kb-rev", href: (FILE === "changelog.html" ? "" : "changelog.html") + "#V" + rev, title: t("revTitle", rev) }, esc(t("rev", rev))));
      var b = el("button", { type: "button", class: "kb-link", "aria-label": t("copyRule", id), title: t("copyRule", id) }, ICON.link);
      b.addEventListener("click", function () {
        var text = (isRuleNumber(id) ? t("rule") : "") + id + " " + headingTitle(h) + " — " + pageUrl() + "#" + id;
        copyText(text).then(function () { toast(t("copied", id)); }, function () { toast(t("copyFail")); });
      });
      h.appendChild(b);
    });
  }

  // ---------------------------------------------------------------- tables and figures
  function tables(main) {
    each(main.querySelectorAll("table.chart"), function (tb) {
      if (tb.parentElement && tb.parentElement.classList.contains("kb-table")) return;
      var cap = tb.querySelector("caption");
      var w = el("div", { class: "kb-table", role: "region", tabindex: "0", "aria-label": cap ? clean(cap.textContent) : null });
      tb.parentNode.insertBefore(w, tb);
      w.appendChild(tb);
      if (tb.classList.contains("matrix")) matrix(tb);
    });
  }
  function matrix(tb) {
    function clear() { each(tb.querySelectorAll(".kb-hl, .kb-hl-cell"), function (c) { c.classList.remove("kb-hl", "kb-hl-cell"); }); }
    tb.addEventListener("mouseover", function (e) {
      var cell = e.target.closest("td, th");
      clear();
      if (!cell || !tb.contains(cell) || cell.cellIndex < 1 || cell.parentElement.parentElement.tagName === "THEAD") return;
      var idx = cell.cellIndex;
      each(cell.parentElement.cells, function (c) { c.classList.add("kb-hl"); });
      each(tb.rows, function (r) { if (r.cells[idx]) r.cells[idx].classList.add("kb-hl"); });
      cell.classList.add("kb-hl-cell");
    });
    tb.addEventListener("mouseleave", clear);
  }
  var zoomDlg = null;
  function figures(main) {
    each(main.querySelectorAll("figure img"), function (img) {
      if (img.closest("a")) return;
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      if (!img.getAttribute("title")) img.setAttribute("title", t("zoom"));
      img.addEventListener("click", function () { zoom(img); });
      img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); zoom(img); } });
    });
  }
  function zoom(img) {
    var src = img.getAttribute("data-full") || img.currentSrc || img.src;
    if (typeof window.HTMLDialogElement !== "function") { window.open(src, "_blank", "noopener"); return; }
    if (!zoomDlg) {
      zoomDlg = el("dialog", { class: "kb-zoom", "aria-label": t("zoom") }, '<img alt=""><p></p>');
      zoomDlg.addEventListener("click", function () { zoomDlg.close(); });
      doc.body.appendChild(zoomDlg);
    }
    var big = zoomDlg.querySelector("img");
    big.src = src;
    big.alt = img.alt || "";
    var cap = img.closest("figure").querySelector("figcaption");
    var p = zoomDlg.querySelector("p");
    p.textContent = cap ? clean(cap.textContent) : "";
    p.hidden = !cap;
    zoomDlg.showModal();
  }

  // ---------------------------------------------------------------- fetched pages
  var docCache = {};
  function getDoc(file) {
    if (file === FILE) return Promise.resolve(doc);
    if (!docCache[file]) {
      docCache[file] = fetch(file, { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error(r.status + " " + file); return r.text(); })
        .then(function (html) { return new DOMParser().parseFromString(html, "text/html"); });
      docCache[file].catch(function () { delete docCache[file]; });
    }
    return docCache[file];
  }
  function cloneClean(node) {
    var c = node.cloneNode(true);
    each(c.querySelectorAll("img, figure, button, script, style, .kb-link, .kb-rev, section.rule, .kb-table"), function (n) { n.parentNode.removeChild(n); });
    c.removeAttribute("id");
    each(c.querySelectorAll("[id]"), function (n) { n.removeAttribute("id"); });
    c.classList.remove("kb-land");
    return c;
  }
  function firstPara(sec) {
    for (var c = sec.firstElementChild; c; c = c.nextElementSibling) if (c.tagName === "P" && !c.classList.contains("brief")) return c;
    return null;
  }
  function ruleData(ref) {
    var f = KB.find(ref);
    if (!f) return Promise.reject(new Error(t("missing", ref)));
    var local = isLocal(f);
    return (local ? Promise.resolve(doc) : getDoc(f.chapter.file)).then(function (d) {
      var href = refHref(ref);
      var other = local ? "" : f.chapter.n + " " + f.chapter[LANG];
      if (!f.id) {
        var m = d.querySelector("main") || d.body;
        var key = m.querySelector(".c.key ul, .c.key ol");
        var lead = key || firstPara(m);
        var parts = [];
        if (lead) {
          var l = cloneClean(lead);
          if (key) while (l.children.length > 4) l.removeChild(l.lastElementChild);
          parts.push(l);
        }
        return { rn: f.chapter.n, title: f.chapter[LANG], parts: parts, href: href, open: t("open", f.chapter.n), page: "" };
      }
      var sec = d.getElementById(f.id);
      if (!sec) throw new Error(t("pvNone", ref));
      var h = firstHeading(sec);
      var brief = directChild(sec, "p.brief");
      var para = firstPara(sec);
      var list = [];
      if (brief) list.push(cloneClean(brief));
      if (para) list.push(cloneClean(para));
      if (!list.length) { var any = sec.querySelector("p, li"); if (any) list.push(cloneClean(any)); }
      return { rn: headingNumber(h, f.id), title: headingTitle(h), parts: list, href: href, open: t("open", f.id), page: other };
    });
  }
  function termId(a) {
    var href = a.getAttribute("href") || "";
    var m = /^(?:\.\/)?(?:glossary\.html)?#(.+)$/.exec(href);
    if (!m) return null;
    if (/^#/.test(href) && FILE !== "glossary.html") return null;
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }
  function termData(a) {
    var id = termId(a);
    if (!id) return Promise.reject(new Error(t("pvFail")));
    return getDoc("glossary.html").then(function (d) {
      var e = d.getElementById(id);
      if (!e) throw new Error(t("pvNone", id));
      var dfn = e.querySelector("dfn") || e.querySelector("dt") || e;
      var alt = e.querySelector(".alt");
      var def = e.querySelector(".def") || e.querySelector("dd p") || e.querySelector("dd");
      var rel = [];
      each(e.querySelectorAll(".see a.x"), function (x) { rel.push(clean(x.getAttribute("data-r") || x.textContent)); });
      return {
        rn: "", title: clean(dfn.textContent), alt: alt ? clean(alt.textContent) : "", parts: def ? [cloneClean(def)] : [], rel: rel,
        href: FILE === "glossary.html" ? "#" + id : "glossary.html#" + id, open: t("openGl"), page: ""
      };
    });
  }
  function dataFor(a) { return a.classList.contains("t") ? termData(a) : ruleData(a.getAttribute("data-ref") || clean(a.textContent)); }
  function fill(box, data) {
    box.innerHTML = "";
    var head = el("p", { class: "kb-pv-head" });
    if (data.rn) head.appendChild(el("span", { class: "rn" }, esc(data.rn)));
    head.appendChild(el("span", { class: "tt" }, esc(data.title)));
    if (data.alt) head.appendChild(el("span", { class: "alt", lang: OTHER === "zh" ? "zh-CN" : "en" }, esc(data.alt)));
    box.appendChild(head);
    if (data.page) box.appendChild(el("p", { class: "kb-pv-page" }, esc(data.page)));
    var body = el("div", { class: "kb-pv" });
    data.parts.forEach(function (p) { body.appendChild(p); });
    box.appendChild(body);
    if (data.rel && data.rel.length) {
      box.appendChild(el("p", { class: "kb-pv-rel" }, esc(t("related")) + data.rel.map(function (r) { return '<a class="x">' + esc(r) + "</a>"; }).join(LANG === "zh" ? "、" : ", ")));
    }
    var more = el("p", { class: "kb-pv-more" });
    more.appendChild(el("a", { href: data.href }, esc(data.open) + " →"));
    box.appendChild(more);
    resolveRefs(box);
  }
  function failMsg(err) {
    if (location.protocol === "file:") return t("pvFile");
    return err && err.message ? err.message : t("pvFail");
  }

  // ---------------------------------------------------------------- previews: hover / focus cards (two levels), sheets on touch
  var POP_DELAY = 300, CLOSE_DELAY = 260;
  var stack = [];                 // { card, link, level }
  var hoverEl = null, openT = null, closeT = null, pending = null, lastPointer = "mouse", noFocusPop = null;

  function linkOf(n) { return n && n.closest ? n.closest("a.x, a.t") : null; }
  function previewable(a) {
    if (!a || !a.getAttribute("href") || a.classList.contains("kb-missing")) return false;
    if (a.closest(".kb-sheet, .kb-search, .kb-nav, .kb-toc, .kb-toc-inline")) return false;
    if (a.classList.contains("t")) return !!termId(a);
    return true;
  }
  function levelOf(a) { var c = a.closest(".kb-pop"); return c ? +c.getAttribute("data-level") + 1 : 1; }
  function keepFor(n) {
    if (!n || !n.closest) return 0;
    var a = linkOf(n);
    if (a) for (var i = stack.length - 1; i >= 0; i--) if (stack[i].link === a) return stack[i].level;
    var c = n.closest(".kb-pop");
    return c ? +c.getAttribute("data-level") : 0;
  }
  function closeAbove(level) {
    while (stack.length && stack[stack.length - 1].level > level) {
      var s = stack.pop();
      if (s.card.parentNode) s.card.parentNode.removeChild(s.card);
      s.link.removeAttribute("aria-expanded");
      s.link.removeAttribute("aria-controls");
      s.link._kbIn = false;
    }
  }
  function sync() { closeAbove(Math.max(keepFor(hoverEl), keepFor(doc.activeElement))); }
  function laterSync() { clearTimeout(closeT); closeT = setTimeout(sync, CLOSE_DELAY); }
  function cancelOpen() { clearTimeout(openT); pending = null; }
  function scheduleOpen(a) {
    for (var i = 0; i < stack.length; i++) if (stack[i].link === a) return;
    if (pending === a) return;
    cancelOpen();
    pending = a;
    openT = setTimeout(function () {
      pending = null;
      if (linkOf(hoverEl) === a || doc.activeElement === a) openPop(a);
    }, POP_DELAY);
  }
  function place(card, a) {
    var rects = a.getClientRects();
    var r = rects.length ? rects[0] : a.getBoundingClientRect();
    var vw = root.clientWidth, vh = window.innerHeight;
    var cw = card.offsetWidth, ch = card.offsetHeight;
    var left = Math.max(16, Math.min(r.left, vw - cw - 16));
    var top = r.bottom + 8;
    if (top + ch > vh - 8 && r.top - 8 - ch > topH()) top = r.top - 8 - ch;
    card.style.left = Math.round(left + window.pageXOffset) + "px";
    card.style.top = Math.round(top + window.pageYOffset) + "px";
  }
  var popSeq = 0;
  function openPop(a) {
    var level = levelOf(a);
    if (level > 2) return;
    closeAbove(level - 1);
    var card = el("div", { class: "kb-pop", "data-level": level, id: "kb-pop-" + (++popSeq), role: "dialog", "aria-label": clean(a.textContent) }, '<p class="kb-pv-msg">' + esc(t("loading")) + "</p>");
    doc.body.appendChild(card);
    a.setAttribute("aria-expanded", "true");
    a.setAttribute("aria-controls", card.id);
    stack.push({ card: card, link: a, level: level });
    place(card, a);
    dataFor(a).then(function (data) {
      if (!card.parentNode) return;
      fill(card, data);
      card.setAttribute("aria-label", (data.rn ? data.rn + " " : "") + data.title);
      place(card, a);
    }, function (err) {
      if (!card.parentNode) return;
      card.innerHTML = '<p class="kb-pv-msg">' + esc(failMsg(err)) + "</p>";
      place(card, a);
    });
  }
  function focusVisible(n) { try { return n.matches(":focus-visible"); } catch (e) { return true; } }
  function focusables(box) { return box.querySelectorAll("a[href], button, [tabindex]:not([tabindex='-1'])"); }

  var sheet = null, sheetScrim = null, sheetReturn = null;
  function openSheet(title, content) {
    closeSheet();
    closeAbove(0);
    sheetReturn = doc.activeElement;
    sheetScrim = el("div", { class: "kb-scrim" });
    sheetScrim.addEventListener("click", closeSheet);
    sheet = el("div", { class: "kb-sheet", role: "dialog", "aria-modal": "true", "aria-label": title, tabindex: "-1" });
    var bar = el("div", { class: "kb-sheet-bar" }, '<span class="kb-sheet-title">' + esc(title) + "</span>");
    var x = el("button", { type: "button", class: "kb-icon-btn", "aria-label": t("close"), title: t("close") }, ICON.close);
    x.addEventListener("click", closeSheet);
    bar.appendChild(x);
    sheet.appendChild(bar);
    sheet.appendChild(content);
    sheet.addEventListener("click", function (e) { var l = e.target.closest("a[href]"); if (l) closeSheet(true); });
    doc.body.appendChild(sheetScrim);
    doc.body.appendChild(sheet);
    sheet.focus({ preventScroll: true });
  }
  function closeSheet(keepFocus) {
    if (!sheet) return;
    sheet.parentNode.removeChild(sheet);
    if (sheetScrim && sheetScrim.parentNode) sheetScrim.parentNode.removeChild(sheetScrim);
    sheet = sheetScrim = null;
    if (keepFocus !== true && sheetReturn && sheetReturn.focus) sheetReturn.focus({ preventScroll: true });
  }
  function sheetPreview(a) {
    var box = el("div", { class: "kb-sheet-pv" }, '<p class="kb-pv-msg">' + esc(t("loading")) + "</p>");
    openSheet(clean(a.textContent), box);
    dataFor(a).then(function (data) { fill(box, data); }, function (err) { box.innerHTML = '<p class="kb-pv-msg">' + esc(failMsg(err)) + "</p>"; });
  }

  function initPreviews() {
    function pointer(e) { lastPointer = e.pointerType || "mouse"; }
    doc.addEventListener("pointerdown", pointer, true);
    doc.addEventListener("pointerover", pointer, true);
    doc.addEventListener("mouseover", function (e) {
      if (lastPointer === "touch") return;
      hoverEl = e.target;
      laterSync();
      var a = linkOf(e.target);
      if (a && previewable(a)) scheduleOpen(a);
      else if (pending) cancelOpen();
    });
    doc.addEventListener("mouseout", function (e) { if (!e.relatedTarget) { hoverEl = null; cancelOpen(); laterSync(); } });
    doc.addEventListener("focusin", function (e) {
      laterSync();
      var a = linkOf(e.target);
      if (a && previewable(a) && lastPointer !== "touch" && a !== noFocusPop && focusVisible(e.target)) scheduleOpen(a);
    });
    doc.addEventListener("focusout", function (e) { if (e.target === noFocusPop) noFocusPop = null; laterSync(); });
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !stack.length) return;
      var act = doc.activeElement;
      for (var i = stack.length - 1; i >= 0; i--) {
        var s = stack[i];
        if (act === s.link && !e.shiftKey && !s.link._kbIn) {
          var f = focusables(s.card);
          if (f.length) { e.preventDefault(); s.link._kbIn = true; f[0].focus(); }
          return;
        }
        if (s.card.contains(act)) {
          var list = focusables(s.card);
          if ((!e.shiftKey && act === list[list.length - 1]) || (e.shiftKey && act === list[0])) {
            e.preventDefault();
            noFocusPop = s.link;
            closeAbove(s.level - 1);
            s.link.focus();
          }
          return;
        }
      }
    });
    doc.addEventListener("click", function (e) {
      var a = linkOf(e.target);
      if (!a || !previewable(a)) return;
      if ((lastPointer === "touch" || lastPointer === "pen") && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        sheetPreview(a);
      } else closeAbove(0);
    });
    window.addEventListener("resize", function () { closeAbove(0); });
  }

  // ---------------------------------------------------------------- search
  var SR = { box: null, input: null, list: null, items: [], sel: 0, index: null, building: null, failed: 0, back: null };
  var RECENT_KEY = "kbRecent:" + LANG;

  function norm(s) {
    s = String(s || "");
    try { s = s.normalize("NFKC"); } catch (e) { /* old browser */ }
    return s.toLowerCase();
  }
  var WORD = /^[a-z0-9\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff]+$/;
  var WORDCH = /[a-z0-9\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff]/;
  function findTok(hay, tok, from) {
    if (!hay || !tok) return -1;
    var i = hay.indexOf(tok, from || 0);
    if (!WORD.test(tok)) return i;                 // Chinese, numbers with dots, 6:1 …: substring
    while (i !== -1) {                              // English: the start of a word
      if (i === 0 || !WORDCH.test(hay.charAt(i - 1))) return i;
      i = hay.indexOf(tok, i + 1);
    }
    return -1;
  }
  function textOf(n) {
    var c = n.cloneNode(true);
    each(c.querySelectorAll("script, style, button, .kb-link, .kb-rev"), function (x) { x.parentNode.removeChild(x); });
    return clean(c.textContent);
  }
  function indexDoc(d, ch, order) {
    var out = [];
    var m = d.querySelector("main") || d.body;
    if (!m) return out;
    var key = m.querySelector(".c.key");
    out.push({ k: "c", f: ch.file, n: ch.n, o: order, id: "", r: ch.n, t: ch[LANG], b: key ? textOf(key) : "", x: "" });
    each(m.querySelectorAll("section.rule[id]"), function (sec) {
      var h = firstHeading(sec);
      var brief = directChild(sec, "p.brief");
      var c = sec.cloneNode(true);
      each(c.querySelectorAll("section.rule"), function (x) { x.parentNode.removeChild(x); });
      var hh = firstHeading(c); if (hh) c.removeChild(hh);
      var bb = directChild(c, "p.brief"); if (bb) c.removeChild(bb);
      out.push({ k: "r", f: ch.file, n: ch.n, o: order, id: sec.id, r: headingNumber(h, sec.id), t: headingTitle(h) || sec.id, b: brief ? textOf(brief) : "", x: textOf(c).slice(0, 6000) });
    });
    each(m.querySelectorAll(".term[id]"), function (e) {
      var dfn = e.querySelector("dfn") || e.querySelector("dt");
      var alt = e.querySelector(".alt");
      var def = e.querySelector(".def") || e.querySelector("dd");
      out.push({ k: "g", f: ch.file, n: ch.n, o: order, id: e.id, r: "", t: dfn ? textOf(dfn) : e.id, a: alt ? textOf(alt) : "", b: def ? textOf(def) : "", x: "" });
    });
    return out;
  }
  function prepare(idx) {
    idx.forEach(function (e, i) { e.i = i; e._id = norm(e.id); e._t = norm(e.t); e._a = norm(e.a || ""); e._b = norm(e.b); e._x = norm(e.x); });
    return idx;
  }
  function ensureIndex() {
    if (SR.index) return Promise.resolve(SR.index);
    if (SR.building) return SR.building;
    var key = "kbIndex:" + LANG + ":" + KB.version + ":" + KB.updated;
    var cached = ssGet(key);
    if (cached) {
      try { SR.index = prepare(JSON.parse(cached)); return Promise.resolve(SR.index); } catch (e) { /* rebuild */ }
    }
    SR.failed = 0;
    SR.building = Promise.all(KB.chapters.map(function (c, order) {
      return getDoc(c.file).then(function (d) { return indexDoc(d, c, order); }, function () { SR.failed++; return []; });
    })).then(function (lists) {
      var idx = [].concat.apply([], lists);
      if (!SR.failed) ssSet(key, JSON.stringify(idx));
      SR.index = prepare(idx);
      SR.building = null;
      return SR.index;
    });
    return SR.building;
  }
  function score(e, toks, qn) {
    var s = 0;
    for (var i = 0; i < toks.length; i++) {
      var tok = toks[i], best = 0, p;
      if (e._id && e._id === tok) best = 30;
      p = findTok(e._t, tok);
      if (p !== -1) best = Math.max(best, p === 0 ? 14 : 10);
      if (best < 9 && findTok(e._a, tok) !== -1) best = 9;
      if (best < 4 && findTok(e._b, tok) !== -1) best = 4;
      if (best < 1 && findTok(e._x, tok) !== -1) best = 1;
      if (!best) return 0;
      s += best;
    }
    if (e._t === qn) s += 20;
    if (e.k === "g") s += 2;
    if (e.k === "c") s += 1;
    return s;
  }
  function highlight(text, toks) {
    var n = norm(text);
    var ranges = [];
    if (n.length === text.length) {
      toks.forEach(function (tok) {
        for (var i = findTok(n, tok, 0); i !== -1; i = findTok(n, tok, i + tok.length)) ranges.push([i, i + tok.length]);
      });
    }
    if (!ranges.length) return esc(text);
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", pos = 0;
    ranges.forEach(function (r) {
      if (r[0] < pos) { if (r[1] > pos) { out += "<mark>" + esc(text.slice(pos, r[1])) + "</mark>"; pos = r[1]; } return; }
      out += esc(text.slice(pos, r[0])) + "<mark>" + esc(text.slice(r[0], r[1])) + "</mark>";
      pos = r[1];
    });
    return out + esc(text.slice(pos));
  }
  function snippet(e, toks) {
    var fields = [e.b, e.x];
    for (var f = 0; f < fields.length; f++) {
      var text = fields[f];
      if (!text) continue;
      var n = norm(text), at = -1;
      for (var i = 0; i < toks.length && at === -1; i++) at = findTok(n, toks[i]);
      if (at === -1) continue;
      var start = Math.max(0, at - 28);
      var piece = text.slice(start, start + 110);
      return (start > 0 ? "…" : "") + highlight(piece, toks) + (start + 110 < text.length ? "…" : "");
    }
    return e.b ? highlight(e.b.slice(0, 110), toks) + (e.b.length > 110 ? "…" : "") : "";
  }
  function hrefOf(e) {
    if (e.f === FILE) return e.id ? "#" + e.id : "#" + (MAIN ? MAIN.id : "main");
    return e.f + (e.id ? "#" + e.id : "");
  }
  function recent() { try { var r = JSON.parse(lsGet(RECENT_KEY) || "[]"); return Array.isArray(r) ? r.slice(0, 5) : []; } catch (e) { return []; } }
  function remember(q) {
    q = clean(q);
    if (!q) return;
    var r = recent().filter(function (x) { return x !== q; });
    r.unshift(q);
    lsSet(RECENT_KEY, JSON.stringify(r.slice(0, 5)));
  }

  function buildSearch() {
    SR.box = el("div", { class: "kb-search", role: "dialog", "aria-modal": "true", "aria-label": t("search"), hidden: "" });
    var panel = el("div", { class: "kb-search-panel" });
    var field = el("div", { class: "kb-search-field" }, ICON.search);
    SR.input = el("input", {
      type: "search", "aria-label": t("search"), placeholder: t("searchPh"), autocomplete: "off", spellcheck: "false",
      role: "combobox", "aria-expanded": "true", "aria-controls": "kb-search-list", "aria-autocomplete": "list", enterkeyhint: "search"
    });
    field.appendChild(SR.input);
    var x = el("button", { type: "button", class: "kb-icon-btn kb-search-close", "aria-label": t("close"), title: t("close") }, ICON.close);
    x.addEventListener("click", closeSearch);
    field.appendChild(x);
    panel.appendChild(field);
    SR.list = el("div", { class: "kb-search-body", id: "kb-search-list", role: "listbox", "aria-label": t("search") });
    panel.appendChild(SR.list);
    panel.appendChild(el("div", { class: "kb-search-foot", "aria-hidden": "true" }, S[LANG].sHint.map(function (h) { return "<span>" + esc(h) + "</span>"; }).join("")));
    SR.box.appendChild(panel);
    SR.box.addEventListener("mousedown", function (e) { if (e.target === SR.box) closeSearch(); });
    SR.input.addEventListener("input", render);
    SR.input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!SR.items.length) return;
        select(SR.sel + (e.key === "ArrowDown" ? 1 : -1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        var it = SR.items[SR.sel];
        if (it) activate(it);
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeSearch();
      }
    });
    SR.list.addEventListener("mousemove", function (e) {
      var a = e.target.closest("[role=option]");
      if (a) { var i = SR.items.indexOf(a); if (i !== -1 && i !== SR.sel) select(i, true); }
    });
    SR.list.addEventListener("click", function (e) {
      var a = e.target.closest("[role=option]");
      if (!a) return;
      e.preventDefault();
      activate(a);
    });
    doc.body.appendChild(SR.box);
  }
  function select(i, noScroll) {
    if (!SR.items.length) return;
    SR.sel = (i + SR.items.length) % SR.items.length;
    SR.items.forEach(function (a, k) { a.setAttribute("aria-selected", k === SR.sel ? "true" : "false"); });
    var cur = SR.items[SR.sel];
    SR.input.setAttribute("aria-activedescendant", cur.id);
    if (!noScroll) cur.scrollIntoView({ block: "nearest" });
  }
  function activate(a) {
    if (a.getAttribute("data-q") !== null) {
      SR.input.value = a.getAttribute("data-q");
      render();
      SR.input.focus();
      return;
    }
    remember(SR.input.value);
    var href = a.getAttribute("href");
    closeSearch(true);
    if (href.charAt(0) === "#") {
      if (location.hash === href) jumpToHash();
      else location.hash = href.slice(1);
    } else location.href = href;
  }
  var resSeq = 0;
  function option(href, n, title, sn, cls) {
    return '<a class="kb-res' + (cls ? " " + cls : "") + '" role="option" id="kb-res-' + (resSeq++) + '" aria-selected="false" href="' + esc(href) + '">' +
      '<span class="n">' + esc(n) + '</span><span class="tt">' + title + "</span>" + (sn ? '<span class="sn">' + sn + "</span>" : "") + "</a>";
  }
  function render() {
    var q = SR.input.value;
    var qn = clean(norm(q));
    var toks = qn ? qn.split(" ") : [];
    var html = "";
    resSeq = 0;
    if (!qn) {
      var r = recent();
      if (r.length) {
        html += '<div class="kb-search-group">' + esc(t("sRecent")) + "</div>";
        r.forEach(function (x) { html += '<a class="kb-res" role="option" id="kb-res-' + (resSeq++) + '" aria-selected="false" href="#" data-q="' + esc(x) + '"><span class="n">↺</span><span class="tt">' + esc(x) + "</span></a>"; });
      } else html += '<p class="kb-search-msg">' + esc(t("sEmpty")) + "</p>";
      return show(html);
    }
    var ref = clean(q).replace(/^(规则|rule)\s*/i, "").toUpperCase();
    var f = KB.find(ref);
    if (f) {
      var hit = SR.index ? SR.index.filter(function (e) { return e.k === "r" && e.id === ref; })[0] : null;
      var label = esc(t("sJump", ref)) + (hit ? " · " + esc(hit.t) : f.id ? "" : " · " + esc(f.chapter[LANG]));
      html += option(refHref(ref), ref, label, hit ? highlight(hit.b.slice(0, 110), []) : "", "jump");
    }
    if (!SR.index) {
      html += '<p class="kb-search-msg">' + esc(t("sIdx")) + "</p>";
      show(html);
      ensureIndex().then(function () { if (!SR.box.hidden) render(); });
      return;
    }
    var hits = [];
    SR.index.forEach(function (e) {
      if (f && e.k === "r" && e.id === ref) return;   // already offered as the jump
      var s = score(e, toks, qn);
      if (s) hits.push({ e: e, s: s });
    });
    hits.sort(function (a, b) { return b.s - a.s || a.e.o - b.e.o || a.e.i - b.e.i; });
    hits = hits.slice(0, 60);
    var groups = [], byFile = {};
    hits.forEach(function (h) {
      if (!byFile[h.e.f]) { byFile[h.e.f] = []; groups.push(h.e.f); }
      byFile[h.e.f].push(h);
    });
    groups.forEach(function (file) {
      var ch = chapterOf(file);
      html += '<div class="kb-search-group"><span class="n">' + esc(ch ? ch.n : "") + "</span>" + esc(ch ? ch[LANG] : file) + "</div>";
      byFile[file].forEach(function (h) {
        var e = h.e;
        var title = highlight(e.t, toks) + (e.a ? ' <span class="alt">· ' + highlight(e.a, toks) + "</span>" : "");
        html += option(hrefOf(e), e.k === "g" ? "G" : e.r || e.n, title, snippet(e, toks), e.k === "c" ? "chapter" : "");
      });
    });
    if (!hits.length && !f) html += '<p class="kb-search-msg">' + esc(t("sNone", clean(q))) + "</p>";
    if (SR.failed) html += '<p class="kb-search-msg">' + esc(location.protocol === "file:" ? t("sFile") : t("sPartial", SR.failed)) + "</p>";
    show(html);
  }
  function show(html) {
    SR.list.innerHTML = html;
    SR.items = Array.prototype.slice.call(SR.list.querySelectorAll("[role=option]"));
    SR.sel = 0;
    if (SR.items.length) select(0, true);
    else SR.input.removeAttribute("aria-activedescendant");
    SR.list.scrollTop = 0;
  }
  function openSearch(q) {
    if (!SR.box) buildSearch();
    closeAbove(0);
    closeSheet(true);
    closeNav();
    if (SR.box.hidden) SR.back = doc.activeElement;
    SR.box.hidden = false;
    doc.body.style.overflow = "hidden";
    if (typeof q === "string") SR.input.value = q;
    SR.input.focus();
    if (typeof q !== "string") SR.input.select();
    render();
    ensureIndex();
  }
  function closeSearch(navigating) {
    if (!SR.box || SR.box.hidden) return;
    SR.box.hidden = true;
    doc.body.style.overflow = "";
    if (navigating !== true && SR.back && SR.back.focus) SR.back.focus({ preventScroll: true });
  }
  function initSearchKeys() {
    doc.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        if (SR.box && !SR.box.hidden) closeSearch(); else openSearch();
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target) && !(SR.box && !SR.box.hidden)) {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === "Escape") {
        if (SR.box && !SR.box.hidden) { closeSearch(); return; }
        if (sheet) { closeSheet(); return; }
        if (stack.length) {
          var s = stack[stack.length - 1];
          var inside = s.card.contains(doc.activeElement);
          closeAbove(s.level - 1);
          if (inside || doc.activeElement === s.link) { noFocusPop = s.link; s.link.focus(); }
          return;
        }
        closeNav();
      }
    });
  }

  // ---------------------------------------------------------------- the home page
  function home(main) {
    each(main.querySelectorAll("[data-kb-part]"), function (ul) {
      var id = ul.getAttribute("data-kb-part");
      var html = "";
      KB.chapters.forEach(function (c) {
        if (c.part === id) html += '<li><a href="' + esc(c.file) + '"><span class="n">' + esc(c.n) + "</span>" + esc(c[LANG]) + "</a></li>";
      });
      if (html) ul.innerHTML = html;
    });
    each(main.querySelectorAll("form[data-kb-search]"), function (form) {
      var input = form.querySelector("input");
      if (!input) return;
      form.addEventListener("submit", function (e) { e.preventDefault(); openSearch(input.value); input.value = ""; });
      input.addEventListener("input", function () { var v = input.value; input.value = ""; openSearch(v); });
      input.addEventListener("focus", function () { if (input.value) { var v = input.value; input.value = ""; openSearch(v); } });
    });
    each(main.querySelectorAll("[data-kb-version]"), function (n) { n.textContent = KB.version + " · " + KB.updated; });
    var latest = main.querySelector("[data-kb-latest]");
    if (latest) {
      var max = +latest.getAttribute("data-kb-latest") || 3;
      getDoc("changelog.html").then(function (d) {
        var items = Array.prototype.slice.call(d.querySelectorAll("section.rule[id^='V']"), 0, max);
        if (!items.length) return;
        latest.innerHTML = "";
        items.forEach(function (sec) {
          var h = firstHeading(sec), brief = directChild(sec, "p.brief");
          var p = el("p", { class: "kb-latest-item" });
          p.appendChild(el("a", { href: "changelog.html#" + sec.id }, '<span class="rn">' + esc(headingNumber(h, sec.id)) + "</span>" + esc(headingTitle(h))));
          if (brief) p.appendChild(doc.createTextNode(" — " + textOf(brief)));
          latest.appendChild(p);
        });
      }, function () { /* keep the text written in the page */ });
    }
  }

  // ---------------------------------------------------------------- start
  function init() {
    var main = doc.querySelector("main");
    if (!main) return;
    MAIN = main;
    if (!main.id) main.id = "main";
    doc.body.classList.add("kb-js");
    tidyHeadings(main);

    var body = doc.body;
    var skip = el("a", { class: "kb-skip", href: "#" + main.id }, esc(t("skip")));
    var header = buildHeader();
    var shell = el("div", { class: "kb-shell" });
    var nav = buildNav();
    var col = el("div", { class: "kb-col" });
    var foot = doc.querySelector("footer.doc-foot") || el("footer", { class: "doc-foot" });
    var cr = crumbs();

    SECTIONS = collectSections(main);

    if (cr) col.appendChild(cr);
    if (SECTIONS.length) {
      var det = el("details", { class: "kb-toc-inline" }, "<summary>" + esc(t("onPageInline")) + "</summary>");
      det.appendChild(tocList());
      det.addEventListener("click", function (e) { if (e.target.closest("a")) det.open = false; });
      col.appendChild(det);
    }
    main.parentNode.insertBefore(shell, main);
    col.appendChild(main);
    col.appendChild(foot);
    var pg = pager();
    if (pg) foot.appendChild(pg);
    foot.appendChild(el("p", { class: "kb-foot-ver" }, versionHtml()));

    var aside = el("aside", { class: "kb-toc", "aria-label": t("toc") });
    if (SECTIONS.length) {
      aside.appendChild(el("h2", null, esc(t("onPage"))));
      aside.appendChild(tocList());
    }
    var tools = el("div", { class: "kb-toc-tools" });
    var pr = el("button", { type: "button", class: "kb-icon-btn" }, ICON.print + "<span>" + esc(t("print")) + "</span>");
    pr.addEventListener("click", function () { window.print(); });
    var cp = el("button", { type: "button", class: "kb-icon-btn" }, ICON.link + "<span>" + esc(t("copyPage")) + "</span>");
    cp.addEventListener("click", function () { copyText(pageUrl()).then(function () { toast(t("copiedPage")); }, function () { toast(t("copyFail")); }); });
    if (FILE !== "index.html") tools.appendChild(pr);
    tools.appendChild(cp);
    aside.appendChild(tools);
    aside.appendChild(el("p", { class: "kb-ver" }, "v" + esc(KB.version) + " · " + esc(KB.updated) + '<br><a href="changelog.html">' + esc(t("changelog")) + "</a>"));

    shell.appendChild(nav);
    shell.appendChild(col);
    shell.appendChild(aside);
    body.insertBefore(header, shell);
    body.insertBefore(skip, header);

    // the sections of the current chapter, under its entry in the left navigation
    var cur = nav.querySelector("li.is-current");
    if (cur && SECTIONS.length) {
      var sec = el("ol", { class: "kb-nav-sec" });
      SECTIONS.forEach(function (s) {
        if (s.depth) return;
        var li = el("li");
        li.appendChild(el("a", { href: "#" + s.id, "data-id": s.id }, (s.n ? '<span class="n">' + esc(s.n) + "</span>" : "") + "<span>" + esc(s.title) + "</span>"));
        sec.appendChild(li);
      });
      cur.appendChild(sec);
    }

    if (SECTIONS.length) {
      var fab = el("button", { type: "button", class: "kb-fab", "aria-label": t("onPage") }, ICON.list + "<span>" + esc(t("onPage")) + "</span>");
      fab.addEventListener("click", function () { var l = tocList(); openSheet(t("onPage"), l); });
      body.appendChild(fab);
    }

    resolveRefs(doc);
    ruleTools(main);
    tables(main);
    figures(main);
    home(main);
    initPreviews();
    initSearchKeys();

    doc.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href^='#']");
      if (a && a.getAttribute("href") === location.hash && a.getAttribute("href").length > 1) land(hashId());
    });
    window.addEventListener("hashchange", function () { closeAbove(0); land(hashId()); updateLangHref(); });
    var onScroll = onFrame(spy);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    if (location.hash) {
      jumpToHash();
      window.addEventListener("load", function () {
        var target = doc.getElementById(hashId());
        if (target && Math.abs(target.getBoundingClientRect().top - topH()) > 40) {
          try { target.scrollIntoView({ block: "start", behavior: "instant" }); } catch (e) { target.scrollIntoView(true); }
        }
      });
    }
    spy();
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init);
  else init();
})();
