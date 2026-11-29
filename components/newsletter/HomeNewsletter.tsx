import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import NewsletterSignup from './NewsletterSignup';

export default function HomeNewsletter({title,intro}:{title:string;intro?:string}){
 return <section className="fp-home-newsletter" data-home-section="newsletter" aria-labelledby="home-newsletter-title">
  <div className="min-w-0">
   <p className="fp-newsletter-kicker">The Good Food Edit / Weekly newsletter</p>
   <h2 id="home-newsletter-title">{title}</h2>
   <p className="fp-newsletter-copy">{intro||'Discover Sri Lankan food, independent businesses, local flavours and stories worth reading. A little more to explore, delivered to your inbox each week.'}</p>
   <Link href="/newsletter" className="fp-newsletter-detail">About the newsletter <ArrowUpRight size={15} aria-hidden="true"/></Link>
  </div>
  <div className="fp-newsletter-form">
   <p className="mb-4 text-sm font-medium">Free to join. No account needed.</p>
   <NewsletterSignup source="homepage"/>
  </div>
 </section>;
}
