# Valchora Product Requirements — Home and Create

Product requirements for Valchora as it is live today: the Home page and
the Create editor.

- **Version:** 20 December 2026 (English rewrite of 19 December 2026,
  aligned with the live product; rename and audit fixes applied
  20 December 2026).
- **Product owner:** FaL.
- **Live addresses:** Home at <https://valchora.vercel.app/>, Create at
  <https://valchora.vercel.app/create/>. Vercel is the official host;
  canonical URLs, Open Graph URLs, `robots.txt`, and `sitemap.xml` all
  point there.
- **File name:** this document keeps its historical file name,
  `PRD-Home.md`, although its scope now covers Create as well.
- **Rename:** Falette became Valchora on 2026-12-20. The repository
  is `FaLjourney/valchora` and the site lives at
  valchora.vercel.app; the old falette.vercel.app address redirects
  there permanently (HTTP 308). Historical references below keep the
  old name where they quote the past.

This document supersedes the Home-only PRD of 14 December 2026, which in
turn replaced the Home section of the original Falette PRD of
4 December 2026. Decisions Q1–Q23 (`docs/keputusan-Q1-Q23.md`) still
apply except where this document marks them superseded. The design
system (`docs/design-system.md`) remains the visual reference for Home.

**How to read superseded markers.** Where an earlier decision or
statement has been overtaken by the live product, the old content is not
silently deleted. It is kept in a note beginning "**Superseded**",
stating what changed and what replaced it. Anything not marked
superseded is still a requirement, even where a "known gap" note says
the current code does not meet it yet.

## 1. Summary

Valchora is a free, minimalist algorithmic wallpaper generator that runs
entirely in the browser. There is no account, nothing is uploaded, and
every wallpaper is generated on the visitor's own machine.

Home is the first page. Visitors use the generator in Studio, compare
light and dark in Preview, browse variations in Explore and the
Gallery, and then move to Create to make a wallpaper at their exact
device size.
Create is the full editor: device sizing, the complete pattern and
palette catalogs, pattern parameters, layer effects, custom colors, and
PNG, SVG, and SVG-code export.

In one sentence: minimalist wallpapers from an algorithm, made in the
browser, free, with no account.

### Current state at a glance

| Fact              | Live state (19 December 2026)                                        |
| ----------------- | -------------------------------------------------------------------- |
| Patterns          | 200 in the catalog, each deterministic from a seed                   |
| Palettes          | 36 curated palettes                                                  |
| Layer effects     | 4: Grain, Scanlines, Reeded Glass, Light Leaks                       |
| Gallery           | 100 variations (not 100 patterns)                                    |
| Device sizing     | Automatic screen detection, 20 presets, Custom 320–7,680 px per side |
| Export (Create)   | PNG, SVG file, or SVG source code; Light, Dark, or Both variants     |
| Export (Home)     | SVG download from Studio                                             |
| Price and account | Free, no account, no download limit                                  |
| Languages         | Indonesian at `/` + `/create/`; English at `/en/` + `/en/create/`    |
| Hosting           | Static site on Vercel; GitHub Pages unpublished                      |

> **Superseded (scope).** The 14 December 2026 PRD covered Home only
> and stated that Create was waiting for a prototype and a rewritten
> Create plan, with Q21 unanswered. Create is now built and live at
> <https://valchora.vercel.app/create/>, so this document specifies both
> pages. Q21's premise — that Compare, zoom, and related Create
> behavior were still waiting — no longer holds: Compare and zoom are
> live in Create. Undo does not exist in either page and must not be
> promised.

> **Superseded (hosting).** GitHub Pages was previously a live mirror.
> It was unpublished on 19 December 2026; Vercel is the only official
> address. The `.github/workflows/pages.yml` workflow file still exists
> in the repository — removing it is a manual step for the owner
> (the GitHub App used by the agent has no workflows permission) — and
> a few code comments still describe Pages as a mirror. Neither changes
> the official address above.

## 2. Goals and non-goals

Goals:

- A visitor understands the product within the first screen and can try
  the generator without leaving Home.
- A visitor can check three things themselves: the pattern can be
  changed, both the light and dark results work as a lock screen, and
  the download works.
- A visitor who is ready to make a wallpaper at their device size is
  directed to Create with the design they are looking at carried over.
- In Create, a visitor can size the wallpaper exactly to their device
  (detected screen, preset, or Custom), adjust pattern, parameters,
  effects, and colors, and export PNG, SVG, or SVG code in the Light,
  Dark, or Both variants.
- The whole site is available in Indonesian and English, in light and
  dark website themes, and is comfortable on phones from 360 px wide.

Non-goals:

- Home does not replace Create. Custom sizes, PNG export, copying SVG
  code, and full palette editing are Create's job.
- The Gallery is not a pattern shop. There is no sorting, favorites,
  badges, pricing, or large preview modal in the Gallery. (Pattern
  search exists inside the pattern picker dialog; see GAL-01.)
- No data collection. No account, cookies, or third-party trackers.
  Analytics remains an open decision (Q3); the current state is none.

## 3. Users and primary tasks

The primary user is the owner of a phone, tablet, or computer who wants
a minimalist wallpaper that fits their device, without installing an
app and without creating an account.

Primary tasks, in order:

1. See example results and understand the product.
2. Change the pattern, palette, and Light/Dark/Compare mode in Studio.
3. Shuffle the seed until a liked variation appears.
4. Compare light and dark against a lock screen.
5. Browse other variations and load one into Studio.
6. Download the SVG from Studio, or continue to Create for PNG, SVG
   code, exact device sizing, parameters, effects, and custom colors.

## 4. Product and design principles

- **The product is the visual material.** Generator patterns are the
  main image of every section; the UI is quieter than the wallpaper.
- **One job per section.** Studio tries the generator, Preview
  compares light and dark, Explore shows variations, Gallery is where
  a variation is chosen, Features explains, How It Works explains what
  the demo cannot show, and FAQ answers questions.
- **Honest and measurable.** The Gallery holds 100 variations drawn
  from the 200-pattern catalog, written "100 variations" /
  "100 variasi" — never "100 patterns" for the Gallery. The catalog
  itself is 200 patterns and may be stated as such (the hero stats and
  the pattern picker do). No feature is promised before it exists;
  Create features are referred to Create.
- **PRD colors stay.** Cream, cyan, pink, purple, coral, and yellow
  are the brand colors; one quiet dominant color per section; no
  gradients in the UI chrome.
- **Labels follow the reader's language.** Menus, sections, and
  controls are Indonesian in the Indonesian view and English in the
  English view. The product names Valchora, Studio, and Create are not
  translated.
- **Website theme is separate from wallpaper mode.** Changing the page
  theme does not change the wallpaper's Light/Dark/Compare mode, and
  vice versa.
- **One visual language per page.** Home uses soft rounded cards and
  buttons with soft UI shadows; hard offset shadows are reserved for
  wallpaper display frames. Create uses its own single language
  throughout — square corners, thin 1 px borders on panel, canvas,
  zoom, and mode frames, hard shadows only on selected
  Device/Pattern/Color items and the Download hover state. Tokens from
  one page's language are not mixed into the other.

> **Superseded (honesty numbers).** The 14 December 2026 text described
> the Gallery as "100 variations from 4 MVP patterns" and Studio as
> offering those same 4 patterns. The catalog has since grown to 200
> patterns and 36 palettes; the Gallery's 100 variations are a fixed,
> deterministic selection across that catalog. The honesty rule itself
> is unchanged: variations are called variations.

## 5. Identity

- **Logo:** a geometric block letter V plus one separate coral
  `#FF6B6B` square at the lower right. The V is black in the light
  theme and white in the dark theme; the coral square is constant. The
  official mark is vector SVG geometry (`src/lib/components/Logo.svelte`,
  with `static/brand/logo-terang.svg` and `logo-gelap.svg` as brand
  sources). It appears in both navbars beside the "Valchora" wordmark,
  small in the Home footer, and as a favicon that follows the browser
  color scheme.
- **Typography:** Unbounded for display text (hero title, section
  headings, logo wordmark, card titles, lock-screen clock, closing
  CTA); Manrope for interface text on Home and Create; JetBrains Mono
  for technical detail such as seeds, counts, and small labels. All
  fonts are self-hosted variable fonts via Fontsource; the site makes
  no requests to Google Fonts or any other CDN, and every font
  declaration has a correct fallback stack.
- **Brand colors:** cream `#FFF6DC`, cyan `#3ECFEA`, pink `#FF9CE0`,
  purple `#5B2BE0`, coral `#FF6B6B`, yellow `#FFC94A`. Semantic
  tokens, per-section tints, and computed contrast follow the design
  system.
- **Icons:** inline Lucide SVG paths (ISC license); no icon font, no
  CDN.

> **Superseded (fonts).** The 14 December 2026 text required the three
> fonts to be embedded as subset woff2 inside a single-file prototype
> page. The live site is a SvelteKit build; fonts are self-hosted via
> Fontsource instead. Inter was added for Create on 16 December 2026,
> then removed on 20 December 2026 when the interface font was
> unified on Manrope. Section headings also moved from Manrope 800 to
> Unbounded. The underlying requirement — no external font requests,
> correct fallbacks — is unchanged.

## 6. Home page structure

Sections from top to bottom:

1. Navbar
2. Hero (with Studio directly below it)
3. Studio
4. Preview
5. Explore (Jelajahi)
6. Gallery
7. Features
8. How It Works
9. FAQ
10. Closing CTA
11. Footer

There is no separate Patterns section; patterns are found through the
Gallery and the pattern picker. There is no wave divider, marquee, or
reading progress bar. Home always opens in the light website theme.
Language comes from the URL: `/` and `/create/` are Indonesian,
`/en/` and `/en/create/` are English, and the language menu navigates
to the matching route (keeping the hash). An explicit language choice
is saved as a preference in `localStorage` (key `falette-lang`, kept
from before the rename); the saved preference and the browser language
never change what a URL renders, and there is no automatic redirect
from the root. No cookies are used.

> **Superseded (initial theme).** The 14 December 2026 text (NAV-04)
> required the page to follow the system theme from before first paint
> and to keep following system changes until the visitor chose
> manually. The live behavior is the opposite: every visit opens in
> light mode, set before paint in `src/app.html` and reasserted on
> mount, and only the theme toggle changes it.

## 7. Home requirements by section

### NAV — Navbar

- **NAV-01** A floating pill navbar containing the V logo + Valchora
  wordmark linking to Home, links to Studio, Gallery, Features, and
  FAQ, an Explore dropdown, a theme toggle, and an accent "Start
  Create" button.
- **NAV-02** The Explore dropdown contains Home, Preview, Explore,
  Patterns (which leads to the Gallery), and How It Works, plus a
  Language group with an Indonesia/English dropdown.
- **NAV-03** The language dropdown marks the active language with a
  check and background; choosing the other language navigates to the
  matching route (`/` ↔ `/en/`, `/create/` ↔ `/en/create/`, hash
  preserved) and saves the preference in `localStorage`. Internal
  links keep the active language's prefix.
- **NAV-04** The theme toggle switches the website theme between light
  and dark. Every visit opens in light mode (see the superseded note
  in §6), set by an inline pre-paint script so there is no flash of
  the wrong theme.
- **NAV-05** Scroll-spy marks the active section with `aria-current`.
  _Known gap (19 December 2026): the current navbar marks the active
  section visually only; `aria-current` is not yet rendered._
- **NAV-06** On phones the navbar becomes a burger menu; the Start
  Create CTA stays visible in compact form; the Explore and language
  dropdowns are reachable from the burger menu.
- **NAV-07** The whole navbar is keyboard-operable: visible focus,
  arrow/Home/End/Escape in dropdowns, correct `aria-expanded`.
- **NAV-08** Touch targets are at least 44 px.

### HERO — Hero

- **HERO-01** A compact hero: an Unbounded title with a live pattern
  chip inside the title, one promise sentence, a primary "Try the
  studio" CTA scrolling to Studio, and a secondary "Explore 100
  variations" link to the Gallery.
- **HERO-02** The pattern chip in the title shows a real generator
  pattern and changes with the currently active design.
- **HERO-03** One compact stats row shows 100 variations in the
  gallery, 36 color palettes, 200 patterns, and 0 accounts needed.
  Every number in the row must match the live catalog.
- **HERO-04** Parallax is light decoration in the hero (and Preview)
  only, and is off under `prefers-reduced-motion`.

> **Superseded (hero CTA and stats).** The 14 December 2026 text
> (HERO-01, HERO-03) required one primary "Start Create" CTA with a
> text link to Studio, and explicitly no statistics row. The live hero
> leads with Studio, links secondarily to the Gallery, and shows the
> four-stat row above. The honesty constraint behind the old rule
> survives as the requirement that every stated number match the
> catalog.

### STD — Studio

Studio is a working generator demo, not a mockup image.

- **STD-01** The visitor can choose any of the 200 catalog patterns.
  The panel shows 4 featured patterns, drawn randomly once per page
  session (the selected pattern is always among them), plus a
  "See all patterns (200)" button opening the pattern picker dialog
  with name search and category filters (Landscape, Gradient,
  Geometry, Tiles & Textiles, Organic, Math, Lines & Flow, Retro
  Digital, Sky & Weather).
- **STD-02** The visitor can choose from the 36 curated palettes and
  see their color slots. The panel shows 12 palettes (a selected
  palette outside the 12 replaces the last row so it stays visible),
  plus a "See all palettes (36)" button opening a searchable palette
  picker.
- **STD-03** Wallpaper modes Light, Dark, and Compare are available as
  a segment; the terms are always exactly those three words
  (Terang/Gelap/Bandingkan in the Indonesian view).
- **STD-04** Shuffle changes the seed only; pattern, parameters, and
  palette stay (Q15). The seed is shown and can be copied.
- **STD-05** The result is shown as a lock screen with a live clock in
  the visitor's time and the active language's format; the clock
  overlay is preview-only and is never part of a download.
- **STD-06** Download SVG downloads the design currently shown, named
  per EXP-05: `valchora-{pattern}-{variant}-{width}x{height}-{seed}.svg`.
  In Compare mode the downloaded variant is Light; in Dark mode it is
  Dark.
- **STD-07** The link to Create carries the design currently shown —
  pattern, seed, palette or custom colors, background, parameters, and
  layer effects — in the URL hash. Device size and display mode are
  not carried (Q17).
- **STD-08** Advanced controls are present without crowding the main
  ones: a device choice (Phone 720×1560, Tablet 1200×1600, Desktop
  1920×1200), one parameter slider following the pattern's parameter
  schema (the Layers parameter when the pattern has one, otherwise its
  first numeric parameter; no slider when the pattern has no numeric
  parameter, Q16), and pattern zoom from 100% to 170%. There is no
  slider that does not change the result.
- **STD-09** Subtle tilt applies only to a precise pointer on desktop;
  it is off for touch and under `prefers-reduced-motion` (Q20).
- **STD-10** Copying SVG code and PNG export are not Studio features;
  both are referred to Create.
- **STD-11** Keyboard shortcuts on Home: R shuffles, L toggles between
  Light and Dark, D downloads the SVG. Shortcuts do not fire while
  typing in a field or while a picker dialog is open.

> **Superseded (Studio catalog).** The 14 December 2026 text (STD-01)
> limited Studio to 4 MVP patterns (Arcs, Hills, Waves, Gradient). All
> 200 patterns and all 36 palettes are now selectable in Studio through
> the featured rows and picker dialogs. STD-11 is new live behavior
> (also advertised in Features); it adds no decision beyond recording
> what the live page does.

### PRV — Preview

- **PRV-01** One and the same design is shown light and dark with a
  comparison slider the visitor can drag, labeled Light/Dark
  (Terang/Gelap). Previous/next buttons step the previewed pattern
  through the catalog.
- **PRV-02** The slider is the only motion in this section; there is
  no Preview parallax beyond the shared decorative shapes (Q20).
- **PRV-03** Automatic slider motion is opt-in via a play/pause
  button; it never starts on its own and does not run under
  `prefers-reduced-motion`.

> **Superseded (Preview autoplay).** The 14 December 2026 text
> (PRV-03) described automatic slider motion that stops after the
> first interaction, off-screen, or on an inactive tab. The live
> behavior is a manual play/pause toggle that starts stopped. The
> old stop conditions are therefore moot; if autoplay ever returns,
> they apply again.

### JEL — Explore (Jelajahi)

- **JEL-01** Explore shows a row of 12 selected variation cards from
  different pattern families, below Preview, drawn from the same
  100-variation catalog as the Gallery.
- **JEL-02** On wide screens (>1020 px) the section is pinned and
  vertical scrolling moves the row sideways, with a progress bar; the
  section heading explains the motion.
- **JEL-03** At 1020 px and below — tablet and phone — the row is
  swiped natively, with touch-specific heading text and a progress bar
  following the swipe position. Widening the screen again restores the
  pinned behavior.
- **JEL-04** Mouse drag, arrow buttons, and keyboard focus on the
  cards also move through the row in both modes; a drag must not
  accidentally activate a card on release.
- **JEL-05** If sticky positioning proves not to stick in the browser
  or webview opening the page, the pin is released automatically and
  the row switches to native swipe; the section must never become
  empty space or an immovable row. The same native fallback applies
  under `prefers-reduced-motion`. `overflow-x:hidden` on the body is
  forbidden as the mechanism; use `overflow-x:clip`.
- **JEL-06** Clicking a card loads that variation into Studio and
  scrolls to it.

### GAL — Gallery

- **GAL-01** A quiet gallery: a grid of variation cards with a pattern
  filter button (opening the pattern picker dialog with search and
  category filters, including an "All patterns (200)" choice) and
  Light/Dark display toggle buttons that switch every card's variant.
- **GAL-02** Honest labels state that the contents are variations, for
  example "100 variations" and "Showing 24 of 100 variations", with a
  Load more button revealing 24 at a time.
- **GAL-03** A card shows the pattern image, pattern and palette
  names, and the variant. No repeated text button on every card; labels
  stay clean.
- **GAL-04** Clicking a card loads the variation into Studio. No
  sorting, favorites, badges, seed on the card, or large preview
  modal.

> **Superseded (Gallery filter mechanism).** The 14 December 2026 text
> (GAL-01, and the non-goals in §2) described family filter chips and
> excluded search from the Gallery. With 200 patterns, the filter is
> now the shared pattern picker dialog, which includes name search and
> category filters. The quiet-gallery constraints in GAL-03 and GAL-04
> are unchanged.

### FIT — Features

- **FIT-01** Six feature cards in a numbered grid: Studio on this
  page, Light/Dark/Compare, Shuffle with recorded seed, the
  100-variation Gallery, keyboard shortcuts, and the Layers and Zoom
  sliders.
- **FIT-02** Features copy need not follow the original PRD, but must
  be honest: it must not promise features removed from the Gallery, an
  Undo that does not exist, or copying SVG code on Home.

> **Superseded (Features hierarchy).** The 14 December 2026 text
> (FIT-01) required a hierarchy — two lead features proven with small
> generator visuals, the rest a compact list — and explicitly not six
> equal cards. The live section is six numbered cards. The honesty
> rule in FIT-02 is unchanged.

### CRK — How It Works

- **CRK-01** Three steps — Choose a pattern, Adjust, Download —
  explaining the path from Gallery or Studio to a downloaded SVG, and
  referring exact sizing and PNG to Create where the copy touches
  them.
- **CRK-02** No pinned scrolling in this section.

> **Superseded (How It Works content).** The 14 December 2026 text
> (CRK-01, CRK-03) required the section to explain the invisible
> mechanics — deterministic seed with a numeric example such as
> `42137` and two identical images, device sizing, PNG versus SVG —
> with no pattern imagery. The live section is the three-step summary
> above with small illustrative graphics. The seed explanation itself
> lives in the FAQ and Studio; the deterministic-seed requirement is
> unchanged (see TEK-02).

### FAQ — Frequently asked questions

- **FAQ-01** Six product questions, including installing on a phone
  (Android wallpaper flow and iPhone Photos/Settings flow, Q22),
  PNG versus SVG, screen sizes not in the list (answered with Create's
  Custom range, 320–7,680 px per side), what a seed is, and whether
  data is sent to a server.
- **FAQ-02** Answers may be brief, but facts must not be lost; PNG and
  custom sizes are referred to Create.

### CTA — Closing CTA and footer

- **CTA-01** The closing CTA shows a stack of Valchora's own pattern
  cards (Arcs, Waves, Hills in the current design's palette) beside
  one action: Create, carrying the current Studio design in the hash
  (STD-07).
- **CTA-02** The footer is one small line: logo + "Valchora",
  "© {year} Valchora. Made by FaL.", and an AGPL-3.0 license link, with at
  least 4.5:1 contrast and no additional menu (Q4, Q19). The footer is
  not changed without the owner's explicit instruction.

> **Superseded (CTA background).** The 14 December 2026 text (CTA-01)
> required the CTA to use a Falette pattern as its background. The live
> CTA uses the pattern card stack described above. The single-action
> rule is unchanged.

## 8. Create requirements

Create is the full editor at <https://valchora.vercel.app/create/>
(English at <https://valchora.vercel.app/en/create/>). It
opens in light website theme like Home, in the language of its URL,
with a random
seed when no hash is present, and with the visitor's detected screen
size selected when the hash does not specify a device.

### CRT — Layout and canvas

- **CRT-01** Create fits one screen with no page scrolling. The canvas
  area and the control panel (desktop) or summary bar and bottom sheet
  (tablet/phone, ≤1023 px) share the viewport height below the navbar.
- **CRT-02** There is no visible heading or text above the canvas; the
  page title exists for assistive technology only. Above the canvas
  sit exactly two control groups in one row: zoom controls on the
  left (zoom out, percentage reset, zoom in; 50%–300%, with drag to
  pan while zoomed) and the Light/Dark/Compare mode segment on the
  right. The mode controls live outside the panel; the panel has no
  Mode section.
- **CRT-03** The canvas shows the wallpaper at the chosen device
  aspect ratio, in one sheet for Light or Dark and two sheets
  (side by side, or stacked when that is larger) for Compare, each
  captioned with its variant. A lock-screen clock overlay (live date
  and time, home indicator on phone/tablet ratios) is preview-only and
  never part of an export.
- **CRT-04** The Create navbar contains the logo + wordmark linking
  Home, a Home link, an Indonesia/English language dropdown, and the
  theme toggle. On tablet/phone it is a square full-width bar while no
  bottom sheet is open and a capsule while a sheet is open; this is an
  explicit exception, not permission for capsules elsewhere.
- **CRT-05** Panel section heights do not change when switching
  options inside them (Device, Color, and Export keep fixed content
  heights; reserved empty space is acceptable), rows share symmetric
  left/right edges, and scrolling that is not needed is removed by
  fixing its trigger, not by compacting contents.

### DEV — Device panel

- **DEV-01** Five categories: Phone, Tablet, Laptop, Desktop, Custom.
  The four device categories hold 20 presets in total, 5 per category,
  representing real circulating sizes without duplicates.
- **DEV-02** Screen detection is mandatory and auto-selected: on load,
  the visitor's screen (screen size × device pixel ratio, read in
  portrait on phone/tablet) is detected; if it matches a preset within
  1% that preset is selected and labeled "Detected", otherwise a
  "This screen · Detected" entry with the exact size is offered and
  selected. Detection keeps following rotation, monitor, and scaling
  changes without seizing a device choice the visitor has made, and
  the Custom fields pre-fill with the detected size until manually
  edited.
- **DEV-03** Custom accepts width and height from 320 to 7,680 px per
  side, with an orientation swap button. Out-of-range values show a
  warning, keep the preview on the last valid size, and disable
  export until fixed.

### PAT — Pattern panel

- **PAT-01** All 200 patterns are selectable: 4 featured patterns
  (random per page session, selected always shown) plus the pattern
  picker dialog with search and category filters, shared with Studio.
  Pattern modules load lazily, one chunk per pattern; only patterns
  displayed or used are downloaded. The default pattern
  (Hills) is bundled statically so prerendered pages carry its SVG.
- **PAT-02** Every parameter in the selected pattern's schema is
  editable (numeric sliders and choice segments). Choosing a different
  pattern resets parameters to that pattern's defaults.
- **PAT-03** The seed is shown in an editable field; Shuffle (button
  or R key) replaces it with a new random seed and changes nothing
  else.
- **PAT-04** The 4 layer effects — Grain, Scanlines, Reeded Glass,
  Light Leaks — can each be toggled on any pattern with a strength
  slider (0–100%). Effects are part of the design state and the hash
  (`fx=`).

> **Superseded (Q6, layer effects).** Q6 left layer effects open
> ("not in MVP; optional in Phase 3") and the 14 December 2026 PRD
> listed them as an open question. They are live: 4 effects, including
> Reeded Glass, which Q6 did not name.

### COL — Color panel

- **COL-01** The 36 curated palettes are selectable: 12 shown in the
  panel (selected always visible) plus the searchable palette picker.
- **COL-02** Harmony shuffling generates custom colors from a chosen
  harmony — Analogous, Complementary, or Triadic — keeping the current
  number of color slots. Colors are resolved in the OKLCH color space;
  each slot shows its light and dark resolution split.
- **COL-03** Color slots (1–5) are individually editable by color
  picker or HEX code, and can be added or removed within that range.
- **COL-04** Background is Automatic by default, or Manual with a HEX
  color. A manual background too close to a pattern color raises a
  contrast warning.

### EXP — Export panel

- **EXP-01** Format is PNG or SVG. PNG rasterizes the same SVG in the
  browser at the chosen device resolution, up to the 16.7-megapixel
  limit in EXP-04; above that limit the full-size PNG is not produced
  and the smaller-PNG or SVG fallback is offered instead.
- **EXP-02** Variant is Light, Dark, or Both. Both downloads two
  files, one per variant, with a delay between them so the browser
  does not block the second as an automatic multiple download (the
  browser may still ask once for multiple-download permission).
- **EXP-03** When SVG is chosen, the SVG source code for the chosen
  variant(s) is shown in a read-only code box with a Copy code button.
- **EXP-04** Oversized PNGs are guarded: above the browser PNG pixel
  limit (16.7 megapixels) or after a failed render, the panel offers
  a smaller PNG or the SVG instead of failing silently.
- **EXP-05** Download file names follow
  `valchora-{pattern}-{variant}-{width}x{height}-{seed}.{png|svg}`.
- **EXP-06** There is no Share or Copy-link button; sharing is the URL
  itself, whose hash carries the full state (HASH-01).

### HASH — State in the URL

- **HASH-01** Create state lives in a versioned URL hash
  (`#v=1&ev=…&p=…&s=…&palette=…` or `pal=…&bg=…&m=…&d=…` or
  `w=…&h=…&x=…&fx=…`): hash version, engine version (`ev=`), pattern,
  seed, palette or custom colors, background, mode, device preset or
  exact size, parameters, and effects. Numeric parameters are snapped
  onto their `min + k·step` grid when read, so fractional hash values
  cannot break a pattern. The hash updates in
  place as the design changes, so a copied link reproduces the exact
  wallpaper. Legacy hash formats and legacy pattern/device IDs from
  earlier versions remain readable, including the hidden legacy
  Diamonds pattern, which is not in the 200-pattern catalog but still
  renders from old links.

## 9. Language and terminology

| Indonesian                        | English                            | Note                                   |
| --------------------------------- | ---------------------------------- | -------------------------------------- |
| Beranda                           | Home                               | Navigation label                       |
| Studio                            | Studio                             | Feature name, not translated           |
| Pratinjau                         | Preview                            |                                        |
| Jelajahi                          | Explore                            | Navbar dropdown and horizontal section |
| Galeri                            | Gallery                            | The only catalog                       |
| Fitur                             | Features                           |                                        |
| Cara Kerja                        | How it works                       |                                        |
| Terang / Gelap / Bandingkan       | Light / Dark / Compare             | Wallpaper modes                        |
| Perangkat / Pola / Warna / Ekspor | Device / Pattern / Color / Export  | Create panel sections                  |
| Keduanya                          | Both                               | Export variant                         |
| Acak, Unduh, Salin, Muat lagi     | Shuffle, Download, Copy, Load more | Verbs                                  |
| 100 variasi                       | 100 variations                     | Not "100 patterns" for the Gallery     |
| 200 pola                          | 200 patterns                       | The catalog itself                     |
| Valchora, Create, FAQ             | Valchora, Create, FAQ              | Product and feature names              |

The active language switches all interface text, including card
labels, filters, the lock-screen clock, and toasts. Claims are equally
honest in both languages. Effect names are localized where the live
copy does so (for example Reeded Glass / Kaca bergaris, Light Leaks /
Bocoran cahaya); Grain and Scanlines keep their names in both.

## 10. Responsive behavior and accessibility

- **RSP-01** Minimum width 360 px with no horizontal page scrolling
  (Q23); tested at 360, 390, 768, and 1280 px, both themes, both
  languages. Create also fits one screen height with no page
  scrolling at every width (CRT-01).
- **RSP-02** The phone order is the primary experience: result first,
  change one thing, download or Create reachable quickly. In Create on
  tablet/phone, a four-box summary bar (Device, Pattern, Color,
  Export) opens each panel section as a bottom sheet, with Shuffle and
  Download in a sticky footer.
- **RSP-03** Touch targets are at least 44 px; primary controls at
  least 48 px.
- **AKS-01** Semantic HTML, visible focus with at least 3:1 outline
  contrast, and meaning never conveyed by color alone.
- **AKS-02** Text contrast at least 4.5:1 in both themes; component
  boundaries and focus at least 3:1, including `--color-border-strong`
  in the dark theme.
- **AKS-03** Every interaction is keyboard-operable, including
  dropdowns, mode segments, the Preview slider, the Explore row, and
  the picker dialogs (native modal dialogs: Escape closes, focus is
  contained and returned).
- **AKS-04** `prefers-reduced-motion` disables parallax, tilt, the
  Explore pin, and automatic slider motion.

## 11. Technical requirements

- **TEK-01** Stack: SvelteKit 3, Svelte 5, TypeScript 6 strict,
  Vite 8, `@sveltejs/adapter-static`; every page prerendered, no
  server, database, or API (Q2). Development requires Node.js 24.
  Static hosting on Vercel at valchora.vercel.app (Q7);
  trailing-slash URLs (`/create/`, `/en/`, `/en/create/`). A strict
  Content-Security-Policy is served from `vercel.json`
  (`default-src 'none'`, own assets only; inline script/style still
  allowed for the prerendered pages), together with `nosniff`,
  `no-referrer`, a restrictive Permissions-Policy, and
  `X-Frame-Options: DENY`.
- **TEK-02** The repository engine is the only engine; prototype
  generators and palettes are visual references only. Patterns are
  deterministic from the seed. Changing engine or pattern output
  requires bumping `ENGINE_VERSION` (currently 9; version 9 snaps
  numeric parameters onto their `min + k·step` grid) so shared links
  stay reproducible. The version is written into the hash as `ev=`;
  links without `ev=` or with an older version render with the current
  engine. There are 201 pattern modules — the 200-pattern catalog
  plus the hidden legacy Diamonds — and pattern metadata
  (`patterns/meta.ts`) is kept in sync with them by test.
- **TEK-03** Fonts are self-hosted via Fontsource; no external font
  requests. No icon font or CDN.
- **TEK-04** Design-system tokens are the single source of visual
  values; no raw hex/rgb in components. _Known deviation (19 December
  2026): a few decorative shapes and feature-icon colors in the Home
  page component still carry raw hex values._
- **TEK-05** No account, cookies, analytics, or third-party trackers
  in the current build (Q3 remains open as a decision; the current
  state is none). The only web storage is the language preference in
  `localStorage` (key `falette-lang`), written only when the visitor
  explicitly picks a language; it never overrides the URL.
- **TEK-06** Code license AGPL-3.0 (changed from MIT on 19 December
  2026). Wallpapers a visitor creates are not covered by that license;
  they are theirs to use freely, including commercially, with no
  attribution asked.

> **Superseded (CSP and wallpaper license wording).** An earlier
> revision of this document stated the live build ships no
> Content-Security-Policy; that is no longer true — a strict CSP is
> served from `vercel.json` (see TEK-01) and must not be relaxed for
> visual references. TEK-06 previously stated wallpapers are CC0; the
> current wording is the free-use statement above — free to use,
> including commercially, with no attribution asked — with no CC0
> claim.

## 12. Completion criteria

Home and Create are done when each item below has been checked on the
live pages:

- Navbar, hero, Studio, Preview, Explore, Gallery, Features, How It
  Works, FAQ, CTA, and footer appear as specified on desktop and
  phone; Create's canvas, toolbar, panel, summary bar, and bottom
  sheets appear as specified at desktop, tablet, and phone widths.
- Studio works: change pattern and palette across the full
  catalogs, Light/Dark/Compare, Shuffle seed, Download SVG with the
  EXP-05 name, and the Create link carries the design.
- Create works: detected screen auto-selected, 20 presets,
  Custom 320–7,680 px with the out-of-range guard, parameters, 4 layer
  effects, harmony and slot editing, manual background with contrast
  warning, PNG/SVG/SVG-code export in Light, Dark, and Both (Both
  delivering two files), and the hash reproducing the exact design
  from a copied link.
- The language dropdown navigates between the Indonesian routes
  (`/`, `/create/`) and the English routes (`/en/`, `/en/create/`)
  with all text switched, saves the preference in `localStorage`,
  and no stored preference or browser language changes what a URL
  renders; every visit opens in light theme, and the theme toggle
  works in both directions.
- Explore horizontal scrolling works on desktop (pinned) and
  tablet/phone (native swipe), including the native fallback when
  sticky fails or reduced motion is preferred.
- No "100 patterns" claim for the Gallery, no Undo promise, and no
  copy-SVG-code promise on Home, in either language. Catalog numbers
  stated anywhere (200 patterns, 36 palettes, 100 variations) match
  the repository.
- `npm run check`, `npm run lint`, `npm run test`, and
  `npm run build` are green.
- Tested at 360/390/768/1280 px, both themes, both languages, and
  proven on a real phone; a desktop browser in phone-width frames is
  not a substitute for real finger gestures.

> **Superseded (test tooling).** The 14 December 2026 criteria
> required Playwright e2e and axe runs and "no CSP violations". The
> repository currently has no Playwright or axe setup, so those
> criteria are replaced by the script list
> above. Adding e2e/accessibility tooling remains possible future
> work, not a current claim.

## 13. Out of scope and open decisions

- Analytics (Q3) remains open; current state is none (TEK-05).
- Dithering for gradient PNG export (Q11) remains open; PNG export is
  live without a dithering decision.
- Copying SVG code, PNG export, custom sizes, parameter and effect
  editing, and full palette editing are Create scope, not Home scope.

> **Superseded (open questions Q6, Q10, Q21).** The 14 December 2026
> text listed layer effects (Q6), Pixel/Glyph patterns (Q10), and
> Create's Compare/Undo/zoom (Q21) as open or waiting. Layer effects
> are live (PAT-04). The catalog now includes glyph- and pixel-style
> patterns among its 200, and every pattern exports as both PNG and
> SVG from Create, so Q10's "PNG-only, postponed, or dropped" framing
> no longer describes the product. Compare and zoom are live in
> Create; Undo does not exist and is not promised. Q3 and Q11 above
> are the only Q-decisions this document still treats as open.

## 14. Revision notes

- **20 December 2026 (latest)** — Brand renamed from Falette to
  Valchora: wordmark, footer, and a geometric block V logo replacing
  the F, coral square unchanged. The repository was renamed to
  `FaLjourney/valchora`, the site moved to valchora.vercel.app, and
  falette.vercel.app redirects there permanently (HTTP 308);
  historical references keep the old name. The same day, this
  document was aligned with the live product after audit: language
  routes (`/en/`, `/en/create/`) and the `localStorage` language
  preference, the strict CSP in `vercel.json`, the 16.7-megapixel PNG
  limit, `valchora-` download file names (EXP-05), `ENGINE_VERSION` 9
  with parameter grid snapping and `ev=` in the hash, 201 pattern
  modules, Node.js 24, and Manrope/Unbounded/JetBrains Mono
  typography.
- **19 December 2026** — Rewritten in English and aligned
  with the live product: Create specified in full (Device/Pattern/
  Color/Export panels, screen detection + 20 presets + Custom
  320–7,680 px, 200 patterns, 36 palettes, 4 layer effects, PNG/SVG/
  SVG-code export in Light/Dark/Both, lock-screen preview, state in
  the URL hash, one-screen layout); Home updated for the 200-pattern
  and 36-palette catalogs in Studio, picker-based Gallery filter,
  hero stats row, six-card Features, three-step How It Works, CTA card
  stack, and always-light opening theme; Vercel recorded as the sole
  official address with GitHub Pages unpublished. Earlier content
  overtaken by the live product is marked superseded in place rather
  than deleted.
- **14 December 2026** — Official geometric F + coral square logo;
  language choice inside the Explore dropdown as an Indonesia/English
  dropdown switching all page text; the three fonts embedded in the
  page file, replacing Google Fonts loading that failed in
  webviews/exports.
- **14 December 2026** — Home PRD rewritten to match the built Home:
  working Studio demo, Preview slider, horizontal Explore with native
  swipe fallback, 100-variation Gallery, hierarchical Features, six
  FAQs, theme following the system.
