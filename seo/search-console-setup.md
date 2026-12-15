# Read-only reporting setup

Use an OAuth access token obtained through an authorized Google identity with read-only scopes https://www.googleapis.com/auth/webmasters.readonly and/or https://www.googleapis.com/auth/analytics.readonly. Enable the respective Google APIs in an approved cloud project and grant the identity access to the exact FreshPick Search Console property and/or GA4 property. Do not grant edit privileges. The utility accepts a short-lived token; it does not mint or refresh credentials.

Set SEO_GOOGLE_ACCESS_TOKEN through your local secret manager or approved CI secret injection, never on a command line or committed .env file. Set SEO_GSC_PROPERTY to sc-domain:freshpick.lk (or the exact authorized URL-prefix property) and/or SEO_GA4_PROPERTY to the actual numeric property ID. Run:

```bash
npm run report:seo -- 2026-11-01 2026-11-28
```

Choose actual dates; keep output outside the public repo. Search Console returns daily finalized web-search clicks/impressions/CTR/position; GA4 returns daily organic-search sessions and engaged sessions. Empty rows are not proof of zero traffic; null means provider not configured. Google API errors fail the command without printing response bodies or credentials. GA4 and GSC use distinct attribution/date conventions. Long ranges beyond 1000 daily rows need separate batches.

If no credentials are available, export the Performance and Pages reports from Search Console and organic traffic reports from GA4 and use them locally for the manual baseline. CSV import and automated OAuth refresh are not implemented yet. This utility does not retrieve Search Console coverage, Links or CWV reports and cannot confirm indexing; use the respective console reports or separately authorized APIs. No live property access was available for this checkpoint.
