import { CUSTOMER_QUESTIONS } from '@/lib/customerHelp';
import { SERVICE_AREAS } from '@/lib/config/site';

it('exposes five distinct, actionable customer questions', () => {
  expect(CUSTOMER_QUESTIONS).toHaveLength(5);
  expect(new Set(CUSTOMER_QUESTIONS.map((item) => item.question)).size).toBe(5);

  for (const item of CUSTOMER_QUESTIONS) {
    expect(item.question.length).toBeGreaterThan(0);
    expect(item.answer.length).toBeGreaterThan(0);
    expect(item.href).toMatch(/^\//);
    expect(item.action.length).toBeGreaterThan(0);
  }
});

it('lists every supported delivery area in the delivery answer', () => {
  const delivery = CUSTOMER_QUESTIONS.find(
    (item) => item.question === 'Where does FreshPick deliver?',
  );

  expect(delivery).toBeDefined();
  expect(delivery?.answer).toContain(SERVICE_AREAS.join(', '));
  for (const area of SERVICE_AREAS) {
    expect(delivery?.answer).toContain(area);
  }
});

it('documents cash on delivery and points refund help at the policy page', () => {
  const payment = CUSTOMER_QUESTIONS.find(
    (item) => item.question === 'How can I pay for an order?',
  );
  const refund = CUSTOMER_QUESTIONS.find((item) => item.href === '/refund');

  expect(payment?.answer).toContain('cash on delivery');
  expect(payment?.answer).toContain('LKR');
  expect(payment?.href).toBe('/products');
  expect(refund?.answer).toContain('order number');
  expect(refund?.action).toBe('Read the refund policy');
});
