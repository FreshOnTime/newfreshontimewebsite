import {priceReportSchema,reportFingerprint,seriesKey,priceChange,csvCell} from '@/lib/marketPrices';
const row={observedOn:'2026-05-28',market:'Example market',commodity:'Rice',variety:'Nadu',unit:'kg',basis:'retail',priceLkr:'220.00'};
const report={provider:'CBSL',sourceUrl:'https://www.cbsl.gov.lk/example.pdf',reportDate:'2026-05-29',observations:[row]};
describe('market price ingestion',()=>{
 it('normalizes prices and series labels',()=>{const r=priceReportSchema.parse(report);expect(r.observations[0].commodity).toBe('rice');expect(r.observations[0].priceLkr).toBe('220.00');});
 it('rejects spoofed sources, invalid dates, future observations, negative prices and duplicates',()=>{
  for(const r of [{...report,sourceUrl:'https://cbsl.gov.lk.evil.test/report'},{...report,reportDate:'2026-02-30'},{...report,observations:[{...row,observedOn:'2026-05-30'}]},{...report,observations:[{...row,priceLkr:'-1'}]},{...report,observations:[row,{...row,commodity:' rice '}]}])expect(priceReportSchema.safeParse(r).success).toBe(false);
 });
 it('fingerprints a report independent of row order, while preserving different observations',()=>{
  const two=[row,{...row,variety:'Samba'}];
  expect(reportFingerprint(priceReportSchema.parse({...report,observations:two}))).toBe(reportFingerprint(priceReportSchema.parse({...report,observations:[...two].reverse()})));
  expect(seriesKey(row)).not.toBe(seriesKey({...row,basis:'wholesale'}));
 });
 it('computes relative change and neutralizes spreadsheet formulas',()=>{expect(priceChange(200,220)).toBe(10);expect(priceChange(0,220)).toBeNull();expect(csvCell('=1+1')).toBe('"\'=1+1"');});
});
