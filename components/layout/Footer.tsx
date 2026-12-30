import FooterInvitation from "@/components/newsletter/FooterInvitation";
import Link from "next/link";
import NewsletterSignup from "@/components/newsletter/NewsletterSignup";
import { founderNames } from "@/lib/founders";
import Wordmark from "@/components/brand/Wordmark";
import { SOCIAL_LINKS, SUPPORT_EMAIL } from "@/lib/config/site";
import { SOCIAL_LABELS,type SocialPlatform } from "@/lib/socialProfiles";

const groups = [
  { title: 'Explore', links: [['Explore','/discover'],['Explore by country','/countries'],['Food departments','/explore'],['Food in Colombo','/locations/colombo'],['Food & brands','/makers'],['Dining','/eat-drink'],['Coffee shops','/explore/coffee-cafes'],['FreshPick feed','/food-feed'],['Ask FreshPick','/ask-freshpick'],['FreshPick Live','/live'],['Food Atlas','/food-atlas'],['Food traditions','/traditions'],['Food guides','/guides'],['Food events & experiences','/experiences'],['Products','/food-products'],['Fresh this week','/fresh'],['Seasonal collections','/seasonal'],['Upcoming drops','/drops'],['Wholesale trade','/trade'],['Food requests','/requests'],['Groceries','/explore/groceries'],['Journal','/stories']] },
  { title: 'FreshPick', links: [['About FreshPick','/about'],['Editorial policy','/editorial-policy'],['How it works','/how-it-works'],['Editorial archive','/blog'],['Newsletter','/newsletter']] },
  { title: 'For businesses', links: [['For businesses','/for-businesses'],['List your business','/join'],['Business studio','/dashboard'],['Listing corrections','/contact']] },
  { title: 'Here to help', links: [['Help','/help'],['Account','/profile'],['Contact','/contact']] },
];
export function Footer() {
  const socials=(Object.keys(SOCIAL_LINKS) as SocialPlatform[]).filter(platform=>Boolean(SOCIAL_LINKS[platform]));
  return (
    <footer className="heritage-footer mt-8 bg-brand-green-deep text-white">
      <div className="editorial-wrap">
        <FooterInvitation><section className="grid gap-6 border-b border-white/20 py-10 md:grid-cols-2 md:items-center"><div><p className="text-[15px] font-semibold text-fp-leaf">The Good Food Edit</p><h2 className="mt-2 text-3xl text-white">A little more to discover.</h2><p className="mt-3 max-w-md text-sm leading-6 text-white/90">A weekly selection of Sri Lankan food stories, local businesses and practical insights.</p><Link className="mt-3 inline-block text-sm text-white underline underline-offset-4" href="/newsletter">Explore our newsletter</Link></div><NewsletterSignup source="footer"/></section></FooterInvitation>
        <div className="grid gap-8 py-10 lg:grid-cols-[1fr_3fr] md:py-12">
          <div><p className="max-w-xs text-base leading-7 text-white/85">An independent food discovery platform, starting in Sri Lanka.</p><p className="mt-1 max-w-xs text-sm leading-6 text-white/85">Discover food and connect directly with the business.</p><a href={`mailto:${SUPPORT_EMAIL}`} className="mt-3 inline-flex min-h-11 max-w-full items-center break-all text-sm text-white underline underline-offset-4">{SUPPORT_EMAIL}</a></div>
          <h2 className="sr-only">Site links</h2>
          <div className="fp-footer-links grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-5">{groups.map(group => <nav key={group.title} aria-label={`Footer ${group.title}`} className={group.title==='Explore'?'col-span-2':undefined}><h3 className="mb-4">{group.title}</h3><ul className={group.title==='Explore'?'fp-footer-explore-list':undefined}>{group.links.map(([name,href]) => <li key={href}><Link href={href} className="inline-flex min-h-10 items-center text-[13px] font-normal leading-6 text-white/90 hover:underline underline-offset-4">{name}</Link></li>)}</ul></nav>)}</div>
        </div>
        <Link href="/" aria-label="FreshPick home" className="fp-footer-mark"><Wordmark/></Link>
        <div className="flex flex-col justify-between gap-5 border-t border-white/20 py-6 text-[13px] text-white/85 md:flex-row"><p>© {new Date().getFullYear()} FreshPick. Created by <Link href="/about#founders" className="underline underline-offset-4 hover:text-white">{founderNames}</Link></p><nav aria-label="Policies" className="flex flex-wrap gap-x-5 gap-y-3">{[['Privacy','/privacy'],['Terms','/terms'],['Cookies','/cookies'],['Site map','/site-map']].map(([label,href]) => <Link key={href} href={href} className="transition-colors hover:text-white">{label}</Link>)}</nav>{socials.length>0&&<nav aria-label="Follow FreshPick" className="flex flex-wrap items-center gap-x-4 gap-y-2">{socials.map(platform=><a key={platform} href={SOCIAL_LINKS[platform]} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:underline underline-offset-4">{SOCIAL_LABELS[platform]}</a>)}</nav>}</div>
      </div>
    </footer>
  );
}
