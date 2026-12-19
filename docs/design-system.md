# Valchora Design System

Design system for Valchora, the free, no-account algorithmic
wallpaper generator that runs entirely in the browser. The production site
is live at <https://valchora.vercel.app/> (Home) and
<https://valchora.vercel.app/create/> (the Create editor).

Renamed from Falette to Valchora on 2026-12-20. The repository is
`FaLjourney/valchora` and the site lives at valchora.vercel.app; the
old falette.vercel.app address redirects there permanently (HTTP
308). Historical references below keep the old name where they quote
the past.

The code is the source of truth for visual values:
`src/app.css` for Home and shared styles, the scoped `<style>` blocks in
`src/routes/create/+page.svelte` and `src/lib/components/*.svelte` for
component-level values, and `src/lib/palettes.ts`,
`src/lib/patterns/meta.ts`, and `src/lib/effects/` for product data. If
this document and the code disagree, fix one of them in the same change;
do not let them drift apart.

Replaced rules stay in the document, marked **Superseded** where they
occur and collected in the [superseded register](#superseded-register)
at the end, so the history of decisions stays readable. Last aligned with the live site: 2026-12-20.

## Product facts the design must state honestly

These numbers come from the code and the README; copy must match them in
both languages:

- **200 patterns** in the picker (`PATTERN_META` in
  `src/lib/patterns/meta.ts`). One additional pattern, Diamonds, is
  registered hidden so old `p=diamonds` links keep working; it is not
  part of the 200 and is not shown in the picker.
- **36 curated palettes** (`PALETTES` in `src/lib/palettes.ts`), plus
  harmony-based shuffling with separate light/dark color slots in Create.
- **4 layer effects**: Grain, Scanlines, Reeded Glass, and Light Leaks
  (`src/lib/effects/`), applied on top of any pattern in Create.
- The Home gallery shows **100 variations** — deterministic combinations
  of pattern, palette, seed, and variant drawn from the 200 patterns
  (`CATALOG` in `src/lib/catalog.ts`). Copy says "100 variations" /
  "100 variasi", never "100 patterns" / "100 pola".
- Every design has a light and a dark variant, a compare mode, and a
  lock-screen clock preview. Create sizes wallpapers exactly: automatic
  screen detection, 20 device presets (5 each for phone, tablet, laptop,
  desktop), or a custom size from 320 to 7,680 px per side. Export is
  PNG, a standalone SVG file, or the SVG source code, in the light, dark,
  or both variants.
- There are 201 pattern modules: the 200-pattern catalog plus the
  hidden legacy Diamonds. Pattern modules load lazily, one chunk per
  pattern; `patterns/meta.ts`
  holds the lightweight metadata the picker and gallery need, and Hills
  is imported statically so the prerendered pages carry their first
  wallpaper. Thumbnails therefore appear as a palette-colored placeholder
  first, then the SVG; layout must not shift when the module arrives.

## Principles

1. **The product is the visual material.** Algorithmic patterns from the
   generator fill the hero title chip, Studio, Preview, Explore, the
   Gallery, and the closing CTA. Do not replace them with stock
   illustration or generic gradients.
2. **Quiet UI, busy wallpaper.** One quiet dominant color per section;
   the other brand colors appear only as small accents. The wallpaper is
   the only complex surface. No gradients in the UI chrome (gradients
   inside a generated wallpaper are product data, not UI).
3. **One job per section.** Studio is for trying, Preview shows
   light against dark, Explore shows curated variety, the Gallery is the
   catalog, Features explain capability, How It Works covers what the
   demo cannot show, and the FAQ answers doubts. A section that repeats
   another section's job is merged or removed.
4. **Curated demo, not the full editor.** Home Studio exposes pattern,
   palette, mode, Shuffle, and Download as the primary actions, with
   full pickers behind "see all" dialogs. Exact sizing, PNG export,
   effects, and custom colors belong to Create and must not be promised
   as Home features.
5. **Language follows the reader.** The interface is available in
   Indonesian and English. Navigation labels and explanations follow the
   active language; the product names Valchora, Studio, and Create are
   not translated (see the [terminology](#terminology) table).
6. **Honest and measurable.** Copy names numbers, actions, or results
   the reader can try. Contrast is calculated, not guessed. Anything
   not yet verified is described as not yet verified.
7. **No decorative capsules or pills.** Capsule/pill shapes are not used
   as decoration: not as section labels, hero badges, card ornaments,
   or pattern-picker labels. The rounded controls that exist (Home
   navbar, buttons, segmented switches, filter chips) are functional
   controls from the agreed Home language, and the one explicit
   exception in Create is documented in the
   [Create section](#create-the-editor-variant). Do not add new
   decorative pills.

## Color tokens

Tokens are defined in `src/app.css`. Components should use tokens rather
than raw hex/rgb values. The exceptions that already exist in code are
listed under [known deviations](#known-deviations); wallpaper palette
colors are product data, not UI tokens, and are exempt.

### PRD brand colors

These colors belong to Valchora and are not replaced by another palette.
What needs managing is how often all of them appear at once.

| Token      | Value     | Use                                             |
| ---------- | --------- | ----------------------------------------------- |
| `--cream`  | `#FFF6DC` | Page background (light), text on dark surfaces  |
| `--cyan`   | `#3ECFEA` | Small accent; text accent on dark surfaces only |
| `--pink`   | `#FF9CE0` | Small accent; text accent on dark surfaces only |
| `--purple` | `#5B2BE0` | Primary: download action, active states, CTA    |
| `--coral`  | `#FF6B6B` | Logo square, Create download button, accents    |
| `--yellow` | `#FFC94A` | Active states and focus on dark, seed actions   |
| `--ink`    | `#14101F` | Text (light), dark section surfaces, borders    |
| `--teal`   | `#19C2A6` | Defined in code; currently one usage (see note) |

`--teal` is not one of the six PRD colors. It exists in `src/app.css`
and is used once; do not spread it into new UI without a product
decision. The six PRD colors above are the brand palette.

### Semantic tokens (Home)

| Token           | Light                                       | Dark                    | Use                              |
| --------------- | ------------------------------------------- | ----------------------- | -------------------------------- |
| `--bg`          | `#FFF6DC`                                   | `#12101F`               | Page background                  |
| `--bg2`         | `#FFFDF4`                                   | `#17142A`               | Gallery section, Studio panels   |
| `--surface`     | `#FFFFFF`                                   | `#1E1B33`               | Cards, navbar, Studio shell      |
| `--surface2`    | `#FFF1C4`                                   | `#262140`               | Hover, How It Works section      |
| `--text`        | `#14101F`                                   | `#FFF6DC`               | Primary text                     |
| `--muted`       | `#6B6785`                                   | `#B9B3D6`               | Supporting text                  |
| `--line`        | ink at 10%                                  | cream at 13%            | Decorative card/control borders  |
| `--card-shadow` | `0 20px 50px` ink 10% + `0 4px 14px` ink 6% | `0 20px 50px` black 45% | Dropdown menus, mobile nav panel |

Two surfaces are dark in **both** themes and do not follow the tokens
above: the Features cards (`.fcard`) and the How It Works step cards
(`.step`) use background `#1E1B33`, cream text, and `#B9B3D6` supporting
text in light and dark mode alike. The Preview and Explore sections sit
on `--ink` with cream text in both themes, and the closing CTA sits on
`--purple` with white text.

### Create tokens (old-repo language)

Create uses the visual language of the old repository
(FaLjourney/falettt), scoped so it cannot leak into Home. The `--old-*`
tokens are defined on `body:has(.create)` in `src/app.css`; the picker
dialogs and bottom sheet rendered outside `.create` use the same scope.

| Token               | Light     | Dark      | Use                                |
| ------------------- | --------- | --------- | ---------------------------------- |
| `--old-bg`          | `#FFFFFF` | `#000000` | Create page and canvas surround    |
| `--old-surface`     | `#FFFFFF` | `#000000` | Panel, toolbar, cards              |
| `--old-sunken`      | `#F0F0F0` | `#1C1C1C` | Canvas well, hover, thumbnails     |
| `--old-text`        | `#000000` | `#FFFFFF` | Headings, labels                   |
| `--old-body`        | `#1A1A1A` | `#FFFFFF` | Body text                          |
| `--old-muted`       | `#555555` | `#C4C4C4` | Supporting text, sizes             |
| `--old-border`      | `#D4D4D4` | `#4D4D4D` | Inner dividers, thumbnail frames   |
| `--old-control`     | `#767676` | `#C4C4C4` | Input borders                      |
| `--old-strong`      | `#000000` | `#FFFFFF` | Frame borders (1px)                |
| `--old-selected`    | `#FECA57` | `#5F27CD` | Selected item / active mode fill   |
| `--old-on-selected` | `#000000` | `#FFFFFF` | Text on the selected fill          |
| `--old-coral`       | `#FF6B6B` | `#FF6B6B` | Download button, remove-slot       |
| `--old-blue`        | `#48DBFB` | `#48DBFB` | Small hover/alert accents          |
| `--old-pink`        | `#FF9FF3` | `#FF9FF3` | Warning and alert boxes            |
| `--old-mint`        | `#1DD1A1` | `#1DD1A1` | Add-slot hover                     |
| `--old-grape`       | `#5F27CD` | `#5F27CD` | Focus outline (light)              |
| `--old-shadow`      | `#000000` | `#FFFFFF` | Hard offset shadows                |
| `--old-focus`       | `#5F27CD` | `#FECA57` | `:focus-visible` outline in Create |

Home tokens (`--cream`, `--purple`, `--surface`, …) must not be mixed
into the Create tool area, and `--old-*` tokens must not be used on
Home. The two agreed exceptions are the Create navbar, which keeps the
Home navbar language, and the palettes themselves, which are product
data shared by both pages. Mixing the two languages inside one surface
was tried and rejected; keep each surface whole.

## Calculated contrast

Ratios are computed with the WCAG relative-luminance formula from the
token values above. Thresholds: normal text ≥ 4.5:1, large text and
focus indicators ≥ 3:1.

| Pair                                              |        Light |  Dark | Verdict                   |
| ------------------------------------------------- | -----------: | ----: | ------------------------- |
| `--text` on `--bg`                                |        17.33 | 17.39 | Pass                      |
| `--text` on `--surface`                           |        18.69 | 15.45 | Pass                      |
| `--muted` on `--bg`                               |         4.99 |  9.36 | Pass                      |
| `--muted` on `--surface`                          |         5.38 |  8.32 | Pass                      |
| `--muted` on `--surface2`                         |         4.77 |     — | Pass                      |
| Cream on `--ink` (Preview/Explore)                |        17.33 | 17.33 | Pass                      |
| Cream on `#1E1B33` (Features/How It Works)        |        15.45 | 15.45 | Pass                      |
| `#B9B3D6` on `#1E1B33`                            |         8.32 |  8.32 | Pass                      |
| White on `--purple` (download, CTA)               |         7.33 |  7.33 | Pass                      |
| `--purple` on `--cream`                           |         6.79 |     — | Pass                      |
| Ink on `--yellow` (active on dark, seed)          |        12.20 | 12.20 | Pass                      |
| `--cyan` / `--pink` on `--ink`                    | 10.07 / 9.86 |  same | Pass (dark surfaces only) |
| Focus outline on `--bg` (`--purple` / `--yellow`) |         6.79 | 12.24 | Pass (≥3:1)               |
| Create `--old-muted` on `--old-surface`           |         7.46 | 12.04 | Pass                      |
| Create selected: on-selected on selected          |        13.80 |  7.90 | Pass                      |
| Create black on `--old-coral` (Download)          |         7.57 |  7.57 | Pass                      |

The weakest text pair in use is `--muted` on `--surface2` in light
mode at 4.77:1. That is still above 4.5:1, but do not lighten
`--muted` or darken `--surface2` without recalculating.

These are decorative only, never text, so they sit below the text
threshold:

- `--line` borders separate cards quietly; meaning is never carried by
  the border alone; active states use a fill plus text/`aria-pressed`,
  and keyboard focus uses the focus outline.
- The coral logo square is 2.78:1 on white and 2.57:1 on cream. It is a
  brand mark, not text and not the sole indicator of anything.
- Cyan, pink, yellow, and coral are never text colors on light
  backgrounds. On dark surfaces, cyan and pink pass as text accents and
  are used that way only there.

**Superseded:** the 2026-12-13 contrast table was calculated from
`--brand-*`/`--color-*` tokens that no longer exist in the code, and
its focus-outline note (cyan at 1.78:1 replaced by purple/pink) no
longer describes the implementation. The current focus outline is
`--purple` in light mode and `--yellow` in dark mode and on dark
sections (3px, offset 3px; in Create, `--old-focus`).

## Typography

Three families, each with one role. Do not add a fourth without updating
this document. All fonts are self-hosted variable fonts via Fontsource
(`@fontsource-variable/*`); the site makes no requests to Google Fonts
or any other CDN, and every declaration carries a correct fallback
stack.

| Family                  | Where it loads              | Role                                                                                         |
| ----------------------- | --------------------------- | -------------------------------------------------------------------------------------------- |
| Unbounded Variable      | `src/routes/+layout.svelte` | Display: hero title, section headings, logo wordmark, card titles, lock-screen clock on Home |
| Manrope Variable        | `src/routes/+layout.svelte` | Body text, buttons, labels, and Create tool UI                                               |
| JetBrains Mono Variable | `src/routes/+layout.svelte` | Mono labels only: seed values, counts, technical meta, zoom value                            |

JetBrains Mono is the mono face everywhere; do not introduce a
second mono. Mono labels must not appear merely to signal that the
product is algorithmic.

Type sizes are set per component in `src/app.css`, not through a
`--text-*` token scale. The anchor values are:

| Element               | Size / weight                                               |
| --------------------- | ----------------------------------------------------------- |
| Hero `h1`             | `clamp(38px, 6.2vw, 76px)`, Unbounded 800, line-height 0.98 |
| Section `h2`          | `clamp(30px, 4.4vw, 50px)`, Unbounded 800, line-height 1.05 |
| Hero lead             | 18.5px Manrope, `--muted`, max 62ch                         |
| Section lead          | 17.5px Manrope, `--muted`                                   |
| Body                  | Manrope, line-height 1.6                                    |
| Nav links / buttons   | 13.5–14.5px, weight 700–800                                 |
| Panel labels          | 11px, weight 800, uppercase, 0.14em tracking                |
| Create section labels | 13px Manrope 700, uppercase, 0.08em tracking                |
| Create body/controls  | 14px Manrope; summaries 14px `--old-muted`                  |

**Superseded:** the earlier rule "Unbounded only for the hero title,
logo, and closing CTA; Manrope 800 for section headings" and the
`--font-display`/`--font-body`/`--font-mono` and `--text-*` token
tables do not match the shipped code. Section headings, feature/step
card titles, gallery/explore card titles, and the Home lock-screen
clock all use Unbounded; only `--font-display` survives as an alias
token. Inter was added for Create on 2026-12-16, then removed on
2026-12-20 when Naufal unified the interface font on Manrope.

## Spacing, radius, shadow, motion

**Spacing** follows a 4px scale (4, 8, 12, 16, 20, 24, 32, 40, 48, 64,
72, 88). The tokens are `--gutter` (24px, 20px at ≤640px),
`--space-section` (88px; 64px at ≤900px; 48px at ≤640px), and
`--space-head` (40px; 32px at ≤900px). Content wraps at 1200px
(`.wrap`); the navbar and Studio cap at 1120px; Create caps at 1440px.

**Radius** differs by surface:

- Home is softly rounded: Studio shell 32px, Preview/CTA panels 40px,
  panels and stage 22px, feature/step cards 24px, gallery cards 20px,
  FAQ items 18px, dropdown menus 18px, pattern buttons 14px, and 999px
  for the functional controls named in principle 7 (navbar, buttons,
  segmented switches, filter chips).
- Create is square: radius 0 for frames, cards, inputs, segmented
  controls, the bottom sheet, and the picker dialogs. The only round
  shapes inside the tool are functional (the lock-screen home
  indicator) or belong to the navbar exception.

**Shadow** has two languages that are never mixed:

- Home uses soft shadows sparingly: `--card-shadow` on dropdown menus
  and the mobile nav panel, small soft shadows under primary buttons,
  gallery cards on hover, and the Preview compare frame. The navbar
  itself has **no shadow**, and the Studio shell has **no shadow**
  (removed by product decision; do not restore it).
- Create uses hard offset shadows only where this document allows them
  (see [Create](#create-the-editor-variant)): selected
  device/pattern/palette items (`4px 4px 0`), Shuffle/Download on hover
  and focus (`4px 4px 0`), the wallpaper sheet frame (`6px 6px 0`),
  warning/alert boxes, and zoom labels. Panel, canvas, zoom, and mode
  frames have no hard shadow.

**Motion** is quiet and fail-open:

- Hover/press transitions run 0.15–0.25s; the theme cross-fade runs
  0.35s; scroll reveal runs 0.7s and only hides elements the script has
  marked below the fold; without JS, or if the observer fails, the
  content stays visible.
- The CTA card stack shuffles on a 3-second cycle (transform only; the
  CTA text and button never move). The Preview compare can autoplay
  until the reader drags it.
- `prefers-reduced-motion: reduce` disables smooth scrolling and all
  non-essential animation and transition, stops the parallax shapes,
  and forces Explore into native swipe mode.

**Touch targets and borders:** interactive controls are at least 44px
tall (`button { min-height: 44px }` globally). Keyboard focus is always
visible via `:focus-visible`. There is no horizontal page overflow from
360px up; `overflow-x: clip` on `body` (not `hidden`, which would
break `position: sticky` in Safari).

**Superseded:** the `--space-1…16`, `--radius-*`, `--shadow-*`,
`--motion-*`, `--touch-min`, `--control-height`, and `--border-width*`
token tables, the 1180px container, and the `--section-pad` clamp do
not exist in the code. The values above are the shipped ones. The old
rule "hard shadow belongs only to wallpaper display; never on UI
cards" is also superseded for Create, where selected items and the
Download hover carry hard shadows by decision.

## Background system

Section backgrounds use generated patterns as the motif. No background
images, canvases, or shaders are used for them.

- **Hero + Studio:** plain `--bg`; the live pattern lives in the hero
  title chip and the Studio stage, with four flat brand-color parallax
  shapes (cyan circle, yellow circle, pink rounded square, coral
  triangle) kept quiet behind the hero and hidden on tablet/phone.
- **Dark proof sections:** Preview and Explore sit on `--ink` so the
  light/dark wallpaper comparison reads against a neutral dark field.
- **Gallery:** `--bg2`. **Features:** `--bg` with dark cards.
  **How It Works:** `--surface2` with dark cards. **FAQ:** `--bg`.
- **Closing CTA:** solid `--purple` panel with a shuffling stack of
  three pattern cards (Arcs, Waves, Hills in the current design) and
  one action.
- **Forbidden:** gradients in UI chrome (including gradient text and
  gradient CTAs), the same decoration repeated on every section,
  patterns behind long paragraphs, saturated brand fields behind body
  text, decorative parallax outside the planned hero moment, and any
  moving background that ignores `prefers-reduced-motion`.

### Home section plan

| Section      | Surface                                           | Pattern role                            |
| ------------ | ------------------------------------------------- | --------------------------------------- |
| Hero         | `--bg` + parallax shapes                          | Live pattern chip inside the title      |
| Studio       | `--surface` shell, no shadow                      | Wallpaper in device frame on stage      |
| Preview      | `--ink` panel, radius 40px                        | Light/dark compare slider               |
| Explore      | `--ink`, horizontal                               | 12 curated variation cards              |
| Gallery      | `--bg2`                                           | 100-variation catalog grid              |
| Features     | `--bg`, dark `#1E1B33` cards in both themes       | Icon-led capability cards (6)           |
| How It Works | `--surface2`, dark `#1E1B33` cards in both themes | 3 steps with UI illustrations           |
| FAQ          | `--bg`                                            | 6 questions + license note              |
| Closing CTA  | `--purple` panel, radius 40px                     | Shuffling pattern-card stack            |
| Footer       | `--bg`                                            | Logo, © Valchora, AGPL-3.0 license only |

The footer content is fixed (logo and wordmark, "© {year} Valchora.
Made by FaL." following the active language, and the AGPL-3.0 license link)
and must not be changed without an explicit product decision.

**Superseded:** the earlier per-section tint plan (`--color-tint-*` at
9–10%, cyan Preview / yellow Gallery / pink Features, a Hills-pattern
CTA field with a surface panel, and the 0–3 intensity scale) does not
describe the shipped Home. The table above replaces it.

## Components

Inventory of `src/lib/components/`. New components join this list in
the same change that creates them.

| Component       | Single job                         | Notes                                                                                                                                                                                                                                                                                                                               |
| --------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Navbar`        | Compact navigation + theme + CTA   | Logo + wordmark; Studio, Gallery, Features, FAQ, plus an Explore dropdown (Home, Preview, Explore, Patterns, How It Works, and the Indonesia/English language dropdown inside it); scroll-spy `aria-current`-style active state; compact CTA on phones (icon-only ≤480px); keyboard-friendly burger with `aria-expanded`; no shadow |
| `CreateNavbar`  | Minimal Create navigation          | Logo, Home link, language dropdown, theme toggle; square full-width bar on tablet/phone, capsule only while a bottom sheet is open (explicit exception, see Create)                                                                                                                                                                 |
| `Studio`        | Working curated demo               | 4 featured patterns (random per session, selected always shown) + full pattern picker; 12 featured palettes + full palette picker; Light/Dark/Compare; phone/tablet/desktop frame; seed with copy; Layers and Zoom sliders; Shuffle; Download SVG; live lock-screen clock in the active language's format                           |
| `Jelajahi`      | Curated variety showcase (Explore) | 12 horizontal cards; desktop pinned scroll, tablet/phone native swipe, native fallback if sticky fails; clicking a card loads it into Studio                                                                                                                                                                                        |
| `Gallery`       | Quiet catalog                      | Pattern filter chips + Light/Dark toggle, honest "Showing 24 of 100 variations" count, Load more (+24), click loads into Studio; no search/sort/favorites/badges/modal. Cards carry no repeated "Use in Studio" text button — that phrase is the card's `aria-label`, and appears as visible text only on the larger Explore cards  |
| `PatternPicker` | Full 200-pattern dialog            | Native `<dialog>`, search, category filter, grouped grid; square old-repo styling inside Create, Home styling on Home                                                                                                                                                                                                               |
| `PalettePicker` | Full 36-palette dialog             | Native `<dialog>`; same dual styling as the pattern picker                                                                                                                                                                                                                                                                          |
| `Wallpaper`     | Render one design as SVG           | The only path that displays a pattern; lazy-loads the pattern module, palette-color placeholder until it arrives, optional deferred render near the viewport                                                                                                                                                                        |
| `Logo`          | Brand mark                         | Geometric block V (`currentColor`) + separate coral square                                                                                                                                                                                                                                                                          |
| `Icon`          | Inline Lucide icons                | Lucide paths (ISC license) inlined as SVG; `1em` size, `currentColor`, no icon font and no CDN                                                                                                                                                                                                                                      |

Home sections that are not separate components (Hero, Preview,
Features, How It Works, FAQ, Closing CTA, Footer) live in
`src/routes/+page.svelte`; the Create editor lives in
`src/routes/create/+page.svelte`.

### Recurring UI patterns

- **Primary button** (`.btn.btn-dark` / `.btn-dl`): ink or purple fill,
  cream/white text, ≥44px tall, one primary action per context. Press
  scales to 0.97; disabled is visibly muted and does not move.
- **Ghost button** (`.btn.btn-ghost`): surface fill, `--line` border,
  for supporting actions.
- **Filter chips** (`.fchip`): ≥44px; active state is a fill change
  plus `aria-pressed="true"`; state is never conveyed by color alone.
- **Light/Dark/Compare segment** (`.mode-switch`): the three terms are
  always exactly Light / Dark / Compare (Terang / Gelap / Bandingkan).
  On Home it is a rounded segmented control; in Create it is the square
  toolbar control above the canvas.
- **Gallery cards:** pattern image, pattern · palette name, variant.
  The whole card is the button that loads the variation into Studio;
  no repeated text button per card. Hover lifts the card 4px.
- **Dropdowns:** surface menu, 18px radius, `--card-shadow`; open with
  `aria-expanded`, close with Escape or outside click; on phones they
  open inside the burger panel.
- **No eyebrow labels.** Sections are introduced by their heading and
  lead paragraph only. **Superseded:** the earlier mono eyebrow pattern
  (one per section, naming the section) is not in the shipped code;
  do not reintroduce decorative pill/eyebrow labels.

All components use semantic HTML, visible focus, and never convey
meaning by color alone.

## Home rules

- **Home always opens in light mode.** `src/app.html` sets
  `data-theme="light"` before first paint and the layout confirms it on
  mount, so there is no wrong-theme flash. The theme toggle in the
  navbar switches to dark and back; the choice applies to the current
  session. The website theme is always separate from the wallpaper
  Light/Dark/Compare mode.
- The navbar has no shadow in either theme; its surface is
  `--surface` at 86% with a 16px backdrop blur and a `--line` border.
- The Studio shell has no shadow. Its stage panel is `#EFE9FF` in light
  mode and `#241E4A` in dark mode; the device frame is near-black
  (`#0B0B14`) with a 28px radius in both.
- Features and How It Works cards stay dark (`#1E1B33`) in both themes;
  do not theme-flip them.
- Hero statistics are four numbers, the same in both languages: 100
  gallery variations, 36 palettes, 200 patterns, 0 accounts needed.
  **Superseded:** the earlier "no hero statistics" rule.
- Studio downloads SVG only. PNG, exact device sizing, effects, and
  custom colors are Create features; Home copy and the FAQ point there
  instead of promising them on Home.

## Explore and horizontal scrolling

Explore (Jelajahi), below Preview, is the only horizontal section:

- **Desktop (>1020px):** the section pins (`position: sticky`, 260vh
  scroll length) and vertical scrolling moves the row of 12 cards
  sideways, with a progress bar and prev/next buttons. The heading
  explains the motion: "Keep scrolling down, the patterns move
  sideways."
- **Tablet and phone (≤1020px):** the row is native finger swipe with
  scroll snap, phone-specific heading copy, and a progress bar that
  follows the swipe position.
- Dragging, horizontal wheel / Shift+wheel, arrow buttons, and keyboard
  focus also move the row in both modes.
- **Mandatory fallback:** if sticky demonstrably does not stick in the
  browser/webview, or the reader prefers reduced motion, the pin is
  released automatically (`.hscroll-native`) and the row becomes
  native swipe. The section must never become a large empty space or an
  immovable row. `overflow-x: hidden` on `body` is forbidden because it
  kills sticky in Safari; use `overflow-x: clip`.
- Horizontal scrolling is for Explore only. How It Works does not use
  pinned scroll, and no other section imitates this mechanism.

## Create: the editor variant

Create is a tool, not a landing page. It uses one visual language, the
old repository's, with three agreed exceptions:
the Light/Dark/Compare mode control sits outside the panel above the
canvas, the palettes are the current 36, and the navbar is the new one.
Do not mix Home's rounded frames into the tool or the tool's square
frames into Home.

- **One screen, no page scroll.** The editor fills the viewport below
  the navbar (`100dvh` minus the 76px header, 74px on phones). There is
  no heading or text above the canvas; the only chrome above it is the
  functional toolbar. The page heading exists for assistive technology
  only (`sr-only`).
- **Toolbar above the canvas:** zoom controls on the **left**
  (−, percentage/reset, +) and the Light/Dark/Compare mode control on
  the **right**, in one row. There is no Mode section in the panel;
  duplicate mode controls are forbidden.
- **Frames:** panel, canvas well, zoom group, and mode group are square
  with a thin **1px** border in `--old-strong` (black in light mode,
  white in dark) and **no hard shadow**. The wallpaper sheet inside the
  canvas keeps the old display frame: 4px border, 2px padding, and a
  `6px 6px 0` hard shadow, with the LIGHT/DARK caption below it; canvas
  sizing accounts for the shadow so it is never clipped. On
  tablet/phone the canvas well drops its border and background so the
  sheet uses the full width.
- **Hard shadows, only here:** selected Device/Pattern/Palette items
  (`4px 4px 0 var(--old-shadow)`, on the `--old-selected` fill),
  Shuffle and Download on hover/focus (`4px 4px 0`, collapsing on
  press), the wallpaper sheet frame, warning/alert boxes, and the
  zoom/pan labels. Export format and variant segments never get a hard
  shadow; their selected state is the inverted `--old-strong` fill.
  Warning boxes keep their existing styling.
- **Panel (desktop):** 380px column on the right with four
  sections (Device, Pattern, Color, Export) as a sticky-headed
  accordion over one scroll area, and Shuffle/Download always visible
  in the panel footer (50/50). **Panel heights are fixed across
  options:** switching device category, harmony, background mode, or
  export format/variant must not change the panel or sheet height;
  short options reserve the space of the longest (empty reserve is
  accepted). Rows and edges stay symmetric, and scrolling that is not
  needed is removed by fixing its trigger, not by compacting content.
- **Tablet and phone (≤1023px):** the side panel is replaced by a
  summary bar pinned to the bottom: four equal summary cards (25%
  each: Device, Pattern, Color, Export, each showing its current
  value), with Shuffle/Download pinned below it at 50% each. Tapping a
  summary card opens that section as a bottom sheet (max 62dvh, square,
  1px top border) over a dimmed backdrop; the canvas shrinks while a
  sheet is open. Bottom padding is 16px plus the safe-area inset for
  both the sheet body and the Shuffle/Download row.
- **Navbar exception (explicit):** on tablet/phone the Create navbar is
  a square, full-width bar while no sheet is open, and returns to the
  floating capsule while a bottom sheet is open, at the same total
  height. This capsule is an explicit product exception for this one
  state; it is not permission to use capsules elsewhere in Create.
  The Create navbar contains only the logo, the Home link (Beranda /
  Home, following the active language), the language dropdown, and the
  theme toggle: no Home section links, and no separate "Create"
  current-page button.
- **Device section:** category segment (Phone / Tablet / Laptop /
  Desktop / Custom), 5 presets per category, the detected "This
  screen" entry, and Custom width/height (320–7,680px per side) with
  orientation swap. Screen detection is mandatory and auto-selected on
  arrival when the URL hash does not specify a device; it follows
  rotation without seizing a manual choice, and Custom auto-fills the
  detected size until edited manually.
- **Pattern section:** 4 featured patterns (random per session, the
  selected one always shown) in a 4-column grid, a "see all" entry to
  the 200-pattern picker dialog, the pattern's own parameter sliders,
  the seed field, and the 4 layer effects (Grain, Scanlines, Reeded
  Glass, Light Leaks) as toggle + strength rows.
- **Color section:** 12 featured palettes in a 4-column grid (3 columns
  ≤480px) plus the full 36-palette picker; the harmony dropdown
  (Analogous / Complementary / Triadic) beside the Shuffle palette
  button; the dropdown floats with a shadow and is never clipped by
  surrounding content; then the color slots as one horizontal split
  strip (light/dark halves, 1–5 slots, + at the end), the selected
  slot edited via color picker and HEX code with a remove button, and
  the background control (Automatic/Manual) with its too-similar
  warning.
- **Export section:** format segment (PNG / SVG / SVG code), variant
  segment (Light / Dark / Both), the target size note, and, only when
  needed, the too-large/error alert with smaller-size and SVG
  fallbacks, or the copyable SVG code boxes. Downloading Both delivers
  two files in sequence.
- **Canvas behavior:** zoom from 100% upward with drag-to-pan while
  zoomed, LIGHT/DARK labels while zoomed, and a lock-screen clock
  overlay (date, time, home indicator) positioned per device category.
  The overlay is preview-only and is never exported.
- **State in the URL hash:** hash version (`v=`), engine version
  (`ev=`), pattern, seed, palette or custom colors, background, mode,
  parameters, effects (`fx=`), and device or exact size are encoded
  in the hash, so a shared link reproduces the exact design. Changing
  engine or pattern output requires bumping `ENGINE_VERSION` in
  `src/lib/engine/render.ts` (currently 9, which snaps numeric
  parameters onto their `min + k·step` grid) so shared links stay
  reproducible.
- The website theme (light/dark) stays separate from the wallpaper
  variant. Create also opens in light mode; the navbar toggle switches
  the `--old-*` tokens to their dark values.

**Superseded:** the earlier Create notes described a conversion that
had not happened yet ("rules agreed from the prototype, to be used when
converting Create to SvelteKit"), a white `--color-canvas` in both
themes with `--radius-tool-*` radii (14/16/10px), pill navbar/action/
segment shapes inside the tool, an Undo action, and a navbar with a
"Create" current-page button. Create is built and live; the canvas
well is `--old-sunken` (transparent on tablet/phone), the tool is
square, there is no Undo, and the navbar is as described above. The
rules that carried over unchanged (one screen, no text above the
canvas, mode top-right with zoom left, no duplicate mode control, the
four panel sections, and the Color panel layout) are restated above
as current rules.

## Logo and brand assets

The Valchora logo is a **geometric block V** plus **one separate
coral `#FF6B6B` square at the lower right**, aligned with the foot
of the V like a period. It replaces the geometric block F chosen by
the product owner on 2026-12-14, following the rename from Falette
to Valchora on 2026-12-20; the coral square is unchanged.

- The V is black on light surfaces and white on dark surfaces
  (`currentColor` in `src/lib/components/Logo.svelte`); the coral
  square is constant in both themes and is never recolored.
- Source files: `static/brand/logo-terang.svg` (black V on white) and
  `static/brand/logo-gelap.svg` (white V on black), each 1024×1024.
  The in-page mark is the same geometry as inline SVG
  (`viewBox="0 0 621 584"`), so it stays sharp at every size and
  follows the theme.
- The logo appears beside the "Valchora" wordmark in both navbars,
  small in the footer, and as the favicon (`static/favicon.svg`),
  whose V follows the browser's `prefers-color-scheme`.
- Clear space around the logo is at least the width of the coral
  square. Do not rotate the logo, add shadows, gradients, or outlines,
  and do not move or remove the coral square.
- **README banner:** `static/brand/banner.svg` (1280×440) is the
  repository banner: the Pixel Sort pattern in the Mangga palette,
  seed 75127, with the logo and tagline. It links to
  <https://valchora.vercel.app/>. Regenerate it from the engine rather
  than hand-editing the pattern geometry.

**Superseded:** the logo source was previously recorded as the PNG
files `falette-logo-f.png` / `falette-logo-f-latar-gelap.png`. The SVG
sources above are the current masters.

## Language

The interface is available in **Indonesian and English**, one route
per language: Indonesian at `/` and `/create/`, English at `/en/` and
`/en/create/`. The URL decides the language; an explicit choice in
the language menu navigates to the matching route (hash preserved)
and saves the preference in `localStorage` (key `falette-lang`, kept
from before the rename), which never overrides the URL. On Home, the
language switcher lives **inside the Explore dropdown** in the navbar
(product decision, 2026-12-14), as a "Bahasa / Language" group with an
Indonesia/English dropdown; the active language is marked with a check
and a fill, not color alone. In Create, the language dropdown sits
directly in the navbar.

- Switching language replaces the entire interface text: nav, hero,
  Studio, Preview, Explore, Gallery, Features, How It Works, FAQ, CTA,
  footer, card/filter labels, Create sections, and toasts. A control
  that only changes its own label must never be claimed as a
  translation.
- On Home the Explore dropdown stays open after choosing, so the
  language can be switched back from the same place. Both switchers are
  keyboard-operable (arrow keys, Home/End, Escape on Home) and work on
  phones through the burger menu (Home) or the navbar (Create).
  Internal links keep the active language's route prefix.
- Labels follow the active language (see terminology). Valchora, Studio,
  Create, and FAQ are not translated.
- Both languages state the same numbers: 200 patterns, 36 palettes,
  4 layer effects, and a gallery of 100 variations, never
  "100 patterns".

### Terminology

| Indonesian                     | English                            | Note                                        |
| ------------------------------ | ---------------------------------- | ------------------------------------------- |
| Beranda                        | Home                               | Nav label; logo links home                  |
| Pratinjau                      | Preview                            |                                             |
| Jelajahi                       | Explore                            | Navbar dropdown and horizontal section      |
| Galeri                         | Gallery                            | The one catalog                             |
| Fitur                          | Features                           |                                             |
| Cara Kerja                     | How it works                       |                                             |
| Terang / Gelap / Bandingkan    | Light / Dark / Compare             | Wallpaper mode; Compare, not side-by-side   |
| Perangkat, Pola, Warna, Ekspor | Device, Pattern, Color, Export     | Create panel sections                       |
| Acak, Unduh, Salin, Muat lagi  | Shuffle, Download, Copy, Load more | Verbs                                       |
| Keduanya                       | Both                               | Export variant                              |
| Efek lapisan                   | Layer effects                      | Grain, Scanlines, Reeded Glass, Light Leaks |
| 100 variasi                    | 100 variations                     | Not 100 pola / 100 patterns                 |
| Valchora, Studio, Create, FAQ  | Valchora, Studio, Create, FAQ      | Product/feature names, not translated       |

Copy rules: specific and a little dry; real numbers and objects; verbs
the reader can try; the free, no-account promise stated once per
context, not repeated in hero, Features, and CTA. Simple test: if the
same sentence could describe another wallpaper app without changing a
word, it is not Valchora enough yet.

## Website theme

- Every page **opens in light mode**, set before first paint in
  `src/app.html` so there is no flash of the wrong theme. The navbar
  toggle switches between light and dark for the session; its icon,
  label, and `aria-label` follow the active theme, and it does not
  depend on the main page script to work.
- Dark values exist for both token sets (`[data-theme='dark']` in
  `src/app.css`, plus a `prefers-color-scheme` fallback that applies
  only if no theme attribute is set).
- The website theme is always separate from the wallpaper
  Light/Dark/Compare mode. Changing one never changes the other.
- Features/How It Works cards, the Preview/Explore sections, and the
  CTA keep their dark/purple surfaces in both website themes.

**Superseded:** the earlier rule "the page follows the system theme
from before first paint, and keeps following system changes until the
user chooses manually" no longer applies. The site opens light by
decision; the system preference does not choose the initial theme.

## Known deviations

Recorded so they are fixed deliberately or accepted explicitly, not
rediscovered as surprises:

- `--teal` (`#19C2A6`) is defined in `src/app.css` and used once,
  although it is not one of the six PRD brand colors.
- A few raw hex values remain in components instead of tokens: the
  dark card surfaces (`#1E1B33`, `#B9B3D6`), the Studio stage
  (`#EFE9FF` / `#241E4A`), the device frame (`#0B0B14`), feature icon
  tints in `src/routes/+page.svelte`, and alert accents in Create
  (`#FECA57`, `#48DBFB`). Their values are documented above; new code
  should prefer tokens.
- `static/favicon.svg` draws the V in `#1B1430` (the superseded ink)
  rather than the current `--ink` `#14101F`. The difference is
  invisible at favicon sizes, but the file should be aligned when next
  touched.
- `--color-border-strong` and `--font-display` survive as alias tokens
  from the superseded token system; nothing else from that system
  remains in the code.

## Do / Don't

**Do**

- Let generator patterns be the main imagery of every section.
- Keep one quiet dominant color per section; small accents for the
  rest.
- Show the numbers next to their evidence (200 patterns, 36 palettes,
  4 effects, 100 variations).
- Use tokens for visual values; calculate contrast for new pairs.
- Design the phone order as a primary experience: result first, change
  one thing, Download/Create reachable fast.
- Keep Home and Create each in a single visual language, with only the
  documented exceptions.

**Don't**

- Gradients in UI chrome, gradient text, glow, or frosted glass
  everywhere (the navbar blur is the one exception).
- Decorative capsules/pills as section labels, badges, or ornaments;
  eyebrow labels.
- Six equal feature cards with no hierarchy, a noisy gallery catalog,
  pinned scroll for How It Works, marquees, reading progress bars.
- Hard shadows on Home UI cards or the Studio shell; soft shadows on
  Create frames; a shadow on the navbar.
- Duplicate mode controls; labels that ignore the active language;
  claims the current page cannot fulfill (PNG/exact sizing on Home).
- Raw hex/rgb in new components; invented radii or durations outside
  the shipped values; new fonts, especially a second mono or a fourth family.
- Changing the footer, the logo geometry, or the coral square without
  an explicit product decision.

## Superseded register

Every replaced rule from earlier versions of this document, kept
explicit instead of deleted. "Superseded by" points at the current
rule in this document.

| Earlier rule (source)                                                                                                                                       | Status                                   | Superseded by                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `--brand-*`, `--color-*`, `--text-*`, `--space-1…16`, `--radius-*`, `--shadow-*`, `--motion-*` token system; 1180px container; `--section-pad` (2026-12-13) | Superseded — tokens do not exist in code | [Color tokens](#color-tokens), [Typography](#typography), [Spacing, radius, shadow, motion](#spacing-radius-shadow-motion) |
| Ink `--brand-ink` `#1B1430` (2026-12-13)                                                                                                                    | Superseded                               | `--ink` `#14101F`; favicon still carries the old value ([known deviations](#known-deviations))                             |
| Contrast table and cyan-focus note from the old tokens (2026-12-13)                                                                                         | Superseded                               | [Calculated contrast](#calculated-contrast)                                                                                |
| Per-section tints `--color-tint-*`, intensity scale 0–3, Hills-field CTA (2026-12-13)                                                                       | Superseded                               | [Background system](#background-system) section plan                                                                       |
| Unbounded only for hero/logo/CTA; Manrope section headings; three font families (2026-12-13)                                                                | Superseded                               | [Typography](#typography) — Unbounded headings, Manrope interface, JetBrains Mono technical                                |
| Mono eyebrow label per section (2026-12-13)                                                                                                                 | Superseded — not in shipped code         | No eyebrow labels ([recurring UI patterns](#recurring-ui-patterns))                                                        |
| "No hero statistics" (2026-12-13/14)                                                                                                                        | Superseded                               | Four honest hero statistics ([Home rules](#home-rules))                                                                    |
| Gallery described as 100 variations "of 4 MVP patterns" (2026-12-14)                                                                                        | Superseded                               | 100 variations drawn from 200 patterns ([product facts](#product-facts-the-design-must-state-honestly))                    |
| Website follows system theme until manual choice (2026-12-14)                                                                                               | Superseded                               | Always opens light ([website theme](#website-theme))                                                                       |
| Logo masters are PNG files (2026-12-14)                                                                                                                     | Superseded                               | `static/brand/logo-terang.svg` / `logo-gelap.svg` ([logo](#logo-and-brand-assets))                                         |
| Create as unbuilt prototype rules: `--color-canvas`, `--radius-tool-*`, pill shapes in the tool, Undo, Create current-page nav button (2026-12-13/14)       | Superseded — Create is built and live    | [Create: the editor variant](#create-the-editor-variant)                                                                   |
| "Hard shadow only on wallpaper display, never on UI" (2026-12-13)                                                                                           | Superseded for Create                    | Selected items + Shuffle/Download hover carry hard shadows; frames do not                                                  |
| Studio "advanced controls" disclosure (`<details>`) as the home for extra controls (2026-12-13)                                                             | Superseded — not in shipped Studio       | Featured items + full picker dialogs ([components](#components))                                                           |
| Component inventory without `CreateNavbar`, `PatternPicker`, `PalettePicker`, `Logo`, `Icon`; `WallpaperSvg` name (2026-12-13)                              | Superseded                               | Current inventory; the component is `Wallpaper`                                                                            |

Rules from earlier versions that still hold and are restated above as
current: patterns as the visual material, quiet UI, one job per
section, honest measurable copy, the six PRD colors, calculated
contrast, self-hosted fonts with no Google Fonts, Lucide inline SVG
icons, the Explore horizontal mechanism with its native fallback, the
language switcher inside the Explore dropdown, the logo geometry and
coral square, the footer contents, and the Create layout rules (one
screen, mode top-right/zoom left, four sections, Color panel layout).

## Changelog

- **2026-12-20 (rename)** — Brand renamed from Falette to Valchora;
  the logo letter F became a geometric block V, coral square
  unchanged. The repository was renamed to `FaLjourney/valchora`,
  the site moved to valchora.vercel.app, and falette.vercel.app
  redirects there permanently (HTTP 308).

- **2026-12-20 (Manrope unified)** — Inter removed from Create at
  Naufal's decision; Manrope is now the interface font on Home and
  Create, leaving three families: Unbounded, Manrope, JetBrains Mono.

- **2026-12-19 (alignment with the live site)** — Document rewritten
  and aligned with production at valchora.vercel.app: 200 patterns, 36 palettes, 4 layer effects, and
  the 100-variation gallery stated from code; actual Home tokens
  (`--cream`…`--ink`, semantic set) and Create `--old-*` tokens
  documented with a recalculated contrast table; typography corrected
  (Unbounded headings, Inter only in Create, JetBrains Mono as the
  mono face); Home rules recorded (opens light, dark Features/How It
  Works cards in both themes, shadowless navbar and Studio, no
  decorative pills); Create documented as built (old-repo language,
  1px square frames without hard shadow, hard shadow only on selected
  items and Shuffle/Download hover, mode top-right/zoom left, fixed
  panel heights, bottom summary bar + Shuffle/Download on
  tablet/phone, square navbar with the explicit capsule exception
  while a sheet is open); logo sources corrected to
  `static/brand/logo-terang.svg` / `logo-gelap.svg` and the README
  banner (`static/brand/banner.svg`, Pixel Sort × Mangga, seed 75127)
  recorded; all replaced rules moved to the superseded register
  instead of being deleted.
- **2026-12-14 (alignment)** — Design system aligned with the Home PRD:
  Explore joined the principles, background plan, and component
  inventory; terminology became bilingual Indonesian/English; language
  dropdown inside Explore; embedded/self-hosted fonts without Google
  Fonts; 360px minimum width.
- **2026-12-14** — Geometric F + coral square logo adopted (navbar,
  footer, theme-aware favicon); Indonesia/English language dropdown
  inside the Explore dropdown, switching the full page text; website
  theme following the system from before first paint with an
  independent theme toggle; Explore horizontal mechanism written down
  with its native-swipe fallback; gallery label corrected to
  "100 variations".
- **2026-12-13** — First official design system: tokens consolidated in
  `src/app.css` as the single source (PRD brand, light/dark semantics,
  per-section tints, typography, 4px spacing, radius including Create
  tool variants, UI vs display shadow, motion), raw colors in
  components migrated to tokens, focus outline fixed from cyan 1.78:1
  to purple/pink ≥7:1, calculated contrast table, per-section
  background system, component inventory, Create tool variant, and
  terminology written. No redesign and no styleguide route.
- **2026-12-12** — P0–P2 critique applied: hero compacted, Studio as
  curated demo, Explore removed, Features given hierarchy, pattern CTA
  without gradients, Indonesian labels. (Explore later returned; see
  2026-12-14.)
