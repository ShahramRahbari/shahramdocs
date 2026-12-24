/* Chart interaction layer. Loaded on demand by main.js when the first chart nears the viewport.
   - entrance + pause looping motion when off screen (transform/opacity only)
   - hover / tap on any chart mark: focus it, dim the rest, show a tooltip with its labels and value
   - HTML bar rows get the same behaviour, tables get row + column highlight
   - wide SVGs scroll sideways on small screens instead of shrinking text */
const d = document;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
let tip, tipIn, tipKey = "", tipW = 0, tipH = 0;
/* one shared tooltip, moved with transform only (no layout work while the pointer moves) */
function tooltip() {
  if (!tip) {
    tip = d.createElement("div"); tip.className = "ch-tip"; tip.setAttribute("role", "status"); tip.setAttribute("aria-live", "polite");
    tipIn = d.createElement("div"); tipIn.className = "ch-tip-in"; tip.appendChild(tipIn); d.body.appendChild(tip);
  }
  return tip;
}
/* anchor: {x, top, bottom} in viewport px. The tip sits above the anchor, or below it when there is no room. */
function showTip(html, a) {
  const t = tooltip();
  if (html !== tipKey) { tipIn.innerHTML = html; tipKey = html; tipW = t.offsetWidth; tipH = t.offsetHeight; }
  const pad = 10, gap = 12, vw = d.documentElement.clientWidth;
  let x = Math.round(a.x - tipW / 2), y = Math.round(a.top - tipH - gap), below = false;
  if (y < pad + 64) { y = Math.round(a.bottom + gap); below = true; }
  if (y + tipH > innerHeight - pad) y = Math.max(pad, Math.round(a.top - tipH - gap));
  x = Math.max(pad, Math.min(vw - tipW - pad, x));
  t.style.transform = "translate3d(" + x + "px," + y + "px,0)";
  t.style.setProperty("--ax", Math.max(14, Math.min(tipW - 14, a.x - x)) + "px");
  t.classList.toggle("is-below", below);
  t.classList.add("is-on");
}
function hideTip() { if (tip) tip.classList.remove("is-on"); }
/* the single active target (svg mark, bar row or table row); cleared on scroll, resize, outside tap */
let active = null;
function setActive(a) { if (active && active !== a) active.off(); active = a; }
function clearActive() { if (active) { const a = active; active = null; a.off(); } hideTip(); }
const at = (r, x) => ({ x: x == null ? r.left + r.width / 2 : Math.max(r.left, Math.min(r.right, x)), top: r.top, bottom: r.bottom });
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clean = (s) => (s || "").replace(/\s+/g, " ").trim();

/* ---------- visibility: entrance + pausing loops ---------- */
function watch(els) {
  if (!("IntersectionObserver" in window) || reduce) { els.forEach((e) => e.classList.add("is-in")); return; }
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      e.target.classList.toggle("is-off", !e.isIntersecting && e.target.classList.contains("is-in"));
      if (e.isIntersecting) e.target.classList.add("is-in");
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
  els.forEach((e) => io.observe(e));
  // fast scrolling can jump over a chart: anything already above the fold counts as seen
  let left = els.slice(), tick = false;
  const sweep = () => {
    tick = false;
    left = left.filter((e) => { if (e.classList.contains("is-in")) return false; if (e.getBoundingClientRect().top < innerHeight) { e.classList.add("is-in"); return false; } return true; });
    if (!left.length) removeEventListener("scroll", onS);
  };
  const onS = () => { if (!tick) { tick = true; setTimeout(() => requestAnimationFrame(sweep), 120); } };
  addEventListener("scroll", onS, { passive: true });
}

/* ---------- SVG marks ---------- */
const SKIP = /(^|\s)l-(axis|axis-dash|svg-frame|cut-line)(\s|$)/;
function isMark(el, area) {
  if (el.closest("defs, marker, clipPath, mask, pattern, symbol")) return false;
  const cls = el.getAttribute("class") || "";
  if (SKIP.test(cls)) return false;
  const tag = el.tagName.toLowerCase();
  let b; try { b = el.getBBox(); } catch (e) { return false; }
  if (tag === "rect" && b.width * b.height > area * 0.55) return false;
  if (b.width < 3 && b.height < 3) return false;
  const cs = getComputedStyle(el);
  if (cs.visibility === "hidden" || cs.display === "none") return false;
  const filled = cs.fill && cs.fill !== "none" && cs.fillOpacity !== "0";
  const stroked = cs.stroke && cs.stroke !== "none" && parseFloat(cs.strokeWidth) > 0;
  return filled || stroked;
}
let labelCache = new WeakMap();
function labelsFor(svg, mark) {
  const hit = labelCache.get(mark); if (hit) return hit;
  const r = mark.getBoundingClientRect(), texts = svg.querySelectorAll("text");
  const inside = [], near = [];
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  texts.forEach((t) => {
    const s = clean(t.textContent); if (!s) return;
    const b = t.getBoundingClientRect(), tx = b.left + b.width / 2, ty = b.top + b.height / 2;
    if (tx >= r.left - 6 && tx <= r.right + 6 && ty >= r.top - 6 && ty <= r.bottom + 6) inside.push(t);
    else near.push([Math.hypot(tx - cx, ty - cy), t]);
  });
  let out = inside;
  if (!out.length) {
    near.sort((a, b) => a[0] - b[0]);
    const lim = Math.max(48, Math.min(90, Math.max(r.width, r.height) * 0.9));
    out = near.filter((n) => n[0] < lim).slice(0, 2).map((n) => n[1]);
  }
  const parts = [...new Set(out.map((t) => clean(t.textContent)).filter(Boolean))];
  const res = { texts: out, html: parts.length ? "<b>" + esc(parts[0]) + "</b>" + (parts.length > 1 ? "<br>" + esc(parts.slice(1).join(" · ")) : "") : "" };
  labelCache.set(mark, res);
  return res;
}
/* small marks anchor the tip to themselves; big shapes (areas, wide bands) follow the pointer */
function anchorFor(svg, m, e) {
  const r = m.getBoundingClientRect(), s = svg.getBoundingClientRect();
  const big = r.width > s.width * 0.45 || r.height > s.height * 0.55;
  if (big && e && e.clientX != null) return { x: e.clientX, top: e.clientY - 6, bottom: e.clientY + 18, follow: true };
  return at(r);
}
function enhanceSvg(svg, host) {
  if (svg.dataset.ch) return; svg.dataset.ch = "1";
  if (svg.closest("a, button, .l-btn")) return;
  // a drawing with no words has nothing to explain on hover; it keeps its motion only
  if (!svg.querySelector("text")) return;
  const vb = svg.viewBox && svg.viewBox.baseVal;
  const area = vb && vb.width ? vb.width * vb.height : 1e9;
  let n = 0;
  svg.querySelectorAll("rect, circle, ellipse, polygon, path, line, polyline").forEach((el) => { if (isMark(el, area)) { el.setAttribute("data-mark", ""); n++; } });
  if (!n) return;
  host.classList.add("is-interactive");
  addHint(host);
  let cur = null, hot = [], follow = false, leaveT = 0;
  const ctl = {
    off() { svg.classList.remove("is-focus"); hot.forEach((h) => h.classList.remove("is-hot")); hot = []; cur = null; },
  };
  const focus = (m, e) => {
    clearTimeout(leaveT);
    if (cur !== m) {
      const L = labelsFor(svg, m);
      if (!L.html) { if (cur) leave(); return; }
      setActive(ctl); ctl.off(); cur = m;
      hot = [m, ...L.texts]; hot.forEach((h) => h.classList.add("is-hot")); svg.classList.add("is-focus");
      host.classList.add("is-touched");
      active = ctl;
    }
    const L = labelsFor(svg, m); if (!L.html) return;
    const a = anchorFor(svg, m, e); follow = !!a.follow;
    showTip(L.html, a);
  };
  const leave = () => { clearTimeout(leaveT); leaveT = setTimeout(() => { if (active === ctl) clearActive(); }, 90); };
  svg.addEventListener("pointerover", (e) => { const m = e.target.closest && e.target.closest("[data-mark]"); if (m && svg.contains(m)) focus(m, e); else if (e.pointerType !== "touch" && cur) leave(); });
  let raf = 0, last = null;
  svg.addEventListener("pointermove", (e) => {
    if (!cur || !follow || e.pointerType === "touch") return;
    last = e; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (cur && last) showTip(labelsFor(svg, cur).html, anchorFor(svg, cur, last)); });
  });
  svg.addEventListener("pointerout", (e) => {
    if (e.pointerType === "touch") return;
    const to = e.relatedTarget, m = to && to.closest && to.closest("[data-mark]");
    if (!m || !svg.contains(m)) leave();
  });
  // keyboard: the figure can be focused and arrow keys walk through the marks
  if (host.dataset.kb) return; host.dataset.kb = "1";
  if (!host.hasAttribute("tabindex")) host.tabIndex = 0;
  let k = -1;
  host.addEventListener("keydown", (e) => {
    if (!/^Arrow|^Escape$/.test(e.key)) return;
    const marks = [...svg.querySelectorAll("[data-mark]")].filter((m) => labelsFor(svg, m).html);
    if (!marks.length) return;
    if (e.key === "Escape") { clearActive(); return; }
    e.preventDefault();
    k = (k + (/Left|Up/.test(e.key) ? -1 : 1) + marks.length) % marks.length;
    focus(marks[k], null);
  });
  host.addEventListener("blur", () => { if (active === ctl) clearActive(); });
}
/* hints live in the caption line, so they never sit on top of the drawing */
function capOf(el) {
  const h = el.closest("figure:not(.l-quote), .l-fig, .l-viz, .l-diagram-block, .l-scope");
  if (!h) return null;
  return [...h.querySelectorAll("figcaption, .l-fig-cap, .l-fcap")].find((c) => c.closest("figure:not(.l-quote), .l-fig, .l-viz, .l-diagram-block, .l-scope") === h) || null;
}
function addHint(el) {
  const cap = capOf(el);
  if (!fine || !cap || cap.querySelector(".chart-hint")) return;
  const hint = d.createElement("span"); hint.className = "chart-hint"; hint.setAttribute("aria-hidden", "true");
  hint.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 15a1.5 1.5 0 0 1 2.4-1.8L9 15"/></svg>تعاملی';
  cap.appendChild(hint);
}

/* ---------- wide SVGs on small screens: scroll sideways, keep text readable ---------- */
function fitWide(svg) {
  const vb = svg.viewBox && svg.viewBox.baseVal;
  if (!vb || !vb.width) return;
  const host = svg.parentElement;
  const avail = host.clientWidth;
  const scale = avail / vb.width;
  if (vb.width / vb.height < 1.25 || scale >= 0.62) return;
  const minW = Math.round(Math.min(vb.width * 0.72, 720));
  if (minW <= avail) return;
  let wrap = svg.closest(".l-fig-body, .l-scroll, .ch-scroll");
  if (!wrap) { wrap = d.createElement("div"); wrap.className = "ch-scroll"; svg.parentNode.insertBefore(wrap, svg); wrap.appendChild(svg); }
  wrap.style.overflowX = "auto"; wrap.style.overscrollBehaviorX = "contain";
  svg.style.minWidth = minW + "px";
  wrap.classList.add("is-wide");
  const cap = capOf(wrap);
  if (cap && !cap.querySelector(".chart-scroll-hint")) {
    const h = d.createElement("span"); h.className = "chart-scroll-hint"; h.setAttribute("aria-hidden", "true");
    h.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18"/></svg>برای دیدن کامل، بکش';
    cap.appendChild(h);
    wrap.addEventListener("scroll", () => { h.classList.add("is-done"); wrap.classList.add("is-scrolled"); }, { once: true, passive: true });
  }
  // RTL: start from the right edge
  requestAnimationFrame(() => { wrap.scrollLeft = wrap.scrollWidth; });
}

/* ---------- keep text readable on solid fills, in both themes ---------- */
function rgb(c) {
  if (!c) return null;
  const m = c.match(/[\d.]+/g); if (!m) return null;
  const k = c.startsWith("color(") ? 1 : 255;
  return m.slice(0, 3).map((v) => parseFloat(v) / k);
}
function lum(a) { return a.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0); }
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function fillOf(el, svg) {
  const cs = getComputedStyle(el);
  if (parseFloat(cs.fillOpacity) * parseFloat(cs.opacity) < 0.5) return null;
  let f = cs.fill;
  if (!f || f === "none") return null;
  if (f.startsWith("url(")) {
    const id = f.match(/#([^")]+)/); const g = id && svg.querySelector("#" + CSS.escape(id[1]));
    const stop = g && g.querySelector("stop"); if (!stop) return null;
    f = getComputedStyle(stop).stopColor;
  }
  return rgb(f);
}
function fixContrast(svg) {
  svg.classList.add("ch-measure");
  try { fixContrastNow(svg); } finally { svg.classList.remove("ch-measure"); }
}
function fixContrastNow(svg) {
  const sr = svg.getBoundingClientRect(); if (!sr.width) return;
  const texts = [...svg.querySelectorAll("text")].filter((t) => t.textContent.trim());
  texts.forEach((t) => t.classList.remove("on-dark", "on-light"));
  const shapes = [...svg.querySelectorAll("rect, circle, ellipse, polygon, path")].filter((e) => !e.closest("defs, marker"))
    .map((e) => ({ e, b: e.getBoundingClientRect() })).filter((o) => o.b.width * o.b.height <= sr.width * sr.height * 0.9);
  const plan = [];
  texts.forEach((t) => {
    const r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    let under = null;
    for (let i = shapes.length - 1; i >= 0; i--) {
      const { e: s, b } = shapes[i];
      if (!(x > b.left && x < b.right && y > b.top && y < b.bottom)) continue;
      if (s.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_PRECEDING) continue;
      const f = fillOf(s, svg); if (f) { under = f; break; }
    }
    if (!under) return;
    const tf = rgb(getComputedStyle(t).fill); if (!tf || ratio(tf, under) >= 3) return;
    plan.push([t, ratio([1, 1, 1], under) >= ratio([0.043, 0.07, 0.125], under) ? "on-dark" : "on-light"]);
  });
  plan.forEach(([t, c]) => t.classList.add(c));
}

/* ---------- HTML bar rows ---------- */
function pctOf(el) {
  const s = el.getAttribute("style") || "";
  const m = s.match(/(?:--w|width)\s*:\s*([\d.]+)%/);
  return m ? parseFloat(m[1]) : null;
}
function rowTip(row) {
  if (row.matches(".l-survey-row")) {
    const b = row.querySelector(".l-b"); const p = b ? pctOf(b) : null;
    const v = p == null ? "" : ((b.classList.contains("l-neg") ? -1 : 1) * (p / 50) * 3).toFixed(1);
    return "<b>" + esc(clean(row.querySelector(".l-lbl, .l-nm").textContent)) + "</b><br>اثر از نگاه متخصص ها: <span class='v'>" + (v > 0 ? "+" : "") + v + "</span> از 3";
  }
  if (row.matches(".l-dv-row")) {
    const lbl = row.querySelector(".l-lbl"); const name = lbl.firstChild ? clean(lbl.firstChild.textContent) : "";
    const small = clean((lbl.querySelector("small") || {}).textContent); const v = clean((row.querySelector(".l-v") || {}).textContent);
    return "<b><bdi>" + esc(name) + "</bdi></b><br>" + esc(small) + (v ? "<br>تغییر: <span class='v'>" + esc(v) + "</span>" : "");
  }
  if (row.matches(".l-cred-row")) {
    const first = row.firstElementChild; const title = clean(first.firstChild ? first.firstChild.textContent : first.textContent);
    const p = pctOf(row.querySelector(".l-bar i") || row);
    return "<b>" + esc(title) + "</b>" + (p != null ? "<br>میزان اتکا: <span class='v'>" + p + "%</span>" : "");
  }
  if (row.matches(".l-brow")) {
    const lab = clean(row.querySelector(".l-blabel").textContent);
    const vals = [...row.querySelectorAll(".l-bfill")].map((f) => (f.classList.contains("l-prev") ? "قبلی: " : "اخیر: ") + "<span class='v'>" + esc(clean(f.textContent)) + "</span>");
    return "<b>" + esc(lab) + "</b><br>" + vals.join(" · ");
  }
  if (row.matches(".l-fstep")) return "<b>" + esc(clean(row.querySelector(".l-fbar").textContent)) + "</b><br>" + esc(clean((row.querySelector(".l-fcap") || {}).textContent));
  if (row.matches(".l-aio-bars > div")) {
    const c = row.closest(".l-aio-c"); const h = c ? clean((c.querySelector("h4") || {}).textContent) : "";
    return "<b>" + esc(h) + "</b><br>" + (row.classList.contains("l-s") ? "با خلاصه هوش مصنوعی" : "بدون خلاصه") + ": <span class='v'>" + esc(clean(row.textContent)) + "</span>";
  }
  return "";
}
function enhanceRows(scope) {
  const rows = scope.querySelectorAll(".l-survey-row, .l-dv-row, .l-cred-row, .l-brow, .l-fstep, .l-aio-bars > div");
  const groups = new Set();
  rows.forEach((row, i) => {
    if (row.dataset.ch) return; row.dataset.ch = "1";
    row.querySelectorAll(".l-b, .l-bfill, .l-fbar, .l-bar > i").forEach((b) => b.style.setProperty("--i", i % 24));
    row.style.setProperty("--i", i % 24);
    if (!row.hasAttribute("tabindex")) row.tabIndex = 0;
    groups.add(row.parentElement);
  });
  groups.forEach((g) => {
    if (g.dataset.chg) return; g.dataset.chg = "1";
    const host = g.closest(".l-survey, .l-dv, .l-cred, .l-aio, .l-funnel, .l-btrack, figure, .l-fig") || g;
    host.classList.add("is-interactive"); addHint(host);
    let cur = null, leaveT = 0;
    const ctl = { off() { if (cur) cur.classList.remove("is-hot"); g.classList.remove("is-focus"); cur = null; } };
    const on = (row, e) => {
      clearTimeout(leaveT);
      const html = rowTip(row);
      if (cur !== row) { setActive(ctl); ctl.off(); cur = row; row.classList.add("is-hot"); g.classList.add("is-focus"); active = ctl; host.classList.add("is-touched"); }
      if (!html) { hideTip(); return; }
      const bar = row.querySelector(".l-b, .l-bfill:not(.l-prev), .l-fbar, .l-bar > i, .l-bar") || row;
      const br = bar.getBoundingClientRect(), rr = row.getBoundingClientRect();
      const x = e && e.pointerType === "mouse" && e.clientX != null ? e.clientX : br.left + br.width / 2;
      showTip(html, { x: Math.max(rr.left + 8, Math.min(rr.right - 8, x)), top: rr.top, bottom: rr.bottom });
    };
    const rowOf = (t) => t && t.closest && t.closest("[data-ch]");
    g.addEventListener("pointerover", (e) => { const r = rowOf(e.target); if (r && g.contains(r)) on(r, e); });
    let raf = 0, last = null;
    g.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !cur) return;
      last = e; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (cur && last) on(cur, last); });
    });
    g.addEventListener("pointerout", (e) => {
      if (e.pointerType === "touch") return;
      const r = rowOf(e.relatedTarget);
      if (!r || !g.contains(r)) { clearTimeout(leaveT); leaveT = setTimeout(() => { if (active === ctl) clearActive(); }, 90); }
    });
    g.addEventListener("focusin", (e) => { const r = rowOf(e.target); if (r) on(r, null); });
    g.addEventListener("focusout", (e) => { if (!g.contains(e.relatedTarget) && active === ctl) clearActive(); });
  });
}

/* ---------- tables: row + column highlight ---------- */
function enhanceTable(t) {
  if (t.dataset.ch) return; t.dataset.ch = "1";
  t.addEventListener("pointerover", (e) => {
    const cell = e.target.closest("td, th"); if (!cell) return;
    const i = cell.cellIndex;
    t.querySelectorAll(".is-col").forEach((c) => c.classList.remove("is-col"));
    t.querySelectorAll("tr").forEach((tr) => { const c = tr.cells[i]; if (c) c.classList.add("is-col"); });
  });
  t.addEventListener("pointerleave", () => t.querySelectorAll(".is-col").forEach((c) => c.classList.remove("is-col")));
}

/* ---------- interactive widgets carried over from the articles ---------- */
function diagTabs(root) {
  root.querySelectorAll(".l-diag").forEach((box) => {
    const tabs = [...box.querySelectorAll(".l-diag-tabs button")], panels = [...box.querySelectorAll(".l-diag-panel")];
    if (!tabs.length) return;
    box.querySelector(".l-diag-tabs").setAttribute("role", "tablist");
    tabs.forEach((b, i) => {
      b.setAttribute("role", "tab");
      const target = b.dataset.t ? box.querySelector("#" + CSS.escape(b.dataset.t)) : panels[i];
      const sel = target ? target.classList.contains("l-on") : i === 0;
      b.setAttribute("aria-selected", sel ? "true" : "false");
      b.addEventListener("click", () => {
        tabs.forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
        panels.forEach((p) => p.classList.toggle("l-on", p === target));
      });
    });
  });
}
function tree(root) {
  root.querySelectorAll(".l-tree").forEach((tr) => {
    const st = [...tr.querySelectorAll(".l-tstage")]; let pin = null;
    const act = (s) => { st.forEach((x) => x.classList.toggle("l-active", x === s)); tr.classList.toggle("l-has-active", !!s); };
    st.forEach((s) => {
      s.tabIndex = 0;
      s.addEventListener("pointerenter", () => act(s));
      s.addEventListener("pointerleave", () => { if (!pin) act(null); });
      s.addEventListener("focus", () => act(s));
      s.addEventListener("click", () => { pin = pin === s ? null : s; act(pin); });
    });
  });
}

const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
function setupSvg(svg) {
  if (svg.dataset.chs) return; svg.dataset.chs = "1";
  const host = svg.closest("figure, .l-fig, .l-viz, .l-cut, .l-diagram-block, .l-scope, .l-orb") || svg.parentElement;
  if (svg.closest(".l-cut")) return;
  fitWide(svg); enhanceSvg(svg, host); fixContrast(svg);
}

export function init() {
  const lg = d.querySelector(".lg"); if (!lg) return;
  const hosts = [...lg.querySelectorAll("figure:not(.l-quote), .l-fig, .l-viz, .l-cut, .l-diagram-block, .l-scope, .l-survey, .l-dv, .l-cred, .l-aio, .l-orb")];
  watch(hosts);
  // heavy work happens per chart, only when it gets close, and in idle time
  const pending = new Set(lg.querySelectorAll("svg"));
  const work = (svg) => { if (!pending.has(svg)) return; pending.delete(svg); idle(() => setupSvg(svg), { timeout: 400 }); };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); work(e.target); } }), { rootMargin: "300px 0px" });
    pending.forEach((s) => io.observe(s));
  } else pending.forEach(work);
  // a pointer that reaches a chart before idle time gets it set up right away
  pending.forEach((s) => s.addEventListener("pointerenter", () => { if (pending.has(s)) { pending.delete(s); setupSvg(s); } }, { once: true }));
  idle(() => { enhanceRows(lg); lg.querySelectorAll("table").forEach(enhanceTable); diagTabs(lg); tree(lg); });
  // a tip that no longer sits on its target is worse than none
  addEventListener("scroll", () => { if (active) clearActive(); }, { passive: true, capture: true });
  addEventListener("resize", () => { labelCache = new WeakMap(); clearActive(); }, { passive: true });
  d.addEventListener("pointerdown", (e) => { if (active && !(e.target.closest && e.target.closest("[data-mark], [data-ch]"))) clearActive(); }, { passive: true });
  const refix = () => setTimeout(() => lg.querySelectorAll("svg[data-chs]").forEach(fixContrast), 60);
  new MutationObserver(refix).observe(d.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", refix);
}
