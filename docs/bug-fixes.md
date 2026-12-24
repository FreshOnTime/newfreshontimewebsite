# Bug fixes

Fixes in the marketplace workflows pull request. Design and layout fixes are in [website-audit.md](website-audit.md). Severity uses the same scale.

| Sev | Bug | Root cause | Fix | Regression test |
| --- | --- | --- | --- | --- |
| P1 | Sign-in could fail with a correct password | Refresh tokens had no unique id. Two sign-ins to one account in the same second produced the same token and broke a unique constraint | Each token now has a random id | `jwt.test.ts`, journey "signing in twice" |
| P1 | A server fault during sign-in was shown as a 401 with raw database text | Every error's message was returned to the visitor | Only four known refusals are shown. Anything else returns 503 with a plain message and is logged | `loginErrors.test.ts` |
| P1 | A service-only business could be given products | No way to record what a business offers | New `offeringModel`, enforced in every product write | `offeringModel.test.ts`, three journeys |
| P1 | WhatsApp enquiries came in three formats, without quantity or total | Messages were built in three modules | One module, `lib/enquiry.ts`, for product, menu, batch, gift and business enquiries | `enquiry.test.ts`, three journeys |
| P2 | Every anonymous visit logged a 401 | The session check used an error status for "signed out" | The site calls `/api/auth/me?optional=1`, which answers 200 with no user. The plain endpoint still returns 401 | `offeringModel.test.ts`, homepage journey |
| P2 | Partnership form could be used to flood the inbox | No rate limit on an endpoint that sends email | 5 applications per 10 minutes per address | None |
| P2 | Legacy email verification compared unlimited guesses with every open token | No rate limit or length check on the GET route | Same limits as the POST route | None |
| P2 | Roles and permissions were deleted on one click | No confirmation | Confirmation names the item and the effect | None |
| P2 | Customers and business owners could open staff catalogue pages | No page check. The APIs already refused their changes | Staff check on `/dashboard/products/*` and `/dashboard/settings/*` | Journey "staff pages and staff APIs" |
| P3 | Emails used slightly different greens and greys from the site | Separate hard-coded palette | Matched to the design tokens | `designTokens.test.ts` |
| P3 | Catalogue upload logged file names and debug detail | Leftover debugging | Removed | None |

## What a business offers

`Supplier.offeringModel` is `products`, `services` or `both`. Existing businesses become `both`, which changes nothing for them.

For a service-only business:

- the public page shows a Services list and no product section, and `/menu` returns visitors to the business page
- Business Studio hides product, menu and batch tools, and asks for services instead
- the API refuses products, batches, draft imports, catalogue uploads and trade listings with a 403, for owners and administrators

Switching to services only asks for confirmation, then unpublishes existing products in the same transaction. Nothing is deleted. Switching back leaves them as drafts to publish again.

Businesses choose this during registration and can change it in Business Studio. Administrators can change it in Vendor management. **No existing business is reclassified automatically**, so someone who knows the businesses needs to set the service-only ones.

## Migration

`20261224120000_supplier_offering_model` adds one column with a default and a check constraint. It is additive, so the previous version of the site keeps working after it runs.

- **Netlify** production builds apply migrations before building.
- **Vercel** production builds do not apply migrations. They stop with "Pending repository migrations" until `npx prisma migrate deploy` has been run against that database.
- **Rollback:** deploy the previous version. The extra column is harmless and can stay.

No environment variables were added.

## Security updates

The installed Next.js 16.0.10 had 4 critical and 15 high published advisories, including remote code execution in the image optimiser. Production dependencies were updated within their current major versions:

| | Critical | High |
| --- | --- | --- |
| Before | 5 | 24 |
| After | 0 | 11 |

Next.js is now 16.5.3. The remaining 11 high advisories come from Prisma 6, Firebase 11 and Zod 3, whose fixes need a major version, and from `xlsx`, which has no fix on npm. `xlsx` reads files uploaded by approved suppliers and administrators, so replacing it should come first.

The update is its own commit, so it can be applied to `main` before the rest of this work.

## Known limits

- An owner publishing a product in the same instant as they switch to services only could leave that one product published. Its page and the business page would still hide it, but Discover could list it until the next profile save.
- Meals on Vehicles is still shown by name only, without photos, through a handle check in `BusinessCard`. This looked like a leftover, but an existing test requires it even when a cover and logo are set, so it is a past decision. Removing it needs your confirmation.
- Rate limits are held in memory per server instance, as they were before.
