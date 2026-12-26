// The pilot outreach list. Descriptions are drafts the owner can change when claiming the page.
// Independent businesses only: chains such as Barista are deliberately absent.

export type PilotBusiness = {
  name: string;
  category: 'Bakery' | 'Home bakery' | 'Specialty food' | 'Grazing / catering' | 'Café' | 'Coffee';
  area: string;
  products?: string;
  website?: string;
  instagram?: string;
  facebook?: string;
  /** Other names this business is already recorded under. */
  aliases?: string[];
};

const ig = (handle: string) => `https://www.instagram.com/${handle}/`;
type Row = [name: string, category: PilotBusiness['category'], area: string, products: string, website?: string, instagram?: string, facebook?: string];
const rows = (list: Row[]): PilotBusiness[] => list.map(([name, category, area, products, website, instagram, facebook]) =>
  ({ name, category, area, products, ...(website ? { website } : {}), ...(instagram ? { instagram } : {}), ...(facebook ? { facebook } : {}) }));

export const bakeriesAndPlatters = rows([
  ['Baguette French Bakery & Cafe', 'Bakery', 'Colombo 03', 'Sourdough, croissants, macarons, cakes, sandwiches and coffee', 'https://baguette.lk/'],
  ['Coho', 'Bakery', 'Colombo', 'Cookies, cakes, pastries and filled buns', 'https://coho.lk/'],
  ['FernanDough Gluten-Free Bakers', 'Bakery', 'Kotte', 'Gluten-free breads, flour blends and baked goods', 'https://fernandough.lk/'],
  ['The German Bakery', 'Bakery', 'Colombo 05', 'Rye and white breads, rolls, pastries and sandwiches', 'https://germanbakery.lk/'],
  ['Sponge Pastry Shop', 'Bakery', 'Colombo 03', 'Cakes, sweets, savouries, lunch dishes and catering', 'https://sponge.lk/'],
  ['Paan Paan', 'Bakery', 'Colombo 03', 'Artisan breads, sandwiches, savouries and small sweets', 'https://paanpaan.com/'],
  ['The English Cake Company', 'Bakery', 'Colombo 05', 'Handcrafted cakes, desserts and celebration treats', 'https://tecclk.com/'],
  ['Butter Boutique', 'Bakery', 'Colombo 07', 'Layer cakes, tres leches, brownies and coffee', undefined, ig('butter_boutique')],
  ['The Nook Cakery & Cafe', 'Bakery', 'Colombo 07', 'Custom cakes and café bakes', undefined, ig('thenook.cakery')],
  ['Chum\'s Bakes', 'Home bakery', 'Colombo', 'Love cake, cinnamon rolls, bagels and breudher', undefined, ig('chums_bakes')],
  ['AthiRasa', 'Specialty food', 'Colombo 07', 'Traditional Sri Lankan sweets and gift boxes', 'https://athirasa.com/'],
  ['Isle of Gelato', 'Specialty food', 'Colombo 02', 'Small-batch gelato and sorbet', undefined, ig('isleofgelato')],
  ['Cremalato', 'Specialty food', 'Colombo 06', 'Gelato tubs, sorbets and popsicles', undefined, undefined, 'https://www.facebook.com/cremalato'],
  ['Plattered Colombo', 'Grazing / catering', 'Colombo 05', 'Cheese and charcuterie boards, brunch boards and grazing tables', 'https://platteredcolombo.com/'],
  ['Platter It Up', 'Grazing / catering', 'Nawala', 'Platters, boxed selections and event catering', 'https://linktr.ee/platterituplk'],
  ['Platter That Matter', 'Grazing / catering', 'Dehiwala', 'Grazing boxes and event platters', undefined, ig('platterthatmatter')],
  ['Graze by Sith Ranawaka', 'Grazing / catering', 'Colombo 03', 'Grazing boards and homemade dips', undefined, ig('grazebysith')],
  ['Just Graze', 'Grazing / catering', 'Battaramulla', 'Grazing boards made to order', undefined, ig('justgraze__')],
  ['Oh My Platter', 'Grazing / catering', 'Colombo 04', 'Party boxes and office platters', undefined, ig('ohmyplattersl')],
  ['Platter Please', 'Grazing / catering', 'Mount Lavinia', 'Grazing platters to pre-order', undefined, ig('platterplease_')],
]);

export const coffeeShops = rows([
  ['Cafe Kumbuk', 'Café', 'Colombo 07', 'Brunch, lunch, cakes and Sri Lankan coffee', 'https://cafekumbuk.com/', ig('cafekumbuk')],
  ['Department of Coffee', 'Café', 'Colombo 07', 'Specialty coffee with all-day, brunch and dinner menus', 'https://deptofcoffee.lk/', ig('deptofcoffee.lk')],
  ['Blooming Breakfast', 'Café', 'Colombo 07', 'All-day breakfast and international café food', 'https://bloomingbreakfast.com/', ig('bloomingbreakfast')],
  ['Cafe Brit', 'Café', 'Colombo 07', 'Coffee and desserts', 'https://cafebrit.lk/'],
  ['Coffee Brunch Galle Fort', 'Café', 'Galle Fort', 'All-day brunch, lunch and coffee', 'https://coffeebrunch.lk/', ig('coffee_brunch_gallefort')],
  ['KiXi Cafe', 'Café', 'Galle Fort', 'Coffee, juices, smoothies and vegan-friendly treats', 'https://kixi.lk/'],
  ['Layback Rooftop Café', 'Café', 'Weligama', 'Coffee, brunch, lunch and dinner on a rooftop', 'https://layback.lk/weligama-cafe', ig('laybackweligama')],
  ['Nomad Café', 'Café', 'Weligama', 'Coffee, brunch, lunch and baked goods', 'https://nomadsrilanka.com/', ig('nomadsrilanka')],
  ['StarBREW Coffee', 'Café', 'Kandy', 'Espresso, cappuccino, lattes and mocha', 'https://starbrewcoffee.com/', ig('starb.rew')],
  ['Cafe Chill Ella', 'Café', 'Ella', 'Coffee, pastries and international meals', 'https://cafechill.lk/', ig('chillcafeella')],
  ['Caffera Cafe & Bistro', 'Café', 'Nuwara Eliya', 'Coffee, breakfast, pasta, mains and desserts', 'https://caffera.net/', ig('cafferanuwaraeliya')],
  ['Blackpool Coffee Bungalow', 'Café', 'Nuwara Eliya', 'Single-origin Sri Lankan coffee and coffee farm visits', 'https://blackpoolcoffee.com/blackpool-coffee-bungalow/', ig('ceylonblackpoolcoffee')],
  ['Barefoot Garden Cafe', 'Café', 'Colombo 03', 'Garden café with coffee and meals', 'https://barefootceylon.com/pages/cafe'],
  ['The Gallery Café', 'Café', 'Colombo 03', 'Café and dining in a gallery setting', 'https://paradiseroad.lk/'],
  ['Milk & Honey Café', 'Café', 'Colombo 07', 'Family café with an organic shop', 'https://shopmilkstore.com/', ig('milk_cafe_colombo')],
  ['KIKU Colombo', 'Café', 'Colombo 05', 'Coffee, brunch and Japanese-inspired café food', undefined, ig('kikucolombo')],
  ['Radicle Specialty Coffee', 'Café', 'Colombo 01', 'Specialty coffee', undefined, ig('radiclespecialtycoffee')],
  ['Artisan Diletto Caffè', 'Café', 'Colombo 07', 'Italian-style coffee and pastries', undefined, ig('artisandiletto')],
  ['Ceylon Sliders', 'Café', 'Weligama', 'Surf-town café with coffee and meals', 'https://ceylonsliders.com/'],
  ['Café Samaya', 'Café', 'Weligama', 'Coastal café and restaurant', 'https://casasamaya.com/restaurant.html'],
  ['After Surf Cafe', 'Café', 'Weligama', 'Brunch and coffee', undefined, ig('aftersurfcafe')],
  ['Cinnamon Cafe Mirissa', 'Café', 'Mirissa', 'Family-run café with home-cooked food', undefined, ig('cinnamoncafemirissa')],
  ['The Common Mirissa', 'Café', 'Mirissa', 'Coastal café', undefined, ig('thecommonmirissa')],
  ['Verse Collective', 'Café', 'Hiriketiya', 'Café with markets and workshops', 'https://versecollective.com/', ig('verse_collective')],
  ['Cafe One Love', 'Café', 'Hiriketiya', 'Beachfront café', 'https://cafeonelove.lk/'],
  ['Cafe KOI', 'Café', 'Kandy', 'Café with coffee and specialty drinks', undefined, undefined, 'https://www.facebook.com/Café-KOI-511672659360149/'],
]);

export const roastersAndOnlineCoffee: PilotBusiness[] = rows([
  ['Soul Coffee', 'Coffee', 'Colombo 15', 'Locally roasted coffee, cold brew and equipment, delivered islandwide', 'https://soulcoffee.lk/', ig('soulcoffee.lk')],
  ['The Beans Coffee Roastery', 'Coffee', 'Colombo 12', 'Sri Lankan Arabica, whole bean or ground', 'https://thebeans.lk/', ig('thebeanscoffee')],
  ['Damn Fine Coffee', 'Coffee', 'Colombo 03', 'Specialty beans, capsules and machines', 'https://damnfine.co/', ig('damnfinecoffee.co')],
  ['Hansa Ceylon Coffee', 'Coffee', 'Ragala', 'Sri Lankan hill-country coffee', 'https://hansaceylon.com/'],
  ['Dryp Coffee', 'Coffee', 'Heiyanthuduwa', 'Single-origin Sri Lankan coffee', 'https://goodmarket.global/'],
]).map(b => b.name === 'The Beans Coffee Roastery' ? { ...b, aliases: ['The Beans'] }
  : b.name === 'Damn Fine Coffee' ? { ...b, aliases: ['Damn Fine Coffee Roasters'] } : b);

const needsLink = (category: PilotBusiness['category'], area: string, names: string[]): PilotBusiness[] =>
  names.map(name => ({ name, category, area }));

export const needingLinks: PilotBusiness[] = [
  ...needsLink('Café', 'Colombo 07', ['Seed', 'Peppermint Cafe']),
  ...needsLink('Café', 'Colombo 03', ['Verandah Garden Café']),
  ...needsLink('Café', 'Colombo 01', ['Kafenio Colombo']),
  ...needsLink('Café', 'Colombo 03', ['Whight & Co']),
  ...needsLink('Coffee', 'Colombo 06', ['Ground Theory Coffee Roasters']),
  ...needsLink('Café', 'Galle Fort', ['Pedlar\'s Inn Cafe', 'Fort Habibi', 'Cafe Yesara']),
  ...needsLink('Café', 'Ahangama', ['Ceilao Cafe and Concept Store', 'SLOW DOWN']),
  ...needsLink('Café', 'Weligama', ['PLAN B Weligama']),
  ...needsLink('Café', 'Mirissa', ['KARA Mirissa', 'Ikiri Mirissa', 'O Mirissa Cafe and Bistro']),
  ...needsLink('Café', 'Hiriketiya', ['Cafe Secret Hiriketiya']),
  ...needsLink('Café', 'Kandy', ['Cafe Secret Alley', 'Cafe Lavia', 'Helanta Specialty Coffee Cafe', 'Beans & Leaves']),
  ...needsLink('Café', 'Nuwara Eliya', ['Cafe Chill Nuwara Eliya', 'Ayurveda Coffee Shop']),
  ...needsLink('Café', 'Negombo', ['FOAM Coffee and Matcha', 'Coffee Story Cafe & Bistro']),
];

export const pilotBusinesses: PilotBusiness[] = [...bakeriesAndPlatters, ...coffeeShops, ...roastersAndOnlineCoffee, ...needingLinks];
