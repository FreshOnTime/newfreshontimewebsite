import {emailLayout,emailParagraph,emailButton,emailLink} from './emailLayout';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {sendEmail} from '@/lib/services/mailService';
import {absoluteUrl} from '@/lib/config/site';
/** Optional scheduled worker. Queue at most one digest per consenting account per UTC week. */
export async function queueDiscoveryDigests(now=new Date()){
 const week=new Date(now);week.setUTCHours(0,0,0,0);week.setUTCDate(week.getUTCDate()-((week.getUTCDay()+6)%7));
 const weekKey=week.toISOString().slice(0,10);let queued=0,cursor:string|undefined;
 for(let page=0;page<10;page++){
  const rows=await prisma.discoveryNotificationPreference.findMany({where:{digestSince:{not:null},user:{isBanned:false,isEmailVerified:true,email:{not:null}},...(cursor?{userId:{gt:cursor}}:{})},select:{userId:true,digestSince:true,user:{select:{email:true}}},orderBy:{userId:'asc'},take:100});
  if(!rows.length)break;cursor=rows[rows.length-1].userId;
  for(const row of rows){
   if(!row.digestSince||!row.user.email)continue;
   const since=new Date(Math.max(row.digestSince.getTime(),now.getTime()-7*86400000));
   const follows=await prisma.businessFollow.findMany({where:{userId:row.userId,supplier:publicMakerWhere},select:{supplierId:true,createdAt:true},take:100});
   if(!follows.length)continue;
   const ids=follows.map(f=>f.supplierId);
   const updates=await prisma.makerItem.findMany({where:{published:true,moderationBlocked:false,supplier:{...publicMakerWhere,id:{in:ids}},firstPublishedAt:{gte:since,lte:now}},select:{supplierId:true,firstPublishedAt:true},take:100,orderBy:{firstPublishedAt:'desc'}});
   if(!updates.some(u=>u.firstPublishedAt!==null&&u.firstPublishedAt>=(follows.find(f=>f.supplierId===u.supplierId)?.createdAt||now)))continue;
   const url=absoluteUrl('/following'),prefs=absoluteUrl('/profile/notifications');
   const key='discovery-digest:'+row.userId+':'+encodeURIComponent(row.digestSince.toISOString())+':'+weekKey;
   const subject='Your FreshPick discovery digest';
   const intro='Businesses you follow have published new listings.';
   const html=emailLayout({subject,eyebrow:'FOLLOWING',heading:'New from your favourites',preheader:intro,
     bodyHtml:emailParagraph(intro)+emailButton('See your following feed',url),
     footerHtml:emailLink('Manage email preferences or unsubscribe',prefs)});
   await sendEmail(row.user.email,subject,html, 'See new products: '+url+'\nManage preferences: '+prefs,{dedupeKey:key});queued++;
  }
  if(rows.length<100)break;
 }
 // Short retention for pseudonymous event records.
 await prisma.discoveryEvent.deleteMany({where:{createdAt:{lt:new Date(now.getTime()-90*86400000)}}});
 return {eligibleQueued:queued};
}
