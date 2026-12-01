# BedahSKD — Reels TIU Deret Angka

Project Remotion untuk video Instagram Reels vertikal 9:16 (1080 × 1920), 30 fps, durasi 60,1 detik.

## Isi project

- `src/BedahSKD.tsx` — komposisi utama, transisi, audio, dan confetti.
- `src/Root.tsx` — pendaftaran composition Remotion.
- `public/maskot-bedah.webp` — maskot host asli dari pengguna.
- `public/scenes/` — enam visual scene.
- `public/audio/narration_mix.m4a` — voice-over Bahasa Indonesia + musik latar original.
- `public/audio/voiceover.wav` dan `background-music.wav` — stem audio terpisah.
- `public/cover.png` — cover / thumbnail.

## Menjalankan dan render ulang

Gunakan Node.js 18 atau lebih baru.

```bash
npm install
npm run start
```

Untuk render MP4:

```bash
npm run render
```

Output akan tersimpan di `dist/BedahSKD_Reels_Deret_Angka.mp4`.

> Catatan: MP4 yang disertakan bersama project ini sudah dirender untuk preview. Pada sesi pembuatan ini, registry npm tidak dapat dijangkau, sehingga render final di lingkungan ini diekspor dengan FFmpeg; project Remotion tetap disiapkan agar dapat dibuka, diedit, dan dirender ulang setelah dependency terpasang.
