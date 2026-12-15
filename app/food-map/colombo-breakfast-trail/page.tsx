import {permanentRedirect} from 'next/navigation';
// Keep old bookmarks usable without exposing the retired map and stamp experience.
export default function Page(){permanentRedirect('/locations/colombo');}
