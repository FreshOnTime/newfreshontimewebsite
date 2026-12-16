import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {getPageConfig} from '@/lib/sitePages';
import {pageMetadata} from '@/lib/seo';
import {availableDrops} from '@/lib/freshDiscoveryQueries';
import {formatMakerDate,formatMakerPrice,makerItemPath,publicMakerWhere} from '@/lib/makers';
import {businessTypeLabel} from '@/lib/businessTypes';
import {MakerPhoto} from '@/components/makers/MakerPhoto';
import prisma from '@/lib/prisma';
import styles from './editorial-home.module.css';

export const dynamic='force-dynamic';
export async function generateMetadata(){
 const config=await getPageConfig('home');
 return pageMetadata({path:'/',title:config.seoTitle,description:config.seoDescription});
}
export default async function Home(){
 const [config,drops,makers]=await Promise.all([
  getPageConfig('home'),
  availableDrops(new Date(),true,3).catch(error=>{console.error('Homepage drops unavailable',error);return null;}),
  prisma.supplier.findMany({
   where:{...publicMakerWhere,businessType:{in:['maker','bakery','food_brand','caterer','cafe','farm','gift_creator']}},
   take:6,orderBy:[{makerHomepageFeatured:'desc'},{createdAt:'desc'},{id:'asc'}],
   select:{id:true,name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true,businessCover:true,businessLogo:true,makerItems:{where:{published:true,moderationBlocked:false,image:{not:null}},orderBy:[{name:'asc'},{id:'asc'}],take:1,select:{image:true}}}
  }).catch(error=>{console.error('Homepage makers unavailable',error);return [];})
 ]);
 const section=(id:string)=>config.sections.find(s=>s.id===id&&s.enabled);
 const dropSection=section('weekendDrops');
 const makerSection=section('newBusinesses');
 return <div className={styles.home}>
  <div className={styles.shell}>
   <section className={styles.hero} aria-labelledby="home-headline">
    <div className={styles.heroCopy}>
     <p className={styles.meta}>Sri Lanka / Independent food makers</p>
     <h1 id="home-headline">Good food.<br/>Made with care.</h1>
     <p>Discover small-batch makers, weekend releases and thoughtful food gifts. Find something special or request a quotation directly from a maker.</p>
     <div className={styles.actions}>
      <Link className={styles.button} href="/drops">Explore weekend drops <ArrowUpRight size={18} aria-hidden="true"/></Link>
      <Link className={styles.link} href="/requests/guest">Request a custom quote <ArrowUpRight size={16} aria-hidden="true"/></Link>
     </div>
    </div>
    <figure className={styles.heroFigure}>
     <div className={styles.heroPhoto}><Image src="/images/editorial/hands-at-work.webp" alt="Hands kneading dough beside a bowl" fill priority sizes="(max-width: 760px) 100vw, 52vw"/></div>
     <figcaption className={styles.meta}>Fig. 01 / The craft behind good food · Editorial photograph</figcaption>
    </figure>
   </section>
   {dropSection&&<section className={styles.section} aria-labelledby="weekend-drops">
    <div className={styles.heading}><div><p className={styles.meta}>01 / Small-batch releases</p><h2 id="weekend-drops">Weekend drops</h2></div><Link className={styles.link} href="/drops">All upcoming batches <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    <p className={styles.intro}>Discover maker-reported batches with open enquiry windows. Confirm orders and availability with the maker.</p>
    {drops===null?<p role="status">Drop listings are temporarily unavailable. <Link className={styles.link} href="/drops">Try again</Link></p>:drops.length===0?<p>No open weekend batches are listed right now. <Link className={styles.link} href="/makers">Explore makers instead</Link></p>:<div className={styles.grid}>{drops.map(batch=><article className={styles.card} key={batch.id}>
     <Link href={makerItemPath(batch.item.supplier.makerHandle,batch.item.slug)} className={styles.photo}><MakerPhoto image={batch.item.image} name={batch.item.name}/></Link>
     <p className={styles.meta}>{batch.item.supplier.name}{batch.item.supplier.makerTown?' / '+batch.item.supplier.makerTown:''}</p>
     <h3>{batch.item.name}</h3>
     <p className={styles.price}>{formatMakerPrice(batch.price)}</p>
     <p>Ready {formatMakerDate(batch.readyAt)}<br/>Enquire by {formatMakerDate(batch.cutoff)}</p>
     <Link className={styles.link} href={makerItemPath(batch.item.supplier.makerHandle,batch.item.slug)}>View batch <ArrowUpRight size={16} aria-hidden="true"/></Link>
    </article>)}</div>}
   </section>}
   {makerSection&&<section className={styles.section} aria-labelledby="meet-makers">
    <div className={styles.heading}><div><p className={styles.meta}>02 / People behind the food</p><h2 id="meet-makers">Meet the makers</h2></div><Link className={styles.link} href="/makers">Explore makers <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    {makers.length===0?<p>Browse the maker directory to see available profiles.</p>:<div className={styles.grid}>{makers.map(maker=><article className={styles.card} key={maker.id}>
     <Link href={'/makers/'+maker.makerHandle} className={styles.photo}><MakerPhoto image={maker.businessCover||maker.businessLogo||maker.makerItems[0]?.image||null} name={maker.name}/></Link>
     <p className={styles.meta}>{businessTypeLabel(maker.businessType)}{maker.makerTown?' / '+maker.makerTown:''}</p>
     <h3>{maker.name}</h3>
     {maker.makerBio&&<p className="line-clamp-2">{maker.makerBio}</p>}
     <Link className={styles.link} href={'/makers/'+maker.makerHandle}>View maker <ArrowUpRight size={16} aria-hidden="true"/></Link>
    </article>)}</div>}
   </section>}
   <section className={styles.section} aria-labelledby="food-stories">
    <div className={styles.heading}><div><p className={styles.meta}>03 / Food culture</p><h2 id="food-stories">Read, taste, discover.</h2></div></div>
    <div className={styles.storyGrid}>
     <Link className={styles.story} href="/food-atlas"><div className={styles.storyPhoto}><Image src="/images/editorial/recipe-ingredients.webp" alt="Bowls of spices and ingredients on a table" fill sizes="(max-width: 760px) 100vw, 50vw"/></div><h3>The Sri Lankan Food Atlas</h3><span className={styles.link}>Explore the atlas <ArrowUpRight size={16} aria-hidden="true"/></span></Link>
     <Link className={styles.story} href="/food-map/colombo-breakfast-trail"><div className={styles.storyPhoto}><Image src="/images/editorial/restaurant-kitchen.webp" alt="Cooks preparing food in a kitchen" fill sizes="(max-width: 760px) 100vw, 50vw"/></div><h3>Colombo breakfast trail</h3><span className={styles.link}>Explore the trail <ArrowUpRight size={16} aria-hidden="true"/></span></Link>
    </div>
   </section>
   <section className={styles.gift} aria-labelledby="gift-title"><div><p className={styles.meta}>04 / Gifts &amp; occasions</p><h2 id="gift-title">Something thoughtful, made locally.</h2><p>Looking for custom cakes, food hampers or catering? Tell makers what you need and compare their replies before ordering.</p></div><div className={styles.actions}><Link className={styles.button} href="/requests/guest">Request a quote <ArrowUpRight size={18} aria-hidden="true"/></Link><Link className={styles.link} href="/gifting">Discover gift suppliers <ArrowUpRight size={16} aria-hidden="true"/></Link></div></section>
   {section('business')&&<section className={styles.merchant}><div><p className={styles.meta}>For food businesses</p><h2>Put your craft on FreshPick.</h2><p>Publish your products, share your profile and receive enquiries.</p></div><Link className={styles.button} href="/for-businesses">Explore Business Studio <ArrowUpRight size={16} aria-hidden="true"/></Link></section>}
  </div>
 </div>;
}
