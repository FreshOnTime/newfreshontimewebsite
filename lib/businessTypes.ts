export const businessTypes=['maker','restaurant','cafe','bakery','caterer','food_brand','gift_creator','grocery','farm','mobile_food','other',"home_living","fashion","beauty_wellness","lifestyle_brand","gift_business","retailer","experience"] as const;
export type BusinessType=typeof businessTypes[number];
// Retain the legacy stored value for compatibility, but do not offer it to new businesses.
export const selectableBusinessTypes: BusinessType[] = [
  'grocery', 'farm', 'food_brand', 'maker', 'bakery', 'restaurant',
  'cafe', 'caterer', 'mobile_food', 'other',
];
export const diningBusinessTypes=['restaurant','cafe','bakery','caterer'] as const;
export const venueOnlyTypes=['restaurant','cafe'] as const;
export const businessTypeLabels:Record<BusinessType,string>={maker:'Independent maker',restaurant:'Restaurant',cafe:'Café',bakery:'Bakery',caterer:'Catering services',food_brand:'Food brand',gift_creator:'Food business (legacy)',grocery:'Grocery & speciality store',farm:'Farm & fresh produce',mobile_food:'Food truck & pop-up',other:'Other food business',home_living:"Home & living",fashion:"Fashion & accessories",beauty_wellness:"Beauty & wellness",lifestyle_brand:"Lifestyle brand",gift_business:"Gifts & occasions",retailer:"Local retailer",experience:"Workshops & experiences"};
export const businessTypeDetails:Record<BusinessType,{description:string;examples:string}> = {
 restaurant:{description:'A place serving prepared meals, dine-in or takeaway.',examples:'Neighbourhood restaurants, bistros, dining rooms'},
 cafe:{description:'A venue centred on coffee, tea, drinks and light meals.',examples:'Coffee shops, tea rooms, dessert cafés'},
 bakery:{description:'A business making baked goods and custom cakes.',examples:'Home bakeries, bread shops, pastry kitchens'},
 food_brand:{description:'A business selling products under its own food brand, whether small or large.',examples:'Packaged tea, sauces, spices, snacks'},
 maker:{description:'An independent maker or artisan creating products in small batches.',examples:'Preserves, homemade foods and artisan breads'},
 grocery:{description:'A shop selling groceries or ingredients from multiple producers.',examples:'Grocery shops, organic stores, speciality food retailers'},
 farm:{description:'A grower or farm selling fresh ingredients or farm products.',examples:'Fruit and vegetable growers, dairy farms, organic farms'},
 caterer:{description:'A food service business preparing meals for events or groups.',examples:'Wedding catering, corporate meals, private events'},
 mobile_food:{description:'A mobile or temporary food business serving at changing locations.',examples:'Food trucks, market stalls, pop-up kitchens'},
 other:{description:'A food business that does not primarily fit the other options.',examples:'Other food-related businesses'},
 home_living:{description:"A local business offering home & living.",examples:"Homeware, ceramics and décor"},
 fashion:{description:"A local business offering fashion & accessories.",examples:"Clothing, bags and jewellery"},
 beauty_wellness:{description:"A local business offering beauty & wellness.",examples:"Skincare and personal care"},
 lifestyle_brand:{description:"A local business offering lifestyle brand.",examples:"Independent consumer brands"},
 gift_business:{description:"A local business offering gifts & occasions.",examples:"Flowers and personalised gifts"},
 retailer:{description:"A local business offering local retailer.",examples:"Independent shops"},
 experience:{description:"A local business offering workshops & experiences.",examples:"Creative workshops and local experiences"},
 gift_creator:{description:'An existing business classification retained for compatibility.',examples:'Food gifts can be listed by any business'}
};
export function businessTypeLabel(value:string|null|undefined){return businessTypeLabels[value as BusinessType]||'Independent business'}
export function isDiningBusiness(value:string|null|undefined){return diningBusinessTypes.some(type=>type===value)}
export function isVenueOnly(value:string|null|undefined){return venueOnlyTypes.some(type=>type===value)}
export function officialHttps(value:string|null|undefined,host?:string){if(!value)return undefined;try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)return undefined;if(host&&u.hostname!==host&&!u.hostname.endsWith('.'+host))return undefined;return u.href}catch{return undefined}}
