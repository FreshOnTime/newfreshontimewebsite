import {filters,overpassQuery,parsePlace,freshPlaces} from '@/lib/mapImport';

const f=filters.parse({radius:10,groups:['Cafés','Bakeries']});
const cafe={type:'node',id:72,tags:{name:'The Nook',amenity:'cafe','addr:city':'Colombo 07',phone:'private'}};
const row={key:'osm-node-72',name:'The Nook',area:'Colombo 07',group:'Cafés' as const};

it('restricts live search to Western Province, optionally within a Colombo radius',()=>{
  expect(overpassQuery(f)).toContain('["ISO3166-2"="LK-1"]');
  expect(overpassQuery(f)).toContain('(area.west)(around:10000,');
  expect(overpassQuery({...f,radius:0})).not.toContain('around:');
  expect(parsePlace(cafe,'osm',f)).toEqual(row);
  expect(parsePlace({...cafe,tags:{...cafe.tags,access:'private'}},'osm',f)).toBeNull();
  expect(parsePlace(cafe,'osm',{...f,groups:['Bakeries']})).toBeNull();
});
it('matches city variants, source IDs and opt-outs across both sources',()=>{
  expect(freshPlaces([row],[{name:'Nook',area:'Colombo 7'}])).toEqual([]);
  expect(freshPlaces([row],[{name:'Other',area:'Other',seedKey:row.key}])).toEqual([]);
  expect(freshPlaces([row],[{name:'Nook',area:'Elsewhere',ownerResponse:'declined'}])).toEqual([]);
  expect(freshPlaces([row,row],[])).toEqual([row]);
});
it('requires supported regional Overture points',()=>{
  const point=(region:string,lon:number,dataset='meta')=>parsePlace({id:'test',geometry:{type:'Point',coordinates:[lon,6.93]},
    properties:{names:{primary:'Test cafe'},sources:[{dataset}],basic_category:'cafe',addresses:[{country:'LK',region,locality:'Colombo'}]}},'overture',f);
  expect(point('Western',79.86)).toBeTruthy();
  expect(point('Central',79.86)).toBeNull();
  expect(point('Western',80.3)).toBeNull();
  expect(point('Western',79.86,'unknown')).toBeNull();
});
