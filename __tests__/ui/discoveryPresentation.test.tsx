import { renderToStaticMarkup } from 'react-dom/server';
import { BusinessCard } from '@/components/discovery/BusinessCard';
import HomeCover from '@/components/discovery/HomeCover';
jest.mock('@/components/discovery/HomeCover.module.css', () => ({}));

const business = {
  makerHandle: 'meals-on-vehicles', name: 'Meals on Wheels', businessType: 'mobile_food',
  makerTown: null, makerBio: null, businessLogo: null, businessCover: null,
};
const photo = 'https://example.com/dhal.jpg';

it('shows a food photo on a business card when one is available', () => {
  const html = renderToStaticMarkup(<BusinessCard business={business} fallback={photo} />);
  expect(html).toContain('href="/makers/meals-on-vehicles"');
  expect(html).toContain(photo);
});

it('falls back to the business initial when there is no photo', () => {
  const html = renderToStaticMarkup(<BusinessCard business={business} />);
  expect(html).toContain('<span aria-hidden="true">M</span>');
  expect(html).not.toContain('<img');
});

it('renders English search controls with no language selector', () => {
  const html = renderToStaticMarkup(<HomeCover title="Home" description="" eyebrow="" pathsEnabled />);
  expect(html).toContain('Search products or businesses');
  expect(html).not.toMatch(/සිංහල|தமிழ்|English|freshpick-language/);
});
