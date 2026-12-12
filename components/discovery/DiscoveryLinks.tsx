'use client';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';
import { validPublicCoordinates } from '@/lib/publicMapLocation';

export function Directions({ lat, lon }: { lat: number | null; lon: number | null }) {
  if (!validPublicCoordinates(lat, lon)) return null;
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1 underline"
      href={'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lon}
      onClick={() => trackAcquisition('map_directions')}
    >
      <MapPin size={16} aria-hidden />
      Get directions
    </a>
  );
}

export function FoodTip({ path }: { path: string }) {
  return (
    <Link
      className="inline-flex min-h-11 items-center underline"
      href={'/contact?' + new URLSearchParams({ type: 'suggest', topic: 'food-tip', page: path })}
      onClick={() => trackAcquisition('food_tip')}
    >
      Suggest a food tip or correction
    </Link>
  );
}
