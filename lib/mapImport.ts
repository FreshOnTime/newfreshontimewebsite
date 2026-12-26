import { z } from 'zod';
import { nameKey, sameBusiness } from './listingMatch';

export const groups = ['Cafés','Restaurants','Bakeries','Cake shops','Groceries','Catering','Juice bars','Desserts'] as const;
const categories = ['Café','Restaurant','Bakery','Bakery','Grocery','Grazing / catering','Café','Specialty food'] as const;
export const filters = z.object({
  radius: z.union([z.literal(0),z.literal(5),z.literal(10),z.literal(25)]),
  groups: z.array(z.enum(groups)).min(1).max(groups.length),
});
export type Filters = z.infer<typeof filters>;
export const candidate = z.object({
  key: z.string().regex(/^(osm-(node|way|relation)-\d{1,20}|overture-[a-z0-9-]{1,80})$/),
  group: z.enum(groups), name: z.string().trim().min(2).max(120), area: z.string().trim().min(2).max(100),
});
export type Candidate = z.infer<typeof candidate>;
export const categoryOf = (row: Candidate) => categories[groups.indexOf(row.group)];
export const sourceOf = (key: string) => key.startsWith('osm-')
  ? 'https://www.openstreetmap.org/' + key.slice(4).replace('-', '/')
  : 'https://explore.overturemaps.org/?id=' + encodeURIComponent(key.slice(9));

const centre = [6.9271,79.8612];
export function overpassQuery(f: Filters) {
  const circle = f.radius ? '(around:' + f.radius*1000 + ',' + centre.join(',') + ')' : '';
  const kinds = [
    ['amenity','cafe'], ['amenity','restaurant|fast_food'], ['shop','bakery'],
    ['shop','pastry|cake'], ['shop','supermarket|convenience|greengrocer|grocery'],
    ['craft','caterer'], ['amenity','juice_bar'], ['amenity','ice_cream'], ['shop','confectionery|ice_cream'],
  ];
  // Include cafes for juice/dessert subtypes and bakeries for cake shops.
  const indices = new Set(f.groups.flatMap(g => [[0],[1],[2],[2,3],[4],[5],[0,6],[0,7,8]][groups.indexOf(g)]));
  return '[out:json][timeout:25];area["ISO3166-2"="LK-1"]["boundary"="administrative"]->.west;(' +
    [...indices].map(i => 'nwr(area.west)' + circle + '["name"]["' + kinds[i][0] + '"~"^(' + kinds[i][1] + ')$"];').join('') +
    ');out tags 4000;';
}

const osm = z.object({type:z.enum(['node','way','relation']),id:z.number().int().positive(),tags:z.record(z.string())});
const overture = z.object({
  id:z.string().optional(),
  geometry:z.object({type:z.literal('Point'),coordinates:z.array(z.number()).min(2)}),
  properties:z.object({
    id:z.string().optional(), names:z.object({primary:z.string()}),
    addresses:z.array(z.object({country:z.string(),region:z.string(),locality:z.string()})).min(1),
    basic_category:z.string().nullish(), taxonomy:z.object({primary:z.string().optional()}).nullish(),
    categories:z.object({primary:z.string().optional()}).nullish(), operating_status:z.string().nullish(),
    sources:z.array(z.object({dataset:z.string()})).min(1),
  }),
});
function classify(kind:string, cuisine='') {
  const k = kind.toLowerCase().replace(/[ -]/g,'_');
  if (/juice|smoothie/.test(k+' '+cuisine)) return groups[6];
  if (/ice_cream|dessert|confectionery|gelato/.test(k+' '+cuisine)) return groups[7];
  if (/cake_shop|^cake$|pastry/.test(k) || cuisine==='cake') return groups[3];
  if (/bakery|bakeries/.test(k)) return groups[2];
  if (/caterer|catering/.test(k)) return groups[5];
  if (/supermarket|grocery|convenience|greengrocer/.test(k)) return groups[4];
  if (/cafe|coffee_shop|coffeehouse/.test(k)) return groups[0];
  if (/restaurant|fast_food/.test(k)) return groups[1];
}
export function parsePlace(raw:unknown, source:'osm'|'overture', f:Filters):Candidate|null {
  let key, name, area, group;
  if (source==='osm') {
    const item = osm.safeParse(raw);
    if (!item.success) return null;
    const {type,id,tags:t}=item.data;
    if (t.access==='private' || t.disused==='yes' || t.closed==='yes') return null;
    key='osm-'+type+'-'+id;
    name=t['name:en'] || t.name;
    area=t['addr:city'] || t['addr:suburb'] || t['addr:town'] || 'Western Province';
    group=classify(t.amenity || t.shop || t.craft || '',t.cuisine);
  } else {
    const item=overture.safeParse(raw);
    if (!item.success) return null;
    const {properties:p,geometry,id}=item.data;
    const address=p.addresses[0], [lon,lat]=geometry.coordinates;
    if (address.country!=='LK' || !/^(LK-1|1|WP|Western( Province)?)$/i.test(address.region)) return null;
    if (lat<6.3 || lat>7.6 || lon<79.7 || lon>80.6) return null;
    if (f.radius && Math.hypot((lat-centre[0])*111.2,(lon-centre[1])*110.4)>f.radius) return null;
    if (p.operating_status && !['open','operational'].includes(p.operating_status.toLowerCase())) return null;
    if (!p.sources.every(s=>/^(meta|microsoft|brightquery|overture|overturemaps|birdeye|dac|krick|opentravel|pinmeto|renderseo|uberall)$/i.test(s.dataset))) return null;
    key='overture-'+(p.id || id || '').toLowerCase();
    name=p.names.primary;
    area=address.locality;
    group=classify(p.taxonomy?.primary || p.categories?.primary || '') || classify(p.basic_category || '');
  }
  if (!group || !f.groups.includes(group)) return null;
  const row=candidate.safeParse({key,group,name,area});
  return row.success && nameKey(row.data.name) ? row.data : null;
}

type Existing = {name:string; area:string|null; seedKey?:string|null; reviewStatus?:string; ownerResponse?:string|null; permissionStatus?:string};
export function freshPlaces(rows: Candidate[], existing: Existing[]) {
  const keys=new Set(existing.map(r=>r.seedKey));
  const byName=new Map<string,Existing[]>();
  function add(row:Existing) {
    const name=nameKey(row.name);
    byName.set(name,[...(byName.get(name) || []),row]);
  }
  existing.forEach(add);
  return rows.filter(row=>{
    if (keys.has(row.key)) return false;
    const others=byName.get(nameKey(row.name)) || [];
    if (others.some(o=>o.ownerResponse==='declined'||o.permissionStatus==='denied'||o.reviewStatus==='rejected'||
      o.area==='Western Province'||row.area==='Western Province'||sameBusiness(row,o))) return false;
    keys.add(row.key);
    add(row);
    return true;
  });
}
