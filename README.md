# Anikarta Jeopardy — Anime Song Quiz

Aplikasi kuis musik berbasis web dengan Jeopardy-style board. **Operator** mengelola pertanyaan dan skor, sementara **Stage** dapat dibuka di tab atau window terpisah untuk proyektor. Ada juga **Audience Quiz** dan **Admin panel** untuk mengelola konten serta pengaturan.

Built with React 19, TypeScript, Vite 8, and Zustand.

## Features

- **Operator**: question board, team setup, timer, scorekeeping, serta kontrol reveal dan penilaian. Scoring dilakukan manual dan memerlukan konfirmasi; tidak ada fitur buzzer.
- **Team management**: ubah nama atau warna tanpa mengubah skor. Tim baru mulai dari 0 poin; penghapusan tim memerlukan konfirmasi dan menghapus skor serta riwayat tim tersebut.
- **Stage**: read-only projector view. Board, timer, scoreboard, reaksi, dan jawaban yang di-reveal disinkronkan dari Operator.
- **Audience Quiz**: 20 kartu yang progresnya terpisah dari main board; reset papan utama tidak menghapus progres kartu ini.
- **Admin panel**: kelola Question Bank, Tie-Breaker, Audience Quiz, pengaturan, tampilan, backup, dan Activity Log.
- **Audio & media**: upload audio soal, logo acara, dan custom mascot. Uploaded media disimpan locally di browser.
- **Activity Log**: menyimpan hingga 500 event game dan error terbaru; log dapat diekspor sebagai JSON.
- **Optional SFX**: sound effects dibuat dengan Web Audio API dan disabled by default.

## Screenshots

Berikut gambaran antarmuka dan fitur utama aplikasi:

### Layar Operator

Papan permainan menampilkan kategori dan nilai soal. Operator memilih soal dari layar ini untuk memulai sesi tanya jawab.

![Papan permainan pada layar Operator](public/images/operator-screen.png)

### Operator dan Stage

Operator mengendalikan permainan, sementara Stage menampilkan tampilan read-only untuk proyektor. Keduanya dapat dibuka berdampingan.

![Layar Operator dan Stage yang berjalan berdampingan](public/images/operator-stage-screen.png)

### Reveal jawaban

Operator dapat menampilkan jawaban ke Stage tanpa memberikan poin, atau menilai jawaban setelah memilih tim.

![Jawaban yang di-reveal pada Operator dan Stage](public/images/jawaban-reveal.png)

### Konfirmasi penilaian

Sebelum poin diberikan, Operator diminta mengonfirmasi penilaian. Stage menampilkan petunjuk cuplikan lagu selama jawaban belum di-reveal.

![Dialog konfirmasi jawaban benar dan tampilan Stage](public/images/konfirmasi-modal.png)

### Mengelola pertanyaan

Question Bank digunakan untuk mengatur kategori dan daftar soal, termasuk poin, jawaban, serta informasi artis.

![Daftar kategori dan soal pada Question Bank](public/images/edit-pertanyaan.png)

### Pengaturan tampilan dan suara

Admin dapat mengatur efek suara, volume, profil suara, serta preferensi tampilan maskot.

![Pengaturan efek suara dan tampilan pada Admin](public/images/edit-tema-warna.png)

### Kustomisasi tema

Buat dan aktifkan palet warna sendiri untuk menyesuaikan tampilan aplikasi dengan acara.

![Palet warna kustom yang telah diterapkan](public/images/tema-warna-sudahedit.png)

## Menjalankan aplikasi

Jalankan script dari folder root repository. Pastikan komputer terhubung ke internet saat pertama kali menjalankan script:

| Sistem operasi | Cara menjalankan |
| --- | --- |
| Windows | Klik dua kali `start.bat`, atau buka terminal di folder project lalu jalankan `.\start.bat`. |
| macOS | Buka Terminal di folder project lalu jalankan `bash ./start.command` atau `bash ./start.sh`. |
| Linux | Buka terminal di folder project lalu jalankan `bash ./start.sh`. |

Script akan berpindah ke folder project secara otomatis. Jika Node.js belum terpasang, script mencoba memasangnya menggunakan `winget` di Windows, Homebrew di macOS, atau `apt`, `dnf`, `zypper`, maupun `apk` di Linux. Instalasi dapat meminta persetujuan atau kata sandi administrator. Node.js harus versi `^20.19.0` atau `>=22.12.0`.

Jika folder `node_modules` belum ada, script mengunduh dan memasang dependency project menggunakan `npm ci`. Selanjutnya Vite development server berjalan dan browser diminta membuka `http://localhost:5173`. Biarkan jendela terminal tetap terbuka selama aplikasi digunakan. Untuk menghentikan server, tekan `Ctrl+C` di terminal (pada Windows, tekan tombol apa pun jika diminta setelah server berhenti).

Jika package manager tidak tersedia, instalasi gagal, atau versinya tidak memenuhi syarat, script berhenti dan menampilkan langkah berikutnya. Pasang Node.js LTS dari [nodejs.org](https://nodejs.org/) atau perbarui melalui package manager, lalu jalankan ulang script. Pada macOS, Homebrew harus sudah tersedia; package manager Linux selain yang disebutkan belum ditangani otomatis. Jika port `5173` sedang digunakan, Vite dapat menampilkan alamat lokal lain di terminal.

Untuk menjalankan langkah-langkahnya secara manual, gunakan:

```bash
npm ci
npm run dev
```

Lalu buka local URL yang ditampilkan Vite di terminal.

Sebelum membuat production build, jalankan checks berikut:

```bash
npm run lint
npm test
npm run build
```

Build produksi tersedia di folder `dist/`. Untuk preview hasil build secara lokal, jalankan `npm run preview`.

## How to play

1. Pada first launch, pilih 2–6 tim, atur nama dan warna, jumlah juara yang ditampilkan, serta opsi tie-breaker.
2. Jika menggunakan lagu sendiri, upload audio lewat **Admin → Question Bank**. Default data menyediakan contoh pertanyaan, tetapi audio files tidak disertakan.
3. Di halaman **Operator**, pilih question tile untuk membuka kontrol soal. Putar snippet dan mulai timer saat siap. Jawaban hanya terlihat oleh Operator sebelum di-reveal.
4. Untuk scoring, pilih tim, tekan **Benar** atau **Salah**, lalu konfirmasi. Opsi pengurangan poin untuk jawaban salah tersedia di Settings.
5. **Reveal** menampilkan jawaban di Stage tanpa mengubah skor. **Skip** menandai soal selesai tanpa scoring. Menutup soal mengembalikannya ke status belum dimainkan.
6. Untuk membetulkan penilaian, gunakan **Undo & Koreksi**. Skor dikembalikan dan jawaban disembunyikan lagi dari Stage.
7. Gunakan **Atur Tim** di Operator untuk mengubah roster saat permainan berjalan. Nama/warna mempertahankan skor; tim baru mulai dari 0.

Default board berisi 3 kategori dengan 5 soal per kategori. **Reset Permainan** mereset skor dan progres main board, lalu membuka setup tim kembali; progres Audience Quiz tetap terpisah.

## Stage display

- Pilih **Stage** dari navigation bar atau buka `http://localhost:5173/?view=stage`.
- Dari Operator, klik tombol untuk membuka Stage di tab atau window baru, lalu pindahkan ke proyektor.
- Stage tidak memiliki game controls; operator tetap mengatur soal, timer, dan skor.
- Sinkronisasi menggunakan `BroadcastChannel`. Operator dan Stage harus dibuka pada origin dan browser profile yang sama. Sinkronisasi lintas perangkat atau lintas browser belum didukung.

## Admin & data

Klik ikon Admin pada navbar untuk membuka **Admin panel**. Di dalamnya tersedia:

- **Question Bank**: kelola kategori, poin, jawaban, artis, audio, snippet, dan trivia.
- **Tie-Breaker**: atur soal penentu.
- **Audience Quiz**: edit jawaban dan audio untuk kartu penonton.
- **Settings & Theme**: event title, logo, timer, scoring rules, SFX, maskot, dan color palettes.
- **Backup**: ekspor/impor konten, pengaturan, dan media melalui JSON. Backup **tidak** mencakup roster tim atau match state.
- **Activity Log**: lihat event game dan error, ekspor log, atau hapus log.

Game state dan pengaturan disimpan di `localStorage`; audio dan media yang di-upload disimpan di IndexedDB. Data tetap di browser lokal dan tidak dikirim ke server.

Saat import, konten dan pengaturan diganti, skor serta progres main board dan Audience Quiz direset, tetapi roster tim yang ada tetap dipertahankan. Media di dalam backup juga diimpor. Backup dapat digunakan untuk memindahkan quiz setup dan media ke browser lain.

Activity Log menyimpan maksimal 500 event terbaru di browser yang sama. Log dapat diunduh sebagai JSON dari **Admin → Activity Log** dan tidak dikirim ke server.

## Current limitations

- Audio tracks tidak disertakan dalam default data; upload file audio sendiri sebelum memainkan snippet.
- Data bersifat local-first. Tidak ada akun, backend, cloud sync, atau sinkronisasi Stage lintas perangkat/browser.
- Backup berisi konfigurasi kuis dan media, bukan full match backup (team roster, skor, dan progres tidak ikut diekspor).

## Keyboard shortcuts

- `Space`: play atau pause audio saat dialog soal terbuka.
- `Escape`: meminta konfirmasi sebelum menutup dialog soal.

## Project structure

```text
src/
├── components/     # Board, navigation, modals, scoreboard, UI, Admin, dan audio panel
├── data/           # Default game data
├── lib/            # Audio, media storage, activity log, palette, dan backup validation
├── store/          # Zustand store, gameplay/timer/content slices, storage, dan Stage sync
├── types/          # TypeScript types
├── views/          # Operator, Stage, Audience Quiz, dan Admin
└── App.tsx         # App root, initialization, dan view routing
public/             # Static assets
```
