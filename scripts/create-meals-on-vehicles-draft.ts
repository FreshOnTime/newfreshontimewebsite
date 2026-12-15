import { PrismaClient } from '@prisma/client';
const prisma=new PrismaClient();
const handle='meals-on-vehicles';
const items=[
 {slug:'string-hoppers',name:'String hoppers',description:'Select the number of individual string hoppers. Reference photo: Ji-Elle, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/); source: https://commons.wikimedia.org/wiki/File:Sri_Lanka-String_hoppers.jpg',image:'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Sri_Lanka-String_hoppers.jpg/330px-Sri_Lanka-String_hoppers.jpg'},
 {slug:'dhal-curry',name:'Dhal curry',description:'Select the number of portions. Reference photo: Ji-Elle, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/); source: https://commons.wikimedia.org/wiki/File:Dhal-Sri_Lanka_(2).jpg',image:'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Dhal-Sri_Lanka_%282%29.jpg/500px-Dhal-Sri_Lanka_%282%29.jpg'},
 {slug:'pol-sambol',name:'Pol sambol',description:'Select the number of portions of coconut sambol. Reference photo: Dan arndt, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); source: https://commons.wikimedia.org/wiki/File:Pol_Sambol.jpg',image:'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Pol_Sambol.jpg/330px-Pol_Sambol.jpg'}
];
async function main(){
  await prisma.$transaction(async tx=>{
    const existing=await tx.supplier.findFirst({where:{OR:[{makerHandle:handle},{name:{equals:'Meals on Vehicles',mode:'insensitive'}}]},select:{id:true}});
    if(existing)throw new Error('Vendor already exists; use the admin dashboard to review it rather than overwriting.');
    const vendor=await tx.supplier.create({data:{name:'Meals on Vehicles',contactName:'Meals on Vehicles',phone:'',country:'Sri Lanka',businessType:'mobile_food',makerHandle:handle,makerBio:'Sri Lankan food vendor offering string hoppers, dhal curry and coconut sambol.',makerFulfilment:'Direct enquiry',makerPublished:false,applicationStatus:'pending',notes:'Draft only. Confirm owner, contact number, prices, serving area and portions before publication. Photos are illustrative, not vendor photographs.'}});
    await tx.makerItem.createMany({data:items.map(item=>({...item,supplierId:vendor.id,kind:'Prepared food',published:false,price:null}))});
    console.log('Draft vendor and three offerings created: '+vendor.id);
  });
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>prisma.$disconnect());
