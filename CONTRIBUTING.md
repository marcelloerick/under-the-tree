# Panduan Kontribusi

Terima kasih sudah tertarik menyempurnakan Pohon Natal.

## Memulai

1. Fork repository dan buat branch dari `main`, misalnya `feat/nama-fitur` atau `fix/nama-perbaikan`.
2. Pasang dependensi dan jalankan aplikasi:

   ```bash
   npm ci
   npm run dev
   ```

3. Sebelum mengirim pull request, jalankan pemeriksaan berikut:

   ```bash
   npm test
   npm run build
   ```

## Mengirim perubahan

- Untuk perubahan besar, diskusikan dulu lewat issue agar arah solusinya selaras.
- Jaga pull request tetap fokus dan sertakan ringkasan alasan serta dampak perubahan.
- Tambahkan atau perbarui test untuk perilaku yang berubah.
- Untuk perubahan skema Supabase, perbarui `supabase/schema.sql` dan sertakan migrasi yang sesuai di `supabase/migrations/`.
- Untuk perubahan tampilan, sertakan tangkapan layar atau rekaman singkat bila membantu reviewer.
- Jangan commit file `.env`, kredensial, service role key, atau rahasia lainnya. Gunakan `.env.example` sebagai referensi.
- Pastikan aset yang ditambahkan boleh didistribusikan dan sertakan atribusi/lisensinya jika diwajibkan.

Pull request dapat dibuka dari branch fork ke branch `main`.
