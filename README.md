# SB&EGEA — Astro migration (phase 1)

Independent migration branch. The current root HTML files are retained as source-of-truth during parity checks; no changes to the production branch. Astro generates the eight existing URLs with a shared layout, navigation and common footer. The original styles and scripts are intentionally preserved verbatim in this phase. React and GSAP are installed as foundations, not yet used to replace existing interactions.

## Commands

Node 22.12+ (22.x), npm install, npm run dev, npm run build, npm run preview.

The build checks that every original head/header/content/footer/script fragment is present and all original root media files are copied. This is not a substitute for browser tests. No production merge until preview and mobile/desktop navigation, animations, forms and image loading are validated.

## Phase 2

Move page-specific markup out of the legacy HTML, extract common CSS and navigation JS, unify footers only after visual approval, introduce selective React islands and GSAP effects, optimize assets and test accessibility. Retain the current noindex directives until launch approval. The existing footer form prevents submission; functional integration must be addressed separately.
