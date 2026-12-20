<div align="center">
  <img src="public/brand/laundriamascot.png" width="96" alt="Maskot Laundria" />
  <h1>Laundria</h1>
  <p><strong>Mamih Laundry System</strong><br />
  Sistem operasional jemput-antar laundry untuk pelanggan, driver, dan tim outlet.</p>

  <p>
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" /></a>
    <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" /></a>
    <a href="https://zustand.docs.pmnd.rs"><img src="https://img.shields.io/badge/Zustand-5-5b4636?style=flat-square" alt="Zustand 5" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/Lisensi-MIT-4f46e5?style=flat-square" alt="Lisensi MIT" /></a>
  </p>

  <p><em>Cucian bersih, kembali tanpa repot.</em></p>
</div>

> **Prototipe capstone.** Laundria berjalan sepenuhnya di browser dengan data demo dan `localStorage` — tanpa backend, database, atau pengiriman WhatsApp otomatis.

![Dashboard operasional Laundria](docs/screenshots/readme/admin-1440.png)

*Dashboard operasional Admin/Owner: ringkasan pesanan hari ini, komposisi status, sebaran zona, sesi aktif, dan antrean yang perlu ditangani.*

## Tampilan

| Landing publik `/public` | Sesi operasional `/sesi` |
| :---: | :---: |
| <img src="docs/screenshots/readme/public-1440.png" alt="Landing publik Laundria" /> | <img src="docs/screenshots/readme/sesi-1440.png" alt="Informasi sesi operasional Laundria" /> |
| Layanan, cara kerja, jam operasional, dan pintu masuk pelacakan. | Jadwal penjemputan, pengantaran, dan status buka dalam WIB. |

<div align="center">
  <img src="docs/screenshots/readme/driver-412.png" width="320" alt="Tampilan tugas driver di ponsel" />
  <p><em>Tampilan driver (412 px): tugas aktif, sesi berjalan, dan aksi lapangan.</em></p>
</div>

## Fitur utama

### Admin & Owner

- **Dashboard operasional** — total pesanan yang dibuat hari ini, komposisi status, sebaran zona, sesi operasional, antrean yang perlu ditangani, dan pesanan terbaru. Backlog dari hari sebelumnya ditampilkan terpisah dan tidak dicampur ke angka hari ini.
- **Input pesanan** — isi formulir manual atau tempel pesan WhatsApp; pesan diurai untuk mengisi otomatis, lalu divalidasi sebelum disimpan. Setelah tersimpan, tersedia pesan konfirmasi berisi kode dan tautan pelacakan.
- **Kelola pesanan** — filter zona, status, dan sesi; cari dan urutkan; buka detail beserta riwayat status; ubah status; tugaskan atau lepas kurir; ekspor CSV; dan hapus pesanan.
- **Pengaturan sesi operasional** — atur jam mulai, batas konfirmasi, jam selesai, kapasitas, dan status buka untuk sesi penjemputan dan pengantaran.
- **Manajemen akun (khusus Owner)** — tambah Admin atau Driver, ubah data, reset kata sandi, dan nonaktifkan akun. Owner tidak dapat menonaktifkan dirinya sendiri dan akun Owner tidak dapat ditambah atau dihapus.

### Driver

- **Tugas per zona** — daftar tugas aktif dengan klaim tugas sebelum dikerjakan.
- **Aksi lapangan** — penjemputan mengubah status `menunggu → dicuci`; pengantaran mengubah `siap → selesai`.
- **Sesi berjalan** — jendela sesi aktif dan batas konfirmasi tampil di layar tugas.
- **Mode offline** — perubahan saat offline masuk antrean lokal dan disinkronkan ketika koneksi atau status online kembali.
- **Riwayat tugas** — tugas yang selesai dikelompokkan per hari, lengkap dengan ringkasan performa.

### Pelanggan & publik

- **Landing `/public`** — layanan, cara kerja, jangkauan zona, jam operasional, dan formulir lacak.
- **Pelacakan `/tracking`** — lacak pesanan dengan kode tanpa perlu masuk akun, termasuk keadaan kode tidak ditemukan.
- **Sesi operasional `/sesi`** — status layanan, sesi penjemputan dan pengantaran, serta status tutup berdasarkan jam WIB berjalan.
- **Lokasi `/lokasi`** — peta bergaya, informasi layanan per zona, daftar alamat, serta tambah dan ubah alamat pelanggan.
- **Akun pelanggan `/akun/riwayat`** — ringkasan dan riwayat pesanan; detail perjalanan pesanan memakai `?kode=`.
- **Pendaftaran `/daftar`** — pelanggan membuat akun sendiri; tersedia juga halaman lupa kata sandi.

## Jam operasional

| Area | Jam |
| :--- | :--- |
| Gerai dan drop-off langsung | **08.00–22.00 WIB** |
| Penjemputan (pickup) | **12.00–21.00 WIB** |
| Pengantaran (delivery) | **18.00–22.00 WIB** |

- Pagi hingga siang, pelanggan tetap dapat datang langsung ke gerai meskipun penjemputan baru dimulai pukul 12.00.
- Jendela penjemputan dan pengantaran beririsan pada **18.00–21.00 WIB**, sehingga kedua jenis tugas dapat aktif bersamaan.
- Batas konfirmasi tiap sesi dapat disesuaikan di `/admin/pengaturan` (data awal: penjemputan 20.00 WIB, pengantaran 21.00 WIB).

## Peran dan akses

| Peran | Halaman masuk | Halaman utama | Cakupan |
| :--- | :--- | :--- | :--- |
| Pelanggan | `/masuk` | `/akun/riwayat` | Pelacakan, riwayat, lokasi & alamat, sesi operasional |
| Admin | `/masuk/admin` | `/admin` | Dashboard, pesanan, input pesanan, pengaturan sesi |
| Owner | `/masuk/owner` | `/admin` | Semua akses Admin + Manajemen akun |
| Driver | `/masuk/driver` | `/driver` | Tugas aktif, riwayat tugas, profil |
| Publik | — | `/public` | Landing, lacak, lokasi, sesi, daftar, masuk |

Owner bukan aktor keempat. Sistem tetap memiliki tiga peran; Owner adalah tingkat akses tertinggi dari peran Admin (`adminLevel: "owner"`) dan memakai area `/admin` yang sama dengan tambahan menu **Manajemen akun**.

## Akun demo

| Peran | Nama | Nama pengguna | Kata sandi | Zona |
| :--- | :--- | :--- | :--- | :--- |
| Owner | Sari | `owner` | `owner123` | Semua |
| Admin | Nadia | `admin` | `admin123` | Semua |
| Driver | Rizky | `rizky` | `driver123` | Z1 |
| Driver | Fajar | `fajar` | `driver123` | Z1, Z2 |
| Driver | Dimas | `dimas` | `driver123` | Z2 |
| Driver | Bayu | `bayu` | `driver123` | Z3 |
| Pelanggan | Adinda Putri | `adinda` atau `adinda.putri@gmail.com` | `customer123` | Z1 |

Kredensial sengaja tidak ditampilkan di layar masuk. Gunakan tabel ini untuk demo.

## Menjalankan proyek

**Prasyarat:** Node.js 20.9+ dan npm.

```bash
git clone https://github.com/Minus-1-Nih/mamih-laundry-system.git
cd mamih-laundry-system
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Halaman akar diarahkan ke `/public`.

Untuk menjalankan hasil build produksi:

```bash
npm run build
npm run start
```

### Skrip

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Membuat build produksi |
| `npm run start` | Menjalankan build produksi |
| `npm run lint` | Menjalankan ESLint |
| `npm run check` | Gate lengkap: typecheck, lint, unit test, invarian arsitektur, dan build |
| `npm run check:fast` | Gate cepat tanpa build untuk iterasi |
| `npm run surfaces` | Verifikasi render seluruh halaman di browser (jalankan `npm run dev` lebih dulu) |

## Alur demo singkat

1. Buka `/public` lalu `/sesi` untuk melihat landing dan jam operasional.
2. Masuk sebagai Admin (`/masuk/admin`) → buka `/admin` → coba input pesanan di `/admin/pesanan/baru`.
3. Masuk sebagai Owner (`/masuk/owner`) → kelola akun di `/admin/akun`.
4. Masuk sebagai Driver (`/masuk/driver`) → klaim tugas, selesaikan penjemputan, lalu cek riwayat.
5. Lacak pesanan di `/tracking?kode=Z1-261104-012` atau lihat detailnya di riwayat pelanggan.

## Arsitektur dan teknologi

- **Framework:** Next.js 16 (App Router) dan React 19.
- **Bahasa & UI:** TypeScript 5, Tailwind CSS 4, komponen styled dengan token desain di `src/app/globals.css`, ikon Lucide.
- **State:** Zustand 5 dengan `persist` ke `localStorage`.
- **Data:** data mock di `src/lib/seed.ts`; tidak ada API route maupun backend. Perubahan dari tab lain di browser yang sama disinkronkan melalui `storage` event.

```text
src/app/            Rute App Router (admin, driver, akun, publik)
src/components/     Shell, primitif UI, dan komponen per peran
src/lib/            Store, seed, selector, format, tipe, konstanta
src/app/globals.css Token desain dan aturan dasar
docs/               Peta fitur, catatan laporan, screenshot
```

## Data demo

- `src/lib/seed.ts` berisi 3 zona (Sukabirus, Sukapura, Ciganitri), 7 akun (Owner, Admin, 4 Driver, 1 pelanggan), 18 pesanan untuk hari demo, dan 5 pesanan riwayat Adinda.
- Jam demo dipatok pada **Rabu, 4 November 2026, 14.00 WIB** (`DEMO_NOW` di `src/lib/demo-date.ts`). Label "hari ini", umur pesanan, dan data seed mengikuti jam ini.
- Halaman `/sesi` memakai jam WIB berjalan untuk menentukan status layanan.
- Data tersimpan di `localStorage` dengan kunci `laundria-demo-v2`.
- Lembar profil driver menyediakan simulasi jam **Penjemputan 14.00** dan **Pengantaran 18.00** untuk mencoba kedua sesi.
- Kode pesanan memakai format `Z1-YYMMDD-NNN` dengan urutan harian global, misalnya `Z1-261104-012`.

Untuk mengembalikan data awal, jalankan di konsol browser:

```js
localStorage.removeItem("laundria-demo-v2");
location.reload();
```

## Status dan batasan

- Ini adalah **prototipe capstone**, bukan aplikasi produksi.
- Seluruh data dan autentikasi bersifat simulasi lokal di browser; perangkat atau browser berbeda tidak berbagi data.
- Integrasi WhatsApp berupa tautan dan pesan siap salin — belum ada pengiriman otomatis.
- Halaman **Zona & Driver** (`/admin/zona-driver`), **Pelanggan** (`/admin/pelanggan`), dan **Laporan** (`/admin/laporan`) masih berupa placeholder "Segera datang".

## Dokumentasi

- [Peta fitur dan gotcha implementasi](docs/features.md) — rincian surface, guard, dan perilaku yang sudah berjalan.
- [Catatan untuk pembaruan laporan capstone](docs/laporan-notes.md) — daftar penyesuaian yang perlu diselaraskan dengan dokumen laporan.
- [Sistem desain](design.md) — arah visual, token, tipografi, dan aturan komponen.

## Kredit dan lisensi

Dibangun oleh **Tim Minus 1 Nih** sebagai proyek capstone **Mamih Laundry**.

Dirilis di bawah [Lisensi MIT](LICENSE) © 2026 Tim Minus 1 Nih.
