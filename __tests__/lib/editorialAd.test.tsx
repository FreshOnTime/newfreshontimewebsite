import { renderToStaticMarkup } from 'react-dom/server';
import EditorialAd from '@/components/EditorialAd';

describe('editorial ad unit', () => {
  const original = process.env;
  beforeEach(() => {
    process.env = { ...original, NEXT_PUBLIC_ADSENSE_ENABLED: 'true',
      NEXT_PUBLIC_ADSENSE_CLIENT: 'ca-pub-1234567890123456',
      NEXT_PUBLIC_ADSENSE_EDITORIAL_SLOT: '1234567890' };
  });
  afterEach(() => { process.env = original; });

  it('renders nothing without explicit activation or valid IDs', () => {
    delete process.env.NEXT_PUBLIC_ADSENSE_ENABLED;
    expect(renderToStaticMarkup(<EditorialAd />)).toBe('');
    process.env.NEXT_PUBLIC_ADSENSE_ENABLED = 'true';
    process.env.NEXT_PUBLIC_ADSENSE_EDITORIAL_SLOT = 'invalid';
    expect(renderToStaticMarkup(<EditorialAd />)).toBe('');
  });

  it('renders one labelled manual placement when configured', () => {
    const html = renderToStaticMarkup(<EditorialAd />);
    expect(html).toContain('aria-label="Advertisement"');
    expect(html.match(/data-ad-slot="1234567890"/g)).toHaveLength(1);
  });
});
