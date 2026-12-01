// The facts column of a post, as ordered label and value rows. Pure: no I/O.
import {AUTHOR} from './site';
import {dateIso, dateLong, readingTime} from './format';
import {CATEGORY_META, type PostCategory} from '../../server/lib/posts';

const SEPARATOR = ' · ';

export interface Fact {
  label: string;
  /** One entry per line. A value that held " · " is split into lines; the dot is never printed. */
  lines: string[];
  /** Set when the whole value is a link. */
  href?: string;
  /** Set on dates: the value of a `datetime` attribute (render as a <time>). */
  datetime?: string;
}

export interface FactsInput {
  title?: string;
  date: string;
  category: PostCategory;
  slug?: string;
  tags?: string[];
  readTime?: number;
  excerpt?: string;
  event?: string;
  badge?: string;
  updated?: string;
}

/** Split on " · " into trimmed, non empty lines. */
export const splitLines = (value: string): string[] =>
  value.split(SEPARATOR).map(part => part.trim()).filter(Boolean);

/** A hackathon result: the badge names a winner, a place or a finalist. Never inferred otherwise. */
export const isResultBadge = (badge?: string): boolean =>
  !!badge && /\b(winners?|places?|finalists?)\b/i.test(badge);

/** A status for a non hackathon post. */
export const isStatusBadge = (badge?: string): boolean =>
  !!badge && /\b(coming soon|now on|released|available)\b/i.test(badge);

/**
 * Split a highlight on its first colon, only when the colon sits before character 40.
 * `key` is null for an item without one. Values split on " · " into lines.
 */
export function splitHighlight(text: string): {key: string | null; lines: string[]} {
  const trimmed = (text || '').trim();
  const colon = trimmed.indexOf(':');
  if (colon > 0 && colon < 40) {
    return {key: trimmed.slice(0, colon).trim(), lines: splitLines(trimmed.slice(colon + 1))};
  }
  return {key: null, lines: splitLines(trimmed)};
}

export function postFacts(post: FactsInput): Fact[] {
  const facts: Fact[] = [];
  const add = (label: string, value: string | undefined, extra: Partial<Fact> = {}) => {
    const lines = value ? splitLines(value) : [];
    if (lines.length) facts.push({label, lines, ...extra});
  };

  add('Written by', AUTHOR, {href: '/about'});
  facts.push({label: 'Published', lines: [dateLong(post.date)], datetime: dateIso(post.date)});
  if (post.updated) facts.push({label: 'Updated', lines: [dateLong(post.updated)], datetime: dateIso(post.updated)});
  facts.push({label: 'Reading time', lines: [readingTime(post, 'long')]});
  const category = CATEGORY_META[post.category];
  if (category) add('Filed under', category.name, {href: `/category/${category.slug}`});

  if (post.category === 'hackathon') {
    const parts = post.event ? splitLines(post.event) : [];
    if (parts.length) facts.push({label: 'Event', lines: [parts[0]]});
    if (parts.length > 1) facts.push({label: 'Track', lines: parts.slice(1)});
    add(isResultBadge(post.badge) ? 'Result' : 'Entry', post.badge);
  } else {
    add('Platform', post.event);
    add(isStatusBadge(post.badge) ? 'Status' : 'Subject', post.badge);
  }
  return facts;
}
