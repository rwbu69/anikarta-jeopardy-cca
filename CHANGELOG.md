# Changelog

All notable changes to **Anisong Jeopardy** will be documented in this file.

## [Unreleased]

## [0.1.0] - 2026-12-18

### Added
- Native cross-platform desktop builds with **Tauri v2** for Windows, macOS (Universal), and Linux (< 100 MB) using the custom mascot icon (`public/mascot.webp`).
- Dual-screen **Operator + Stage** workflow (for both main Jeopardy board and **Kuis Penonton**) with persistent navbar and real-time `BroadcastChannel` synchronization.
- Stage playback cues (**Siap menebak?** → **3 → 2 → 1** → **Apa hayo jawabannya?**) with `0.5s` audio/video fade-in & fade-out, plus continued audio playback during answer reveal.
- Operator-triggered countdown timer (hidden on Stage until started manually) with **Waktu Habis!** expiry, **Buka Jawaban** button, and customizable Web Audio API SFX profiles (`arcade`, `gameshow`, `minimal`).
- Interactive **Benar / Salah** scoring with deferred score updates (team scores update when the question modal closes), Undo support, and automatic winner podium display on both Operator and Stage when all questions finish.
- Flexible **Anime Music Quiz + Song Quiz** answer format: optional **Judul Anime** (highlighted as the main answer when filled) alongside **Judul Lagu** and **Artis** across Bank Soal, Tie-Breaker, and Kuis Penonton.
- Drag-and-drop local audio & optional video (`.webm`, `.mp4`, `.mov`) storage in IndexedDB with a 0-dependency Web Audio + Canvas **Waveform Trimmer** (up to 30s).
- **100% offline fonts** (`Fredoka`, `Nunito`, `DM Mono`) plus custom font presets, OS font names, and `.ttf`/`.otf`/`.woff2` font file uploads.
- **Warna Anikarta** default palette and custom hex/eyedropper palette builder, custom mascot & event logo (synced across Navbar and Stage), themed tooltips, and portable JSON backup export/import.
- Empty fresh-install state with direct onboarding link to create categories and questions, plus clear **Reset Game** action.
