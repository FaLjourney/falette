Isian untuk nilai bebas: angka, daftar turun, slider, dan slot warna.

- **Angka dan daftar turun**: tinggi 44 px, bersudut siku, latar `color-surface`, tepi 2 px `color-border-strong`, teks `color-text`. Label di atasnya memakai `text-s` berwarna `color-text-muted`.
- **Fokus**: focus ring 3 px `color-focus` ditambah bayangan `shadow-field`.
- **Slider**: label di kiri dan nilai di kanan (`tabular-nums`, `color-text-muted`), penggeser di bawahnya dengan `accent-color: var(--color-accent)` dan area sentuh setinggi 44 px.
- **Slot warna**: kotak 48 px bertepi 2 px, terbelah diagonal, kiri atas versi terang dan kanan bawah versi gelap, membungkus `<input type="color">` yang tak terlihat.

Setiap isian punya `<label>` yang terlihat; slot warna memakai `aria-label` "Warna slot N". Ukuran teks isian di ponsel minimal 16 px supaya layar tidak membesar saat diketik.

Yang kamu sediakan: label, nilai, batas (mis. 320–7680 px), dan format tampilan nilai slider (angka, persen, atau derajat).

Pesan salah isi ditaruh tepat di bawah isian sebagai Notice gagal; jangan hanya mengubah warna tepi.
