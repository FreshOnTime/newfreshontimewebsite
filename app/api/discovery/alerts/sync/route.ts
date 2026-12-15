import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {alertSyncInput} from '@/lib/discoveryAlertPreferences';
import {syncDiscoveryAlerts} from '@/lib/services/discoveryAlertService';
export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export const POST=requireAuth(async req=>{
 const userId=req.user!.userId;
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 const parsed=alertSyncInput.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply({error:'Invalid sync request.'},400);
 if(parsed.data.accountId!==userId)return reply({error:'Your account changed.'},409);
 if(!checkRateLimit('discovery-alert-sync:'+userId,12,60000))return reply({error:'Too many sync requests.'},429);
 try{return reply({accountId:userId,created:await syncDiscoveryAlerts(userId)});}
 catch{return reply({error:'Discovery alerts are temporarily unavailable.'},503);}
});
