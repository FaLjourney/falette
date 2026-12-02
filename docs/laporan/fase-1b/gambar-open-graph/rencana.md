# Gambar Open Graph statis — rencana

Sesi tersendiri di luar urutan 13 sesi [rencana Fase 1b](../rencana.md), atas permintaan FaL. Bagian gambar Open Graph dari Sesi 13 dimajukan ke sini; sitemap tetap di Sesi 13.

**Status:** menunggu persetujuan FaL dan jawaban di [Pertanyaan](#pertanyaan). Belum ada kode.

**Pengecekan awal:** main sudah memuat PR #16 dan PR #17 (`ae401a6`). Branch `claude/compassionate-dijkstra-ldruf0` dimulai ulang dari main itu.

---

## Cakupan

**ID:** NFR SEO dan berbagi (gambar Open Graph statis), HOME-01 (teks untuk `og:image:alt`), Q7 (`SITE_URL`).

| Masuk | Tidak masuk |
| --- | --- |
| `og:image`, `og:image:width`, `og:image:height`, `og:image:alt`, dan `twitter:card` di Home dan Create, per bahasa | `og:title`, `og:description`, `og:url` (pertanyaan 2) |
| Dua berkas gambar dari FaL di `static/` | Sitemap (Sesi 13) |
| | Halaman pengalih `/` dan `/create/` serta halaman 404 |

## File

| File | Isi |
| --- | --- |
| `static/og-id.png`, `static/og-en.png` | Salinan `poster-1200x630.png` dan `poster-en-1200x630.png` dari FaL, tanpa diubah atau dikompres ulang. SHA-256 berkas asal dan berkas di `static/` dicatat di laporan |
| `src/lib/components/OpenGraph.svelte` | Menulis kelima tag ke `<svelte:head>`. `og:image` = `SITE_URL` + `/og-{lang}.png`; lebar 1200 dan tinggi 630; `twitter:card` = `summary_large_image`. Tag `og:*` memakai atribut `property`, `twitter:card` memakai `name` |
| `src/routes/[lang=lang]/+page.svelte`, `create/+page.svelte` | Memasang `<OpenGraph />`, seperti `<Alternates />` |
| `tests/og.e2e.ts` | Tes di bawah |
| `AGENTS.md` | Hanya peta folder: `static/` dengan kedua gambar, bila FaL mengizinkan (pertanyaan 5) |
| `docs/laporan/fase-1b/gambar-open-graph/laporan.md` | Laporan sesi |

Tidak ada dependensi baru dan tidak ada teks UI baru.

## Uji

Playwright, untuk `/id/`, `/en/`, `/id/create/`, dan `/en/create/`:

- `og:image` persis `https://falette.vercel.app/og-{lang}.png`. Path yang sama diminta dari server uji: status 200, `content-type` `image/png`, dan lebar × tinggi di header PNG (IHDR) 1200 × 630.
- `og:image:width` 1200, `og:image:height` 630, dan `twitter:card` `summary_large_image`.
- `og:image:alt` sama dengan teks kamus bahasa itu (pertanyaan 3).
- Tiap tag muncul tepat sekali di HTML prerender.

Unit: kedua berkas di `static/` berukuran di bawah 100 KB.

Lalu `npm run check`, `npm run lint`, `npm test`, dan `npm run build`. Snapshot ENG-08 tidak tersentuh.

**Tidak bisa diuji di container:** pratinjau link di aplikasi nyata (WhatsApp, X, dan lainnya). Itu baru bisa dicek setelah situs produksi memuat gambarnya, karena `og:image` menunjuk `SITE_URL`, bukan link Preview.

## Pertentangan dan catatan

1. **Jawaban 37 di rencana Fase 1b** memilih (a): gambar dibuat sekali dengan Playwright. Tugas ini memakai (b): FaL menyediakan gambarnya. Rincian Sesi 13 juga masih menyebut gambar buatan Playwright (pertanyaan 5).
2. **PRD hanya menyebut "gambar Open Graph statis"**, tanpa daftar tag. Kelima tag di atas berasal dari permintaan FaL untuk sesi ini.
3. **Subjudul HOME-01 belum ada di kamus.** `en.json` dan `id.json` baru memuat `home.heading`; "Gratis, tanpa akun." dan "Free, no account needed." hanya ada di PRD (pertanyaan 3).

## Pertanyaan

| No. | Hal | Pilihan |
| --- | --- | --- |
| 1 | **Berkas gambar tidak ada di container.** Kedua lampiran tidak sampai ke sesi ini. | (a) FaL meng-commit keduanya ke branch ini sebagai `static/og-id.png` dan `static/og-en.png`. (b) FaL melampirkan ulang. |
| 2 | **`og:title`, `og:description`, `og:url`** tidak diatur di PRD. | (a) Tidak ditambahkan sampai PRD mengaturnya. (b) Ditambahkan setelah FaL menulisnya di PRD: `og:title` dan `og:description` dari title dan meta description halaman, `og:url` dari `SITE_URL` + path halaman. |
| 3 | **Teks `og:image:alt`.** Subjudul belum ada di kamus (catatan 3). | (a) Kunci baru `home.subheading` berisi teks HOME-01 apa adanya; alt = headline + spasi + subjudul, mis. "Wallpaper minimalis dari algoritma. Gratis, tanpa akun." Sesi 11 memakai kunci yang sama untuk hero. (b) Alt hanya memakai `home.heading` sampai Sesi 11 menambah subjudul. |
| 4 | **Alt di Create.** | (a) Sama dengan Home, karena gambarnya sama. (b) Teks lain dari FaL. |
| 5 | **Catatan di dokumen lain.** | (a) Di PR ini: U7 di rencana Fase 1b (jawaban 37 diganti, gambar dari FaL, dikerjakan di sesi ini) dan `static/` di peta folder AGENTS.md. (b) Tidak disentuh; FaL memperbaruinya sendiri. |
