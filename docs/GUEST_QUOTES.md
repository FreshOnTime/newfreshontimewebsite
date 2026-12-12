# Guest quotations

Customers can open `/requests/guest` from the maker directory or customer requests. A selected business carries over from `/requests?supplier=…`. Wholesale item offers continue through the account flow.

## Matching and replies

- Choose custom food, bulk or catering. Town is an optional exact match ignoring case. A speciality must match a business tag. Catering requires a caterer or the event catering tag. Bulk requests ask about capacity and do not reserve stock.
- A business must be approved, active and published with a profile address, a valid public contact and a linked supplier account in good standing. A private listing cannot receive new matches. If there are no matches the customer can broaden the search or contact FreshPick for help.
- The guest chooses one to five recipients and consents before sending. Each recipient sees its own request in Growth & trade studio under Customer requests. Its owners receive an in-app alert. The supplier API omits the guest inbox address. Avoid entering sensitive information in free text.
- A first quote queues one email alert per request. Revising it updates the inbox. Guests can compare the latest 100 individual requests grouped by submission, close individual requests or pick a current quote. Selection closes open alternatives and alerts the chosen business. The guest contacts the business to arrange fulfilment. No order or payment is created.

## Privacy and limits

The private inbox is independent of a FreshPick account. Verification uses a six-digit code valid for ten minutes with five attempts. Re-verifying revokes the previous cookie. The HTTP-only session lasts 24 hours. Sign out on shared devices. Unused inboxes older than a day with no active session are cleaned up on future code requests. Inboxes with requests persist. Treat queued email bodies and delivery records as sensitive.

Code requests have a one-minute cooldown and a five-per-hour limit per email. Additional in-memory IP throttling is per server instance. Request limits are 15 active and 20 in a rolling day, counted per recipient. A batch ID makes retries idempotent. The database enforces one owner per request, either an account or a guest inbox.

## Release checks

1. Use an isolated PostgreSQL database with the server role and apply repository migrations with `npx prisma migrate deploy`. Generate the client with `npx prisma generate`. Migration `20261212220500_guest_quotes` enables row-level security on the inbox table and changes request ownership. Existing member rows keep their owners.
2. Run `npm run check:production -- --schema-only` and `GUEST_QUOTE_DB_TEST=1 npm run test:unit -- --runInBand guestQuotes`. The integration test requires localhost database `freshpick_test` or `fp` and mocks outbound delivery.
3. In staging, check the site URL, JWT_SECRET, SENDGRID_API_KEY, SENDGRID_FROM_EMAIL and scheduled email worker. Test delivery with a controlled mailbox, including verification, quote alert and reopening the inbox. Confirm expiry and sign-out.
4. Confirm an eligible business appears in matching and can answer from its own account. Test an empty town and a private business as well.
5. Apply the reviewed migration to the target database before the production build. Vercel checks schema history but does not migrate the database. If reverting after guest activity, preserve inboxes and guest-owned records. Restoring a required userId would invalidate those rows.
