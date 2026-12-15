export const FRESH_PAGE_SIZE=24;
export function parseFreshPage(value:string|string[]|undefined){
  if(typeof value!=='string'||!/^\d{1,4}$/.test(value))return 1;
  const page=Number(value);
  return page>=1&&page<=1000?page:1;
}
