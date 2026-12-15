const OFFSET=19800000;
const DAY=86400000;
export function localWeek(now=new Date()){
 const local=new Date(now.getTime()+OFFSET);
 const midnight=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())-OFFSET;
 const monday=midnight-((local.getUTCDay()+6)%7)*DAY;
 return {start:new Date(monday),saturday:new Date(monday+5*DAY),end:new Date(monday+7*DAY),index:Math.floor((monday-Date.UTC(1970,0,5)+OFFSET)/(7*DAY))};
}
export function weekendWindow(now=new Date()){
 const week=localWeek(now);return {start:new Date(Math.max(week.saturday.getTime(),now.getTime())),end:week.end};
}
export function weeklyIndex(index:number,count:number){return count>0?((index%count)+count)%count:0;}
export function localMonth(now=new Date()){return new Date(now.getTime()+OFFSET).getUTCMonth()+1;}
export function monthInput(input:unknown,now=new Date()){return typeof input==='string'&&/^(?:[1-9]|1[012])$/.test(input)?Number(input):localMonth(now);}
export const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'] as const;
export const produceWindows=[
 {name:'Mango',months:[10,11,12,1],region:'Dry zone',detail:'Typical regional peak; ask about variety and ripeness.',source:'https://www.ft.lk/agriculture/Seasonal-swings-in-Sri-Lanka-s-mango-market-Balancing-act-with-economic-insights/31-764032',sourceName:'IPS research commentary, Daily FT',term:'mango'},
 {name:'Mango',months:[4,5,6,7],region:'Wet and intermediate zones',detail:'Typical regional peak; harvest timing varies by cultivar.',source:'https://www.ft.lk/agriculture/Seasonal-swings-in-Sri-Lanka-s-mango-market-Balancing-act-with-economic-insights/31-764032',sourceName:'IPS research commentary, Daily FT',term:'mango'},
 {name:'Rambutan',months:[6,7,8],region:'Wet south-west',detail:'Common seasonal market window; not guaranteed supply.',source:'https://www.bgdpl.lk/our-products',sourceName:'Balangoda Plantations',term:'rambutan'}
] as const;
export const gardenCrops=[
 {name:'Capsicum',months:[4,5],label:'Yala planting window',region:'Check suitability for your growing zone',source:'https://doa.gov.lk/hordi-crop-capsicum/'},
 {name:'Ela batu',months:[11,12],label:'Maha planting window',region:'Suitable zones vary with local conditions',source:'https://doa.gov.lk/hordi-crop-ela-batu/'},
 {name:'Ela batu',months:[4,5],label:'Yala planting window',region:'Suitable zones vary with local conditions',source:'https://doa.gov.lk/hordi-crop-ela-batu/'}
] as const;
