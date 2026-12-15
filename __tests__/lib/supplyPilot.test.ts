import { buyingRequest, colomboDay, decision, growerOffer } from '@/lib/supplyPilot';

const submissionId = '11111111-1111-4111-8111-111111111111';
const baseRequest = {
  id: submissionId,
  product: 'Tomatoes',
  unit: 'kg',
  quantity: '2.5',
  grade: 'A',
  area: 'Nuwara Eliya',
  deadline: '2026-12-20',
  pickup: '2026-12-21',
};

it('coerces buying quantities and keeps the offer window ordered', () => {
  const parsed = buyingRequest.safeParse(baseRequest);
  expect(parsed.success).toBe(true);
  if (parsed.success) expect(parsed.data).toMatchObject({ product: 'Tomatoes', quantity: 2.5 });
  expect(buyingRequest.safeParse({ ...baseRequest, deadline: '2026-12-22' }).success).toBe(false);
  expect(buyingRequest.safeParse({ ...baseRequest, quantity: '0' }).success).toBe(false);
  expect(buyingRequest.safeParse({ ...baseRequest, quantity: '1.234' }).success).toBe(false);
  expect(buyingRequest.safeParse({ ...baseRequest, deadline: '20-12-2026' }).success).toBe(false);
});

it('normalizes Sri Lankan grower phones and requires an HTTPS photo', () => {
  const offer = {
    submissionId,
    product: 'Kale',
    unit: 'kg',
    quantity: '3',
    price: '250.50',
    area: 'Nuwara Eliya',
    ready: '2026-12-20',
    phone: '077 123 4567',
    photoUrl: 'https://cdn.freshpick.lk/kale.jpg',
  };
  const parsed = growerOffer.safeParse(offer);
  expect(parsed.success).toBe(true);
  if (parsed.success) expect(parsed.data.phone).toBe('+94771234567');
  expect(growerOffer.safeParse({ ...offer, phone: '+94 77 123 4567' }).success).toBe(true);
  expect(growerOffer.safeParse({ ...offer, phone: '12345' }).success).toBe(false);
  expect(growerOffer.safeParse({ ...offer, photoUrl: 'http://cdn.freshpick.lk/kale.jpg' }).success).toBe(false);
});

it('enforces the decision shape for each procurement action', () => {
  expect(decision.safeParse({
    id: 'r1',
    action: 'propose',
    agreedQty: '2',
    agreedPrice: '100',
    terms: 'Pickup at store',
  }).success).toBe(true);
  expect(decision.safeParse({ id: 'r1', action: 'propose', agreedQty: 2, agreedPrice: 100 }).success).toBe(false);
  expect(decision.safeParse({ id: 'r1', action: 'decline' }).success).toBe(false);
  expect(decision.safeParse({ id: 'r1', action: 'confirm' }).success).toBe(true);
  expect(decision.safeParse({ id: 'r1', action: 'cancel' }).success).toBe(false);
});

it('reports the Colombo calendar day across the UTC boundary', () => {
  expect(colomboDay(new Date('2026-12-11T20:00:00Z'))).toBe('2026-12-12');
  expect(colomboDay(new Date('2026-12-11T18:29:00Z'))).toBe('2026-12-11');
});
