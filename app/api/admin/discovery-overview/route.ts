import { discoveryInsights } from '@/lib/discoveryInsights';
import {expiredAuthEmailWhere,overdueEmailWhere,expiredLeaseWhere} from '@/lib/emailQueueHealth';
import {NextResponse} from 'next/server';
import prisma from '@/lib/prisma';
import {requireAdminSimple} from '@/lib/middleware/adminAuth';
import {publicMakerWhere} from '@/lib/makers';
import {publicProspectWhere} from '@/lib/discovery';
export const dynamic='force-dynamic';
export const GET=requireAdminSimple(async()=>{
 const now=new Date();
 const since=new Date(now.getTime()-30*86400000);
 const checks={
  pendingApplications:()=>prisma.supplier.count({where:{applicationStatus:'pending'}}),
  businesses:()=>prisma.supplier.count(),
  users:()=>prisma.user.count(),
  productListings:()=>prisma.makerItem.count(),
  publicBusinesses:()=>prisma.supplier.count({where:publicMakerWhere}),
  publicOfferings:()=>prisma.makerItem.count({where:{published:true,moderationBlocked:false,supplier:publicMakerWhere}}),
  profileViews:()=>prisma.discoveryEvent.count({where:{kind:'profile_view',createdAt:{gte:since,lte:now}}}),
  itemViews:()=>prisma.discoveryEvent.count({where:{kind:'item_view',createdAt:{gte:since,lte:now}}}),
  contactClicks:()=>prisma.discoveryEvent.count({where:{kind:'contact_click',createdAt:{gte:since,lte:now}}}),
  savedPicks:()=>prisma.savedDiscovery.count(),
  followers:()=>prisma.businessFollow.count(),
  pendingClaims:()=>prisma.businessClaim.count({where:{status:'pending'}}),
  openRequests:()=>prisma.foodRequest.count({where:{status:{in:['open','quoted']},neededBy:{gt:new Date()}}}),
  selectedQuotes:()=>prisma.foodRequest.count({where:{status:'selected'}}),
  tradeListings:()=>prisma.wholesaleListing.count({where:{published:true,blocked:false,item:{published:true,moderationBlocked:false,supplier:publicMakerWhere}}}),
  activePlans:()=>prisma.growthPlan.count({where:{tier:{in:['growth','trade']},expiresAt:{gt:new Date()},supplier:{status:'active',applicationStatus:'approved'}}}),
  reviewedListings:()=>prisma.discoveryProspect.count({where:publicProspectWhere}),
  pendingListings:()=>prisma.discoveryProspect.count({where:{reviewStatus:'pending'}}),
  publishedContent:()=>prisma.discoveryContent.count({where:{published:true,publishedAt:{not:null}}}),
  draftContent:()=>prisma.discoveryContent.count({where:{published:false}}),
  foodTraditions:()=>prisma.discoveryContent.count({where:{kind:'tradition',published:true,publishedAt:{not:null}}}),
  foodGuides:()=>prisma.discoveryContent.count({where:{kind:'guide',published:true,publishedAt:{not:null}}}),
  recipeGuides:()=>prisma.discoveryContent.count({where:{kind:'guide',category:'Recipe',published:true,publishedAt:{not:null}}}),
  homeGardeningGuides:()=>prisma.discoveryContent.count({where:{kind:'guide',category:'Home gardening',published:true,publishedAt:{not:null}}}),
  homeCookingGuides:()=>prisma.discoveryContent.count({where:{kind:'guide',category:'Home cooking',published:true,publishedAt:{not:null}}}),
  upcomingEvents:()=>prisma.discoveryContent.count({where:{kind:'event',published:true,publishedAt:{not:null},startsAt:{not:null},endsAt:{gte:new Date()}}}),
  confirmedNewsletterSubscribers:()=>prisma.subscriber.count({where:{isActive:true,newsletterConfirmedAt:{not:null}}}),
  confirmedPopupSubscribers:()=>prisma.subscriber.count({where:{isActive:true,newsletterConfirmedAt:{not:null},source:'popup'}}),
  newsletterNew30d:()=>prisma.subscriber.count({where:{isActive:true,newsletterConfirmedAt:{gte:since}}}),
  newsletterPending:()=>prisma.newsletterConfirmation.count({where:{expiresAt:{gt:new Date()}}}),
  publishedArticles:()=>prisma.blog.count({where:{published:true,isDeleted:false,OR:[{supplierId:null},{supplier:publicMakerWhere}]}}),
  members:()=>prisma.user.count({where:{role:'customer',isBanned:false}}),
  openEnquiries:()=>prisma.contactEnquiry.count({where:{status:{in:['new','in_progress']}}}),
  pendingLive:()=>prisma.liveVendor.count({where:{approval:'pending'}}),
  activeLive:()=>prisma.liveVendor.count({where:{approval:'approved',servingUntil:{gt:new Date()},supplier:publicMakerWhere}}),
  authMailWaiting:()=>prisma.emailOutbox.count({where:{subject:{in:['Verify your account','Reset your password']},status:{in:['pending','processing']}}}),
  authMailFailed:()=>prisma.emailOutbox.count({where:{subject:{in:['Verify your account','Reset your password']},status:'failed'}}),
  outboxWaiting:()=>prisma.emailOutbox.count({where:{status:{in:['pending','processing']}}}),
  outboxOverdue:()=>prisma.emailOutbox.count({where:overdueEmailWhere(now)}),
  outboxExpiredAuth:()=>prisma.emailOutbox.count({where:expiredAuthEmailWhere(now)}),
  outboxExpiredLeases:()=>prisma.emailOutbox.count({where:expiredLeaseWhere(now)}),
  outboxFailed:()=>prisma.emailOutbox.count({where:{status:'failed'}}),
  verifiedClaims:()=>prisma.businessClaim.count({where:{status:'verified'}}),
  managedAccounts:()=>prisma.user.count({where:{supabaseAuthId:{not:null}}}),
 };
 const insights=discoveryInsights(since,now).catch(()=>null);
 const entries=await Promise.all(Object.entries(checks).map(async([key,check])=>{try{return [key,await check()] as const;}catch{return [key,null] as const;}}));
 return NextResponse.json({insights:await insights,metrics:Object.fromEntries(entries),auth:{managedEnabled:process.env.FRESHPICK_SUPABASE_AUTH==='true',legacyMailConfigured:!!process.env.SENDGRID_API_KEY&&!!process.env.SENDGRID_FROM_EMAIL}},{headers:{'Cache-Control':'private, no-store'}});
});
