'use client';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export default function AuthFrame({ children }: { children: ReactNode }) {
  const login = usePathname() === '/auth/login';
  return (
    <div className="fp-auth lux-auth account-form editorial-wrap fp-discovery-auth grid items-start gap-8 py-8 md:py-12 lg:grid-cols-[.95fr_1.05fr] lg:gap-12">
      <aside className="fp-auth-editorial overflow-hidden lg:sticky lg:top-24">
        <div className="relative h-44 sm:h-64 lg:h-[320px]">
          <Image
            src={login ? '/images/editorial/kottu.webp' : '/images/editorial/sweet-plate.webp'}
            alt={login ? 'Chicken kottu with curry gravy and lime' : 'Kokis, kalu dodol and kavum with tea'}
            fill
            priority
            sizes="(max-width:1023px) 90vw,45vw"
            className="object-cover"
          />
        </div>
        <div className="bg-brand-green-deep p-6 text-white lg:p-8">
          <p className="text-xs uppercase tracking-widest text-[#d3efa8]">FreshPick · Sri Lanka</p>
          <h2 className="mt-3 text-4xl font-normal">Find your next favourite.</h2>
          <p className="mt-3 text-base leading-6">
            Explore Sri Lankan dishes, check menus and contact local restaurants, cafés and home bakers directly.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-5 text-sm font-semibold text-[#d3efa8]">
            <Link
              className="inline-flex items-center gap-1 min-h-11 underline underline-offset-4"
              href="/discover"
            >
              Explore food <ArrowUpRight size={16} aria-hidden />
            </Link>
            <Link
              className="inline-flex items-center gap-1 min-h-11 underline underline-offset-4"
              href="/for-businesses"
            >
              List your business <ArrowUpRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </aside>
      <div className="fp-auth-fields min-w-0">{children}</div>
    </div>
  );
}
