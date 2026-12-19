// Only carry public FreshPick listing paths into the support inbox.
export function listingPath(value: string | null) {
  return value && value.length <= 350 && /^\/makers\/[a-z0-9_-]+(?:\/(?:menu|items\/[a-z0-9_-]+))?$/i.test(value)
    ? value : null;
}

export function correctionHref(path: string) {
  return '/contact?' + new URLSearchParams({ source: 'support', type: 'issue', listing: path });
}

export function withoutFilter(url: string, key: string) {
  const [path, search] = url.split('?');
  const params = new URLSearchParams(search);
  params.delete(key);
  params.delete('page');
  return path + (params.size ? '?' + params : '') + '#discovery-results';
}
