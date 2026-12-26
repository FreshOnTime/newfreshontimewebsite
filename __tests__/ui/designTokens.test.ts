import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const globals = readFileSync('app/globals.css', 'utf8');
const tailwind = readFileSync('tailwind.config.ts', 'utf8');
const tokens = Object.fromEntries([...globals.matchAll(/--c-([a-z-]+): (#[0-9a-f]{6});/g)].map(m => [m[1], m[2]]));

function files(dir: string, ext: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path, ext) : path.endsWith(ext) ? [path] : [];
  });
}
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

it('defines the approved brand palette exactly once', () => {
  expect(tokens).toEqual({
    green: '#61b547', 'green-ink': '#315b29', leaf: '#b9ed93', 'leaf-hover': '#a9db76', mint: '#e8f4df',
    charcoal: '#191c19', 'charcoal-raised': '#242a24', canvas: '#f4f6f1', line: '#e4e4e7', 'line-strong': '#a1a1aa',
    muted: '#52525b', 'on-dark': '#ffffff', 'on-dark-muted': '#d4d4d8',
    ink: '#151815', 'ink-deep': '#0d100d', lime: '#c5f68a', 'off-white': '#f7f9f5', 'on-ink-muted': '#a3ada3', 'line-ink': '#303830',
  });
});

it('keeps the Tailwind aliases identical to the CSS tokens', () => {
  const block = tailwind.slice(tailwind.indexOf('fp: {'), tailwind.indexOf('emerald: {'));
  const aliases = Object.fromEntries([...block.matchAll(/"?([a-z-]+)"?: "(#[0-9a-f]{6})"/g)].map(m => [m[1], m[2]]));
  expect(aliases).toEqual(tokens);
});

it.each([
  ['charcoal', 'leaf'], ['charcoal', 'leaf-hover'], ['charcoal', 'mint'], ['charcoal', 'canvas'], ['charcoal', 'on-dark'],
  ['green-ink', 'on-dark'], ['green-ink', 'mint'], ['green-ink', 'canvas'], ['muted', 'on-dark'], ['muted', 'canvas'], ['muted', 'mint'],
  ['on-dark-muted', 'charcoal'], ['on-dark-muted', 'charcoal-raised'], ['leaf', 'charcoal'],
  ['on-ink-muted', 'ink'], ['on-ink-muted', 'ink-deep'], ['leaf', 'ink'], ['lime', 'ink'], ['on-dark', 'ink'], ['ink', 'lime'], ['muted', 'off-white'], ['green-ink', 'off-white'],
])('%s text on %s meets WCAG AA', (text, surface) => {
  expect(contrast(tokens[text], tokens[surface])).toBeGreaterThanOrEqual(4.5);
});

it('uses tokens instead of literal colours in stylesheets', () => {
  const literal = files('app', '.css').concat(files('components', '.css')).flatMap(path =>
    readFileSync(path, 'utf8').split('\n').filter(line => !/--c-[a-z-]+: #/.test(line))
      .flatMap(line => [...line.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m => m[0].toLowerCase()))
      .filter(hex => !['#fff', '#ffffff', '#000'].includes(hex)).map(hex => `${path} ${hex}`));
  expect([...new Set(literal)]).toEqual([]);
});

it('uses tokens instead of arbitrary colour utilities in components', () => {
  const arbitrary = files('app', '.tsx').concat(files('components', '.tsx')).flatMap(path =>
    [...readFileSync(path, 'utf8').matchAll(/(?:bg|text|border|from|to|via|ring|fill|stroke|accent|outline|decoration)-\[#[0-9a-fA-F]{3,8}\]/g)].map(m => `${path} ${m[0]}`));
  expect([...new Set(arbitrary)]).toEqual([]);
});

it('keeps email colours equal to the CSS tokens', () => {
  const allowed = new Set(Object.values(tokens));
  for (const file of ['lib/services/emailLayout.ts', 'lib/newsletterEditorial.ts']) {
    for (const [hex] of readFileSync(file, 'utf8').matchAll(/#[0-9a-f]{6}\b/gi)) expect({ file, hex, known: allowed.has(hex.toLowerCase()) }).toEqual({ file, hex, known: true });
  }
});
