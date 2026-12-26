import { createHmac } from 'node:crypto';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { requireAdminSimple, validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import { candidate, filters, categoryOf, freshPlaces, overpassQuery, parsePlace, sourceOf, type Candidate } from '@/lib/mapImport';
import { newClaimLinkId } from '@/lib/claimLink';

export const maxDuration = 60;
const input = z.discriminatedUnion('action', [
  z.object({action:z.literal('osm'), filters}),
  z.object({action:z.literal('overture'), filters, features:z.array(z.unknown()).min(1).max(4000)}),
  z.object({action:z.literal('save'), publish:z.boolean(), rows:z.array(candidate.extend({proof:z.string().length(64)})).min(1).max(100)}),
]);
function proof(row:Candidate, user:string) {
  const secret=process.env.JWT_SECRET;
  if (!secret) throw Error('Missing signing configuration');
  return createHmac('sha256',secret).update(JSON.stringify(['map-preview',user,row.key,row.group,row.name,row.area])).digest('hex');
}
async function available(db:Prisma.TransactionClient, rows:Candidate[]) {
  const [places, businesses]=await Promise.all([
    db.discoveryProspect.findMany({select:{name:true,area:true,seedKey:true,reviewStatus:true,permissionStatus:true,ownerResponse:true}}),
    db.supplier.findMany({select:{name:true,makerTown:true,city:true}}),
  ]);
  return freshPlaces(rows,[...places,...businesses.map(b=>({name:b.name,area:b.makerTown || b.city}))]);
}
const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export const POST=requireAdminSimple(async req=>{
  if (!validateOrigin(req)) return reply({error:'Invalid origin.'},403);
  const userId=req.user!.userId;
  if (!checkRateLimit('maps:'+userId,12,60000)) return reply({error:'Try again in a minute.'},429);
  if (Number(req.headers.get('content-length'))>3800000) return reply({error:'Use a smaller extract.'},413);
  const parsed=input.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return reply({error:'Check the search or selected rows.'},400);
  const d=parsed.data;
  if (d.action==='save') {
    if (d.rows.some(row=>proof(row,userId)!==row.proof)) return reply({error:'Preview changed. Search again.'},400);
    try {
      const ids=await prisma.$transaction(async tx=>{
        const rows=await available(tx,d.rows);
        if (!rows.length) return [];
        const entries=rows.map(r=>({
          id:r.key, seedKey:r.key, name:r.name,area:r.area,category:categoryOf(r),sourceUrl:sourceOf(r.key),
          labels:['map-import',r.key.startsWith('osm-')?'osm':'overture'], claimLinkId:newClaimLinkId(),
          reviewStatus:d.publish?'approved':'pending',permissionStatus:d.publish?'cleared':'not_assessed',
          reviewedAt:d.publish?new Date():null,
          reviewNotes:d.publish?'Admin approved independent map listing. No owner consent recorded.':'Map import awaiting admin review.',
        }));
        await tx.discoveryProspect.createMany({data:entries});
        await tx.auditLog.createMany({data:entries.flatMap(r=>['claim_link_created',d.publish?'listing_published':'listing_imported'].map(action=>({
          userId,action,resourceType:'discovery_prospect',resourceId:r.id,after:{sourceUrl:r.sourceUrl},
        })))});
        return entries.map(r=>r.id);
      },{isolationLevel:'Serializable',timeout:20000});
      return reply({ids,skipped:d.rows.length-ids.length});
    } catch(error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2034','P2002'].includes(error.code)) return reply({error:'Listings changed. Preview again.'},409);
      throw error;
    }
  }
  let items:unknown[];
  if (d.action==='osm') {
    try {
      const res=await fetch('https://overpass-api.de/api/interpreter',{
        method:'POST',body:new URLSearchParams({data:overpassQuery(d.filters)}),
        headers:{'User-Agent':'FreshPick/1.0 (+https://www.freshpick.lk/contact)'},signal:AbortSignal.timeout(32000),cache:'no-store',
      });
      if (!res.ok) throw Error('Unavailable');
      const result=await res.json();
      if (result.remark || !Array.isArray(result.elements)) throw Error('Incomplete');
      items=result.elements;
    } catch { return reply({error:'OpenStreetMap search is unavailable. Try a smaller radius or retry later.'},503); }
  } else items=d.features;
  const matches=items.map(item=>parsePlace(item,d.action,d.filters)).filter((x):x is Candidate=>!!x);
  const rows=await available(prisma,matches);
  return reply({rows:rows.map(row=>({...row,proof:proof(row,userId)})),excluded:items.length-matches.length,duplicates:matches.length-rows.length,limited:d.action==='osm'&&items.length===4000});
});
