Pesan status di dalam panel: berhasil, peringatan, atau gagal, selalu dengan ikon dan kata.

Pesan adalah bidang warna kecil bertepi 4 px `color-border-strong`, bersudut siku, padding `space-3`: `color-mint` untuk berhasil, `color-honey` untuk peringatan, `color-coral` untuk gagal. Ikon, judul tebal, dan kalimatnya memakai `color-on-field` dengan gaya `text-s`. Warnanya sama di tema terang dan gelap.

Aksi di dalam pesan berupa tombol kecil tanpa isi, bertepi 2 px `color-on-field`, dengan label `color-on-field`.

Pakai tepat di tempat masalahnya: kegagalan ekspor di bagian Ekspor di atas tombol format. Selama pesan "PNG terlalu besar" tampil, tombol Unduh nonaktif; setelah "PNG gagal dibuat" tombol Unduh tetap aktif. Umpan balik singkat seperti "Disalin" cukup mengganti label tombolnya selama 2 detik, tanpa pesan terpisah.

Yang kamu sediakan: jenis status, judul dan kalimat dari PRD yang menyebut apa yang terjadi dan apa yang bisa dilakukan, dan aksi opsional.

Jangan membedakan status dengan warna saja, jangan menumpuk lebih dari satu pesan di satu bagian, dan jangan memakai pesan yang menutupi preview.
