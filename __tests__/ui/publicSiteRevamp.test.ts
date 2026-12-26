import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const read = (path: string) => readFileSync(path, 'utf8');
function tsx(dir: string): string[] {
  return readdirSync(dir).flatMap(name => { const path = join(dir, name); return statSync(path).isDirectory() ? tsx(path) : path.endsWith('.tsx') ? [path] : []; });
}

it('keeps a single main landmark, owned by the layout', () => {
  const owners = tsx('app').concat(tsx('components')).filter(path => /<main[\s>]/.test(read(path)));
  // global-error replaces the whole document, so it supplies its own landmark.
  expect(owners.sort()).toEqual(['app/global-error.tsx', 'components/layout/AdminChromeGuard.tsx']);
});

it('keeps the directory form usable without JavaScript', () => {
  const form = read('components/discovery/DirectoryFilters.tsx');
  expect(form).toContain('method="get"');
  expect(form).toContain('aria-expanded={open}');
  expect(form).toContain('aria-controls={panel}');
  expect(read('app/design-system.css')).toContain('(scripting: enabled)');
});

it('closes the town list when keyboard focus leaves it', () => {
  expect(read('components/discovery/AreaCombobox.tsx')).toContain('event.currentTarget.contains(event.relatedTarget)');
});

it('does not show empty product sections on a business page', () => {
  expect(read('app/makers/[handle]/page.tsx')).toContain('items.length>0&&<section id="maker-items">');
  expect(read('app/makers/[handle]/page.tsx')).toContain('(cover||shots.length>0)&&<div className="fp-store-cover"');
  expect(read('app/makers/[handle]/items/[slug]/page.tsx')).toContain('!venue&&item.batches.length>0&&');
});
