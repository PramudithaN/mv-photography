import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SITE_URL = 'https://minindu.work';
const SITE_NAME = 'Minindu Vithanage · Design & Photography';
const SITE_DESC =
  'Portfolio of Minindu Vithanage: Visual Designer & Photographer in Sri Lanka and worldwide. Brand identity, photo manipulation, Southframes commercial studio, and editorial photography.';

const root = process.cwd();
const designSource = readFileSync(resolve(root, 'src/data/design.ts'), 'utf8');

function extractProjects(source) {
  const blocks = source.split(/\{\s*slug:\s*'/).slice(1);
  return blocks.map((block) => {
    const slug = block.split("'")[0];
    const title = (block.match(/title:\s*'([^']+)'/) || [])[1] || slug;
    const subtitle = (block.match(/subtitle:\s*'([^']+)'/) || [])[1] || '';
    const summary =
      (block.match(/summary:\s*\n?\s*'([^']+)'/) || [])[1] || subtitle;
    const year = (block.match(/year:\s*'([^']+)'/) || [])[1] || '2026';
    return { slug, title, subtitle, summary, year };
  });
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const today = new Date().toISOString().slice(0, 10);
const projects = extractProjects(designSource);

const staticRoutes = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/design', priority: '0.9', changefreq: 'weekly' },
  { path: '/photography/southframe', priority: '0.9', changefreq: 'weekly' },
  { path: '/photography/minindu', priority: '0.9', changefreq: 'weekly' },
];

const projectRoutes = projects.map((p) => ({
  path: `/design/${p.slug}`,
  priority: '0.8',
  changefreq: 'monthly',
}));

const sitemapUrls = [...staticRoutes, ...projectRoutes]
  .map(
    (route) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${route.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
  )
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls}
</urlset>
`;

const rssDate = new Date().toUTCString();
const rssItems = [
  {
    title: 'Minindu Vithanage · Design & Photography Portfolio',
    link: `${SITE_URL}/`,
    description: SITE_DESC,
    pubDate: rssDate,
  },
  {
    title: 'Design Archive · Visual Identity & Photo Manipulation',
    link: `${SITE_URL}/design`,
    description:
      'Curated visual design works, photo manipulations, event posters, and brand identity systems by Minindu Vithanage.',
    pubDate: rssDate,
  },
  {
    title: 'Southframes · Commercial, Brand & Event Photography Studio',
    link: `${SITE_URL}/photography/southframe`,
    description:
      'Commercial campaigns, architectural photography, keynote & gala events, and luxury product studies by Southframes Studio.',
    pubDate: rssDate,
  },
  {
    title: 'Minindu Vithanage Photography · Editorial & Fine Art',
    link: `${SITE_URL}/photography/minindu`,
    description:
      'Personal editorial portraiture, monochrome street studies, weddings, convocations, and fine-art photography by Minindu Vithanage.',
    pubDate: rssDate,
  },
  ...projects.map((p) => ({
    title: `${p.title} · ${p.subtitle}`,
    link: `${SITE_URL}/design/${p.slug}`,
    description: p.summary,
    pubDate: new Date(`${p.year}-01-01T00:00:00Z`).toUTCString(),
  })),
]
  .map(
    (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <description>${escapeXml(item.description)}</description>
      <pubDate>${escapeXml(item.pubDate)}</pubDate>
    </item>`
  )
  .join('\n');

const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${SITE_URL}/</link>
    <description>${escapeXml(SITE_DESC)}</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(rssDate)}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`;

writeFileSync(resolve(root, 'public/sitemap.xml'), sitemapXml, 'utf8');
writeFileSync(resolve(root, 'public/rss.xml'), rssXml, 'utf8');
console.log(
  `Generated sitemap.xml (${staticRoutes.length + projectRoutes.length} URLs) and rss.xml (${4 + projects.length} items)`
);
