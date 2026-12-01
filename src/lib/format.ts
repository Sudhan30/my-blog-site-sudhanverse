// Date and reading time formats. Pure functions; dates always format in UTC so the
// server's time zone never shifts a day.

type DateInput = string | number | Date;

const SHORT: Intl.DateTimeFormatOptions = {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'};
const LONG: Intl.DateTimeFormatOptions = {month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC'};

const format = (value: DateInput | null | undefined, options: Intl.DateTimeFormatOptions): string => {
  if (value === null || value === undefined) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', options);
};

/** "Dec 1, 2026": cards and rows. */
export const dateShort = (value: DateInput | null | undefined): string => format(value, SHORT);

/** "December 1, 2026": a post's own page. */
export const dateLong = (value: DateInput | null | undefined): string => format(value, LONG);

/** "Dec 1": the date column of a ledger row, grouped under its year. */
export const dateDay = (value: DateInput | null | undefined): string => format(value, {month: 'short', day: 'numeric', timeZone: 'UTC'});

/** The year of a date in UTC, as a string ("2026"). */
export const dateYear = (value: DateInput | null | undefined): string => format(value, {year: 'numeric', timeZone: 'UTC'});

/** The calendar date in UTC as "2026-12-01", for a `datetime` attribute. */
export const dateIso = (value: DateInput | null | undefined): string => {
  if (value === null || value === undefined) return '';
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

interface Readable {
  readTime?: number;
  excerpt?: string;
}

/** Whole minutes: the post's own `readTime`, else an estimate from the excerpt, never below 1. */
export function readingMinutes(post: Readable): number {
  if (post.readTime && post.readTime > 0) return Math.max(1, Math.round(post.readTime));
  const words = (post.excerpt || '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil((words * 10) / 200));
}

/** "5 min" (short, for rows and meta) or "5 minutes" (long, for the facts). */
export function readingTime(post: Readable, style: 'short' | 'long' = 'short'): string {
  const minutes = readingMinutes(post);
  if (style === 'short') return `${minutes} min`;
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

/** The text cut at the last word boundary at or before `max` characters, with an ellipsis added.
 *  Text that fits is returned as is. A single word longer than `max` is cut at `max`.
 *  A trailing comma, colon, semicolon or dash is dropped before the ellipsis. */
export function summaryText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  let cut = clean.slice(0, max);
  // Cut at the boundary only when the next character starts a new word.
  if (clean[max] !== ' ') {
    const space = cut.lastIndexOf(' ');
    if (space > 0) cut = cut.slice(0, space);
  }
  cut = cut.replace(/[\s,;:\u2013\u2014-]+$/, '');
  return `${cut}\u2026`;
}
