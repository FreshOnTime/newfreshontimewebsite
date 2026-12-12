import { socialProfileUrl } from '../socialProfiles';

const normalizeUrl = (value: string) => {
  const normalized=value.trim().replace(/\/+$/, "");
  // The public site is served on www; do not emit apex canonicals for the same domain.
  return /^https?:\/\/(?:www\.)?freshpick\.lk$/i.test(normalized) ? "https://www.freshpick.lk" : normalized;
};

export const SITE_URL = normalizeUrl(
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.freshpick.lk"
);

export const SITE_NAME = "FreshPick";
export const SITE_NAME_LONG = "FreshPick Sri Lanka";
export const DISCOVERY_TITLE = "Sri Lankan food discovery & guides";
export const DISCOVERY_DESCRIPTION = "Discover restaurants, cafés, food brands, traditional dishes, food events and practical food insights in Sri Lanka. Connect directly with businesses.";

export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "concierge@freshpick.lk";

export const PARTNERSHIP_EMAIL =
  process.env.NEXT_PUBLIC_PARTNERSHIP_EMAIL || SUPPORT_EMAIL;

export const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ""
).replace(/\D/g, "");

export const SOCIAL_LINKS = {
  instagram: socialProfileUrl('instagram',process.env.NEXT_PUBLIC_INSTAGRAM_URL),
  facebook: socialProfileUrl('facebook',process.env.NEXT_PUBLIC_FACEBOOK_URL),
  x: socialProfileUrl('x',process.env.NEXT_PUBLIC_X_URL),
  linkedin: socialProfileUrl('linkedin',process.env.NEXT_PUBLIC_LINKEDIN_URL),
  bluesky: socialProfileUrl('bluesky',process.env.NEXT_PUBLIC_BLUESKY_URL),
} as const;

export const SERVICE_AREAS = [
  "Colombo",
  "Rajagiriya",
  "Battaramulla",
  "Nawala",
  "Nugegoda",
  "Dehiwala",
  "Mount Lavinia",
  "Kollupitiya",
  "Bambalapitiya",
  "Cinnamon Gardens",
  "Havelock Town",
] as const;

export function absoluteUrl(path = "") {
  if (!path) return SITE_URL;
  if (/^https?:\/\//i.test(path)) return new URL(path).href;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
