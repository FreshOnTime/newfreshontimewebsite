'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { languageCookie, languages, type Language } from '@/lib/discoveryLanguage';

export default function LanguagePicker({lang}: {lang: Language}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return <nav className="my-3 flex flex-wrap items-center gap-1 print:hidden" aria-label="Search language" aria-busy={pending}>
    {Object.entries(languages).map(([key,label])=>
      <button type="button" key={key} lang={key} aria-pressed={lang===key} disabled={pending}
        className="min-h-11 rounded-full px-4 text-sm font-medium hover:underline aria-pressed:bg-brand-green aria-pressed:text-white"
        onClick={()=>{
          document.cookie = languageCookie+'='+key+'; Path=/; Max-Age=31536000; SameSite=Lax';
          start(()=>router.refresh());
        }}>{label}</button>
    )}
  </nav>;
}
