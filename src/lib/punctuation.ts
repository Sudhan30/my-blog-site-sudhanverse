import {smartypantsu} from 'smartypants';

const NBSP = ' ';

/**
 * Typographic quotes and ellipses only (config "qe": no dash conversion), as real
 * characters, never entities. Skips code, kbd, pre and script blocks. Display time only:
 * never apply it to <title>, meta tags, JSON-LD, feeds or the search index.
 */
export function smartPunctuation(text: string): string {
  if (!text) return text;
  return smartypantsu(text, 'qe');
}

/**
 * No widows on symbols: the spaces around a multiplication sign and the space before a
 * dash (hyphen, en dash, em dash) become no break spaces, so a line never starts with
 * the symbol and the symbol never ends up alone.
 */
export function noBreakSymbols(text: string): string {
  if (!text) return text;
  return text
    .replace(/ ×/g, `${NBSP}×`)
    .replace(/× /g, `×${NBSP}`)
    .replace(/ (?=[\u2013\u2014]|- )/g, NBSP)
    // After a bound dash, a one or two letter word (such as "A") stays with the next word.
    .replace(/(\u00a0[\u2013\u2014-]) (\p{L}{1,2}) (?=\S)/gu, (_m, dash, word) => `${dash} ${word}${NBSP}`);
}

/** Both display transforms, in the order the templates use them. */
export const displayText = (text: string): string => noBreakSymbols(smartPunctuation(text));
