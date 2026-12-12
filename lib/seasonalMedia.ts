// Licensed editorial photography, not supplier photographs.
export const seasonalMedia={
  "christmas-hampers": {
    "src": "https://images.pexels.com/photos/16897958/pexels-photo-16897958/free-photo-of-a-basket-with-food-packed-as-gifts.jpeg?auto=compress&dpr=1&h=750&w=1260",
    "alt": "A wicker gift basket filled with chocolates and wrapped food gifts",
    "author": "Kristina Chuprina",
    "source": "https://www.pexels.com/photo/a-basket-with-food-packed-as-gifts-16897958/",
    "license": "Pexels License",
    "licenseUrl": "https://www.pexels.com/license/",
    "position": "50% 50%"
  },
  "christmas-cakes": {
    "src": "https://upload.wikimedia.org/wikipedia/commons/2/27/Love_Cake.jpg",
    "alt": "Traditional Sri Lankan love cake, uncut on a metal tray",
    "author": "Dan arndt",
    "source": "https://commons.wikimedia.org/wiki/File:Love_Cake.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "position": "50% 45%"
  },
  "corporate-food-gifts": {
    "src": "https://images.pexels.com/photos/6578933/pexels-photo-6578933.jpeg?auto=compress&dpr=1&h=750&w=1260",
    "alt": "Several wrapped gift boxes beside a plate of chocolate sweets",
    "author": "Andres Ayrton",
    "source": "https://www.pexels.com/photo/small-gift-boxes-with-chocolates-on-table-6578933/",
    "license": "Pexels License",
    "licenseUrl": "https://www.pexels.com/license/",
    "position": "50% 50%"
  },
  "festive-catering": {
    "src": "https://images.pexels.com/photos/5768967/pexels-photo-5768967.jpeg?auto=compress&dpr=1&h=750&w=1260",
    "alt": "A Christmas dinner table with festive food and candles",
    "author": "Nicole Michalou",
    "source": "https://www.pexels.com/photo/food-served-for-christmas-dinner-5768967/",
    "license": "Pexels License",
    "licenseUrl": "https://www.pexels.com/license/",
    "position": "50% 52%"
  },
  "festive-high-tea": {
    "src": "https://images.pexels.com/photos/20810841/pexels-photo-20810841/free-photo-of-sweet-cakes-on-plates.jpeg?auto=compress&dpr=1&h=750&w=1260",
    "alt": "Afternoon tea with a tiered stand of pastries and a teapot",
    "author": "Change C.C",
    "source": "https://www.pexels.com/photo/sweet-cakes-on-plates-20810841/",
    "license": "Pexels License",
    "licenseUrl": "https://www.pexels.com/license/",
    "position": "50% 50%"
  }
} as const;
export type SeasonalMedia=typeof seasonalMedia[keyof typeof seasonalMedia];
export function findSeasonalMedia(src:string){return Object.values(seasonalMedia).find(m=>m.src===src);}
