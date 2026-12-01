// Pure search logic for the command search island. No React, no DOM, so tests can
// import it directly. It reads only the data the page passes in.
import {SOCIAL} from '../../lib/site';

export interface SearchEntry {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: number;
  tags: string[];
}

export interface QuickLink {
  href: string;
  title: string;
  meta: string;
  external?: boolean;
}

export interface SearchResult {
  /** Stable key and DOM id source: the slug, or the quick link title. */
  key: string;
  href: string;
  title: string;
  meta: string;
  external: boolean;
}

export const QUICK_LINKS: QuickLink[] = [
  {href: '/#latest', title: 'All writing', meta: 'Every post'},
  {href: '/category/engineering', title: 'Engineering', meta: 'Category'},
  {href: '/category/hackathons', title: 'Hackathons', meta: 'Category'},
  {href: '/about', title: 'About', meta: 'Page'},
  {href: '/rss.xml', title: 'RSS feed', meta: 'Feed'},
  {href: SOCIAL.portfolio, title: 'Portfolio', meta: 'sudharsana.dev', external: true},
];

/** Lower case and straighten curly quotes, so "doesn’t" and "doesn't" match each other. */
export function fold(text: string): string {
  // Lower case per character and keep any character whose length would change (U+0130), so offsets stay valid.
  return Array.from(text, ch => {
    const low = ch.toLowerCase();
    return low.length === ch.length ? low : ch;
  })
    .join('')
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
}

/** Folded words, split on white space, empty words dropped. */
export function searchTerms(query: string): string[] {
  return fold(query.trim()).split(/\s+/).filter(Boolean);
}

/** The meta line under a result, for example "Engineering, 9 min". */
export function resultMeta(entry: Pick<SearchEntry, 'category' | 'readTime'>): string {
  const minutes = Math.max(1, Math.round(entry.readTime || 0));
  return entry.category ? `${entry.category}, ${minutes} min` : `${minutes} min`;
}

const includesAll = (haystack: string, terms: string[]) => terms.every(term => haystack.includes(term));

/** Every term must appear somewhere in the title, excerpt, category or tags. */
export function matchesEntry(entry: SearchEntry, terms: string[]): boolean {
  if (!terms.length) return false;
  const haystack = [entry.title, entry.excerpt, entry.category, ...(entry.tags || [])].join(' ');
  return includesAll(fold(haystack), terms);
}

const entryResult = (entry: SearchEntry): SearchResult => ({
  key: entry.slug,
  href: `/post/${entry.slug}`,
  title: entry.title,
  meta: resultMeta(entry),
  external: false,
});

const linkResult = (link: QuickLink): SearchResult => ({
  key: `link-${link.title.toLowerCase().replace(/\s+/g, '-')}`,
  href: link.href,
  title: link.title,
  meta: link.meta,
  external: Boolean(link.external),
});

/**
 * Results for a query.
 * Empty query: the quick links.
 * Otherwise posts that match every term, posts whose title holds every term first
 * (the page's own order is kept inside each group), then the quick links that match.
 */
export function searchResults(items: SearchEntry[], query: string, links: QuickLink[] = QUICK_LINKS): SearchResult[] {
  const terms = searchTerms(query);
  if (!terms.length) return links.map(linkResult);

  const matched = items.filter(item => matchesEntry(item, terms));
  const inTitle = matched.filter(item => includesAll(fold(item.title), terms));
  const rest = matched.filter(item => !inTitle.includes(item));
  const linkMatches = links.filter(link => includesAll(fold(`${link.title} ${link.meta}`), terms));
  return [...inTitle, ...rest].map(entryResult).concat(linkMatches.map(linkResult));
}

export interface TextPart {
  text: string;
  hit: boolean;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Split text into parts so the matched terms can be wrapped in a mark element. */
export function highlightParts(text: string, terms: string[]): TextPart[] {
  const words = [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!text || !words.length) return [{text, hit: false}];
  const pattern = new RegExp(`(${words.map(escapeRegExp).join('|')})`, 'gi');
  // Match on the folded text (same length as the original) and cut the original, so curly quotes still match.
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of fold(text).matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({text: text.slice(last, start), hit: false});
    parts.push({text: text.slice(start, start + match[0].length), hit: true});
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({text: text.slice(last), hit: false});
  return parts;
}

/** True on Apple platforms, where the shortcut key is Command. Browser only. */
export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {userAgentData?: {platform?: string}};
  const platform = nav.userAgentData?.platform || nav.platform || '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}

/** The text the status region reads after the results change. */
export function resultsAnnouncement(count: number, query: string): string {
  if (!count) return 'No posts match.';
  if (!searchTerms(query).length) return `${count} quick links.`;
  return count === 1 ? '1 result.' : `${count} results.`;
}
