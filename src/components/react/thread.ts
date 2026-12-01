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

/** "Page 2 of 3". */
export function pageLabel(page: number, totalPages: number): string {
  return `Page ${page} of ${totalPages}`;
}

export type PostError = {text: string; field: 'name' | 'text' | null};

export const EMPTY_COMMENT: PostError = {text: 'Write a comment before posting.', field: 'text'};

/** The message for a failed post: a taken name marks the name field, anything else is a connection note. */
export function postError(status: number | null): PostError {
  if (status === 409) return {text: 'That name is already used by another reader. Choose a different name.', field: 'name'};
  return {text: 'The comment was not posted. Check your connection and try again.', field: null};
}

/** The hint under the name field before a name is picked. */
export const NAME_HINT = 'Leave it empty and a name is picked for you.';
