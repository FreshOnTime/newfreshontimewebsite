import {classifySitemapPath,verticalXml,sitemapIndexXml,verticals} from '@/lib/verticalSitemaps';
import {absoluteUrl} from '@/lib/config/site';
import {editorialArticle,dishDefinitionGraph} from '@/lib/editorialSearch';
describe('food knowledge search',()=>{
 it.each([['/food-atlas/lamprais','atlas'],['/guides/food-prices-sri-lanka','guides'],['/locations/colombo','locations'],['/makers/example/menu','businesses'],['/places/example','businesses'],['/','other'],['/food-atlas-extra','other']])('classifies %s exactly once',(path,group)=>expect(classifySitemapPath(path)).toBe(group));
 it('keeps real canonical URLs and dates in the correct vertical',()=>{
  const entries=[{url:absoluteUrl('/food-atlas/lamprais'),lastModified:new Date('2026-01-01T00:00:00Z')},{url:absoluteUrl('/guides/example')}];
  expect(verticalXml(entries,'atlas')).toContain(entries[0].url);
  expect(verticalXml(entries,'atlas')).toContain('2026-01-01T00:00:00.000Z');
  expect(verticalXml(entries,'atlas')).not.toContain(entries[1].url);
  for(const v of verticals)expect(sitemapIndexXml()).toContain(absoluteUrl('/sitemap-'+v+'.xml'));
 });
 it('links the visible definition to the published article without synthetic facts',()=>{
  const dish={path:'/food-atlas/example',name:'Example dish',description:'Published description',aliases:['Alternate name']};
  const graph=dishDefinitionGraph(editorialArticle({path:dish.path,title:dish.name,summary:dish.description}),dish);
  expect(graph['@graph'][0]).toMatchObject({about:{'@id':absoluteUrl(dish.path)+'#term'}});
  expect(graph['@graph'][1]).toMatchObject({'@type':'DefinedTerm',description:dish.description,alternateName:dish.aliases});
  expect(graph['@graph'][1]).not.toHaveProperty('offers');
 });
});
