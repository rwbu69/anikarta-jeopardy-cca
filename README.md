# Anisong Jeopardy

Game tebak lagu anime & musik ala **Jeopardy** buat seru-seruan bareng di acara komunitas, gathering, atau kuis panggung. Tinggal install, masukin lagu atau video, colok proyektor, langsung main!

> Dibuat dengan penuh rasa hormat untuk **[Anime Music Quiz (AMQ)](https://animemusicquiz.com/)** yang jadi inspirasi utamanya.

---

## Tampilan Aplikasi

### Layar Operator
![Layar Operator](public/images/operator-screen.png)

### Layar Stage (Proyektor)
![Layar Stage](public/images/stage-screen.png)
![Layar Stage - Soal & Reveal](public/images/stage-screen-2.png)

### Buat & Edit Soal + Pengaturan
![Buat Pertanyaan](public/images/buat-pertanyaan.png)
![Admin & Settings](public/images/admin-screen.png)

---

## Bisa Ngapain Aja?

- **Jalan 100% Offline:** Tidak perlu internet di lokasi acara. Lagu, video, font, dan efek suara tersimpan langsung di aplikasi.
- **Layar Operator & Layar Stage (Dual Screen):**
  - **Operator:** Pilih soal, intip kunci jawaban, tekan **Play** (Stage otomatis hitung `3 → 2 → 1` lalu musik masuk dengan fade-in `0.5s`), nyalakan **Timer** manual kalau peserta belum ada yang angkat tangan, lalu klik **Benar**, **Salah**, atau **Buka Jawaban**.
  - **Stage (Proyektor):** Tampilan bersih buat penonton. Timer tersembunyi sampai Operator memulai hitungan mundur, audio tetap berputar saat jawaban dibuka (`"Jawaban yang benar adalah...."` → Jawaban → `+X poin ke Tim`), dan skor baru berubah di papan begitu modal ditutup.
  - **Pemenang Otomatis:** Begitu semua soal di papan selesai, podium pemenang otomatis muncul di Operator dan Stage.
- **Cocok untuk Anime Music Quiz & Kuis Lagu Biasa:**
  - Setiap soal (termasuk **Tie-Breaker** dan **Kuis Penonton**) punya field opsional **Judul Anime**. Kalau diisi, Judul Anime tampil paling menonjol saat reveal; kalau dikosongkan, otomatis tampil sebagai **Judul Lagu + Artis**.
- **Potong Lagu & Video Sendiri (Maks 30 Detik):**
  - Seret file audio (`.mp3`, `.wav`, `.ogg`, `.m4a`) atau video (`.webm`, `.mp4`, `.mov`), lalu geser batas awal & akhirnya di **Waveform Trimmer**.
- **Ganti Tampilan Sesuka Hati:**
  - Di menu **Settings**, kamu bisa ganti palet warna (pakai hex atau eyedropper), ganti font (atau upload file `.ttf`/`.otf`/`.woff2` sendiri), serta ganti gambar maskot & logo acara.
- **Export / Import Backup:**
  - Semua soal, settings, dan file media bisa di-backup ke satu file JSON buat dipindah ke laptop lain.

---

## Cara Jalanin Buat Developer

Butuh [Node.js](https://nodejs.org/) (v20+) dan [Rust](https://rustup.rs/).

```bash
# Install package
npm install

# Jalanin aplikasi desktop (dev mode)
npm run dev

# Jalanin di browser aja biar cepat kalau lagi edit tampilan
npm run dev:browser

# Cek lint, unit test, dan build
npm run check

# Build installer (.exe / .msi / .dmg / .deb)
npm run tauri build
```

---

## Lisensi

[MIT License](LICENSE)
