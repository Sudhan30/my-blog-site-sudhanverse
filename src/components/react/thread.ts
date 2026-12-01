import {dateShort} from '../../lib/format';

export const PER_PAGE = 10;

export type Sort = 'recent' | 'oldest' | 'most_liked';

export const SORTS: ReadonlyArray<{value: Sort; label: string}> = [
  {value: 'recent', label: 'Recent'},
  {value: 'oldest', label: 'Oldest'},
  {value: 'most_liked', label: 'Most liked'},
];

export const SUMMARY_TITLE = 'Summary of the comments, written by a local AI model';
export const EMPTY_LINE = 'No comments yet. Leave the first one.';
export const LOAD_ERROR = 'Comments could not be loaded. Check your connection and reload the page.';

/** The count, the sort control and the summary wait until there are two comments. */
export function showThreadControls(total: number): boolean {
  return total >= 2;
}

/** "From 3 comments, updated Dec 1, 2026." */
export function summaryMeta(commentCount: number, updatedAt: string): string {
  const date = dateShort(updatedAt);
  return `From ${commentCount} comments${date ? `, updated ${date}` : ''}.`;
}

/** "Comments (3)" count text, empty below two comments. */
export function countLabel(total: number): string {
  return showThreadControls(total) ? String(total) : '';
}

/** "Page 2 of 3". */
export function pageLabel(page: number, totalPages: number): string {
  return `Page ${page} of ${totalPages}`;
}
