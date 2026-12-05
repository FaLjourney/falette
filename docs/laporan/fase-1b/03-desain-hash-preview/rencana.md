# Sesi 3: Desain, hash, dan preview dasar — rencana

Sesi 3 dari [rencana Fase 1b](../rencana.md).

**Status:** menunggu persetujuan FaL. Belum ada kode; PR draft ini hanya memuat rencana dan gambar palet.

**Pengecekan awal:**

- main `d843fdc` (PR #20). Branch `claude/zen-clarke-i3wndr` dimulai dari sana.
- Sesi 2 (token dan navbar) berjalan bersamaan di branch lain (D2, gelombang 1). Aturan agar kami tidak bentrok ada di [Sesi 2 berjalan bersamaan](#sesi-2-berjalan-bersamaan).
- Rincian Sesi 3 di `docs/laporan/fase-1b/rencana.md` ditulis sebelum desain akhir. Aku membandingkannya dengan PRD, `docs/design-system/`, dan kanvas desain "Falette — Desain UI baru". Tiap perbedaan ada di [Perbedaan dan pertentangan](#perbedaan-dan-pertentangan). Salinan design system di repositori sama dengan artefak "Falette Design System" (hash isinya sama), jadi tidak ada selisih di antara keduanya.
- Dari Sesi 1: rute bahasa, kamus, dan tema sudah ada; Create masih berisi judul saja. JS awal `/en/create/` sekarang 37.720 B gzip (batas 200 KB).

---

## Cakupan

| Masuk | Belum (sesi lain) |
| --- | --- |
| SHR-01: seluruh desain di hash, ditulis tanpa menambah riwayat, dimuat ulang saat hash berubah | Tombol salin link (SHR-02, Sesi 10) |
| SHR-03: pemberitahuan versi; Lampiran B: nilai awal, aturan baca (`readLink` dari Fase 1a), dan pemberitahuan pola tak dikenal | Kunci `o` dan `fx` (DEV-06, ENG-09) |
| DEV-03: logika deteksi ukuran layar, tanpa label "Terdeteksi" | Label, tooltip, dan pilihan device (Sesi 7) |
| DEV-05: komposisi mengikuti rasio layar, tidak direntangkan | |
| COL-01: data 12 palet dan namanya | Panel Warna (Sesi 6) |
| MODE-01: kedua varian dari seed dan komposisi yang sama | Pilihan Terang, Gelap, Bandingkan (MODE-03, Sesi 8) |
| ENG-07: paling banyak satu render per frame | Acak dan Unduh (Sesi 4) |
| ENG-03: daftar pola ringan | Pemisahan modul pola (ENG-10, Fase 2) |
| T2 (tanpa atribut `style`), T3 (hash milik Create sendiri), U1 (aturan DEV-03 yang baru) | Navbar, token, tautan lewati (Sesi 2) |

Create di akhir sesi ini: judul tersembunyi, kotak pemberitahuan bila perlu, dan dua wallpaper (Terang dan Gelap) dalam bingkai. Belum ada panel pengaturan, tombol, maupun navbar baru.

---

## Sesi 2 berjalan bersamaan

**Berkas yang tidak kusentuh:** `src/app.css`, `tests/tokens.test.ts`, `src/routes/[lang=lang]/+layout.svelte`, dan komponen navbar. Tidak ada satu pun di tabel File. Sebelum push aku menjalankan `git diff --name-only origin/main` dan memastikan keempatnya tidak muncul.

**Token yang kupakai** (ada sebelum dan sesudah Sesi 2): `--color-bg`, `--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-border-strong`, dan `--space-1` sampai `--space-7`. Aku tidak menambah token. `--color-surface` sama dengan `--color-bg` setelah Sesi 2, jadi bagian yang memakainya hanya perlu tetap terbaca di kedua keadaan.

**Yang ditunda karena butuh token baru Sesi 2:**

| Bagian | Token atau komponen yang ditunggu | Sementara di Sesi 3 | Dipasang di |
| --- | --- | --- | --- |
| Bayangan keras bingkai preview | `--shadow-pop` | Tanpa bayangan | Sesi 4 (menata ulang Create setelah Sesi 2 dan 3 digabung) |
| Latar panggung preview | `--color-surface-sunken` | `--color-surface` | Sesi 4 |
| Kotak pemberitahuan berwarna honey dengan ikon | `--color-honey`, ikon peringatan | Kotak polos: tepi `--color-border-strong`, latar `--color-surface` | Sesi pertama yang membangun komponen Notice (rencana induk menaruh kotak galat ekspor di Sesi 10) |

**Teks:** kuncinya di tiga kelompok sendiri, `palettes.*`, `create.notice.*`, dan `create.preview.*`, ditaruh sebagai blok terpisah di `en.json` dan `id.json`. Kunci `create.heading` yang sudah ada tidak berubah.

**Berkas yang mungkin kami ubah berdua:**

| Berkas | Bentrokan yang mungkin | Cara menyelesaikan |
| --- | --- | --- |
| `en.json`, `id.json` | Dua sesi menambah baris di dekat satu sama lain | Kelompok kunci terpisah; sesi yang digabung belakangan me-rebase dan menyatukan keduanya |
| `AGENTS.md` | Sesi 2 juga menambah baris peta folder | Perubahanku hanya dua baris peta folder, di commit paling akhir agar rebase mudah |
| `src/routes/[lang=lang]/create/+page.svelte` | Sesi 2 menambah `id` pada `<main>` untuk tautan lewati | Lihat usulan 8 di [Perlu persetujuan](#perlu-persetujuan) |

---

## File

| File | Isi |
| --- | --- |
| `src/lib/patterns/index.ts` | Daftar pola ringan `PATTERN_LIST` (ID, nama, kategori) dan `loadPattern(id)` serta `loadPatterns()` yang memuat modulnya lewat `import()`. Di MVP Create memuat keempat modul (ENG-03). |
| `src/lib/palettes/curated.ts` | `CURATED_PALETTES`: 12 palet dengan ID permanen, 1–5 HEX versi terang, dan `background` (`'auto'` untuk semuanya). `DEFAULT_PALETTE_ID = 'senja'`. Nama ada di kamus. |
| `src/lib/presets/detect.ts` | `detectDevice(screen, devicePixelRatio, coarsePointer)` mengembalikan `Device` (DEV-03, U1), dan `deviceSize(device)` mengembalikan ukuran piksel sebuah `Device`. Murni, tanpa DOM. |
| `src/lib/components/create/design.ts` | Murni: `completeDesign(read, defaults)` mengisi kunci yang hilang dengan nilai awal Lampiran B, dan `hasDesignKeys(hash)` |
| `src/lib/components/create/seed.ts` | `randomSeed(previous?, random = Math.random)`: bilangan bulat 1–99999 sebagai teks, tidak sama dengan seed sebelumnya (jawaban 13). Folder ini di luar `src/lib/engine` dan `src/lib/patterns`, jadi larangan `Math.random()` tidak berlaku; fungsi acaknya tetap disuntikkan supaya bisa diuji. |
| `src/lib/components/create/variants.ts` | Murni: `renderVariants(design, pattern)` memanggil `render()` untuk `light` dan `dark` dari seed dan komposisi yang sama (MODE-01), dan `svgDataUri(svg)` |
| `src/lib/components/create/frame-scheduler.ts` | `createFrameScheduler(run)`: banyak `schedule()` dalam satu frame menjadi satu `run()` lewat `requestAnimationFrame` (ENG-07); mencatat `performance.measure('falette:render')` |
| `src/lib/components/create/layout.ts` | Murni: `chooseArrangement(stage, ratio)` memilih kiri-kanan atau atas-bawah, yang membuat kedua gambar lebih besar (MODE-03, jawaban 17) |
| `src/lib/components/create/design.svelte.ts` | State dengan runes: `design`, `notices`, `detected`, `init()`, `update(patch)`, `dismissNotices()`. Membaca hash dengan `readLink` setelah keempat modul pola dimuat, mengisi kunci yang hilang, menulis hash lewat `goto(url, { shallow: true, replace: true })`, dan memuat ulang saat `hashchange` |
| `src/lib/components/create/Preview.svelte` | Panggung `container-type: size`, dua ubin berbingkai, keterangan Terang dan Gelap |
| `src/lib/components/create/LinkNotice.svelte` | Kotak pemberitahuan dengan tombol Tutup |
| `src/routes/[lang=lang]/create/+page.svelte` | Menyusun state, pemberitahuan, dan preview; `<h1>` tersembunyi; kerangka di HTML prerender |
| `src/lib/i18n/en.json`, `id.json` | Kunci baru, lihat [Teks ID/EN](#teks-iden) |
| `AGENTS.md` | Dua baris peta folder: `src/lib/palettes/` dan `src/lib/components/create/` (rencana induk bagian 5 butir 4 dan jawaban 3) |
| `tests/detect.test.ts`, `tests/palettes.test.ts`, `tests/create-state.e2e.ts` | Tes dari rencana induk |
| `tests/patterns/list.test.ts`, `tests/create/design.test.ts`, `tests/create/seed.test.ts`, `tests/create/variants.test.ts`, `tests/create/frame-scheduler.test.ts`, `tests/create/layout.test.ts` | Tes unit tambahan |

---

## Rancangan

**Alur muat.**

1. HTML prerender berisi kerangka: halaman Create dengan area preview kosong. Desain tidak ada di sana karena bergantung pada hash dan layar pengunjung. Tanpa atribut `style` (T2).
2. Setelah mount: muat keempat modul pola, `readLink(location.hash, patterns)`, lalu `completeDesign`. Kunci yang hilang diisi nilai awal Lampiran B: Arcs, seed acak 1–99999, palet Senja, `bg=auto`, `m=pair`, ukuran hasil `detectDevice`, dan parameter bawaan pola.
3. Hash ditulis ke URL dengan `goto(..., { shallow: true, replace: true })`. SvelteKit 3.0.1 menandai `replaceState` usang dan menyarankan ini; aku memeriksa tipe terpasangnya: `reset` bernilai false saat `shallow`, jadi fokus dan posisi scroll tidak disentuh. Riwayat tidak bertambah (SHR-01).
4. `hashchange` dari pengguna (menempel link lain di tab yang sama, tombol mundur) memuat ulang desain dari hash baru (SHR-01). Penulisan oleh Create sendiri memakai `replaceState`, yang tidak memicu `hashchange`; sebagai pengaman, hash yang sama persis dengan yang terakhir ditulis juga diabaikan (T3).
5. Pemberitahuan: `unknown-pattern` dan `version` dari `readLink` tampil di kotak di atas preview sampai ditutup. Hash ditulis ulang dengan `p=arcs` dan `v=1`, jadi memuat ulang tidak menampilkannya lagi.

**Deteksi device (DEV-03, U1).**

- Masukan: `screen.width`, `screen.height`, `devicePixelRatio`, dan apakah penunjuk utamanya sentuh (usulan 1). Ukuran = masing-masing sisi × `devicePixelRatio`, dibulatkan ke bilangan bulat, lalu dipotong ke 320–7680 supaya `writeLink` tidak pernah menolaknya (DEV-04).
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
- Bingkai mengikuti design system: garis 4 px `--color-border-strong`, lalu sela 2 px `--color-bg`, lalu gambar. Gambar mengisi bingkai dengan `aspect-ratio` sesuai ukuran hasil `deviceSize`, tanpa direntangkan (DEV-05).
- Panggung memakai `container-type: size`. Lebar ubin dari rumus di `docs/design-system/implementation.md`: dua ubin lanskap bertumpuk `min(100cqw, (100cqh − ruang keterangan) / 2 × rasio)`, dua ubin potret berdampingan `min((100cqw − celah) / 2, (100cqh − ruang keterangan) × rasio)`. Rasio ubin dipasang dengan `style.setProperty('--ratio', …)` setelah mount (T2), bukan atribut `style`. Susunan dipilih `chooseArrangement` lewat `ResizeObserver` dan dipasang sebagai atribut `data-arrangement`.
- Tinggi panggung sementara `70dvh` tanpa tinggi minimal tetap (usulan 4). Sesi 4 menggantinya dengan "sisa tinggi layar" begitu ada navbar dan panel.
- Sampai Sesi 8, tampilan selalu Berdampingan di semua lebar layar dan untuk semua nilai `m`; `m` tetap dibaca dan ditulis kembali apa adanya supaya link tidak kehilangan nilainya.

---

## Teks ID/EN

Teks Indonesia memakai ragam netral, tanpa "Anda" (NFR Bahasa).

| Kunci | Indonesia | English | Sumber |
| --- | --- | --- | --- |
| `create.notice.unknownPattern` | Pola di link ini tidak tersedia, jadi Arcs yang ditampilkan. | The pattern in this link isn't available, so Arcs is shown instead. | PRD Lampiran B |
| `create.notice.version` | Link ini dibuat dengan versi Falette lain, jadi hasilnya bisa sedikit berbeda. | This link was made with a different version of Falette, so the result may look slightly different. | PRD Lampiran B |
| `create.notice.close` | Tutup | Close | PRD Lampiran B |
| `create.preview.light` | Terang | Light | PRD menyebut "Terang" (HOME-06, MODE-03); "Light" baru, usulan 7 |
| `create.preview.dark` | Gelap | Dark | PRD menyebut "Gelap"; "Dark" baru, usulan 7 |
| `create.preview.altLight` | Wallpaper versi terang | Wallpaper, light version | Baru, usulan 7 (teks alternatif gambar) |
| `create.preview.altDark` | Wallpaper versi gelap | Wallpaper, dark version | Baru, usulan 7 |
| `palettes.senja` … `palettes.teduh` | Senja, Fajar, Laut, Hutan, Pasir, Kabut, Malam, Kelopak, Kopi, Lumut, Batu, Teduh | Dusk, Dawn, Sea, Forest, Sand, Mist, Night, Petal, Coffee, Moss, Stone, Calm | Nama Indonesia dari COL-01; nama English baru, usulan 6 |

`create.heading` ("Create") sudah ada dan tidak berubah. Tidak ada teks lain: tidak ada judul pada kotak pemberitahuan dan tidak ada teks galat (usulan 2 dan catatan di bawah).

**Hal yang PRD tidak atur** (aku tidak mengarang teksnya): bila modul pola gagal dimuat (jaringan putus), Create tetap berupa kerangka tanpa pesan. Sesi 10 akan membangun kotak galat untuk ekspor (`ExportProblem.svelte`); bila FaL mau pesan untuk kasus ini, perlu teks dari PRD.

---

## 12 palet terkurasi (jawaban 12)

Senja memakai warna dari contoh Lampiran B (`e07a5f.3d405b.81b29a`), bukan empat warna di wireframe. Semuanya memakai Latar Otomatis; tidak ada palet yang menyimpan latar Manual. Kabut dan Batu monokrom, Malam duotone. HEX adalah versi terang; versi gelap diturunkan engine. Aku merancangnya di OKLCH dengan fungsi warna engine, dan `resolveColors` tidak menandai satu pun palet sebagai terlalu mirip, baik terang maupun gelap.

| ID | Indonesia | English | Warna | Slot (HEX versi terang) |
| --- | --- | --- | --- | --- |
| `senja` | Senja | Dusk | 3 | `e07a5f` `3d405b` `81b29a` |
| `fajar` | Fajar | Dawn | 5 | `d6a044` `d46d83` `a15e9c` `68559b` `285388` |
| `laut` | Laut | Sea | 5 | `00a6ad` `00859e` `00628b` `0a4475` `0f2a52` |
| `hutan` | Hutan | Forest | 4 | `48a870` `177c52` `00563c` `003428` |
| `pasir` | Pasir | Sand | 3 | `d7a85b` `c16e2d` `944126` |
| `kabut` | Kabut | Mist | 1 (monokrom) | `92afc5` |
| `malam` | Malam | Night | 2 (duotone) | `273185` `e0a454` |
| `kelopak` | Kelopak | Petal | 4 | `f17993` `d44d8c` `a4277a` `631957` |
| `kopi` | Kopi | Coffee | 5 | `cba17d` `b07750` `8a5435` `613521` `391f14` |
| `lumut` | Lumut | Moss | 3 | `97b14e` `618130` `33521f` |
| `batu` | Batu | Stone | 1 (monokrom) | `aaa39d` |
| `teduh` | Teduh | Calm | 4 | `bc9bd6` `8e76c3` `5f5eab` `31518c` |

Gambar contoh di keempat pola (seed 42, preset `and-fhd20`, parameter bawaan; tiap palet menampilkan terang di kiri dan gelap di kanan):

- Arcs: ![Palet di Arcs](palet-arcs.png)
- Hills: ![Palet di Hills](palet-hills.png)
- Waves: ![Palet di Waves](palet-waves.png)
- Gradient: ![Palet di Gradient](palet-gradient.png)

ID palet permanen dan tidak dipakai ulang, seperti ID pola (PAT-09). Nama di kamus boleh diubah; ID tidak.

---

## Uji

**Unit (Vitest):**

- `tests/detect.test.ts`: setiap dari 14 preset dikenali dari ukurannya sendiri (potret untuk ponsel dan tablet, lanskap untuk sisanya); contoh di tabel atas; perangkat sentuh yang diputar tetap potret; batas 1% dengan bilangan bulat (`1090 × 2424` cocok, `1091 × 2424` tidak); pemotongan ke 320–7680 dan pembulatan; hasilnya selalu diterima `writeLink` untuk seluruh kisi ukuran uji.
- `tests/palettes.test.ts`: ada 12 palet dengan ID unik yang sama dengan nama di COL-01 (huruf kecil, urutan sama); tiap palet 1–5 HEX sah huruf kecil enam digit; ada yang monokrom dan duotone; Senja sama dengan contoh Lampiran B; kedua kamus punya nama untuk setiap ID dan tidak punya nama tanpa palet; `resolveColors` tidak menandai terlalu mirip.
- `tests/patterns/list.test.ts`: `PATTERN_LIST` sama dengan `id`, nama, dan kategori keempat modul.
- `tests/create/design.test.ts`: `completeDesign` mengisi semua kunci yang hilang; kunci dari link tidak ditimpa; `hasDesignKeys` mengenali link desain dan menolak hash kosong dan `#main`.
- `tests/create/seed.test.ts`: bilangan bulat 1–99999 sebagai teks, tidak sama dengan seed sebelumnya (fungsi acak palsu yang mengembalikan nilai sebelumnya dipaksa mengulang), kedua ujung rentang tercapai.
- `tests/create/variants.test.ts` (MODE-01): kedua SVG sama bentuknya bila semua HEX diganti penanda; warnanya berbeda.
- `tests/create/frame-scheduler.test.ts` (ENG-07): banyak `schedule()` dalam satu frame menjalankan `run` sekali; frame berikutnya sekali lagi.
- `tests/create/layout.test.ts`: `chooseArrangement` untuk rasio ponsel, ultrawide, dan hampir persegi di beberapa ukuran panggung, termasuk ukuran yang hampir seri.

**Playwright (Chromium)**, `tests/create-state.e2e.ts`:

- Create tanpa hash menulis `v`, `p=arcs`, seed, palet Senja, `bg=auto`, `m=pair`, `d` atau `w` dan `h` hasil deteksi, dan `x`; `history.length` tidak bertambah.
- SVG di kedua `<img>` sama dengan `render()` untuk konfigurasi yang sama; memuat ulang menghasilkan SVG yang sama.
- Menempel hash lain di tab yang sama (`location.hash = …`) memuat desain baru. Hash tanpa kunci desain (`#main`) tidak mengganti desain dan hash desain ditulis ulang (usulan 3).
- `p=tidak-ada` dan `v=2` menampilkan kotak pemberitahuan yang bisa ditutup, tanpa memuat ID pola; hash ditulis ulang tanpa keduanya.
- `screen` dan `deviceScaleFactor` yang diemulasi menentukan `d`. Bila emulasi Playwright tidak mengubah `(pointer: coarse)`, bagian sentuh diuji di unit dengan fungsi penggolong yang disuntikkan.
- T3: pada pemuatan awal jumlah render tepat satu (dibaca dari `performance.getEntriesByName('falette:render')`), `history.length` tetap, dan posisi scroll tidak berubah. Untuk fokus dan scroll saat Create menulis hash karena perubahan desain, lihat catatan di bawah.
- Susunan Berdampingan: `ios-63` kiri-kanan, `desk-uw` atas-bawah, Custom hampir persegi (`w=1200&h=1000`) memakai yang memberi gambar lebih besar. Viewport e2e dipilih supaya selisihnya jelas (mis. 1024 × 900); kasus yang hampir seri hanya diuji di unit.
- Rasio gambar yang tampil sama dengan rasio ukuran wallpaper untuk beberapa preset (DEV-05).
- Lebar 360, 390, 800, 1280, dan 2560 px tanpa scroll horizontal, tema terang dan gelap, bahasa en dan id; axe sesudah desain termuat; pemeriksa CSP otomatis dari `tests/helpers/site.ts`; HTML prerender tanpa atribut `style` (`site.e2e.ts` sudah memeriksa semua halaman).

**Ukuran dan kecepatan:**

- `budget.e2e.ts` (≤ 200 KB gzip di `/en/create/`) dijalankan dan angkanya dicatat; titik awalnya 37.720 B.
- ENG-07: aku mengukur waktu `render()` untuk 4 pola × 6 preset perwakilan di Chromium, juga dengan CPU diperlambat 4× sebagai pengganti ponsel kelas menengah. Hasilnya masuk laporan, bukan batas di CI, karena runner CI tidak stabil untuk waktu. Ponsel asli belum diuji.

**Catatan T3.** Pada Sesi 3 satu-satunya penulisan hash oleh Create adalah penulisan awal, karena belum ada kontrol yang mengubah desain. Jadi uji "fokus dan posisi scroll tidak berubah saat hash ditulis" dan "jumlah render tidak bertambah" untuk perubahan desain baru bisa penuh di Sesi 4 lewat Acak. Di Sesi 3 `update(patch)` diuji di unit dengan `navigate` palsu (ditulis sekali, tidak memuat ulang), dan aku menaruh kewajiban kasus Acak itu di laporan untuk Sesi 4.

---

## Perbedaan dan pertentangan

| No. | Hal | Sumber yang berbeda | Yang kupakai |
| --- | --- | --- | --- |
| 1 | Bingkai preview | PRD 8.1 dan PRV-05: preview Create "tanpa bingkai". Design system: garis 4 px, sela 2 px, dan bayangan keras | PRV-05 menyebut bingkai device (bodi ponsel) dan design system menggambar tepi wallpaper, jadi kubaca keduanya tidak bertentangan. Garis 4 px dan sela 2 px dipasang; bayangan menunggu Sesi 2. FaL konfirmasi (usulan 9). |
| 2 | Susunan Berdampingan | Kanvas desain memilih menurut orientasi gambar (lanskap bertumpuk, potret berdampingan). PRD MODE-03 dan jawaban 17: dipilih yang membuat kedua gambar lebih besar | PRD. Kedua aturan sama untuk `ios-63` dan `desk-uw` di panggung yang lebar, tetapi berbeda untuk gambar hampir persegi dan panggung sempit. |
| 3 | Tampilan `pair` | PRD MODE-03: di bawah 1024 px menjadi Bandingkan; `m=light` dan `m=dark` menampilkan satu varian. Rencana induk: Sesi 8 | Sampai Sesi 8, selalu Berdampingan di semua lebar dan untuk semua `m`; `m` dipertahankan di hash. |
| 4 | Tinggi panggung | Design system: Create setinggi `100dvh` tanpa scroll halaman. Tanpa navbar baru dan panel, tinggi itu belum bisa dihitung | `70dvh` sementara (usulan 4), rumus lebar ubin dipakai persis. |
| 5 | Kotak pemberitahuan | PRD: kotak kecil di atas preview, bisa ditutup. Design system (Notice): honey, ikon dan judul, satu pesan per bagian, tidak menutupi preview. PRD tidak memberi judul | Kotak polos di alur halaman, di atas preview dan tidak menutupinya, tanpa judul dan ikon. Bila keduanya berlaku, satu kotak berisi dua kalimat dengan satu tombol Tutup (usulan 2). |
| 6 | SHR-01 dan tautan lewati | SHR-01: hash berubah berarti desain dimuat ulang dari hash baru. HOME-22 dan design system memberi Create tautan "Lewati ke isi", yang mengubah hash menjadi `#main` | Hash tanpa kunci desain tidak mengganti desain dan hash desain ditulis ulang (usulan 3). Bila diikuti harfiah, tautan lewati akan menghapus desain pengunjung. |
| 7 | Ponsel dan tablet "dibaca potret" | DEV-03 tidak menyebut cara mengenali ponsel dan tablet | `matchMedia('(pointer: coarse)')` (usulan 1) |
| 8 | `replaceState` | SHR-01 dan rencana induk memakai `replaceState`; SvelteKit 3.0.1 menandainya usang | `goto(url, { shallow: true, replace: true })`, sudah dicek di tipe terpasang. Sesuai catatan teknis rencana induk. |
| 9 | Peta folder AGENTS.md | AGENTS.md melarang mengubah file itu tanpa diminta dan belum memuat `src/lib/palettes/` dan `src/lib/components/create/`. Rencana induk bagian 5 butir 4 dan jawaban 3 mengizinkan | Dua baris peta folder di commit terakhir |
| 10 | Isi Senja | Wireframe: biru, oranye, hijau, navy. Lampiran B: `e07a5f.3d405b.81b29a` | Lampiran B (PRD yang berlaku) |
| 11 | Hal di kanvas yang belum di PRD | `implementation.md`: Urungkan dan Ulangi, keterangan "seed N", "Yang diunduh", baris status, dan lainnya | Tidak dibangun di Sesi 3. Keterangan di bawah ubin hanya Terang dan Gelap. |
| 12 | `<h1>` dan `<main>` | HOME-22 dan design system: satu `<h1>` tersembunyi berisi "Create" dan tautan lewati menuju isi utama di dalam `main` | `<h1>` dari `create.heading` yang sudah ada dibuat tersembunyi secara visual; `id` pada `<main>` menunggu usulan 8. Tautan lewati milik Sesi 2. |
| 13 | ENG-07 | PRD: ≤ 100 ms di ponsel kelas menengah | Tidak bisa kuuji di ponsel asli; lihat bagian Uji |

---

## Perlu persetujuan

| No. | Hal | Usulanku | Alternatif |
| --- | --- | --- | --- |
| 1 | Cara mengenali ponsel dan tablet untuk "dibaca potret" (DEV-03) | `matchMedia('(pointer: coarse)')`: penunjuk utama sentuh | Ukuran layar saja, atau `navigator.userAgentData`. Keduanya meleset di tablet besar dan peramban tanpa data itu. |
| 2 | Kotak pemberitahuan | Satu kotak polos; dua kalimat bila dua pemberitahuan berlaku; tanpa judul dan ikon sampai komponen Notice honey ada | Dua kotak bertumpuk, atau menambah judul (butuh teks dari PRD) |
| 3 | Hash tanpa kunci desain saat Create terbuka (mis. `#main`) | Desain dipertahankan; hash desain ditulis ulang | SHR-01 harfiah: dimuat ulang dengan nilai awal, yaitu desain acak baru |
| 4 | Tampilan sementara sampai Sesi 4 dan 8 | Tinggi panggung `70dvh`; `pair` selalu Berdampingan, juga di bawah 1024 px dan untuk `m=light` atau `m=dark` | Satu varian untuk `m=light` atau `m=dark` sejak sekarang (menambah logika yang Sesi 8 ganti) |
| 5 | Aturan susunan Berdampingan | Aturan PRD (yang membuat gambar lebih besar), bukan aturan orientasi di kanvas | Aturan kanvas, dengan PRD MODE-03 diperbarui oleh FaL |
| 6 | 12 palet dan nama English | Seperti di tabel palet; periksa empat gambarnya | FaL memberi HEX atau mengubah palet tertentu |
| 7 | Teks baru yang tidak ada di PRD | "Light", "Dark", dan dua teks alternatif gambar | Teks alternatif kosong (gambar dianggap dekoratif; pembaca layar hanya mendengar keterangan Terang dan Gelap) |
| 8 | Tautan lewati (HOME-22) dan `<main>` Create | Sesi 2 memasang tautannya di layout; Create ber-`id="main"` yang kuselaraskan dengan nama yang Sesi 2 pakai | Sesi 2 yang menambah `id` di Create |
| 9 | "Bingkai" di PRD dan design system | Dibaca sebagai dua hal berbeda (bingkai device dan tepi wallpaper), bingkai 4 px dipasang | FaL memutuskan bila ternyata bertentangan |

Pengukuran ENG-07 dicatat di laporan dan tidak dijadikan batas CI (bagian Uji); beri tahu bila FaL ingin sebaliknya.

---

## Yang bisa FaL cek

**Sekarang, sebelum ada kode:** buka empat gambar palet di PR ini dan beri tahu palet mana yang perlu diubah.

**Setelah kode, di link Preview:**

- Buka Create di ponsel tanpa hash, lalu baca `d=` atau `w=` dan `h=` di URL. Ponsel Android dengan `devicePixelRatio` pecahan sering jatuh ke "Layar ini", seperti baris 412 × 915 @2,75 di atas.
- Ubah `s=` di URL secara manual dan tekan Enter: wallpaper berganti.
- Tempel link dengan `p=asal` dan dengan `v=2`: kotak pemberitahuan tampil, bisa ditutup, dan ID `asal` tidak disebut.
- Tekan tombol mundur setelah beberapa kali mengubah hash: riwayat tidak menumpuk dari penulisan Create sendiri.
