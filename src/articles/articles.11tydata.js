const fa = (d) => new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(new Date(d));

export default {
  layout: "layouts/article.njk",
  tags: [],
  eleventyComputed: {
    permalink: (data) => `articles/${data.slug}.html`,
    dateFa: (data) => fa(data.date),
    updatedFa: (data) => (data.updated ? fa(data.updated) : null),
    schema: (data) => {
      const url = `${data.site.url}/articles/${data.slug}`;
      const topic = data.site.topics.find((t) => t.id === data.topic);
      const person = {
        "@type": "Person", "@id": `${data.site.url}/about#person`, name: data.site.author.name,
        url: `${data.site.url}/about`, image: `${data.site.url}${data.site.author.image}`, sameAs: data.site.author.sameAs,
      };
      return {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "TechArticle", "@id": `${url}#article`, headline: data.h1, ...(data.altHeadline ? { alternativeHeadline: data.altHeadline } : {}), description: data.description,
            inLanguage: "fa-IR", mainEntityOfPage: url, url,
            datePublished: new Date(data.date).toISOString().slice(0, 10),
            dateModified: new Date(data.updated || data.date).toISOString().slice(0, 10),
            author: person, publisher: person,
            ...(data.ogImage ? { image: `${data.site.url}${data.ogImage}` } : {}),
            citation: (data.sources || []).filter((s) => s.url).map((s) => s.url),
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "خانه", item: `${data.site.url}/` },
              { "@type": "ListItem", position: 2, name: topic ? topic.label : "مقاله ها", item: `${data.site.url}/#${data.topic}` },
              { "@type": "ListItem", position: 3, name: data.h1, item: url },
            ],
          },
        ],
      };
    },
  },
};
