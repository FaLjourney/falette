# Sesi 6: Panel Warna — laporan

Sesi 6 dari [rencana Fase 1b](../rencana.md), sesuai [rencana sesi](rencana.md) yang disetujui FaL dengan jawaban 1–16. Branch `claude/hopeful-feynman-vdp6io`, di PR [#27](https://github.com/FaLjourney/falette/pull/27) (draft).

**Status:** kode, tes, dan tangkapan layar selesai. Main (Sesi 5, PR #26) sudah digabung ke branch ini, dan geseran picker memakai `update(patch, { live })` (jawaban 14). `check`, `lint`, dan tes unit lulus, `build` berhasil, dan seluruh tes Playwright Chromium lokal lulus (566 dari 566). Keputusan dan perbaikan dari pembacaan laporan pertama sudah masuk ([Setelah laporan pertama](#setelah-laporan-pertama)). Hasil CI di [bagian CI](#ci).

**Yang masih tersisa:**

1. Uji di perangkat nyata: keyboard layar dan picker dengan jari di Pixel 11 Pro ([langkah cek](#cek-di-pixel-11-pro-untuk-fal)). Safari iOS belum diuji di perangkat.
2. Menandai PR siap setelah CI hijau.

---

## Yang berubah

| Commit | File | Isi | ID |
| --- | --- | --- | --- |
| `819f586`, `b5acb00`, `30a3854` | `rencana.md` | Rencana sesi, revisi setelah dua pemeriksa, dan jawaban FaL | |
| `067086c` | `picker.ts`, `ColorPicker.svelte`, `BackgroundPicker.svelte`, `en.json`, `id.json`, `tests/create/picker.test.ts` | Picker slot (HSV: area dua dimensi dan strip rona) dan picker Latar (Rona dan Kepekatan); kelompok teks `create.color` | COL-03, COL-05 |
| `00e8c1d` | `harmony.ts`, `colors.ts`, `typing.svelte.ts`, `PaletteList`, `HarmonyMenu`, `ColorSlots`, `ColorPanel`, `ControlPanel`, `BottomSheet`, `Icon`, halaman Create, tes unit, `create-layout.e2e.ts:256` | Panel Warna dan sambungannya ke halaman; keyboard layar | COL-01, COL-02, COL-03, COL-05, ENG-11, MODE-02, 8.1 |
| `f9f7906` | `tests/create-color.e2e.ts`, `tests/create/colors.test.ts` | Tes browser dan tambahan tes unit | COL-01 sampai COL-05, ENG-07, ENG-11, PAT-04 |
| `4997bf5` | `gambar/*.png` | Tangkapan layar | |
| `bb05ca8` | merge main; halaman Create, `ControlPanel`, `BottomSheet`, `create-color.e2e.ts` | Gabung Sesi 5; picker memakai `live`; batas tulis hash di tes ENG-07 dikencangkan | COL-03, COL-05, ENG-07 |
| `78c205b` | `gambar/*.png` | Tangkapan layar diambil ulang setelah merge | |
| `789fd0a`, `314a00a` | `tests/harmony.test.ts`, `laporan.md` | Sapuan harmoni dipecah per harmoni supaya tidak kehabisan waktu di CI ([CI](#ci)); laporan ini | COL-02 |
| `51b7a6b` | `ActionBar.svelte`, `tests/create-layout.e2e.ts` | Label Acak dan Unduh utuh di panel desktop (keputusan 5, commit tersendiri) | 8.1 |
| `f922bed` | `ColorSlots.svelte`, `PaletteList.svelte`, `BackgroundPicker.svelte`, `en.json`, `id.json`, `create-color.e2e.ts` | Slot tak terpakai bertepi putus-putus dan satu kalimat; nama palet rata tengah; label picker Latar berbobot 400 (keputusan 1, 3, 4) | ENG-11, COL-01, COL-05 |
| `2ba8e6c` | `gambar/*.png` | Tangkapan layar diambil ulang, ditambah slot redup di mode warna paksa | |
| commit laporan | `laporan.md` | Laporan diperbarui | |

Yang tidak disentuh: engine (termasuk `palette.ts` dan konstanta warna), modul pola, `curated.ts`, `summary.ts`, `SummaryBar.svelte`, `design.svelte.ts`, `Preview.svelte`, `src/lib/presets/`, isi panel Pola, komponen Home, `src/app.css`, `src/lib/share/`, snapshot ENG-08, PRD, katalog, dan AGENTS.md. Tidak ada dependensi baru dan tidak ada token baru. Versi engine tetap 1.

Perubahan di file bersama: `ControlPanel` dan `BottomSheet` masing-masing satu prop snippet `colorContent` dan satu `{#if}`. Halaman Create mendapat snippet Warna, keadaan Harmoni, keadaan keyboard, atribut `data-typing` di `<main>`, dan satu pembungkus `div.actions` di sekitar `ActionBar` ([catatan 1](#penyimpangan-dan-catatan)). `Icon` mendapat ikon `plus` (jawaban 9). Di `tests/create-layout.e2e.ts` baris 256 berubah (locator Shuffle diberi `exact: true`, jawaban 15) dan satu `describe` baru ditambah untuk bar aksi desktop (keputusan 5). `ActionBar.svelte` mendapat satu aturan CSS (keputusan 5).

---

## Cara kerja

**Isi dipasang hanya saat terbuka.** `ColorPanel` dirender selama baris Warna terbuka di desktop atau lembar Warna terbuka di bawah 1024 px, dan hanya setelah desain siap. Picker yang terbuka ikut tertutup saat baris ditutup (jawaban 5). Karena itu tombol Harmoni tidak ada di DOM saat baris tertutup, dan locator `[aria-haspopup="listbox"]` di `tests/a11y.e2e.ts` tidak perlu diubah.

**Kartu palet.** `role="radiogroup"` berisi 12 tombol `role="radio"` dengan roving tabindex. Panah, Home, dan End memindahkan fokus sekaligus memilih (catatan Choice); panah mengikuti urutan baca dan berputar di ujung. Kartu terpilih dari `curatedPaletteId(pal)`. Memilih palet juga memasang latar simpanannya: Otomatis, atau Manual untuk Fajar (`c5e2fd`), Malam (`ddd9fe`), dan Kelopak (`f7d3df`), dan Latar Manual buatan pengguna terganti (jawaban 1). Slot terpilih kembali ke slot 1 dan picker tertutup.

**Palet acak (`harmony.ts`).** Di OKLCH, dengan sumber acak sebagai parameter (halaman memberi `Math.random`). Empat angka acak berurutan: rona dasar, kepekatan, terang slot paling terang, dan terang slot paling gelap.

| Bagian | Nilai |
| --- | --- |
| Rona | Analog: 30° berurutan. Komplementer: berselang rona dasar dan +180°. Triadik: 0°, 120°, 240° bergiliran |
| Terang slot paling terang | 0,72–0,82 |
| Terang slot paling gelap | 0,32–0,45; di antaranya disebar rata (satu slot memakai titik tengah) |
| Kepekatan (C) | 0,08–0,14, diturunkan oleh penyesuaian gamut bila perlu (terang dan rona tetap) |

Setiap slot setidaknya 0,134 lebih gelap dari latar terang (0,954). Jarak warna OKLab tidak pernah lebih kecil dari selisih terangnya, dan semua warna yang digambar engine dari slot-slot ini (slot itu sendiri, campuran antar-slot, dan gradasi satu slot) tidak lebih terang dari slot paling terang. Jadi Acak palet tidak pernah memicu peringatan dengan Latar Otomatis, di varian terang maupun gelap (jawaban 2). Tes unit memeriksanya untuk ketiga harmoni, 1–5 slot, 500 urutan acak per kombinasi, dan setiap jumlah warna yang bisa diminta pola (1, 3–12, dan 5 untuk Gradient). Latar tidak berubah. Harmoni disimpan di halaman selama kunjungan, tidak masuk link, dan tidak kembali ke Analog saat baris ditutup (jawaban 12).

**Slot.** `role="toolbar"` berisi tombol `aria-pressed`; panah kiri/kanan, Home, dan End berpindah antar-slot dan tombol tambah. Tiap slot `<svg>` dua segitiga: kiri atas belahan terang, kanan bawah belahan gelap, keduanya dari `resolveColors(pal, bg, varian, jumlah slot)` (MODE-02). Slot ke-*i* tidak terpakai bila *i* ≥ `pattern.colorCount(params)`: isinya diredupkan (`opacity: 0.4` pada `<svg>` saja, tepi dan cincin tetap penuh) dan labelnya "Warna slot N, tidak dipakai pola ini" (jawaban 8). Slot membagi lebar rata (jawaban 11). Mengetuk slot memilihnya dan membuka picker; kotak picker 56 × 44 menutup dan membukanya lagi (jawaban 16). Tambah: rona slot terakhir +30° di OKLCH dengan terang dan kepekatan sama, lalu langsung terpilih. Hapus: memilih slot sebelumnya; pada satu slot `aria-disabled="true"`. Kalimat "Kiri atas versi terang, kanan bawah versi gelap." di bawah deretan (jawaban 13).

**Isian HEX (jawaban 4).** Menerima 6 digit dengan atau tanpa `#`, huruf besar atau kecil, dan menyimpannya huruf kecil tanpa `#`. Nilai sah langsung dipakai; ketikan yang belum sah disimpan dan slot tidak berubah. Saat isian ditinggalkan atau Enter ditekan dengan nilai belum sah, muncul baris berikon `role="alert"` "Tulis 6 digit HEX, mis. #81b29a." di bawah isian, dengan `aria-invalid` dan `aria-describedby`; baris hilang begitu nilainya sah. Wadah `role="alert"` selalu ada di halaman. Teks isian 16 px di bawah 1024 px.

**Picker slot (`ColorPicker.svelte`).** HSV di atas sRGB. Area kepekatan dan kecerahan adalah satu `role="slider"` dengan `aria-valuetext` "Kepekatan N%, kecerahan N%"; panah kiri/kanan mengubah kepekatan, atas/bawah kecerahan, 1% per tekanan atau 10% dengan Shift; mouse dan jari lewat pointer events dengan `setPointerCapture`. Strip rona adalah `<input type="range">` 0–359 yang ditegakkan dengan `writing-mode`. Gradien digambar di `<svg>` dengan `stop-color` yang dihitung di JavaScript; penunjuk persegi 16 px dipasang lewat `style.setProperty('--x' / '--y')` setelah mount. Area dan strip memakai `forced-color-adjust: none`. Rona disimpan sendiri di picker, jadi warna abu-abu tidak membuat strip melompat ke merah.

**Picker Latar (`BackgroundPicker.svelte`).** Dua `<input type="range">` berlabel, Rona (0–359°) dan Kepekatan (0–100%), dengan nilai di samping label. Kepekatan adalah bagian dari kepekatan OKLCH terbesar yang masih di dalam sRGB untuk latar terang rona itu. HEX yang disimpan adalah latar terang itu sendiri (terang 0,954), sehingga yang tampil di kotak Rona latar sama dengan latar preview terang. Memilih Manual dari Otomatis memasang latar Otomatis yang sedang tampil (jawaban 10).

**Geseran dan hash (jawaban 14, ENG-07).** Kedua picker mengirim paling banyak satu perubahan per frame selama digeser, ditandai `live`; melepas mouse, melepas tombol panah yang ditahan, atau `change` di range mengirim nilai akhir tanpa `live`. Halaman meneruskannya ke `designState.update(patch, { live })` dari Sesi 5, jadi selama digeser hash ditulis paling banyak setiap 500 ms dan nilai akhir langsung.

**Peringatan latar terlalu mirip (jawaban 2, 3).** `resolveColors(pal, bg, 'light', colorCount).tooSimilar`, di Otomatis maupun Manual. Notice peringatan bergaya `ExportMessage` (bidang honey, tepi 4 px, ikon, judul tebal, `color-scheme: only light`) di dalam wadah `role="status"` yang selalu ada. Varian gelap tidak pernah memicu peringatan (MIN_DL 0,31 lebih besar dari SIMILAR_DE 0,1); tes unit mencatatnya untuk 12 palet dan sapuan latar Manual.

**Esc (B6).** Esc di picker slot, picker Latar, dan daftar Harmoni menutup hanya itu (`preventDefault` dan `stopPropagation`), mengembalikan fokus ke pembukanya, dan lembar tetap terbuka. Esc berikutnya menutup lembar.

**Keyboard layar (8.1, jawaban 7).** `typing.svelte.ts` mendengarkan `focusin`/`focusout` di dokumen dan `resize`/`scroll` di `visualViewport`. Keyboard dianggap terbuka hanya bila **dua** syarat terpenuhi:

1. fokus di isian pengetikan: `input` jenis teks (bukan range, color, checkbox, radio, button, submit, reset, file, image, hidden), `textarea`, atau `contenteditable`; daftar pilihan dan `select` tidak dihitung;
2. `innerHeight − visualViewport.height × visualViewport.scale ≥ 150 px`.

**Ambangnya 150 px:** bar alamat yang mengecil sekitar 56 px dan keyboard ponsel terkecil lebih dari 200 px, jadi 150 px ada di antaranya. Dikali `scale` supaya zoom dua jari tidak terhitung. Bila `visualViewport` tidak ada atau tidak mengecil, halaman berperilaku seperti sebelumnya. Di bawah 1024 px, saat keyboard terbuka `<main>` diberi `data-typing`, tingginya dipasang ke `visualViewport.height` lewat `style.setProperty('--viewport-height')`, bar Acak dan Unduh disembunyikan, dan preview mengecil. Desktop tidak terpengaruh. Sesi 7 tidak perlu kode tambahan: setiap `<input>` teks di halaman ikut terdeteksi.

---

## Hasil uji

| Perintah | Hasil |
| --- | --- |
| `npm run check` | 0 galat, 0 peringatan (501 file) |
| `npm run lint` | Prettier dan ESLint bersih |
| `npx vitest run` | 41 file, 1207 tes lulus (setelah sapuan harmoni dipecah) |
| `npm run build` | berhasil |
| `npx playwright test --project=chromium --trace off` | 566 lulus (2,3 menit), setelah `f922bed` |
| `tests/create-color.e2e.ts` dijalankan dua kali (cek flaky) | 45 lulus, dua kali, sebelum merge |

**Tes baru:**

- `tests/harmony.test.ts`: jumlah warna, HEX sah, hasil sama untuk sumber acak sama, jarak rona sesuai harmoni (warna yang kepekatannya tidak diturunkan gamut), tidak pernah terlalu mirip dengan Otomatis (terang dan gelap, semua jumlah warna pola), warna saling berbeda, tanpa `Math.random`.
- `tests/create/colors.test.ts`: belahan sama dengan `resolveColors` untuk 12 palet (Otomatis, latar simpanan, dan Manual); varian gelap tidak pernah memicu peringatan; jumlah slot terpakai untuk Arcs, Hills, Waves, dan Gradient; kasus mirip dan tidak mirip; pembacaan HEX; slot baru +30°; nilai awal Manual.
- `tests/create/typing.test.ts` (14 tes, `visualViewport` tiruan): terbuka hanya dengan fokus di isian teks **dan** penyusutan ≥ 150 px; tertutup untuk range, color, checkbox, radio, tombol, opsi, `select`, dan area picker; tertutup tanpa `visualViewport`, tanpa penyusutan, pada penyusutan 56 px (bar alamat), dan saat zoom; kembali tertutup saat fokus pindah atau viewport membesar.
- `tests/create/picker.test.ts`: konversi HSV dan HEX (semua warna slot 12 palet kembali persis), langkah panah, titik ke area, dan picker Latar (terang tetap 0,954, bolak-balik rona dan kepekatan).
- `tests/create-color.e2e.ts` (50 tes, Chromium; 45 di laporan pertama): semua butir "Browser" di rencana, disesuaikan dengan jawaban. Antara lain: urutan dan isi 12 kartu, panah, memilih Fajar/Malam/Kelopak memasang `bg`; HEX membuat Kustom; tambah sampai 5 dan hapus sampai 1; belahan slot sama dengan `resolveColors`; slot redup (Laut, `layers:3`); Manual mulai dari latar Otomatis; peringatan di Manual dan Otomatis (en dan id); Acak palet dan Harmoni dengan keyboard, harmoni tetap setelah baris dibuka lagi dan tidak masuk link; R di isian HEX mengetik, R di slot dan area mengacak; picker dengan panah dan mouse; ENG-07 (render ≤ frame + 1, dihitung sendiri dengan `PerformanceObserver`; tulis hash ≤ ⌊T / 500⌋ + 2); keyboard layar dengan `visualViewport` tiruan di 390 × 844 dan 800 × 1000; Esc di picker dan daftar Harmoni (B6); 1440 × 900 dan 1280 × 800; tanpa scroll mendatar di 360–2560 px; axe di tema terang dan gelap, en dan id, baris dan lembar terbuka; mode warna paksa; HTML prerender tanpa atribut `style` dan tanpa pelanggaran CSP.
- Tambahan setelah laporan pertama, di `tests/create-color.e2e.ts`: slot tak terpakai bertepi putus-putus 2 px dengan tinta yang sama dengan tepi slot lain, dan kalimatnya tampil dengan gaya yang sama dengan kalimat belahan, di tema terang, gelap, dan mode warna paksa; kalimat hanya muncul selama ada slot tak terpakai (en dan id); nama palet rata tengah; label picker Latar berbobot 400.
- `tests/create-layout.e2e.ts`, `describe` baru "desktop action bar: whole labels" (4 tes): 1280 × 800 dan 1440 × 900, en dan id. Isi tombol tidak meluap, jarak tepi ≥ 2 px, dan jarak kiri sama dengan jarak kanan (selisih ≤ 1 px) di kedua tombol.

### Tes sesi sebelumnya yang berubah

Hanya `tests/create-layout.e2e.ts:256` yang diubah: `getByRole('button', { name: 'Shuffle' })` menjadi `{ name: 'Shuffle', exact: true }` (jawaban 15), karena lembar Warna yang terbuka sekarang punya tombol "Shuffle palette". Tes bar aksi desktop di file yang sama adalah tambahan. Tidak ada tes lain yang diubah, dilewati, atau dihapus. Snapshot ENG-08 tidak berubah.

---

## Pengukuran

| Ukuran | Hasil | Batas |
| --- | --- | --- |
| JavaScript awal `/en/create/` (gzip, `tests/budget.e2e.ts`) | 74.191 B | 200 KB |
| JavaScript awal `/en/` (gzip) | 56.476 B | 100 KB |
| Geseran cepat di area picker (10 gerakan per frame, 30 frame) | 30 render dalam 34 frame dari 301 gerakan pointer | render ≤ frame + 1 |

---

## Review independen

Setelah panel tersambung, tiga pemeriksa membaca kode dari sudut yang berbeda (kebenaran, aksesibilitas dan keyboard, kesesuaian dengan AGENTS.md, rencana, dan design system). Setiap temuan lalu diperiksa ulang oleh pemeriksa lain yang mencoba membantahnya. Delapan temuan bertahan; tujuh diperbaiki sebelum commit `00e8c1d`:

| Temuan | Perbaikan |
| --- | --- |
| Focus ring pada segmen Otomatis/Manual yang terpilih tidak terlihat (putih di atas putih) | Ring masuk ke dalam bidang dengan warna tintanya, seperti opsi Harmoni |
| Focus ring slot terpilih tertutup slot sebelahnya | Tombol yang difokus dinaikkan (`z-index: 1`) |
| Redup slot tak terpakai 0,3, padahal jawaban 8 memilih 0,4 | `opacity: 0.4` |
| Teks Acak palet 14 px di ponsel, padahal tombol Harmoni di sebelahnya 16 px | 16 px di bawah 1024 px, 14 px di desktop |
| Setelah menekan tambah, panah berangkat dari slot baru padahal fokus masih di tombol tambah | Panah dihitung dari tombol yang difokus |
| Focus ring picker di mode warna paksa tetap warna tema | `outline-color: Highlight` |
| Di layar desktop pendek, ring kartu baris pertama tertutup judul baris yang menempel | Jarak atas 6 px di isi panel |
| Pembungkus `div.actions` di halaman melebihi "satu atribut di `<main>`" | Tidak diubah; dicatat di [catatan 1](#penyimpangan-dan-catatan) |

Selain itu, saat uji asap ditemukan galat Svelte `state_unsafe_mutation`: elemen yang difokus terhapus di tengah pembaruan DOM (kartu ringkasan, tombol tambah saat slot kelima, Esc dengan fokus di isian HEX), sehingga `focusout`/`blur` menulis state di dalam efek. Penulisan itu dibungkus `untrack` di `typing.svelte.ts` dan `ColorSlots.svelte`.

Tiga temuan dibantah oleh pemeriksa kedua (bayangan fokus `shadow-field` pada kotak picker sesuai catatan Field; hash ditulis tiap frame sebelum Sesi 5 sesuai jawaban 14; tombol panah yang ditahan). Yang terakhir tetap kuperbaiki karena murah: melepas tombol panah yang ditahan sekarang mengirim nilai akhir tanpa `live`.

---

## CI

| Commit | `verify` | `e2e-chromium` | `e2e-firefox-webkit` |
| --- | --- | --- | --- |
| `067086c` (picker) | lulus | lulus | lulus |
| `00e8c1d` (panel) | lulus | lulus | lulus |
| `bb05ca8` (merge main, `live`) | dibatalkan (push berikutnya) | dibatalkan | dibatalkan |
| `78c205b` (tangkapan layar setelah merge) | **gagal**: satu tes unit kehabisan waktu | lulus | lulus |
| `789fd0a` (perbaikan tes harmoni dan laporan) | lulus | lulus | lulus |
| `2ba8e6c` (ActionBar, slot putus-putus, tangkapan layar) | lulus | dibatalkan (push berikutnya) | dibatalkan |
| `7509546` (laporan setelah keputusan FaL) | lulus | lulus | lulus |

**Kegagalan `verify` di `78c205b`:** tes `tests/harmony.test.ts` "never makes the Auto background too similar…" berjalan 7,3 detik di mesin CI dan melewati batas 5 detik Vitest (lokal sekitar 2,6 detik). Bukan kegagalan isi: tidak ada palet yang terlalu mirip. Tes itu dipecah menjadi satu tes per harmoni, dan kegagalan dikumpulkan lalu diperiksa sekali di akhir, alih-alih satu `expect` dengan teks pesan untuk setiap kasus. Cakupannya sama (500 urutan, 1–5 slot, semua jumlah warna pola, terang dan gelap); lokal sekarang sekitar 0,9 detik per harmoni.

---

## Jawaban FaL yang diminta dicatat

- **Ambang keyboard (jawaban 7):** 150 px, dengan alasan di [Cara kerja](#cara-kerja).
- **Safari iOS (jawaban 7):** belum diuji di perangkat. `visualViewport` ada di Safari iOS, tetapi perilakunya saat keyboard muncul belum kulihat sendiri.
- **PR #26 (jawaban 14):** sudah di-merge sebelum sesi ini selesai; main digabung ke branch ini (`bb05ca8`) dan geseran picker memakai `live`.
- **Field dan jawaban 4:** catatan design system Field menyebut ketikan HEX yang belum sah dibuang saat isian ditinggalkan. Kode mengikuti jawaban 4 (ketikan disimpan).

---

## Tangkapan layar

Dibuat dengan Chromium dari `npm run build` dan `npm run preview`, `deviceScaleFactor` 2, Arcs, seed 42, preset `ios-63`, diambil ulang setelah `f922bed`.

| Keadaan | Terang | Gelap |
| --- | --- | --- |
| Desktop pendek 1280 × 800, baris Warna terbuka | [desktop-1280-light](gambar/desktop-1280-light.png) | [desktop-1280-dark](gambar/desktop-1280-dark.png) |
| Desktop 1440 × 900, baris Warna terbuka | [desktop-1440-light](gambar/desktop-1440-light.png) | [desktop-1440-dark](gambar/desktop-1440-dark.png) |
| 1440 × 900, slot 2 diketuk, picker terbuka | [desktop-1440-picker-light](gambar/desktop-1440-picker-light.png) | [desktop-1440-picker-dark](gambar/desktop-1440-picker-dark.png) |
| 1440 × 900, Latar Manual, picker Rona latar, peringatan | [desktop-1440-latar-manual-light](gambar/desktop-1440-latar-manual-light.png) | [desktop-1440-latar-manual-dark](gambar/desktop-1440-latar-manual-dark.png) |
| 1440 × 900, Laut dengan `layers:3`, slot 4 dan 5 tak terpakai | [desktop-1440-slot-redup-light](gambar/desktop-1440-slot-redup-light.png) | [desktop-1440-slot-redup-dark](gambar/desktop-1440-slot-redup-dark.png) |
| Sama, mode warna paksa (tema terang) | [desktop-1440-slot-redup-forced](gambar/desktop-1440-slot-redup-forced.png) | |
| Ponsel 390 × 844, lembar Warna di slot | [ponsel-lembar-slot-light](gambar/ponsel-lembar-slot-light.png) | [ponsel-lembar-slot-dark](gambar/ponsel-lembar-slot-dark.png) |
| Ponsel, picker slot terbuka | [ponsel-picker-light](gambar/ponsel-picker-light.png) | [ponsel-picker-dark](gambar/ponsel-picker-dark.png) |
| Ponsel, HEX belum sah ("zz" lalu Enter) | [ponsel-hex-tidak-sah-light](gambar/ponsel-hex-tidak-sah-light.png) | [ponsel-hex-tidak-sah-dark](gambar/ponsel-hex-tidak-sah-dark.png) |
| Ponsel, `/id/create/`, lembar Warna | [ponsel-lembar-id-light](gambar/ponsel-lembar-id-light.png) | [ponsel-lembar-id-dark](gambar/ponsel-lembar-id-dark.png) |

![Desktop 1440 × 900, slot tak terpakai di tema gelap](gambar/desktop-1440-slot-redup-dark.png)

![Desktop 1440 × 900, picker slot terbuka](gambar/desktop-1440-picker-light.png)

![Desktop 1440 × 900, Latar Manual dengan peringatan](gambar/desktop-1440-latar-manual-light.png)

![Ponsel 390 × 844, HEX belum sah](gambar/ponsel-hex-tidak-sah-light.png)

---

## Cek di Pixel 11 Pro (untuk FaL)

Di Chrome Android, buka link Preview PR ini di `/id/create/`:

1. Ketuk kartu **Warna**. Lembar terbuka; Acak dan Unduh tetap terlihat di bawah.
2. Ketuk slot 2. Picker terbuka di bawah penyunting. Geser jari di area kotak dan di strip rona: warna slot, isian HEX, dan preview ikut berubah; halaman tidak ikut tergulir saat menggeser di area.
3. Ketuk isian **HEX**. Saat keyboard muncul, bar Acak dan Unduh harus hilang, preview mengecil, dan isian HEX tetap terlihat di atas keyboard.
4. Ketik `zz`, lalu ketuk tombol Enter di keyboard. Baris "Tulis 6 digit HEX, mis. #81b29a." muncul di bawah isian; ketikan `zz` tetap ada.
5. Hapus lalu ketik `81b29a`. Baris pesan hilang dan slot berubah.
6. Tutup keyboard (tombol kembali atau ketuk di luar isian). Bar Acak dan Unduh muncul lagi dan preview kembali ke ukuran semula.
7. Cubit untuk zoom tanpa fokus di isian: bar Acak dan Unduh tidak boleh hilang.
8. Pilih **Latar → Manual**, ketuk kotak Rona latar, geser Rona dan Kepekatan. Latar preview berubah; tidak ada keyboard yang muncul.

Bila langkah 3 atau 6 tidak terjadi, tolong kirim screenshot; ambang 150 px mungkin perlu disesuaikan.

---

## Penyimpangan dan catatan

1. **Pembungkus `div.actions`.** Rencana menyebut "satu atribut di `<main>` beserta CSS-nya". Kelas akar `ActionBar` (`.bar`) di-scope oleh Svelte, jadi `ActionBar` dibungkus satu `<div class="actions">` dengan `display: contents` (tidak mengubah tata letak) supaya CSS halaman bisa menyembunyikannya. Alternatifnya `:global(.bar)`, yang bergantung pada nama kelas di dalam komponen lain.
2. **`untrack` untuk `state_unsafe_mutation`** di `typing.svelte.ts` (penangan fokus) dan `ColorSlots.svelte` (`onblur`), lihat [Review independen](#review-independen).
3. **Tombol "DOWNLOAD PNG" terpotong di desktop berbahasa Inggris** (1280 dan 1440 px): ikon menempel di tepi kiri dan huruf G menyentuh tepi kanan. Ini dari bar aksi Sesi 4. Sudah diperbaiki di `51b7a6b` atas izin FaL ([Setelah laporan pertama](#setelah-laporan-pertama)).
4. **Baris Warna lebih tinggi dari panel di desktop.** Di 1440 × 900 Latar dan peringatan perlu digulir di dalam panel, jadi peringatan bisa muncul di luar pandangan. Ini sesuai cara baris akordeon Sesi 4 (judul menempel, isi digulir).
5. **Lembar ponsel saat keyboard terbuka** tetap 324 px (tingginya memakai `100dvh`, yang tidak mengikuti viewport visual), dan preview mendapat sisanya (164 px di tes dengan viewport 500 px).
6. **Daftar kartu palet:** panah atas/bawah berpindah ke kartu sebelum/berikutnya (pola radio), bukan naik/turun satu baris kisi. Catatan Choice tidak mengatur gerak kisi.

---

## Setelah laporan pertama

Keputusan FaL setelah membaca laporan pertama:

1. **Slot tak terpakai: (b), ditambah satu kalimat** (`f922bed`). Tepi slot yang tidak dipakai sekarang putus-putus, 2 px, `--color-border-strong` (lebar dan warna sama dengan tepi slot lain, hanya `border-style` yang berubah); isinya tetap `opacity: 0.4`. Selama ada slot tak terpakai, di bawah kalimat belahan muncul "Slot bergaris putus-putus tidak dipakai pola ini." / "Slots with a dashed border are not used by this pattern." dengan kelas yang sama (`.hint`). Dicek di tema terang, gelap, dan mode warna paksa, lewat tes dan tangkapan layar. Di mode warna paksa tepi menjadi `CanvasText` dan tetap putus-putus.
2. **Isian tanggal dan jam: (a) biarkan.** Tidak ada perubahan kode.
3. **Nama palet rata tengah** (`f922bed`): `text-align: center` pada nama kartu.
4. **Label Rona dan Kepekatan berbobot 400** (`f922bed`), sama dengan label penggeser panel Pola.
5. **"DOWNLOAD PNG" terpotong** (`51b7a6b`, commit tersendiri). Cukup satu aturan CSS kecil di `ActionBar.svelte`: mulai 1024 px, kedua tombol pop memakai `flex: 1 1 auto`. Tiap tombol mulai dari lebar isinya, lalu sisa ruang dibagi rata, sehingga jarak tepi di dalam tombol Acak dan Unduh sama. Petunjuk R tetap tampil. Ukuran di panel 380 px (ruang dalam bar 308 px): en, isi Acak 132,5 px dan Unduh 157 px, jarak tepi sekitar 4,6 px di kedua tombol; id sekitar 20 px. Jarak en sempit tetapi sama di kedua tombol dan label utuh. Bila ingin lebih lega di en, salah satu caranya menyembunyikan petunjuk R di desktop; itu hanya usulan dan tidak kukerjakan.

Catatan 1, 2, 4, 5, dan 6 di [Penyimpangan dan catatan](#penyimpangan-dan-catatan) diterima FaL. Catatan 3 sudah diperbaiki (butir 5 di atas).

---

## Hal terbuka dan belum diuji

- Keyboard layar sungguhan dan picker dengan jari: belum diuji di perangkat ([Cek di Pixel 11 Pro](#cek-di-pixel-11-pro-untuk-fal)).
- Safari iOS: belum diuji di perangkat.
- Firefox dan WebKit: hanya lewat CI (`e2e-firefox-webkit`, lulus), tidak dijalankan lokal.
- Picker slot di Firefox: strip rona tegak memakai `writing-mode: vertical-lr` pada `<input type="range">`; CI Firefox lulus, tetapi tampilannya belum kulihat sendiri.
