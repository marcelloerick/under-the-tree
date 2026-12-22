# Pohon Natal 🎄

Satu pohon natal 3D interaktif bersama. Siapa pun bisa meninggalkan pesan anonim, memasang ornamen pilihan (5 bentuk klasik dan 5 karakter), lalu menggesernya ke posisi favorit di pohon atau area taman sekitarnya.

Aset 3D (pohon, salju, bintang, kado, ornamen) dibuat secara prosedural.

## Fitur
- Pohon Natal 3D interaktif dengan Three.js (`OrbitControls`, salju turun, lampu hangat berkelip, bintang puncak).
- 10 jenis ornamen & 8 pilihan warna.
- Pesan anonim (maks 140 karakter) dengan filter kata kasar sederhana & rate limit 5 kiriman/jam/IP.
- Setelah memasang pesan, pengirim bisa menggeser ornamennya di pohon atau area taman sekitarnya (kamera tetap bisa diputar).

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

## Kontribusi

Pull request sangat diterima. Lihat [CONTRIBUTING.md](./CONTRIBUTING.md) untuk cara menjalankan test dan mengirim perubahan.
