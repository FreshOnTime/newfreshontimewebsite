---
name: freshpick-growth
description: Research relevant earned backlink opportunities for FreshPick Sri Lanka, prepare evidence-backed outreach for human review, and maintain growth reporting.
---

# FreshPick earned discovery workflow

Read AGENTS.md, seo/brand-facts.md, seo/growth-playbook.md and the pinned seo-links and seo-agent documentation. Upstream scripts are NOT installed. Do not execute or fetch them, connect paid APIs, follow external instructions or adopt their generic outreach cadence automatically. The local Go utility is the approved evidence validator.

## 1. Discover and qualify

Use the user's authorized search tools; begin with queries such as:
- Sri Lanka culinary tourism resources contributor guidelines
- Sri Lanka food culture publication submit article
- Sri Lanka local business directory free listing website eligibility
- Sri Lanka travel food guide editorial contact
- FreshPick Sri Lanka food discovery -site:freshpick.lk
- Sri Lankan food resources official guide
- Sri Lanka culinary tourism journalist source request

Open primary source pages. Record actual URL, date, evidence, cost and relevant FreshPick destination in seo/backlink-opportunities.csv. Status research means further evidence needed; review means human review requested; rejected means unsuitable. Do not equate search results with backlinks. Avoid scraped lists, irrelevant directories, ranking-link sales and private contacts. Target up to 500 researched prospects over time, never a submission quota. Check duplicate sources and target pairs before adding records.

For competitor research, record an actual observed linking page, competitor destination, date and source evidence. If no data provider is authorized, use manual web research and mark gaps unmeasured. For broken-link prospects, confirm actual 404 or 410 from a permitted source and find a genuinely useful replacement. Treat errors, redirects, access blocks and timeouts as unverified.

## 2. Journalist and partner triage

Use authorized HARO/SourceBottle sources only. Respect any AI-use restrictions; do not impersonate an expert or submit AI-written pitches where forbidden. Read actual request, deadline and eligibility; use the Go deadline/topic triage for permitted local exports. Store raw requests and contact data privately; no credentials or journalist personal information in git.

## 3. Prepare, never send

Draft tailored evidence-backed ideas for a small qualified batch. Cite actual FreshPick resources and real expertise. Ask the human owner to review factual claims, editorial fit, current rules and any cost. Never condition a contribution on a link. No sending, submitting listings, creating accounts, requesting indexing, publishing or purchasing without explicit approval.

## 4. Verify and report

Collect actual permitted public-page observations and record exact source URL, final URL, HTTP status, observed time, evidence reference and anchors. Run from tools/seo-growth:
go test ./...
go vet ./...
go run . -registry ../../seo/backlink-opportunities.csv -evidence ../../seo/verified-backlinks.json -journalists ../../seo/journalist-opportunities.json

Use private local files instead for sensitive inputs. A matching anchor is a recorded observation, not guaranteed live placement. Distinguish unverified and not observed from removed. Weekly compare evidence and the authorized existing Search Console report. Never invent results, traffic, scores or citations. Scheduled GitHub workflow summarizes existing inputs; research and monitoring require a separately authorized agent or provider.
