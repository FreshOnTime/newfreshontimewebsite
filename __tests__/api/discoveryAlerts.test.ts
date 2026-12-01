import type {NextRequest} from 'next/server';
import {POST} from '@/app/api/discovery/alerts/sync/route';
import {syncDiscoveryAlerts} from '@/lib/services/discoveryAlertService';
jest.mock('@/lib/auth',()=>({requireAuth:(handler:unknown)=>handler}));
jest.mock('@/lib/middleware/adminAuth',()=>({validateOrigin:jest.fn(()=>true),checkRateLimit:jest.fn(()=>true)}));
jest.mock('@/lib/services/discoveryAlertService',()=>({syncDiscoveryAlerts:jest.fn()}));
function req(accountId:string){return Object.assign(new Request('http://localhost/api/discovery/alerts/sync',{method:'POST',body:JSON.stringify({accountId})}),{user:{userId:'owner'}}) as unknown as NextRequest;}
beforeEach(()=>jest.clearAllMocks());
it('rejects another account before materialising alerts',async()=>{expect((await POST(req('other'),{})).status).toBe(409);expect(syncDiscoveryAlerts).not.toHaveBeenCalled();});
it('syncs only the authenticated account',async()=>{(syncDiscoveryAlerts as jest.Mock).mockResolvedValue(2);const response=await POST(req('owner'),{});expect(response.status).toBe(200);expect(await response.json()).toEqual({accountId:'owner',created:2});expect(syncDiscoveryAlerts).toHaveBeenCalledWith('owner');});
