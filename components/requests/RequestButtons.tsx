'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { CalendarDays, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { clampQuantity, enquiryTotal, formatLkr, maxEnquiryQuantity } from '@/lib/enquiry';
import { optionForType, type RequestType } from '@/lib/requestOptions';
import { colomboDay } from '@/lib/sriLankaTime';
import { trackContact } from '@/lib/analytics';

export type RequestProduct = { id: string; name: string; price: string | null };
export type RequestTarget = { supplierId?: string; prospectId?: string };

type Props = RequestTarget & {
  businessName: string;
  options: readonly string[];
  noticeHours?: number;
  products?: RequestProduct[];
};

const choices = [
  { type: 'order', label: 'Order on WhatsApp', title: 'Order on WhatsApp', icon: ShoppingBag },
  { type: 'booking', label: 'Book a table', title: 'Book a table', icon: CalendarDays },
  { type: 'question', label: 'Ask a question', title: 'Ask a question', icon: MessageCircle },
] as const;

/** Up to three buttons, showing only what the business turned on. `quiet` leaves the page's own main action in charge. */
export default function RequestButtons({ quiet = false, ...props }: Props & { quiet?: boolean }) {
  const [open, setOpen] = useState<RequestType | null>(null);
  const shown = choices.filter(choice => props.options.includes(optionForType[choice.type]));
  if (!shown.length) return null;
  return <div className="fp-requests">
    {shown.map(({ type, label, icon: Icon }, index) => <button key={type} type="button" onClick={() => setOpen(type)}
      className={index === 0 && !quiet ? 'fp-request-button fp-request-primary' : 'fp-request-button'}>
      <Icon size={19} aria-hidden="true" />{label}
    </button>)}
    <RequestDialog {...props} type={open} onClose={() => setOpen(null)} />
  </div>;
}

export function RequestDialog({ type, onClose, initialQuantities, ...props }: Props & { type: RequestType | null; onClose: () => void; initialQuantities?: Record<string, number> }) {
  const choice = choices.find(item => item.type === type);
  return <Dialog open={!!choice} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="fp-request-dialog">
      <DialogTitle>{choice?.title}</DialogTitle>
      <DialogDescription>{props.businessName} · This is a request. The business will confirm on WhatsApp.</DialogDescription>
      {type && <RequestForm key={type} {...props} type={type} initialQuantities={initialQuantities} />}
    </DialogContent>
  </Dialog>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="fp-request-field"><span>{label}</span>{children}</label>;
}

function RequestForm({ type, supplierId, prospectId, products = [], noticeHours = 0, initialQuantities = {} }: Props & { type: RequestType; initialQuantities?: Record<string, number> }) {
  const formId = useId();
  const [quantities, setQuantities] = useState<Record<string, number>>(initialQuantities);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<{ reference: string; href: string; message: string } | null>(null);
  const chosen = products.flatMap(product => quantities[product.id] ? [{ ...product, quantity: quantities[product.id] }] : []);
  const total = enquiryTotal(chosen.map(item => ({ name: item.name, quantity: item.quantity, unitPrice: item.price })));
  const earliest = colomboDay(Date.now() + noticeHours * 3600000);
  const latest = colomboDay(Date.now() + 364 * 86400000);

  function change(id: string, by: number) {
    setQuantities(current => {
      const next = (current[id] ?? 0) + by;
      return { ...current, [id]: next <= 0 ? 0 : clampQuantity(next) };
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (type === 'order' && products.length && !chosen.length) { setError('Choose at least one item.'); return; }
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim() || undefined;
    setBusy(true);
    setError('');
    // Open the tab during the press, or phones block it once the request has been saved.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    try {
      const response = await fetch('/api/requests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supplierId, prospectId, type, name: value('name'), note: value('note'), text: value('text'), typed: value('typed'),
          fulfilment: value('fulfilment'), date: value('date'), time: value('time'),
          people: value('people') ? Number(value('people')) : undefined,
          items: type === 'order' && products.length ? chosen.map(item => ({ id: item.id, quantity: item.quantity })) : undefined,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.href) throw new Error(data?.error || 'Unable to save your request. Please try again.');
      setSent(data);
      trackContact(data.href, supplierId ?? prospectId);
      if (tab) tab.location.href = data.href;
    } catch (failure) {
      tab?.close();
      setError(failure instanceof Error ? failure.message : 'Unable to save your request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <div className="fp-request-form" role="status">
    <p><strong>Your reference is {sent.reference}.</strong> Press send in WhatsApp to finish. The business will confirm there.</p>
    <pre className="fp-request-preview">{sent.message}</pre>
    <a className="fp-request-button fp-request-primary" href={sent.href} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>
  </div>;

  return <form className="fp-request-form" onSubmit={submit}>
    {type === 'order' && (products.length ? <fieldset>
      <legend>Choose items</legend>
      <ul className="fp-request-products">
        {products.map(product => <li key={product.id}>
          <div><p>{product.name}</p><p className="fp-request-hint">{product.price ? formatLkr(Number(product.price)) : 'Price on enquiry'}</p></div>
          <div className="fp-stepper">
            <button type="button" aria-label={'Decrease ' + product.name + ' quantity'} disabled={!quantities[product.id]} onClick={() => change(product.id, -1)}><Minus size={18} aria-hidden="true" /></button>
            <output aria-label={product.name + ' quantity'}>{quantities[product.id] ?? 0}</output>
            <button type="button" aria-label={'Increase ' + product.name + ' quantity'} disabled={quantities[product.id] === maxEnquiryQuantity} onClick={() => change(product.id, 1)}><Plus size={18} aria-hidden="true" /></button>
          </div>
        </li>)}
      </ul>
      {total !== undefined && <p className="fp-request-total" aria-live="polite"><span>Estimated total</span><strong>{formatLkr(total)}</strong></p>}
    </fieldset> : <Field label="What would you like? Include quantities.">
      <textarea name="typed" required maxLength={1000} rows={3} placeholder={'2 × flat white\n1 × banana bread'} />
    </Field>)}
    {type === 'order' && <fieldset className="fp-request-choice">
      <legend>Pickup or delivery</legend>
      <label><input type="radio" name="fulfilment" value="pickup" defaultChecked /> Pickup</label>
      <label><input type="radio" name="fulfilment" value="delivery" /> Delivery</label>
    </fieldset>}
    {type !== 'question' && <>
      <div className="fp-request-pair">
        <Field label="Date"><input name="date" type="date" required min={earliest} max={latest} /></Field>
        <Field label="Time"><input name="time" type="time" required /></Field>
      </div>
      <p className="fp-request-hint">Sri Lanka time.{noticeHours > 0 && ` Order at least ${noticeHours} hours ahead.`}</p>
    </>}
    {type === 'booking' && <Field label="Number of people"><input name="people" type="number" inputMode="numeric" min={1} max={100} required /></Field>}
    {type === 'question' && <Field label="Your question"><textarea name="text" required maxLength={1000} rows={4} /></Field>}
    <Field label={type === 'question' ? 'Your name (optional)' : 'Your name'}><input name="name" autoComplete="name" maxLength={80} required={type !== 'question'} /></Field>
    {type !== 'question' && <Field label="Note (optional)"><textarea name="note" maxLength={500} rows={2} aria-describedby={formId + '-privacy'} /></Field>}
    {error && <p role="alert" className="fp-request-error">{error}</p>}
    <button type="submit" disabled={busy} className="fp-request-button fp-request-primary">{busy ? 'Saving…' : 'Continue to WhatsApp'}</button>
    <p id={formId + '-privacy'} className="fp-request-hint">FreshPick saves this request so the business can see it. Do not include payment details.</p>
  </form>;
}
