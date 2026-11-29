import {NextRequest,NextResponse} from 'next/server';
import {discoveryBatchSchema,ingestionAuthorized,stageDiscoveryBatch} from '@/lib/discoveryIngestion';
export const runtime='nodejs';
const MAX_BODY=96*1024;
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(request:NextRequest){
 if(!ingestionAuthorized(request.headers.get('authorization'),process.env.FRESHPICK_DISCOVERY_INGEST_SECRET))return reply({error:'Unauthorized'},401);
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
 const reader=request.body?.getReader();if(!reader)return reply({error:'Missing body'},400);
 let size=0;const chunks:Uint8Array[]=[];
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY){await reader.cancel();return reply({error:'Batch too large'},413);}chunks.push(value);}
  const parsed=discoveryBatchSchema.safeParse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  if(!parsed.success)return reply({error:'Invalid business candidate batch'},400);
  try{return reply(await stageDiscoveryBatch(parsed.data));}catch{return reply({error:'Ingestion unavailable or concurrent update; retry later'},503);}
 }catch{return reply({error:'Invalid request'},400);}
}
