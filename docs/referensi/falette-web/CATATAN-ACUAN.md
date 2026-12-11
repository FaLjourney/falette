# Catatan acuan: falette-web

Folder ini salinan proyek `falette-web` buatan FaL (11 Desember 2026): Home baru Falette dalam stack yang sama dengan repo ini (SvelteKit 3, Svelte 5, TypeScript 6, Vite 8, adapter-static).

Ini **acuan tampilan dan susunan komponen**, bukan bagian situs. Isinya tidak ikut dibangun, tidak ikut diuji CI, dan tidak di-deploy. Prettier dan ESLint repo mengabaikan folder `docs/`.

## Isi

- `src/lib/components/`: Navbar, Hero, Studio, Preview, Jelajahi, Gallery, Features, HowItWorks, Faq, ClosingCta, WallpaperSvg.
- `src/lib/generator/`: generator wallpaper milik proyek acuan (bukan engine Falette), dengan tes dan snapshot.
- `src/lib/state.svelte.ts`: state Studio bersama.
- `src/app.css`: token warna, tema terang dan gelap, tipografi.
- `e2e/`: tes Playwright dan axe milik proyek acuan.
- `README.md`: catatan asli proyek acuan.

## Yang berbeda dari repo Falette

Hal-hal ini perlu diselesaikan saat komponennya dipindahkan ke `src/`; jangan disalin apa adanya.

- **Generator.** Acuan memakai generatornya sendiri. Di repo ini semua gambar berasal dari `render(config)` di `src/lib/engine` dan modul pola di `src/lib/patterns`.
- **Palet.** Palet acuan (mis. "PRD Pop", "Permen", "Ungu Malam") bukan palet terkurasi di `src/lib/palettes/curated.ts`, dan latar gelapnya ditulis tangan. Di repo ini varian gelap dihitung engine.
- **Font.** Acuan memuat Unbounded, Manrope, dan JetBrains Mono dari Google Fonts lewat `@import`. NFR Privasi dan Keamanan meminta font disimpan di situs sendiri. Inter tidak dipakai lagi (keputusan FaL, 11 Desember 2026).
- **Bahasa.** Acuan hanya berbahasa Indonesia dan teksnya ditulis langsung di komponen. Di repo ini semua teks lewat `src/lib/i18n/en.json` dan `id.json`.
- **Tautan Create.** Acuan menaut ke `https://falette.vercel.app/create/`. Di repo ini tautannya rute sendiri, dengan link berbagi (Lampiran B PRD) bila membawa desain.
- **Atribut `style`.** Beberapa komponen acuan memakai atribut `style`; di halaman yang di-prerender itu dilarang CSP repo ini.
- **Zoom dan "Salin seed".** Keduanya ada di Studio acuan. Nasibnya menunggu keputusan FaL di dokumen usulan desain baru.

## Yang belum diperiksa

Proyek acuan belum dijalankan atau dibangun di sini; isinya baru dibaca dari kode.
