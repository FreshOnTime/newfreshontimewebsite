import {correctionHref, listingPath, withoutFilter} from '@/lib/listingFeedback';

it.each(['/makers/cafe','/makers/cafe/menu','/makers/cafe/items/cake-2'])('retains the exact listing %s', path => {
  const params = new URL(correctionHref(path),'https://freshpick.lk').searchParams;
  expect(listingPath(params.get('listing'))).toBe(path);
  expect(params.get('type')).toBe('issue');
});

it.each(['//external.test','/makers/../admin','/makers/a?email=private','/makers/a%2Fadmin','/makers/a\n'])('ignores unrelated paths', value => {
  expect(listingPath(value)).toBeNull();
});

it('removes a town and resets pagination without losing other criteria',()=>{
  expect(withoutFilter('/discover?q=tea+%26+cake&area=Kandy&page=3&type=bakery','area'))
    .toBe('/discover?q=tea+%26+cake&type=bakery#discovery-results');
  expect(withoutFilter('/discover?kind=Food','kind')).toBe('/discover#discovery-results');
});
