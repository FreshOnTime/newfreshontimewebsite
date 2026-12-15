export const discoveryPreferenceKey='freshpick:discovery-preferences:v1';
export const discoveryScopes=['','dining','makers','products','gifting','guides','live'] as const;
export type DiscoveryPreference={scope:typeof discoveryScopes[number];area:string};
export const defaultDiscoveryPreference:DiscoveryPreference={scope:'',area:''};
export function normalizeDiscoveryPreference(value:unknown):DiscoveryPreference{
 if(!value||typeof value!=='object')return {...defaultDiscoveryPreference};
 const {scope,area}=value as {scope?:unknown;area?:unknown};
 return {scope:discoveryScopes.find(s=>s===scope)??'',area:typeof area==='string'?area.trim().slice(0,100):''};
}
export function discoveryPreferencePath(value:unknown){
 const {scope,area}=normalizeDiscoveryPreference(value),params=new URLSearchParams();
 if(scope)params.set('scope',scope);if(area)params.set('area',area);
 return '/discover'+(params.size?'?'+params.toString():'');
}
