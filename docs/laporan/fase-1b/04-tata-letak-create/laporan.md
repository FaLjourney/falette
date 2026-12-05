# Sesi 4: Tata letak Create, Acak, dan Unduh — laporan

Sesi 4 dari [rencana Fase 1b](../rencana.md), sesuai [rencana sesi](rencana.md) yang disetujui FaL dengan jawaban 1–12. Branch `claude/quirky-mayer-klx894`, dari main `9a8c82f`, di PR [#25](https://github.com/FaLjourney/falette/pull/25) (draft).

**Status:** kode dan tes selesai. `check`, `lint`, dan tes unit lulus, `build` berhasil, dan tes Playwright Chromium lokal lulus (420 dari 420). Perbaikan setelah review FaL ada di [bagian tersendiri](#perbaikan-setelah-review-fal); hasil CI di [bagian CI](#ci).

PR tetap draft sampai ketiga job CI hijau di commit terakhir. Setelah itu FaL yang menandainya siap dan menggabungkannya. Sesi 11 berjalan bersamaan dan juga menambah teks ke `en.json` dan `id.json`; bila PR Sesi 11 masuk lebih dulu, branch ini perlu di-rebase, dengan urutan kunci di kedua file tetap sama (`tests/i18n.test.ts`).

**Yang masih tersisa:**

1. Kotak lengkap EXP-06 dan EXP-07 ("Unduh lebih kecil", "Unduh SVG", tawaran setengah luas) menunggu Sesi 10 (jawaban 2).
2. Isi kelima bagian panel menunggu Sesi 5 sampai 10. Di sesi ini baris dan lembar hanya berisi judul, kecuali pesan PNG di Ekspor.
3. Uji di perangkat nyata, terutama ekspor di iPhone (langkahnya di [Uji ekspor di iPhone](#uji-ekspor-di-iphone-untuk-fal)).

---

## Yang berubah

| Commit | File | Isi | ID |
| --- | --- | --- | --- |
| `a2a8f07`, `edc5236`, `a7cc8ca` | `rencana.md` | Rencana sesi, revisi setelah dua pemeriksa, dan jawaban FaL | |
| `75be5c9`, `c7aab10` | `design.svelte.ts`, `variants.ts`, `summary.ts`, `download.svelte.ts`, `en.json`, `id.json`, tes unit | `shuffle()`, teks ringkasan, keadaan Unduh, teks Create, dan nama 14 preset | PAT-04, EXP-01, EXP-06, EXP-07, DEV-02 |
| `d38aa63` | `ActionBar`, `BottomSheet`, `ControlPanel`, `ExportMessage`, `SummaryBar`, `Preview`, `Icon`, halaman Create | Tata letak desktop dan lembar, bar aksi, pintasan R, sambungan Unduh | 8.1, PAT-04, EXP-01, EXP-04, EXP-06, EXP-07 |
| `71a5fd7` | `tests/create-layout.e2e.ts`, `tests/create-state.e2e.ts` | Tes tata letak, lembar, Acak dan R; T3 untuk Acak; harapan tata letak Sesi 3 dihitung ulang ([Tes Sesi 3](#tes-sesi-3-yang-berubah)) | 8.1, PAT-04, T3 |
| `e3efcda` | `tests/create-download.e2e.ts` | Tes Unduh: dimensi dan nama berkas, sibuk, gagal, terlalu besar | EXP-01, EXP-05, EXP-06, EXP-07 |
| `c288eef` | `BottomSheet.svelte`, tes | Lembar yang terbuka sendiri tidak memindahkan fokus ([catatan 5](#penyimpangan-dan-catatan)) | 8.1, EXP-06 |
| `4713878` | `gambar/*.png` | Tangkapan layar | |
| `5d78f1a` | halaman Create, `ExportMessage`, `ControlPanel`, `ActionBar`, `BottomSheet`, `variants.ts`, tes | Temuan review independen ([Review independen](#review-independen)) | 8.1, EXP-06, EXP-07 |
| `61a949d`, `64c04de` | `laporan.md` | Laporan ini dan hasil CI pertama | |
| `03c0c36` | `Preview.svelte`, `Icon.svelte`, `ExportMessage.svelte`, tes | Tinggi minimum preview di bawah 1024 px dan ikon peringatan di pesan PNG ([Perbaikan setelah review FaL](#perbaikan-setelah-review-fal)) | 8.1, EXP-06, EXP-07 |
| Commit laporan berikutnya | `laporan.md`, `gambar/*.png` | Bagian perbaikan, tes baru, dan tangkapan layar baru | |

Yang tidak disentuh: engine, modul pola, `src/lib/export/` (hanya dipakai), `src/lib/share/`, `presets.json`, snapshot ENG-08, PRD, katalog, AGENTS.md, `src/app.css`, layout bahasa, navbar, `src/routes/[lang=lang]/+page.svelte`, dan komponen Home. `git diff --name-only origin/main...HEAD` di luar `docs/` hanya memuat file di tabel di atas. Tidak ada dependensi baru. Versi engine tetap 1.

---

## Cara kerja

**Satu `<aside>` untuk kedua tata letak.** `<aside aria-label="Pengaturan">` berisi baris akordeon (desktop), kartu ringkasan dan lembar (di bawah 1024 px), dan satu bar aksi. CSS yang memilih bagian mana yang tampil, sehingga HTML prerender sudah punya tata letak akhirnya dan tidak ada lompatan setelah JavaScript dimuat. Bar aksi cukup satu, jadi tombol Acak dan Unduh tidak pernah ganda di DOM.

**Tinggi satu layar.** `<main>` memakai `min-block-size: calc(100dvh - var(--navbar-height))`, bukan tinggi tetap dan bukan `overflow: hidden`. Panggung dan area baris memakai `flex: 1 1 0` dengan `min-block-size: 0`, jadi keduanya mengambil sisa tinggi. Bila isi memang lebih tinggi (teks 200% dengan pemberitahuan link di layar 320 px), halaman memanjang dan bisa digulir. Di bawah 1024 px panggung punya tinggi minimum, sehingga gambar preview setidaknya 72 px; bila tidak muat, halaman memanjang ([Perbaikan setelah review FaL](#perbaikan-setelah-review-fal)). Panggung diberi `overflow: clip`, supaya isinya tidak bocor keluar panggung.

**Desktop.** Panel 380 px (jawaban 11), padding `<main>` 24/32/32 px, lebar `<main>` paling besar 1440 px. Judul baris menempel di area gulir lewat `position: sticky` dengan `--i` (urutan baris, dari `:nth-child`) dan `--oi` (baris yang terbuka, dari `data-open`), tanpa atribut `style`. Di bawah tinggi 880 px dan 700 px panel dirapatkan (B7).

**Di bawah 1024 px.** Lima kartu (tiga kolom di bawah 372 px, B8). Mengetuk kartu membuka `<dialog>` non-modal lewat `show()` di tempat kartu (jawaban 5 dan 12), dengan tinggi 404 px, 324 px untuk Pola dan Warna, dan 132 px untuk Mode (jawaban 10). Di layar pendek lembar dipendekkan menjadi `max(132px, 100dvh − navbar − 320px)`. Selesai, Esc, dan geser 64 px menutupnya (jawaban 8); fokus kembali ke kartu asal setelah kartunya muncul lagi (`tick()`).

**Pesan PNG.** `ExportMessage` selalu memasang dua wadah, `role="status"` dan `role="alert"`; yang berganti hanya isinya. Pesan hanya ditaruh di tata letak yang sedang tampil (`matchMedia('(min-width: 1024px)')`), sehingga ID `png-too-large` yang dirujuk `aria-describedby` milik Unduh tidak pernah ganda. Saat pesan muncul, baris Ekspor terbuka sendiri, juga lembar Ekspor di bawah 1024 px (jawaban 3), tanpa memindahkan fokus. Hanya kemunculan pesan yang memicu pembukaan itu: Ekspor bisa ditutup dan bagian lain dibuka selama pesan tampil.

**Unduh.** `checkPngSize` dijalankan bila lebar atau tinggi desain berubah (bukan bila seed berubah). Saat ditekan, SVG varian Terang dirender dari desain saat itu, `svgToPng` membuat PNG (worker bila bisa), lalu `downloadFile` menyimpannya dengan nama `exportFileName`. Selama itu tombol berlabel "Menyiapkan…" tanpa ikon, `aria-disabled="true"`, dan penangan kliknya tidak melakukan apa-apa.

**R.** Penangan `keydown` di `window`. Diabaikan bila sasaran adalah isian teks (`input` selain range dan color, `textarea`, `select`, `contenteditable`), berada di dalam `[role="listbox"]`, ada Ctrl/Cmd/Alt, atau `event.repeat` (B13).

---

## Hasil uji

| Perintah | Hasil |
| --- | --- |
| `npm run check` | 0 galat, 0 peringatan (469 file) |
| `npm run lint` | Prettier dan ESLint bersih |
| `npm test` | 34 file, 1095 tes lulus |
| `npm run build` | Berhasil |
| `npx playwright test --project=chromium` | 420 dari 420 lulus (lokal, lihat catatan 1) |

Tes baru:

- **Unit:** `summary.test.ts` (14 preset di kedua bahasa, ukuran bukan preset, 12 palet, palet ubahan menjadi Kustom), `download.test.ts` (sibuk menolak tekanan kedua, berhasil dan gagal kembali siap, terlalu besar menolak, ukuran muat membatalkan), dan tiga tes `shuffle()` di `design-state.test.ts`.
- **`create-layout.e2e.ts` (34 tes):** urutan dan ringkasan baris di en dan id, buka-tutup baris, tanpa scroll halaman di 1024 × 640, 1280 × 800, dan 2560 × 1440, panel 380 px setinggi panggung, petunjuk R, Acak dan R (hanya `s` berubah, `history.length` tetap), pengecualian R, lima kartu dan visualnya di 360, 390, dan 800 px, lembar (fokus, non-modal, tinggi, Selesai, Esc, geser, geser pendek, gerak dikurangi, teks Indonesia), Acak berikon saja di bawah 330 px, pemberitahuan link di 320, 390, dan 1280 px, tinggi minimum preview (6 tes, lihat [Perbaikan](#perbaikan-setelah-review-fal)), dan axe terang dan gelap dengan Ekspor terbuka dan lembar terbuka.
- **`create-download.e2e.ts` (11 tes):** PNG `ios-63`, `mba-13`, dan `w=1000&h=1500` dengan dimensi IHDR dan nama EXP-05; keadaan sibuk (PNG ditahan lewat `createImageBitmap` sampai tes melepasnya); gagal di en dan id (worker dimatikan, `toBlob` gagal); terlalu besar di desktop dan lembar (batas Safari 16,7 MP ditiru lewat `getContext`), termasuk gaya Nonaktif, deskripsi aksesibel, tidak ada unduhan saat ditekan, dan aktif lagi saat ukuran muat; ikon peringatan di kedua pesan; Ekspor bisa ditutup selama pesan tampil; `desk-5k` (14,7 MP) muat.
- **T3 untuk Acak** (jawaban 9) di `create-state.e2e.ts`: satu penulisan hash, satu render (dihitung dengan `PerformanceObserver`, bukan `getEntriesByName`), tanpa `hashchange`, fokus dan `scrollY` 150 tidak berubah, hanya `s` yang berbeda.

### Tes Sesi 3 yang berubah

Sesuai tabel di rencana. Maksud tiap tes tetap; hanya harapannya yang dihitung ulang.

| Tes di `tests/create-state.e2e.ts` | Sebelum | Sesudah |
| --- | --- | --- |
| Kerangka tanpa JS (en, id) dan "the loaded page keeps the height of the skeleton" | Tinggi panggung `0.7 × 720` | Tinggi panggung sama dengan sisa tinggi (`remainingHeight()`: desktop `innerHeight − navbar − 24 − 32`, di bawah 1024 px jarak navbar ke `<aside>`), dan halaman tidak bergulir |
| 35 kasus tata letak | `0.7 × tinggi viewport` | Sama seperti di atas |
| `stageBox()` | Kotak isi = kotak luar − padding | Juga dikurangi tepi, karena panggung kini bertepi 1 px |
| Susunan tetap `1024×900, w=1200&h=1000` dan `1440×900, d=desk-fhd` | `side` | `stacked`. Rumus `layout.ts` di panggung yang lebih sempit memilih bertumpuk; pernyataan "rumus memilih susunan ini" di tes yang sama tetap lulus, jadi harapan tetap ini hanya disamakan |

Tes T3 dengan `makeScrollable` dan `scrollY` 150 tidak berubah dan tetap lulus.

---

## Pengukuran

JavaScript awal, gzip, diukur seperti `tests/budget.e2e.ts` (semua skrip sampai jaringan diam) di build lokal:

| Halaman | Ukuran | Batas (NFR Performa) |
| --- | --- | --- |
| `/en/` | 45,7 KB | 100 KB |
| `/en/create/` | 62,9 KB | 200 KB |
| `/id/create/` | 62,8 KB | 200 KB |

---

## Review independen

Setelah semua tes lulus, satu pemeriksa terpisah membaca diff terhadap `origin/main`, AGENTS.md, rencana, dan catatan design system. Temuannya kuperiksa sendiri:

| No. | Temuan | Tindakan |
| --- | --- | --- |
| 1 | **Di bawah 1024 px lembar Ekspor tidak bisa ditutup atau diganti selama pesan tampil.** Efek pembuka ikut membaca `sheet`, jadi menutup lembar langsung membukanya lagi. | Diperbaiki dengan `untrack()` (`5d78f1a`). Tes baru gagal tanpa perbaikan ini dan lulus dengannya. |
| 2 | Lembar yang terbuka sendiri memindahkan fokus ke Selesai; tesku hanya memeriksa dialognya. | Sudah kutemukan sendiri dari tangkapan layar dan kuperbaiki di `c288eef`; tes kini memeriksa `document.activeElement`. |
| 3 | `role="status"` dibuat bersamaan dengan teksnya, jadi bisa tidak dibacakan. | Wadah live region kini selalu ada (`5d78f1a`). |
| 4 | `Thumbnail.svelte` tidak dibuat, dan `variantConfig` diekspor tanpa pemakai lain. | `variantConfig` tidak diekspor lagi. Thumbnail: [catatan 3](#penyimpangan-dan-catatan). |
| 5 | Jarak non-token: `gap: 10px`, padding petunjuk R `2px 7px`, garis pegangan `6px`, `gap: 2px` di pesan. | Diganti dengan turunan token: `--space-2`, `calc(var(--space-1) / 2) var(--space-2)`, `calc(var(--space-1) * 1.5)`, `calc(var(--space-1) / 2)`. Jarak ikon Acak dan Unduh jadi 8 px, bukan 10 px seperti papan. |
| 6 | `closeSheet` menganggap `activeElement` null sebagai "di dalam lembar" dan cocok dengan `<dialog>` lain. | Diperiksa dengan `closest('dialog[aria-labelledby="sheet-title"]') != null`. |
| 7 | `download.check` berjalan di setiap Acak karena `deviceSize()` membuat objek baru. | Efek kini membaca lebar dan tinggi sebagai angka. |

Yang diperiksa pemeriksa dan tidak bermasalah: tidak ada atribut `style` di markup, tidak ada warna hardcode, semua teks lewat i18n, tidak ada `any` atau `console.log`, ID unik, pengecualian R sesuai B13, dan alur sibuk dan gagal di `download.svelte.ts`.

---

## CI

Run [47550705059](https://github.com/FaLjourney/falette/actions/runs/47550705059) di commit `61a949d` (laporan ini, versi pertama). Kodenya sama dengan `5d78f1a`, yang run-nya dibatalkan oleh push berikutnya (`cancel-in-progress`).

| Job | Hasil |
| --- | --- |
| `verify` (check, lint, tes unit, build) | Lulus |
| `e2e-chromium` | Lulus |
| `e2e-firefox-webkit` | Lulus |
| Vercel Preview Comments | Lulus |

Commit yang mengisi bagian ini hanya mengubah `laporan.md`.

Untuk commit perbaikan `03c0c36` dan seterusnya: lihat [CI setelah perbaikan](#ci-setelah-perbaikan).

---

## Jawaban FaL yang diminta dicatat

- **Jawaban 12 menggantikan jawaban 16 (a) di rencana induk.** Lembar adalah `<dialog>` non-modal yang dibuka dengan `show()`, tanpa perangkap fokus, sehingga preview, Acak, dan Unduh tetap bisa dipakai saat lembar terbuka. Fokus tetap pindah ke dalam lembar saat kartu diketuk, dan kembali ke kartu saat lembar ditutup.
- **B13**, dua perilaku yang belum ada di PRD, disetujui FaL: mengetuk baris yang terbuka menutupnya, dan R diabaikan dengan Ctrl/Cmd/Alt atau saat tombol ditahan.
- **B12**: label panel "Pengaturan" / "Settings", belum ada di PRD.

---

## Tangkapan layar

Dari build lokal di Chromium (`deviceScaleFactor` 2), bukan dari link Preview. Bahasa Indonesia, Arcs, Senja, seed 42, `ios-63` kecuali disebut lain.

Desktop 1280 × 800, terang dan gelap:

![Create desktop, terang](gambar/desktop-light.png)

![Create desktop, gelap](gambar/desktop-dark.png)

Ponsel 390 × 844, terang dan gelap:

![Create ponsel, terang](gambar/ponsel-light.png)

![Create ponsel, gelap](gambar/ponsel-dark.png)

Lembar Warna terbuka, terang dan gelap:

![Lembar Warna, terang](gambar/ponsel-lembar-light.png)

![Lembar Warna, gelap](gambar/ponsel-lembar-dark.png)

Keadaan sibuk ("Menyiapkan…"), desktop:

![Unduh sedang menyiapkan](gambar/desktop-menyiapkan.png)

PNG terlalu besar (`w=7680&h=4320`, batas Safari ditiru), desktop dan ponsel, dengan ikon peringatan:

![PNG terlalu besar, desktop](gambar/desktop-terlalu-besar.png)

![PNG terlalu besar, ponsel](gambar/ponsel-terlalu-besar.png)

PNG gagal dibuat, desktop:

![PNG gagal dibuat, desktop](gambar/desktop-gagal.png)

360 × 640 dengan `#v=2&p=zzz` dan lembar Perangkat terbuka, seluruh halaman (halaman memanjang, gambar 72 px), terang dan gelap:

![Pemberitahuan dan lembar di 360 × 640, terang](gambar/ponsel-pemberitahuan-lembar-light.png)

![Pemberitahuan dan lembar di 360 × 640, gelap](gambar/ponsel-pemberitahuan-lembar-dark.png)

---

## Uji ekspor di iPhone (untuk FaL)

Tes di container meniru batas canvas Safari, tetapi tidak menjalankan Safari. Langkah di iPhone dengan Safari, di link Preview PR #25:

1. Buka `/id/create/` tanpa hash. Kartu Perangkat harus menunjukkan ukuran hasil deteksi (mis. "iPhone" atau "lebar × tinggi"). Tekan Unduh PNG: berkas tersimpan, dan ukurannya (Foto → info) sama dengan ukuran itu.
2. Buka `/id/create/#d=desk-5k` (5120 × 2880, 14,7 MP). Unduh harus aktif dan menghasilkan PNG 5120 × 2880.
3. Buka `/id/create/#w=7680&h=4320` (33,2 MP). Lembar Ekspor harus terbuka sendiri dengan "PNG 7680 × 4320 px terlalu besar", dan Unduh abu-abu. Tekan Selesai: lembar tertutup dan tidak terbuka lagi. Ganti hash ke `#d=ios-63`: Unduh aktif lagi.
4. Buka `/id/create/#p=gradient&d=ios-63`, unduh, dan lihat apakah ada banding di gradasinya (Q11).
5. Selama berkas dibuat, tombol harus berlabel "Menyiapkan…" dan halaman tetap bisa digulir dan diacak.

Hasilnya hanya kucatat bila FaL menempelkan screenshot (aturan bukti).

---

## Penyimpangan dan catatan

1. **Browser tes lokal.** Playwright 1.64 di proyek mencari Chromium build 1248, sedangkan container hanya punya 1243. Aku membuat tautan di `/opt/pw-browsers` dari 1248 ke 1243 (hanya di container, tidak ada perubahan repo). Hasil Chromium lokal di atas berasal dari build 1243; CI memakai browsernya sendiri.
2. **Tabel file rencana: `ControlPanel.svelte` tidak berisi `<aside>`.** `<aside>` ada di halaman Create, supaya satu bar aksi melayani kedua tata letak. `ControlPanel` berisi area gulir dan kelima baris.
3. **`Thumbnail.svelte` tidak dibuat.** Kartu Pola memakai gambar terang yang sudah dirender preview (`onrender` di `Preview.svelte`), ditampilkan 28 × 28 px dengan `object-fit: cover`. Tidak ada render tambahan per frame (ENG-07). Sesi 5 yang membutuhkan gambar kecil per pola perlu membuat komponennya sendiri. Disetujui FaL setelah laporan.
4. **`ExportMessage.svelte` tidak ada di tabel file rencana.** Komponen kecil untuk kedua pesan, dipakai di baris dan lembar Ekspor. Latar honey (terlalu besar) dan coral (gagal) mengikuti papan. Ikon peringatan ditambahkan setelah laporan atas izin FaL. Disetujui FaL bersama catatan 2 dan 3.
5. **Fokus saat lembar terbuka sendiri.** `dialog.show()` memfokuskan tombol Selesai sendiri. Bila fokus sebelumnya ada di elemen lain, fokus dikembalikan ke sana; bila di `body` (mis. tepat setelah halaman dimuat), fokus dilepas. Kutemukan dari tangkapan layar setelah tes awal lulus, karena tesnya hanya memeriksa dialog.
6. **Teks 200% di 320 px.** Label Unduh boleh patah baris, tetapi hanya bila bar aksi lebih sempit dari 330 px, karena dengan teks sebesar itu label satu baris keluar dari layar. Di ukuran teks normal label tetap satu baris.
7. **Preview di bawah 1024 px tetap Berdampingan** (dua gambar dengan keterangan), bukan satu ubin Bandingkan seperti papan, karena Bandingkan baru datang di Sesi 8 (MODE-03).
8. **Ringkasan "Berdampingan" di kartu Mode** patah di tengah kata pada 390 px ("Berdamping-an" tanpa tanda hubung), karena kartu memakai `overflow-wrap: anywhere` seperti papan.
9. **Keterangan Terang dan Gelap** kini memakai `.type-label` (catatan 4 laporan Sesi 3).

---

## Perbaikan setelah review FaL

FaL membaca laporan, lalu menyetujui perubahan tes Sesi 3, jawaban 12 yang menggantikan jawaban 16 (a), dan catatan 2 sampai 4 (tanpa `Thumbnail.svelte`, `ExportMessage.svelte` baru, `<aside>` di halaman Create). Dua hal diperbaiki di PR yang sama (`03c0c36`).

**1. Preview tidak lagi menyusut sampai nol.** Sebelumnya, dengan pemberitahuan link dan lembar terbuka di ponsel pendek, gambar preview bisa setinggi 0 px. Kini di bawah 1024 px panggung punya `min-block-size` seukuran dua gambar berdampingan setinggi `--space-8`, ditambah padding, ruang keterangan, bayangan, dan bingkai. Angka ruang itu berasal dari `stageProperties()`, sama seperti rumus lebar gambar. `.preview` di bawah 1024 px memakai `min-block-size: auto`, sehingga minimum itu menjalar ke halaman: halaman memanjang dan bisa digulir, seperti saat teks 200%.

- **72 px, bukan 64 px.** Permintaan menyebut "64 px (`--space-8`)", padahal `--space-8` bernilai 72 px. FaL memilih tokennya: 72 px.
- **Tinggi gambar** (diukur dengan Chromium lokal):

| Ukuran layar | Tanpa pemberitahuan (tidak berubah) | Pemberitahuan + lembar, sebelum | Pemberitahuan + lembar, sesudah |
| --- | --- | --- | --- |
| 360 × 640 | 192 px | 0 px | 72 px, halaman bergulir 150 px |
| 375 × 667 | 277 px | 0 px | 72 px, halaman bergulir 150 px |
| 390 × 844 | 294 px | 66 px | 72 px, halaman bergulir 6 px |

- **Wallpaper yang sangat lebar** (disetujui FaL untuk dicatat). Jaminan 72 px berlaku bila tinggi yang membatasi gambar. Untuk wallpaper yang lebih lebar dari kira-kira 1,8 : 1 di ponsel sempit, lebar layar yang membatasi. Dengan pemberitahuan dan lembar terbuka, desk-fhd 68 px di 360 px; desk-uw 50 px (360), 53 px (375), dan 57 px (390). Sebelum perbaikan, semua ini 0 px. Tanpa pemberitahuan, angkanya sudah sekecil ini dari dulu (360 × 640: desk-fhd 68 px, desk-uw 52 px). Menjamin 72 px untuk desk-uw berarti panggung 324 px, dan itu akan mengubah tata letak tanpa pemberitahuan.
- **Tes 320 × 568 diubah** (disetujui FaL). Rencana menulis "dengan pemberitahuan terbuka … bar aksi terlihat, di 320, 390, dan 1280 px". Di 320 × 568, preview kini tetap 72 px, sehingga bar aksi baru terlihat setelah digulir. Tesnya kini memeriksa bahwa halaman bergulir, bar aksi bisa dicapai dengan menggulir, dan tidak tertutup apa pun (`elementFromPoint`). Di 390 dan 1280 px harapannya tetap: terlihat tanpa digulir.
- **Tes baru di `create-layout.e2e.ts`:**
  - 360 × 640 dan 390 × 844 tanpa pemberitahuan, dengan dan tanpa lembar: panggung tetap mengisi ruang antara navbar dan kartu, dan halaman tidak bergulir (tata letak tidak berubah).
  - 360 × 640 dan 375 × 667 dengan `#v=2&p=zzz` dan lembar terbuka: kedua gambar setidaknya 72 px, pemberitahuan, panggung, dan `<aside>` tidak bertumpuk, halaman bergulir ke bawah tanpa scroll mendatar, dan Selesai bisa dicapai.
  - Tes 320 × 568 dan kedua tes `#v=2&p=zzz` gagal tanpa perubahan `Preview.svelte`; sudah kucoba.
- **Tangkapan layar** `ponsel-pemberitahuan-lembar-*` menunjukkan seluruh halaman 360 × 640.
- **Catatan kecil:** mengetuk kartu di 360 × 640 dengan pemberitahuan menggulir halaman beberapa piksel, karena fokus pindah ke dalam lembar yang sebagian di bawah layar. Ini perilaku browser saat memfokuskan elemen.

**2. Ikon `warning`.** Ditambahkan di `Icon.svelte` sesuai izin FaL: 18 × 18, path `M9 2.5l7 12.5H2Z` dan `M9 7.5v3.5M9 13v.2`, garis 2 px, sambungan siku (aturan ikon yang sudah ada). Ikon dipasang di kedua pesan `ExportMessage` di sebelah kiri judul dan kalimat, dengan jarak `--space-2`, `aria-hidden`, dan warna `color-on-field` lewat `currentColor`. Deskripsi aksesibel Unduh tidak berubah. Tes di `create-download.e2e.ts` memeriksa ikon di pesan gagal (en, id) dan pesan terlalu besar (desktop, lembar): satu `svg`, `aria-hidden`, kedua path, ukuran 18, tebal garis 2 px, sambungan siku, dan warna garis sama dengan tinta pesan (`rgb(0, 0, 0)`). Tes itu gagal tanpa perubahan `ExportMessage.svelte`.

**Tidak diubah, sesuai keputusan FaL:** thumbnail kartu Pola (dicatat untuk Sesi 5), patahan "Berdampingan" (sampai Sesi 8), jarak ikon 8 px, dan gaya `LinkNotice` (sesi lain).

### CI setelah perbaikan

Run [47555061310](https://github.com/FaLjourney/falette/actions/runs/47555061310) di commit `6c2b66f`, yang memuat perbaikan `03c0c36` dan pembaruan laporan:

| Job | Hasil |
| --- | --- |
| `verify` | Lulus |
| `e2e-chromium` | Lulus |
| `e2e-firefox-webkit` | Lulus |
| Vercel Preview Comments | Lulus |

Dua pemeriksa independen (satu untuk CSS dan tata letak, satu untuk tes dan ikon) membaca `03c0c36` dan tidak menemukan cacat. Commit yang mengisi bagian ini hanya mengubah `laporan.md`.

### CI setelah main digabung

PR #24 (Sesi 11) sudah masuk ke main dan menambah ikon `external` di `Icon.svelte`, sehingga PR ini bentrok dan CI tidak berjalan di `59fbd62`. Main terbaru digabung ke branch ini tanpa force push (`a5cafb7`).

- **`Icon.svelte`:**
  - Daftar nama ikon memuat semua ikon dari kedua sisi: `external` dari main, dan `shuffle`, `download`, `phone`, `mode`, `warning` dari Sesi 4.
  - Chevron punya cabang sendiri, dan `{:else}` menggambar `external`, seperti di main.
  - Dibandingkan dengan main, berkas ini hanya berisi tambahan Sesi 4.
- **`en.json` dan `id.json`:** tergabung tanpa bentrokan. JSON-nya valid, tanpa kunci ganda, dan kelompok kunci atasnya sama di kedua bahasa (`tests/i18n.test.ts` lulus).
- **Lokal di `a5cafb7`:** `check` 0 galat, `lint` bersih, `npm test` 35 file dan 1106 tes lulus, `build` berhasil, Playwright Chromium 478 dari 478 lulus. Jumlahnya bertambah karena tes Sesi 11 ikut masuk.

Run [47557920393](https://github.com/FaLjourney/falette/actions/runs/47557920393) di `a5cafb7`:

| Job | Hasil |
| --- | --- |
| `verify` | Lulus |
| `e2e-chromium` | Lulus |
| `e2e-firefox-webkit` | Lulus |
| Vercel Preview Comments | Lulus |

Setelah run ini, GitHub melaporkan PR #25 bisa digabung (`mergeable_state: clean`). Commit yang mengisi bagian ini hanya mengubah `laporan.md`.

---

## Hal terbuka dan belum diuji

- Perangkat nyata: iPhone dan Android (langkah di atas), termasuk geseran lembar dengan jari sungguhan dan `100dvh` saat bilah alamat Safari menyusut.
- Pembaca layar: pembacaan pesan `role="status"` dan `role="alert"`, label tombol Unduh yang berganti menjadi "Menyiapkan…", dan nama lembar.
- Firefox dan WebKit hanya di CI.
- Mode warna paksa: thumbnail dan strip palet diberi `forced-color-adjust: none` dan garis `CanvasText`, tetapi belum ada tes yang memeriksanya.
- Menyembunyikan bar aksi saat keyboard layar terbuka: menunggu Sesi 6 (isian teks pertama).

---

## Catatan untuk Sesi 5 dan seterusnya

- **Isi baris** dipasang lewat snippet per bagian di `ControlPanel` dan `BottomSheet`. Sekarang hanya ada `exportContent`; bagian lain perlu prop snippet serupa. Area gulir dan judul yang menempel sudah siap untuk isi panjang.
- **Tinggi lembar** per bagian ada di CSS `BottomSheet.svelte` (`data-section`).
- **Gambar kecil per pola** belum ada (catatan 3). Thumbnail kartu Pola sekarang memotong bagian tengah gambar preview, dan untuk Arcs potongan tengah itu hampir kosong karena busurnya ada di bawah. Sesi 5 perlu memperhitungkannya (catatan FaL).
- **`download.check`** menerima ukuran desain. Sesi 10 yang menambah format SVG perlu membuat Unduh aktif lagi untuk SVG walau PNG terlalu besar (catatan Tombol Unduh nonaktif).
- **Varian unduhan** masih selalu Terang (`startDownload` di halaman Create). Sesi 8 dan 10 menggantinya dengan pilihan tampilan dan varian.
