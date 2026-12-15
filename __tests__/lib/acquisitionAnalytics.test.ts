import { trackAcquisition } from '@/lib/acquisitionAnalytics';

const gtag = jest.fn();

function installGtag(value: unknown) {
  Object.defineProperty(globalThis, 'window', { value: { gtag: value }, configurable: true });
}

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
  jest.clearAllMocks();
});

it('does nothing when the analytics integration is absent', () => {
  expect(() => trackAcquisition('discovery_search')).not.toThrow();
});

it('sends only the prefixed event name to the existing integration', () => {
  installGtag(gtag);
  trackAcquisition('business_application_submitted');
  expect(gtag).toHaveBeenCalledTimes(1);
  expect(gtag).toHaveBeenCalledWith('event', 'freshpick_business_application_submitted');
});

it('never lets an analytics failure break the user journey', () => {
  installGtag(() => {
    throw new Error('analytics blocked');
  });
  expect(() => trackAcquisition('menu_import_completed')).not.toThrow();
});
