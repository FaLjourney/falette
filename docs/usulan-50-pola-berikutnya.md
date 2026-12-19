# Usulan 50 Pola Berikutnya Falette

Status: **sudah dibangun semua** atas keputusan Naufal membangun 50 pola
sekaligus — total terdaftar **200 pola**, Diamonds tetap tersembunyi untuk
hash lama. Vonis Naufal 19 Desember 2026: 16 pola yang diperbaiki sudah terbaca semua. Dokumen ini arsip usulan.

Disusun 19 Desember 2026, setelah 150 pola terbangun, diperiksa, 18 pola
bermasalah diperbaiki, dan vonis visual Naufal menyatakan lima pola karakter
tersulit sudah terbaca. Lazy loading per pola juga sudah jalan, jadi bundle
tidak lagi jadi penghalang gelombang ini.

Total usulan **50 pola baru**: 150 yang sudah ada + 50 = **200 pola**.
Tonggaknya eksplisit mengikuti urutan daftar ini: Musik mencapai **156**,
Olahraga **162**, Makanan **168**, Kendaraan **174**, Motif daerah lain
**182**, Astronomi belahan selatan **187**, lalu Lain yang kuat mencapai
**200**. Berhenti di tonggak mana pun tetap utuh.

Catatan jujur soal mutu: 200 adalah batas atas kisaran sehat yang pernah
disarankan (150–200). Gelombang ini mengisi tema yang sama sekali belum
terwakili — musik baru diwakili Piano Keys dan Waveform, olahraga, makanan,
dan kendaraan belum ada sama sekali — jadi karakternya masih betul-betul
baru. Lewat 200, risiko variasi tipis naik tajam; gelombang sesudahnya
hanya layak kalau vonis gelombang ini membuktikan sebaliknya.

## Prinsip usulan

- **Tidak duplikat, bukan variasi tipis.** Setiap usulan dicek terhadap 150
  pola yang ada (`src/lib/patterns/meta.ts`). Yang berdekatan dengan pola
  lama diberi catatan pembeda; kalau pembedanya tidak bisa dijaga saat
  dibangun, pola itu sebaiknya dibuang, bukan dipaksakan.
- **Karakter dulu, jumlah kemudian.** Pola baru harus terbaca sebagai
  dirinya sendiri di thumbnail kecil dan tetap minimalis di ukuran
  wallpaper penuh.
- **Kategori memakai 9 kategori yang sudah ada** (Lanskap, Gradien,
  Geometri, Ubin & tekstil, Organik, Matematika, Garis & aliran,
  Retro digital, Langit & cuaca) supaya tidak perlu kategori baru di
  pemilih pola. Tema pengelompokan di dokumen ini (musik, olahraga, dst.)
  hanya cara menyusun usulan.
- **Parameter memakai kunci label yang sudah ada** (Lapisan, Kerapatan,
  Ukuran, Ketebalan, Sudut, Sebaran, Kelembutan, Geser, Regangan,
  Lengkung, Fokus, Amplitudo, Frekuensi, Tinggi) agar label ID/EN tidak
  bertambah.
- **Kesulitan** = perkiraan usaha memprogram + menjaga mutunya:
  Rendah (geometri langsung), Sedang (perlu penalaan seed/komposisi),
  Tinggi (algoritma khusus atau risiko hasil ramai/kosong antar-seed).
- **Prioritas** ditandai ★ pada pola yang menurut penilaian ini paling
  kuat: karakter jelas, mengisi celah katalog, dan layak wallpaper.

---

## Musik (6 pola) — total sesudahnya 156

Musik baru diwakili Piano Keys dan Waveform; tema ini yang paling kosong
relatif terhadap kedekatan Falette dengan ritme dan pola.

| Prioritas | ID               | Nama           | Kategori       | Penjelasan                                                                                                                                                                                                                  | Parameter slider                | Kesulitan                                                                          |
| --------- | ---------------- | -------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------- |
| ★         | `vinyl-grooves`  | Vinyl Grooves  | Geometri       | Piringan hitam dilihat dari atas: alur spiral rapat, label tengah berwarna, dan kilau cahaya menyapu satu sisi. Pembeda dari Circles/Ripple: alurnya satu spiral kontinu dengan label dan kilau, bukan cincin-cincin lepas. | Kerapatan, Ukuran, Sudut        | Rendah — spiral + label; kilau sapuan yang memberi rasa piringan.                  |
| ★         | `sheet-music`    | Sheet Music    | Garis & aliran | Paranada lima garis berulang dengan not-not bertangkai naik-turun mengikuti melodi dari seed. Pembeda dari Waveform: isinya not sungguhan di atas garis paranada, bukan batang equalizer.                                   | Kerapatan, Ukuran, Sebaran      | Sedang — not harus terbaca sebagai not, bukan titik bertangkai acak.               |
| ★         | `cassette-tape`  | Cassette Tape  | Retro digital  | Kaset pita dari depan: dua gulungan pita, jendela bening, label bergaris, sekrup di sudut. Pembeda dari Gears: subjeknya satu benda ikonik utuh, bukan roda gigi berulang.                                                  | Ukuran, Sebaran, Geser          | Sedang — proporsi kaset dan gulungan pita yang tidak sama besar memberi ceritanya. |
|           | `guitar-strings` | Guitar Strings | Garis & aliran | Enam senar vertikal bergetar dengan amplitudo berbeda di atas lubang suara gelap. Pembeda dari String Art: senarnya sejajar bergetar seperti dipetik, bukan benang menyilang membentuk kurva.                               | Amplitudo, Frekuensi, Ketebalan | Rendah — gelombang sinus per senar; lubang suara menambatkan komposisi.            |
|           | `drum-kit`       | Drum Kit       | Geometri       | Drum dan simbal dilihat dari atas: lingkaran-lingkaran beda ukuran dengan cincin tepi dan titik tengah. Pembeda dari Circle Packing: susunannya set drum yang dikenali, bukan lingkaran acak mengisi bidang.                | Kerapatan, Ukuran, Sebaran      | Rendah — lingkaran bercincin; susunan khas drum kit yang perlu dijaga.             |
|           | `metronome`      | Metronome      | Geometri       | Badan metronom trapesium dengan pendulum miring dan skala tempo, berulang dalam ritme ayunan dari seed.                                                                                                                     | Sudut, Ukuran, Sebaran          | Rendah — trapesium + pendulum; variasi dari sudut ayun tiap unit.                  |

## Olahraga (6 pola) — total sesudahnya 162

Belum ada satu pun pola olahraga di katalog.

| Prioritas | ID               | Nama           | Kategori       | Penjelasan                                                                                                                                                                                             | Parameter slider               | Kesulitan                                                                        |
| --------- | ---------------- | -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ | -------------------------------------------------------------------------------- |
| ★         | `running-track`  | Running Track  | Geometri       | Lintasan lari melengkung: lajur-lajur konsentris dengan garis start dan angka lajur, dilihat dari atas miring. Pembeda dari Arcs: lajurnya tertutup melingkar dengan penanda lintasan sungguhan.       | Lapisan, Ketebalan, Sudut      | Sedang — lengkung stadion dan penanda lajur harus tetap terbaca di rasio ponsel. |
| ★         | `climbing-holds` | Climbing Holds | Organik        | Pegangan panjat warna-warni beraneka bentuk tersebar di dinding dengan jalur sekrup di tengahnya. Pembeda dari Terrazzo/Blobs: bentuknya pegangan berlekuk dengan lubang baut, tersusun sebagai jalur. | Kerapatan, Ukuran, Sebaran     | Sedang — bentuk pegangan yang meyakinkan tanpa jadi gumpalan acak.               |
|           | `tennis-court`   | Tennis Court   | Geometri       | Lapangan tenis dari atas: garis putih tegas di bidang warna, net di tengah, bola-bola kecil tersebar.                                                                                                  | Ukuran, Sebaran, Geser         | Rendah — garis lapangan baku; variasi dari posisi bola dan sudut pandang.        |
|           | `swimming-lanes` | Swimming Lanes | Garis & aliran | Lajur kolam renang: tali lajur berpelampung warna berselang-seling memanjang dengan garis dasar kolam. Pembeda dari Stripes: lajurnya tali berpelampung di atas bidang air bergradasi.                 | Lapisan, Kerapatan, Kelembutan | Rendah — pelampung berulang; gradasi air menjaga rasa kolamnya.                  |
|           | `archery-target` | Archery Target | Geometri       | Target panahan cincin warna baku dengan anak panah menancap mengelompok di dekat tengah. Pembeda dari Circles: cincinnya warna target sungguhan dan ada anak panah berbulu.                            | Ukuran, Kerapatan, Sebaran     | Rendah — cincin + panah; pengelompokan panah dari seed memberi cerita.           |
|           | `skate-ramp`     | Skate Ramp     | Lanskap        | Half-pipe skateboard dari samping: lengkung U besar dengan bibir atas dan papan meluncur di satu sisi. Pembeda dari Waves: lengkungnya satu U struktural dengan coping dan papan.                      | Tinggi, Lengkung, Sebaran      | Sedang — proporsi ramp dan papan kecilnya mudah terlihat seperti mangkuk kosong. |

## Makanan (6 pola) — total sesudahnya 168

Belum ada satu pun pola makanan di katalog.

| Prioritas | ID              | Nama          | Kategori | Penjelasan                                                                                                                                                                                                  | Parameter slider            | Kesulitan                                                                   |
| --------- | --------------- | ------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------- |
| ★         | `coffee-beans`  | Coffee Beans  | Organik  | Biji kopi berbelah tengah tersebar berputar acak di atas bidang gelap hangat. Pembeda dari Dots/Stippling: tiap unit elips berbelah khas biji kopi, bukan titik.                                            | Kerapatan, Ukuran, Sebaran  | Rendah — elips berbelah; sebaran dan rotasi dari seed.                      |
| ★         | `citrus-slices` | Citrus Slices | Organik  | Irisan jeruk/lemon dilihat dari atas: segmen-segmen juring berdinding putih tipis dalam kulit berwarna. Pembeda dari Rose Window: segmennya juring buah organik tidak beraturan, bukan kaca patri simetris. | Kerapatan, Ukuran, Sebaran  | Sedang — segmen juring dengan dinding membran; jaga agar tidak jadi roda.   |
|           | `ramen-bowl`    | Ramen Bowl    | Organik  | Mangkuk ramen dari atas: kuah, mie bergelombang, telur belah, nori, dan sumpit mengangkat mie.                                                                                                              | Ukuran, Sebaran, Lengkung   | Tinggi — banyak elemen kecil; risiko ramai dan terbaca seperti sup generik. |
|           | `sushi-rolls`   | Sushi Rolls   | Organik  | Gulungan maki berbaris: lingkaran nori gelap, nasi putih, inti warna di tengah. Pembeda dari Circles: tiap unit berlapis nori-nasi-inti seperti potongan sushi sungguhan.                                   | Kerapatan, Ukuran, Sebaran  | Rendah — lingkaran berlapis; susunan baris/piring dari seed.                |
|           | `chili-peppers` | Chili Peppers | Organik  | Cabai merah melengkung bertangkai hijau tersebar berputar. Pembeda dari Ribbons: bentuknya cabai runcing melengkung spesifik, bukan pita abstrak.                                                           | Kerapatan, Ukuran, Lengkung | Sedang — siluet cabai yang ramping meyakinkan dari kurva bezier.            |
|           | `mushroom-caps` | Mushroom Caps | Lanskap  | Tudung-tudung jamur bertangkai tumbuh berlapis dari dasar seperti hutan mini. Pembeda dari Hills/Blobs: subjeknya jamur bertudung berbintik dengan tangkai.                                                 | Kerapatan, Tinggi, Sebaran  | Sedang — tudung dan tangkai proporsional; bintik jangan jadi confetti.      |

## Kendaraan (6 pola) — total sesudahnya 174

Kendaraan baru diwakili Hot Air Balloons dan Paper Planes.

| Prioritas | ID                 | Nama             | Kategori       | Penjelasan                                                                                                                                                                                | Parameter slider               | Kesulitan                                                                         |
| --------- | ------------------ | ---------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------- |
| ★         | `train-tracks`     | Train Tracks     | Garis & aliran | Rel kereta melengkung menjauh ke horizon dengan bantalan kayu berulang dan kereta kecil di kejauhan. Pembeda dari Street Map/Subway Map: ini rel fisik berperspektif, bukan diagram rute. | Lengkung, Kerapatan, Sebaran   | Sedang — perspektif bantalan yang mengecil; kereta kecil jangan jadi mainan.      |
| ★         | `sailboats`        | Sailboats        | Lanskap        | Perahu layar segitiga-segitiga putih di atas air beriak dengan matahari rendah. Pembeda dari Origami: subjeknya perahu di air dengan riak dan pantulan, bukan lipatan kertas abstrak.     | Kerapatan, Ukuran, Kelembutan  | Rendah — segitiga layar + riak; komposisi horizon yang menentukan.                |
|           | `airplane-windows` | Airplane Windows | Geometri       | Deretan jendela pesawat oval berbingkai, tiap jendela pemandangan langit dan awan berbeda. Pembeda dari Alphabet Grid: selnya jendela oval berisi langit, bukan grid huruf.               | Kerapatan, Ukuran, Sebaran     | Sedang — isi tiap jendela harus bervariasi tanpa ramai.                           |
|           | `rocket-launch`    | Rocket Launch    | Langit & cuaca | Roket meluncur vertikal dengan jejak asap bergumpal dan bintang tipis. Pembeda dari Comets: subjeknya roket berapi dengan asap, bukan garis cahaya berekor.                               | Tinggi, Kelembutan, Sebaran    | Sedang — asap bergumpal yang lembut; roket jangan terlihat seperti peluru kartun. |
|           | `tram-lines`       | Tram Lines       | Garis & aliran | Kabel trem dan pantograf bersilangan di atas siluet atap kota senja. Pembeda dari Circuit/Plexus: kabelnya katenari melengkung khas trem di atas kota.                                    | Kerapatan, Lengkung, Ketebalan | Sedang — lengkung katenari dan tiang penyangga; kota cukup siluet.                |
|           | `paper-boats`      | Paper Boats      | Lanskap        | Perahu kertas origami mengapung berderet di air tenang dengan riak lingkaran kecil. Pembeda dari Origami/Ripple: perahunya bentuk origami spesifik di atas air.                           | Kerapatan, Ukuran, Kelembutan  | Rendah — siluet perahu kertas baku; riak menjaga rasa airnya.                     |

## Motif daerah lain (8 pola) — total sesudahnya 182

Motif Indonesia sudah terwakili batik, tenun, ulos, songket, rumah gadang,
stupa, dan wayang. Kelompok ini memperdalamnya ke daerah dan teknik yang
belum ada: anyaman, ukiran, dan batik motif lain.

| Prioritas | ID               | Nama           | Kategori       | Penjelasan                                                                                                                                                                                  | Parameter slider              | Kesulitan                                                                          |
| --------- | ---------------- | -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------- |
| ★         | `batik-truntum`  | Batik Truntum  | Ubin & tekstil | Motif truntum: bunga kecil delapan kelopak bertabur rapat seperti bintang di langit malam. Pembeda dari Batik Kawung/Songket: taburannya bunga kecil merata tanpa grid motif besar.         | Kerapatan, Ukuran, Sebaran    | Rendah — bunga kecil berulang; kerapatan taburan yang menentukan rasa truntum.     |
| ★         | `anyaman-pandan` | Anyaman Pandan | Ubin & tekstil | Anyaman daun pandan: bilah-bilah lebar berselang-seling atas-bawah membentuk tikar. Pembeda dari Herringbone/Twill: bilahnya lebar datar dengan bayangan selang-seling anyaman sungguhan.   | Kerapatan, Ketebalan, Sudut   | Sedang — efek atas-bawah tiap bilah harus konsisten seperti anyaman nyata.         |
|           | `ukiran-toraja`  | Ukiran Toraja  | Ubin & tekstil | Ragam hias ukiran Toraja (pa'ssura): spiral dan geometri tegas merah-hitam-putih-kuning dalam panel. Pembeda dari Spirograph: motifnya ukiran panel berbingkai dengan palet khas Toraja.    | Kerapatan, Ukuran, Ketebalan  | Tinggi — motif ukiran spesifik; risiko jadi spiral generik bila bentuknya meleset. |
|           | `motif-dayak`    | Motif Dayak    | Ubin & tekstil | Motif Dayak: lengkung batang garing dan daun pakis melingkar simetris berpasangan. Pembeda dari Paisley: lengkungnya berpasangan cermin khas Dayak dengan ujung daun pakis.                 | Kerapatan, Lengkung, Ukuran   | Tinggi — siluet lengkung Dayak khas dan mudah meleset jadi sulur generik.          |
|           | `tapis-lampung`  | Tapis Lampung  | Ubin & tekstil | Kain tapis: lajur-lajur sulaman benang emas motif kapal dan flora di atas dasar gelap. Pembeda dari Songket/Ulos: lajurnya horizontal berpita motif kapal khas tapis.                       | Lapisan, Kerapatan, Ketebalan | Sedang — motif kapal kecil dalam lajur; jaga kesan sulaman emasnya.                |
|           | `sasirangan`     | Sasirangan     | Ubin & tekstil | Kain sasirangan Banjar: motif jelujur garis-garis memancar dan berombak hasil ikatan sebelum celup. Pembeda dari Tenun Ikat: motifnya garis jelujur memancar, bukan blok geometris berbulu. | Kerapatan, Lengkung, Sebaran  | Sedang — garis jelujur putus-putus memancar; jangan jadi matahari generik.         |
|           | `gringsing`      | Gringsing      | Ubin & tekstil | Tenun gringsing Bali: bintang delapan dan bunga kecil dalam grid ikat ganda yang presisi. Pembeda dari Zellige: motifnya bintang tekstil ikat dengan tepi khas tenun, bukan ubin keramik.   | Kerapatan, Ukuran, Ketebalan  | Sedang — grid bintang presisi; tepi ikat jangan hilang.                            |
|           | `tenun-sumba`    | Tenun Sumba    | Ubin & tekstil | Tenun ikat Sumba: figur kuda dan rusa stilasi berderet dalam lajur di atas dasar indigo-merah. Pembeda dari Tenun Ikat: isinya figur hewan stilasi berderet, bukan motif geometris.         | Lapisan, Kerapatan, Ukuran    | Tinggi — figur hewan stilasi yang terbaca kuda/rusa, bukan siluet acak.            |

## Astronomi belahan selatan (5 pola) — total sesudahnya 187

Astronomi sekarang berpusat belahan utara (zodiak, fase bulan, orbit).
Indonesia di khatulistiwa melihat langit selatan; kelompok ini mengisinya.

| Prioritas | ID                  | Nama              | Kategori       | Penjelasan                                                                                                                                                                                                       | Parameter slider               | Kesulitan                                                                                   |
| --------- | ------------------- | ----------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------- |
| ★         | `southern-cross`    | Southern Cross    | Langit & cuaca | Rasi Salib Selatan: lima bintang terang membentuk salib miring dengan Kantung Arang gelap di sisinya dan Bima Sakti tipis. Pembeda dari Starfield: subjeknya rasi spesifik yang dikenali, bukan taburan bintang. | Ukuran, Sebaran, Kelembutan    | Rendah — posisi bintang baku; Kantung Arang dan pita Bima Sakti memberi konteks.            |
| ★         | `milky-way-core`    | Milky Way Core    | Langit & cuaca | Inti Bima Sakti: pita galaksi diagonal berdebu gelap dengan gugus bintang padat di tengahnya. Pembeda dari Starfield/Domain Warp: pitanya diagonal berstruktur debu, bukan taburan atau pusaran abstrak.         | Sudut, Kerapatan, Kelembutan   | Tinggi — pita galaksi yang meyakinkan tanpa jadi kabut abu-abu; perlu penalaan debu.        |
|           | `magellanic-clouds` | Magellanic Clouds | Langit & cuaca | Awan Magellan Besar dan Kecil: dua gumpalan galaksi satelit lembut di langit selatan gelap. Pembeda dari Clouds: gumpalannya galaksi berbintang di langit malam, bukan awan cuaca.                               | Ukuran, Sebaran, Kelembutan    | Sedang — gumpalan lembut berbintik; jangan jadi dua awan kartun.                            |
|           | `aurora-australis`  | Aurora Australis  | Langit & cuaca | Aurora selatan: tirai cahaya hijau-ungu bergelombang di atas horizon es dan bintang. Pembeda dari Ribbons/Light Leaks: tirainya vertikal berlapis cahaya khas aurora di atas lanskap.                            | Amplitudo, Lapisan, Kelembutan | Sedang — tirai cahaya berlapis; warna aurora harus tetap tenang di palet apa pun.           |
|           | `carina-nebula`     | Carina Nebula     | Langit & cuaca | Nebula Carina: awan gas berwarna berpilin dengan bintang-bintang muda terang di dalamnya. Pembeda dari Plasma/Mesh Gradient: strukturnya awan gas berpilin berbintang, bukan bidang warna abstrak.               | Sebaran, Kelembutan, Kerapatan | Tinggi — pilinan gas yang tidak jadi gumpalan warna; risiko paling abstrak di kelompok ini. |

## Lain yang kuat (13 pola) — total sesudahnya **200**

| Prioritas | ID                | Nama            | Kategori       | Penjelasan                                                                                                                                                                                                       | Parameter slider              | Kesulitan                                                                                  |
| --------- | ----------------- | --------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------ |
| ★         | `dominoes`        | Dominoes        | Geometri       | Batu domino berderet jatuh berurutan, tiap batu bermata titik dua sisi. Pembeda dari Morse Code/Braille: unitnya batu persegi bermata dengan gerak jatuh berantai.                                               | Kerapatan, Ukuran, Sudut      | Rendah — persegi bermata; sudut jatuh berurutan memberi geraknya.                          |
| ★         | `kites`           | Kites           | Lanskap        | Layang-layang belah ketupat berekor pita melayang dengan benang melengkung ke bawah. Pembeda dari Hot Air Balloons/Paper Planes: subjeknya layang-layang berekor dengan benang, bukan balon atau pesawat kertas. | Kerapatan, Ukuran, Lengkung   | Rendah — belah ketupat + ekor pita; benang melengkung menambatkan komposisi.               |
| ★         | `snowflakes`      | Snowflakes      | Geometri       | Kepingan salju heksagonal bercabang simetris enam, tiap keping unik dari seed. Pembeda dari Kaleidoscope: cabangnya kristal salju spesifik, bukan mandala warna.                                                 | Kerapatan, Ukuran, Ketebalan  | Sedang — cabang kristal simetris yang tidak jadi bintang generik.                          |
| ★         | `spider-web`      | Spider Web      | Garis & aliran | Jaring laba-laba: benang radial dan spiral penghubung dengan tetes embun kecil. Pembeda dari String Art/Plexus: strukturnya jaring radial-spiral sungguhan berpusat satu.                                        | Kerapatan, Ketebalan, Sebaran | Rendah — radial + spiral; embun dan ketidaksempurnaan kecil memberi rasa jaring.           |
| ★         | `abacus`          | Abacus          | Geometri       | Sempoa: manik-manik berwarna meluncur di batang-batang horizontal dalam bingkai kayu. Pembeda dari Dots/Morse Code: maniknya berkelompok di batang berbingkai seperti alat hitung sungguhan.                     | Lapisan, Kerapatan, Ukuran    | Rendah — manik di batang; posisi kelompok dari seed seperti angka.                         |
|           | `library-shelves` | Library Shelves | Geometri       | Rak buku penuh: punggung buku tegak dan miring beraneka tinggi dan warna dalam rak bertingkat. Pembeda dari Skyline/Mondrian: isinya buku berderet dalam rak, bukan gedung atau blok abstrak.                    | Lapisan, Kerapatan, Sebaran   | Rendah — persegi tegak bervariasi; buku miring dan celah memberi kehidupan.                |
|           | `playing-cards`   | Playing Cards   | Geometri       | Kartu remi tersebar miring: sudut kartu bermotif sekop/hati/keriting/wajik. Pembeda dari Tangram/Memphis: unitnya kartu utuh bermotif baku.                                                                      | Kerapatan, Ukuran, Sudut      | Sedang — motif kartu baku; sebaran jangan jadi tumpukan berantakan.                        |
|           | `lanterns`        | Lanterns        | Lanskap        | Lampion kertas berderet menggantung dan melayang naik dengan cahaya hangat di dalamnya. Pembeda dari Hot Air Balloons: lampionnya berusuk vertikal bercahaya dari dalam, bukan balon udara.                      | Kerapatan, Ukuran, Kelembutan | Sedang — rusuk lampion dan cahaya dalam; jaga tetap tenang, bukan festival ramai.          |
|           | `fireflies`       | Fireflies       | Langit & cuaca | Kunang-kunang: titik cahaya hangat berpendar lembut di atas siluet rumput malam. Pembeda dari Starfield: cahayanya hangat berpendar di atas lanskap, bukan bintang di langit.                                    | Kerapatan, Ukuran, Kelembutan | Rendah — titik berpendar + siluet rumput; pendaran jangan jadi bokeh besar.                |
|           | `hourglass`       | Hourglass       | Geometri       | Jam pasir: dua tabung kaca berhadapan dengan pasir mengalir dan menumpuk berbentuk kerucut.                                                                                                                      | Ukuran, Sebaran, Kelembutan   | Sedang — aliran pasir tipis dan tumpukan kerucut; kaca cukup garis.                        |
|           | `chess-pieces`    | Chess Pieces    | Geometri       | Bidak catur siluet berderet di atas papan kotak-kotak miring perspektif. Pembeda dari Knight Tour: subjeknya bidak siluet di papan, bukan jalur langkah kuda.                                                    | Kerapatan, Ukuran, Sebaran    | Tinggi — siluet bidak yang dikenali (raja, ratu, kuda) dari kurva; risiko jadi pion semua. |
|           | `umbrellas`       | Umbrellas       | Lanskap        | Payung-payung terbuka berwarna dilihat dari atas miring di tengah hujan tipis. Pembeda dari Rain Snow: subjeknya payung berusuk, hujannya hanya latar tipis.                                                     | Kerapatan, Ukuran, Sebaran    | Sedang — rusuk payung dari atas; hujan tipis jangan menenggelamkan payung.                 |
|           | `keyholes`        | Keyholes        | Geometri       | Lubang kunci klasik berulang: lingkaran dengan celah segitiga di bawahnya, sebagian bercahaya dari balik pintu. Pembeda dari Dots/Circles: bentuknya lubang kunci spesifik dengan cahaya tembus.                 | Kerapatan, Ukuran, Sebaran    | Rendah — bentuk baku; cahaya tembus pada sebagian memberi cerita.                          |

---

## Ringkasan tonggak

| Tahap                     | Pola baru | Total   |
| ------------------------- | --------- | ------- |
| Sekarang                  | —         | 150     |
| Musik                     | 6         | 156     |
| Olahraga                  | 6         | 162     |
| Makanan                   | 6         | 168     |
| Kendaraan                 | 6         | 174     |
| Motif daerah lain         | 8         | 182     |
| Astronomi belahan selatan | 5         | 187     |
| Lain yang kuat            | 13        | **200** |

Rekomendasi urutan bangun: Musik dan Olahraga dulu (tema paling kosong,
kesulitan kebanyakan rendah-sedang), lalu Motif daerah lain sebagai pembeda
Falette, dan nilai ulang di 182 sebelum menutup ke 200. Berhenti di 182
atau 187 bukan kegagalan — yang menentukan vonis karakter per gelombang,
bukan angka bulatnya.
