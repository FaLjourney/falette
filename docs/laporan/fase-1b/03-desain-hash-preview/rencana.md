# Sesi 3: Desain, hash, dan preview dasar — rencana

Sesi 3 dari [rencana Fase 1b](../rencana.md).

**Status:** disetujui FaL dengan jawaban di [Perlu persetujuan](#perlu-persetujuan). Kode dikerjakan di branch ini; PR tetap draft sampai laporan selesai.

**Pengecekan awal:**

- main `d843fdc` (PR #20). Branch `claude/zen-clarke-i3wndr` dimulai dari sana.
- Sesi 2 (token dan navbar) berjalan bersamaan di branch lain (D2, gelombang 1). Aturan agar kami tidak bentrok, dan hal yang perlu Sesi 2 ketahui, ada di [Sesi 2 berjalan bersamaan](#sesi-2-berjalan-bersamaan).
- **Diperbarui setelah catatan Sesi 2** ([PR #22](https://github.com/FaLjourney/falette/pull/22), bagian Dropdown bahasa), yang FaL teruskan bersama keputusan HOME-22. Aku juga membaca rencana Sesi 2 di PR itu dan kode SvelteKit terpasang. Perubahannya: usulan 8 dan 12 sudah dijawab; state dibuat per kunjungan dan semua `t()` berada di templat atau `$derived`, karena Create dipakai ulang saat pindah bahasa; tautan lewati ternyata memicu `hashchange` di Create dan meninggalkan satu entri riwayat berurl sama; dan ada tiga tes e2e serta satu tes unit baru. Rinciannya di [Catatan dari Sesi 2](#catatan-dari-sesi-2-diterima).
- Rincian Sesi 3 di `docs/laporan/fase-1b/rencana.md` ditulis sebelum desain akhir. Aku membandingkannya dengan PRD, `docs/design-system/`, dan kanvas desain "Falette — Desain UI baru". Tiap perbedaan ada di [Perbedaan dan pertentangan](#perbedaan-dan-pertentangan). Di sesi ini aku juga membandingkan berkas `docs/design-system/` dengan artefak "Falette Design System" lewat SHA-256 per berkas; isinya sama.
- Rencana ini sudah diperiksa oleh tiga pemeriksa terpisah, masing-masing terhadap PRD dan rencana induk, kode repositori, serta aturan sesi paralel dan design system; temuan mereka sudah dimasukkan.
- Dari Sesi 1: rute bahasa, kamus, dan tema sudah ada; Create masih berisi judul saja. JS awal `/en/create/` sekarang 37.720 B gzip (batas 200 KB).

---

## Cakupan

| Masuk | Belum (sesi lain) |
| --- | --- |
| SHR-01: seluruh desain di hash, ditulis tanpa menambah riwayat, dimuat ulang saat hash berubah | Tombol salin link (SHR-02, Sesi 10) |
| SHR-03: pemberitahuan versi; Lampiran B: nilai awal, aturan baca (`readLink` dari Fase 1a), dan pemberitahuan pola tak dikenal | Kunci `o` dan `fx`: di luar Fase 1b (rencana induk bagian 7), tidak ditulis maupun dibaca (Lampiran B) |
| DEV-03: logika deteksi ukuran layar, tanpa label "Terdeteksi" | Label, tooltip, dan pilihan device (Sesi 7) |
| DEV-05: komposisi mengikuti rasio layar, tidak direntangkan | |
| COL-01: data 12 palet dan namanya | Panel Warna (Sesi 6) |
| MODE-01: kedua varian dari seed dan komposisi yang sama | Pilihan Terang, Gelap, Bandingkan (MODE-03, Sesi 8) |
| ENG-07: paling banyak satu render per frame, dan pengukuran waktu render | Acak dan Unduh (Sesi 4) |
| ENG-03 dan bagian ringan ENG-10: modul pola dan daftar polanya (ID, nama, kategori) | Pemuatan modul pola secara malas (ENG-10, Fase 2) |
| T2 (tanpa atribut `style`), T3 (hash milik Create sendiri), U1 (aturan DEV-03 yang baru) | Navbar dan token (Sesi 2). Tautan lewati (HOME-22): Sesi 2 menulis tautannya di layout dan `id="main"` di Home (keputusan FaL); Sesi 3 hanya memasang `<main id="main" tabindex="-1">` di Create. |

Create di akhir sesi ini: judul tersembunyi, kotak pemberitahuan bila perlu, dan dua wallpaper (Terang dan Gelap) dalam bingkai. Belum ada panel pengaturan, tombol, maupun navbar baru.

---

## Sesi 2 berjalan bersamaan

**Berkas yang tidak kusentuh:** `src/app.css`, `tests/tokens.test.ts`, `src/routes/[lang=lang]/+layout.svelte`, dan komponen navbar. Tidak ada satu pun di tabel File. Sebelum push aku menjalankan `git diff --name-only origin/main...HEAD` (tiga titik, yaitu selisih sejak titik cabang) dan memastikan keempatnya tidak muncul. Aku juga tidak menyentuh `tests/helpers/site.ts` dan `tests/a11y.e2e.ts`. Tes baruku tidak memeriksa nilai warna atau ukuran token, karena Sesi 2 mengubahnya (mis. `tests/site.e2e.ts` baris 141 memeriksa warna latar gelap).

**Token yang kupakai** (ada sebelum dan sesudah Sesi 2): `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-border-strong`, dan `--space-1` sampai `--space-7`. Aku tidak menambah token. `--color-surface` sama dengan `--color-bg` setelah Sesi 2, jadi bagian yang memakainya harus tetap terbaca di kedua keadaan. Padding dan celah panggung memakai `--space-*`.

**Yang kutulis sebagai nilai literal**, karena design system tidak punya token untuknya dan AGENTS.md hanya mewajibkan token untuk warna, jarak, dan radius: tebal garis 4 px (bingkai) dan 1 px, sela 2 px di dalam bingkai (lebih kecil dari `--space-1`, dan memang ditulis 2 px di `docs/design-system/README.md`), tinggi panggung `70dvh`, ruang bayangan 8 px, dan gaya keterangan Terang dan Gelap (12 px, tebal 700, jarak huruf 0,08 em, huruf besar lewat CSS; tidak ada token tipografi yang dijanjikan Sesi 2).

**Yang ditunda karena butuh token baru Sesi 2:**

| Bagian | Token atau komponen yang ditunggu | Sementara di Sesi 3 | Dipasang di |
| --- | --- | --- | --- |
| Bayangan keras bingkai preview | `--shadow-pop` | Tanpa bayangan; ruang 8 px untuknya sudah disisakan di rumus ukuran ubin | Sesi 4 (menata ulang Create setelah Sesi 2 dan 3 digabung) |
| Latar panggung preview, dan warna sela 2 px di bingkai desktop | `--color-surface-sunken` | `--color-surface` untuk panggung, `--color-bg` untuk sela; sela diberi custom property lokal supaya penggantiannya satu baris | Sesi 4. Di artboard Create desktop sela itu sama dengan latar panggung; di tablet dan ponsel tetap `--color-bg`. |
| Kotak pemberitahuan berwarna honey dengan ikon | `--color-honey`, ikon peringatan | Kotak polos: tepi 4 px `--color-border-strong`, latar `--color-surface` | Sesi pertama yang membangun komponen Notice (rencana induk menaruh kotak galat ekspor di Sesi 10) |

Pemberitahuan link berstatus peringatan (honey) hanyalah dugaanku: README Notice menyebut status berhasil, peringatan, dan gagal, tetapi tidak menetapkan status untuk pemberitahuan link. Mohon konfirmasi FaL saat komponen Notice dibangun.

**Teks:** kunci Sesi 3 ditaruh di dalam blok `create` yang sudah ada (`create.notice` dan `create.preview`, setelah `heading`) dan satu blok baru `palettes` tepat setelah blok `create`, bukan di akhir berkas, supaya tidak bertumpuk dengan tambahan Sesi 2. `tests/i18n.test.ts` membandingkan urutan kunci `id.json` dengan `en.json`, jadi urutan di kedua berkas harus sama; saat me-rebase kunci kedua sesi digabung dengan urutan yang sama. `CURATED_PALETTES[].id` bertipe gabungan literal `PaletteId` yang sama dengan kunci `palettes.*`, supaya `t()` tetap lolos `svelte-check`.

**Berkas yang mungkin kami ubah berdua:**

| Berkas | Bentrokan yang mungkin | Cara menyelesaikan |
| --- | --- | --- |
| `en.json`, `id.json` | Rencana induk mengakui kedua sesi menambah teks | Blok terpisah seperti di atas; sesi yang digabung belakangan me-rebase |
| `src/routes/[lang=lang]/create/+page.svelte` | Sesi 2 tidak mengubahnya (rencana Sesi 2: tidak menyentuh milik Sesi 3). Tautan lewati menunjuk `<main>` yang ada di tiap halaman, bukan di layout | Diputuskan FaL (usulan 8): Sesi 3 memiliki berkas ini seluruhnya, termasuk `<main id="main" tabindex="-1">`; Sesi 2 menulis tautan di layout dan `id="main"` di Home. |
| `AGENTS.md` | Tidak ada: Sesi 2 tidak mengubah berkas ini (rencananya, dan FaL) | Dua baris peta folder kutambah sendiri, di commit paling akhir |

**Kontrak untuk Sesi 2 (sudah diteruskan FaL dan diterima Sesi 2).** Create menulis hash dengan `goto(..., { shallow: true, replace: true })`. Di SvelteKit 3.0.1 navigasi dangkal tidak mengubah `page.url`; hash terbaru hanya ada di `location.hash` (dan `page.shallow.url`). Akibatnya:

1. Pemilih bahasa dan tautan apa pun yang meneruskan hash harus membacanya dari `location.hash` saat diklik, bukan dari `page.url.hash`. Bila tidak, tes Sesi 2 "berganti bahasa di `/id/create/#…` pindah ke `/en/create/#…` dengan hash sama" tetap lulus di halaman yang dibuka dengan hash, tetapi di Create yang dibuka tanpa hash desain pengunjung hilang dan seed baru terpilih.
2. Tiap penulisan hash menjalankan `beforeNavigate`, `onNavigate`, dan `afterNavigate` dengan `navigation.shallow === true`. Callback Sesi 2 (mis. menutup menu ponsel) harus memeriksa `navigation.shallow` dan mengabaikannya; `beforeNavigate` yang memanggil `cancel()` membuat penulisan hash dilewati diam-diam.
3. Pengumuman rute bawaan SvelteKit membaca judul halaman setelah penulisan pertama. Aku mencatat perilakunya di laporan.

### Catatan dari Sesi 2 (diterima)

Dari bagian Dropdown bahasa di rencana Sesi 2 ([PR #22](https://github.com/FaLjourney/falette/pull/22)), diteruskan FaL. Pemilih bahasa Sesi 2 memanggil `goto(path + location.search + location.hash, { reset: false })`, tanpa `shallow`: `load` layout berjalan ulang karena `params.lang` berubah dan `data.t` yang baru masuk, tetapi halaman dan layout dipakai ulang, jadi `onMount` Create tidak berjalan lagi. Rancangan Sesi 3 sudah disesuaikan:

| No. | Catatan Sesi 2 | Dipakai di Sesi 3 |
| --- | --- | --- |
| 1 | Pindah bahasa terjadi tanpa memuat ulang halaman; komponen Create dipakai ulang dengan hash yang sama; nilai yang bergantung pada `data.lang` atau `data.t` ditulis dengan `$derived`, bukan dibaca sekali saat init | (a) `t()` hanya dipanggil di templat atau `$derived`, tidak pernah di tingkat atas skrip atau di `init()`. (b) State menyimpan **jenis** pemberitahuan (`'unknown-pattern'`, `'version'`), bukan teksnya, jadi kotak yang sedang terbuka berganti bahasa tanpa tertutup. (c) Alt gambar dan keterangan dihitung `$derived` dari `t` dan nama pola. (d) Pindah bahasa tidak membaca ulang maupun menulis ulang hash, desain, seed, dan render. Tesnya ada di [Uji](#uji). |
| 2 | Bila hash ditulis dengan `history.replaceState`, argumen pertamanya `history.state`, bukan `null`: dengan `null` SvelteKit kehilangan metadatanya dan tombol Kembali rusak. `goto(..., { shallow: true, replace: true })` sudah menjaganya | Create tidak memanggil `history.replaceState` sendiri. `goto` mengganti entri dengan objek metadata SvelteKit yang indeksnya tidak berubah (`client.js`: `change = replace_state ? 0 : 1`). Dijaga dua tes: T3 memastikan argumen pertama tiap pemanggilan `history.replaceState` bukan `null`, dan satu tes Kembali. |
| 3 | `page.url` tidak ikut berubah oleh `history.replaceState`; hash yang baru ditulis dibaca dari `location.hash` | Sama dengan kontrak nomor 1: Create membaca hash hanya dari `location.hash` |
| 4 | Kontrak diterima; baris peta folder `AGENTS.md` kutambah sendiri, Sesi 2 tidak mengubahnya | Tabel berkas bersama di atas |

Keputusan FaL untuk HOME-22: Sesi 2 menulis tautan "Lewati ke isi" di layout (kunci `navbar.skip`) dan `id="main"` di Home; aku memasang `<main id="main" tabindex="-1">` di Create. Akibatnya untuk Create ada di langkah 4 [Alur muat](#rancangan).

---

## File

| File | Isi |
| --- | --- |
| `src/lib/patterns/index.ts` | Daftar pola ringan `PATTERN_LIST` (ID, nama, kategori), dan `loadPattern(id)` serta `loadPatterns()` yang memuat modulnya lewat `import()`. Create memuat keempat modul setelah mount (rencana induk bagian 7); pemuatan malas per pola menyusul di Fase 2. Dampaknya pada JS awal dicatat di laporan. |
| `src/lib/palettes/curated.ts` | `CURATED_PALETTES`: 12 palet dengan ID permanen, 1–5 HEX versi terang, dan `background` (`'auto'` untuk sembilan palet, HEX versi terang untuk tiga palet). `DEFAULT_PALETTE_ID = 'senja'`. Nama ada di kamus. |
| `src/lib/presets/detect.ts` | `detectDevice(screen, devicePixelRatio, coarsePointer)` mengembalikan `Device` (DEV-03, U1), dan `deviceSize(device)` mengembalikan ukuran piksel sebuah `Device`. Murni, tanpa DOM. |
| `src/lib/components/create/complete.ts` | Murni: `completeDesign(read, defaults)` mengisi kunci yang hilang dengan nilai awal Lampiran B, dan `hasDesignKeys(hash)` |
| `src/lib/components/create/seed.ts` | `randomSeed(previous?, random = Math.random)`: bilangan bulat 1–99999 sebagai teks, tidak sama dengan seed sebelumnya (jawaban 13). Folder ini di luar `src/lib/engine` dan `src/lib/patterns`, jadi larangan `Math.random()` tidak berlaku; fungsi acaknya tetap disuntikkan supaya bisa diuji. |
| `src/lib/components/create/variants.ts` | Murni: `renderVariants(design, pattern)` memanggil `render()` untuk `light` dan `dark` dari seed dan komposisi yang sama (MODE-01), dan `svgDataUri(svg)`. Konfigurasinya sama dengan `designConfig()` di `tests/fixtures/design-config.ts` (yang sudah ada), dan tes membandingkan keduanya. |
| `src/lib/components/create/frame-scheduler.ts` | `createFrameScheduler(run)`: banyak `schedule()` dalam satu frame menjadi satu `run()` lewat `requestAnimationFrame` (ENG-07). Tiap `run()` dicatat dengan `performance.measure('falette:render')`; entri dibersihkan dengan `performance.clearMeasures` bila sudah lebih dari 200, supaya geser slider di sesi berikutnya tidak menumpuk entri tanpa batas. |
| `src/lib/components/create/layout.ts` | Murni: konstanta ukuran (lihat Preview) dan `chooseArrangement(stage, ratio)` yang memilih kiri-kanan atau atas-bawah, yang membuat kedua gambar lebih besar (MODE-03, jawaban 17). Bila persis sama besar: lanskap bertumpuk, potret berdampingan (jawaban FaL butir 5). Persegi dihitung potret. |
| `src/lib/components/create/design.svelte.ts` | `createDesignState({ navigate, … })`: state dengan runes yang dibuat per kunjungan halaman, bukan singleton modul (kembali ke Create dari halaman lain tidak membawa sisa desain, dan `navigate` bisa diganti di tes). Isinya `design`, `notices` (daftar jenis `'unknown-pattern'` atau `'version'`, bukan teks), `detected`, `init()`, `update(patch)`, dan `dismissNotices()`; tidak memanggil `t()`. `init()` hanya dipanggil dari `onMount`. Membaca hash dengan `readLink` setelah keempat modul pola dimuat, mengisi kunci yang hilang, menulis hash lewat `goto`, dan memuat ulang saat `hashchange`. Satu-satunya `goto` di kode ini diberi `// eslint-disable-next-line svelte/no-navigation-without-resolve` dengan alasannya (usulan 10). |
| `src/lib/components/create/Preview.svelte` | Panggung `container-type: size`, dua ubin `<figure>` berbingkai, keterangan Terang dan Gelap |
| `src/lib/components/create/LinkNotice.svelte` | Kotak pemberitahuan dengan tombol Tutup |
| `src/routes/[lang=lang]/create/+page.svelte` | Menyusun state, pemberitahuan, dan preview; `<main id="main" tabindex="-1">`; `<h1>` tersembunyi; kerangka di HTML prerender |
| `src/lib/i18n/en.json`, `id.json` | Kunci baru, lihat [Teks ID/EN](#teks-iden) |
| `AGENTS.md` | Dua baris peta folder: `src/lib/palettes/` dan `src/lib/components/create/` (rencana induk bagian 5 butir 4 dan jawaban 3) |
| `tests/detect.test.ts`, `tests/palettes.test.ts`, `tests/create-state.e2e.ts` | Tes dari rencana induk (`tests/detect.test.ts` sejajar dengan `tests/presets.test.ts` yang sudah ada) |
| `tests/patterns/list.test.ts`, `tests/create/complete.test.ts`, `tests/create/seed.test.ts`, `tests/create/variants.test.ts`, `tests/create/frame-scheduler.test.ts`, `tests/create/layout.test.ts` | Tes unit tambahan |

---

## Rancangan

**Alur muat.**

1. HTML prerender berisi kerangka: halaman Create dengan area preview kosong setinggi sama dengan hasil akhirnya (`70dvh`, bukan ukuran piksel tetap), supaya tata letak tidak meloncat saat desain muncul. Desain tidak ada di sana karena bergantung pada hash dan layar pengunjung. Tanpa atribut `style` (T2).
2. Setelah mount: muat keempat modul pola, `readLink(location.hash, patterns)`, lalu `completeDesign`. Kunci yang hilang diisi nilai awal Lampiran B: Arcs, seed acak 1–99999, palet Senja, `bg=auto`, `m=pair`, ukuran hasil `detectDevice`, dan parameter bawaan pola.
3. Hash ditulis ke URL dengan `goto('#…', { shallow: true, replace: true, reset: false })`, **setelah** modul pola selesai dimuat, supaya tidak mendahului inisialisasi router (di `vite dev` `goto` sebelum itu melempar galat). SvelteKit 3.0.1 menandai `replaceState` dari `$app/navigation` usang dan menyarankan `goto`; aku memeriksa tipe terpasangnya: `reset` bernilai false saat `shallow`, jadi fokus dan posisi scroll tidak disentuh. Riwayat tidak bertambah (SHR-01). Aturan ESLint `svelte/no-navigation-without-resolve` (error) menolak `goto` yang tidak lewat `resolve()`, termasuk bentuk `` `${resolve(…)}#${hash}` ``; aku sudah mencobanya di berkas contoh. Karena itu pemanggilan tunggal ini diberi komentar `eslint-disable-next-line` dengan alasan "penulisan hash di halaman yang sama (SHR-01), bukan navigasi antarrute", dan dicatat di laporan (usulan 10). Create tidak memanggil `history.replaceState` langsung: `goto` mengganti entri dengan objek metadata SvelteKit yang indeksnya tidak berubah. Bila `history.replaceState` suatu saat dipakai, argumen pertamanya harus `history.state`, bukan `null` (catatan Sesi 2: dengan `null` SvelteKit kehilangan metadatanya dan tombol Kembali rusak).
4. `hashchange` dari pengguna (menempel link lain di tab yang sama, tombol mundur) memuat ulang desain dari hash baru (SHR-01). Penulisan oleh Create sendiri memakai `goto(..., { shallow: true, replace: true })`, yang di dalamnya memanggil `history.replaceState`; itu tidak memicu `hashchange`. Sebagai pengaman, hash yang sama persis dengan yang terakhir ditulis diabaikan (T3).

   Tautan lewati dari Sesi 2 (`<a href="#main">` di layout) lewat jalur ini juga. Untuk tautan yang hanya beda hash, SvelteKit menyerahkannya ke perilaku bawaan browser supaya `hashchange` terpicu (komentar di `client.js`: "This will ensure the `hashchange` event is fired"). Jadi browser mendorong entri `#main` baru, melompat ke `<main>`, dan memberinya fokus. `#main` tidak memuat kunci desain, sehingga usulan 3 berlaku: desain tetap, dan hash desain ditulis ulang menggantikan entri `#main` itu. Akibatnya tiap klik tautan lewati meninggalkan satu entri riwayat dengan URL sama seperti sebelumnya (Kembali sekali tidak mengubah apa pun). Aku tidak menghindarinya, karena membiarkan `#main` di URL membuat memuat ulang kehilangan desain. Fokus dan gulir hasil lompatan tidak kusentuh (`reset: false`).
5. `hasDesignKeys(hash)` benar bila hash memuat salah satu kunci `v`, `p`, `s`, `pal`, `bg`, `m`, `d`, `w`, `h`, atau `x` dalam bentuk `kunci=nilai`, apa pun nilainya (termasuk `v` yang sama dengan engine atau tidak terbaca). Hash tanpa kunci itu (kosong, `#main`, `#faq`) bukan link desain: desain yang sedang tampil dipertahankan dan hash desainnya ditulis ulang (usulan 3). `#v=2` saja adalah link desain: ia memuat nilai awal dan menampilkan pemberitahuan versi.
6. Pemberitahuan: `unknown-pattern` dan `version` dari `readLink` tampil di kotak di atas preview sampai ditutup. Hash ditulis ulang dengan `p=arcs` dan `v=1`, jadi memuat ulang tidak menampilkannya lagi.
7. **Pindah bahasa** (pemilih Sesi 2 memanggil `goto` biasa dengan `location.hash` terbawa): komponen dipakai ulang dan `onMount` tidak berjalan lagi, jadi hash tidak dibaca ulang dan tidak ditulis ulang. Desain, seed, dan render tidak berubah, dan tidak ada `hashchange` karena yang berubah pathname-nya. Yang berganti hanya teks, karena semua `t()` ada di templat atau `$derived`: `<h1>`, alt gambar, keterangan, dan kotak pemberitahuan yang sedang terbuka.

**Deteksi device (DEV-03, U1).**

- Masukan: `screen.width`, `screen.height`, `devicePixelRatio`, dan apakah penunjuk utamanya sentuh (usulan 1). Ukuran = masing-masing sisi × `devicePixelRatio`, dibulatkan ke bilangan bulat, lalu dipotong ke 320–7680 supaya `writeLink` tidak pernah menolaknya (DEV-04). DEV-03 memakai ukuran apa adanya sedangkan DEV-04 dan Lampiran B membatasi `w` dan `h`; hasil deteksi mengikuti batas itu dan ukuran aslinya tidak disimpan.
- Pada perangkat sentuh, sisi dipakai sebagai potret (sisi pendek jadi lebar). Selain itu ukurannya apa adanya.
- Sebuah preset cocok bila untuk kedua sisinya `100 × |selisih| ≤ sisi preset`. Aritmetika bilangan bulat, jadi tidak ada galat desimal di batas: `1090 × 2424` cocok dengan `and-fhd20` (1080 × 2400), `1091 × 2424` tidak.
- Tidak ada ukuran yang bisa cocok dengan dua preset: pasangan preset yang paling dekat berselisih 8,5% pada salah satu sisi (`ipad-11` dan `tab-wqxga`), jadi aturan pemutus seri tidak diperlukan.
- Bila tidak ada yang cocok, hasilnya `{ width, height }` (pilihan "Layar ini"), ditulis sebagai `w` dan `h`.
- State menyimpan `detected` (hasil deteksi, atau `null` bila link membawa ukuran sendiri) supaya Sesi 7 tinggal memasang label "Terdeteksi".

Contoh perhitungan dari rumus (angka layar contoh, belum dicek di perangkat nyata):

| Perangkat contoh | Ukuran | Hasil |
| --- | --- | --- |
| 402 × 874 @3, sentuh | 1206 × 2622 | `ios-63` |
| 440 × 956 @3, sentuh | 1320 × 2868 | `ios-69` |
| 412 × 915 @2,625, sentuh | 1082 × 2402 | `and-fhd20` |
| 412 × 915 @2,75, sentuh | 1133 × 2516 | Layar ini (`w=1133&h=2516`) |
| 1536 × 864 @1,25 | 1920 × 1080 | `desk-fhd` |
| 2560 × 1440 @1,5 | 3840 × 2160 | `desk-4k` |
| 1470 × 956 @2 (MacBook Air 13″ dengan resolusi bawaan macOS) | 2940 × 1912 | Layar ini (`w=2940&h=1912`) |

Bila angka baris terakhir benar di perangkat nyata, ia menunjukkan sifat rumus DEV-03: laptop dengan skala layar bawaan macOS melaporkan ukuran yang berbeda dari resolusi panelnya, jadi tidak jatuh ke `mba-13` (2560 × 1664). Hasilnya tetap sah ("Layar ini" apa adanya). Aku mencatatnya di laporan, tanpa mengubah rumus.

**Preview.**

- Tiap varian ditampilkan sebagai `<img>` dengan data URI dari string SVG yang sama dengan ekspor. CSP mengizinkannya (`img-src 'self' data: blob:`). Bila pengukuran ENG-07 menunjukkan SVG inline lebih cepat, aku melaporkannya dulu sebelum mengganti caranya.
- Perubahan desain menjadwalkan satu render per frame (ENG-07). Keduanya, Terang dan Gelap, dirender bersama (MODE-01).
- Susunan elemen: `<section aria-label="Preview">` berisi panggung; tiap ubin adalah `<figure>` yang berisi bingkai, lalu di dalamnya satu wadah `position: relative` (nanti `container-type: inline-size` untuk jam, Sesi 9) yang membungkus `<img>`, dan `<figcaption>` Terang atau Gelap. Susunan ini sama dengan artboard, jadi Sesi 8 dan 9 tidak perlu menyusun ulang `Preview.svelte`.
- Bingkai mengikuti design system: garis 4 px `--color-border-strong`, lalu sela 2 px `--color-bg`, lalu gambar, dengan `box-sizing: border-box`. Di mode warna paksa (`forced-colors: active`) bingkai memakai `forced-color-adjust: none` dengan tepi `CanvasText` (`implementation.md`).
- Gambar mengisi bingkai dengan rasio persis ukuran hasil `deviceSize`, tanpa direntangkan (DEV-05). Bingkai menambah 12 px per sumbu (2 × (4 + 2)), jadi rumus ukuran ubin mengurangkan 12 px itu lebih dulu; tanpa itu dua ubin ponsel di lebar 360 px bisa meluber dan rasio gambar meleset beberapa persen.
- Panggung memakai `container-type: size`. Lebar ubin dari rumus di `docs/design-system/implementation.md`: dua ubin lanskap bertumpuk `min(100cqw, (100cqh − ruang keterangan) / 2 × rasio)`, dua ubin potret berdampingan `min((100cqw − celah) / 2, (100cqh − ruang keterangan) × rasio)`. Rumus itu tidak memberi angka, jadi aku memakai angka kanvas Create: ruang keterangan 132 px (bertumpuk, dua baris) dan 56 px (berdampingan, satu baris), celah antarkolom 48 px (`--space-7`), dan ruang bayangan 8 px. Padding panggung di kanvas 28 px tidak ada di skala token; kupakai `--space-5`. Semua angka itu satu-satunya sumbernya `layout.ts`, yang memasangnya ke panggung sebagai custom property lewat `style.setProperty` setelah mount (T2) dan dibaca oleh CSS dan oleh `chooseArrangement`, jadi JS dan CSS memakai angka yang sama. Rasio ubin dipasang dengan cara yang sama, bukan atribut `style`. Susunan dipilih `chooseArrangement` lewat `ResizeObserver` dan dipasang sebagai atribut `data-arrangement`.
- Tinggi panggung sementara `70dvh` tanpa tinggi minimal tetap (usulan 4). Sesi 4 menggantinya dengan "sisa tinggi layar" begitu ada navbar dan panel. Selama itu panggung selebar halaman, lebih lebar daripada panggung akhir yang berbagi baris dengan panel, jadi pilihan susunan di Sesi 3 bisa berbeda dari hasil akhirnya (Perbedaan no. 2).
- Sampai Sesi 8, tampilan selalu Berdampingan di semua lebar layar dan untuk semua nilai `m`; `m` tetap dibaca dan ditulis kembali apa adanya supaya link tidak kehilangan nilainya.
- Kotak pemberitahuan: `role="alert"`, tepi 4 px, padding `--space-3`, dan tombol Tutup minimal 44 × 44 px (sasaran sentuh design system). Setelah Tutup, fokus pindah ke `<main>` karena tombol yang sedang fokus menghilang.
- `<main id="main" tabindex="-1">` sesuai `implementation.md`; tautan lewati yang menunjuknya milik Sesi 2 (usulan 8). `<h1>` berisi `create.heading` disembunyikan dengan teknik visually-hidden (absolute, 1 × 1 px, `clip-path: inset(50%)`), bukan `display: none`, supaya tetap ada di pohon aksesibilitas dan tes `site.e2e.ts` (`getByRole('heading', { level: 1 })`) tetap lulus.

---

## Teks ID/EN

Teks Indonesia memakai ragam netral, tanpa "Anda" (NFR Bahasa). Kunci ditaruh seperti dijelaskan di [Sesi 2 berjalan bersamaan](#sesi-2-berjalan-bersamaan).

| Kunci | Indonesia | English | Sumber |
| --- | --- | --- | --- |
| `create.notice.unknownPattern` | Pola di link ini tidak tersedia, jadi Arcs yang ditampilkan. | The pattern in this link isn't available, so Arcs is shown instead. | PRD Lampiran B |
| `create.notice.version` | Link ini dibuat dengan versi Falette lain, jadi hasilnya bisa sedikit berbeda. | This link was made with a different version of Falette, so the result may look slightly different. | PRD Lampiran B |
| `create.notice.close` | Tutup | Close | PRD Lampiran B |
| `create.preview.label` | Preview | Preview | Nama section; tetap English di semua bahasa (NFR Bahasa) |
| `create.preview.light` | Terang | Light | PRD menyebut "Terang" (HOME-06, MODE-03); "Light" baru, usulan 7 |
| `create.preview.dark` | Gelap | Dark | PRD menyebut "Gelap"; "Dark" baru, usulan 7 |
| `create.preview.altLight` | Wallpaper {pattern} versi terang | {pattern} wallpaper, light version | Mengikuti contoh di `implementation.md` ("Wallpaper Hills versi terang"); teks baru, usulan 7 |
| `create.preview.altDark` | Wallpaper {pattern} versi gelap | {pattern} wallpaper, dark version | Idem |
| `palettes.senja` … `palettes.teduh` | Senja, Fajar, Laut, Hutan, Pasir, Kabut, Malam, Kelopak, Kopi, Lumut, Batu, Teduh | Dusk, Dawn, Sea, Forest, Sand, Mist, Night, Petal, Coffee, Moss, Stone, Calm | Nama Indonesia dari COL-01; nama English baru, usulan 6 |

`{pattern}` diisi nama pola dari `PATTERN_LIST` (Arcs, Hills, Waves, Gradient), yang tidak diterjemahkan. `create.heading` ("Create") sudah ada dan tidak berubah. Tidak ada judul pada kotak pemberitahuan (PRD tidak memberinya) dan tidak ada teks galat (usulan 11). Sesi 2 memakai kelompok `navbar` (termasuk `navbar.skip`), jadi tidak ada kunci yang sama dengan Sesi 3. Semua teks dipanggil di templat atau `$derived` (lihat [Catatan dari Sesi 2](#catatan-dari-sesi-2-diterima)).

---

## 12 palet terkurasi (jawaban 12)

Senja memakai empat warna dari desain, `81b29a f2cc8f e07a5f 3d405b` (keputusan FaL, butir 6 pilihan B); contoh link di Lampiran B hanya contoh format, bukan definisi Senja. Sembilan palet memakai Latar Otomatis; Fajar, Malam, dan Kelopak menyimpan latar Manual (COL-01 mengizinkannya), supaya varian gelap ketiganya tidak sama-sama abu hangat. Kabut dan Batu monokrom, Malam duotone. HEX palet dan HEX latar adalah versi terang; versi gelap diturunkan engine. Aku merancangnya di OKLCH dengan fungsi warna engine, lalu dua penilai terpisah (visual dan angka) memeriksanya dan perbaikannya sudah masuk. Tes `resolveColors` untuk jumlah warna pola 1 sampai 12 dan kedua varian tidak boleh menandai satu pun palet sebagai terlalu mirip.

| ID | Indonesia | English | Warna | Latar | Slot (HEX versi terang) |
| --- | --- | --- | --- | --- | --- |
| `senja` | Senja | Dusk | 4 | Otomatis | `81b29a` `f2cc8f` `e07a5f` `3d405b` |
| `fajar` | Fajar | Dawn | 4 | Manual `c5e2fd` | `cc742c` `a62b4f` `3a5796` `033c69` |
| `laut` | Laut | Sea | 5 | Otomatis | `009b97` `006978` `005890` `054182` `19315e` |
| `hutan` | Hutan | Forest | 4 | Otomatis | `1aa951` `2e7e6b` `005546` `004031` |
| `pasir` | Pasir | Sand | 3 | Otomatis | `b28d00` `8e2900` `4f2300` |
| `kabut` | Kabut | Mist | 1 (monokrom) | Otomatis | `78b2cb` |
| `malam` | Malam | Night | 2 (duotone) | Manual `ddd9fe` | `282b79` `e98a35` |
| `kelopak` | Kelopak | Petal | 4 | Manual `f7d3df` | `d95f81` `b30f70` `710c59` `511447` |
| `kopi` | Kopi | Coffee | 5 | Otomatis | `b2765b` `854e3a` `6a4129` `572f29` `382823` |
| `lumut` | Lumut | Moss | 3 | Otomatis | `869300` `305d00` `0e3603` |
| `batu` | Batu | Stone | 1 (monokrom) | Otomatis | `9d988c` |
| `teduh` | Teduh | Calm | 4 | Otomatis | `977db9` `704aab` `36317f` `2b235a` |

Gambar contoh di keempat pola (seed 42, preset `and-fhd20`, parameter bawaan; tiap palet menampilkan terang di kiri dan gelap di kanan; sudah diperbarui dengan Senja empat warna):

- Arcs: ![Palet di Arcs](palet-arcs.png)
- Hills: ![Palet di Hills](palet-hills.png)
- Waves: ![Palet di Waves](palet-waves.png)
- Gradient: ![Palet di Gradient](palet-gradient.png)

ID palet permanen dan tidak dipakai ulang, seperti ID pola (PAT-09). Nama di kamus boleh diubah; ID tidak. Palet contoh untuk ubin Patterns di `docs/design-system/components/PatternTile/README.md` (Hills, Waves, Gradient) bukan bagian dari 12 palet ini. HOME-17 meminta keempat ubin memakai palet terkurasi yang berbeda; Sesi 11 atau 12 memakai palet dari daftar ini, dan FaL bisa menunjuk mana untuk tiap ubin.

---

## Uji

**Unit (Vitest):**

- `tests/detect.test.ts`: setiap dari 14 preset dikenali dari ukurannya sendiri (potret untuk ponsel dan tablet, lanskap untuk sisanya); contoh di tabel atas; perangkat sentuh yang diputar tetap potret; batas 1% dengan bilangan bulat (`1090 × 2424` cocok, `1091 × 2424` tidak); pemotongan ke 320–7680 dan pembulatan; hasilnya selalu diterima `writeLink` untuk seluruh kisi ukuran uji.
- `tests/palettes.test.ts`: ada 12 palet dengan ID unik yang sama dengan nama di COL-01 (huruf kecil, urutan sama); tiap palet 1–5 HEX sah huruf kecil enam digit dan latar `'auto'` atau HEX sah; ada yang monokrom dan duotone; Senja sama dengan `81b29a` `f2cc8f` `e07a5f` `3d405b` dengan Latar Otomatis (butir 6); kedua kamus punya nama untuk setiap ID dan tidak punya nama tanpa palet; `resolveColors` untuk jumlah warna 1 sampai 12 (nilai `layers` pola 3–12 dan 5 untuk Gradient) dan kedua varian tidak menandai terlalu mirip.
- `tests/patterns/list.test.ts`: `PATTERN_LIST` sama dengan `id`, nama, dan kategori keempat modul.
- `tests/create/complete.test.ts`: `completeDesign` mengisi semua kunci yang hilang; kunci dari link tidak ditimpa; `hasDesignKeys` benar untuk `#p=arcs`, `#v=1`, `#v=2`, dan `#s=42`, dan salah untuk hash kosong, `#main`, dan `#faq`.
- `tests/create/seed.test.ts`: bilangan bulat 1–99999 sebagai teks, tidak sama dengan seed sebelumnya (fungsi acak palsu yang mengembalikan nilai sebelumnya dipaksa mengulang), kedua ujung rentang tercapai.
- `tests/create/variants.test.ts` (MODE-01): kedua SVG sama bentuknya bila semua HEX diganti penanda; warnanya berbeda; konfigurasinya sama dengan `designConfig()` di `tests/fixtures/design-config.ts`.
- `tests/create/frame-scheduler.test.ts` (ENG-07): banyak `schedule()` dalam satu frame menjalankan `run` sekali; frame berikutnya sekali lagi; entri `performance.measure` dibersihkan setelah melewati batas.
- `tests/create/layout.test.ts`: `chooseArrangement` untuk rasio ponsel, ultrawide, 16:9, dan hampir persegi di beberapa ukuran panggung, termasuk ukuran yang hampir seri; angka konstanta yang dipasang ke CSS sama dengan yang dipakai fungsi.
- `update(patch)` di state: ditulis sekali, tidak memuat ulang, dengan `navigate` palsu.
- `createDesignState` dua kali menghasilkan state yang terpisah; `notices` berisi jenis (`'unknown-pattern'`, `'version'`), bukan teks terjemahan.

**Playwright (Chromium)**, `tests/create-state.e2e.ts`:

- Create tanpa hash menulis `v`, `p=arcs`, seed, palet Senja, `bg=auto`, `m=pair`, `d` atau `w` dan `h` hasil deteksi, dan `x`; `history.length` tidak bertambah.
- SVG di kedua `<img>` sama dengan `render()` untuk konfigurasi yang sama; memuat ulang menghasilkan SVG yang sama.
- Menempel hash lain di tab yang sama (`location.hash = …`) memuat desain baru. Hash tanpa kunci desain (`#faq`) tidak mengganti desain dan hash desain ditulis ulang (usulan 3); `#v=2` menampilkan pemberitahuan versi.
- `p=tidak-ada` dan `v=2` menampilkan kotak pemberitahuan yang bisa ditutup, tanpa memuat ID pola; hash ditulis ulang tanpa keduanya. Setelah Tutup, fokus berada di `<main>`.
- `screen` dan `deviceScaleFactor` yang diemulasi menentukan `d`. Bila emulasi Playwright tidak mengubah `(pointer: coarse)`, bagian sentuh diuji di unit dengan fungsi penggolong yang disuntikkan.
- **T3.** Tes membungkus `history.replaceState` untuk mencatat `scrollY` dan `document.activeElement` sebelum, tepat sesudah, dan dua frame sesudah tiap pemanggilan oleh Create, sehingga yang diuji persis penulisan Create dan bukan gulir bawaan browser untuk `#…`. Kasusnya: penulisan awal; penulisan ulang setelah hash tanpa kunci desain (dengan halaman dibuat bisa digulir dan tombol Tutup sedang fokus); dan penulisan ulang setelah menempel hash lain. Di semuanya `history.length` tidak bertambah, argumen pertama tiap pemanggilan `history.replaceState` bukan `null`, fokus dan scroll tidak berubah, dan jumlah render (`performance.getEntriesByName('falette:render')`) bertambah tepat satu kali untuk desain yang dimuat ulang dan nol kali untuk hash tanpa kunci desain. Penulisan akibat Acak baru ada di Sesi 4; kasusnya perlu ditambahkan ke daftar uji Sesi 4 di rencana induk (butuh persetujuan FaL).
- **Pindah bahasa tanpa memuat ulang** (catatan Sesi 2 nomor 1). Create dimuat di `/id/create/` dengan link berisi `p=tidak-ada`, sehingga kotak pemberitahuan terbuka. Tes menandai `<h1>` dengan properti JS, mencatat `src` kedua `<img>`, `location.hash`, dan jumlah entri `falette:render`, lalu berpindah ke `/en/create/` lewat navigasi sisi klien dengan `location.hash` terbawa. Sesudahnya: penanda masih ada (komponen dipakai ulang, bukan dimuat ulang), hash, `src`, dan jumlah render sama, alt dan keterangan berbahasa Inggris, dan kotak pemberitahuan masih terbuka dengan teks Inggris. Navigasinya lewat dropdown bahasa Sesi 2 bila sudah di main. Bila belum, tes menyisipkan `<a href>` ke dalam wadah aplikasi dan mengkliknya; aku belum mencoba apakah SvelteKit menanganinya di sisi klien. Bila tidak, tes ini menunggu dropdown Sesi 2 dan laporan mencatatnya belum diuji.
- **Tautan hash di halaman yang sama** (tautan lewati Sesi 2). Klik `<a href="#main">` (disisipkan tes bila tautan lewati Sesi 2 belum di main; sesudahnya Tab lalu Enter pada tautan sungguhan): `hashchange` terpicu, desain dan seed tidak berubah, hash desain ditulis ulang (bukan `#main`), `<main>` memegang fokus, dan jumlah render tidak bertambah.
- **Kembali tetap bekerja** (catatan Sesi 2 nomor 2). Dari `/en/` pindah ke `/en/create/` lewat navigasi sisi klien (tautan Create di navbar Sesi 2 bila sudah di main, selain itu tautan sisipan seperti di atas), biarkan Create menulis hash-nya, lalu Kembali: URL dan halaman kembali ke Home.
- Susunan Berdampingan di viewport 1024 × 900 (selisih jelas menurut perkiraanku dengan angka kanvas, ratusan piksel bukan puluhan): `ios-63` kiri-kanan, `desk-uw` atas-bawah, Custom `w=1200&h=1000` kiri-kanan. Ditambah satu kasus yang mendokumentasikan perbedaan dengan kanvas: `desk-fhd` di 1440 lebar tampil kiri-kanan dengan panggung sementara. Preset 16:9 hampir seri di banyak ukuran, jadi hanya diuji di unit.
- Rasio gambar yang tampil (`img.getBoundingClientRect()`) sama dengan rasio ukuran wallpaper untuk beberapa preset, toleransi 1 px (DEV-05).
- Lebar 360, 390, 800, 1280, dan 2560 px tanpa scroll horizontal, tema terang dan gelap, bahasa en dan id; axe sesudah desain termuat; mode warna paksa (`forcedColors: 'active'`) memberi bingkai tepi `CanvasText`; pemeriksa CSP otomatis dari `tests/helpers/site.ts`; HTML prerender tanpa atribut `style` (`site.e2e.ts` sudah memeriksa semua halaman).
- `tests/a11y.e2e.ts` yang sudah ada tidak diubah; keadaan kerangka dan keadaan termuat sama-sama harus lolos axe. Bila tes itu goyah, laporan mencatatnya dan tidak kuubah diam-diam.

**Ukuran dan kecepatan:**

- `budget.e2e.ts` (≤ 200 KB gzip di `/en/create/`) dijalankan dan angkanya dicatat; titik awalnya 37.720 B. Keempat modul pola dimuat dinamis setelah mount dan ikut terhitung.
- ENG-07 (≤ 50 ms di laptop kelas menengah, ≤ 100 ms di ponsel kelas menengah): aku mengukur waktu `render()` per varian dan per pasangan Terang dan Gelap untuk 4 pola × 6 preset perwakilan di Chromium, membandingkannya dengan 50 ms, dan juga dengan CPU diperlambat 4× sebagai perkiraan untuk 100 ms. Hasilnya dibandingkan dengan angka node dari tes pola Fase 1a, dan masuk laporan, bukan batas di CI, karena runner CI tidak stabil untuk waktu. Ponsel asli belum diuji.

---

## Perbedaan dan pertentangan

| No. | Hal | Sumber yang berbeda | Yang kupakai |
| --- | --- | --- | --- |
| 1 | Bingkai preview | PRD 8.1, 8.6, dan PRV-05: preview Create "tanpa bingkai". Design system (`README.md`, keputusan FaL 5 Desember 2026, sehari setelah tanggal PRD): bingkai 4 px, sela 2 px, dan bayangan keras | Secara harfiah bertentangan. Pembacaan yang mendamaikan: PRV-05 menyebut bingkai device (bodi ponsel); wireframe `create-layout.png` berjudul "Preview tanpa bingkai" tetapi menggambar tepi tiap ubin; AGENTS.md mendaftar "bingkai preview wallpaper" sebagai yang berbayangan. Jadi "bingkai" di PRD kubaca sebagai bodi device. Bingkai 4 px dan sela 2 px dipasang, bayangan menunggu Sesi 2. FaL konfirmasi (usulan 9). |
| 2 | Susunan Berdampingan | Kanvas (dan `implementation.md`) memilih menurut orientasi: gambar lanskap bertumpuk, potret berdampingan. PRD MODE-03 dan jawaban 17: dipilih yang membuat kedua gambar lebih besar | PRD. Dengan angka kanvas dan panggung penuh-lebar `70dvh` di Sesi 3, hasilnya sama untuk `ios-63`, tetapi berbeda untuk gambar lanskap di layar lebar: `desk-fhd` di 1536 × 864 kiri-kanan (ubin ≈ 712 px lawan ≈ 420 px bertumpuk), sedangkan kanvas selalu menumpuknya. Di layout Sesi 4 panggung lebih sempit karena ada panel, dan 16:9 hampir seri. |
| 3 | Tampilan `pair` | PRD MODE-03: di bawah 1024 px menjadi Bandingkan; `m=light` dan `m=dark` menampilkan satu varian. Rencana induk: Sesi 8 | Sampai Sesi 8, selalu Berdampingan di semua lebar dan untuk semua `m`; `m` dipertahankan di hash. |
| 4 | Tinggi panggung | Design system: Create setinggi `100dvh` tanpa scroll halaman, tanpa tinggi minimal tetap. Tanpa navbar baru dan panel, tinggi itu belum bisa dihitung. Rencana induk menyebut kerangka berukuran tetap | `70dvh` sementara untuk kerangka dan hasil, rumus lebar ubin dipakai (usulan 4). |
| 5 | Kotak pemberitahuan | PRD: kotak kecil di atas preview, bisa ditutup, tanpa judul. Design system (Notice): honey, ikon dan judul, satu pesan per bagian, tidak menutupi preview | Kotak polos di alur halaman, di atas preview dan tidak menutupinya, tanpa judul dan ikon. Bila keduanya berlaku, satu kotak berisi dua kalimat dengan satu tombol Tutup (usulan 2). |
| 6 | SHR-01 dan tautan lewati | SHR-01: hash berubah berarti desain dimuat ulang dari hash baru. HOME-22 dan design system memberi Create tautan "Lewati ke isi", yang mengubah hash menjadi `#main` | Hash tanpa kunci desain tidak mengganti desain dan hash desain ditulis ulang (usulan 3). Diikuti harfiah, tautan lewati akan menghapus desain pengunjung. Sesi 2 memasang tautan itu di layout, jadi ini terjadi di Create sungguhan; sisanya satu entri riwayat berurl sama per klik (Alur muat, langkah 4). |
| 7 | Ponsel dan tablet "dibaca potret" | DEV-03 tidak menyebut cara mengenali ponsel dan tablet | `matchMedia('(pointer: coarse)')` (usulan 1) |
| 8 | DEV-03 dan DEV-04 | DEV-03 memakai ukuran layar apa adanya; DEV-04 dan Lampiran B membatasi `w` dan `h` ke 320–7680 | Hasil deteksi dipotong ke batas itu supaya link tetap sah; ukuran asli tidak disimpan. |
| 9 | `replaceState` | SHR-01 hanya meminta entri riwayat diganti, tanpa menyebut API. Laporan link Fase 1a dan rencana induk bagian 5 butir 1 menyebut `replaceState` dari `$app/navigation`, yang di SvelteKit 3.0.1 usang | `goto(url, { shallow: true, replace: true })`; maksud PRD tetap terpenuhi. Sudah dicek di tipe terpasang. |
| 10 | `goto` dan ESLint | Rencana induk memakai `goto` shallow. `npm run lint` wajib hijau (AGENTS.md), tetapi `svelte/no-navigation-without-resolve` menolak `goto` dengan hash | Satu `eslint-disable-next-line` beralasan di satu tempat, dicatat di laporan (usulan 10) |
| 11 | ENG-03 dan ENG-10 | PRD menaruh daftar pola ringan dan pemuatan modul terpisah di ENG-10 (P1). Rencana induk bagian 7: daftar ringan tetap dibuat di Sesi 3 karena ENG-03 dan AGENTS.md memintanya | Daftar ringan dan satu pemuat berbasis `import()` yang memuat keempat modul setelah mount; pemuatan malas per pola atau thumbnail tetap Fase 2. Dampak pada JS awal dicatat. |
| 12 | Peta folder AGENTS.md | AGENTS.md melarang mengubah file itu tanpa diminta dan belum memuat `src/lib/palettes/` dan `src/lib/components/create/`. Rencana induk bagian 5 butir 4 dan jawaban 3 mengizinkan | Dua baris peta folder di commit terakhir |
| 13 | Isi Senja, dan palet ubin Patterns | Wireframe: Senja biru, oranye, hijau, navy. Lampiran B: `e07a5f.3d405b.81b29a`. Design system punya palet contoh untuk ubin Patterns yang "menunggu COL-01" | Senja empat warna dari desain (keputusan FaL, butir 6); Lampiran B hanya contoh format. Palet contoh ubin bukan bagian dari 12 palet; Sesi 11 atau 12 memilih dari daftar ini. |
| 14 | Hal di kanvas yang belum di PRD | `implementation.md`: Urungkan dan Ulangi, keterangan "seed N", "Yang diunduh", baris status, dan lainnya | Tidak dibangun di Sesi 3. Keterangan di bawah ubin hanya Terang dan Gelap. |
| 15 | HOME-22, `<main>`, dan `<h1>` | Rencana induk bagian 7: HOME-22 belum masuk sesi mana pun. `implementation.md`: `<main id="main" tabindex="-1">` dan satu `<h1>` tersembunyi di Create. PRD HOME-22 hanya membahas tautannya | Diputuskan FaL (usulan 8): Sesi 2 menulis tautan di layout dan `id="main"` di Home. Sesi 3 memiliki `create/+page.svelte` seluruhnya: `<main id="main" tabindex="-1">` dan `<h1>` tersembunyi dari `create.heading`. |
| 16 | ENG-07 | PRD: ≤ 50 ms di laptop kelas menengah dan ≤ 100 ms di ponsel kelas menengah | Diukur di Chromium container terhadap 50 ms, dan dengan CPU 4× sebagai perkiraan untuk 100 ms; ponsel asli belum diuji. |
| 17 | Ukuran dan padding panggung | Rumus ukuran ubin tidak memberi angka. Kanvas memakai padding panggung 28 px, yang tidak ada di skala token | Angka kanvas untuk ruang keterangan, celah, dan bayangan; padding `--space-5`. |

---

## Perlu persetujuan

**Rencana disetujui.** Jawaban FaL per butir (8 dan 12 dijawab lebih dulu lewat catatan Sesi 2):

| No. | Jawaban FaL | Tindak lanjut |
| --- | --- | --- |
| 1 | Setuju | Laporan mencatat bahwa `(pointer: coarse)` belum diuji di perangkat nyata |
| 2 | Setuju sebagai tampilan sementara | Laporan mencatat bahwa gayanya menyusul saat komponen Notice dibangun |
| 3 | Setuju; entri riwayat sisa dari tautan lewati diterima untuk sekarang | Dicatat di laporan |
| 4 | Setuju | |
| 5 | Setuju: aturan PRD (MODE-03). Bila kedua susunan persis sama besar, pakai aturan orientasi kanvas: lanskap bertumpuk, potret berdampingan | Pemutus seri di `chooseArrangement`, diuji di `layout.test.ts` |
| 6 | Pilihan B: Senja empat warna `81b29a f2cc8f e07a5f 3d405b`, Latar Otomatis; sebelas palet lain dan semua nama English tetap. Contoh Lampiran B hanya contoh format | Tabel palet, tes `palettes.test.ts`, dan empat gambar palet sudah diperbarui; `resolveColors` tidak menandai Senja terlalu mirip (1 sampai 12 warna, kedua varian) |
| 7 | Setuju | |
| 8 | Sudah diputuskan (HOME-22) | |
| 9 | Setuju: "tanpa bingkai" di PRD berarti tanpa bodi device; bingkai 4 px dan sela 2 px dipasang, bayangan menyusul setelah token Sesi 2 | |
| 10 | Setuju | Dicatat di laporan |
| 11 | Setuju untuk Sesi 3: kerangka tanpa pesan | Laporan mencatatnya sebagai hal terbuka yang butuh teks dari PRD |
| 12 | Sudah dijawab (kontrak Sesi 2) | |

Butir di tabel di bawah ini adalah usulan awalnya, dipertahankan sebagai riwayat.

| No. | Hal | Usulanku | Alternatif |
| --- | --- | --- | --- |
| 1 | Cara mengenali ponsel dan tablet untuk "dibaca potret" (DEV-03) | `matchMedia('(pointer: coarse)')`: penunjuk utama sentuh | Ukuran layar saja, atau `navigator.userAgentData`. Keduanya meleset di tablet besar dan peramban tanpa data itu. |
| 2 | Kotak pemberitahuan | Satu kotak polos; dua kalimat bila dua pemberitahuan berlaku; tanpa judul dan ikon sampai komponen Notice honey ada | Dua kotak bertumpuk, atau menambah judul (butuh teks dari PRD) |
| 3 | Hash tanpa kunci desain saat Create terbuka (mis. `#main` dari tautan lewati Sesi 2) | Desain dipertahankan; hash desain ditulis ulang. Harganya: tiap klik tautan lewati meninggalkan satu entri riwayat berurl sama (Kembali sekali tidak mengubah apa pun) | SHR-01 harfiah: dimuat ulang dengan nilai awal, yaitu desain acak baru; atau membiarkan `#main` di URL sampai perubahan berikutnya (tanpa entri sisa, tetapi memuat ulang kehilangan desain) |
| 4 | Tampilan sementara sampai Sesi 4 dan 8 | Tinggi panggung `70dvh`; `pair` selalu Berdampingan, juga di bawah 1024 px dan untuk `m=light` atau `m=dark` | Satu varian untuk `m=light` atau `m=dark` sejak sekarang (menambah logika yang Sesi 8 ganti) |
| 5 | Aturan susunan Berdampingan | Aturan PRD (yang membuat gambar lebih besar), bukan aturan orientasi di kanvas. Akibatnya desktop 16:9 di Create Sesi 3 tampil kiri-kanan, tidak seperti artboard. | Aturan kanvas, dengan PRD MODE-03 diperbarui oleh FaL |
| 6 | 12 palet dan nama English | Seperti di tabel palet; periksa empat gambarnya | FaL memberi HEX atau mengubah palet tertentu |
| 7 | Teks baru yang tidak ada di PRD | "Light", "Dark", dan dua teks alternatif yang memuat nama pola, mengikuti contoh design system | Teks alternatif tanpa nama pola; teks alternatif kosong tidak kupilih karena wallpaper adalah isi utama halaman dan design system tidak menandai preview sebagai hiasan |
| 8 | **Sudah diputuskan FaL.** Tautan lewati (HOME-22), `<main>`, dan pemilik `create/+page.svelte` | Sesi 2 menulis tautan di layout dan `id="main"` di Home. Sesi 3 memiliki `create/+page.svelte` seluruhnya, termasuk `<main id="main" tabindex="-1">`. | Tidak dipakai |
| 9 | "Bingkai" di PRD dan design system | Dibaca sebagai dua hal berbeda (bodi device dan tepi wallpaper); bingkai 4 px dan sela 2 px dipasang | FaL memutuskan bila ternyata bertentangan |
| 10 | `eslint-disable-next-line` untuk `goto` | Satu komentar beralasan di `design.svelte.ts`, dicatat di laporan | Mengubah `eslint.config.js` dengan penimpaan khusus berkas itu (konfigurasi lint ikut berubah), atau memanggil `history.replaceState` langsung (SvelteKit memperingatkan di dev dan tidak mengetahui perubahannya) |
| 11 | Modul pola gagal dimuat (jaringan putus) | Create tetap berupa kerangka tanpa pesan, karena PRD tidak mengatur | FaL menyediakan teks galat; Sesi 10 sudah akan membangun kotak galat ekspor |
| 12 | **Sudah dijawab FaL.** Kontrak untuk Sesi 2 (hash lewat `location.hash`, callback navigasi mengabaikan `shallow`) | Diterima Sesi 2 (rencananya, bagian Dropdown bahasa). Catatan baliknya sudah dipakai di rancangan: [Catatan dari Sesi 2](#catatan-dari-sesi-2-diterima) | Tidak dipakai |

---

## Yang bisa FaL cek

**Sekarang, sebelum ada kode:** buka empat gambar palet di PR ini dan beri tahu palet mana yang perlu diubah, lalu jawab sepuluh butir yang masih terbuka di [Perlu persetujuan](#perlu-persetujuan) (selain 8 dan 12). Kontrak untuk Sesi 2 sudah diteruskan.

**Setelah kode, di link Preview:**

- Buka Create di ponsel tanpa hash, lalu baca `d=` atau `w=` dan `h=` di URL. Ponsel Android dengan `devicePixelRatio` pecahan sering jatuh ke "Layar ini", seperti baris 412 × 915 @2,75 di atas.
- Ubah `s=` di URL secara manual dan tekan Enter: wallpaper berganti.
- Tempel link dengan `p=asal` dan dengan `v=2`: kotak pemberitahuan tampil, bisa ditutup, dan ID `asal` tidak disebut.
- Tekan tombol mundur setelah beberapa kali mengubah hash: riwayat tidak menumpuk dari penulisan Create sendiri.
- Setelah Sesi 2 digabung: pindah bahasa dari dropdown di `/id/create/#…` ke English; gambar dan seed tetap, hanya teks yang berganti. Tab pertama di Create adalah "Lewati ke isi": Enter memindahkan fokus ke isi dan desain tetap sama.
