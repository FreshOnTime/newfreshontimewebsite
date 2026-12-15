// Defense in depth: sitemap entries must be canonical public paths, never
// private workspaces, old commerce redirects, query variants or external URLs.
export const privateCrawlPaths=['/api/','/admin','/dashboard','/auth/','/checkout','/profile','/orders','/wishlist','/bags','/for-you','/supplier','/saved','/collections/','/following','/food-passport','/requests','/claims'] as const;
const retired=['/food-map','/products','/categories','/collections','/search','/food-tools','/diaspora','/deals','/subscriptions','/farm-to-table','/creators','/recipes','/meal-kits','/homemade','/meals','/b2b','/supply','/landing','/about-us','/how-it-works/suppliers','/how-it-works/customers','/refund'] as const;
const matches=(path:string,prefix:string)=>path===prefix.replace(/\/$/,'')||path.startsWith(prefix.endsWith('/')?prefix:prefix+'/');
export function isPublicSitemapPath(path:string){
 if(!path.startsWith('/')||path.startsWith('//')||/[?#\\]/.test(path)||path.includes('//')||(path!=='/'&&path.endsWith('/')))return false;
 try{const decoded=decodeURIComponent(path);if(/[?#\\]/.test(decoded)||decoded.includes('//')||decoded.split('/').some(s=>s==='.'||s==='..'))return false;return decoded!=='/food-map'&&![...privateCrawlPaths,...retired].some(prefix=>matches(decoded,prefix));}catch{return false;}
}
