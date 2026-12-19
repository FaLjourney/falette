[![Valchora — Wallpaper minimalis, lahir dari algoritma. 200 pola, gratis, tanpa akun.](static/brand/banner.svg)](https://valchora.vercel.app/)

# Valchora

Valchora is a free algorithmic wallpaper generator that runs entirely in
the browser. Pick a pattern and a palette, shuffle the seed, and download
a wallpaper sized exactly for your device. There is no account and
nothing is uploaded; every wallpaper is generated on your own machine.

Live at [valchora.vercel.app](https://valchora.vercel.app/). The editor is
at [valchora.vercel.app/create](https://valchora.vercel.app/create/).

Renamed from Falette to Valchora on 2026-12-20. The repository is
[FaLjourney/valchora](https://github.com/FaLjourney/valchora) and the
site lives at valchora.vercel.app; the old falette.vercel.app address
redirects there permanently (HTTP 308).

Last updated: 20 December 2026.

![The Create editor with a Pixel Sort wallpaper in the Mango palette](docs/assets/screenshot-create.svg)

![The home page](docs/assets/screenshot-home.svg)

## Example wallpapers

|                                                                                                               |                                                                                                                           |                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| ![Pixel Sort wallpaper in the Mango palette](docs/assets/example-pixel-sort-mangga.svg)<br>Pixel Sort · Mango | ![Carina Nebula wallpaper in the Aurora palette](docs/assets/example-carina-nebula-aurora.svg)<br>Carina Nebula · Aurora  | ![Dithering wallpaper in the Ember palette](docs/assets/example-dithering-bara.svg)<br>Dithering · Ember         |
| ![Skyline wallpaper in the Ceramic palette](docs/assets/example-skyline-keramik.svg)<br>Skyline · Ceramic     | ![Carina Nebula wallpaper in the Galaxy palette](docs/assets/example-carina-nebula-galaksi.svg)<br>Carina Nebula · Galaxy | ![Pixel Sort wallpaper in the Galaxy palette](docs/assets/example-pixel-sort-galaksi.svg)<br>Pixel Sort · Galaxy |

## Features

- **200 patterns**: geometric, natural, textile, astronomical, and
  everyday motifs. Each one renders from a deterministic seed, so the
  same settings always produce the same wallpaper.
- **36 palettes**, plus harmony-based shuffling (analogous,
  complementary, triadic) with separate light and dark color slots.
- **4 layer effects**: Grain, Scanlines, Reeded Glass, and Light Leaks.
- **Light and dark variants** of every wallpaper, with a side-by-side
  comparison mode and a lock-screen preview.
- **Exact device sizing**: automatic screen detection, 20 presets for
  phones, tablets, laptops, and desktops, or a custom size from 320 to
  7680 px per side.
- **Three export formats**: PNG at the chosen device resolution (up to
  a 16.7-megapixel limit; larger sizes are offered a smaller PNG or the
  SVG instead), a standalone SVG file, or the SVG source code. Light,
  dark, or both variants in one download. Files are named
  `valchora-{pattern}-{variant}-{width}x{height}-{seed}.{png|svg}`.
- **Shareable state**: the design lives in the URL hash (`v=`, `ev=`
  engine version, `p=` pattern, `s=` seed, `palette=` or `pal=` custom
  colors, `bg=`, `m=` mode, `d=` device or `w=`/`h=` size, `x=`
  parameters, `fx=` effects), so a link reproduces the exact wallpaper.
- **No backend**: the site is fully static, with no database and no
  analytics. Nothing leaves the browser.
- **Bilingual interface**: Indonesian at `/` and `/create/`, English
  at `/en/` and `/en/create/`. The URL decides the language; choosing
  one in the language menu navigates to the matching route and saves
  the preference in `localStorage` (key `falette-lang`, kept from
  before the rename).

## How it works

Each pattern is a small TypeScript module that draws SVG geometry from a
seeded random number generator and a palette resolved in the OKLCH color
space. The editor lazy-loads pattern modules on demand, so the initial
page stays light despite the 200-pattern catalog. PNG export rasterizes
the same SVG at the target resolution in the browser.

## Getting started

Requires Node.js 24.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Scripts

| Script            | Purpose                                          |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Development server                               |
| `npm run build`   | Static build into `build/` (adapter-static)      |
| `npm run preview` | Preview the production build                     |
| `npm run check`   | Type-check with svelte-check (TypeScript strict) |
| `npm run lint`    | Prettier check + ESLint                          |
| `npm run format`  | Format the codebase with Prettier                |
| `npm run test`    | Unit tests with Vitest                           |

## Tech stack

SvelteKit 3 with Svelte 5 and TypeScript 6 (strict mode), built by
Vite 8 and prerendered with `@sveltejs/adapter-static`. There is no
server, database, or API. Tests run on Vitest; code style is enforced by
ESLint and Prettier. Fonts (Unbounded, Manrope, JetBrains Mono)
are self-hosted via Fontsource, so the site makes no requests to Google
Fonts. Interface icons are inline [Lucide](https://lucide.dev) SVG paths
(ISC license), with no icon font and no CDN.

## Project structure

```
src/lib/engine/      Pure SVG rendering engine (seeded, OKLCH)
src/lib/patterns/    201 pattern modules (200 catalog + hidden Diamonds) + metadata
src/lib/effects/     4 layer effects
src/lib/palettes.ts  36 curated palettes
src/lib/create.ts    Device presets, harmonies, export limits
src/lib/components/  Navbar, Studio, Gallery, pickers, Logo, Icon
src/routes/          Home page and the Create editor
docs/                Product requirements and design system
```

Pattern modules are loaded lazily per selection; `patterns/meta.ts`
holds the lightweight metadata the picker and gallery need, and a test
keeps it in sync with the modules. Changing engine or pattern output
requires bumping `ENGINE_VERSION` in `src/lib/engine/render.ts`
(currently 9, which snaps numeric parameters onto their `min + k·step`
grid) so shared links stay reproducible; the version travels in the
hash as `ev=`.

## Deployment

The production site is deployed on Vercel from the `main` branch
(`vercel.json` points the build output at `build/`). Because the site is
fully static, it can be hosted anywhere that serves files.

## Documentation

- [Home PRD](docs/PRD-Home.md)
- [Design system](docs/design-system.md)
- [Product decisions Q1–Q23](docs/keputusan-Q1-Q23.md)

## License

The code is released under the [GNU Affero General Public License
v3.0](LICENSE) (AGPL-3.0). Wallpapers you create with Valchora are not
covered by that license; they are yours to use freely, including
commercially, with no attribution required.
