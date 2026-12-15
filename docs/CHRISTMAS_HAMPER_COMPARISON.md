# Christmas hamper comparison

Existing canonical: /seasonal/christmas-hampers. The comparison uses a GET form and Sri Lanka calendar dates. No checkout, booking, seller outreach or database migration is involved.

## Editorial workflow

Update data/christmasHamperOffers.ts only from a first-party offer page or a confirmation already received by FreshPick. The MakerItem catalogue has general price and contact fields but not offer validity, area-specific fee and delivery-by evidence; general catalogue entries remain below the comparison. Editorial references remain in lib/seasonalDiscovery.ts and are not offers.

Collect the following for each exact hamper:
- Seller identity and product name; contents, quantities, fixed or customizable bundle.
- Exact all-in product price including tax/packaging, or explicitly starting price.
- Each supported delivery area (use exact seller terminology), fee including zero if explicitly free, pickup areas, and lead time.
- Explicit delivery-by date for the area and order cutoff with Sri Lanka time (+05:30); do not convert a vague lead-time range into a delivery guarantee.
- Seller-stated offer expiry, current availability, source URL, published enquiry channel, and date the source was reviewed.
- Label published-by-seller for first-party published information; seller-confirmed only for documented confirmation supplied to FreshPick. Retain confirmation evidence internally and include a public source without private information.

Null means unknown, not free or available. Delivery arrays with no entries mean no delivery. Match requires exact price plus known delivery fee within the inclusive budget, exact normalized area, current availability, seller expiry, current cutoff, and explicitly supported delivery-by date no later than selected date. No stock reservation or guarantee. The source recheck window is seven days inclusive and is an editorial safety limit, not an invented seller expiry. Expired, stale, unavailable and known nonmatching offers are excluded. Incomplete potentially relevant offers appear separately.

## Initial data review (2026-12-03)

- Gifts Sri Lanka: first-party 2026 product page lists a customizable grocery hamper starting at LKR 5,000, Colombo-only delivery, free delivery only above LKR 5,000, and contradictory 1–3 day / 3–7 business day estimates. The page publishes info@giftsrilanka.com. No exact final price, fee at LKR 5,000, fixed bundle, pickup area, cutoff, explicit delivery-by date or offer expiry; current stock not independently confirmed. Stored as one published lead, zero evidence-backed matches. Source: https://giftsrilanka.com/products/christmas-food-hampers-2026-customized-grocery-gift-hampers
- Existing BreadTalk, Silver Aisle and Cinnamon Life editorial references are not promoted to comparison offers without appropriate product-level evidence. No sellers contacted.

## Checks

Run npm run lint, npx tsc --noEmit, npm run test:unit -- --runInBand, npm run build. Existing visual-review workflow exercises the comparison at mobile and desktop widths on the running app, with no live listing fixtures.
