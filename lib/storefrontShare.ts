import { absoluteUrl } from "./config/site";
import { makerContactLinks } from "./makerContacts";
import { makerItemPath } from "./makers";
export function shareTarget(name: string, profilePath: string, menu: boolean) {
  const path = profilePath + (menu ? "/menu" : "");
  const url = absoluteUrl(path);
  const title = menu ? name + " menu" : name;
  const text = menu
    ? "Explore the menu from " + name + " on FreshPick."
    : "Contact " + name + " directly on FreshPick.";
  return { path, url, title, text, caption: text + " " + url };
}
export function menuEnquiry(
  business: Parameters<typeof makerContactLinks>[0],
  handle: string,
  item: {
    name: string;
    slug: string;
    price?: number | string | {toString():string} | null;
    contactWhatsApp?: string | null;
    contactEmail?: string | null;
    contactPhone?: string | null;
  },
) {
  const links = makerContactLinks(
    business,
    item.name,
    makerItemPath(handle, item.slug),
    item,
  );
  if (links.whatsappHref)
    return { href: links.whatsappHref, label: "Ask on WhatsApp" };
  if (links.emailHref)
    return { href: links.emailHref, label: "Email about this item" };
  if (links.phoneHref) return { href: links.phoneHref, label: "Call business" };
  return null;
}
