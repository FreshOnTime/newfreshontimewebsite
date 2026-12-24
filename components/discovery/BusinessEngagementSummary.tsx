'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Eye,MousePointerClick,Heart,ClipboardList,ArrowRight} from 'lucide-react';
import {readWorkspace} from '@/lib/api/workspace-read';
import {WorkspaceMetric} from '@/components/workspace/WorkspaceContent';
type Metrics={profileViews:number;itemViews:number;contactClicks:number;followers:number;requests:number};
export function BusinessEngagementSummary({products=true}:{products?:boolean}){
 const [data,setData]=useState<Metrics|null>();
 useEffect(()=>{const c=new AbortController();readWorkspace<Metrics>('/api/discovery/account-overview',c.signal).then(r=>{if(!c.signal.aborted)setData(r);}).catch(()=>{if(!c.signal.aborted)setData(null);});return()=>c.abort();},[]);
 const count=(key:keyof Metrics)=>data?data[key].toLocaleString('en-LK'):data===null?'–':'…';
 return <section aria-label="Business growth overview"><div className="ws-dashboard-heading"><div><h2>Business growth</h2><p>Recorded visits and clicks · last 30 days</p></div><Link className="ws-button ws-button-outline" href="/profile/growth">Growth &amp; trade <ArrowRight size={15}/></Link></div><div className="ws-metrics ws-metrics-featured"><WorkspaceMetric label="Profile visits" value={count('profileViews')} icon={Eye} href="/profile/growth"/>{products&&<WorkspaceMetric label="Product views" value={count('itemViews')} icon={Eye} href="/profile/growth"/>}<WorkspaceMetric label="Contact clicks" value={count('contactClicks')} icon={MousePointerClick} href="/profile/growth"/><WorkspaceMetric label="Followers" value={count('followers')} icon={Heart} detail="Current total" href="/profile/growth"/></div><div className="ws-action-summary mt-3"><div><p className="ws-note flex gap-2 items-center"><ClipboardList size={16}/> Requests awaiting quotation</p><strong>{count('requests')}</strong></div><Link href="/profile/growth" className="ws-button ws-button-primary">Respond to customers <ArrowRight size={16}/></Link></div>{data===null&&<p role="status" className="ws-note mt-2">Growth metrics are temporarily unavailable.</p>}</section>;
}
