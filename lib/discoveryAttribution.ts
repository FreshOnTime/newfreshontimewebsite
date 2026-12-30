export const sources = ['Google organic', 'Paid', 'Facebook', 'Instagram', 'WhatsApp', 'Other search', 'Other referral', 'Campaign', 'Direct / unknown'] as const;

export function classifySource(url: URL, referrer: string) {
  const query = url.searchParams;
  const medium = query.get('utm_medium')?.toLowerCase();
  const campaign = query.get('utm_source')?.toLowerCase();
  if (['gclid', 'gbraid', 'wbraid', 'msclkid'].some(key => query.has(key)) ||
      /^(paid.*|cpc|ppc|cpm|display)$/.test(medium || '')) return 'Paid';
  let host = '';
  try {
    const from = new URL(referrer);
    if (from.origin !== url.origin) host = from.hostname;
  } catch { /* Missing or suppressed referrer. */ }
  const source = campaign || host;
  if (/^(google|(?:www\.)?google\.(com|lk|co\.uk|co\.in|com\.au))$/.test(source) &&
      (!medium || medium === 'organic')) return 'Google organic';
  if (/(^|\.)(facebook\.com|fb|facebook)$/.test(source)) return 'Facebook';
  if (/(^|\.)(instagram\.com|ig|instagram)$/.test(source)) return 'Instagram';
  if (/(^|\.)(wa\.me|whatsapp\.com|whatsapp)$/.test(source)) return 'WhatsApp';
  if (/(^|\.)(bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(source)) return 'Other search';
  if (campaign || medium) return 'Campaign';
  return host ? 'Other referral' : 'Direct / unknown';
}

export function excludeTraffic(agent: string, user: {
  role: string; secondaryRoles?: string[] | null; supplierId?: string | null;
} | null, business?: string | null) {
  return /bot\b|spider|crawler|headlesschrome|lighthouse|facebookexternalhit|slurp|curl\/|wget\//i.test(agent)
    || user?.role === 'admin' || !!user?.secondaryRoles?.includes('admin')
    || (!!business && business === user?.supplierId);
}
