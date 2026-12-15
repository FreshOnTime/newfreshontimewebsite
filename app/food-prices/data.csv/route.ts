import {publishedPrices} from '@/lib/marketPriceQueries';
import {csvCell,dateOnly} from '@/lib/marketPrices';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 const rows=await publishedPrices(200,new URL(req.url).searchParams.get('commodity')||undefined);
 const body=['observed_on,commodity,variety,market,basis,unit,price_lkr,provider,report_date,source_url',...rows.map(r=>[dateOnly(r.observedOn),r.commodity,r.variety,r.market,r.basis,r.unit,r.priceLkr.toFixed(2),r.report.provider,dateOnly(r.report.reportDate),r.report.sourceUrl].map(csvCell).join(','))].join('\r\n')+'\r\n';
 return new Response(body,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="freshpick-reviewed-food-prices.csv"','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
