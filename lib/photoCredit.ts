/**
 * Product descriptions can carry a Creative Commons photo credit as plain text.
 * Split it out so pages show a short, linked credit instead of raw addresses.
 * Only creativecommons.org and Wikimedia Commons links are recognised.
 */
export type PhotoCredit = { author: string; license: string; licenseUrl: string; sourceUrl: string };

const CREDIT = /\s*(?:Illustrative|Reference) photo:\s*([^,\n]{1,80}),\s*(CC BY(?:-SA)? [1-4]\.[05])\s*\((https:\/\/creativecommons\.org\/licenses\/[a-z-]{2,12}\/[1-4]\.[05]\/?)\)\s*;\s*(?:source:\s*)?(https:\/\/commons\.wikimedia\.org\/wiki\/File:[^\s<>"']{1,300})/i;

export function splitPhotoCredit(description: string): { text: string; credit?: PhotoCredit } {
  const match = CREDIT.exec(description);
  if (!match) return { text: description };
  const [found, author, license, licenseUrl, source] = match;
  return {
    text: (description.slice(0, match.index) + description.slice(match.index + found.length)).trim(),
    credit: { author: author.trim(), license, licenseUrl, sourceUrl: source.replace(/[.,;]+$/, '') },
  };
}

export const photoCreditLabel = (credit: PhotoCredit) => `Photo: ${credit.author} · ${credit.license}`;
