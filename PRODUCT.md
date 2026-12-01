# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: hiring managers and engineering leaders evaluating Sudharsana Rajasekaran during a job search. They arrive from a resume, LinkedIn or a referral, skim for a few minutes, and decide whether this is a senior engineer worth interviewing. Secondary: practitioners who read a whole post for its technical depth.

## Product Purpose

A personal engineering blog at blog.sudharsana.dev: write-ups of data systems, AI agents, homelab infrastructure and hackathon builds. Success is a hiring manager leaving convinced of senior engineering judgement: real systems, real trade-offs, shipped work.

## Positioning

Every post is a first-hand build log of something actually running or shipped (a self-hosted k3s cluster serving this site, agents built and demoed at hackathons, one of them a winner), not tutorials or opinion pieces.

## Operating Context

Read on desktop during evaluation and on phones from LinkedIn links. Posts are long technical write-ups with architecture SVG diagrams, code, tables and, for hackathon posts, demo videos with poster images.

## Capabilities and Constraints

- Astro (server-rendered, Node adapter) with React islands built on Meta's Astryx design system (`@astryxdesign/core`, neutral theme). Pages live in `src/pages`, the shell in `src/layouts/Base.astro`, site styles in `src/styles/` (`tokens.css`, `base.css`, `shell.css`, `components.css`, `home.css`, `listing.css`, `post.css`, `prose.css`, `islands.css`, `labs.css`) on the site's own Register tokens in `src/styles/tokens.css`; the islands still use Astryx components. Pages ship no JavaScript except the islands (likes, comments, newsletter, feedback) and two small scripts. The API (`server/routes/api.ts`) and post loading (`server/lib`) are unchanged and run under Bun.
- Markdown posts in `content/posts/` with frontmatter (title, date, category, tags, excerpt, slug, readTime, featured, cover, video, poster, captions, badge, event, highlights). Per-post playgrounds are in `server/templates/interactive-widgets.ts`.
- Features to preserve: home (hero, featured hackathon posts, post list, about, newsletter signup, topics), post page (video embed, meta, tags, author block, like button, comments with sort, AI comment summary, pagination, image lightbox), tag pages, RSS, sitemap, light/dark theme with system detection, reading progress, feedback modal, cookie consent gating Google Analytics and in-house telemetry.
- Runs as a container on a cloud server with Docker Compose. The image is built on that server from a commit and tagged with the commit hash; the previous tag is kept for rollback. The image listens on port 80 by default; the live deployment sets `PORT=18080`. It serves `/health`. Requests still come in through the home K3s cluster.

## Brand Commitments

- Name: Sudharsana Rajasekaran. Portfolio at sudharsana.dev, GitHub `sudhan30`, LinkedIn `sudharsanarajasekaran`.
- Tagline "Resolving dependencies, one idea at a time." is kept; the owner is open to a stronger alternative if one is proposed.
- Portrait at `public/assets/images/author-portrait-400.jpg`.
- Visual standard (owner choice, 2026-10-26): a conventional engineering blog at the craft level of the Stripe and Linear blogs, not an expressive or themed world.

## Evidence on Hand

- Nine posts, including two hackathon posts with cover images and a demo video (`public/assets/video/healthforce.mp4`); HealthForce won the Anthropic × Snowflake Intelligence at Work Hackathon.
- Architecture diagrams in `public/assets/images/*.svg`.
- No testimonials, employer logos or metrics beyond what the posts state. Do not invent any.

## Homepage publishing

The blog highlights the newest entry with `featured: true`, using publication date and then ascending slug. A featured post can be an essay or a build. Its own media determines whether readers see a recording link. The full writing archive includes every post across categories. Readers can search titles, tags and summaries and share a filtered URL. Posts with at least three major sections include a linked contents menu in the rendered HTML.

## Product Principles

1. Signal seniority in the first screen: who, what they build, proof it ships.
2. Respect a skimming reader: titles, dates and one-line summaries scannable without clicking.
3. The writing is the product; chrome never competes with it.
4. Long technical posts must read comfortably: code, tables, diagrams and video are first-class.
