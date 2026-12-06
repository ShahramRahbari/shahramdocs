# shahramdocs.com

Static site built with Eleventy 3 and Tailwind CSS 4, deployed on Cloudflare Pages.

- Build command: `npx @11ty/eleventy`
- Build output directory: `_site`

The build compiles `src/styles/app.css` with the Tailwind CLI (installed locally, no CDN), renders the pages, adds internal links, isolates Latin text, checks SEO rules and minifies every HTML page.

## Structure
- `src/styles/` design system: `tokens.css` (palette, fonts, dark/light), `base.css`, `ui.css` (site chrome), `content.css` (article content), `charts.css` (charts)
- `src/assets/js/main.js` small core script (theme, menu, table of contents, filter). `charts.js` loads only when a chart gets near the screen.
- `src/articles/` one file per article (front matter: slug, title <= 60 chars, description <= 140 chars, h1, topic, date, toc)
- `src/_data/site.js` author, stats, topics, evidence labels; `src/_data/links.js` internal link anchors
- Fonts: Vazirmatn FD-NL (OFL license in `src/assets/fonts/OFL.txt`), self-hosted

The build fails if a title, description, H1, canonical or internal link is wrong.
