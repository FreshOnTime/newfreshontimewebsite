import {
  contactSchema,
  enquiryReference,
  enquirySourceLabels,
  enquiryStatusLabels,
} from '@/lib/contactEnquiries';

const base = { name: 'Ann', email: 'ANN@Example.com', message: 'Hello' };

function issueMessages(input: unknown) {
  const result = contactSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

it('applies defaults, trims fields and lowercases the email address', () => {
  const parsed = contactSchema.parse({
    name: ' Ann ',
    email: ' ANN@Example.COM ',
    message: ' Hello ',
    subject: ' Hi ',
    orderId: ' ORD-1 ',
  });

  expect(parsed).toMatchObject({
    name: 'Ann',
    email: 'ann@example.com',
    message: 'Hello',
    subject: 'Hi',
    type: 'question',
    source: 'general',
    priority: 'normal',
    orderId: 'ORD-1',
  });
});

it('reports friendly messages for missing required values and invalid email', () => {
  expect(issueMessages({ name: ' ', email: 'not-an-email', message: ' ' })).toEqual(
    expect.arrayContaining([
      'Enter your name.',
      'Enter a valid email address.',
      'Enter your question or message.',
    ]),
  );
});

it('rejects unsupported enums and malformed submission identifiers', () => {
  expect(contactSchema.safeParse({ ...base, type: 'complaint' }).success).toBe(false);
  expect(contactSchema.safeParse({ ...base, source: 'admin' }).success).toBe(false);
  expect(contactSchema.safeParse({ ...base, priority: 'urgent' }).success).toBe(false);
  expect(contactSchema.safeParse({ ...base, submissionId: 'not-a-uuid' }).success).toBe(false);
  expect(
    contactSchema.safeParse({
      ...base,
      submissionId: '6d9480ea-249a-40f3-a273-96e4ab5caaf8',
    }).success,
  ).toBe(true);
});

it('enforces field length limits, including the custom message limit', () => {
  expect(issueMessages({ ...base, message: 'x'.repeat(5001) })).toContain(
    'Keep your message within 5,000 characters.',
  );
  expect(contactSchema.safeParse({ ...base, subject: 'x'.repeat(161) }).success).toBe(false);
  expect(contactSchema.safeParse({ ...base, name: 'x'.repeat(101) }).success).toBe(false);
  expect(
    contactSchema.safeParse({ ...base, email: `${'x'.repeat(250)}@example.com` }).success,
  ).toBe(false);
});

it('builds a short uppercase reference and exposes status/source labels', () => {
  expect(enquiryReference('19d43c24-04f9-4789-8f47-75819b72b162')).toBe('FP-19D43C24');
  expect(enquiryReference('abc')).toBe('FP-ABC');
  expect(enquiryStatusLabels).toEqual({
    new: 'New',
    in_progress: 'In progress',
    resolved: 'Resolved',
  });
  expect(enquirySourceLabels).toEqual({
    general: 'Contact page',
    producers: 'Our Producers',
    support: 'Support',
  });
});
