/** URL part for a journal article. Empty when the text has no Latin letters or digits, as with a Sinhala or Tamil title. */
export function blogSlug(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 240).replace(/-$/, '');
}
