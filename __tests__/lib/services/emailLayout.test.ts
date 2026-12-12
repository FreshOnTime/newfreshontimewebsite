import {
  emailButton,
  emailColors,
  emailLayout,
  emailLink,
  emailNote,
  emailParagraph,
  escapeHtml,
  safeEmailUrl,
} from '@/lib/services/emailLayout';

it('escapes every HTML-sensitive character', () => {
  expect(escapeHtml(`<a href="x">&'</a>`)).toBe(
    '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;',
  );
});

it('allows only credential-free HTTP(S) URLs and escapes query separators', () => {
  expect(safeEmailUrl('https://example.com/path?a=1&b=2')).toBe(
    'https://example.com/path?a=1&amp;b=2',
  );
  expect(() => safeEmailUrl('javascript:alert(1)')).toThrow('Invalid email URL');
  expect(() => safeEmailUrl('https://user:pass@example.com/')).toThrow('Invalid email URL');
});

it('renders buttons with an escaped label and URL', () => {
  const html = emailButton('Order <now>', 'https://example.com/?a=1&b=2');

  expect(html).toContain('Order &lt;now&gt;');
  expect(html).toContain('href="https://example.com/?a=1&amp;b=2"');
  expect(html).not.toContain('Order <now>');
  expect(html).toContain(`background:${emailColors.lime}`);
});

it('escapes paragraph and note content while preserving deliberate line breaks', () => {
  const paragraph = emailParagraph('Line 1\nLine <2>');
  expect(paragraph).toContain('Line 1<br>Line &lt;2&gt;');
  expect(paragraph).not.toContain('Line <2>');

  const note = emailNote('Care & attention');
  expect(note).toContain('Care &amp; attention');
  expect(note).not.toContain('Care & attention');
});

it('escapes layout metadata but renders trusted body and footer HTML unchanged', () => {
  const html = emailLayout({
    subject: 'A <subject>',
    eyebrow: 'Fresh & new',
    heading: 'Hello <b>',
    preheader: 'Preview & more',
    bodyHtml: '<p>Trusted body</p>',
    footerHtml: '<p>Footer link</p>',
  });

  expect(html).toContain('<title>A &lt;subject&gt;</title>');
  expect(html).toContain('Fresh &amp; new');
  expect(html).toContain('Hello &lt;b&gt;');
  expect(html).toContain('Preview &amp; more');
  expect(html).toContain('<p>Trusted body</p>');
  expect(html).toContain('<p>Footer link</p>');
  expect(html).not.toContain('A <subject>');
});
