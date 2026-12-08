/* eslint-disable @typescript-eslint/no-require-imports -- standalone provider build entrypoint */
const {spawnSync}=require('node:child_process');
function runVercelBuild(env=process.env,run=spawnSync){
 const npm=process.platform==='win32'?'npm.cmd':'npm';
 const commands=env.VERCEL_ENV==='production'?[['run','check:production','--','--schema-only'],['run','build']]:[['run','build']];
 for(const args of commands){
  const result=run(npm,args,{env,stdio:'inherit'});
  if(result.error||result.status!==0){console.error('Build stopped: schema readiness or application build failed.');return result.status||1;}
 }
 return 0;
}
module.exports={runVercelBuild};
if(require.main===module)process.exitCode=runVercelBuild();
