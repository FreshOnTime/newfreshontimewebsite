import Link from 'next/link';
import {privateMetadata} from '@/lib/seo';
import {PassportList} from '@/components/discovery/FoodPassport';
export const metadata={...privateMetadata,title:'Your Food Passport'};
export default function Page(){return <div className="fp26-shell py-8 space-y-6"><header className="rounded-3xl bg-[#191c19] p-6 text-[#f5f8f0] sm:p-10"><p className="text-sm font-semibold text-[#a9db76]">Your FreshPick</p><h1 className="mt-3 font-heading text-4xl sm:text-6xl">Food Passport</h1><p className="mt-4 text-[#c7d3c2]">Remember dishes, food businesses and offerings you have tried. Keep personal tasting notes and build your food journey. Your passport is stored on this browser, separately for each signed-in account or guest. It does not sync between devices.</p></header><PassportList/><Link href="/saved" className="underline">See saved picks to try next</Link><Link href="/food-atlas" className="ml-4 underline">Explore dishes</Link></div>;}
