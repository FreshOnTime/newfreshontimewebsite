export const groceryGuideSlugs=['fresh-groceries-sri-lanka','online-grocery-shopping-sri-lanka','fresh-vegetables-fruit-colombo','food-prices-sri-lanka','farms-local-food-producers-sri-lanka'] as const;
type Link={name:string;path:string};
const groceries:Link={name:'Grocery shops in Sri Lanka',path:'/explore/groceries'};
const produce:Link={name:'Fresh produce in Sri Lanka',path:'/explore/produce'};
const farms:Link={name:'Farms & growers',path:'/explore/farms'};
const colombo:Link={name:'Food discovery in Colombo',path:'/locations/colombo'};
const prices={name:'Central Bank — Daily Price Report',url:'https://www.cbsl.gov.lk/statistics/economic-indicators/price-report'};
const retail={name:'Department of Census and Statistics — Retail prices',url:'https://www.statistics.gov.lk/InflationAndPrices/StaticalInformation/RetailPrices'};
const weekly={name:'HARTI — Weekly Food Commodities Bulletin',url:'https://www.harti.gov.lk/weekly-price.php'};
export const groceryEditorial:Record<string,{related:Link[];sources:{name:string;url:string}[]}>={
 'fresh-groceries-sri-lanka':{related:[groceries,produce,farms],sources:[weekly,retail]},
 'online-grocery-shopping-sri-lanka':{related:[groceries,produce,colombo],sources:[{name:'Glomark — Official storefront',url:'https://glomark.lk/'},{name:'SPAR2U — Delivery information',url:'https://spar2u.lk/pages/delivery-information'},{name:'Celeste — Official website',url:'https://www.celeste.lk/'},{name:'OnlineKade — Official storefront',url:'https://onlinekade.lk/'}]},
 'fresh-vegetables-fruit-colombo':{related:[produce,groceries,colombo],sources:[prices,weekly]},
 'food-prices-sri-lanka':{related:[groceries,produce,farms],sources:[{name:'Central Bank — Historical report, 29 May 2026',url:'https://www.cbsl.gov.lk/sites/default/files/cbslweb_documents/statistics/pricerpt/price_report_20260529_e.pdf'},weekly,{name:'HARTI — Daily Food Commodities Bulletin',url:'https://www.harti.gov.lk/daily-price.php'},retail]},
 'farms-local-food-producers-sri-lanka':{related:[farms,produce,groceries],sources:[prices,retail]}
};
export const groceryDepartmentSlugs:Record<string,readonly string[]>={groceries:['fresh-groceries-sri-lanka','online-grocery-shopping-sri-lanka','food-prices-sri-lanka'],produce:['fresh-vegetables-fruit-colombo','food-prices-sri-lanka','farms-local-food-producers-sri-lanka'],farms:['farms-local-food-producers-sri-lanka','fresh-vegetables-fruit-colombo','food-prices-sri-lanka'],colombo:['fresh-vegetables-fruit-colombo','fresh-groceries-sri-lanka','food-prices-sri-lanka']};
