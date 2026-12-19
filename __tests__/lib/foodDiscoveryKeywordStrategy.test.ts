import {pageDefaults,pageKeys,validatePageConfig} from '@/lib/sitePageConfig';
import {pageMetadata} from '@/lib/seo';

it('keeps all keyword-mapped CMS defaults valid',()=>{
 for(const key of pageKeys)expect(validatePageConfig(key,pageDefaults[key])).not.toBeNull();
});
it('uses distinct intent titles and truthful homepage positioning',()=>{
 const titles=pageKeys.map(key=>pageDefaults[key].seoTitle.toLowerCase());
 expect(new Set(titles).size).toBe(titles.length);
 expect(pageDefaults.home.seoTitle).toMatch(/food & groceries/i);
 expect(pageDefaults.home.seoDescription).toMatch(/local products/i);
 expect(pageDefaults.home.seoDescription).toMatch(/contact businesses directly/i);
 expect(pageMetadata({title:pageDefaults.home.seoTitle,description:pageDefaults.home.seoDescription,path:'/'}).title).toEqual({absolute:pageDefaults.home.seoTitle});
});
