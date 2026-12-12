# Editorial expansion — December 2026

- 30 independent guides and 15 dish entries in migration `20261203080000_food_guide_atlas_expansion`. Existing records win on kind/slug conflicts; no event data is inserted. The CMS remains authoritative.
- The Atlas directory no longer hides published kiribath; 18 previously visible + new entries is not assumed if CMS records differ.
- Nine new versioned journal articles are accessible at /stories/{slug}. Three filter categories are added, and Healthy festive edit is also included in the existing Festive edit.
- Source links are included; nutrition content is general public education, not individual advice. Existing generic editorial illustrations are reused with descriptive alt text. No claim of dietitian review or verified business endorsements.
- The events page uses scoped charcoal and lime styling; upcoming and evergreen inspiration remain distinct.
- Existing metadata, canonical paths, article JSON-LD, RSS and sitemap discovery are reused. SEO/GEO visibility is not guaranteed; no keyword volume claim is made.
- Before deployment, back up the target database, run `npx prisma migrate deploy` against the verified target, and check migration status. Confirm at least 30 guide and 15 dish slugs are present; a pre-existing slug may retain CMS edits. Run unit tests, production build, and preview checks on /guides, /food-atlas, /stories, /experiences and representative details. Verify layout on mobile and desktop, source links, and sitemap inclusion. Do not run the migration directly on production from an unverified connection.
