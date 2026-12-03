# Discovery suite — December 2026

## Features
- /food-map: approved businesses may explicitly publish a public storefront or pickup pin through their existing Business Studio profile; no private address or inferred coordinate is used. Removing consent clears coordinates. Area and pin type/category filters, opt-in single selected OpenStreetMap embed, and separate external searches for unpinned listings. Live pins expire in the open map; use /live for automatic refresh and early stop updates. Bounded result lists (100 public business pins, 100 reported stops and 50 directory records per type). No all-pins basemap, proximity ranking or geocoding.
- /food-feed: public bounded feed from the previous seven days plus open upcoming batches, business stories, editorial guides, and a separate current-at-page-load Live section; category/area filters, save, and links to private following and journal. No fake updates. Partial source failures are disclosed. 
- Newsletter Studio shares feed candidates, journal picks and permanent Feed/Live links with existing editorial controls. Confirmed subscribers only, manual draft/review/queue/send flow unchanged. No automatic sending, and time-sensitive batch details are labelled.
- /food-passport: adds dishes, local private notes and category counts to the existing per-account-or-guest browser storage, retains existing entries, no cloud sync or public review. /saved remains the separate synced wishlist.
- /drops: food category and town filtering before pagination, maker note, ready date and cutoff, limited-release design and links to /live and /food-feed. Existing sold-out and expired exclusions remain. Live retains approved time-bounded check-ins.
- /ask-freshpick: deterministic published search assistant (not a chatbot or LLM), examples and links; no API spend.
- Existing homepage, mobile navigation, footer, food guide and member dashboard link to discovery tools; public routes are in the sitemap, private routes remain excluded.

## Release
Back up verified staging DB, then run npx prisma migrate deploy and prisma generate. New migration 20261203090000_public_business_map adds nullable coordinates with paired-range constraint. Check preview for approval/publish/unpublish, pin consent and deletion, user isolation, stale/expired live entries, filters, partial feed failures, saved picks and passport persistence, newsletter preview/manual send controls without sending real mail, mobile/desktop accessibility. Run unit tests and build before production rollout. No new packages or provider keys.
