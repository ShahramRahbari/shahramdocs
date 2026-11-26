# shahramdocs.com

Static site built with Eleventy and deployed on Cloudflare Pages.

- Build command: `npx @11ty/eleventy`
- Build output directory: `_site`

Articles live in `src/articles/`. Each one has a front matter block (slug, title <= 60 chars, description <= 140 chars, h1, topic, date). The build fails if a title, description, H1, canonical or internal link is wrong.

Internal links: `src/_data/links.js`.
