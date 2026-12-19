# Valchora Product Decisions Q1–Q23

A single file for all Valchora product decisions.
Last updated: 20 December 2026.

Renamed from Falette to Valchora on 2026-12-20. The repository is
`FaLjourney/valchora` and the site lives at valchora.vercel.app; the
old falette.vercel.app address redirects there permanently (HTTP
308). The decisions below keep the old name where they quote the
original wording.

Sources: Q1–Q11 come from the Falette PRD dated 4 December 2026;
Q12–Q23 come from the open questions in PR 29 and were approved by
FaL on 13 December 2026. If the PRD in the repository contains a
newer wording of Q1–Q11, the repository wording prevails and this
file is updated to follow it.

This revision translates the document into English and reconciles
each decision with the live product as of 20 December 2026. The
original decisions are preserved as written; where later practice
replaced a decision, the status says so and the original text
stays. No new Q1–Q23 decisions are recorded here.

Status meanings:

- **Decided** — in effect, and not reopened without a new decision.
- **Open** — the stated proposal applies in the meantime; no final
  decision has been taken.
- **Superseded** — later practice has replaced the decision or the
  interim proposal. The replacement state is described under the
  decision.
- **Partially superseded** — part of the decision still holds and
  part has been replaced by later practice. Both parts are named.

## Live state at this revision

Valchora is live at <https://valchora.vercel.app/>, with the editor at
<https://valchora.vercel.app/create/> and English routes at `/en/` and
`/en/create/`. The repository is `FaLjourney/valchora`;
falette.vercel.app redirects to valchora.vercel.app permanently
(HTTP 308). GitHub Pages was unpublished
on 19 December 2026; Vercel is the canonical host. The catalog
contains 200 patterns, 36 palettes, and 4 layer effects (Grain,
Scanlines, Reeded Glass, Light Leaks). Create offers automatic
screen detection, 20 device presets, and a custom size from 320 to
7680 px per side, and exports PNG, SVG, or SVG source code in light,
dark, or both variants.

## Summary

| ID  | Question                                                                                            | Decision / proposal                                                                                       | Status               |
| --- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------------------- |
| Q1  | Preview as a Home section or its own page?                                                          | A Home section, now named Pratinjau / Preview                                                             | Decided              |
| Q2  | Technology stack?                                                                                   | SvelteKit 3, Svelte 5, TypeScript 6 strict, Vite 8, adapter-static, static hosting on Vercel              | Decided              |
| Q3  | Use analytics?                                                                                      | Not in the MVP; if needed, cookieless analytics                                                           | Open                 |
| Q4  | License for generated wallpapers and code?                                                          | Wallpapers free to use incl. commercially, no attribution (originally worded CC0); code MIT, now AGPL-3.0 | Partially superseded |
| Q5  | Site languages?                                                                                     | English and Indonesian in the MVP, seven more languages in Phase 2                                        | Decided              |
| Q6  | Layer effects (grain, scanlines, light leaks)?                                                      | Not in the MVP; optional layers in Phase 3                                                                | Superseded           |
| Q7  | Domain?                                                                                             | The valchora.vercel.app subdomain first                                                                   | Decided              |
| Q8  | Final preset list?                                                                                  | The 14 presets in PRD Appendix A                                                                          | Superseded           |
| Q9  | Create styled as an accent button in the navbar?                                                    | Yes, as the primary call to action on Home; active marker in Create                                       | Partially superseded |
| Q10 | Release the 16 Pixel and Glyph patterns as PNG-only, defer them, or drop them?                      | Deferred until after Phase 3                                                                              | Superseded           |
| Q11 | Dither gradient PNGs?                                                                               | Not in the MVP; decide before the Export panel is built                                                   | Open                 |
| Q12 | Does Home stay available in English? How do visitors switch language?                               | Yes; a language dropdown stays in the Home and Create navbars                                             | Decided              |
| Q13 | Does "Pola" (Patterns) stay in the "Lainnya" (More) dropdown?                                       | No; More contains Beranda, Pratinjau, Cara Kerja                                                          | Superseded           |
| Q14 | Does the Create navbar say "Home" or "Beranda"?                                                     | Follows the active language: Beranda / Home                                                               | Decided              |
| Q15 | Does Shuffle in Studio change the seed only, or seed and palette?                                   | Seed only                                                                                                 | Decided              |
| Q16 | Do device choice and Copy SVG code belong in Advanced controls? What does Layers mean for Gradient? | Device yes; Copy SVG code no; Layers follows the pattern parameter schema                                 | Partially superseded |
| Q17 | Does the Create link from Studio carry the design? SVG file name per EXP-05 or the prototype?       | It carries the design; file name follows EXP-05                                                           | Decided              |
| Q18 | Three prototype texts conflict with the direction: Undo, "copying SVG", seed `falette-1`            | The direction wins; the texts change                                                                      | Decided              |
| Q19 | Footer with a © line and a license link?                                                            | Yes                                                                                                       | Partially superseded |
| Q20 | Preview parallax and Studio tilt?                                                                   | Studio tilt yes; Preview parallax no                                                                      | Partially superseded |
| Q21 | Do Compare, Undo, zoom, and the link notice in Create wait for the Create prototype?                | Yes, all of them wait; Home first                                                                         | Superseded           |
| Q22 | Remove the iPhone save FAQ, or add it back?                                                         | Add it back; six questions in full                                                                        | Decided              |
| Q23 | Minimum width 390 px or 360 px?                                                                     | 360 px                                                                                                    | Decided              |

Count at this revision: 11 decided and in effect, 2 open, and 10
superseded — 5 in full (Q6, Q8, Q10, Q13, Q21) and 5 in part
(Q4, Q9, Q16, Q19, Q20).

## Q1–Q11 from the PRD

### Q1 — Preview as a Home section or its own page?

Decided: a section on Home. After the design-system amendment, the
section is named Pratinjau in the Indonesian interface and
Preview in the English interface. It compares the light and dark
versions of the same design with a slider.

Current state: in effect. Home carries the Preview section with the
comparison slider; there is no separate Preview page.

### Q2 — Technology stack?

Decided: SvelteKit with adapter-static, every page prerendered to
static files, hosted on Vercel's Hobby plan. Current versions:
SvelteKit 3, Svelte 5, TypeScript 6 in strict mode, Vite 8, with
Vitest for unit and snapshot tests, Playwright and axe for browser
and accessibility tests, and ESLint and Prettier. No server,
database, or API.

Current state: in effect for the framework, language, build tool,
adapter, hosting, Vitest, ESLint, and Prettier. Playwright and axe
are not present in the repository's dependencies as of this
revision, so that part of the decision is not yet implemented; it
has not been replaced by another tool.

### Q3 — Use analytics?

Open. Interim proposal: not in the MVP; if needed, cookieless
analytics. To be decided at the latest before the release review.

Current state: still open. No analytics is installed, and the site
states that no data is sent to a server and no third-party tracker
is used. That matches the interim proposal; it is not a final
decision.

### Q4 — License for generated wallpapers and code?

Decided: wallpapers created by users are licensed CC0 (free to
use, including commercially); the code is licensed MIT, with a
LICENSE file in the repository and a "Lisensi MIT" / "MIT license"
link in the footer.

**Partially superseded (19 December 2026).** The code license
changed from MIT to AGPL-3.0 by the owner's decision, so that anyone
running a modified Valchora as a service must offer its source. The
wallpaper part is unchanged: created wallpapers are not covered by
the AGPL and stay free to use, including commercially, with no
attribution asked.

Current state: the repository carries the AGPL-3.0 LICENSE and the
footer links to it as "Lisensi AGPL-3.0" / "AGPL-3.0 license"; the
site, README, and PRD state that created wallpapers are free to use,
including commercially, with no attribution asked. The CC0 name is
not used for wallpapers anywhere current; it survives only in the
original decision wording above.

### Q5 — Site languages?

Decided: English and Indonesian in the MVP, seven more
languages in Phase 2, with English as the fallback. Menu, section,
and control labels follow the active page language; the product
names stay Valchora, Studio, and Create. See also Q12 and Q14.

Current state: in effect for the MVP scope. The interface ships in
Indonesian and English only; the seven Phase 2 languages have not
been added, and no decision here records them as dropped.

### Q6 — Layer effects (grain, scanlines, light leaks)?

Open at the time. Interim proposal: not in the MVP; in Phase 3 they
become optional layers that are stored in the share link.

**Superseded.** Layer effects have shipped in Create ahead of that
schedule: four effects (Grain, Scanlines, Reeded Glass, and Light
Leaks), each with a strength control, applied over any pattern and
stored in the URL hash (`fx=`) so a shared link reproduces them.
Reeded Glass was not named in the original question.

### Q7 — Domain?

Decided: the valchora.vercel.app subdomain first; a custom domain
can follow.

Current state: in effect. The canonical URLs, Open Graph URLs,
sitemap, and robots file all point to valchora.vercel.app,
falette.vercel.app redirects there permanently (HTTP 308), and
GitHub Pages was unpublished on 19 December 2026, leaving Vercel as
the sole host. No custom domain has been adopted.

### Q8 — Final preset list?

Decided at the time: the 14 presets in PRD Appendix A. Create
uses the visitor's screen size directly, so presets are only for
other devices. A new preset is created only for a new size class.

**Superseded.** Create now offers 20 presets (five each for
phone, tablet, laptop, and desktop), alongside mandatory automatic
screen detection and a custom size from 320 to 7680 px per side.
The principle that presets serve devices other than the visitor's
own screen still holds; the 14-preset list does not.

### Q9 — Create styled as an accent button in the navbar?

Decided at the time: yes, as the primary call to action. On Home the
button reads "Mulai Create" and stays compact on phones. In Create,
Create is the active-page marker in the minimal tool navbar, so that
Download becomes the primary action on that screen.

**Partially superseded.** The Home half holds: "Mulai Create" is the
accent call to action in the Home navbar and collapses to a compact
icon button on small phones. The Create half no longer holds: the
Create navbar carries the logo, a Beranda/Home link, the language
dropdown, and the theme toggle, with no Create active-page marker.
Download remains the primary action in Create.

### Q10 — Release the 16 Pixel and Glyph patterns as PNG-only, defer them, or drop them?

Open at the time. Interim proposal: defer until after Phase 3.
Glyph patterns can still be SVG if the letters are stored as paths;
Pixel patterns need a dedicated canvas render path because the
engine and PNG export are SVG-based.

**Superseded.** The catalog has grown to 200 SVG patterns, and
glyph- and pixel-style patterns are part of it: Big
Glyph, Alphabet Grid, ASCII, Braille, Ampersand, Pixel Sort, and
Dithering. They render through the same SVG engine as every other
pattern and export as both PNG and SVG; there is no PNG-only class
and no separate canvas render path. Two details differ from the
original assumptions: glyph patterns draw letters as SVG text in
generic font families rather than as stored paths, and the exact
original set of 16 is not tracked in the repository, so this
revision does not claim those specific 16 shipped.

### Q11 — Dither gradient PNGs?

Open. Interim proposal: not in the MVP. Chromium already applies its
own dithering; to be decided before the Export panel is built, after
testing in Safari and Firefox.

Current state: still open, and the stated deadline has passed. The
Export panel has been built and PNG export rasterizes the SVG
through a browser canvas with no added dithering step, which
matches the interim proposal in practice. No final decision,
including the Safari and Firefox test, is recorded, so the question
remains open rather than decided by default.

## Q12–Q23 from PR 29

Approved by FaL on 13 December 2026. Full detail and reasoning are
in `Jawaban-Pertanyaan-Terbuka-Home-Falette.md`; the wording below
is the final decision in each case.

### Q12 — Does Home stay available in English? How do visitors switch language?

Yes. English and Indonesian remain the MVP scope with a route per
language. The language dropdown stays in both the Home navbar and
the Create navbar, because without it visitors have no visible way
to switch language.

Current state: in effect as decided. Both navbars carry the language
dropdown, and there is a route per language: Indonesian at `/` and
`/create/`, English at `/en/` and `/en/create/`. The URL decides the
language; choosing one in the dropdown navigates to the matching
route (hash preserved) and saves the preference in `localStorage`
(key `falette-lang`, kept from before the rename), which never
overrides the URL. (An earlier revision recorded this as partially
superseded when language was an in-page toggle on a single route;
the routes have since shipped.)

### Q13 — Does "Pola" (Patterns) stay in the "Lainnya" (More) dropdown?

No. The More dropdown contains Beranda, Pratinjau, and Cara Kerja
(Home, Preview, How It Works). The Gallery is already where patterns
and variations are found; two names for one job is repetition.

**Superseded.** The dropdown is now labelled Jelajahi / Explore and
contains five entries: Beranda, Pratinjau, Jelajahi, Pola, and Cara
Kerja. "Pola" is back in the dropdown, pointing at the Gallery
section, and Jelajahi has been added alongside it.

### Q14 — Does the Create navbar say "Home" or "Beranda"?

It follows the active language: "Beranda" in the Indonesian
interface, "Home" in the English interface. The Valchora logo
also leads Home.

Current state: in effect as decided.

### Q15 — Does Shuffle in Studio change the seed only, or seed and palette?

**Seed only**, per PAT-04. Pattern, parameters, and palette stay.

Current state: in effect. Studio Shuffle replaces the seed and
nothing else.

### Q16 — Do device choice and Copy SVG code belong in Advanced controls? What does Layers mean for Gradient?

Device choice **does** belong in Advanced controls. Copy SVG code
does **not** belong in the Home MVP; it is a Create feature, and on
Home Download SVG is enough. Layers follows the pattern parameter
schema: for Gradient, show its real parameters from the repository
engine under their own names, and if Gradient has no layer
parameter, do not show a Layers control for that pattern. No slider
that does not change the result.

**Partially superseded.** Copy SVG code is still absent from Home
and present in Create, and the Studio slider still follows the
pattern parameter schema under the parameter's own name, shown only
when the pattern has such a parameter. The Advanced-controls
grouping itself no longer exists: device choice is a visible
phone/tablet/desktop switch in Studio, and in Create the device
presets live in their own Device panel.

### Q17 — Does the Create link from Studio carry the design? SVG file name per EXP-05 or the prototype?

Yes, the Create link carries the design currently on screen
(pattern, seed, palette, background, parameters) through the hash;
device size and display mode are not carried. The SVG file name
follows EXP-05:
`valchora-{pattern}-{mode}-{width}x{height}-{seed}.svg`.

Current state: in effect. The Home call to action links to Create
with the current design in the hash, and downloads use the EXP-05
name for both SVG and PNG. The hash has since grown to also carry
custom colors and active layer effects. That extends the decision;
the part settled here still holds.

### Q18 — Three prototype texts conflict with the direction

The direction and the engine facts win over the prototype texts: the
**Undo** promise is removed or rewritten without that promise;
**"copying SVG"** becomes **"downloading SVG"**; the example seed
**`falette-1`** is replaced by a numeric seed from the repository
engine, for example `42137`, with the proof that two identical
images come from the same seed kept in place.

Current state: in effect. Neither Home nor Create promises Undo or
offers it, Home downloads SVG rather than copying it, and the
default design seed is the numeric `42137`.

### Q19 — Footer with a © line and a license link?

Yes, per HOME-13: ©, the build year, the Falette name, a maker
credit, and a license link ("Lisensi MIT" at the time), at a
contrast of at least 4.5:1,
with no logo or additional menu.

**Partially superseded.** The © line with year, Valchora name, maker
credit, and license link is in place; since 19 December 2026 the
link reads "Lisensi AGPL-3.0" / "AGPL-3.0 license" (see Q4). The "no logo" part no
longer holds: the footer also carries the Valchora logo and wordmark.
No additional menu has been added.

### Q20 — Preview parallax and Studio tilt?

Studio tilt is used, subtle, precise pointers on desktop only,
off on touch and under `prefers-reduced-motion`. Preview parallax
is not used; the comparison slider is already that section's
motion.

**Partially superseded.** Studio tilt holds as decided: mouse
pointers only, disabled under `prefers-reduced-motion`. Preview
parallax, however, is now present: decorative shapes in the Preview
section (and the hero) move on scroll, also disabled under
`prefers-reduced-motion`. The comparison slider remains the
section's primary motion.

### Q21 — Do Compare, Undo, zoom, and the link notice in Create wait for the Create prototype?

Yes, all of them wait for the Create prototype and the rewritten
Create plan. Home is finished first; no Create question blocks
the Home PR.

**Superseded by completion.** The sequence was followed, Home was
finished first, and Create has since been built and shipped, so
nothing is waiting any longer. Of the four named features, Compare
(light/dark side by side) and zoom shipped in Create; Undo did not
ship and is not promised anywhere; and no dedicated link notice is
present; shared state is carried in the URL hash with no notice
shown.

### Q22 — Remove the iPhone save FAQ, or add it back?

**Add it back.** The FAQ keeps the PRD's six product questions,
including saving to Photos on iPhone and setting a wallpaper on
Android. Answers may be condensed; the facts may not be lost.

Current state: in effect. The FAQ has six questions, and the
phone-install answer covers both Android (set as wallpaper from the
gallery) and iPhone (save the image, then set it through Settings).

### Q23 — Minimum width 390 px or 360 px?

**360 px**, per the PRD responsive requirement of 360–2560 px with
no horizontal page scroll. Home is tested at minimum at 360, 390,
768, and 1280 px, in both themes and both languages.

Current state: in effect as the minimum-width requirement; the
layout is built to avoid horizontal page scroll at 360 px.

## Questions still open

Only Q3 and Q11, each with its interim proposal above. Q6 and Q10,
open when this file was first written, have since been replaced by
later practice and are marked superseded. Q11's original deadline,
before the Export panel was built, has passed without a recorded
decision, so it stays open until one is taken.
