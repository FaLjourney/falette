# Sesi 2: Navbar — laporan

Sesi 2 dari [rencana Fase 1b](../rencana.md), sesuai [rencana sesi](rencana.md) yang disetujui FaL dengan jawaban atas sembilan butir. Branch `claude/exciting-cori-zei3tp`, dari main `d843fdc`, di PR #22 (draf). Main terbaru, dengan PR #21 (Sesi 3), sudah digabung ke branch ini (`fb2055c`, tanpa bentrok); lihat [Setelah Sesi 3 digabung](#setelah-sesi-3-digabung).

**Status:** kode dan tes selesai. Lokal (Chromium), sesudah main digabung, semuanya lulus: `check`, `lint`, 1.081 tes unit, `build`, dan 374 tes Playwright (termasuk tes Sesi 3). Di CI ketiga job hijau, termasuk Firefox dan WebKit, pada run terakhir ([bagian CI](#ci)). Yang tidak bisa kuuji di container ada di [Belum diuji](#belum-diuji).

**Cakupan:** NAV-01 sampai NAV-06, NAV-09, NAV-10 (sisi menulis pilihan bahasa), NAV-13 dan NAV-14 (sisi Create), THM-03, THM-05, D1 (token), U6 (`lang-404.js`), dan tautan lewati HOME-22 (butir 8). NAV-07 dan NAV-08 (P1) tidak dikerjakan.

**Tidak disentuh:** engine, pola, ekspor, link berbagi, preset, snapshot ENG-08, PRD, katalog, `docs/design-system/`, dan semua file Sesi 3 (`src/routes/[lang=lang]/create/+page.svelte`, `src/lib/components/create/`, `src/lib/patterns/index.ts`, `src/lib/palettes/`, `src/lib/presets/detect.ts`). Versi engine tetap 1.

---

## Yang berubah

| Commit | File | Isi | ID |
| --- | --- | --- | --- |
| `9335fe8`, `959c99f`, `d953a4b` | `rencana.md` | Rencana sesi, revisi setelah tinjauan, dan jawaban FaL beserta pengukuran ulang | |
| `1ea53de` | `src/app.css`, `tests/tokens.test.ts` | Token disamakan dengan `docs/design-system/tokens.json` | THM-01, THM-06, D1 |
| `7fd3827` | `src/lib/inline/lang-404.js`, `tests/inline-scripts.test.ts`, `tests/site.e2e.ts` | Urutan bahasa di 404: awalan lebih dulu daripada bahasa browser | U6 |
| `14dedfc` | `src/lib/i18n/{en,id}.json`, `index.ts`, `tests/i18n.test.ts` | Grup `navbar.*` dan `languages.*`; `pathInLanguage()` | NAV-02, NAV-09, NAV-10 |
| `b1dc1ad` | `src/lib/components/` (`Navbar`, `LanguageMenu`, `ThemeToggle`, `IconButton`, `Logo`, `Icon`, `theme.svelte.ts`, `navbar.svelte.ts`), `[lang=lang]/+layout.svelte`, `[lang=lang]/+page.svelte` | Bar lekat, panel menu, dropdown bahasa, toggle tema, tautan lewati | NAV-01 sampai NAV-06, NAV-09, NAV-10, NAV-13, NAV-14, THM-03, THM-05, HOME-22 |
| `3aa8acc` | `vite.config.ts` | `prerender.handleMissingId` berbentuk fungsi | NAV-02 |
| `3f78248` | `src/lib/assets/favicon.svg` | Favicon berupa tanda logo, dengan varian gelapnya sendiri | NAV-01 |
| `3954fb0` | `tests/navbar.e2e.ts`, `tests/language-menu.e2e.ts`, `tests/helpers/site.ts` | Tes bar, panel, tautan lewati, toggle, dan dropdown | NAV-01 sampai NAV-06, NAV-09, NAV-13, NAV-14, THM-03, THM-05 |
| `ce25760` | `tests/a11y.e2e.ts` | axe dengan panel dan daftar bahasa terbuka, di 390 dan 1280 px | NAV-05, NAV-06, NAV-09 |
| `0f81563` | `Logo.svelte` | Tanda logo mengikuti warna sistem di mode warna paksa | NAV-01, THM-06 |
| `be96945` | `LanguageMenu.svelte` | Temuan tinjauan: Tab, `lang`, cincin fokus, pilihan yang sedang aktif tersimpan | NAV-09, NAV-10, NAV-06, THM-06 |
| `324290e` | `Navbar.svelte`, `IconButton.svelte` | Temuan tinjauan: cincin panel, `aria-expanded` awal, Back dan Forward | NAV-05, NAV-06, THM-06 |
| `6f95320` | `tests/navbar.e2e.ts`, `tests/language-menu.e2e.ts` | Tes untuk temuan itu, dan tiga tes yang diperkuat | NAV-05, NAV-06, NAV-09, NAV-10, THM-03, THM-06 |
| `4f1a336` | `tests/navbar.e2e.ts` | Jarak 16 px di 900 sampai 959 px dibulatkan, karena Firefox menata teks dalam pecahan piksel | NAV-02, NAV-05 |
| `3717e8d` | `src/app.css`, `Navbar.svelte` | Tinjauan desain PR: padding sisi Home 32 px sampai 899 px (24 px hanya di 900 sampai 959 px), dan panel tanpa garis atas 1 px ([bagian Perubahan setelah rencana](#perubahan-setelah-rencana)) | NAV-05, D1 |
| `10c70f2` | `tests/navbar.e2e.ts` | Tes untuk dua perubahan itu | NAV-05, D1 |
| `fb2055c` | | Penggabungan main (PR #21, Sesi 3 dan PR #23) ke branch ini, tanpa bentrok | |
| `4d4086c` | `vite.config.ts` | `main` dihapus dari `pendingIds` jalur Create | NAV-02, HOME-22 |
| `8690174` | `tests/navbar.e2e.ts`, `tests/language-menu.e2e.ts` | Tiga tes mengikuti hash yang kini ditulis Create, dan tes tautan lewati di Create | NAV-05, NAV-09, NAV-10, HOME-22, SHR-01 |
| Commit laporan | `laporan.md`, `*.png` | Laporan ini dan tangkapan layar | |

---

## Cara kerja

**Bar (NAV-01, NAV-04).** `Navbar.svelte` dipasang di `[lang=lang]/+layout.svelte`, jadi satu bar untuk Home dan Create. Bar `position: sticky; top: 0; z-index: 5`, berlatar `color-bg`, dengan garis bawah 4 px. Tinggi dan padding sisi lewat dua konstanta tata letak di `app.css`, `--navbar-height` dan `--navbar-pad`, yang bukan token design system:

| Halaman | Lebar | Tinggi | Padding sisi | Isi paling lebar |
| --- | --- | --- | --- | --- |
| Home | semua | 72 px | 16 px di bawah 380 px, 32 px di 380 sampai 899 px, 24 px di 900 sampai 959 px, 32 px mulai 960 px | 1200 px |
| Create | di bawah 1024 px | 56 px | 16 px | 1440 px |
| Create | mulai 1024 px | 72 px | 32 px | 1440 px |

Isi bar selalu satu baris. Logo memakai `margin-right: auto`, dan semua kontrol `flex: none`.

**Panel menu (NAV-05).** Di bawah 900 px empat tautan dan dropdown bahasa ada di dalam `popover="auto"` yang dibuka `popovertarget`. Panel `position: fixed` tepat di bawah bar, menimpa halaman tanpa menggesernya. Ia ditutup oleh Esc dan ketukan di luar (bawaan popover), dan oleh kode: sesudah navigasi bertipe `link` atau `popstate` yang bukan `shallow`, oleh klik pada tautan hash di halaman yang sama (karena `afterNavigate` tidak dipanggil untuk itu), dan bila jendela melebar melewati 900 px. Tanpa JavaScript panel tetap terbuka dan tertutup lewat `popovertarget`.

**Dropdown bahasa (NAV-09, NAV-10).** Tombol dengan `aria-haspopup="listbox"` dan daftar `role="listbox"` berisi `role="option"`, bukan `<select>`. Panah, Home, End, Enter, Spasi, Esc, dan Tab bekerja seperti spesifikasi design system. Memilih bahasa menyimpan `falette:lang` lalu `goto()` ke path yang sama di bahasa itu, dengan query dan hash dibaca dari `location` (bukan `page.url`, yang tidak mengikuti `history.replaceState`), `reset: false` supaya gulir dan fokus tetap.

**Toggle tema (NAV-03, THM-03, THM-05).** `aria-label` tetap, `aria-pressed` mengikuti `data-theme` (diamati dengan `MutationObserver`, jadi ikut berubah saat setelan sistem berubah sebelum ada pilihan tersimpan). Setiap klik membalik tema dan menyimpan `falette:theme` dalam `try/catch`. Kedua atribut tidak ada di HTML prerender.

**Create di bar (NAV-13, NAV-14).** Di Home, Create adalah tombol pop di bar dengan tempat yang selalu ada; `navbar.createHidden` (di `navbar.svelte.ts`, hanya untuk dibaca) menyembunyikannya dengan `visibility: hidden`, jadi keluar dari urutan Tab tanpa menggeser tautan lain. Pengikatannya ke posisi tombol hero dikerjakan Sesi 11. Di Create, Create adalah tautan halaman aktif (`aria-current="page"`), butir pertama panel di bawah 900 px, dan tautan sebaris mulai 900 px.

**Tautan lewati (HOME-22).** `<a class="skip" href="#main">` adalah elemen pertama di Tab; `<main id="main" tabindex="-1">` ada di Home dan, sejak Sesi 3 digabung, di Create (`<main id="main" tabindex="-1">` milik halaman Create). Di keduanya Enter memindahkan fokus ke `<main>`; di Create alamat sempat menjadi `#main`, lalu Create menulis kembali hash desainnya dan fokus tetap di `<main>`.

**Build dan `handleMissingId`.** SvelteKit menggagalkan build bila halaman prerender menautkan `#id` yang tidak ada. Empat section Home belum dibuat, jadi `vite.config.ts` memuat daftar `pendingIds` per jalur dan fungsi yang melempar error untuk id lain. Hasil `npm run build` sekarang: 8 peringatan, dan hanya itu.

| Jalur | Id yang masih boleh hilang | Dihapus oleh |
| --- | --- | --- |
| `/en/`, `/id/` | `preview`, `patterns`, `features`, `faq` | Sesi 11 sampai 12, yang menambah tiap section |

Pemeriksaan negatif, dijalankan sekali pada perubahan sementara yang lalu dikembalikan (`git status` bersih sesudahnya):

| Perubahan sementara | Hasil build |
| --- | --- |
| Tautan section menunjuk `#previewx` | Gagal: `No element with id="previewx" on /en/` |
| Tautan Create di panel menunjuk `/en/create/#preview` | Gagal: `No element with id="preview" on /en/create/` |
| `id="main"` dihapus dari `<main>` Home | Gagal: `No element with id="main" on /en/` |

Setelah Sesi 3 digabung, `main` di dua jalur Create sudah dihapus dari daftar (`4d4086c`), dan pemeriksaan negatif keempat dijalankan dengan cara yang sama: `id="main"` dihapus dari `<main>` Create gagal membangun dengan `No element with id="main" on /en/create/`.

Bentuk fungsi bisa dipakai di SvelteKit 3.0.1, jadi tidak perlu jatuh ke `'warn'`.

**D1 (token).** `src/app.css` sekarang sama dengan `tokens.json` di nilai terang dan gelap. `tests/tokens.test.ts` memeriksa itu, bahwa `app.css` tidak punya token yang tidak ada di design system, dan pasangan kontras yang dipakai (4,5 untuk teks, 3 untuk tepi kontrol dan cincin fokus). Tambahan di luar `tokens.json`: kelas `.type-label`, `.type-control`, `.type-display-s`, konstanta `--navbar-height` dan `--navbar-pad`, reset `box-sizing`, dan aturan `a` hanya untuk tautan di dalam teks.

**U6.** `lang-404.js`: bahasa tersimpan menang atas awalan, awalan menang atas bahasa browser, awalan tak dikenal jatuh ke bahasa browser, dan English jadi cadangan.

---

## Hasil uji

| Perintah | Hasil |
| --- | --- |
| `npm run check` | 0 error, 0 peringatan (458 file) |
| `npm run lint` | Bersih |
| `npm run test:unit` | 1.081 tes di 32 file lulus (sesudah main digabung). Snapshot ENG-08 tidak berubah. |
| `npm run build` | Berhasil, 7 halaman, 8 peringatan `handleMissingId` (tabel di atas) |
| Playwright, Chromium (lokal) | 374 tes lulus |

Tes unit di file yang kuubah: `tokens.test.ts` 142, `i18n.test.ts` 15, `inline-scripts.test.ts` 14.

Tes Playwright:

| File | Jumlah | Isi |
| --- | --- | --- |
| `tests/navbar.e2e.ts` | 66 | Bar, urutan Tab, tautan, jarak, lebar dan tinggi di banyak titik henti, tautan lewati, panel (buka, tutup, posisi, reset gaya popover, tanpa JavaScript), toggle tema, keadaan tersembunyi Create, fokus, mode warna paksa, HTML prerender |
| `tests/language-menu.e2e.ts` | 37 | Dropdown di bar 1280 px dan di panel 390 px: papan ketik, ganti bahasa, query dan hash, lebar tombol, `lang` pada nama, penyimpanan, urutan Tab, kontras cincin fokus, daftar di atas isi halaman |
| `tests/a11y.e2e.ts` | 30 | axe WCAG 2.2 AA; 16 kasus baru, termasuk panel dan daftar bahasa terbuka di 390 dan 1280 px |
| `tests/site.e2e.ts` | 38 | Dua lebih banyak daripada Sesi 1 (36); isi yang berubah: urutan bahasa di 404 (U6) |
| `tests/create-state.e2e.ts` | 166 | Milik Sesi 3 |
| Lainnya (`budget`, `home`, `export/*`) | 37 | Tidak berubah |

Semua tes halaman situs gagal bila browser mencatat pelanggaran CSP (`tests/helpers/site.ts`). File itu juga punya `open(page, path)`, yang menunggu hidrasi: tanpa itu klik datang sebelum handler terpasang, dan Svelte menghapus atribut yang dipasang tangan saat hidrasi.

**Pengukuran**

| Hal | Hasil |
| --- | --- |
| JS awal `/en/` | 44.753 B gzip (batas 100 KB; Sesi 1: 37.717 B) |
| JS awal `/en/create/` | 56.797 B gzip (batas 200 KB; Sesi 1: 37.720 B; sisanya kode Create dari Sesi 3) |
| Dependensi baru | Tidak ada |

Pengukuran lebar di [rencana](rencana.md#hasil-pengukuran) (W1 sampai W9, P1 sampai P10, K1 sampai K12) tidak diulang di sini.

### Tinjauan independen

Sebelum laporan ini, perubahan diperiksa oleh satu workflow tinjauan berlawanan: pemeriksa per dimensi mencari masalah, lalu penyanggah independen mencoba membantah tiap temuan. Hasilnya 14 temuan bertahan dan 4 gugur. Dua dari 14 itu kembar (nomor 7 dengan 1, nomor 9 dengan 3), jadi ada 12 perkara.

| Nomor | Temuan | Tindakan | Commit |
| --- | --- | --- | --- |
| 1, 7 | Tema gelap: cincin fokus di pilihan bahasa yang aktif berkontras 1,64:1 di atas isi putih (di bawah 3:1, THM-06) | Diperbaiki: cincin memakai `color-on-accent`. Tes: kontras ≥ 3:1 di kedua tema | `be96945`, `6f95320` |
| 2 | Mode warna paksa: `outline` penanda tombol tertekan dan pilihan aktif menimpa cincin fokus, jadi fokus tak terlihat | Diperbaiki: cincin fokus di luar tepi, penanda di dalam. Tes: gaya terhitung dengan Tab di dua lebar | `be96945`, `324290e`, `6f95320` |
| 3, 9 | Di bawah 900 px Shift+Tab dari pilihan yang terbuka loncat keluar panel, melewati tombol Bahasa | Diperbaiki: Tab memindahkan fokus ke tombol dulu. Tes: dari pilihan terbuka sama dengan dari tombol tertutup, ke dua arah, di kedua ukuran | `be96945`, `6f95320` |
| 4 | Separuh "daftar di atas halaman" tidak bisa gagal | Penyebabnya lebih dalam: `z-index: 6` pada daftar tidak berpengaruh, karena yang menang adalah konteks susun bar (`z-index: 5`). Deklarasi itu kubuang. Tes sekarang menaruh elemen berposisi dan bertumpuk di bawah pilihan, dan gagal bila `z-index` bar dihapus | `be96945`, `324290e`, `6f95320` |
| 5 | Cincin tautan pertama di panel terpotong jadi 2 px (panel menggulir) | Diperbaiki: offset 1 px di panel sempit, cukup dengan padding atas 4 px. Tes: ruang di atas tautan ≥ offset + tebal cincin | `324290e`, `6f95320` |
| 6 | Piksel mentah untuk jarak yang punya token | Diperbaiki. Pengecualian yang kusengaja: jarak 10 px tanda ke nama di logo (dari design system, tanpa token) dan garis bawah 2 px | `be96945`, `324290e` |
| 8 | Nama bahasa tanpa atribut `lang` (WCAG 3.1.2) | Diperbaiki: `lang` pada tiap pilihan dan pada nama yang aktif | `be96945`, `6f95320` |
| 10 | `aria-expanded` jadi `"false"` saat hidrasi walau panel sudah dibuka sebelumnya | Diperbaiki: nilai awal dari `:popover-open`. Tes: skrip ditahan, tombol ditekan, skrip dilepas | `324290e`, `6f95320` |
| 11 | Back dan Forward meninggalkan panel terbuka di halaman berikutnya | Diperbaiki: `popstate` ikut menutup. Tes: Home ke Create, buka menu, Back, Forward | `324290e`, `6f95320` |
| 12 | Tes penyimpanan terblokir lulus tanpa `try/catch` | Diperkuat: tes gagal bila ada `pageerror` | `6f95320` |
| 13 | Tes logo di mode warna paksa: huruf F tak bisa gagal | Diperkuat: tema situs terang di atas skema sistem gelap | `6f95320` |
| 14 | Tes mengunci perilaku yang tak pernah diputuskan: memilih bahasa yang sedang tampil tidak menyimpan | **Keputusan butuh FaL**, lihat [Penyimpangan dan catatan](#penyimpangan-dan-catatan) | `be96945`, `6f95320` |

Tiga tes yang diperkuat dan tes baru kuuji dengan mutasi: kode `src/` dikembalikan sementara ke sebelum perbaikan, dan 13 dari 14 tes baru gagal (yang lulus: kontras cincin di tema terang, yang memang tidak bermasalah). Lalu tiga mutasi terpisah: tanpa aturan `.letter` di Logo, tanpa `try/catch` di `toggleTheme`, dan tanpa `z-index` bar; masing-masing membuat tesnya gagal. Semuanya dikembalikan.

Empat temuan gugur:

| Temuan | Alasan gugur |
| --- | --- |
| `html` tanpa `scroll-padding-top`, jadi bar lekat bisa menutup fokus (WCAG 2.4.11) | Belum ada yang menggulir di build ini, dan rencana sudah memutuskan memakai `scroll-margin-top` per section seperti PRD HOME-15 dan implementation.md. Dua-duanya sekaligus membuat tautan jangkar mendarat dua kali setinggi bar. Perlu dicek lagi setelah Home punya section (Sesi 11 sampai 12) |
| Dua asersi di dropdown tak bisa gagal di varian panel 390 px | Tes yang sama juga jalan di varian bar 1280 px dan gagal di sana |
| Locator `getByRole('link', { name: 'Preview' })` jadi ambigu saat hero datang | Mekanismenya benar tetapi belum ada kegagalan; lihat catatan untuk Sesi 11 |
| Tidak ada tes untuk hash yang ditulis lewat `goto(shallow)` | Jalur kodenya sama dengan `history.replaceState`, yang ada tesnya; tes Sesi 3 yang menulis hash |

---

## CI

| Run | Commit | `verify` (check, lint, unit, build) | `e2e-chromium` | `e2e-firefox-webkit` (informasi) |
| --- | --- | --- | --- | --- |
| 1 | `6f95320` | Lulus | Lulus | Gagal: 409 lulus, 1 gagal (Firefox), 2 dilewati (8,3 menit) |
| 2 | `3782235` (kode sama dengan `4f1a336`) | Lulus | Lulus | **Lulus: 410 lulus, 2 dilewati (9,5 menit)** |
| 3 | `3aad910` (kode sama dengan `10c70f2`) | Lulus | Lulus | **Lulus: 410 lulus, 2 dilewati (8,3 menit)** |
| 4 | `c0cca24` (kode sama dengan `8690174`, sesudah main digabung) | Lulus | Lulus: 374 tes (2,3 menit) | **Lulus: 746 tes lulus, 2 dilewati (10,1 menit)** |

Run 1 adalah run terakhir sebelum perbaikan di bawah. Run-run sebelumnya di branch ini dibatalkan oleh push berikutnya, jadi tidak kucatat. Commit laporan yang menulis tabel ini sendiri akan menjalankan run baru tanpa perubahan kode, dan hasilnya tidak kucatat.

**Kegagalan Firefox (run 1).** Hanya satu tes, dan WebKit lulus semuanya: `tests/navbar.e2e.ts` › "the bar from 900 to 959 px › is tighter: 16 px between the links", di Home. Jarak antartautan yang seharusnya 16 px terbaca 15,999985 sampai 16,000031 px, karena Firefox menata teks dalam pecahan piksel. Itu bukan cacat tampilan; tesnya terlalu ketat. Tes jarak 1280 px sudah membulatkan ke dua desimal, dan tes ini sekarang melakukan hal yang sama (commit `4f1a336`, lulus lokal di Chromium; keduanya masih menegaskan 16 px persis setelah pembulatan, jadi jarak yang benar-benar salah tetap gagal). Dua tes yang dilewati adalah pemeriksaan pohon aksesibilitas lewat CDP, yang memang hanya jalan di Chromium.

Run 2 menjalankan perbaikan itu: ketiga job hijau, termasuk Firefox dan WebKit (410 tes lulus, dua yang dilewati tetap pemeriksaan CDP). Run 3 menjalankan perubahan setelah tinjauan desain ([Perubahan setelah rencana](#perubahan-setelah-rencana)) dan hasilnya sama. Run 4 menjalankan branch sesudah main (dengan Sesi 3) digabung, dengan tiga tes yang disesuaikan ([Setelah Sesi 3 digabung](#setelah-sesi-3-digabung)): ketiga job hijau, jumlah tesnya jauh lebih banyak karena tes Sesi 3 ikut.

---

## Tangkapan layar

Chromium 1280 × 360 dan 800 × 360 (bagian atas) serta 390 × 844 (ponsel), skala 2, dari `build/` komit `10c70f2`. Isi halaman masih kerangka dari Sesi 1; yang dilihat bar dan panelnya.

| File | Isi |
| --- | --- |
| `home-desktop-light.png` | Home, tema terang, bar desktop |
| `home-desktop-dark-bahasa.png` | Home, tema gelap, daftar bahasa terbuka (pilihan aktif berisi putih) |
| `home-tablet-light.png` | Home di 800 px: bar sempit dengan padding sisi 32 px |
| `home-ponsel-light.png` | Home di ponsel, panel tertutup |
| `home-ponsel-panel-light.png` | Home di ponsel, panel terbuka |
| `home-ponsel-panel-dark-bahasa.png` | `/id/` di ponsel, tema gelap, panel dan daftar bahasa terbuka |
| `create-desktop-light.png` | Create, tema terang: Create sebagai tautan aktif bergaris bawah |
| `create-ponsel-panel-dark.png` | Create di ponsel, tema gelap, panel terbuka: Create sebagai butir pertama |

![Home desktop, tema terang](home-desktop-light.png)

![Home desktop, tema gelap, daftar bahasa terbuka](home-desktop-dark-bahasa.png)

![Home 800 px, padding sisi 32 px](home-tablet-light.png)

![Home ponsel, panel terbuka](home-ponsel-panel-light.png)

![Home ponsel, tema gelap, panel dan daftar bahasa terbuka](home-ponsel-panel-dark-bahasa.png)

![Create desktop, tema terang](create-desktop-light.png)

![Create ponsel, tema gelap, panel terbuka](create-ponsel-panel-dark.png)

---

## Keputusan FaL

Jawaban FaL atas butir persetujuan rencana, dicatat sebagai keputusannya:

| Butir | Keputusan | Wujud di kode |
| --- | --- | --- |
| 2 | Label tombol Create di navbar 12 px (0,75rem, gaya `label`), bukan 14 px; nama logo ber-`letter-spacing` −0,02em; ukuran 14 px hanya untuk tombol pop di hero, section, dan bar aksi Create; padding sisi 16 px hanya di bawah 380 px, dan mulai 380 px tetap 32 px (diukur ulang, muat di 380 px dengan sisa 9,63 px, jadi batasnya tidak diubah) | `Navbar.svelte` `.create`, `Logo.svelte`, `--navbar-pad` |
| 4 | Tinggi bar 72 px di Home pada semua lebar, dan di Create mulai 1024 px; di Create di bawah 1024 px 56 px dengan padding sisi 16 px; nilainya lewat `--navbar-height` dan `--navbar-pad` | `app.css`, `[data-page='create']` di layout |

Keduanya belum tertulis di design system saat rencana dibuat. Sekarang sudah: main memuatnya lewat PR #23 (commit `764831a`, "navbar sizes in the design system copy"), dan isinya cocok dengan yang kubangun (tinggi, padding sisi, lebar isi 1200 dan 1440 px, jarak tautan, tombol Create 44 px dengan label 0,75rem, nama logo −0,02em). Branch ini belum memuat PR #23; perubahannya hanya dokumen, jadi tidak bentrok dengan file di sini.

### Keputusan turunan

Tidak diatur jawaban FaL, PRD, maupun design system, jadi kutetapkan dari jawaban di atas. Tiap butir kecil dan bisa dibalik; alasan lengkapnya di [rencana](rencana.md#keputusan-turunan).

| Butir | Keputusan |
| --- | --- |
| a | Lebar isi bar dihitung seperti section: `max-width` 1200 px (Home) dan 1440 px (Create) pada kotak `border-box` |
| b | Di bar 56 px (Create di bawah 1024 px) cincin fokus kontrol berjarak 1 px, bukan 2 px, supaya 3 + 1 = 4 px muat di udara 4 px |
| c | Jarak antartautan 16 px di 900 sampai 959 px berlaku di Home dan Create |
| d | `main` diloloskan `handleMissingId` hanya di dua jalur Create. **Dicabut** setelah Sesi 3 menambah `id="main"` |
| e | Semua kontrol di bar `flex: none`, supaya target sentuh 44 px tidak menciut |
| f | Create di 900 sampai 1023 px: tautan sebaris, tanpa tombol menu, bar 56 px dengan padding 16 px |
| g | Batas 380 px tidak diubah walau dengan scrollbar klasik Home meluap 380 sampai 385 px (15 px) dan 380 sampai 387 px (17 px), paling banyak 5,38 dan 7,38 px; yang tergerus hanya padding kanan. Ini pengamatan, bukan perubahan |

---

## Perubahan setelah rencana

Hasil tinjauan desain PR #22 oleh FaL: sesuai desain, dengan satu perbaikan wajib dan satu opsional. Keduanya sudah dikerjakan.

| # | Perubahan | Alasan |
| --- | --- | --- |
| 1 | `--navbar-pad` Home: 32 px sampai 899 px, 24 px hanya di 900 sampai 959 px (sebelumnya 24 px di 768 sampai 959 px) | Design system (README, bagian Navbar, di main sejak PR #23): "24 px di lebar 900 sampai 959 px". Tier itu ada karena di 900 sampai 959 px bar berisi deretan tautan yang nyaris tidak muat (sisa 2,59 px dengan 32 px, W1); di 768 sampai 899 px bar sempit punya ruang berlebih. Padding yang sama dipakai panel menu, jadi teks panel tetap sejajar dengan logo. Create tidak berubah: 16 px di bawah 1024 px |
| 2 (opsional) | Panel menu tidak lagi punya `border-top: 1px` | Bar sudah punya garis bawah 4 px; garis 1 px panel di bawahnya membuat garis di antara bar dan panel terlihat 5 px. Sekarang tetap 4 px. Cincin fokus tautan pertama masih muat: padding atas panel 4 px dan offset 1 px di panel sempit |

Perubahan 1 meluruskan kekeliruanku, bukan perbedaan tafsir. Rencana tidak konsisten dengan dirinya sendiri: tabel butir 3, yang disetujui FaL, menyebut padding 24 px "di 900 sampai 959 px", sedangkan bagian D1 (`--navbar-pad`) dan bagian "Tinggi, padding sisi, dan lebar bar" menulis "768 sampai 959 px". Aku mengikuti baris yang kedua dan menulis tesnya dari baris itu juga, dan tidak menyebut pertentangan itu di laporan sebagaimana aturan AGENTS.md mewajibkan. Rencana tidak kuubah (rencana yang disetujui tetap sebagaimana adanya); laporan ini yang mencatat perubahannya. Pada Create tidak ada tier 24 px.

Tes yang berubah: padding Home di 768, 899, dan 900 px (32, 32, 24 px), dan `border-top-width` panel `0px`. Keduanya gagal di CSS sebelumnya dan lulus sekarang. Tangkapan layar panel (tiga berkas) diambil ulang, dan `home-tablet-light.png` ditambahkan untuk lebar 800 px. Seluruh 206 tes Playwright lulus lagi di Chromium.

---

## Setelah Sesi 3 digabung

PR #21 (Sesi 3) digabung ke main setelah laporan ini pertama ditulis, dan CI PR #22 pada gabungannya merah: `e2e-chromium` gagal di tiga tes, karena Create sekarang menulis hash desain lengkap setelah dimuat (SHR-01). FaL meminta main digabung ke branch ini, ketiga tes disesuaikan tanpa melemahkan maksudnya (FaL mengizinkan perubahan tes ini), `'main'` dihapus dari `pendingIds`, dan tautan lewati di Create diuji. Penggabungannya bersih (`fb2055c`); ketiga tes itu gagal di build gabungan lokal persis seperti di CI.

| Tes | Yang gagal | Perubahan | Maksud yang dipertahankan |
| --- | --- | --- | --- |
| `language-menu.e2e.ts`, "a hash written with history.replaceState travels along" (bar dan panel) | Alamat akhir kini hash desain lengkap, bukan `#v=2&p=hills` | Mulai dari hash lengkap (`DESIGN`, tulisan Create sendiri). Lalu `history.replaceState` menulis desain yang sama dengan seed lain (`s=4242`), yang tidak diketahui Create maupun `page.url`. Setelah ganti bahasa alamat harus `/id/create/#…s=4242`, dan tetap begitu dua frame kemudian | Hash yang ditulis lewat `replaceState` ikut terbawa dan desain di dalamnya tidak berubah. Tesnya jadi lebih kuat: Create tidak bisa menulis ulang hash yang sama tanpa seed itu |
| `language-menu.e2e.ts`, "keeps the query, the hash, and the page" (bar dan panel) | Lulus di CI, jadi **bukan salah satu dari tiga yang gagal**; kuubah juga atas inisiatifku. Hash yang diketik (`#v=1&p=waves`) belum lengkap, dan tes membacanya sekali lalu mengharapkan alamat itu setelah ganti bahasa; bila Create melengkapinya di antara pembacaan dan klik, alamat yang diharapkan tak pernah tercapai. Itu kesimpulan dari kode, tidak kubuktikan dengan kegagalan | Mulai dari hash lengkap, dan menunggu Create menetap sebelum membaca | Query, hash, dan halaman terbawa tanpa memuat ulang |
| `navbar.e2e.ts`, "Back and Forward close it" | Alamat Create kini berakhiran hash, bukan `/en/create/` | Alamat Create dicocokkan dengan `/en/create/(#.*)?$`; sisanya sama | Panel tertutup setelah Back dan Forward |

Satu catatan jujur tentang tes kedua: hash yang dibuang dari alamat saat ganti bahasa kini ditulis kembali oleh Create dari desain di memorinya, jadi tes itu sendiri tidak lagi bisa membuktikan bahwa hash ikut terbawa (uji mutasi: dengan `location.hash` dibuang dari `choose()`, tes itu lulus). Yang membuktikannya adalah tes `replaceState` di atas, yang memakai desain yang tidak diketahui Create (mutasi yang sama menggagalkannya, dan mutasi yang membaca hash dari `page.url` juga). Tes kedua tetap menjaga query, halaman, tanpa muat ulang, bahasa, dan penyimpanan.

Uji mutasi lain: dengan `popstate` dicabut dari `afterNavigate`, tes Back and Forward gagal. Tes yang diubah dijalankan 12 kali berturut-turut (96 lari, `--repeat-each=12`) tanpa kegagalan.

**`pendingIds`.** `'main'` untuk `/en/create/` dan `/id/create/` dihapus (`4d4086c`); hanya empat id section Home yang tersisa, sehingga build menghasilkan 8 peringatan, bukan 10. Tanpa `id="main"` pada `<main>` Create, build gagal lagi (pemeriksaan negatif di atas).

**Tautan lewati di Create** kini teruji, di desktop 1280 px dan ponsel 390 px: Tab pertama memfokuskan tautan lewati (terlihat), Enter memfokuskan `<main id="main">`, dan hash desain yang ditulis Create kembali ke alamat sesudahnya (tautan menjadikan alamat `#main`; Create mengenalinya sebagai bukan desain dan menulis kembali hash miliknya), sementara fokus tetap di `<main>`.

---

## Penyimpangan dan catatan

**Disetujui FaL (tinjauan desain PR): memilih bahasa yang sedang tampil tetap disimpan.** NAV-10 menyebut pilihan disimpan di `localStorage`, tanpa pengecualian. Versi sebelumnya langsung keluar bila yang dipilih sama dengan bahasa halaman. Akibatnya: pengunjung berbahasa browser Indonesia yang membuka tautan `/en/create/…` lalu sengaja memilih English tidak menyimpan apa-apa, dan kunjungan berikutnya ke `/` atau `/create/` kembali ke `/id/`. Sekarang pilihan itu disimpan (halaman tidak berpindah), dan tes menegaskannya.

**Disetujui FaL (tinjauan desain PR): Back dan Forward menutup panel** (`popstate`) tidak ada di NAV-05, yang menyebut ketukan tautan, ketukan di luar, dan Esc. Kutambahkan karena panel yang tertinggal di atas halaman lain jelas salah, dan hanya itu yang berubah. `goto` (ganti bahasa) dan navigasi `shallow` (Create menulis hash) tetap tidak menutup panel, sesuai rencana.

**Ruang cincin di panel:** padding atas panel 4 px berasal dari kanvas dan tidak kuubah; cincin tautan pertama muat tepat karena offset di panel sempit 1 px. Di 900 px ke atas panel adalah baris di bar dan mewarisi offset bar (2 px di bar 72 px, 1 px di bar 56 px).

**Fokus saat jendela melebar.** Bila panel terbuka dan fokus ada di dalamnya, lalu jendela melebar melewati 900 px, panel ditutup dan fokus jatuh ke `<body>` (terukur, P8). Keadaan langka, kuterima.

**Tanpa JavaScript** toggle tema dan dropdown bahasa tidak berfungsi; tautan section dan panel tetap berfungsi, dan bahasa lain tetap ditemukan lewat `hreflang`. Create sendiri butuh JavaScript, jadi tidak kuperbaiki.

**Tes yang menunggu orang lain:**

- Pengikatan `navbar.createHidden` ke posisi tombol hero: Sesi 11. Yang teruji di sini hanya atribut `data-create-hidden` yang dipasang tangan.

---

## Catatan untuk sesi lain

**Sesi 3 (Create)** sudah digabung; catatan yang kutulis untuknya sudah terpenuhi atau tidak terjadi:

- Bentrok `en.json`, `id.json`, dan `tests/site.e2e.ts` tidak terjadi: penggabungan main ke branch ini bersih.
- `'main'` sudah dihapus dari `pendingIds`, dan tautan lewati di Create teruji ([bagian di bawah](#setelah-sesi-3-digabung)).
- Yang masih berlaku bagi pekerjaan Create berikutnya: halaman Create dipakai ulang saat bahasa berganti, `page.url` tidak mengikuti `history.replaceState`, dan tinggi panggung memakai `--navbar-height` (56 px di bawah 1024 px, 72 px mulai 1024 px).

**Sesi 11 sampai 12 (Home).**

- Tiap section yang ditambah: hapus id-nya dari `pendingIds['/en/']` dan `['/id/']`; build gagal bila ada tautan ke id yang hilang.
- Tambahkan `scroll-margin-top: var(--navbar-height)` pada tiap section (HOME-15). Bar tidak memakai `scroll-padding-top`.
- Tes yang memakai `getByRole('link', { name: 'Preview' })` tanpa batas akan ambigu begitu hero punya tautan dengan nama yang sama; batasi ke `nav` atau panel.
- Ikat `navbar.createHidden` ke posisi tombol hero (NAV-13); tempat tombol dan keluarnya dari urutan Tab sudah teruji dengan atribut yang dipasang tangan.

---

## Belum diuji

- **Firefox dan WebKit** di container ini: hanya Chromium. Job CI `e2e-firefox-webkit` menjalankan semua tes dan lulus di run 2 ([bagian CI](#ci)), termasuk urutan Tab ke popover (P9) dan `aria-expanded`, yang diperiksa lewat atribut DOM. Pemeriksaan pohon aksesibilitas lewat CDP (`Accessibility.getFullAXTree`) hanya jalan di Chromium dan dilewati di browser lain dengan `test.skip`, jadi nilai `expanded` yang dilaporkan ke teknologi bantu di Firefox dan WebKit belum terbukti.
- **Safari dan Chrome di ponsel asli**, termasuk popover di top layer, tombol menu, dan scrollbar overlay (Sesi 13).
- **Gerak dikurangi** pada tombol yang ditekan: diperiksa lewat gaya terhitung, bukan tekanan nyata.
- **Mode warna paksa:** diemulasi Chromium (`forcedColors: 'active'`), bukan Windows High Contrast sungguhan.
- **Link Preview Vercel:** tidak bisa kuakses dari container (proxy memblokir `*.vercel.app`). Hasil cek di sana baru kucatat bila FaL menempelkan keluaran `curl` atau tangkapan layar. Daftar cek ada di [rencana](rencana.md#yang-bisa-fal-cek).
