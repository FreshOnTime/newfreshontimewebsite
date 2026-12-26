'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus } from 'lucide-react';
import { TrackedContact } from '@/components/discovery/DiscoveryTracking';
import { clampQuantity, emailHref, enquiryTotal, formatLkr, maxEnquiryQuantity, productEnquiry, whatsAppHref } from '@/lib/enquiry';

/** Quantity, estimated total and the enquiry itself. The links work before scripts load, with a quantity of one. */
export default function ProductEnquiry({ supplierId, itemId, name, price, path, whatsapp, email, label }: {
  supplierId: string;
  itemId: string;
  name: string;
  price: string | null;
  path: string;
  whatsapp?: string;
  email?: string;
  label: string;
}) {
  const field = useId();
  const [quantity, setQuantity] = useState(1);
  const [draft, setDraft] = useState('1');
  const main = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    const node = main.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    // The margin discounts the phone navigation bar, which covers the bottom of the screen.
    const observer = new IntersectionObserver(([entry]) => setHost(entry.isIntersecting ? null : document.querySelector('.freshpick-market')), { rootMargin: '0px 0px -64px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  if (!whatsapp && !email) return null;

  const lines = [{ name, quantity, unitPrice: price }];
  const total = enquiryTotal(lines);
  const message = productEnquiry(lines, path);
  const primary = 'maker-button w-full justify-center !bg-brand-action !text-fp-charcoal';

  function change(value: number) {
    const next = clampQuantity(value);
    setQuantity(next);
    setDraft(String(next));
  }

  const contact = <TrackedContact supplierId={supplierId} itemId={itemId} className={primary}
    {...(whatsapp ? { href: whatsAppHref(whatsapp, message), target: '_blank', rel: 'noopener noreferrer' } : { href: emailHref(email!, name, message) })}>
    {label} {whatsapp ? 'on WhatsApp' : 'by email'}
  </TrackedContact>;

  return <div className="fp-enquiry">
    <div className="fp-enquiry-row">
      <label htmlFor={field}>Quantity</label>
      <div className="fp-stepper">
        <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => change(quantity - 1)}><Minus size={18} aria-hidden="true" /></button>
        <input id={field} inputMode="numeric" autoComplete="off" maxLength={3} value={draft}
          onChange={event => {
            const digits = event.target.value.replace(/\D/g, '');
            setDraft(digits);
            if (digits) setQuantity(clampQuantity(Number(digits)));
          }}
          onBlur={() => change(Number(draft))} />
        <button type="button" aria-label="Increase quantity" disabled={quantity >= maxEnquiryQuantity} onClick={() => change(quantity + 1)}><Plus size={18} aria-hidden="true" /></button>
      </div>
    </div>
    <p className="fp-enquiry-row" role="status">
      {total === undefined ? <span>The business will confirm the price.</span> : <><span>Estimated total</span><strong>{formatLkr(total)}</strong></>}
    </p>
    <div ref={main}>{contact}</div>
    {whatsapp && email && <TrackedContact supplierId={supplierId} itemId={itemId} href={emailHref(email, name, message)} className="fp-contact-link justify-center">{label} by email</TrackedContact>}
    {host && createPortal(<div className="fp-sticky-contact">{contact}</div>, host)}
  </div>;
}
