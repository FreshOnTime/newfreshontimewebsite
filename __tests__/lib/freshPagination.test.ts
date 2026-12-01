import {parseFreshPage,FRESH_PAGE_SIZE} from '@/lib/freshPagination';
import {isMarketRouteActive} from '@/lib/navigation';
import {makerDestinations} from '@/lib/makerDestinations';
it('bounds page input and rejects malformed and duplicate parameters',()=>{
  expect(FRESH_PAGE_SIZE).toBe(24);
  expect(parseFreshPage('2')).toBe(2);
  for(const value of [undefined,'0','-2','1.5','1001','99999',['2','3']])expect(parseFreshPage(value)).toBe(1);
});
it('connects fresh and drops routes to the existing food discovery navigation',()=>{
  for(const path of ['/fresh','/drops']){
    expect(isMarketRouteActive(path,'/makers')).toBe(true);
    expect(makerDestinations.some(([href])=>href===path)).toBe(true);
  }
});
