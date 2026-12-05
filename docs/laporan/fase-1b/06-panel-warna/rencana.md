# Sesi 6: Panel Warna — rencana

Sesi 6 dari [rencana Fase 1b](../rencana.md), gelombang 3 (D2).

**Status:** disetujui FaL dengan jawaban di bawah. Kode dikerjakan di branch ini; PR tetap draft sampai laporan selesai. Bila jawaban berbeda dari isi rencana di bawahnya, jawaban yang berlaku.

**Jawaban FaL** (untuk [Perlu keputusan FaL](#perlu-keputusan-fal)):

| No. | Jawaban |
| --- | --- |
| 1 | (a) Memilih palet terkurasi ikut memasang latarnya: Otomatis, atau Manual tersimpan untuk Fajar, Malam, dan Kelopak. Latar Manual buatan pengguna ikut diganti. |
| 2 | (a) Peringatan tampil di Otomatis dan Manual, dihitung dari warna yang digambar pola. Tambahan: Acak palet tidak boleh menghasilkan palet yang memicu peringatan pada Latar Otomatis; diuji untuk ketiga harmoni dan 1 sampai 5 slot. |
| 3 | Judul "Latar terlalu mirip" / "Background too similar". Kalimat "Di versi terang, pola bisa sulit terlihat. Ganti warna slot atau latar." / "In the light version, the pattern may be hard to see. Change a slot color or the background." Tes unit bahwa varian gelap tidak pernah memicunya dipertahankan, supaya kalimat ini tetap benar. |
| 4 | (b) Teks Field sekarang: "Tulis 6 digit HEX, mis. #81b29a." / "Enter 6 HEX digits, e.g. #81b29a." Baris biasa berikon peringatan tepat di bawah isian (`role="alert"`, `color-text`), bukan kotak Notice, jadi boleh tampil bersama peringatan latar. Muncul saat isian ditinggalkan atau Enter ditekan dengan nilai belum sah, dan hilang begitu nilainya sah. Ketikan tidak dibuang; slot tidak berubah sampai nilainya sah. |
| 5 | (a) untuk slot dan (c) untuk Latar. Slot: HSV, terbuka di dalam alur di bawah penyunting, HEX di baris penyunting, area sebagai satu `role="slider"` dua dimensi (pengecualian catatan Slider, hanya untuk area ini), strip rona `input range`. Latar Manual: kotak Rona latar membuka picker berisi dua `input range` berlabel, Rona dan Kepekatan, tanpa area dua dimensi dan tanpa HEX. Gradien hanya di area dan strip rona picker, digambar di `svg` dengan `stop-color` dari JavaScript. `forced-color-adjust: none` diizinkan untuk kotak picker, area, dan strip rona. Penunjuk area persegi 16 px. Picker tertutup saat panel dibuka. Teks Indonesia memakai "Kepekatan": "Kepekatan dan kecerahan", "Kepekatan {s}%, kecerahan {v}%", dan label penggeser Latar "Kepekatan" / "Saturation". |
| 6 | (a) Satu PR, picker di commit tersendiri; push setelah commit picker dan kabari FaL. |
| 7 | (a), dengan dua syarat: keyboard dianggap terbuka bila fokus di isian teks dan `visualViewport.height` memang mengecil (ambang disebut di laporan); bila `visualViewport` tidak ada atau tidak mengecil, halaman berperilaku seperti sekarang. Diuji dengan `visualViewport` tiruan; langkah cek di Pixel 11 Pro di laporan; Safari iOS dicatat belum diuji di perangkat. |
| 8 | (a) Slot redup dengan label "Warna slot N, tidak dipakai pola ini". Yang diredupkan isi warnanya, bukan tepi atau focus ring. |
| 9 | (a) Ikon `plus` diizinkan. |
| 10 | (a) Nilai awal Manual sama dengan Latar Otomatis yang sedang tampil. |
| 11 | Jarak 6 px ditulis `calc(var(--space-1) * 1.5)` seperti Sesi 4 dan 5. Slot membagi lebar rata seperti papan. |
| 12 | (b) Harmoni diingat selama kunjungan dan tidak masuk link; tidak kembali ke Analog hanya karena baris Warna ditutup. |
| 13 | (b) Kalimat bantuan belahan slot ditampilkan, dengan teks di tabel. |
| 14 | (a) `design.svelte.ts` tidak diubah. Sesi 5 (PR #26) menambah `update(patch, { live: true })` dan `flush()` dengan jeda 500 ms. Setelah PR #26 digabung, main digabung ke branch ini dan `live` dipakai untuk geseran area, strip rona, dan penggeser Latar. Bila PR #26 belum digabung saat sesi ini selesai, FaL dikabari. |
| 15 | (a) Label "Shuffle palette"; locator di `create-layout.e2e.ts:256` diberi `exact: true`. Hanya itu yang berubah di tes itu. |
| 16 | (a) Mengetuk slot memilihnya dan membuka picker; kotak picker menutup dan membukanya lagi. |

**Lainnya (FaL):** tabel teks ID dan EN disetujui dengan perubahan di nomor 3 dan 5. B6 disetujui; B1 dan B5 tidak dibangun. Tangkapan layar dan tes desktop ditambah di 1440 × 900; 1280 × 800 termasuk desktop pendek (di bawah 880 px).

**Pengecekan awal:**

- main `837b219` (merge PR #25) memuat hasil Sesi 4: `docs/laporan/fase-1b/04-tata-letak-create/laporan.md`, `src/lib/components/create/ControlPanel.svelte`, dan `BottomSheet.svelte` ada. Branch `claude/hopeful-feynman-vdp6io` dimulai dari main itu.
- Sesi 5 (Pola), 7 (Perangkat), 8 (Mode), dan section Home yang baru (11b) berjalan bersamaan di branch lain. Aturan supaya kami tidak bentrok ada di [Sesi lain yang berjalan bersamaan](#sesi-lain-yang-berjalan-bersamaan).
- Draf pertama rencana ini diperiksa dua pemeriksa terpisah, satu terhadap PRD, rencana induk, dan design system, satu terhadap kode dan tes yang ada. Temuan mereka sudah kuperiksa sendiri dan dimasukkan di sini.
- Rincian Sesi 6 di rencana induk ditulis sebelum desain akhir. Tiap perbedaannya dengan PRD dan design system ada di [Perbedaan dan pertentangan](#perbedaan-dan-pertentangan); PRD dan design system yang berlaku.

**Bahan yang dibaca:** AGENTS.md; rencana induk bagian 3, rincian Sesi 6, jawaban 12 dan 20, pertanyaan 21 dan 22 (jawabannya a), T2, dan D2; PRD 5 (istilah Latar), 8.1, 8.4, 8.5, COL-01 sampai COL-05, ENG-01, ENG-11, MODE-02, Lampiran B, dan NFR Aksesibilitas serta Bahasa; `docs/design-system/README.md`, `implementation.md` (bagian yang diminta, ditambah Pintasan keyboard dan Panggung preview), catatan komponen PatternTile, Field, Choice, Notice, Button, dan AccordionRow; laporan Sesi 3 dan 4 (catatan untuk sesi berikutnya dan hal terbuka); dan kode yang akan disentuh: `engine/palette.ts`, `palettes/curated.ts`, `design.svelte.ts`, `summary.ts`, `complete.ts`, `variants.ts`, `ControlPanel`, `BottomSheet`, `SummaryBar`, `ActionBar`, `Icon`, `LanguageMenu`, halaman Create, dan kedua kamus.

**Papan desain yang terbaca** (artifact `9624ae95…`, versi `1796472910-6242`):

| Papan | Terbaca | Catatan |
| --- | --- | --- |
| Create terang (`Create.dc.html`) | Ya, lengkap | Markup baris Warna dan skripnya (palet, Acak palet, slot, Latar) kubaca baris per baris |
| Create gelap (`CreateDark.dc.html`) | Ya | Diunduh dan dicek; isi baris Warna sama, hanya tema |
| Create ponsel terang (`CreateMobile.dc.html`) | Ya | Dibandingkan dengan papan desktop: isi lembar Warna sama, dropdown Harmoni 16 px |
| Create tablet terang (`CreateTablet.dc.html`) | Ya | Isi Warna sama (kisi 4 kolom) |
| Create, keadaan gagal (`CreateStates.dc.html`) | Ya | Tidak ada keadaan khusus Warna |
| Create, ukuran di luar batas (`CreateStates2.dc.html`) | Ya | Tidak ada keadaan khusus Warna |
| Create ponsel gelap, Create tablet gelap | Tidak dibuka | Hanya versi gelap dari dua papan di atas; tidak kuunduh |

Papan tidak menggambar keyboard layar, color picker buatan sendiri, slot redup, maupun peringatan latar terlalu mirip.

---

## Cakupan

| ID | Yang dikerjakan di Sesi 6 | Yang tidak |
| --- | --- | --- |
| COL-01 | Daftar 12 palet terkurasi sebagai kartu pilihan (strip warna dan nama), dibaca dari `curated.ts` tanpa mengubah warnanya. Memilih palet mengganti `pal`; apa yang terjadi pada `bg` menunggu [pertanyaan 1](#perlu-keputusan-fal). Ringkasan sudah memakai `paletteSummary` dari Sesi 4. | |
| COL-02 | Acak palet di OKLCH menurut harmoni Analog, Komplementer, atau Triadik, dengan jumlah slot tetap. Latar tidak berubah (jawaban 22 a). | |
| COL-03 | Slot 1–5: deretan slot terbelah dua (kiri atas terang, kanan bawah gelap), tombol tambah sampai lima, Hapus sampai tersisa satu, color picker buatan sendiri (jawaban 20 a), dan isian HEX. Warna slot baru: rona slot terakhir diputar 30° di OKLCH (jawaban 21 a). | Kunci warna (COL-04, P1) |
| COL-05 | Baris Latar: Otomatis atau Manual. Manual menampilkan kotak warna latar yang membuka color picker yang sama. Peringatan bila latar terlalu mirip dengan warna pola, bergaya Notice peringatan. | |
| ENG-11 | Slot yang tidak dipakai pola tampil redup. | Pengisian gradasi tetap di engine; tidak diubah |
| MODE-02 | Belahan gelap tiap slot diambil dari engine (`resolveColors`), tidak dihitung ulang | Engine tidak diubah |
| Bagian 8.1 | Saat keyboard layar terbuka, bar Acak dan Unduh disembunyikan dan preview diperkecil sampai isian selesai. Dibuat sebagai modul bersama, supaya isian ukuran Custom Sesi 7 ikut memakainya tanpa kode tambahan. | |
| PAT-04 | R tidak mengacak saat fokus di isian HEX (sudah ditangani `takesKeys` Sesi 4; diuji di sini). Area picker dan slot bukan isian teks, jadi R tetap mengacak di sana (catatan Pintasan keyboard). | |
| NFR Aksesibilitas | Semua kontrol baru berlabel dan bisa dipakai dengan keyboard, termasuk picker; mode warna paksa; `prefers-reduced-motion` | |

Tidak dibangun: kunci warna (COL-04, P1), Urungkan dan Ulangi (PAT-06, P1; ada di papan), dan hal lain di [Di papan tetapi belum ada di PRD](#di-papan-tetapi-belum-ada-di-prd).

---

## Berkas

| Berkas | Baru atau ubah | Isi |
| --- | --- | --- |
| `src/lib/components/create/ColorPanel.svelte` | Baru | Isi bagian Warna, dipakai di baris desktop dan di lembar: daftar palet, Palet acak, slot, Latar, dan peringatan. Hanya memanggil `update()` dari state desain lewat prop |
| `src/lib/components/create/PaletteList.svelte` | Baru | 12 kartu palet, `role="radiogroup"` dengan tombol `role="radio"` (catatan Choice, PatternTile) |
| `src/lib/components/create/HarmonyMenu.svelte` | Baru | Dropdown Harmoni (Field, Dropdown): tombol dan `role="listbox"`. `LanguageMenu` tidak bisa dipakai ulang karena khusus bahasa, dan tidak kuubah |
| `src/lib/components/create/ColorSlots.svelte` | Baru | Deretan slot (`role="toolbar"`, tombol `aria-pressed`), tombol tambah, dan penyunting: kotak picker 56 × 44, isian HEX, Hapus |
| `src/lib/components/create/ColorPicker.svelte` | Baru | Picker buatan sendiri: area saturasi dan kecerahan, strip rona vertikal. Dipakai slot dan Latar Manual |
| `src/lib/components/create/colors.ts` | Baru | Fungsi murni tanpa Svelte: belahan terang dan gelap tiap slot dan peringatan latar (keduanya lewat `resolveColors`), jumlah slot terpakai (`min(jumlah slot, pattern.colorCount(params))`), membaca isian HEX, warna slot baru (+30°), dan nilai awal Latar Manual |
| `src/lib/palettes/harmony.ts` | Baru | Acak palet di OKLCH; sumber acak sebagai parameter supaya bisa diuji (rencana induk). Tidak memakai `Math.random()` sendiri |
| `src/lib/components/create/typing.svelte.ts` | Baru | Keadaan "keyboard terbuka" untuk 8.1, dibaca halaman Create, dengan aturan isian teksnya sendiri (bukan `takesKeys`, lihat Cara kerja). Sesi 7 tidak perlu memanggil apa pun: setiap isian teks di halaman ikut terdeteksi |
| `src/lib/components/create/ControlPanel.svelte` | Ubah, kecil | Satu prop snippet `colorContent` dan satu `{#if}` di baris Warna, mengikuti pola `exportContent` |
| `src/lib/components/create/BottomSheet.svelte` | Ubah, kecil | Prop snippet `colorContent` dan satu bagian `.part` untuk Warna |
| `src/routes/[lang=lang]/create/+page.svelte` | Ubah, kecil | Snippet Warna yang memasang `ColorPanel`, dan satu atribut di `<main>` untuk keadaan keyboard (8.1) beserta CSS-nya |
| `src/lib/components/Icon.svelte` | Ubah, butuh izin | Ikon `plus` untuk tombol tambah slot ([pertanyaan 9](#perlu-keputusan-fal)). Ikon `warning` dan `chevron` sudah ada |
| `src/lib/i18n/en.json`, `id.json` | Ubah | Kelompok baru `create.color` ([Tabel teks](#tabel-teks-id-dan-en)) |
| `tests/harmony.test.ts`, `tests/create/colors.test.ts`, `tests/create/typing.test.ts` | Baru | Tes unit |
| `tests/create-color.e2e.ts` | Baru | Tes browser |
| `tests/create-layout.e2e.ts` | Mungkin ubah, butuh izin | Hanya bila label EN Acak palet memuat kata "Shuffle" ([pertanyaan 15](#perlu-keputusan-fal)) |
| `docs/laporan/fase-1b/06-panel-warna/` | Baru | Rencana ini, lalu `laporan.md` dan tangkapan layar |

Yang tidak kusentuh: engine (termasuk `palette.ts` dan konstanta warna), modul pola, `curated.ts` (warna, latar, urutan), `summary.ts` dan `SummaryBar.svelte` (nama palet dan strip sudah benar), `design.svelte.ts` (`update()` sudah cukup), `Preview.svelte` (Sesi 8), `src/lib/presets/` (Sesi 7), isi panel Pola (Sesi 5), komponen Home (Sesi 11b), `src/app.css`, `src/lib/share/`, snapshot ENG-08, PRD, katalog, dan AGENTS.md. Tidak ada dependensi baru. Versi engine tetap 1.

---

## Cara kerja

**Daftar palet.** Kisi empat kolom di panel desktop dan di lembar (PatternTile). Tiap kartu: strip setinggi 28 px yang dibagi rata menurut jumlah warna, jadi Kabut dan Batu tampil sebagai satu bidang (catatan Palet terkurasi), lalu nama palet dari kamus (`palettes.*`, sudah ada) dengan gaya `control` 0.8125rem. Strip digambar sebagai `<svg>` dengan atribut `fill`, seperti strip di kartu ringkasan Sesi 4, karena atribut `style` dilarang (T2). Kartu terpilih: latar `color-selected`, tepi 4 px; yang lain tepi 2 px. Kartu yang terpilih adalah yang warna dan urutannya sama persis dengan `pal` (`curatedPaletteId`, jawaban 12); bila tidak ada yang cocok, tidak ada kartu terpilih dan ringkasan menulis Kustom. Satu kelompok satu pemberhentian Tab; panah, Home, dan End memindahkan fokus sekaligus memilih (catatan Choice).

**Isi baris dan lembar dipasang hanya saat terbuka.** Berbeda dari `exportContent` (yang selalu ada dengan atribut `hidden`, karena pesannya harus bisa muncul kapan saja), isi Warna hanya dirender selama baris Warna terbuka di desktop atau lembar Warna terbuka di bawah 1024 px. Dengan begitu tombol Harmoni (`aria-haspopup="listbox"`) tidak ada di DOM saat baris tertutup, sehingga locator CSS `[aria-haspopup="listbox"]` di `tests/a11y.e2e.ts` (pemilih bahasa di navbar Create) tetap menemukan satu elemen dan tes itu tidak perlu diubah. Akibatnya picker yang terbuka tertutup lagi saat baris ditutup.

**Memilih palet.** `update({ palette })`, ditambah `background` menurut [pertanyaan 1](#perlu-keputusan-fal). Jumlah slot ikut jumlah warna palet; slot yang dipilih kembali ke slot 1.

**Palet acak.** Label kelompok "Palet acak", lalu dropdown Harmoni dan tombol kecil Acak palet berdampingan (papan). Lebar tombol Harmoni mengikuti pilihan terpanjang (Field, Dropdown), dan Acak palet mengisi sisanya; papan memberi keduanya lebar sama (pertentangan 13). Esc di daftar Harmoni hanya menutup daftar: penangannya memanggil `stopPropagation`, supaya lembar tidak ikut tertutup lewat penangan Esc di `BottomSheet` (yang tidak kuubah). `harmony.ts` mengambil satu rona dasar acak lalu membagi rona menurut harmoni: Analog dalam jarak 30° berurutan, Komplementer berselang antara rona dasar dan rona +180°, Triadik berputar 0°, 120°, 240°. Tingkat terang disebar dari terang ke gelap dan kepekatan sedang, supaya warna terlihat di atas latar terang dan gelap; semuanya lewat penyesuaian gamut engine (`gamutMap`, `oklabToHex`) dan ditulis sebagai HEX. Angka persisnya kutulis di kode dan laporan, dan diuji: jarak rona sesuai harmoni (selain warna yang kepekatannya harus diturunkan karena gamut), jumlah warna sama dengan jumlah slot, semua HEX sah. Sumber acaknya `Math.random` dari halaman, disuntikkan sebagai parameter (larangan `Math.random()` hanya berlaku di `engine/` dan `patterns/`). Latar tidak berubah (jawaban 22 a). Pilihan Harmoni tidak masuk link (Lampiran B tidak punya kuncinya) dan kembali ke Analog di setiap kunjungan ([pertanyaan 12](#perlu-keputusan-fal)).

**Slot.** Deretan slot adalah `role="toolbar"` berisi tombol `aria-pressed`; slot terpilih diberi cincin luar 3 px berjarak 2 px (Field). Tiap slot setinggi 48 px, membagi lebar rata seperti di papan (Field hanya menulis "tombol 48 px"; pertanyaan 11), dan digambar sebagai `<svg>` dua segitiga dengan atribut `fill`: kiri atas versi terang, kanan bawah versi gelap. Kedua warnanya berasal dari `resolveColors(pal, bg, varian, jumlah slot)` di engine: dengan jumlah sama dengan isi palet, engine mengembalikan tepat warna tiap slot di varian itu. Jumlah slot terpakai berasal dari pola, bukan dari `resolveColors`: slot ke-*i* (mulai 0) tidak terpakai bila *i* ≥ `pattern.colorCount(params)`. Ini benar untuk keempat pola, karena engine memotong slot dari belakang dan Gradient selalu memakai 5 warna. Slot itu tampil redup ([pertanyaan 8](#perlu-keputusan-fal)). Strip palet dan slot diberi `forced-color-adjust: none` dengan tepi `CanvasText` di mode warna paksa (catatan Mode warna paksa). Kotak picker, area, dan strip rona tidak ada di daftar catatan itu (pertentangan 15).

**Tambah dan Hapus.** Tombol tambah 48 × 48 di ujung deretan, tampil selama slot kurang dari lima. Slot baru memakai rona slot terakhir diputar 30° di OKLCH, dengan terang dan kepekatan sama lalu penyesuaian gamut (jawaban 21 a), dan langsung terpilih. Hapus menghapus slot terpilih lalu memilih slot sebelumnya; saat slot tinggal satu, Hapus memakai `aria-disabled="true"` dan tidak bereaksi (Button, tombol kecil).

**Mengetuk slot.** PRD 8.4: "Mengetuk satu slot membuka color picker dan isian HEX." Field: mengetuk slot memilihnya, lalu penyunting dengan kotak picker tampil di bawah deretan. Usulku mengikuti PRD: mengetuk slot memilihnya sekaligus membuka picker di bawah penyunting; kotak picker tetap bisa menutup dan membukanya lagi ([pertanyaan 16](#perlu-keputusan-fal)).

**Penyunting slot.** Di bawah deretan: kotak picker 56 × 44 berisi warna slot dengan label "Warna N", isian HEX, dan tombol Hapus (Field). Isian HEX menerima 6 digit dengan atau tanpa `#`, huruf besar atau kecil, dan menulisnya sebagai huruf kecil. Nilai sah langsung dipakai; nilai yang belum sah tidak mengubah slot. Bagaimana isian yang belum sah ditandai menunggu [pertanyaan 4](#perlu-keputusan-fal), karena teks pesannya belum ada di PRD. Teks isian 16 px di ponsel supaya layar tidak membesar (Field).

**Color picker (jawaban 20 a).** Kotak picker adalah tombol `aria-expanded` yang membuka picker di dalam alur panel, tepat di bawah penyunting, sehingga lembar ponsel cukup digulir dan tidak ada lapisan yang menutupi preview. Isinya:

- **Area saturasi dan kecerahan:** satu elemen yang bisa difokus, dengan `role="slider"`, label, dan `aria-valuetext` berisi kedua nilai. Catatan Slider melarang slider dari `<div>`; slider dua dimensi tidak bisa dibuat dari satu `<input type="range">`, jadi ini butuh izinmu (pertentangan 14, pertanyaan 5). Panah kiri dan kanan mengubah saturasi, panah atas dan bawah mengubah kecerahan, 1% per tekanan, 10% dengan Shift. Penunjuk mengikuti jari atau mouse lewat pointer events dengan `setPointerCapture`.
- **Strip rona vertikal:** `<input type="range">` 0–359 berlabel dengan `aria-valuetext` "N°" (catatan Slider: jangan membuat slider dari `<div>`), ditegakkan dengan `writing-mode`.
- **Ruang warna picker:** HSV di atas sRGB, karena hasilnya HEX dan HSV adalah bentuk picker yang dikenal orang. Engine tetap menghitung di OKLCH. Lihat [pertanyaan 5](#perlu-keputusan-fal).
- **Posisi penunjuk dan warna area** dipasang lewat `element.style.setProperty` setelah mount dan setiap nilai berubah, seperti `BottomSheet` memasang `translate`. HTML prerender tidak memuat atribut `style` (T2); tes CSP ikut memeriksanya.
- **Render dan hash:** selama digeser, picker memanggil `update()` paling banyak sekali per frame; preview tetap dijadwalkan penjadwal frame Sesi 3 (ENG-07). Esc di dalam picker menutup picker dan mengembalikan fokus ke kotak picker, tanpa ikut menutup lembar (`stopPropagation`; perilaku baru, B6).
- **Gradien:** area dan strip rona hanya bisa digambar sebagai gradien warna, padahal README melarang gradien di antarmuka. Titik warnanya (pelangi rona, putih dan hitam di area) juga warna tetap, padahal THM-01 melarang warna hardcode di komponen. Usulku: semuanya digambar sebagai `<svg>` dengan `<linearGradient>` yang `stop-color`-nya dihitung di JavaScript dari rumus HSV, tanpa warna di CSS dan tanpa token baru. Lihat [pertentangan 6](#perbedaan-dan-pertentangan) dan pertanyaan 5.

**Latar.** Label "Latar", lalu segmen Otomatis dan Manual (`role="radiogroup"`). Memilih Manual dari Otomatis memasang nilai awal menurut [pertanyaan 10](#perlu-keputusan-fal). Saat Manual, satu baris "Rona latar" dengan kotak warna (72 × 44 di papan) yang membuka picker yang sama di bawahnya. Di Manual, tingkat terang tetap dikunci per mode oleh engine (COL-05), jadi hanya rona dan kepekatan HEX itu yang berpengaruh. Dengan picker HSV, sumbu kecerahan tetap berpengaruh sedikit (warna yang lebih gelap punya kepekatan OKLab lebih kecil, jadi latarnya lebih pucat), tetapi tidak membuat latar lebih gelap; ini bisa membingungkan (pertanyaan 5).

**Peringatan latar terlalu mirip.** Notice peringatan dengan gaya yang sama dengan `ExportMessage` Sesi 4: bidang `color-honey`, tepi 4 px, padding `space-3`, ikon `warning`, judul tebal dan kalimat `text-s` berwarna `color-on-field`, dan `color-scheme: only light` (Notice; Bidang warna dan pesan). Letaknya di bawah baris Latar. Wadah `role="status"` selalu ada di halaman selama isi Warna terpasang, dan hanya isinya yang berganti, seperti `ExportMessage`, supaya pembaca layar membacakannya. Kapan tampil diambil dari `resolveColors(...).tooSimilar` dengan jumlah warna yang benar-benar digambar pola (`colorCount(params)`). Di engine, varian gelap tidak pernah terlalu mirip: tiap warna gelap dijaga minimal `MIN_DL` = 0,31 lebih terang dari latar gelap, sedangkan batas mirip `SIMILAR_DE` = 0,1. Jadi dalam praktik hanya varian terang yang bisa memicu peringatan; tes unit mencatatnya. Cakupan dan teksnya menunggu [pertanyaan 2 dan 3](#perlu-keputusan-fal).

**Keyboard layar (8.1).** `typing.svelte.ts` mendengarkan `focusin` dan `focusout` di dokumen dan bernilai benar selama fokus ada di isian pengetikan: `input` jenis teks (bukan range, color, checkbox, radio, atau tombol), `textarea`, dan `contenteditable`. Berbeda dari `takesKeys` halaman Create, daftar pilihan (`role="listbox"`) dan `select` tidak dihitung, karena tidak membuka keyboard layar; `takesKeys` sendiri tidak diubah. Halaman Create menandai `<main>` saat nilai itu benar di bawah 1024 px; CSS halaman lalu menyembunyikan bar aksi. Cara preview diperkecil menunggu [pertanyaan 7](#perlu-keputusan-fal). Sesi 7 cukup memakai `<input>` biasa untuk ukuran Custom. Desktop tidak terpengaruh.

**Keadaan sebelum desain siap.** Selama modul pola dimuat, isi Warna tidak dipasang (sama seperti preview Sesi 3). Tanpa teks baru.

---

## Nilai dari papan desain

Nilai diambil dari papan, bukan markup-nya (papan memakai atribut `style`, T2). Jarak dari token; angka yang bukan token disebut.

| Benda | Nilai |
| --- | --- |
| Isi baris Warna | padding 4 16 20 px (sama dengan `.body` Sesi 4), kolom dengan jarak 16 px; di layar desktop lebih pendek dari 880 px jarak 12 px (padding sudah dirapatkan Sesi 4, AccordionRow) |
| Kisi palet | 4 kolom, jarak 8 px; kartu padding 8 px, jarak 6 px antara strip dan nama; strip 28 px |
| Label kelompok ("Palet acak", "Slot warna", "Latar") | gaya `label`, jarak 8 px ke isinya |
| Dropdown Harmoni dan Acak palet | berdampingan, tinggi 44 px, jarak 8 px; Harmoni selebar pilihan terpanjang (Field), Acak palet mengisi sisanya (papan: keduanya `flex: 1`); teks 14 px di desktop, 16 px di ponsel |
| Slot | tinggi 48 px, membagi lebar rata, jarak 8 px; tombol tambah 48 × 48 |
| Penyunting | kotak picker 56 × 44, isian HEX selebar sisa, Hapus tombol kecil 44 px; label di atas isian `text-s` 0.8125rem `color-text-muted` |
| Latar | segmen dua pilihan, tinggi 44 px, jarak 6 px; kotak Rona latar 72 × 44 |
| Picker (tidak ada di papan) | usulanku: area selebar penyunting dikurangi strip rona, tinggi 160 px; strip rona 44 px (area sentuh, catatan Slider); penunjuk lingkaran 16 px bertepi 2 px (`radius-round` hanya untuk ornamen lingkaran dan pegangan pembanding, jadi penunjuk persegi 16 px kecuali kauizinkan lingkaran) |

Angka 6 px dan 160 px bukan token. Untuk 6 px aku memakai `--space-1` + 2 px garis seperti Sesi 4, atau 8 px bila kau lebih suka token ([pertanyaan 11](#perlu-keputusan-fal)).

---

## Cara menguji

**Unit (Vitest):**

- `harmony.test.ts`: untuk 1–5 slot dan ketiga harmoni, jumlah warna sama dengan jumlah slot (COL-02); jarak rona sesuai harmoni untuk warna yang tidak dipotong gamut; semua HEX sah dan di dalam gamut; hasil sama untuk sumber acak yang sama; tidak memakai `Math.random`.
- `colors.test.ts`: belahan terang dan gelap sama dengan `resolveColors` untuk ke-12 palet, Otomatis dan Manual; varian gelap tidak pernah memicu peringatan; jumlah slot terpakai untuk tiap pola (mis. Laut lima warna dengan Arcs `layers:3` memberi dua slot redup; Gradient tidak pernah redup); peringatan latar untuk kasus mirip (`pal=f4efe6` dengan latar sewarna) dan tidak mirip; pembacaan HEX (`#81B29A`, `81b29a`, `81b29`, `zzzzzz`, `#fff`); warna slot baru berona +30° dengan terang dan kepekatan sama; nilai awal Latar Manual.
- `typing.test.ts`: benar saat fokus di `input` teks dan `textarea`, salah di range, tombol, area picker, dan opsi daftar pilihan; kembali salah saat fokus pindah.

**Browser (Playwright, `tests/create-color.e2e.ts`):**

- Desktop 1280: baris Warna memuat 12 kartu berurutan sesuai `curated.ts`; kartu terpilih sesuai `pal`; panah memilih kartu berikutnya; memilih Fajar mengubah `pal` (dan `bg` menurut pertanyaan 1) dan ringkasan menjadi "Fajar" / "Dawn".
- Mengubah satu slot lewat HEX membuat ringkasan Kustom dan tidak ada kartu terpilih; mengganti Latar saja tidak mengubah nama (jawaban 12).
- Slot bisa ditambah sampai 5 (tombol tambah hilang) dan dihapus sampai 1 (Hapus `aria-disabled`); `pal` di hash ikut.
- Belahan terang dan gelap tiap slot (atribut `fill`) sama dengan hasil `resolveColors` yang dihitung tes.
- Slot tak terpakai redup dan labelnya menyebutnya (`#pal=` Laut dengan `x=layers:3`).
- Latar Manual menampilkan kotak warna; peringatan muncul untuk link yang terlalu mirip, dengan ikon dan teks, dan hilang setelah latar diganti.
- Acak palet: jumlah slot tetap, `pal` berubah, `bg` tidak berubah, `s` tidak berubah; dropdown Harmoni bisa dipakai dengan keyboard (Enter, panah, Esc) dan pilihan berpengaruh.
- R saat fokus di isian HEX mengetik "r" dan tidak mengganti `s`; R saat fokus di slot atau area picker mengganti `s` (PAT-04).
- Picker: panah di area dan di strip rona mengubah warna slot, isian HEX, dan `pal`; seret mouse di area juga; `aria-valuetext` berubah; HTML prerender tanpa atribut `style` dan tanpa pelanggaran CSP.
- Saat area picker digeser cepat, jumlah render tidak melebihi jumlah frame (ENG-07), dicatat sendiri karena entri `falette:render` dibersihkan di 200 (catatan Sesi 3).
- Ponsel 390 × 844 dan tablet 800: kartu Warna membuka lembar berisi panel yang sama; fokus di isian HEX menyembunyikan bar aksi dan preview menyusut; keluar dari isian memunculkannya lagi; Esc di picker dan di daftar Harmoni hanya menutup picker atau daftar, dan lembar tetap terbuka.
- 360, 390, 800, 1280, dan 2560 px tanpa scroll mendatar; tema terang dan gelap; en dan id; axe tanpa pelanggaran dengan baris dan lembar Warna terbuka; mode warna paksa (slot dan strip `forced-color-adjust: none`, di browser yang mengenal propertinya).

**Perintah:** `npm run check`, `npm run lint`, `npm test`, `npm run build`, Playwright Chromium lokal, lalu CI (`verify`, `e2e-chromium`, dan job Firefox/WebKit untuk laporan). Uji JavaScript awal Create (≤ 200 KB gzip) berjalan seperti biasa.

**Tes sesi sebelumnya yang perlu diubah:**

- `tests/create-layout.e2e.ts:256` (lembar Warna terbuka, lalu `getByRole('button', { name: 'Shuffle' })`). Playwright mencocokkan nama sebagai potongan teks tanpa membedakan huruf besar, jadi tombol "Shuffle palette" di lembar membuat locator itu menemukan dua tombol. Pilihannya di [pertanyaan 15](#perlu-keputusan-fal). Pemanggilan `Shuffle` lain (`create-layout` 117, 137, 157, 346; `create-download` 138; `create-state` 979) berjalan saat isi Warna tidak terpasang, jadi tidak terpengaruh.
- `tests/a11y.e2e.ts` (locator `[aria-haspopup="listbox"]`): tidak perlu diubah, karena isi Warna hanya dirender saat terbuka (Cara kerja).
- Tes tinggi lembar Warna (324 px) dan tes tata letak Sesi 4 lainnya tetap. Bila ada yang ternyata harus berubah, aku berhenti dan bertanya dulu.

**Yang tidak bisa diuji di container:** keyboard layar sungguhan (Playwright tidak punya), picker dengan jari, dan Safari. Itu masuk daftar cek FaL di laporan.

---

## Tabel teks ID dan EN

Semua kunci baru ada di kelompok `create.color` di kedua kamus. Kolom Sumber: PRD, design system (DS), papan, atau usulanku. Papan dan design system hanya berbahasa Indonesia, jadi semua teks English adalah usulan kecuali yang memang nama (HEX). Teks berlabel "usulan" atau "papan" belum ada di PRD dan menunggu persetujuanmu (rencana induk, jawaban 1 a). Nama palet sudah ada (`palettes.*`, Sesi 3).

| Kunci | Indonesia | English | Sumber |
| --- | --- | --- | --- |
| `create.color.random` | Palet acak | Random palette | Papan (label kelompok); EN usulan |
| `create.color.shuffle` | Acak palet | Shuffle palette | PRD 8.4 (ID); EN usulan, mengikuti "Shuffle" (pertanyaan 15) |
| `create.color.harmony` | Harmoni palet acak: {value} | Random palette harmony: {value} | Papan (`aria-label` tombol dropdown, pola "Bahasa: …" di Field); EN usulan |
| `create.color.harmonyList` | Harmoni palet acak | Random palette harmony | Papan (`aria-label` daftar); EN usulan |
| `create.color.analog` | Analog | Analogous | PRD COL-02 (ID); EN usulan |
| `create.color.complementary` | Komplementer | Complementary | PRD COL-02 (ID); EN usulan |
| `create.color.triadic` | Triadik | Triadic | PRD COL-02 (ID); EN usulan |
| `create.color.slots` | Slot warna | Color slots | Papan (label kelompok); EN usulan |
| `create.color.slot` | Warna slot {n} | Color slot {n} | DS Field (`aria-label`); EN usulan |
| `create.color.slotUnused` | Warna slot {n}, tidak dipakai pola ini | Color slot {n}, not used by this pattern | Usulan (pertanyaan 8) |
| `create.color.add` | Tambah slot warna | Add color slot | Papan (`aria-label`); EN usulan |
| `create.color.editing` | Warna {n} | Color {n} | Papan (label kotak picker); EN usulan |
| `create.color.hex` | HEX | HEX | Papan |
| `create.color.remove` | Hapus | Remove | DS Field, Button; EN usulan |
| `create.color.area` | Saturasi dan kecerahan | Saturation and brightness | Usulan (label area picker) |
| `create.color.areaValue` | Saturasi {s}%, kecerahan {v}% | Saturation {s}%, brightness {v}% | Usulan (`aria-valuetext`) |
| `create.color.hue` | Rona | Hue | Usulan (label strip rona) |
| `create.color.hueValue` | {h}° | {h}° | Usulan (`aria-valuetext`, format catatan Slider) |
| `create.color.background` | Latar | Background | PRD 5, 8.4 (ID); EN usulan |
| `create.color.auto` | Otomatis | Auto | PRD COL-05 (ID); EN usulan |
| `create.color.manual` | Manual | Manual | PRD COL-05 (ID); EN usulan |
| `create.color.backgroundHue` | Rona latar | Background hue | Papan; EN usulan |
| `create.color.similarTitle` | Latar terlalu mirip | Background too similar | Usulan (pertanyaan 3) |
| `create.color.similarBody` | Pola bisa sulit terlihat. Ganti rona latar atau warna slot. | The pattern may be hard to see. Change the background hue or a slot color. | Usulan (pertanyaan 3) |
| `create.color.splitHint` | Kiri atas versi terang, kanan bawah versi gelap. | Top left is the light version, bottom right the dark version. | Papan; isi dari PRD 8.4 ([pertanyaan 13](#perlu-keputusan-fal)) |

Teks pesan HEX yang belum sah ("Tulis 6 digit HEX, mis. #81b29a.") sengaja tidak ada di tabel ini ([pertanyaan 4](#perlu-keputusan-fal)). Nama kelompok radio palet memakai judul baris yang sudah ada (`create.section.color`), seperti papan. Kunci `create.color` ditulis dalam urutan yang sama di `en.json` dan `id.json`, karena `tests/i18n.test.ts` membandingkan setiap kunci menurut urutan berkas.

---

## Perbedaan dan pertentangan

1. **Latar saat memilih palet terkurasi.** Rencana induk menguji "memilih palet mengubah `pal` dan `bg`", dan papan membaca COL-01 begitu: memilih palet ikut memasang latarnya, Otomatis atau Manual tersimpan. PRD tidak menyebut apa yang terjadi pada Latar Manual buatan pengguna. Tidak kuputuskan sendiri: [pertanyaan 1](#perlu-keputusan-fal).
2. **Color picker.** Papan memakai `<input type="color">` bawaan browser untuk slot dan Rona latar. Jawaban 20 (a) memilih picker buatan sendiri, dan Field menyebut "kotak color picker 56 × 44 px". Aku mengikuti jawaban 20: kotak 56 × 44 menjadi tombol yang membuka picker. Tempat picker terbuka tidak digambar di papan maupun design system; usulanku di bawah penyunting (pertanyaan 5).
3. **Isian HEX: di picker atau di penyunting.** Jawaban 20 (a) menaruh isian HEX di dalam picker; Field dan papan menaruhnya di baris penyunting di samping kotak picker. Aku mengikuti design system (di penyunting). Untuk Latar, papan hanya punya kotak warna tanpa HEX; aku mengikuti papan (pertanyaan 5).
4. **Warna slot baru.** Papan mencampur slot terakhir dengan hampir-hitam 30% (lebih gelap). Jawaban 21 (a) memutar rona 30°. Aku mengikuti jawaban 21.
5. **Acak palet.** Papan menghitung di HSL dengan `Math.random`. COL-02 meminta OKLCH; aku mengikuti PRD. Angka sebaran terang dan kepekatan di papan tidak dipakai.
6. **Gradien di picker.** README: "Gradien hanya milik wallpaper. Jangan memberi gradien pada antarmuka." Area saturasi-kecerahan dan strip rona hanya bisa digambar sebagai gradien. Usulku: keduanya diperlakukan seperti strip palet dan slot, yaitu tempat warna adalah isinya (catatan Mode warna paksa), sehingga gradien boleh di sana dan tidak di tempat lain. Mohon persetujuan (pertanyaan 5).
7. **Slot redup dan peringatan latar** diminta PRD (ENG-11, COL-05) tetapi tidak digambar di papan. Gaya redup dan teks peringatan kuusulkan (pertanyaan 2, 3, 8).
8. **Harmoni sebagai dropdown.** PRD menyebut "pilihan Analog, Komplementer, atau Triadik" tanpa bentuk. Field menetapkan dropdown untuk Harmoni, dan papan menggambarnya. Aku membuat dropdown sesuai design system, sebagai komponen baru, karena `LanguageMenu` khusus bahasa dan tidak boleh kuubah di sesi ini. Akibatnya ada dua dropdown yang mirip; menyatukannya bisa jadi pekerjaan terpisah bila kau mau.
9. **Kartu palet: strip empat warna atau dibagi rata.** PatternTile menulis "strip empat warna sebagai gambarnya"; catatan Palet terkurasi dan papan membagi strip rata menurut jumlah slot. Aku mengikuti yang kedua, karena palet berisi 1, 2, 3, 4, dan 5 warna.
10. **Daftar berkas rencana induk** tidak memuat `HarmonyMenu.svelte`, `colors.ts`, `typing.svelte.ts`, dan perubahan `Icon.svelte`. Semuanya ada di tabel berkas di atas.
11. **Peringatan hanya di Manual atau juga di Otomatis.** PRD sendiri bisa dibaca dua cara: uraian 8.4 mengaitkannya dengan Manual ("Memilih Manual menampilkan kotak warna latar … dengan peringatan bila latar terlalu mirip"), sedangkan COL-05 menulisnya tanpa batasan. Rincian rencana induk mengikuti bacaan pertama. Pertanyaan 2.
12. **8.1: "preview diperkecil" saat keyboard terbuka.** Menyembunyikan bar aksi saja justru membuat preview lebih besar, karena tinggi halaman tidak berubah. Supaya preview mengecil, tinggi halaman perlu mengikuti `visualViewport` selama mengetik. Pertanyaan 7.
13. **Lebar dropdown Harmoni.** Papan memberi dropdown dan Acak palet lebar sama; Field menetapkan tombol dropdown selebar pilihan terpanjang. Aku mengikuti Field.
14. **Area picker sebagai `role="slider"`.** Catatan Slider: "Pakai `<input type="range">` berlabel; jangan membuat slider dari `<div>`." Area dua dimensi tidak bisa dibuat dari satu range. Pilihan di pertanyaan 5.
15. **`forced-color-adjust: none` di picker.** Catatan Mode warna paksa membatasinya pada bingkai preview, thumbnail pola, strip palet, dan slot warna, "jangan memakainya di tempat lain hanya demi tampilan". Kotak picker, area, dan strip rona tidak ada di daftar itu, padahal tanpa properti itu warnanya hilang di mode warna paksa. Pertanyaan 5.
16. **Mengetuk slot.** PRD 8.4: mengetuk slot membuka picker dan isian HEX. Field: mengetuk slot memilihnya, lalu picker dibuka dari kotak 56 × 44. PRD yang berlaku; pertanyaan 16.
17. **Pesan HEX: baris biasa atau Notice gagal, dan dua pesan di satu bagian.** Field menggambarkan pesan HEX sebagai baris `role="alert"` biasa berwarna `color-text`, tetapi juga menulis "Pesan salah isi ditaruh tepat di bawah isian sebagai Notice gagal; jangan hanya mengubah warna tepi." Notice melarang lebih dari satu pesan di satu bagian, padahal pesan HEX dan peringatan latar bisa muncul bersamaan di Warna. Pertanyaan 4.

### Di papan tetapi belum ada di PRD

Yang menyentuh sesi ini. Tidak kubangun sebelum kauputuskan satu per satu.

| No. | Hal | Usulku |
| --- | --- | --- |
| B1 | Urungkan mengembalikan semua perubahan warna (memilih palet, Acak palet, tambah atau hapus slot, warna slot, satu langkah per geseran picker) sampai 20 langkah, plus Ulangi (catatan "Create: yang digambar…"; PAT-06 P1) | Tidak dibangun (instruksimu) |
| B2 | Pesan "Tulis 6 digit HEX, mis. #81b29a." untuk isian HEX yang belum sah (Field, papan) | Tunda sampai PRD memuat teksnya; lihat pertanyaan 4 |
| B3 | Kalimat bantuan "Kiri atas versi terang, kanan bawah versi gelap." di bawah slot (papan) | Isinya ada di PRD 8.4 sebagai uraian, bukan sebagai teks UI. Pertanyaan 13 |
| B4 | Label "Palet acak", "Slot warna", "Warna N", "Rona latar", dan `aria-label` Harmoni dan tambah slot (papan) | Dipakai, karena kontrol PRD butuh label (NFR Aksesibilitas); sudah di tabel teks |
| B5 | Slot baru lebih gelap dari slot terakhir (papan) | Tidak; jawaban 21 a (pertentangan 4) |
| B6 | Esc di picker dan di daftar Harmoni hanya menutup picker atau daftar, bukan lembar (tidak di papan maupun PRD; PRD dan Pintasan keyboard hanya menyebut Esc menutup lembar) | Dibangun bila kausetujui, supaya Esc tidak membuang seluruh lembar saat orang hanya ingin menutup daftar |

Hal lain di catatan "Create: yang digambar…" (Keduanya, Salin kode di tombol utama, Yang diunduh, bantuan Format, Unduhan dimulai, ukuran di luar batas, keterangan seed) bukan milik panel Warna. Tinggi lembar 324 px dan perapatan di bawah 880 px sudah disetujui dan dibangun di Sesi 4.

---

## Sesi lain yang berjalan bersamaan

- **Berkas bersama:** di halaman Create, `ControlPanel`, dan `BottomSheet` aku hanya menambah snippet Warna dan satu `{#if}`, mengikuti pola `exportContent`. Sesi 5, 7, dan 8 kemungkinan menambah snippet di tempat yang sama, jadi bentrokannya kecil dan mudah digabung. `SummaryBar` dan `summary.ts` tidak kusentuh.
- **Kamus:** kunciku hanya di `create.color`, sehingga tidak bentrok dengan kelompok sesi lain. Urutan setiap kunci di kedua bahasa harus sama (`tests/i18n.test.ts`).
- **`Icon.svelte`:** bila diizinkan, aku hanya menambah `plus`. Sesi lain mungkin menambah ikon juga; PR yang digabung belakangan menggabungkan daftar nama, seperti Sesi 4 dengan `external`.
- **Keyboard layar:** `typing.svelte.ts` dan CSS-nya ada di PR ini. Bila Sesi 7 digabung lebih dulu, isian Custom-nya baru ikut terdeteksi setelah PR ini masuk, tanpa perubahan di kode Sesi 7.
- **Batas `replaceState` Safari** (catatan Sesi 3): slider Sesi 5 dan picker sesi ini sama-sama menulis hash berkali-kali selama digeser. Sebaiknya diselesaikan sekali di `design.svelte.ts`, bukan di dua sesi. [Pertanyaan 14](#perlu-keputusan-fal).

---

## Ukuran sesi

Sesi ini lebih besar dari Sesi 5, 7, dan 8: enam komponen dan tiga modul baru. Yang paling berisiko adalah picker (interaksi pointer dan keyboard dua dimensi). Ada dua cara (pertanyaan 6):

- **(a) Satu PR**, dengan picker di commit tersendiri supaya mudah ditinjau.
- **(b) Dua PR:** 6a picker sendiri (`ColorPicker.svelte`, tesnya, tanpa sambungan ke panel), lalu 6b panel Warna yang memakainya. 6a bisa ditinjau dan digabung lebih dulu, tetapi baru terlihat di Create setelah 6b. Memecah ke arah sebaliknya (panel dulu, picker menyusul) tidak kuusulkan, karena tanpa picker Latar Manual tidak bisa dipilih warnanya dan COL-03 serta COL-05 belum terpenuhi.

---

## Perlu keputusan FaL

Pilihan (a) usulanku, kecuali pertanyaan 1, yang sengaja tidak kuputuskan.

| No. | Hal | Pilihan |
| --- | --- | --- |
| 1 | **Latar saat palet terkurasi dipilih** (COL-01; PRD diam soal Latar Manual buatan pengguna) | (a) Seperti papan: memilih palet ikut memasang latarnya, Otomatis, atau Manual tersimpan untuk Fajar, Malam, dan Kelopak; Latar Manual buatan pengguna hilang. (b) Latar Manual buatan pengguna dipertahankan; palet terkurasi hanya memasang latarnya bila latar sedang Otomatis. (c) Latar tidak pernah berubah saat memilih palet; latar Manual tersimpan Fajar, Malam, dan Kelopak tidak dipasang dari panel (link tanpa `bg` tetap memakai Latar Otomatis, Lampiran B). |
| 2 | **Kapan peringatan latar tampil** (COL-05; PRD 8.4 mengaitkannya dengan Manual, pertentangan 11) | (a) Di Otomatis dan Manual, dengan jumlah warna yang digambar pola. (b) Hanya di Manual, seperti uraian 8.4 dan rincian rencana induk. Catatan untuk keduanya: di engine hanya varian terang yang bisa terlalu mirip, jadi peringatan tetap tampil walau preview sedang menampilkan Gelap saja. |
| 3 | **Teks peringatan** (belum ada di PRD) | (a) Usulan di tabel teks: judul "Latar terlalu mirip" dan kalimat "Pola bisa sulit terlihat. Ganti rona latar atau warna slot." (b) FaL menulis teksnya (dan menambahkannya ke PRD). |
| 4 | **Isian HEX yang belum sah** (COL-03 tanpa teks; Field mewajibkan pesan, pertentangan 17) | (a) Tanpa teks baru: isian diberi `aria-invalid="true"`, slot tidak berubah sampai nilainya sah, dan ketikan yang belum sah dibuang saat isian ditinggalkan. Ini melanggar Field (pesan wajib) sampai PRD memuat teksnya; laporan menyebutnya sebagai hal terbuka. (b) Pakai teks Field "Tulis 6 digit HEX, mis. #81b29a." sekarang, sebagai baris `role="alert"` berikon seperti Field, dan peringatan latar tetap tampil di bawah Latar bila keduanya berlaku; butuh persetujuanmu untuk teks di luar PRD dan untuk dua pesan di satu bagian. (c) FaL menambahkan teksnya ke PRD dulu, lalu (b). |
| 5 | **Bentuk picker** (pertentangan 2, 3, 6, 14, 15) | (a) HSV; dibuka di dalam alur di bawah penyunting; HEX di baris penyunting, bukan di picker; Latar Manual hanya kotak warna tanpa HEX seperti papan, memakai picker yang sama (sumbu kecerahan hanya sedikit berpengaruh di Latar); area sebagai satu elemen `role="slider"` dua dimensi; gradien digambar di `<svg>` dengan `stop-color` dihitung di JavaScript; kotak picker, area, dan strip rona ditambahkan ke daftar `forced-color-adjust: none`. Semua pengecualian ini butuh izinmu. (b) Seperti (a), tetapi area hanya untuk pointer (`aria-hidden`), dan keyboard memakai dua `<input type="range">` berlabel untuk saturasi dan kecerahan di bawah area, sesuai catatan Slider; panel jadi lebih tinggi. (c) Seperti (a), tetapi untuk Latar Manual picker hanya punya rona dan kepekatan, tanpa sumbu kecerahan. (d) Ruang warna OKLCH di picker (lebih rumit, dan banyak titik di luar gamut sRGB). |
| 6 | **Ukuran PR** | (a) Satu PR. (b) Picker di PR sendiri lebih dulu (6a), lalu panel (6b). |
| 7 | **Keyboard layar** (8.1) | (a) Terbuka = fokus di isian teks di bawah 1024 px. Bar aksi disembunyikan, dan selama itu tinggi halaman mengikuti `visualViewport.height` (dipasang lewat JavaScript), sehingga preview mengecil dan lembar tetap di atas keyboard. Belum bisa diuji dengan keyboard sungguhan; masuk daftar cek FaL. (b) Hanya menyembunyikan bar aksi; preview tidak diubah. |
| 8 | **Slot tak terpakai** (ENG-11) | (a) Slot redup dengan `opacity: 0.4` dan `aria-label` "Warna slot N, tidak dipakai pola ini" (teks usulan), tetap bisa dipilih dan disunting. (b) Redup saja, tanpa perubahan label. (c) Bentuk lain. |
| 9 | **Ikon `plus`** untuk tombol tambah slot | (a) Izinkan: 18 × 18, path `M9 3v12M3 9h12`, garis 2 px, ujung persegi, seperti papan dan aturan ikon. (b) Tidak; tombol memakai teks "+" (tidak kuusulkan). |
| 10 | **Nilai awal saat Latar diganti ke Manual** | (a) Latar Otomatis versi terang yang sedang tampil, sehingga preview tidak berubah sampai rona diganti. (b) Rona latar Manual terakhir dalam kunjungan ini, bila ada; selain itu (a). |
| 11 | **Ukuran dari papan yang bukan token atau ambigu** | Jarak 6 px antarsegmen Latar: (a) `--space-1` + garis 2 px, seperti Sesi 4 menulis angka di luar token; atau 8 px (`--space-2`). Lebar slot: (a) membagi lebar rata seperti papan (Field hanya menyebut "tombol 48 px"); atau persegi 48 × 48. |
| 12 | **Harmoni yang dipilih** | (a) Tidak masuk link; kembali ke Analog di setiap kunjungan. (b) Diingat selama kunjungan saja, juga setelah link lain ditempel. |
| 13 | **Kalimat bantuan belahan slot** (B3) | (a) Tidak ditampilkan; pembagian terang-gelap sudah terlihat dan disebut di FAQ atau PRD. (b) Ditampilkan dengan teks dari tabel. |
| 14 | **Batas `replaceState` Safari** | (a) Sesi ini menulis hash paling banyak sekali per frame dan mengandalkan penyelesaian bersama di `design.svelte.ts` oleh sesi yang lebih dulu sampai ke sana (Sesi 5 atau sesi tersendiri); laporan menyebutnya sebagai hal terbuka. (b) Sesi ini menambah penundaan penulisan hash di `design.svelte.ts` sekarang; berisiko bentrok dengan Sesi 5. |
| 15 | **Label EN Acak palet dan tes Sesi 4** (`create-layout.e2e.ts:256`) | (a) Label "Shuffle palette", dan locator di tes itu diberi `exact: true`; tes tetap menguji hal yang sama, hanya tidak lagi tertukar dengan tombol Acak palet. (b) Label EN tanpa kata "Shuffle", mis. "Random palette" untuk tombol dan "Palette" untuk label kelompok; tes tidak diubah. |
| 16 | **Mengetuk slot** (PRD 8.4 dan Field, pertentangan 16) | (a) Ikuti PRD: mengetuk slot memilihnya dan membuka picker; kotak picker bisa menutupnya. (b) Ikuti Field: mengetuk slot hanya memilihnya; picker dibuka dari kotak picker. |

---

## Setelah disetujui

1. Jawaban dicatat di bagian atas rencana ini.
2. Kode di branch ini, commit kecil dengan ID kebutuhan di pesannya, mis. `feat(create): palette list (COL-01)`.
3. `npm run check`, `npm run lint`, `npm test`, `npm run build`, dan Playwright Chromium lokal, lalu CI.
4. `laporan.md` dengan tangkapan layar desktop 1280 × 800 dan ponsel 390 × 844, terang dan gelap, termasuk picker terbuka, Latar Manual dengan peringatan, dan slot redup; hasil job Firefox dan WebKit; ukuran JavaScript awal Create; dan daftar cek di perangkat nyata untuk FaL (picker dengan jari, keyboard layar di Safari iOS dan Chrome Android, ke-12 palet di keempat pola, terang dan gelap).
