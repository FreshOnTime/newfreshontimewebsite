import {businessGuides,guidePath} from './businessGuides';
export const makerDestinations = [
  ['/', 'FreshPick home'], ['/discover','Discover'], ['/food-guide','Food guide'], ['/kitchen','Kitchen recipes'], ['/garden','Home gardening'], ['/in-season','Seasonal produce'], ['/this-weekend','This weekend'], ['/business-of-the-week','Business of the Week'], ['/food-feed','FreshPick feed'], ['/ask-freshpick','Ask FreshPick'], ['/price-explorer','Price explorer'], ['/live','FreshPick Live'], ['/food-atlas','Food Atlas'], ['/traditions','Food traditions'], ['/guides','Food guides & comparisons'], ['/experiences','Food experiences'], ['/eat-drink','Eat & drink'], ['/food-products','Food products'], ['/fresh','Fresh this week'], ['/drops','Upcoming food drops'], ['/trade','Wholesale trade'], ['/gifting','Gift suppliers'], ['/for-businesses','For businesses'], ['/makers','Food businesses'], ['/stories','Food stories'],
  ...businessGuides.map(g=>[guidePath(g),g.title] as const),
  ['/join','List your business'], ['/about','About FreshPick'], ['/how-it-works','How it works'],
  ['/blog','Editorial archive'], ['/contact','Contact'], ['/help','Help'],
  ['/privacy','Privacy'], ['/terms','Terms'], ['/refund','Previous order support'], ['/cookies','Cookies'],
] as const;
