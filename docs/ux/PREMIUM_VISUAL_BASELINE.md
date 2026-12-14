# Premium UI revision — baseline audit (before any visual edits)
Specification received 14 December 2026. Existing PR #281 head bdd7da35f353d0f8f0fccef634bcc44f34b26bb2.

## Verified source audit
- app/layout.tsx imports the seven global style layers, but does not load any next/font modules.
- app/globals.css declares Plus Jakarta Sans and Inter in fallback chains without loading either. Only Instrument Serif has local @font-face declarations. The tree's public/fonts contains only Instrument Serif and its license. Actual glyph font families require the Chromium diagnostic, not inference from CSS alone.
- app/discovery.css inherits the heading/body aliases but still assigns many headings weight 400; --fp-h1/2/3 use large responsive scales. discovery-polish.css uses scoped public styling; discovery-mobile.css and discovery-hub.css contain additional responsive and shorthand rules. discovery-experience.css retains legacy Georgia fallbacks in several selectors. globals.css also retains explicit Arial/Georgia rules and --lux-serif references. workspaces.css uses font shorthands and the inherited sans stack. Tailwind aliases point to CSS variables; changing names alone cannot load fonts.
- Canonical Wordmark.tsx uses outlined paths; preserve assets and colors #61B547/#F4971A. Do not change logo artwork.
- Existing PR #281 visual run 49217359479, artifact 16718494703: eight screenshots of home, businesses, join and login at 375/1440, inspected. Breakfast trail passed at 390/1440. SEO browser audit failed on palette assertions; full visual workflow failed.
- CI run 49217359465: 941 passed, 3 failed, 944 total. Failures expect prior serif/palette and old Contact primary-link structure. Tests are not yet green.
- No local checkout/database is available in this chat environment. Use isolated GitHub Actions fixture run for the actual computed-font and expanded screenshot baseline; no local execution is claimed.
- New diagnostic captures home, discovery, dining, actual fixture profile, business landing, registration, login, authenticated Studio and Admin at 375/1440. It records computed styles, document.fonts and Chromium CSS.getPlatformFontsForNode (glyph-level font usage). Existing screenshot paths and artifact upload are retained; incomplete captures fail the diagnostic and write the available evidence.
- Do not begin visual or CSS edits until the expanded baseline is verified. After implementation run the same diagnostic again and compare the artifacts. No merge or deploy.
