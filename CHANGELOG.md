# Changelog

All notable changes to Valchora are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- Create page no longer triggers page scroll: the visually hidden live
  region sat after the one-screen layout and extended the scrollable area,
  and the phone canvas minimum height overrode the short-landscape rule.

### Changed

- Domain Warp, Pixel Sort, Tie-Dye, and Mosaic now use the shared `noise`
  engine module instead of hand-rolled value noise, tuned to keep their
  visual character. Parameters are unchanged, but the image for a given
  seed changes for these four patterns.
- Ten patterns (Argyle, Circle Packing, Marbling, Holographic, Overlapping
  Circles, Ribbons, Street Map, Southern Cross, Zellige, Terrazzo) now clip
  shapes exactly at the canvas edge through the `geometry` module instead of
  relying on viewport clipping, so downloaded SVGs match the on-screen
  render. Seeds, parameters, and appearance are unchanged.

- Thirteen patterns replaced with new versions (Bauhaus, Blobs, Circles,
  Low-poly, Mesh gradient, Papercut, Phyllotaxis, Pine forest, Radial burst,
  Stripes, Topography, Truchet, Voronoi), backed by new `geometry` and
  `noise` engine modules. Their parameter schemas changed, so old shared
  links for these patterns lose their parameters; `ENGINE_VERSION` is now 10.

- Node.js is pinned to 24 (`engines` and `.nvmrc`), matching the SvelteKit,
  Vitest, and `@types/node` requirements; `packageManager` records npm 10.9.4.
- Lint (`prettier --check` and ESLint) is now part of the Vercel build gate,
  alongside type checking, tests, and the production build.
- Security headers: explicit `Strict-Transport-Security` and CSP
  `script-src-attr 'none'` added in `vercel.json`.
- `/index.html` permanently redirects to `/`.

## [0.1.0] - 2026-12-20

### Added

- First tagged release of the algorithmic wallpaper generator: 200 patterns,
  36 palettes, 4 layer effects, PNG and SVG export, no account.
- Indonesian and English routes (`/` and `/en/`, each with a Create page).
- Security headers in `vercel.json` (strict CSP, `nosniff`, no-referrer,
  Permissions-Policy, `X-Frame-Options: DENY`).

### Changed

- Renamed from Falette to Valchora, including the repository, the
  valchora.vercel.app domain, and the logo.
- Code licence changed from MIT to AGPL-3.0-only; wallpapers generated with
  Valchora remain free to use, including commercially.
