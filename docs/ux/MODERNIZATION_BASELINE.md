# FreshPick modernization baseline

Base commit: `064dc860bc7b628d5bf72b3ef788fdff79237adc` (main).

## Verified source findings

- Official artwork: public/brand/freshpick-wordmark.svg, public/brand/freshpick-mark.svg, public/brand/CREDITS.md and components/brand/Wordmark.tsx. Protect #61B547 and #F4971A and preserve outlined letterforms. Do not introduce another component or replace the artwork with text.
- app/layout.tsx loads globals.css, discovery.css, discovery-polish.css, discovery-mobile.css, discovery-hub.css, discovery-experience.css and workspaces.css. globals.css and tailwind.config.ts contain overlapping color definitions and legacy semantic aliases.
- app/page.tsx places personalization, dish picker and TrailSpotlight before its discovery section sequence. Navbar.tsx and BottomNav.tsx have overlapping destinations; Footer.tsx has a large discovery link group.
- lib/services/emailLayout.ts currently uses a Georgia serif text imitation rather than the canonical image; shared auth and lifecycle email templates consume that layout.
- login/route.ts and signin/route.ts have identical blobs (9d2e02524a76375c2a00ed3bed55015bfcd35339).
- register and signup both support managed signup, legacy validation and cookies. Only signup explicitly validates/forwards businessName, creates a hashed verification token with 24-hour expiry, attempts verification email with business/member intent, maps malformed JSON to 400 and maps Prisma P2002 to 409. These are handler-level differences, not verified end-to-end behavior.
- Historical commerce documents are not authoritative commercial policy; no pricing, commission or review SLA is approved by this audit.

## Visual baseline gate

The previous visual workflow run 49073728899 failed; its artifact 16659536512 is not an accepted baseline for this commit. The local checkout and database are unavailable in the current execution environment. No baseline screenshots or test passes are claimed. Run the existing .github/workflows/visual-review.yml on the unchanged UI before changing UI/CSS. Inspect the artifact and fix baseline blockers independently; compare the same fixtures and viewport sizes afterward. Do not merge or deploy until verification and human review are complete.

Existing main push CI run 49074775108 reported success; this is historical CI evidence, not evidence for new changes.
