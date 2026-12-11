# UMKM Martabak Nusantara

Aplikasi manajemen operasional, kasir (POS), pencatatan pengeluaran, rekonsiliasi kas harian, dan laporan keuangan untuk **UMKM Martabak Nusantara**.

Dibangun menggunakan:
- **React 19 + TypeScript + Vite + Tailwind CSS v4**
- **PWA (Progressive Web App)** via `vite-plugin-pwa` agar responsif dan dapat di-install langsung di HP Android / iOS serta berjalan offline
- **Supabase** dengan **fallback otomatis ke `localStorage`** apabila environment variable Supabase belum diisi (langsung berjalan tanpa error)
- **Tauri v2** untuk menghasilkan installer & executable desktop Windows (`.exe`)

---

## Fitur Utama
1. **Dashboard Kedai**: Omzet hari ini, pengeluaran, laba bersih, porsi terjual, grafik tren keuangan 7 hari, komposisi pembayaran (`Tunai`, `QRIS`, `Ojol / Transfer`), kategori terjual, 5 menu terlaris, dan transaksi terbaru.
2. **Kasir (POS)**: Pencarian & filter kategori (`Martabak Manis`, `Martabak Telur`, `Topping & Minuman`), keranjang pesanan dengan catatan khusus per item, diskon, kalkulator uang pas & kembalian, serta cetak struk thermal. Optimasi tampilan mobile dengan floating cart bar & drawer.
3. **Data Penjualan**: Filter rentang tanggal, metode bayar, pencarian nota/pelanggan/varian, statistik ringkas, detail & pembatalan transaksi, serta ekspor CSV (Excel).
4. **Pengeluaran & Modal**: Catat pengeluaran bahan baku, kemasan, operasional, dan karyawan (Tunai Laci / Transfer).
5. **Laporan Harian**: Ringkasan Laba/Rugi harian, estimasi HPP, rekonsiliasi uang fisik laci kasir dengan perhitungan selisih otomatis, tutup buku harian, cetak laporan, ekspor CSV, dan ekspor PDF.
6. **Kelola Menu & Harga**: Tambah/edit/nonaktifkan varian menu beserta HPP & kalkulasi margin otomatis.
7. **Pengaturan & Backup**: Edit profil kedai, backup/restore database JSON, muat ulang data demo 7 hari, dan sinkronisasi Supabase.

---

## Menjalankan Aplikasi Web / PWA

```bash
npm install
npm run dev
```

Untuk build produksi PWA (`dist/`):

```bash
npm run build
npm run preview
```

---

## Konfigurasi Supabase (Opsional)

Jika `.env` belum dibuat atau `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` kosong, aplikasi otomatis berjalan dalam **Mode Lokal (`localStorage`)** dengan data demo 7 hari tanpa error.

Untuk mengaktifkan Supabase Cloud:
1. Salin `.env.example` menjadi `.env`:
   ```env
   VITE_SUPABASE_URL=https://PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   ```
2. Buka **SQL Editor** di dashboard Supabase Anda dan jalankan skrip pada file `supabase/schema.sql`.
3. Restart server Vite atau build ulang aplikasi.

---

## Build Aplikasi Desktop Windows (`.exe`) dengan Tauri

Prasyarat pada Windows:
- [Rust & Cargo](https://rustup.rs/) (`rustup-init.exe`)
- Microsoft C++ Build Tools (Desktop development with C++)
- Microsoft Edge WebView2 Runtime (sudah terpasang di Windows 10/11)

Perintah build `.exe`:

```bash
npm run tauri:dev     # Mode development desktop
npm run tauri:build   # Menghasilkan executable & installer .exe di src-tauri/target/release/bundle/
```
