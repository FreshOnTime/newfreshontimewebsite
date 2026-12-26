import prisma from '@/lib/prisma';
import { directoryProspectWhere } from '@/lib/discovery';
export const dynamic='force-dynamic';

// Publish only the independent, public OSM subset. No private links, contact details or owner records.
export async function GET() {
  const data=await prisma.discoveryProspect.findMany({
    where:{...directoryProspectWhere,id:{startsWith:'osm-'},labels:{has:'osm'},canonicalSupplierId:null},
    select:{id:true,name:true,area:true,category:true},orderBy:{id:'asc'},
  });
  return Response.json({attribution:'© OpenStreetMap contributors',license:'https://opendatacommons.org/licenses/odbl/1-0/',data},
    {headers:{'Cache-Control':'public, max-age=0, must-revalidate'}});
}
