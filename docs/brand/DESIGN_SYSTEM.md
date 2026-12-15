# Approved semantic design tokens (migration specification)
| Token | Hex |
|---|---|
| Brand fresh / primary fill | #A8DF79 |
| Primary ink / inverse surface | #202720 |
| Canvas | #F7F8F4 |
| Botanical action / focus | #255B2D |
| Tinted surface | #EAF3E3 |
| Surface | #FFFFFF |
| Secondary ink | #556055 |
| Subtle border | #E2E6DE |
| Standard border | #CDD4C7 |

Pair fresh fill with charcoal ink; botanical green links/icons on light surfaces. Reserve original #61B547 and #F4971A for artwork. Decorative borders are not necessarily accessible control boundaries; use a contrast-tested stronger boundary and focus indicator on each surface. Test actual rendered contrast, including dark mode, hover, disabled and focus states. Minimum WCAG AA normal text 4.5:1, large text 3:1 and applicable UI boundaries 3:1. Don't claim compliance from token values alone.

Use Plus Jakarta Sans headings and Inter body, Noto Sans Sinhala/Tamil fallbacks, subject to font loading/build verification. 4px spacing grid, 6/10/14px radii, restrained shadow, responsive 1240px canvas and 740px editorial column. Prefer 44px touch targets. Reduced motion and visible keyboard focus required. Use the existing shared Radix and Lucide primitives.

Migration: map semantic values into existing Tailwind aliases and CSS variables, preserving legacy selectors until their consumers are migrated. Audit the seven global CSS imports and cascade order before deleting or merging rules. Homepage, public discovery, auth, Studio and Admin must share the same system. This document specifies the approved design; global CSS and Tailwind changes are gated on the unchanged-UI visual baseline.

## Lifestyle update
Use the shared semantic lifestyle tokens in `app/lifestyle-design.css` across public and workspace surfaces. Approved charcoal #171B18, black #101010, light green #B9ED93, white #FFFFFF, neutral #F5F7F2. Keep the original brand artwork unchanged. Existing editorial and operational controls remain compatible until responsive and contrast checks are complete.
