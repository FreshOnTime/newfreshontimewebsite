import type {HamperOffer} from '@/lib/hamperComparison';

// Only first-party seller information or documented confirmations belong here.
// No test fixtures. Unknown values are null; don't infer delivery promises from generic lead times.
// See docs/CHRISTMAS_HAMPER_COMPARISON.md for the editorial checklist.
export const christmasHamperOffers: readonly HamperOffer[] = [
  {
    id:'gifts-sri-lanka-custom-food-2026',
    seller:'Gifts Sri Lanka',
    name:'Custom Christmas food hamper 2026',
    contents:['Milk powder','Milo','Basmati rice','Fruit drink','Sauces','Cheese','Chocolate'],
    contentsNote:'Examples of possible contents, not a fixed bundle or guaranteed quantities.',
    priceLkr:5000,
    priceKind:'starting',
    evidence:'published-by-seller',
    sourceUrl:'https://giftsrilanka.com/products/christmas-food-hampers-2026-customized-grocery-gift-hampers',
    enquiryUrl:'mailto:info@giftsrilanka.com',
    checkedOn:'2026-12-03',
    validUntil:null,
    availability:'unknown',
    delivery:[{area:'Colombo',feeLkr:null,deliveryBy:null,orderCutoff:null,leadTime:'Seller page lists 1–3 days and also 3–7 business days; confirm which applies.'}],
    pickupAreas:null,
  },
];
