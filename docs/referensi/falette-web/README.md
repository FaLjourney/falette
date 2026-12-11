# Falette Web — Home

Konversi halaman **Home** Falette (generator wallpaper algoritmik) ke stack produksi.
Halaman Create belum dikonversi; tombol Create menaut ke `https://falette.vercel.app/create/`.

## Stack

- **SvelteKit 3** dengan **Svelte 5** (runes: `$state` / `$derived` / `$effect` / `$props`)
- **TypeScript 6**, mode strict
- **Vite 8**
- **@sveltejs/adapter-static** — semua halaman di-prerender saat build, tanpa server, database, atau API
- **Vitest** untuk tes unit dan snapshot
- **Playwright** untuk tes browser, **axe** (`@axe-core/playwright`) untuk aksesibilitas
- **ESLint** (flat config) dan **Prettier**

## Menjalankan

```bash
npm install
npm run dev        # pengembangan
npm run build      # hasil statis di build/
npm run preview    # pratinjau hasil build
```

## Pemeriksaan & tes

```bash
npm run check      # svelte-check + TypeScript strict
npm run lint       # prettier --check + eslint
npm run format     # prettier --write
npm run test       # Vitest (unit + snapshot generator)
npx playwright install chromium   # sekali saja
npm run test:e2e   # Playwright + axe
```

## Struktur

```
src/
  app.css                 design tokens (warna PRD), tema terang/gelap, tipografi
  lib/
    generator/            logika murni: seeded RNG, 4 pola, 12+ palet, SVG deterministik (+ tes)
    components/           Navbar, Hero, Studio, Preview, Jelajahi, Gallery,
                          Features, HowItWorks, Faq, ClosingCta, WallpaperSvg
    state.svelte.ts       state Studio bersama (Galeri memuat pola ke Studio)
  routes/
    +layout.svelte        navbar + reveal-on-scroll gagal-terbuka
    +layout.ts            prerender = true
    +page.svelte          Home
e2e/                      tes Playwright + axe
```

## Catatan konversi

- Bahasa UI Indonesia; istilah mode wallpaper seragam: **Terang / Gelap / Bandingkan**.
- Generator bersifat deterministik: seed + pola + palet + mode + layers yang sama
  selalu menghasilkan SVG yang sama persis (dijaga tes snapshot).
- Navbar Home diringkas: Studio, Galeri, Features, FAQ + dropdown "Jelajahi".
- Galeri sengaja tenang: filter keluarga/mode dan "Muat lagi" saja, tanpa katalog berat.
- Cara Kerja tanpa pinned scroll; parallax hanya di Hero dan Preview,
  menghormati `prefers-reduced-motion`.

## Belum dikerjakan

- Halaman **Create** (panel Perangkat/Pola/Warna/Ekspor, ekspor PNG, ukuran custom).
- i18n penuh Indonesia/English (dropdown bahasa ada di prototipe Create, belum di sini).
- Pola lanjutan menuju 100 pola unik (galeri saat ini 100 variasi dari 4 pola MVP).
