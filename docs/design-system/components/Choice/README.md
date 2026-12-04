Pilihan satu-dari-beberapa dalam tiga bentuk: segmen, chip, dan baris daftar.

- **Segmen**: 2–3 pilihan setara dalam satu baris, mis. Terang / Gelap / Berdampingan, PNG / SVG / Kode SVG. Semua bertepi 2 px `color-border-strong`; yang aktif berisi `color-accent` dengan label `color-on-accent`.
- **Chip**: kategori yang bisa membungkus ke baris berikut, mis. Ponsel, Tablet, Laptop, Desktop, Custom. Bersudut siku seperti segmen, dengan pewarnaan yang sama.
- **Baris daftar**: pilihan dengan nama dan keterangan, mis. preset perangkat. Saat diam bertepi 1 px `color-border-control`; yang aktif berlatar `color-selected` dengan tepi 4 px `color-border-strong`.

Aturannya: tipis saat diam, tebal saat dipilih. Tinggi minimal 44 px (baris daftar 48 px). Setiap pilihan adalah `<button>` dengan `aria-pressed`, label gaya `control`.

Hover menggarisbawahi label 2 px, tekan menggeser pilihan 2 px, fokus memberi focus ring; ketiganya berlaku pada pilihan terpilih maupun tidak. Tepi digambar dengan `border`, bukan `box-shadow`, supaya tetap terlihat di mode warna paksa (forced colors); di mode itu pilihan terpilih diberi `outline` 3 px `Highlight`.

Yang kamu sediakan: daftar pilihan, pilihan aktif, dan untuk baris daftar keterangan di kanan (mis. "1320 × 2868") dengan `tabular-nums`.

Pakai segmen hanya bila semua label muat dalam satu baris di lebar 320 px; selebihnya pakai chip atau baris daftar. Jangan membedakan pilihan aktif dengan warna teks saja, dan jangan memberi bayangan keras pada pilihan; bayangan hanya milik tombol pop dan bingkai preview.
