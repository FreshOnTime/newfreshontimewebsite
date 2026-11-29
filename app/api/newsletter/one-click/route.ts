import {NextResponse} from 'next/server';
import prisma from '@/lib/prisma';
import {readUnsubscribeToken} from '@/lib/newsletterTokens';
export async function POST(request:Request){
 try{
  const token=new URL(request.url).searchParams.get('token')||'',claim=readUnsubscribeToken(token);
  if(!claim)return new NextResponse(null,{status:400});
  const body=await request.text();if(body.length>256||new URLSearchParams(body).get('List-Unsubscribe')!=='One-Click')return new NextResponse(null,{status:400});
  await prisma.subscriber.updateMany({where:{id:claim.id,unsubscribeVersion:claim.version},data:{isActive:false,unsubscribedAt:new Date()}});
  return new NextResponse(null,{status:204});
 }catch{return new NextResponse(null,{status:503});}
}
