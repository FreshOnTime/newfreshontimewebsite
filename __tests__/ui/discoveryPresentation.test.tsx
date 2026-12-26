import { renderToStaticMarkup } from 'react-dom/server';
import { BusinessCard } from '@/components/discovery/BusinessCard';
import HomeCover from '@/components/discovery/HomeCover';
jest.mock('@/components/discovery/HomeCover.module.css', () => ({}));

const business = {
  makerHandle: 'meals-on-vehicles', name: 'Meals on Wheels', businessType: 'mobile_food',
  makerTown: null, makerBio: null, businessLogo: null, businessCover: null,
};
const photo = 'https://example.com/dhal.jpg';

it('shows the Meals on Wheels name without using a menu image, cover or logo', () => {
  for (const profile of [business, {...business, businessCover: photo, businessLogo: photo}]) {
    const html = renderToStaticMarkup(<BusinessCard business={profile} fallback={photo} />);
    expect(html).toContain('class="fp-listing-placeholder">Meals on Wheels</span>');
    expect(html).toContain('href="/makers/meals-on-vehicles"');
    expect(html).not.toContain('<img');
    expect(html).not.toContain(photo);
  }
});

it('retains images for other mobile vendors', () => {
  const other = {...business, makerHandle:'another-truck', name:'Another Truck'};
  expect(renderToStaticMarkup(<BusinessCard business={other} fallback={photo}/>)).toContain(photo);
});

it('renders English search controls with no language selector', () => {
  const html = renderToStaticMarkup(<HomeCover title="Home" description="" eyebrow="" pathsEnabled />);
  expect(html).toContain('Search products or businesses');
  expect(html).not.toMatch(/සිංහල|தமிழ்|English|freshpick-language/);
});
