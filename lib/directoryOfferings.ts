import type { DiscoveryMode } from './discovery';

type Intent = {
  mode: DiscoveryMode;
  articlesOnly: boolean;
  providersOnly: boolean;
  keyword: boolean;
  itemFilter: boolean;
  department: boolean;
};

export function shouldListOfferings(intent: Intent) {
  if (intent.articlesOnly || intent.providersOnly) return false;
  if (intent.mode === 'products' || intent.mode === 'gifting' || intent.itemFilter) return true;
  if (intent.mode === 'dining') return intent.keyword || intent.department;
  return intent.mode === 'all' && intent.keyword;
}
