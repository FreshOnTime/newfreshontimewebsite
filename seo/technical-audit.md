# Technical audit — source-backed initial findings

| Priority | Finding | Evidence | Status |
| --- | --- | --- | --- |
| High | Indexing checker accepts duplicate canonicals | scripts/check-seo-indexing.cjs previously selected first matching link | Regression detector improved; production prevalence unmeasured |
| Medium | Missing/duplicate titles and descriptions not checked | inspectHtml checked only canonical, noindex, H1 and error heading | Regression detector improved |
| Medium | Invalid JSON-LD syntax not detected in raw HTTP checker | inspectHtml did not parse scripts | Syntax regression detector improved; rich-result eligibility not validated |
| High | Live URL status, current sitemap and actual Google indexing unknown | Public fetch and authenticated analytics not available | Blocked; gather evidence before changing production behavior |

Existing controls: canonical host normalization, private route filtering, explicit robots policy, sitemap source fallback, built-app HTTP probes, browser SEO audit. Preserve them. No confirmed production canonical/indexation defects were established in this session. The improved checker is heuristic HTML inspection, not a browser or complete HTML/XML parser; browser audit remains necessary. Further checks: rendered mobile layout, CWV field/lab distinction, internal graph/orphan links, dynamic sitemap coverage, redirect chains, exact Search Console exclusions, metadata uniqueness across URLs, AI crawler actual access.
