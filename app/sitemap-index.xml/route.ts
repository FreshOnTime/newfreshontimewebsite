import {sitemapIndexXml,xmlResponse} from '@/lib/verticalSitemaps';
export function GET(){return xmlResponse(sitemapIndexXml());}
