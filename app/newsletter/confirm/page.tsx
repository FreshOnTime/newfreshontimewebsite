import {Suspense} from 'react';
import {privateMetadata} from '@/lib/seo';
import ConfirmNewsletter from './ConfirmNewsletter';
export const metadata={...privateMetadata,referrer:'no-referrer' as const};
export default function Page(){return <Suspense fallback={<p>Loading confirmation…</p>}><ConfirmNewsletter/></Suspense>;}
