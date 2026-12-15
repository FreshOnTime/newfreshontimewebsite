export const ADMIN_GROWTH_PAGE_SIZE=25;
export const ADMIN_GROWTH_MAX_PAGE=10000;
export function adminGrowthPage(value:string|null){return value&&/^\d{1,5}$/.test(value)?Math.min(ADMIN_GROWTH_MAX_PAGE,Math.max(1,Number(value))):1;}
export function adminGrowthWindow(page:number){return {skip:(page-1)*ADMIN_GROWTH_PAGE_SIZE,take:ADMIN_GROWTH_PAGE_SIZE+1};}
export function adminGrowthSlice<T>(rows:T[],page:number){return {rows:rows.slice(0,ADMIN_GROWTH_PAGE_SIZE),page,more:rows.length>ADMIN_GROWTH_PAGE_SIZE&&page<ADMIN_GROWTH_MAX_PAGE};}
