import Link from 'next/link';
const retailers=[
 {name:'Cargills Online',url:'https://cargillsonline.com/Web',detail:'Check the available grocery basket and delivery options for your address.'},
 {name:'Celeste Daily',url:'https://www.celeste.lk/locations',detail:'Check the listed locations and available ordering channels.'},
 {name:'Glomark',url:'https://glomark.lk/',detail:'Check the current online assortment and checkout terms.'},
 {name:'OnlineKade',url:'https://onlinekade.lk/',detail:'Check the grocery assortment, delivery terms and final basket cost.'},
 {name:'SPAR2U',url:'https://spar2u.lk/pages/delivery-information',detail:'Check the published delivery coverage and conditions.'},
] as const;
const reports=[
 {name:'Central Bank of Sri Lanka',url:'https://www.cbsl.gov.lk/statistics/economic-indicators/price-report',detail:'Daily commodity-price observations for selected markets.'},
 {name:'HARTI',url:'https://www.harti.gov.lk/weekly-price.php',detail:'Weekly food commodity bulletins; check the market and price basis.'},
 {name:'Department of Census and Statistics',url:'https://www.statistics.gov.lk/InflationAndPrices/StaticalInformation/RetailPrices',detail:'Published retail-price statistics; check geographic coverage and date.'}
] as const;
export default function GrocerySources({topic}:{topic:string}){
 if(!['groceries','produce','farms'].includes(topic))return null;
 const retail=topic==='groceries',entries=retail?retailers:reports;
 return <section className="fp26-guide-section" aria-labelledby="grocery-source-heading"><p className="fp26-label">Independent editorial references</p><h2 id="grocery-source-heading">{retail?'Official online grocery options in Sri Lanka':'Official Sri Lankan food-price reports'}</h2><p className="fp26-meta">{retail?'Alphabetical examples of official retailer websites, not FreshPick business listings, endorsements or a price ranking. Confirm availability, delivery area and charges directly.':'Use the dated original reports for market-price context. These are not FreshPick prices or live retailer quotes; check the market, unit and wholesale or retail basis.'} Links reviewed 29 November 2026.</p><div className="fp26-resultgrid">{entries.map(item=><article key={item.url} className="fp26-index"><h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.name}</a></h3><p>{item.detail}</p><a href={item.url} target="_blank" rel="noopener noreferrer" className="fp26-textlink">Official source: {item.name}</a></article>)}</div><Link href="/guides" className="fp26-textlink">Explore more food buying guides</Link></section>;
}
