import prisma from '@/lib/prisma';
export async function approvedGrowthSupplier(userId:string,role:string){
 if(role!=='supplier')return null;
 const row=await prisma.user.findUnique({where:{id:userId},select:{supplier:{select:{id:true,name:true,makerHandle:true,status:true,applicationStatus:true}}}});
 return row?.supplier?.status==='active'&&row.supplier.applicationStatus==='approved'?row.supplier:null;
}
export const growthReply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
