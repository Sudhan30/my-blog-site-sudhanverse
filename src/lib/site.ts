import type {PostIndex, PostCategory} from '../../server/lib/posts';
import {readingMinutes} from './format';

export const SITE_NAME = "Sudharsana Rajasekaran, Engineering Blog";
export const SITE_URL = 'https://blog.sudharsana.dev';
export const AUTHOR = 'Sudharsana Rajasekaran';
export const ROLE = 'Staff Data Engineer';
export const PROFILE = 'https://sudharsana.dev/';
export const PERSON = {
  '@type': 'Person', '@id': PROFILE + '#person', name: AUTHOR, jobTitle: ROLE, url: PROFILE,
  sameAs: ['https://github.com/sudhan30', 'https://www.linkedin.com/in/sudharsanarajasekaran/'],
};
export const TAGLINE = 'Resolving dependencies, one idea at a time.';
export const RSS_DESCRIPTION = 'First hand build logs by Sudharsana Rajasekaran.';
export const HOME_DESCRIPTION =
  'Build logs by Sudharsana Rajasekaran, Staff Data Engineer: AI agents built with hackathon teams, an Android voice typing app, and self hosted infrastructure.';

/** The hosting sentences, kept in one place: the footer colophon and the About colophon both print them. */
export const HOSTING_NOTE =
  'Requests come in through a K3s cluster at home, which also holds the database. The app runs on an ARM server in the cloud.';
export const COLOPHON_FONTS = 'Set in Charis SIL and Sofia Sans. Built with Astro.';
export const COLOPHON_POST = {slug: 'k3s-blog-architecture', label: 'How the cluster was built (2025)'};

export const SOCIAL = {
  portfolio: 'https://sudharsana.dev',
  github: 'https://github.com/Sudhan30',
  linkedin: 'https://www.linkedin.com/in/sudharsanarajasekaran/',
};

/** The About page ledger: exact rows from the spec. `slug` entries must resolve to a post (a test checks it). */
export type AboutLink = {text: string; href?: string; slug?: string; external?: boolean};
export interface AboutLedgerRow {
  label: string;
  /** Each entry is one line; `before` and `after` are plain text around the link. */
  items: {before?: string; link?: AboutLink; after?: string}[];
}
export const ABOUT_LEDGER: readonly AboutLedgerRow[] = [
  {
    label: 'Elsewhere',
    items: [
      {link: {text: 'Portfolio', href: 'https://sudharsana.dev', external: true}, after: ' (sudharsana.dev)'},
      {link: {text: 'GitHub', href: SOCIAL.github, external: true}, after: ' (sudhan30)'},
      {link: {text: 'LinkedIn', href: SOCIAL.linkedin, external: true}, after: ' (sudharsanarajasekaran)'},
      {link: {text: 'RSS', href: '/rss.xml'}},
    ],
  },
  {label: 'Work', items: [{before: 'Staff Data Engineer. I build data platforms.'}]},
  {
    label: 'Hackathons',
    items: [
      {link: {text: 'HealthForce', slug: 'healthforce-snowflake-anthropic-hackathon'}, after: ', first place with a team of three at the Anthropic × Snowflake Intelligence at Work Hackathon'},
      {link: {text: 'Recall Storm', slug: 'recall-storm-gemini-hackathon'}, after: ', Gemini 4 Argon'},
      {link: {text: 'Hearth', slug: 'hearth-housing-navigator-hackathon'}, after: ', Google Cloud Agents for Impact 2026'},
    ],
  },
  {
    label: 'Android',
    items: [
      {before: 'BabbleScribe: ', link: {text: 'why I built it', slug: 'why-i-built-babblescribe'}, after: ' and '},
      {link: {text: 'how it works', slug: 'babblescribe-private-voice-typing'}},
    ],
  },
  {
    label: 'AI systems',
    items: [
      {before: 'A ', link: {text: 'chat system with memory and search', slug: 'building-ai-chat-system'}},
      {before: 'A ', link: {text: 'text to SQL agent', slug: 'text-to-sql-agent'}, after: ' for it'},
    ],
  },
  {
    label: 'Infrastructure',
    items: [
      {before: 'The ', link: {text: 'K3s cluster behind this blog', slug: 'k3s-blog-architecture'}},
      {link: {text: 'Moving the portfolio to Firebase', slug: 'my-cloud-site'}},
      {link: {text: 'Two sites, two paths', slug: 'two-sites-two-paths'}},
    ],
  },
];

export type PostSummary = PostIndex['posts'][number];
export type Stats = Record<string, {likes: number; comments: number}>;

const fmt = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(d).toLocaleDateString('en-US', {timeZone: 'UTC', ...opts});

export const fmtShort = (d: string) => fmt(d, {month: 'short', day: 'numeric'});
export const fmtFull = (d: string) => fmt(d, {month: 'short', day: 'numeric', year: 'numeric'});

export const readingTime = (post: PostSummary): number => readingMinutes(post);

export const isWinner = (badge?: string) => !!badge && /winner|1st/i.test(badge);

export const CATEGORY_ICON: Record<PostCategory, 'code' | 'trophy' | 'layers'> = {
  'open-source': 'code',
  hackathon: 'trophy',
  engineering: 'layers',
};
