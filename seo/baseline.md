# SEO baseline — 2026-12-15

Repository snapshot: [50efe99f63b1718009f6b134f8bfec72e71f0b00](https://github.com/FreshOnTime/newfreshontimewebsite/commit/50efe99f63b1718009f6b134f8bfec72e71f0b00), main, merge PR #280. GitHub Actions push CI/CD Pipeline reported completed/success for that commit. This is historical baseline CI, not validation of PR 1.

Source inspection: Next.js 16, Prisma; existing canonical hostname normalization in lib/config/site.ts, metadata and JSON-LD serialization in lib/seo.ts, app/robots.ts with explicit public crawler rules and private exclusions, dynamic app/sitemap.ts, vertical sitemaps, existing release HTTP and SEO scripts, browser audit, production public health workflow.

Production website, robots.txt and sitemap.xml could not be fetched in the available web/runtime environment. Direct git clone also failed DNS resolution. No verified live HTTP results, crawl counts, Search Console or GA4 data, Core Web Vitals, or AI visibility measurements. Do not infer current indexing from the source or historical reports.

Next measurement: use the commands in .agents/skills/freshpick-seo/SKILL.md and seo/search-console-setup.md in an authorized network-enabled environment. Capture date, deployed commit if known, URL-specific evidence, count checked and count remaining; preserve private data outside the public repository.
