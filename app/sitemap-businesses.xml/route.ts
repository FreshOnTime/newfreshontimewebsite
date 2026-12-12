import sitemap from '@/app/sitemap';
import {verticalXml,xmlResponse} from '@/lib/verticalSitemaps';
export const dynamic='force-dynamic';
export async function GET(){return xmlResponse(verticalXml(await sitemap(),'businesses'));}
