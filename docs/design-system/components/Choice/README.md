Pilihan satu-dari-beberapa dalam tiga bentuk: segmen, chip, dan baris daftar.

- **Segmen**: 2–3 pilihan setara dalam satu baris, mis. Terang / Gelap / Berdampingan, PNG / SVG / Kode SVG, Terang / Gelap / Keduanya, Rapi / Ringkas. Semua bertepi 2 px `color-border-strong`; yang aktif berisi `color-accent` dengan label `color-on-accent`.
- **Chip**: kategori dalam satu baris yang berbagi lebar, mis. Ponsel, Tablet, Laptop, Desktop, Custom. Bersudut siku seperti segmen, dengan pewarnaan yang sama; padding sisi 4 px dan jarak 4 px supaya kelimanya muat sebaris di panel 380 px.
- **Baris daftar**: pilihan dengan nama dan keterangan, mis. preset perangkat. Saat diam bertepi 2 px `color-border-strong`; yang aktif berlatar `color-selected` dengan tepi 4 px `color-border-strong` (tepi 2 px ditambah cincin dalam 2 px).

Aturannya: tipis saat diam, tebal saat dipilih. Tinggi minimal 44 px (baris daftar 48 px). Setiap pilihan adalah `<button role="radio">` dengan `aria-checked` di dalam `role="radiogroup"`, label gaya `control`; tombol yang berdiri sendiri, mis. Layar ini, tetap memakai `aria-pressed`.

Hover memberi latar `color-surface-sunken` pada pilihan yang belum terpilih, tanpa garis bawah (keputusan FaL, 5 Desember 2026); pilihan terpilih tidak berubah saat disorot. Tekan menggeser pilihan 2 px dan fokus memberi focus ring.

Tiap kelompok pilihan tunggal adalah `role="radiogroup"` bernama, lewat `aria-labelledby` ke keterangannya (Format, Varian, Latar) atau `aria-label` berisi judul barisnya; kelompok preset dinamai "Perangkat, " diikuti kategorinya. Satu kelompok hanya satu pemberhentian Tab (pilihan yang aktif); tombol panah, Home, dan End memindahkan fokus sekaligus memilih, sesuai pola radio. Deretan slot warna, yang juga memuat tombol tambah, adalah `role="toolbar"` berisi tombol `aria-pressed`. Tepi digambar dengan `border`, bukan `box-shadow`, supaya tetap terlihat di mode warna paksa (forced colors); di mode itu pilihan terpilih diberi `outline` 3 px `Highlight`.

Yang kamu sediakan: daftar pilihan, pilihan aktif, dan untuk baris daftar keterangan di kanan (mis. "1320 × 2868") berukuran 0.8125rem dengan `tabular-nums`.

Pakai segmen hanya bila semua label muat dalam satu baris di lebar 320 px; selebihnya pakai chip atau baris daftar. Jangan membedakan pilihan aktif dengan warna teks saja, dan jangan memberi bayangan keras pada pilihan; bayangan hanya milik tombol pop, ubin Patterns di Home, bingkai pembanding, dan bingkai preview wallpaper.
