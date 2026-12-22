# Pohon Natal 2026 🎄

Satu pohon natal 3D interaktif bersama. Siapa pun bisa meninggalkan pesan anonim, menggantung ornamen pilihan (bola, bintang, permen, lonceng, hadiah), dan menggesernya langsung ke posisi favorit di permukaan pohon.

Semua aset 3D (pohon, salju, bintang, kado, ornamen) dan suara (ambient pad + lonceng lembut via Web Audio API) dibuat **100% orisinal dan prosedural**.

## Fitur
- Pohon Natal 3D interaktif dengan Three.js (`OrbitControls`, salju turun, lampu hangat berkelip, bintang puncak).
- 5 bentuk ornamen & 8 pilihan warna.
- Pesan anonim (maks 140 karakter) dengan filter kata kasar sederhana & rate limit 5 kiriman/jam/IP.
- Setelah memasang pesan, pengirim langsung bisa menggeser ornamennya di permukaan pohon (tetap bisa memutar kamera juga).
- Kepemilikan ornamen tanpa login menggunakan token rahasia di `localStorage` (di server hanya disimpan hash SHA-256).
- **Supabase Realtime**: ornamen baru atau yang dipindahkan langsung muncul di layar semua pengunjung tanpa refresh.
- **Mode Lokal otomatis**: jika variabel Supabase belum diisi, aplikasi tetap berjalan dengan data contoh di `localStorage` sehingga langsung bisa dicoba.

## Menjalankan di Lokal

```bash
npm install
npm run dev
```

Buka URL yang muncul di terminal (biasanya `http://localhost:5173`).

Untuk menjalankan unit test & build produksi:

```bash
npm test
npm run build
```

## Setup Supabase (Database + Realtime)

1. Buat proyek baru di [Supabase](https://supabase.com) (gratis).
2. Buka **SQL Editor** di dashboard Supabase.
3. Salin dan jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql).
   - Ini membuat tabel publik `ornaments` (aktif RLS publik read-only + Realtime).
   - Ini membuat tabel privat `ornament_secrets` (tanpa akses publik, untuk hash token edit & rate limit).
4. Buka **Project Settings → API** dan catat:
   - `Project URL`
   - `anon public` key
   - `service_role` key (**jangan pernah** diberi prefix `VITE_` atau di-commit ke git!)

## Deploy ke Vercel

1. Push folder ini ke repository GitHub/GitLab/Bitbucket.
2. Import repository di [Vercel](https://vercel.com) (framework preset: **Vite**).
3. Tambahkan **Environment Variables** berikut di Vercel (Settings → Environment Variables):
   - `VITE_SUPABASE_URL` = Project URL Supabase
   - `VITE_SUPABASE_ANON_KEY` = `anon public` key Supabase
   - `SUPABASE_URL` = Project URL Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = `service_role` key Supabase
   - `RATE_LIMIT_SALT` = string acak rahasia pilihanmu (mis. dari password generator)
4. Klik **Deploy** (atau redeploy setelah menambahkan environment variable).

> Untuk menguji serverless function `/api/*` di lokal sekaligus dengan frontend, kamu bisa menyalin `.env.example` menjadi `.env.local`, mengisinya, lalu menjalankan `npx vercel dev`.
