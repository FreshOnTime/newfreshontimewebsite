'use client';

import { translate, type Language } from '@/lib/discoveryLanguage';
import {useEffect, useRef} from 'react';
import {Search, MapPin, ArrowRight} from 'lucide-react';
import {discoveryPreferenceKey, normalizeDiscoveryPreference} from '@/lib/discoveryPreferences';
import AreaSuggestions from './AreaSuggestions';
import styles from './HomeCover.module.css';

export default function ExploreSearch({lang='en'}:{lang?:Language}) {
  const t=(label:string)=>translate(lang,label);
  const town = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = town.current;
    if (!input) return;
    function restore() {
      if (!input || document.activeElement === input) return;
      try {
        const raw = localStorage.getItem(discoveryPreferenceKey);
        input.value = raw ? normalizeDiscoveryPreference(JSON.parse(raw)).area : '';
      } catch { /* The search also works without browser storage. */ }
    }
    if (!input.value) restore();
    window.addEventListener('freshpick:preferences-cleared', restore);
    return () => window.removeEventListener('freshpick:preferences-cleared', restore);
  }, []);

  return <div className="fp-explore-search">
    <form lang={lang} action="/discover" role="search" className={styles.search}>
      <label htmlFor="home-discover" className="sr-only">{t("Find businesses, products or stories")}</label>
      <Search size={21} aria-hidden="true" className="fp-home-search-icon"/>
      <input id="home-discover" name="q" maxLength={100} placeholder={t("Search products or businesses")}/>
      <label htmlFor="home-area" className="sr-only">{t("Town or area")}</label>
      <div className={styles.area}>
        <MapPin size={18} aria-hidden="true"/>
        <input ref={town} id="home-area" name="area" list="home-area-options" autoComplete="off"
          maxLength={100} placeholder={t("All towns")} onFocus={event => event.currentTarget.select()}/>
        <AreaSuggestions id="home-area-options"/>
      </div>
      <button type="submit" aria-label={t("Search FreshPick")}>
        <span className="fp-mobile-search-label">{t("Search")}</span><ArrowRight size={20} aria-hidden="true"/>
      </button>
    </form>
  </div>;
}
