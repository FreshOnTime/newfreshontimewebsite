'use client';
import {useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {Utensils,Store,Coffee,Package,ArrowUpRight,Check,BookOpen,MapPin,ShoppingBasket,Sprout,Truck} from 'lucide-react';
import {businessTypeDetails,businessTypeLabels,selectableBusinessTypes,type BusinessType} from '@/lib/businessTypes';
import {businessGuides,guidePath} from '@/lib/businessGuides';
import {previewKey} from '@/lib/businessPreview';
import styles from './business.module.css';
const existingOptions=[{id:'restaurant',image:'/images/editorial/dining.webp',label:'Restaurant',icon:Utensils,heading:'Turn your restaurant into a destination.',features:['A searchable venue profile with your official contact channels','Publish menu items, descriptions, photos and prices','Share chef stories, menu announcements and articles']},{id:'cafe',image:'/images/editorial/tea.webp',label:'Café',icon:Coffee,heading:'Give people another reason to visit.',features:['Share your café location and profile','Showcase drinks, signature dishes and menu items','Publish behind-the-scenes stories and updates']},{id:'maker',image:'/images/editorial/sweet-plate.webp',label:'Homemade & artisan food',icon:Store,heading:'Bring your craft to a wider audience.',features:['Publish your products and a shareable profile','Share availability and direct enquiries','Tell customers the story behind your food']},{id:'bakery',image:'/images/editorial/fish-buns.webp',label:'Bakery',icon:Store,heading:'Showcase the things you bake.',features:['Share cakes, breads and pastries','List custom creations and seasonal batches','Publish stories and let customers contact you directly']},{id:'caterer',image:'/images/editorial/gathering.webp',label:'Catering services',icon:Utensils,heading:'Make your catering services easier to find.',features:['Publish your catering offerings and example menus','Describe your service area and specialities','Receive direct enquiries about events and group meals']},{id:'food_brand',image:'/images/home/market-pantry.webp',label:'Food brand',icon:Package,heading:'Make your products easier to discover.',features:['A business profile for your independent brand','Individual product listings with photos and details','Publish articles about ingredients, craft and new releases']},{id:'grocery',image:'/images/editorial/pantry.webp',label:'Grocery & speciality store',icon:ShoppingBasket,heading:'Make your shelves discoverable.',features:['Show your range of groceries and ingredients','Publish product photos and prices','Receive direct stock and collection enquiries']},{id:'farm',image:'/images/editorial/fruit.webp',label:'Farm & fresh produce',icon:Sprout,heading:'Connect shoppers with your harvest.',features:['Show seasonal produce and farm products','Share your location and collection options','Receive enquiries directly']},{id:'mobile_food',image:'/images/editorial/truck.webp',label:'Food truck & pop-up',icon:Truck,heading:'Help customers find your next stop.',features:['Publish your menu and contact details','Request FreshPick Live access for serving updates','Share upcoming pop-up plans and announcements']},{id:'other',image:'/images/editorial/egg-hopper.webp',label:'Other food business',icon:Store,heading:'Find your place on FreshPick.',features:['Create your own business page','Share products and prices','Connect directly with customers']}];
const options=[...existingOptions,...selectableBusinessTypes.filter(id=>!existingOptions.some(o=>o.id===id)).map(id=>({id,image:'/images/editorial/hands-at-work.webp',label:businessTypeLabels[id],icon:Store,heading:'Make your business discoverable.',features:['Create your own storefront','Publish your products and prices','Receive direct customer enquiries']}))];

/** Pick a type, see your listing take shape, then apply with that type, name and town. */
export default function BusinessExplorer(){
 const [active,setActive]=useState('restaurant'),[name,setName]=useState(''),[town,setTown]=useState('');
 const option=options.find(o=>o.id===active)!,type=option.id as BusinessType,details=businessTypeDetails[type];
 const guide=businessGuides.find(g=>g.type===type);
 // The application asks before it uses these. They stay in this tab and expire after 30 minutes.
 function carry(){
  try{
   if(name.trim())sessionStorage.setItem(previewKey,JSON.stringify({name:name.trim(),town:town.trim(),created:Date.now()}));
   else sessionStorage.removeItem(previewKey);
  }catch{/* Without storage the owner types them again. */}
 }
 return <section className={styles.explorer} aria-labelledby="business-explorer-title">
  <div className={styles.choose}>
   <h2 id="business-explorer-title">What do you run?</h2>
   <div className={styles.types} role="group" aria-label="Business type">
    {options.map(o=><button type="button" key={o.id} aria-pressed={active===o.id} onClick={()=>setActive(o.id)}>{businessTypeLabels[o.id as BusinessType]}</button>)}
   </div>
   <div className={styles.about}>
    <h3>{option.heading}</h3>
    <p>{details.description} Examples: {details.examples}.</p>
    <ul>{option.features.map(feature=><li key={feature}><Check size={18} aria-hidden="true"/>{feature}</li>)}</ul>
    <div className={styles.actions}>
     <Link className="fp26-action" href={'/join?type='+option.id} onClick={carry}>Create your business profile <ArrowUpRight size={17} aria-hidden="true"/></Link>
     {guide&&<Link className="fp26-textlink" href={guidePath(guide)}><BookOpen size={17} aria-hidden="true"/> {guide.label}: what to include</Link>}
    </div>
   </div>
  </div>
  <div className={styles.preview}>
   <div className={styles.fields}>
    <label>Business name<input value={name} maxLength={150} autoComplete="organization" placeholder="Your business" onChange={e=>setName(e.target.value)}/></label>
    <label>Town<input value={town} maxLength={100} autoComplete="address-level2" placeholder="Your town" onChange={e=>setTown(e.target.value)}/></label>
   </div>
   <div className={'fpl-card '+styles.card} role="group" aria-label="Preview of your listing">
    <div className="fpl-card-media"><Image key={option.image} className="fpl-photo" src={option.image} alt="" fill sizes="(max-width:899px) 100vw, 42vw"/></div>
    <div className="fpl-card-body">
     <p className="fp-listing-kind">{businessTypeLabels[type]}</p>
     <p className={styles.name}>{name.trim()||'Your business'}</p>
     <p className="fpl-card-location"><MapPin size={15} aria-hidden="true"/><span>{town.trim()||'Your town'}</span></p>
    </div>
   </div>
   <p className={styles.note}>A preview with a sample photo. Nothing is published yet.</p>
  </div>
 </section>;
}
