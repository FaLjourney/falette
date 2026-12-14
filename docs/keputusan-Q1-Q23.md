# Keputusan Q1–Q23 Falette

Satu berkas untuk seluruh pertanyaan keputusan Falette.
Terakhir diperbarui: 13 Desember 2026.

Sumber: Q1–Q11 dari PRD Falette 4 Desember 2026; Q12–Q23 dari pertanyaan
terbuka PR 29, disetujui FaL pada 13 Desember 2026. Bila PRD di repo
memuat bunyi Q1–Q11 yang lebih baru, bunyi repo yang dipakai dan berkas
ini diperbarui mengikuti repo.

Status berarti: **Diputuskan** = berlaku dan tidak dibuka lagi tanpa
keputusan baru; **Terbuka** = usulan berlaku sementara sampai tenggatnya,
keputusan final belum diambil.

## Ringkasan

| ID  | Pertanyaan                                                                                | Keputusan / usulan                                                                        | Status     |
| --- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------- |
| Q1  | Preview berupa section di Home atau halaman sendiri?                                      | Section di Home, kini bernama Pratinjau                                                   | Diputuskan |
| Q2  | Stack teknologi?                                                                          | SvelteKit 3, Svelte 5, TypeScript 6 strict, Vite 8, adapter-static, hosting statis Vercel | Diputuskan |
| Q3  | Pakai analitik?                                                                           | Tidak di MVP; bila perlu, analitik tanpa cookie                                           | Terbuka    |
| Q4  | Lisensi hasil wallpaper dan kode?                                                         | Wallpaper CC0; kode MIT                                                                   | Diputuskan |
| Q5  | Bahasa situs?                                                                             | English dan Indonesia di MVP, tujuh bahasa lain di Fase 2                                 | Diputuskan |
| Q6  | Pakai efek lapisan (grain, scanlines, light leaks)?                                       | Tidak di MVP; lapisan opsional di Fase 3                                                  | Terbuka    |
| Q7  | Domain?                                                                                   | Subdomain falette.vercel.app dulu                                                         | Diputuskan |
| Q8  | Daftar preset final?                                                                      | 14 preset Lampiran A PRD                                                                  | Diputuskan |
| Q9  | Create bergaya tombol aksen di navbar?                                                    | Ya, sebagai ajakan utama di Home; penanda aktif di Create                                 | Diputuskan |
| Q10 | 16 pola Piksel dan Glyph dirilis khusus PNG, ditunda, atau dibuang?                       | Ditunda sampai setelah Fase 3                                                             | Terbuka    |
| Q11 | Beri dithering pada PNG gradien?                                                          | Belum di MVP; diputuskan sebelum panel Ekspor dibangun                                    | Terbuka    |
| Q12 | Home tetap ada dalam English? Bagaimana pindah bahasa?                                    | Ya; dropdown bahasa tetap di navbar Home dan Create                                       | Diputuskan |
| Q13 | "Pola" tetap ada di dropdown Lainnya?                                                     | Tidak; Lainnya berisi Beranda, Pratinjau, Cara Kerja                                      | Diputuskan |
| Q14 | Navbar Create memakai "Home" atau "Beranda"?                                              | Mengikuti bahasa aktif: Beranda / Home                                                    | Diputuskan |
| Q15 | Acak di Studio mengganti seed saja, atau seed dan palet?                                  | Seed saja                                                                                 | Diputuskan |
| Q16 | Pilihan perangkat dan Salin kode SVG masuk Kontrol lanjutan? Arti Lapisan untuk Gradient? | Perangkat ya; Salin kode SVG tidak; Lapisan mengikuti skema parameter pola                | Diputuskan |
| Q17 | Link Create dari Studio membawa desain? Nama file SVG ikut EXP-05 atau prototipe?         | Membawa desain; nama file mengikuti EXP-05                                                | Diputuskan |
| Q18 | Tiga teks prototipe bentrok dengan arahan: Undo, "menyalin SVG", seed falette-1           | Arahan menang; teks diubah                                                                | Diputuskan |
| Q19 | Footer diberi baris © dan link MIT?                                                       | Ya                                                                                        | Diputuskan |
| Q20 | Parallax Pratinjau dan tilt Studio dipakai?                                               | Tilt Studio ya; parallax Pratinjau tidak                                                  | Diputuskan |
| Q21 | Bandingkan, Undo, zoom, pemberitahuan link di Create menunggu prototipe Create?           | Ya, semuanya menunggu; Home dulu                                                          | Diputuskan |
| Q22 | FAQ soal menyimpan di iPhone dihapus atau ditambah lagi?                                  | Ditambah lagi; enam pertanyaan utuh                                                       | Diputuskan |
| Q23 | Lebar minimum 390 px atau 360 px?                                                         | 360 px                                                                                    | Diputuskan |

## Q1–Q11 dari PRD

### Q1 — Preview berupa section di Home atau halaman sendiri?

Diputuskan: section di Home. Setelah amandemen design system, section
itu bernama **Pratinjau** pada tampilan Indonesia dan **Preview** pada
tampilan English, dengan satu tugas: bukti terang/gelap dari desain
yang sama lewat slider pembanding.

### Q2 — Stack teknologi?

Diputuskan: SvelteKit dengan adapter-static, semua halaman di-prerender
menjadi file statis, di-hosting di Vercel paket Hobby. Versi yang
berlaku sekarang: **SvelteKit 3, Svelte 5, TypeScript 6 mode strict,
Vite 8**, dengan Vitest untuk tes unit dan snapshot, Playwright dan axe
untuk tes browser dan aksesibilitas, serta ESLint dan Prettier. Tanpa
server, database, atau API.

### Q3 — Pakai analitik?

Terbuka. Usulan yang berlaku: tidak di MVP; bila perlu, analitik tanpa
cookie. Diputuskan paling lambat sebelum pemeriksaan rilis.

### Q4 — Lisensi hasil wallpaper dan kode?

Diputuskan: wallpaper yang dibuat pengguna berlisensi **CC0** (bebas
dipakai, termasuk komersial); kode berlisensi **MIT**, dengan berkas
LICENSE di repositori dan tautan "Lisensi MIT" di footer.

### Q5 — Bahasa situs?

Diputuskan: **English dan Bahasa Indonesia di MVP**, tujuh bahasa lain
di Fase 2, dengan cadangan English. Label menu, section, dan kontrol
mengikuti bahasa halaman aktif; nama produk tetap Falette, Studio, dan
Create. Lihat juga Q12 dan Q14.

### Q6 — Pakai efek lapisan (grain, scanlines, light leaks)?

Terbuka. Usulan yang berlaku: tidak di MVP; di Fase 3 menjadi lapisan
opsional yang ikut tersimpan di link berbagi.

### Q7 — Domain?

Diputuskan: subdomain **falette.vercel.app** dulu; domain sendiri bisa
menyusul.

### Q8 — Daftar preset final?

Diputuskan: **14 preset** di Lampiran A PRD. Create memakai ukuran layar
pengunjung secara langsung, jadi preset hanya untuk device lain. Preset
baru hanya dibuat untuk kelas ukuran baru.

### Q9 — Create bergaya tombol aksen di navbar?

Diputuskan: ya, sebagai ajakan utama. Di Home tombolnya "Mulai Create"
dan tetap tampil ringkas di ponsel. Di Create, Create adalah penanda
halaman aktif pada navbar alat yang minimal, supaya Unduh menjadi
tindakan utama di layar itu.

### Q10 — 16 pola Piksel dan Glyph dirilis khusus PNG, ditunda, atau dibuang?

Terbuka. Usulan yang berlaku: tunda sampai setelah Fase 3. Pola Glyph
tetap bisa SVG bila hurufnya disimpan sebagai path; pola Piksel butuh
jalur render canvas tersendiri karena engine dan ekspor PNG berbasis
SVG.

### Q11 — Beri dithering pada PNG gradien?

Terbuka. Usulan yang berlaku: belum di MVP. Chromium sudah memberi
dithering sendiri; diputuskan sebelum panel Ekspor dibangun, setelah
uji Safari dan Firefox.

## Q12–Q23 dari PR 29

Disetujui FaL pada 13 Desember 2026. Rincian dan alasan lengkap ada di
`Jawaban-Pertanyaan-Terbuka-Home-Falette.md`; bunyi di bawah adalah
keputusan finalnya.

### Q12 — Home tetap ada dalam English? Bagaimana pindah bahasa?

Ya. English dan Indonesia tetap lingkup MVP dengan rute per bahasa.
**Dropdown bahasa tetap ada di navbar Home dan navbar Create**, karena
tanpa itu pengunjung tidak punya jalan pindah bahasa yang terlihat.

### Q13 — "Pola" tetap ada di dropdown Lainnya?

Tidak. Dropdown Lainnya berisi **Beranda, Pratinjau, dan Cara Kerja**.
Galeri sudah menjadi tempat pola dan variasi ditemukan; dua nama untuk
satu tugas adalah pengulangan.

### Q14 — Navbar Create memakai "Home" atau "Beranda"?

Mengikuti bahasa aktif: **"Beranda"** pada tampilan Indonesia,
**"Home"** pada tampilan English. Logo Falette juga menuju Home.

### Q15 — Acak di Studio mengganti seed saja, atau seed dan palet?

**Seed saja**, sesuai PAT-04. Pola, parameter, dan palet tetap.

### Q16 — Pilihan perangkat dan Salin kode SVG masuk Kontrol lanjutan? Arti Lapisan untuk Gradient?

Pilihan perangkat **masuk** Kontrol lanjutan. Salin kode SVG **tidak**
masuk MVP Home; itu fitur Create, di Home cukup Unduh SVG. Lapisan
mengikuti skema parameter pola: untuk Gradient tampilkan parameter
aslinya dari engine repo dengan namanya sendiri, dan bila Gradient
tidak punya parameter lapisan, kontrol Lapisan tidak ditampilkan untuk
pola itu. Tidak ada slider yang tidak mengubah hasil.

### Q17 — Link Create dari Studio membawa desain? Nama file SVG ikut EXP-05 atau prototipe?

Ya, link Create membawa desain yang sedang tampil (pola, seed, palet,
latar, parameter) lewat hash; ukuran device dan mode tampilan tidak
dibawa. Nama file SVG mengikuti **EXP-05**:
`falette-{pola}-{mode}-{lebar}x{tinggi}-{seed}.svg`.

### Q18 — Tiga teks prototipe bentrok dengan arahan

Arahan dan fakta engine menang atas teks prototipe: janji **Undo**
dihapus atau ditulis ulang tanpa janji itu; **"menyalin SVG"** menjadi
**"mengunduh SVG"**; contoh seed **`falette-1`** diganti seed numerik
engine repo, misalnya `42137`, dengan bukti dua gambar identik dari
seed yang sama tetap dipakai.

### Q19 — Footer diberi baris © dan link MIT?

Ya, sesuai HOME-13: ©, tahun saat build, nama Falette, kredit pembuat,
dan tautan "Lisensi MIT", kontras minimal 4,5:1, tanpa logo atau menu
tambahan.

### Q20 — Parallax Pratinjau dan tilt Studio dipakai?

**Tilt Studio dipakai**, halus, hanya pointer presisi di desktop, mati
pada sentuh dan `prefers-reduced-motion`. **Parallax Pratinjau tidak
dipakai**; slider pembanding sudah menjadi gerak section itu.

### Q21 — Bandingkan, Undo, zoom, dan pemberitahuan link di Create menunggu prototipe Create?

Ya, semuanya menunggu prototipe Create dan rencana Create yang ditulis
ulang. **Home diselesaikan dulu**; tidak ada pertanyaan Create yang
menghalangi PR Home.

### Q22 — FAQ soal menyimpan di iPhone dihapus atau ditambah lagi?

**Ditambah lagi.** FAQ mempertahankan enam pertanyaan produk PRD,
termasuk menyimpan ke Foto di iPhone dan memasang wallpaper di Android.
Jawaban boleh dipadatkan, faktanya tidak boleh hilang.

### Q23 — Lebar minimum 390 px atau 360 px?

**360 px**, sesuai kebutuhan responsif PRD 360–2560 px tanpa scroll
horizontal. Pengujian Home minimal pada 360, 390, 768, dan 1280 px, di
kedua tema dan kedua bahasa.

## Pertanyaan yang masih terbuka

Hanya Q3, Q6, Q10, dan Q11, masing-masing dengan usulan yang berlaku
sementara dan tenggat di atas. Tidak ada pertanyaan terbuka yang
menghalangi PR fondasi atau PR Home.
