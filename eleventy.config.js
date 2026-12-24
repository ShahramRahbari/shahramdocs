import LINKS from "./src/_data/links.js";
import { execFileSync } from "node:child_process";
import { minify } from "html-minifier-terser";
import path from "node:path";
// shahramdocs.com build config
// Every page is checked at build time: title <= 60 chars, description <= 140 chars, exactly one <h1>.
// If any check fails, the build stops and Cloudflare does not publish.

export default function (eleventyConfig) {
  // Tailwind 4: compile the design system before templates render
  eleventyConfig.on("eleventy.before", ({ directories }) => {
    const out = path.join(directories?.output || "_site", "assets", "app.css");
    const bin = path.join("node_modules", "@tailwindcss", "cli", "dist", "index.mjs");
    execFileSync(process.execPath, [bin, "-i", "src/styles/app.css", "-o", out, "--minify"], { stdio: ["ignore", "ignore", "inherit"] });
  });
  eleventyConfig.addWatchTarget("src/styles/");
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });
  eleventyConfig.addPassthroughCopy({ "src/img": "img" });
  eleventyConfig.addPassthroughCopy({ "src/site.webmanifest": "site.webmanifest" });

  // all articles, newest first
  eleventyConfig.addCollection("articles", (api) =>
    api.getFilteredByGlob("src/articles/*.html").sort((a, b) => b.date - a.date)
  );

  // related: same topic, excluding current, max 3 (filled from other topics if needed)
  eleventyConfig.addFilter("related", (all, page, topic, n = 3) => {
    const others = all.filter((a) => a.url !== page.url);
    const same = others.filter((a) => a.data.topic === topic);
    const rest = others.filter((a) => a.data.topic !== topic);
    return same.concat(rest).slice(0, n);
  });

  // footer latest: newest, excluding current page and anything already in the sidebar
  eleventyConfig.addFilter("latestExcept", (all, page, exclude = [], n = 3) => {
    const skip = new Set([page.url, ...exclude.map((a) => a.url)]);
    return all.filter((a) => !skip.has(a.url)).slice(0, n);
  });

  eleventyConfig.addFilter("hasLatin", (s) => /\p{Script=Latin}/u.test(String(s || "")));
  eleventyConfig.addFilter("hasPersian", (s) => /[\u0600-\u06FF]/.test(String(s || "")));
  eleventyConfig.addFilter("head", (arr, n) => (Array.isArray(arr) ? arr.slice(0, n) : []));
  eleventyConfig.addFilter("figCount", (html = "") => {
    const body = String(html);
    return (body.match(/<figure(?![^>]*l-quote)[\s>]/g) || []).length + (body.match(/<div class="l-(?:fig|viz|diagram-block)[\s"]/g) || []).length;
  });
  eleventyConfig.addFilter("byTopic", (all, topic) => all.filter((a) => a.data.topic === topic));

  // evidence card: count sources by type, in fixed order
  eleventyConfig.addFilter("evidenceCounts", (sources = [], types = []) => {
    const rows = types
      .map((t) => ({ ...t, count: sources.filter((s) => s.type === t.id).length }))
      .filter((r) => r.count > 0);
    const max = Math.max(1, ...rows.map((r) => r.count));
    return rows.map((r) => ({ ...r, w: Math.round((r.count / max) * 100) }));
  });

  eleventyConfig.addFilter("find", (arr, key, val) => (arr || []).find((x) => x[key] === val));
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("domain", (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } });

  // reading time: ~230 words per minute, ignoring markup, charts, inline CSS/JS and the sources list
  eleventyConfig.addFilter("readingTime", (html = "") => {
    const cut = html.search(/<(?:section|div)[^>]*class="[^"]*\b(?:l-sources-sec|l-srcbox)\b/);
    const text = (cut > 0 ? html.slice(0, cut) : html)
      .replace(/<(svg|style|script)\b[\s\S]*?<\/\1>/g, " ")
      .replace(/<[^>]+>/g, " ");
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 230));
  });


  // ---- internal links (exact anchors from _data/links.js) ----
  const VOID = new Set(["area","base","br","col","embed","hr","img","input","link","meta","source","track","wbr","path","rect","circle","line","polyline","polygon","ellipse","stop","use"]);
  const SKIPTAG = new Set(["a","h1","h2","h3","h4","h5","h6","figure","figcaption","svg","script","style","code","pre","button","nav","blockquote","table","dt","summary"]);
  const SKIPCLS = /class="[^"]*\b(l-)?(box|quote|cta|doc|doc-fa|doc-en|pat|patent|tldr|toc|ref|refs|claim|en-q|fa-q|source|sources|srcbox|srcgrp|srcs|src|evidence-notes|sources-sec|gloss|legend|fields|kpis|card|cards)\b/;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  eleventyConfig.addTransform("internal-links", function (content) {
    const out = this.page.outputPath || "";
    if (!out.includes("/articles/") || !out.endsWith(".html")) return content;
    const links = LINKS;
    const self = out.split("/").pop().replace(".html", "");
    const a = content.indexOf('<article class="article-body'), b = content.indexOf('<section class="author-card');
    if (a < 0 || b < 0) return content;
    const anchors = [];
    for (const [slug, list] of Object.entries(links)) if (slug !== self) for (const t of list) anchors.push({ slug, t });
    anchors.sort((x, y) => y.t.length - x.t.length);
    const used = new Set(); let count = 0; const MAX = 6;
    const parts = content.slice(a, b).split(/(<[^>]+>)/);
    const stack = [];
    for (let i = 0; i < parts.length && count < MAX; i++) {
      const p = parts[i];
      if (p.startsWith("<")) {
        if (p.startsWith("<!")) continue;
        const m = p.match(/^<(\/?)([a-zA-Z0-9-]+)/); if (!m) continue;
        const name = m[2].toLowerCase();
        if (m[1]) { const k = stack.map((s) => s.name).lastIndexOf(name); if (k >= 0) stack.length = k; continue; }
        if (VOID.has(name) || p.endsWith("/>")) continue;
        stack.push({ name, skip: SKIPTAG.has(name) || SKIPCLS.test(p) });
        continue;
      }
      if (!p.trim() || stack.some((s) => s.skip) || !stack.some((s) => s.name === "p" || s.name === "li" || s.name === "dd")) continue;
      for (const an of anchors) {
        if (used.has(an.slug) || count >= MAX) continue;
        const re = new RegExp("(?<![\\p{L}\\p{N}_])" + esc(an.t).replace(/ /g, "[ \\u200c]") + "(?![\\p{L}\\p{N}_])", "u");
        const m = parts[i].match(re);
        if (!m) continue;
        parts[i] = parts[i].slice(0, m.index) + `<a class="ilink" href="/articles/${an.slug}">` + m[0] + "</a>" + parts[i].slice(m.index + m[0].length);
        used.add(an.slug); count++;
        break;
      }
    }
    return content.slice(0, a) + parts.join("") + content.slice(b);
  });

  // isolate Latin runs (Q*, HJ Kim, PageRank...) inside Persian text so RTL lines never flip them
  // a run may start with digits glued to letters (100s, 4K) and keeps apostrophes, C++ / C# and "A, B" lists together
  const LATIN = /(?:\d[\d.,]*)?\p{Script=Latin}[\p{Script=Latin}\p{M}0-9.*_\-\/'’+#]*(?:(?:[ \-]|, |: | \/ | & | · )[\p{Script=Latin}0-9][\p{Script=Latin}\p{M}0-9.*_\-\/'’+#]*)*(?: ?\([\p{Script=Latin}0-9 ,.:\/\-]+\))?/gu;
  eleventyConfig.addTransform("bidi", function (content) {
    const out = this.page.outputPath || "";
    if (!out.endsWith(".html")) return content;
    const start = content.indexOf("<body");
    if (start < 0) return content;
    const head = content.slice(0, start), body = content.slice(start);
    let skip = 0;
    const parts = body.split(/(<[^>]+>)/);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.startsWith("<")) {
        const m = p.match(/^<(\/?)(svg|script|style|code|bdi|textarea)\b/i);
        if (m) skip += m[1] ? -1 : 1;
        if (/class="[^"]*\b(lt|url|en|rt|no|ten)\b/.test(p) && !p.startsWith("</") && !p.endsWith("/>")) { parts[i] = p + "\u0000"; }
        continue;
      }
      if (skip > 0 || !/\p{Script=Latin}/u.test(p)) continue;
      if (i > 0 && parts[i - 1].endsWith("\u0000")) continue;
      parts[i] = p.split(/(&#?\w+;)/).map((x) => (x.startsWith("&") && x.endsWith(";") ? x : x.replace(LATIN, (w) => "<bdi>" + w + "</bdi>"))).join("");
    }
    return head + parts.join("").replace(/\u0000/g, "");
  });

  // ---- SEO checks ----
  const problems = [];
  eleventyConfig.addLinter("seo-checks", function (content) {
    const out = this.page.outputPath || "";
    if (!out.endsWith(".html") || out.endsWith("404.html")) return;
    const title = (content.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "";
    const desc = (content.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
    const h1 = (content.match(/<h1[\s>]/g) || []).length;
    const canon = /<link rel="canonical" href="https:\/\/shahramdocs\.com[^"]*">/.test(content);
    const clean = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    if (clean(title).length > 60) problems.push(`${out}: title ${clean(title).length} chars (max 60)`);
    if (!desc) problems.push(`${out}: missing description`);
    if (clean(desc).length > 140) problems.push(`${out}: description ${clean(desc).length} chars (max 140)`);
    if (h1 !== 1) problems.push(`${out}: ${h1} <h1> tags (must be exactly 1)`);
    if (!canon) problems.push(`${out}: missing canonical`);
  });
  eleventyConfig.on("eleventy.after", async ({ dir }) => {
    // broken internal links
    const fs = await import("node:fs"); const path = await import("node:path");
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    for (const f of walk(dir.output).filter((f) => f.endsWith(".html"))) {
      const html = fs.readFileSync(f, "utf8");
      for (const m of html.matchAll(/href="(?:https:\/\/shahramdocs\.com)?(\/[^"#?]*)/g)) {
        const u = m[1].replace(/\/$/, "");
        if (!u) continue;
        const t = path.join(dir.output, u);
        if (!fs.existsSync(t) && !fs.existsSync(t + ".html")) problems.push(`${f}: broken internal link ${m[1]}`);
      }
      for (const m of html.matchAll(/href="(articles\/[^"]*)"/g)) problems.push(`${f}: relative link ${m[1]}`);
    }
    if (problems.length) {
      const msg = "SEO checks failed:\n - " + problems.join("\n - ");
      problems.length = 0;
      throw new Error(msg);
    }
  });

  // minify every page last (after links, bidi and SEO checks)
  eleventyConfig.addTransform("minify-html", async function (content) {
    const out = this.page.outputPath || "";
    if (!out.endsWith(".html")) return content;
    return minify(content, {
      collapseWhitespace: true, conservativeCollapse: true, removeComments: true, minifyCSS: true, minifyJS: true,
      removeRedundantAttributes: true, removeScriptTypeAttributes: true, useShortDoctype: true, keepClosingSlash: true, sortClassName: false,
      ignoreCustomFragments: [/<bdi>[\s\S]*?<\/bdi>/],
    });
  });

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}
