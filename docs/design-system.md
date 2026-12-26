# FreshPick design system

The source of truth is code: colour tokens in `app/globals.css` (`:root`), Tailwind aliases in `tailwind.config.ts` (`fp-*`), and shared component rules in `app/design-system.css`, which loads last. `__tests__/ui/designTokens.test.ts` fails if the CSS and Tailwind values differ, if a stylesheet or component adds a literal colour, or if a text pairing drops below 4.5:1.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `green` | `#61b547` | Logo green. Accents, progress and hover borders. Never text or the only cue on white |
| `green-ink` | `#315b29` | Green text, links and focus outlines on light surfaces |
| `leaf` / `leaf-hover` | `#b9ed93` / `#a9db76` | Primary actions, always with charcoal text. Labels on charcoal |
| `mint` | `#e8f4df` | Tinted panels, image placeholders, chips |
| `charcoal` / `charcoal-raised` | `#191c19` / `#242a24` | Body text, dark panels, footer |
| `canvas` | `#f4f6f1` | Quiet neutral panels |
| `line` / `line-strong` | `#e4e4e7` / `#a1a1aa` | Dividers / control borders |
| `muted` | `#52525b` | Secondary text on light surfaces |
| `on-dark` / `on-dark-muted` | `#ffffff` / `#d4d4d8` | Text on charcoal |
| `ink` / `ink-deep` | `#151815` / `#0d100d` | Listing cards, heroes and dark sections |
| `lime` | `#c5f68a` | Hover and focus on ink surfaces |
| `off-white` | `#f7f9f5` | Discovery and profile page background |
| `on-ink-muted` / `line-ink` | `#a3ada3` / `#303830` | Secondary text and borders on ink |

In CSS write `var(--c-green-ink)`; in components write `text-fp-green-ink`. The older names (`--fp-*`, `--studio-*`, `brand-*`, `emerald-*`, the shadcn HSL variables) still work and resolve to these values. Use the `--c-*` and `fp-*` names in new code. Red, amber and blue are only for error, warning and information states. The logo artwork, including its orange, is unchanged.

Measured contrast:

| Text on surface | Ratio | AA text (4.5:1) |
| --- | --- | --- |
| charcoal on leaf (primary button) | 12.77 | Yes |
| green-ink on white / mint | 7.90 / 6.93 | Yes |
| muted on white / mint | 7.73 / 6.79 | Yes |
| on-dark-muted on charcoal | 11.63 | Yes |
| green on charcoal | 6.72 | Yes |
| **green on white** | **2.56** | **No, so it is decorative there** |

## Type

Page and card headings use Instrument Serif at weight 400. The font has no bold, so `font-synthesis: none` stops browsers from faking one. Body text and controls use the system sans at 14px or larger; form fields are 16px, which also stops iOS zooming in on focus.

## Components

| Component | Where | Rules |
| --- | --- | --- |
| Primary action | `.fp26-action`, `.fp-onboard-primary`, `ui/button` | Leaf with charcoal text, at least 44px high, 8px radius. One per section |
| Secondary action | outlined buttons, `.fp-contact-link` | `line-strong` border. Adapts on charcoal panels |
| Listing card | `components/listings/ListingCard` (`.fpl-card`) | One card for owner-managed and independent listings. Ink surface, 18px radius, 16:10 cover, two-line name and description. The name is the only link and covers the card; save stays separate |
| Listing artwork | `lib/listingArt.ts`, `public/images/listings/` | Used when a business has no photograph. Picked by ID, and photographs are labelled "Illustrative image". Add files as `<category>-<n>.webp`, update the count and record the licence in `CREDITS.md` |
| Product card | `MakerItemCard` (`.fp-listing`) | Same ink surface as listing cards |
| Discovery hero, profile, claim | `app/listings.css` (`.fpl-*`) | Ink-deep surfaces with leaf actions; page background off-white |
| Finder | `DirectoryFilters` in `Directory` | Search and town always visible. Other filters collapse below 768px and show an active count |
| Header | `Navbar` | From 1280px: visible search and "List your business". Below: search icon, menu and tab row |
| Product panel | `.lux-order-panel` | Charcoal panel with price, unit price, availability and contact |
| Tables | `ui/table` | Horizontally scrollable, focusable and named for keyboard users |
| Workspace | `ws-*` in `workspaces.css` | Account, business studio and admin, using the same tokens |
| Email | `lib/services/emailLayout.ts` | Separate inline styles, because email clients do not support CSS variables |

Radii: 8px controls, 12px images and cards, 16px panels.

## Behaviour

- Animations stop under `prefers-reduced-motion`.
- The directory form is a normal GET form. With JavaScript it also drops empty fields from the URL and shows a pending state; without JavaScript every filter stays visible and works.
- Images that fail before the page becomes interactive are replaced by the placeholder (`lib/imageFallback.ts`).
