import {getAllPosts, CATEGORY_META} from '../../server/lib/posts';
import {RSS_DESCRIPTION, SITE_NAME, SITE_URL} from './site';

/** Drop the characters XML 1.0 forbids: one of them makes the whole feed invalid. */
const stripForbidden = (value: string): string => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');

/** Percent encode a slug into a post URL. */
const postUrl = (slug: string): string => `${SITE_URL}/post/${encodeURIComponent(slug)}`;

/** Escape a value for use outside CDATA. */
export const xml = (value: string): string =>
  stripForbidden(String(value)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Wrap a value in CDATA, splitting any `]]>` it contains. */
const cdata = (value: string): string => `<![CDATA[${stripForbidden(String(value)).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

const xmlHeaders = (type: string) => ({'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'public, max-age=3600'});

export async function rssResponse(): Promise<Response> {
  const posts = await getAllPosts();
  const latestDate = posts[0]?.date || new Date().toISOString();

  const items = posts
    .map(post => {
      const pubDate = new Date(post.date).toUTCString();
      const categories = post.tags.map(t => `<category>${cdata(t)}</category>`).join('');
      return `    <item>
      <title>${cdata(post.title)}</title>
      <link>${xml(postUrl(post.slug))}</link>
      <guid>${xml(postUrl(post.slug))}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${cdata(post.excerpt)}</description>
      ${categories}
    </item>`;
    })
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(SITE_NAME)}</title>
    <link>${xml(SITE_URL)}</link>
    <description>${xml(RSS_DESCRIPTION)}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(latestDate).toUTCString()}</lastBuildDate>
    <atom:link href="${xml(SITE_URL)}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

  return new Response(body, {headers: xmlHeaders('application/rss+xml')});
}

export async function sitemapResponse(): Promise<Response> {
  const posts = await getAllPosts();
  const today = new Date().toISOString().split('T')[0];
  const entry = (loc: string, lastmod: string, changefreq: string, priority: string) => `  <url>
    <loc>${xml(loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;

  const urls = [
    entry(`${SITE_URL}/`, today, 'weekly', '1.0'),
    entry(`${SITE_URL}/about`, today, 'monthly', '0.7'),
    ...Object.values(CATEGORY_META).filter(cat => posts.some(post => post.category === cat.id)).map(cat => entry(`${SITE_URL}/category/${cat.slug}`, today, 'weekly', '0.9')),
    ...posts.map(post => entry(postUrl(post.slug), new Date(post.date).toISOString().split('T')[0], 'monthly', '0.8')),
    ...Array.from(new Set(posts.flatMap(p => p.tags))).map(tag => entry(`${SITE_URL}/tag/${encodeURIComponent(tag)}`, today, 'weekly', '0.6')),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(body, {headers: xmlHeaders('application/xml')});
}
