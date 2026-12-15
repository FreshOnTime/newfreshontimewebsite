export type DishChoice = { slug: string; name: string; search: string };
export const menus = [
  {
    id: 'breakfast',
    labels: ['Breakfast', 'උදේ කෑම', 'காலை உணவு'],
    slugs: ['hoppers', 'string-hoppers', 'kiribath', 'pol-roti', 'pittu'],
  },
  {
    id: 'savoury',
    labels: ['Savoury favourites', 'රසවත් කෑම', 'காரமான உணவு'],
    slugs: ['kottu', 'lamprais', 'ambul-thiyal', 'parippu', 'pol-sambol'],
  },
  {
    id: 'sweet',
    labels: ['Something sweet', 'පැණි රස', 'இனிப்புகள்'],
    slugs: ['watalappan', 'kalu-dodol', 'helapa', 'undu-walalu'],
  },
  {
    id: 'new-year',
    labels: ['New Year table', 'අවුරුදු මේසය', 'புத்தாண்டு விருந்து'],
    slugs: ['kokis', 'kavum', 'mung-kavum', 'aluwa', 'aasmi'],
  },
];
export const names: Record<string, string[]> = {
  kottu: ['කොත්තු', 'கொத்து'],
  hoppers: ['ආප්ප', 'ஆப்பம்'],
  'string-hoppers': ['ඉඳිආප්ප', 'இடியாப்பம்'],
  kiribath: ['කිරිබත්', 'பால் சோறு'],
  pittu: ['පිට්ටු', 'பிட்டு'],
  'pol-roti': ['පොල් රොටි', 'தேங்காய் ரொட்டி'],
  lamprais: ['ලම්ප්‍රයිස්', 'லம்ப்ரைஸ்'],
  'ambul-thiyal': ['මාළු ඇඹුල් තියල්', 'மீன் அம்புல் தியல்'],
  parippu: ['පරිප්පු', 'பருப்பு'],
  'pol-sambol': ['පොල් සම්බෝල', 'தேங்காய் சம்பல்'],
  watalappan: ['වටලප්පන්', 'வட்டலப்பம்'],
  'kalu-dodol': ['කළු දොදොල්', 'களு தொதல்'],
  helapa: ['හැලප', 'ஹெலப்ப'],
  'undu-walalu': ['උඳු වළලු', 'உளுந்து வளையல்'],
  kokis: ['කොකිස්', 'கொக்கிஸ்'],
  kavum: ['කැවුම්', 'கெவும்'],
  'mung-kavum': ['මුං කැවුම්', 'பயறு கெவும்'],
  aluwa: ['අලුවා', 'அலுவா'],
  aasmi: ['ආස්මි', 'ஆஸ்மி'],
};
const towns = new Map(
  [
    'Colombo,කොළඹ,கொழும்பு',
    'Kandy,මහනුවර,கண்டி',
    'Galle,ගාල්ල,காலி',
    'Jaffna,යාපනය,யாழ்ப்பாணம்',
    'Negombo,මීගමුව,நீர்கொழும்பு',
    'Matara,මාතර,மாத்தறை',
  ].flatMap((row) => {
    const [town, ...aliases] = row.split(',');
    return aliases.map((alias) => [alias, town] as const);
  }),
);
export const townName = (input: string) => towns.get(input.normalize('NFC')) ?? input;
export function dishTerm(input: string) {
  const slug = Object.keys(names).find((key) => names[key].includes(input.normalize('NFC')));
  return slug?.replaceAll('-', ' ') || input;
}

export function foodTrails(dishes: DishChoice[]) {
  const bySlug = new Map(dishes.map((d) => [d.slug, d]));
  return menus
    .map((menu) => ({
      ...menu,
      dishes: menu.slugs.flatMap((slug) => (bySlug.has(slug) ? [bySlug.get(slug)!] : [])),
    }))
    .filter((m) => m.dishes.length);
}
export const atlasHref = (slug: string) => '/food-atlas/' + slug;
export function suggestions(
  dishes: DishChoice[],
  mood: string,
  saved: { href: string }[],
  tried: { href: string }[],
) {
  const wanted = new Set(saved.map((s) => s.href)),
    done = new Set(tried.map((t) => t.href));
  return foodTrails(dishes)
    .filter((m) => !mood || m.id === mood)
    .flatMap((m) => {
      const related = m.dishes.some((d) => wanted.has(atlasHref(d.slug)) || done.has(atlasHref(d.slug)));
      return m.dishes
        .filter((d) => !done.has(atlasHref(d.slug)))
        .map((dish) => ({
          dish,
          menu: m,
          rank: wanted.has(atlasHref(dish.slug)) ? 2 : related ? 1 : 0,
        }));
    })
    .sort((a, b) => b.rank - a.rank);
}

export function completedDishTrail(href: string, entries: { href: string }[]) {
  const trail = menus.find((menu) => menu.slugs.some((slug) => atlasHref(slug) === href));
  return !!trail && trail.slugs.every((slug) => entries.some((entry) => entry.href === atlasHref(slug)));
}
