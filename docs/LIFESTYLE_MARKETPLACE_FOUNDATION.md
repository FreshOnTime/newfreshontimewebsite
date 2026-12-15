# Lifestyle marketplace foundation (draft)

Base commit: a183ae1f077ba649c1e77d39f98116a1f6c0b221.

Partial implementation only. The existing Next.js/Prisma application contains storefront APIs, supplier and maker item models, wishlist APIs, and Business Studio. The maker item route reads published, non-blocked products scoped to the selected supplier and resolves existing WhatsApp contacts. No production data is changed.

This draft updates homepage lifestyle messaging, a charcoal category hero with links to existing categories, selected maker and new-business cards, saved hearts, share controls, item WhatsApp CTA, and removes the homepage trail and primary navigation passport/trail links. Existing CMS custom homepage copy is preserved except where the old default headline remains. No new category imagery or fake inventory is introduced.

Remaining: new lifestyle classifications and migration; all search and filter paths; unified vendor product CRUD and authorization audit; complete global design rollout; checkout retirement; complete passport/trail removal including other cross-links and sitemaps; enquiry bags; product variants, full SEO and E2E verification. Existing food catalogue remains in use. Local Git clone failed because github.com cannot be resolved; build, lint, tests and browser verification have not run. Do not merge until remaining implementation and checks are complete.
