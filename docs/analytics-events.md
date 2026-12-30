# Analytics events

Google Analytics 4 runs only when `NEXT_PUBLIC_GA_ID` is set. Code: `lib/analytics.ts` and `components/analytics/`.

## Events

| Event | Sent when | Parameters |
| --- | --- | --- |
| `page_view` | A page is shown, once per page | `page_location`, `page_referrer`, `page_title` |
| `search` | Search results are shown | `list`, `results`, `filtered` |
| `view_item_list` | A directory page shows products | `item_list_name`, `results`, `page` |
| `select_item` | A product card is pressed | `item_id`, `item_category` |
| `view_item` | A product page is shown | `item_id`, `item_category`, `business_id` |
| `select_business` | A business card is pressed | `business_id`, `item_category` |
| `view_business` | A business page is shown | `business_id`, `category` |
| `whatsapp_click` | Any business WhatsApp link is pressed | `business_id`, `item_id` |
| `product_enquiry` | WhatsApp, email or phone is pressed for a product | `channel`, `business_id`, `item_id` |
| `contact_business` | A business is contacted, or a website or social link is opened | `channel`, `business_id` |
| `share_product` | A product share finishes or its link is copied | `method`, `item_id` |
| `share_business` | The same, from the owner's marketing kit or business of the week. Business pages have no share button, by an earlier decision | `method`, `business_id` |
| `begin_business_registration` | A new applicant reaches business setup | None |
| `complete_business_registration` | A new application is accepted. Resubmissions are not counted | `category`, `offers` |
| `category_selected` | A homepage category or directory filter is chosen | `category` |
| `location_selected` | A town is chosen | `location` |

A WhatsApp press sends `whatsapp_click` plus **one** of `product_enquiry` or `contact_business`. Do not add those together to count contacts; use the last two.

There is no `purchase` event. FreshPick does not take payment for listings, so a press on WhatsApp is an enquiry, not a sale.

The older `freshpick_*` events are unchanged, so existing reports keep working.

## Privacy

- Search text is never sent. Visitors sometimes type names, phone numbers or addresses.
- Page addresses keep only listed parameters such as `type`, `sort` and campaign tags. Tokens in newsletter, verification and password links are removed.
- Shared collection links are private, so their address is replaced and Analytics does not start on them.
- Typed towns are sent only if they are in the published town list. Anything else is sent as `other`.
- Phone numbers, email addresses and message text inside contact links are never sent. Only the channel is.

## Bugs fixed

| Bug | Effect | Fix |
| --- | --- | --- |
| The page address was built without `?` | `/discover` with `type=bakery` was reported as `/discovertype=bakery` | Built with the URL API |
| The first page was sent by the page script and again by the app | First visits were counted twice | One `page_view`, sent by the app |
| The full query was sent, including tokens and search text | Private links and typed text reached Google | Allow-list of parameters |

**Expect reported page views to fall after release.** That is the double counting ending, not a loss of traffic. Note the release date in Google Analytics.

## To do in Google Analytics

These need account access, so they were not done or checked:

1. In the web stream's enhanced measurement settings, turn off "Page changes based on browser history events" and "Site search". Left on, they can count pages twice.
2. Mark `product_enquiry` and `complete_business_registration` as key events.
3. Register `channel`, `business_id`, `category` and `location` as custom dimensions.
4. Consider deleting historic page addresses that contain tokens or search text.

FreshPick has no cookie consent prompt. Whether one is needed is a legal decision.

## Tests

`__tests__/lib/analytics.test.ts` covers privacy and counting. The journey "analytics counts each action once" checks what a real browser queues for Google. It runs only on a build with `NEXT_PUBLIC_GA_ID` set, which CI does not have.

## Admin discovery report

Apply the discovery_insights migration before releasing the client and API together.
This report uses first-party discovery events independently of GA4. The rolling
30-day window includes partial UTC dates at both ends. Top businesses include
independent listings and rank profile views only. Traffic categories count profile
and product views by document entry source, retained across client-side navigation.
Google organic is an estimate from known Google domains or campaign tags. Paid
markers take precedence. Suppressed referrers can appear as direct traffic.

A random local identifier rotates after 30 days. Only its hash is persisted in the
event table. Clearing storage or using another device can increase the estimate.
Historical events retain null fields. No historical attribution is inferred.
WhatsApp CTR counts distinct business/tab/UTC-day groups with a tracked view and
a WhatsApp click divided by all such groups with a tracked view. A click from a
card without a matching view is excluded. A phone click followed by WhatsApp
updates the same contact event. No message delivery is measured.

The API ignores common automated user agents, authenticated admins and linked
owners on their own pages. Signed-out staff and unidentified bots may still count.
Filters apply going forward. Check the admin overview after deployment and compare
the daily sums with the three existing counters.
