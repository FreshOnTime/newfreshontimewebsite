/* eslint-disable @typescript-eslint/no-require-imports -- standalone build guard */
const fs=require('node:fs'),path=require('node:path');
function conflicts(routes){
 const map=new Map(),errors=[];
 for(const route of routes){
  const segments=route.split('/').filter(Boolean).filter(s=>!/^\(.*\)$/.test(s)&&!s.startsWith('@'));
  let prefix='';
  for(const s of segments){
   const dynamic=/^\[\[?((?:\.\.\.)?)([^\]]+)\]\]?$/.exec(s);
   if(dynamic){const key=prefix+'/'+(s.startsWith('[[')?'[[...]]':dynamic[1]?'[...]':'[]');
    const previous=map.get(key);if(previous&&previous.name!==dynamic[2])errors.push(previous.route+' conflicts with '+route+' at '+key);
    else map.set(key,{name:dynamic[2],route});
    prefix=key;
   }else prefix+='/'+s;
  }
 }
 return [...new Set(errors)];
}
function routesUnder(root){
 const routes=[];
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(entry.name.startsWith('_')||entry.name.startsWith('.'))continue;
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())walk(full);
  else if(/^(page|route)\.(js|jsx|ts|tsx)$/.test(entry.name))routes.push(path.relative(root,dir).split(path.sep).join('/'));
 }}
 walk(root);return routes;
}
module.exports={conflicts,routesUnder};
if(require.main===module){const errors=conflicts(routesUnder(path.join(__dirname,'..','app')));if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('No conflicting dynamic App Router segment names.');}
