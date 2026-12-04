# Brand

## Bro (mascot) — temporary in-house artwork

An **original** retro robot-builder character, inspired by the general look of vintage Japanese animation (bold outlines, flat colors, expressive eyes) without copying any existing character:

- Gold hard hat with a center ridge stripe and a **robot antenna bulb** (pulses in loading state)
- Swept black forelock and side tuft (signature silhouette), **hex-bolt ears**
- Friendly eyes, confident wink, open smile, rosy cheeks
- Muted blue overalls, white tee, pocket protector with pencils and a ruler, tape measure on the hip
- Hammer in one hand, thumbs-up with the other
- Thick `#202C39` outlines, flat palette from the design tokens

Source of truth: `src/components/brand/bro.tsx` (`<Bro variant="full|head" mood="wink|happy|thinking|neutral" mono animated />`, `<BroAppIcon />`, `<BidBroWordmark />`).

### Asset slots (`public/brand/`)

| File | Use | Status |
|---|---|---|
| `bro-full.svg` | Hero, marketing | Placeholder |
| `bro-head.svg` | Wordmark, nav | Placeholder |
| `app-icon.svg` | Favicon, PWA, app stores | Placeholder |
| `bro-full-mono.svg`, `bro-head-mono.svg` | One-color print/stamp | Placeholder |
| `ask-bro-avatar.svg` | Ask Bro panel | Placeholder |
| `bro-loading.svg`, `bro-empty.svg`, `bro-success.svg` | States | Placeholder |

Regenerate with `npx tsx --tsconfig tsconfig.scripts.json scripts/export-brand.tsx`. When final artwork arrives, either replace the SVG paths inside `bro.tsx` (keeps all variants working) or drop finished files into `public/brand/` with the same names and swap `<Bro>` usages for `<img>`. Keep viewBoxes `0 0 280 340` (full) and `50 12 160 186` (head).

Usage rule: mascot on marketing, onboarding, empty/success states and Ask Bro. Keep it out of dense professional dashboards (Pro shows it only in the wordmark and empty states).

## Tagline

**Imagine it. Price it. Build it.**

## Tokens

Primary `#344F68` · Secondary `#64849D` · Light blue `#DCE7EF` · Background `#F6F7F9` · Surface `#FFFFFF` · Text `#202C39` · Muted `#667585` · Border `#DFE5EB` · Gold `#E8B65D` (gold text uses `#7A5718` for contrast). Semantic success/warning/danger/info each have a text color and a soft background chosen for AA contrast. Defined once in `src/app/globals.css`.

Typography: Geist Sans / Geist Mono (self-hosted via the `geist` package). Radius 8px. Minimal motion; `prefers-reduced-motion` honored.
