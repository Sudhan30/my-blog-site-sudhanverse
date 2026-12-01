---
version: 1
slug: "src-layouts-base-astro"
primary_target: "src/layouts/Base.astro"
related_targets: ["src/pages/index.astro","src/pages/post/[slug].astro","src/pages/tag/[tag].astro","src/components/CategoryPage.astro","src/pages/about.astro","src/pages/404.astro","src/styles/tokens.css"]
---

# Surface brief: blog (home, post, listing, about, 404)

Scope: the whole blog shell and every page type. Visitor mode: Read.

Audience: hiring managers and engineering leaders skimming for a few minutes to judge seniority; practitioners reading whole posts. Job: see who this is and what they shipped, then read one post comfortably. Constraints: the home page box layout stays (owner, 2026-12-01); every feature in PRODUCT.md stays; the tagline stays; post text is not edited; no invented biography or metrics.

Chosen direction: Register, the engineering drawing set translated into a restrained publication. Decided by the orchestrator on the owner's delegation ("take all the decisions"); no interview was run at the owner's request. Full spec: docs/designs/register-redesign.md.

Memorable moment: the facts block and contents in the left register column of a post, with the current section marked as you read.

Unresolved: a real photograph of the author would replace the illustrated portrait; tag curation is the owner's editorial call.

## Direction contract

THESIS: An engineering record you can check. The blog reads like an issued drawing set: a register of entries, a facts column beside every post, plates for figures. It refuses the generated blog kit that is live today: a slogan hero with a status pill and a button pair, a stat card, uppercase mono kickers, hashtag chips and badges laid over every picture.

OWN-WORLD: Cool drafting paper (#f8fafd), navy ink (#182233), hairlines, and one cobalt (#0158b2) that only marks what is linked, current or focused. Charis SIL for everything a reader reads. Sofia Sans Condensed and Semi Condensed, lettering from the engineering tradition, for titles and headings; Sofia Sans for labels. Commit Mono inside code only. Label and value rows hung on one left register column, 6px corners, flat plates for figures and code, no shadow in the flow.

STORY: A hiring manager sees who this is and four pieces of checkable proof in the first screen, scans the register of posts, opens one, and gets its facts in the margin before the first sentence. They read comfortably and leave knowing what was built and that it shipped.

FIRST VIEWPORT: Home at 1440 keeps its composition. Left: nothing above the H1; the tagline as H1 in the condensed display face at about 60px, one first person sentence, one quiet secondary button and two text links. Right: the bordered box holds "Selected work", four label and value rows whose names link to the posts that prove them. The featured box begins inside the first screen. A post at 1440: a 13rem left register column with the stacked facts rows and the contents gauge; in the main column the breadcrumb, the title at 60px, the standfirst, the key facts and the cover. The primary action is the featured post's title; the hero has no button pair.

SIGNATURE INTERACTION: the contents list in the register column is also the position gauge. One mark rides a hairline track and takes the place of the current section as you read; entries above it are read ink, entries below are still to come. Under 1160px the facts reflow under the standfirst and the contents fold into one disclosure. Motion grammar: nothing moves except that mark, 150ms, and it jumps under reduced motion.

RAISES: From the developer console: the accent is state, never decoration, and there is one step of elevation. From the notation score: one invariant axis, the register column, that dates, labels and contents hang from. From the fold: on small screens the facts reflow and never disappear. From the depth gauge: the margin is one instrument, contents and position together. From the instrument plate: a closed type scale, ranked by weight and ink before size. From the cutting bench: ledgers remember what you have read through visited ink, with no storage.

FORM: The drawing set (title block, register, numbered figures), candidate 6 of 7 on the ordered list; seed key cc91decc. Its materials are translated to the owner's standing canon, a conventional engineering blog at Stripe and Linear craft, with the home box layout kept. Build path: code-led (no image generation available).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
