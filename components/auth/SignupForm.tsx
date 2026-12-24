import { accountLink } from '@/lib/authNavigation';
import Link from 'next/link';
import { ArrowUpRight, Bookmark, Store } from 'lucide-react';

const accounts = [
  {
    title: 'Member account',
    description: 'Save places for later, follow food businesses and sync private notes in your Food Passport.',
    href: '/auth/signup/customer',
    icon: Bookmark,
    action: 'Create a member account',
  },
  {
    title: 'Business page',
    description:
      'Apply for a listing. Once approved, publish menus, products and stories so customers can find and contact you.',
    href: '/join',
    icon: Store,
    action: 'List your business for free',
  },
];
export function SignupForm({ requestedDestination }: { requestedDestination?: string }) {
  return (
    <section className="mx-auto w-full max-w-[560px] py-4 xl:py-8" aria-labelledby="account-title">
      <p className="text-xs font-bold text-brand-green">Join FreshPick</p>
      <h1 id="account-title" className="mt-3 font-serif text-4xl font-normal leading-tight text-foreground">
        How will you use FreshPick?
      </h1>
      <div className="mt-6 space-y-3">
        {accounts.map(({ title, description, href, icon: Icon, action }) => (
          <Link
            key={href}
            href={accountLink(href, requestedDestination)}
            className="group block rounded-2xl border border-fp-line bg-fp-mint p-5 text-fp-charcoal transition-colors hover:border-fp-green-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fp-green-ink"
          >
            <div className="flex items-center gap-3">
              <Icon size={20} aria-hidden />
              <h2 className="font-serif text-2xl font-normal">{title}</h2>
            </div>
            <p className="mt-2 text-sm leading-6">{description}</p>
            <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">
              {action}
              <ArrowUpRight size={16} aria-hidden />
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-5 text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          href={accountLink('/auth/login', requestedDestination)}
          className="font-semibold text-brand-green underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </section>
  );
}
