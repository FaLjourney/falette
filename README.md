# Falette

Generator wallpaper algoritmik minimalis yang gratis, tanpa akun, dan
sepenuhnya berjalan di browser. Pilih pola dan palet, acak seed-nya,
unduh SVG-nya.

## Menjalankan

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite (biasanya http://localhost:5173).

## Perintah

| Perintah          | Kegunaan                                         |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | Server pengembangan                              |
| `npm run build`   | Build statis ke folder `build/` (adapter-static) |
| `npm run preview` | Pratinjau hasil build                            |
| `npm run check`   | Pemeriksaan tipe Svelte + TypeScript strict      |
| `npm run lint`    | Prettier + ESLint                                |
| `npm run format`  | Merapikan format dengan Prettier                 |
| `npm run test`    | Tes unit Vitest (engine)                         |

## Stack

SvelteKit 3, Svelte 5, TypeScript 6 strict, Vite 8,
`@sveltejs/adapter-static` (semua halaman di-prerender, tanpa server,
database, atau API), Vitest, ESLint, Prettier. Font Unbounded, Manrope,
dan JetBrains Mono di-self-host lewat Fontsource; tidak ada permintaan
ke Google Fonts.

## Struktur

```
src/lib/engine/    Engine render SVG murni (seed deterministik, OKLCH)
src/lib/patterns/  24 pola (MVP + Fase 2): Arcs, Hills, Waves, Gradient, Mesh Gradient, Blobs, Dots, Stripes, Circles, Low Poly, Truchet, Radial Burst, Ridge Lines, Topography, Duotone Shapes, Voronoi, Hexagon, Bauhaus, Phyllotaxis, Papercut, Wavy Stripes, Mondrian, Conic Gradient, Pine Forest
src/lib/components/ Navbar, Studio, Jelajahi, Galeri, Logo, Wallpaper
src/lib/palettes.ts 36 palet kurasi
src/lib/catalog.ts  100 variasi katalog (deterministik)
src/lib/i18n.ts     Teks Bahasa Indonesia dan English
src/routes/         Home page
docs/               PRD Home, design system, keputusan Q1–Q23
```

Engine dan pola di `src/lib/engine/` dan `src/lib/patterns/` adalah
salinan apa adanya dari engine resmi Falette; perubahan pada isinya
mengubah hasil render dan membutuhkan kenaikan versi engine.

## Dokumen

- [PRD Home](docs/PRD-Home.md)
- [Design system](docs/design-system.md)
- [Keputusan Q1–Q23](docs/keputusan-Q1-Q23.md)

## Lisensi

Kode berlisensi [MIT](LICENSE). Wallpaper yang kamu buat berlisensi
CC0, bebas dipakai termasuk untuk keperluan komersial.

Ikon antarmuka memakai [Lucide](https://lucide.dev) (lisensi ISC), path
SVG-nya di-inline per ikon di `src/lib/components/Icon.svelte` — tanpa font
ikon, tanpa CDN, dan tanpa kewajiban atribusi.

Pratinjau: https://faljourney.github.io/falette/
Deploy: GitHub Pages dari branch main.
