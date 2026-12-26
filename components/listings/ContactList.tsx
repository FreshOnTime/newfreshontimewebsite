import { ArrowUpRight, Facebook, Globe, Instagram, Mail, MessageCircle, Music2, Phone, ShoppingBag } from 'lucide-react';
import { TrackedContact } from '@/components/discovery/DiscoveryTracking';

export type ContactEntry = {
  kind: 'whatsapp' | 'phone' | 'email' | 'website' | 'purchase' | 'instagram' | 'facebook' | 'tiktok';
  href: string;
};

const entries = {
  whatsapp: { label: 'WhatsApp', icon: MessageCircle },
  phone: { label: 'Call business', icon: Phone },
  email: { label: 'Send email', icon: Mail },
  website: { label: 'Visit website', icon: Globe },
  purchase: { label: 'Buy on business website', icon: ShoppingBag },
  instagram: { label: 'Instagram', icon: Instagram },
  facebook: { label: 'Facebook', icon: Facebook },
  tiktok: { label: 'TikTok', icon: Music2 },
} as const;

/** "cafekumbuk.com" or "@cafekumbuk", so people can see where a link goes. */
function detail({ kind, href }: ContactEntry) {
  if (kind === 'phone' || kind === 'email') return href.slice(href.indexOf(':') + 1).split('?')[0];
  if (kind === 'whatsapp') return '';
  try {
    const url = new URL(href);
    const path = url.pathname.replace(/\/+$/, '');
    if ((kind === 'instagram' || kind === 'tiktok') && path) return '@' + path.split('/')[1].replace(/^@/, '');
    return url.hostname.replace(/^www\./, '');
  } catch { return ''; }
}

export default function ContactList({ contacts, supplierId, prospectId }: { contacts: ContactEntry[]; supplierId?: string; prospectId?: string }) {
  if (!contacts.length) return null;
  return <div className="fpl-contact-list" aria-label="Public contact channels" role="group">
    {contacts.map(contact => {
      const { label, icon: Icon } = entries[contact.kind];
      const external = contact.href.startsWith('http');
      const note = detail(contact);
      return <TrackedContact key={contact.kind} supplierId={supplierId} prospectId={prospectId} href={contact.href}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer ugc nofollow' } : {})}>
        <Icon size={20} aria-hidden="true" />
        <span>{label}{note && <small>{note}</small>}</span>
        <ArrowUpRight size={16} aria-hidden="true" />
      </TrackedContact>;
    })}
  </div>;
}
