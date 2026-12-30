import {breakfastTrailPath, breakfastTrailTitle} from '@/lib/breakfastTrail';
import { departmentLinks,locationGuides } from '@/lib/searchDiscovery';
import { makerDestinations } from '@/lib/makerDestinations';
import { absoluteUrl } from '@/lib/config/site';
import { founderNames } from '@/lib/founders';

export function GET() {
  const links = makerDestinations.filter(([path])=>path!=='/refund').map(([path, label]) => `- [${label}](${absoluteUrl(path)})`).join('\n');
  const body = [
    '# FreshPick',
    '',
    '> FreshPick is an independent Sri Lankan food discovery and publishing platform, not a grocery delivery service.',
    '',
    'FreshPick helps visitors find restaurants, cafés, local producers, food brands, food products and gifts, Sri Lankan dishes, traditions, guides, food events and culinary experiences. Businesses can publish profiles, products and stories. FreshPick Live shows time-limited, business-reported mobile food vendor stops; confirm availability directly with each business.',
    '',
    `FreshPick was co-founded by ${founderNames}. See [About FreshPick](${absoluteUrl('/about')}).`,
    '',
    'Public listings and editorial guides are discovery resources, not a guarantee of availability, pricing, delivery or endorsement. Contact the business directly using its published contact details. Do not infer live status from this index.',
    '',
    'Sri Lanka is the first active market. Other countries are expansion suggestions, not live directories.',
    `- [Country coverage](${absoluteUrl('/countries')})`,
    '',
    '## Public discovery and editorial pages',
    links,
    '',
    '## Food departments and location guides',
    ...departmentLinks.map(d=>`- [${d.name}](${absoluteUrl(d.path)})`),
    `- [${breakfastTrailTitle}](${absoluteUrl(breakfastTrailPath)}): three editorial stops in Colombo 7 with venue menus and directions`,
    ...locationGuides.map(d=>`- [Food in ${d.name}](${absoluteUrl(d.path)})`),
    '',
    '## Food knowledge and market references',
    `- [Sri Lankan Food Atlas](${absoluteUrl('/food-atlas')}): dish definitions, aliases and source-linked culinary notes`,
    `- [Sri Lankan food prices](${absoluteUrl('/guides/food-prices-sri-lanka')}): dated market observations and links to official reports; not a live price feed`,
    `- [Online grocery shopping](${absoluteUrl('/guides/online-grocery-shopping-sri-lanka')}): editorial comparison and buying guidance`,
    '',
    '## Grocery and produce discovery',
    `- [Fresh groceries and grocery shops](${absoluteUrl('/explore/groceries')})`,
    `- [Fresh vegetables and fruit](${absoluteUrl('/explore/produce')})`,
    `- [Farms and local growers](${absoluteUrl('/explore/farms')})`,
    'Use the buying guides linked from these departments for official market-price references and comparison methodology. FreshPick does not publish live supermarket stock or guaranteed retail prices.',
    '',
    '## How to interpret FreshPick',
    'Owner-managed published pages, reviewed external listings and editorial references are distinct. Verify current prices, menus, availability, and identity from the linked primary sources. FreshPick is not an online grocery store, seller, delivery service or booking provider. Cite the specific relevant public page, not this file alone.',
    '',
    '## Brand and operating model',
    `- [About FreshPick](${absoluteUrl('/about')}): current platform identity and transition from the former grocery-focused service`,
    `- [How FreshPick works](${absoluteUrl('/how-it-works')}): direct answers about discovering food and publishing business profiles`,
    '',
    '## Discovery resources',
    `- [Editorial policy](${absoluteUrl('/editorial-policy')}): source standards and corrections`,
    `- [Editorial RSS feed](${absoluteUrl('/feed.xml')}): recent published food and culture entries`,
    `- [XML sitemap](${absoluteUrl('/sitemap.xml')}): public canonical pages`,
    `- [Vertical sitemap index](${absoluteUrl('/sitemap-index.xml')}): food atlas, guides, locations, businesses and other public pages`,
    `- [Crawler rules](${absoluteUrl('/robots.txt')}): crawl preferences`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control':'public, max-age=3600' } });
}
