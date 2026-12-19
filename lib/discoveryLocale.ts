import { cookies } from 'next/headers';
import { languageCookie, languageOf, translate } from './discoveryLanguage';

export async function discoveryLocale() {
  const lang = languageOf((await cookies()).get(languageCookie)?.value);
  return {lang, t: (label: string) => translate(lang, label)};
}
