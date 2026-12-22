# Pohon Natal 2026 — Design

## Intent
Satu pohon natal bersama. Pengunjung mengirim pesan anonim; tiap pesan jadi ornamen. Setelah kirim, pengirim bisa menggeser ornamennya di pohon. Suasana malam bersalju, hangat, dengan suara ambient.

## Goals
- Satu pohon global, ornamen bertambah seiring pesan masuk, muncul realtime.
- Anonim, tanpa login. Hanya pengirim yang bisa menggeser ornamennya (token di localStorage).
- Deploy ke Vercel.

## Non-goals / anti-goals
- Tidak menyalin aset, suara, model, atau kode makeachristmastree.com. Semua orisinal.
- Tidak ada gambar buatan pengguna (nanti).

## Approaches
1. Vite + three.js + Vercel Functions + Supabase Postgres/Realtime (dipilih).
2. Upstash Redis: lebih simpel, tanpa realtime.
3. Next.js full: lebih berat tanpa manfaat tambahan.

## Design
- Frontend: Vite + vanilla three.js. Pohon prosedural (kerucut bertingkat), bintang, salju partikel, lampu hangat, OrbitControls. Ornamen: bola, bintang, permen, lonceng, hadiah; pilihan warna.
- Audio: Web Audio API (ambient pad + lonceng), tombol mute, mulai setelah interaksi pertama.
- API (Vercel Functions): POST /api/ornaments (validasi, rate limit, filter kata kasar, buat edit token), PATCH /api/ornaments/:id (cek token, ubah posisi), GET lewat Supabase anon read.
- DB: tabel `ornaments`, RLS: select publik; tulis hanya via service role. Realtime pada insert/update.
- Posisi: spiral otomatis awal, drag di permukaan kerucut pohon.

## Builder's calls
Batas pesan 140 karakter; rate limit 5/jam/IP; token disimpan hash SHA-256.
