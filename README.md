# shahramdocs.com

Static site built with Eleventy 3 and Tailwind CSS 4, deployed on Cloudflare Pages.

- Build command: `npx @11ty/eleventy`
- Build output directory: `_site`

The build compiles `src/styles/app.css` with the Tailwind CLI (installed locally, no CDN), renders the pages, adds internal links, isolates Latin text, checks SEO rules and minifies every HTML page.

## Structure
- `src/styles/` design system: `tokens.css` (palette, fonts, dark/light), `base.css`, `ui.css` (site chrome), `content.css` and `content2.css` (article content: evidence cards, English text, tables), `charts.css` (charts)
- `src/assets/js/main.js` small core script (theme, menu, table of contents, filter). `charts.js` loads only when a chart gets near the screen.
- `src/articles/` one file per article (front matter: slug, title <= 60 chars, description <= 140 chars, h1, topic, date, toc)
- `src/_data/site.js` author, stats, topics, evidence labels; `src/_data/links.js` internal link anchors
- Fonts: Vazirmatn FD-NL for Persian and a Vazirmatn Latin subset for English text and Latin digits (OFL license in `src/assets/fonts/OFL.txt`), self-hosted
- Brand: `brandMark()` in `src/_includes/partials/icons.njk` (a Persian "ش" with rising teeth on a dog-eared page); favicons in `src/assets/icons/` and `src/favicon.ico`

The build fails if a title, description, H1, canonical or internal link is wrong.
