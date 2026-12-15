import {adminGrowthPage,adminGrowthWindow,adminGrowthSlice,ADMIN_GROWTH_PAGE_SIZE,ADMIN_GROWTH_MAX_PAGE} from '@/lib/adminGrowthPagination';
describe('growth queue pagination',()=>{
 it.each([null,'','-1','1.5','NaN','1e2','0','99999999'])('normalizes invalid page %s',value=>expect(adminGrowthPage(value)).toBe(1));
 it('bounds input and detects another page',()=>{
  expect(adminGrowthPage('99999')).toBe(ADMIN_GROWTH_MAX_PAGE);
  expect(adminGrowthWindow(2)).toEqual({skip:ADMIN_GROWTH_PAGE_SIZE,take:ADMIN_GROWTH_PAGE_SIZE+1});
  const rows=Array.from({length:ADMIN_GROWTH_PAGE_SIZE+1},(_,i)=>i);
  expect(adminGrowthSlice(rows,2)).toEqual({rows:rows.slice(0,ADMIN_GROWTH_PAGE_SIZE),page:2,more:true});
  expect(adminGrowthSlice(rows.slice(0,-1),2).more).toBe(false);
  expect(adminGrowthSlice(rows,ADMIN_GROWTH_MAX_PAGE).more).toBe(false);
 });
});
