/* site core: tiny, deferred. Charts code loads lazily only when a chart gets close to the viewport. */
(function () {
  var d = document, root = d.documentElement, ver = (d.currentScript && d.currentScript.src.split("?v=")[1]) || "";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function store(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }

  /* theme */
  function isDark() { var t = root.getAttribute("data-theme"); return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; }
  $$("[data-theme-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.classList.add("theme-switching");
      root.setAttribute("data-theme", next); store("sd-theme", next);
      setTimeout(function () { root.classList.remove("theme-switching"); }, 350);
    });
  });
  /* text size: m -> l -> s -> m */
  $$("[data-fs-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      var cur = root.getAttribute("data-fs") || "m", next = cur === "m" ? "l" : cur === "l" ? "s" : "m";
      if (next === "m") root.removeAttribute("data-fs"); else root.setAttribute("data-fs", next);
      store("sd-fs", next === "m" ? null : next);
    });
  });

  /* bottom sheets (menu, toc) */
  function sheet(id, openSel, closeSel) {
    var el = d.getElementById(id); if (!el) return;
    var openers = $$(openSel), last = null;
    function set(open) {
      el.classList.toggle("is-open", open);
      openers.forEach(function (o) { o.setAttribute("aria-expanded", open ? "true" : "false"); });
      root.style.overflow = open ? "hidden" : "";
      if (open) { last = d.activeElement; var f = $("a,button", el.querySelector(".sheet-panel")); f && f.focus({ preventScroll: true }); }
      else if (last) last.focus({ preventScroll: true });
    }
    openers.forEach(function (o) { o.addEventListener("click", function () { set(true); }); });
    $$(closeSel, el).forEach(function (c) { c.addEventListener("click", function () { set(false); }); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && el.classList.contains("is-open")) set(false); });
  }
  sheet("menuSheet", "[data-menu-open]", "[data-menu-close]");
  sheet("tocSheet", "[data-toc-open]", "[data-toc-close]");

  /* reveal on scroll */
  var rv = $$(".rv");
  if (!("IntersectionObserver" in window) || reduce) { root.classList.add("rv-done"); }
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* reading progress, toc meter, active section, floating toc button */
  var bar = d.getElementById("readProgress"), meter = $("[data-toc-meter]"), fab = $(".toc-fab"), art = $("#article");
  if (art) {
    var ticking = false;
    function onScroll() {
      ticking = false;
      var r = art.getBoundingClientRect(), h = r.height - innerHeight * 0.6;
      var p = Math.min(1, Math.max(0, -r.top / (h > 0 ? h : 1)));
      if (bar) bar.style.transform = "scaleX(" + p + ")";
      if (meter) meter.style.transform = "scaleX(" + p + ")";
      if (fab) fab.classList.toggle("is-shown", r.top < -200 && r.bottom > innerHeight);
    }
    addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    requestAnimationFrame(onScroll);
    var links = $$(".toc-card .toc-link"), map = {};
    links.forEach(function (a) { map[decodeURIComponent(a.hash.slice(1))] = a; });
    var targets = Object.keys(map).map(function (id) { return d.getElementById(id); }).filter(Boolean);
    if (targets.length && "IntersectionObserver" in window) {
      var current = null;
      var tio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) current = e.target.id; });
        if (current) links.forEach(function (a) {
          var on = map[current] === a; a.classList.toggle("is-active", on);
          if (on && a.scrollIntoView && a.offsetParent) { var box = a.parentNode.parentNode; if (a.offsetTop < box.scrollTop || a.offsetTop > box.scrollTop + box.clientHeight - 40) box.scrollTop = a.offsetTop - 60; }
        });
      }, { rootMargin: "-15% 0px -70% 0px" });
      targets.forEach(function (t) { tio.observe(t); });
    }
  }

  /* home: topic filter (works with /#topic links too) */
  var grid = $("[data-cards]");
  if (grid) {
    var chips = $$("[data-filter]"), cards = $$(".post-card", grid), status = $("[data-filter-status]");
    function apply(topic, scroll) {
      var label = "";
      chips.forEach(function (c) { var on = c.getAttribute("data-filter") === topic; c.setAttribute("aria-pressed", on ? "true" : "false"); if (on) label = c.getAttribute("data-label"); });
      grid.classList.remove("is-filtering"); void grid.offsetWidth; grid.classList.add("is-filtering");
      cards.forEach(function (c, i) {
        var show = topic === "all" || c.getAttribute("data-topic") === topic;
        c.classList.toggle("is-hidden", !show);
        c.classList.toggle("sm:col-span-2", topic === "all" && i === 0);
        c.classList.toggle("lg:row-span-2", topic === "all" && i === 0);
        c.classList.add("is-in");
      });
      if (status) {
        var n = cards.filter(function (c) { return !c.classList.contains("is-hidden"); }).length;
        status.textContent = topic === "all" ? "همه " + n + " مقاله نمایش داده شد" : n + " مقاله در موضوع " + label + " نمایش داده شد";
      }
      if (scroll) d.getElementById("articles").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { var t = c.getAttribute("data-filter"); apply(t, false); history.replaceState(null, "", t === "all" ? location.pathname : "#" + t); }); });
    function fromHash() { var h = decodeURIComponent(location.hash.slice(1)); if (h && $('[data-filter="' + h + '"]')) apply(h, true); }
    addEventListener("hashchange", fromHash); fromHash();
  }

  /* home stats: count up once, only for numbers that start out of view (no flash, no shift) */
  var counts = $$("[data-count]");
  if (counts.length && !reduce && "IntersectionObserver" in window) {
    var run = function (el) {
      var to = +el.getAttribute("data-count"), t0 = 0;
      var step = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1100); el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    var sio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { sio.unobserve(e.target); run(e.target); } }); }, { threshold: 0.6 });
    var setup = function () {
      /* measure everything first, then write: one layout pass, no forced reflow. runs after fonts load so widths are final */
      var vh = innerHeight;
      var plan = counts.map(function (el) { var r = el.getBoundingClientRect(); return { el: el, seen: r.top < vh && r.bottom > 0, w: el.offsetWidth }; });
      plan.forEach(function (p) {
        if (p.seen) return;
        p.el.style.display = "inline-block"; p.el.style.minWidth = p.w + "px";
        p.el.textContent = "0"; sio.observe(p.el);
      });
    };
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(setup); else setup();
  }

  /* charts: load the interaction layer only when a chart is about to be seen */
  var charts = $$(".lg figure, .lg .l-fig, .lg .l-cut, .lg .l-survey, .lg .l-dv, .lg .l-viz, .lg .l-aio, .lg .l-cred, .lg .l-diagram-block, .lg .l-diag, .lg .l-tree, .lg table, .lg .l-funnel");
  if (charts.length) {
    var loaded = false;
    function load() { if (loaded) return; loaded = true; import("/assets/js/charts.js?v=" + ver).then(function (m) { m.init(charts); }); }
    if ("IntersectionObserver" in window) {
      var cio = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { cio.disconnect(); load(); } }, { rootMargin: "400px 0px" });
      charts.forEach(function (c) { cio.observe(c); });
    } else load();
  }
})();
