import type { MetadataRoute } from 'next';
import { SITE_URL, absoluteUrl } from '@/lib/config/site';

import {privateCrawlPaths} from '@/lib/sitemapPaths';
const PRIVATE_PATHS = [...privateCrawlPaths];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Explicitly allow search/answer crawlers to discover public content while
      // keeping account, checkout and admin surfaces out of crawl indexes.
      { userAgent: ['Googlebot', 'Bingbot', 'Applebot', 'DuckDuckBot', 'YandexBot', 'Baiduspider', 'PetalBot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot'], allow: '/', disallow: PRIVATE_PATHS },
      { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: SITE_URL,
  };
}
