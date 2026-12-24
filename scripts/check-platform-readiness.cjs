/* eslint-disable @typescript-eslint/no-require-imports -- standalone read-only Node preflight */
require('dotenv').config({quiet:true});
const Module=require('module'),path=require('path'),fs=require('node:fs'),crypto=require('node:crypto'),resolve=Module._resolveFilename;
Module._resolveFilename=function(name,...args){return resolve.call(this,name.startsWith('@/')?path.join(__dirname,'..',name.slice(2)):name,...args);};
require('esbuild-register');
(async()=>{
 const checks={};
 const schemaOnly=process.argv.includes('--schema-only');
 const discoveryOnly=process.argv.includes('--discovery')||schemaOnly;
 checks.databaseConfigured=!!process.env.DATABASE_URL;
 if(!schemaOnly){
 if(!discoveryOnly){try{require('../lib/deliveryPolicy').deliveryPolicy();checks.deliveryPricing=true;}catch{checks.deliveryPricing=false;}}
 checks.databaseConfigured=!!process.env.DATABASE_URL;
 checks.signingSecret=(process.env.JWT_SECRET||'').length>=32;
 checks.newsletterSigningSecret=(process.env.NEWSLETTER_TOKEN_SECRET||process.env.JWT_SECRET||'').length>=32;
 try{const url=new URL(process.env.FRONTEND_URL||'');checks.siteUrl=url.protocol==='https:';}catch{checks.siteUrl=false;}
 checks.emailProvider=!!process.env.SENDGRID_API_KEY&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.SENDGRID_FROM_EMAIL||'');
 checks.productStorage=!!process.env.SUPABASE_URL&&!!(process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY);
 }
 if(schemaOnly||!process.argv.includes('--config-only')){
  const prisma=require('../lib/prisma').default;
  try{const migrations=await prisma.$queryRaw`SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations"`;checks.platformMigration=migrations.some(row=>row.migration_name==='20261003050000_platform_operations'&&row.finished_at&&!row.rolled_back_at);checks.notificationReadsMigration=migrations.some(row=>row.migration_name==='20261003180000_notification_reads'&&row.finished_at&&!row.rolled_back_at);if(discoveryOnly)checks.growthMigration=migrations.some(row=>row.migration_name==='20261201160000_growth_platform'&&row.finished_at&&!row.rolled_back_at);checks.noFailedMigrations=!migrations.some(row=>!row.finished_at&&!row.rolled_back_at);
   const migrationDir=path.join(__dirname,'..','prisma','migrations');
   const expected=fs.readdirSync(migrationDir,{withFileTypes:true}).filter(entry=>entry.isDirectory()&&fs.existsSync(path.join(migrationDir,entry.name,'migration.sql'))).map(entry=>entry.name).sort();
   const applied=new Set(migrations.filter(row=>row.finished_at&&!row.rolled_back_at).map(row=>row.migration_name));
   const pending=expected.filter(name=>!applied.has(name));
   checks.allRepositoryMigrationsApplied=expected.length>0&&pending.length===0;
   if(pending.length)console.error('Pending repository migrations:',pending.join(', '));
   const mismatches=expected.filter(name=>applied.has(name)&&!migrations.some(row=>row.migration_name===name&&row.finished_at&&!row.rolled_back_at&&row.checksum===crypto.createHash('sha256').update(fs.readFileSync(path.join(migrationDir,name,'migration.sql'))).digest('hex')));
   checks.migrationChecksumsMatch=mismatches.length===0;if(mismatches.length)console.error('Migration checksum mismatch:',mismatches.join(', '));
   const columns=await prisma.$queryRaw`SELECT table_name,column_name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name IN ('suppliers','maker_items','discovery_prospects','discovery_content','discovery_collections','business_request_leads')`;
   const present=new Set(columns.map(row=>row.table_name+'.'+row.column_name));
   const missing=['suppliers.publicMapLatitude','suppliers.publicMapLongitude','suppliers.offeringModel','maker_items.dietaryTags','maker_items.firstPublishedAt','discovery_prospects.canonicalSupplierId','discovery_content.publishedAt','discovery_collections.id','business_request_leads.requestId'].filter(name=>!present.has(name));
   checks.criticalSchemaPresent=missing.length===0;if(missing.length)console.error('Missing critical schema fields:',missing.join(', '));}
  catch{checks.platformMigration=false;checks.databaseRead=false;checks.allRepositoryMigrationsApplied=false;}
  finally{await prisma.$disconnect();}
 }
 console.log(JSON.stringify({...(schemaOnly?{mode:'schema'}:discoveryOnly?{mode:'discovery'}:{}),checks,ready:Object.values(checks).every(Boolean)},null,2));
 if(!Object.values(checks).every(Boolean))process.exitCode=1;
})().catch(()=>{console.error('Readiness check failed. Check server configuration.');process.exitCode=1;});
