// The four Selected work rows on the home page. Slugs are frontmatter slugs, never file names.

export interface SelectedWorkRow {
  label: string;
  slug: string;
  /** The bold, linked part of the value. */
  name: string;
  /** Plain text after the name. */
  rest: string;
}

export const SELECTED_WORK: readonly SelectedWorkRow[] = [
  {
    label: 'Hackathon',
    slug: 'healthforce-snowflake-anthropic-hackathon',
    name: 'HealthForce',
    rest: ', first place with a team of three at the Anthropic × Snowflake Intelligence at Work Hackathon',
  },
  {
    label: 'Android',
    slug: 'babblescribe-private-voice-typing',
    name: 'BabbleScribe',
    rest: ', private voice typing for Android',
  },
  {
    label: 'AI agents',
    slug: 'text-to-sql-agent',
    name: 'A text to SQL agent',
    rest: ' for my chat app, built on two local models',
  },
  {
    label: 'Homelab',
    slug: 'k3s-blog-architecture',
    name: 'The K3s cluster',
    rest: ' behind this site',
  },
];

export interface ResolvedSelectedWork extends SelectedWorkRow {
  href: string;
}

/** Keep the rows whose slug names a real post, in order, with their link. */
export function resolveSelectedWork(
  posts: readonly {slug: string}[],
  rows: readonly SelectedWorkRow[] = SELECTED_WORK,
): ResolvedSelectedWork[] {
  const slugs = new Set(posts.map(post => post.slug));
  return rows.filter(row => slugs.has(row.slug)).map(row => ({...row, href: `/post/${row.slug}`}));
}
