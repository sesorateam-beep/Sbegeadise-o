# SB&EGEA — Release review

Updated: 2026-12-15. Baseline: `astro-lanyard-preview` at `66a30724dc541216b8f6432d9c02dedcbd4eac83`.

## Working agreement
- Develop on `astro-release-review` in larger batches, with no automatic Vercel deployment from this branch. Leave the existing public site and original branches unchanged.
- Astro static output, Node 22. Existing interactive islands are retained. Run `npm run build` (includes asset preparation and route verification).
- GitHub Actions builds this branch and provides a downloadable `sbegea-dist` artifact; this is not a deployment. Netlify configuration is provided as an alternative. Extract the artifact and upload its contents (index.html at root) to a separate Netlify test site if needed. Do not overwrite the old site.

## Visual direction
- Premium sports editorial design, black/white and brand gold, emotion and authentic sports photography. Each section has its own composition; no repetitive card layouts or decorative separator lines. No aggressive crops, reused photographs, cursor flashlight, or horizontal overflow. Prefer restrained intentional animation, responsive composition and reduced-motion support.
- Preserve the clean restored home gallery and editorial team hero. Use public-facing reference assets only; no archival group photos. Retain the shared navigation and footer; no methodology menu item.

## Verified baseline and open items
- Latest source revision refines the five Services sections. Visual approval in desktop/mobile is still pending; no fresh deployment was verified.
- Legacy source repository: `crisgan88fibbo/web-mejora-tu-club`. Its main index references `/assets/video-principal-sbegea.mp4` (Git blob SHA `242cba0656a08917ebcef18cd289b2c7857f1bbd`), which matches the reconstruction script already in the new repo. However, the prior video was rejected, and the published Netlify home could not be independently accessed. Keep the current image until the actual live film is confirmed. Do not silently restore the rejected video.
- Check the home and team gallery, Services (five sections), MTC System, Contact, Blog and article pages in desktop/mobile. Verify exact original Splash behavior instead of substituting a generic effect.
- Contact currently uses mailto; footer may redirect to Contact. Confirm real submission/delivery requirements before claiming lead capture is operational.
- Review copy, media uniqueness, keyboard navigation, reduced motion, accessibility, SEO and route links before final release. Check form delivery and hosting before production.

## Publish
1. Review the build on GitHub Actions and download the artifact.
2. Open a separate preview in Netlify or deploy a specific Git ref in Vercel when available.
3. Approve visual and functional QA, then decide when to publish. Do not merge or replace the original production website without approval.

## 2026-12-15 — Build and browser review
- GitHub Actions run 49531237478 passed with the SEO changes and generated sbegea-dist (63,091,425 bytes compressed). Vite dependency was pinned after a registry 404.
- Added automated Chromium review on all nine routes at desktop and mobile widths, plus reduced motion. The artifact includes screenshots and a JSON report. These tests are not a substitute for human visual approval. Results pending for this revision.

## 2026-12-16 — Editorial design revision
- Home methodology CTA centered. Services: background-only transition wipes with intact headings, calmer type and spacing, distinct hover responses on each service. About: removed duplicate hero portraits, dark Joana feature, two-column portrait cards with white/champagne/grey palettes, original photographs intact. Updated build assertion to require each portrait once. Source comparison against old About page performed. Pending compilation and visual approval; no production deployment.

## 2026-12-16 — MTC / Blog phase
- Full-width MTC film section, contained splash on section, unified gold lettering and retained film texture, demo/contact actions and product screen underneath. Blog photo hero reuses existing home photograph; temporary duplicate until actual boot-opening film is identified. Added CI diagnostic to read live hero source and sample candidate first frames. No unverified film inserted.

## 2026-12-16 — Navigation, team and interaction corrections
- Identical five navigation links on desktop/mobile, desktop no dropdown, mobile only hamburger. Shared gold CTA treatment and centered/right alignment. Real original gold isotipo as About watermark. Restored old team grid, uniform white photo surrounds, retained original photos and dark Joana feature. Removed crest hint text, independent animation loop and drag refresh; added motion assertion. Services restored scroll motion to transitions, headings, photos and items without clipping text. Pending browser validation; no deployment initiated.

## 2026-12-16 — Restore original MTC film
- Restored the standalone original video from the legacy MTC page, `animacion-ia-esfera-2.mp4`, between the AI headline/actions and the CRM screenshot; keep title texture and splash intact. Video retains intrinsic aspect ratio. Added explicit build marker to prevent accidental removal. No unrelated changes in this commit. Visual confirmation pending.
