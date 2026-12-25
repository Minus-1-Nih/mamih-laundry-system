# Feature map — Laundria (as built)

What the app does today, verified 2026-11-16 by running the app and logging in as each role. Every row below rendered in the browser; nothing here is planned work. Routes are Next.js pages; drawers are URL state on an existing page. `npm run check` is the done signal; `npm run surfaces` re-verifies every row below in a real browser (start `npm run dev` first).

## Roles

| Role | Seed credentials | Login route | Lands on | Surfaces reachable |
|---|---|---|---|---|
| Guest | — | — | `/public` | Landing, Pelacakan, Lokasi, Sesi, Daftar, Masuk (all variants) |
| Admin (store) | `admin` / `admin123` | `/masuk/admin` | `/admin` | Dashboard, Kelola pesanan, Input pesanan, Zona & Driver, Pelanggan, Laporan, Pengaturan |
| Owner | `owner` / `owner123` | `/masuk/owner` | `/admin` | Every Admin surface, plus Manajemen akun |
| Driver | `rizky` / `driver123` (also `fajar`, `dimas`, `bayu`) | `/masuk/driver` | `/driver` | Tugas driver |
| Customer | `adinda` or `adinda.putri@gmail.com` / `customer123` | `/masuk` | `/akun/riwayat` | Riwayat pesanan, Detail pesanan |

## Surfaces

| Surface | Route | Guard | URL state | Proof it rendered |
|---|---|---|---|---|
| Landing | `/public` | none | — | "Cucian bersih, kembali tanpa repot" |
| Pelacakan publik | `/tracking` | none | `?kode=` | "Cucian Anda sampai di tahap mana?" |
| Lokasi & alamat | `/lokasi` | none | — | "Lokasi dan alamat"; "Laundria Sukabirus melayani antar jemput" |
| Sesi operasional | `/sesi` | none | — | "Informasi sesi operasional" |
| Daftar | `/daftar` | none | — | "Buat akun Laundria." |
| Masuk pelanggan | `/masuk` | none | `?next=` | "Senang melihat Anda lagi." |
| Lupa password | `/lupa-password` | none | — | "Lupa password?" |
| Masuk admin | `/masuk/admin` | none | `?next=` | "Masuk sebagai Admin." |
| Masuk owner | `/masuk/owner` | none | `?next=` | "Masuk sebagai Owner." |
| Masuk driver | `/masuk/driver` | none | `?next=` | "Masuk sebagai Driver." |
| Dashboard | `/admin` | `/admin` layout | — | "Dashboard operasional"; "Status pesanan hari ini"; "Sebaran zona hari ini" |
| Kelola pesanan | `/admin/pesanan` | `/admin` layout | `?detail=`, `?status=`, `?hapus=` | "Menampilkan 11 dari 20 pesanan" |
| Input pesanan | `/admin/pesanan/baru` | `/admin` layout | — | "Detail pesanan"; "Pesan WhatsApp (opsional)" |
| Zona & Driver | `/admin/zona-driver` | `/admin` layout | — | "Belum termasuk cakupan prototipe" |
| Pelanggan | `/admin/pelanggan` | `/admin` layout | — | "Belum termasuk cakupan prototipe" |
| Laporan (prakiraan kapasitas) | `/admin/laporan` | `/admin` layout | - | "Prakiraan penjemputan 7 hari"; "Cara membaca" |
| Pengaturan | `/admin/pengaturan` | `/admin` layout | — | "Pengaturan sesi operasional"; "Simpan" |
| Manajemen akun | `/admin/akun` | `/admin` layout + owner | — | "Manajemen akun"; "Tambah akun" |
| Riwayat pesanan | `/akun/riwayat` | `/akun` layout | — | "Riwayat Pesanan"; "Halo, Adinda." |
| Detail pesanan | `/akun/riwayat/detail` | `/akun` layout | `?kode=` | "Detail Pesanan"; "Perjalanan pesanan" |
| Tugas driver | `/driver` | `/driver` layout | — | "Halo, Rizky"; "Daftar Tugas Aktif (2)" |

## Gotchas

- Guards live in layouts, not pages: `/admin`, `/driver`, `/akun`. `/admin/akun` adds a nested owner-only guard (`RoleGuard role="admin" adminLevel="owner"`).
- An `adminLevel` mismatch redirects to `/admin`; a role mismatch redirects to that section's login with `?next=` the current path (e.g. a driver opening `/admin/akun` lands on `/masuk/admin?next=%2Fadmin%2Fakun`).
- State lives in `localStorage["laundria-demo-v2"]`; tabs in the same browser follow each other's order writes through the `storage` event, so a tracking tab updates without a reload. `currentUserId` and `driverOnline` stay per-tab, so two tabs can hold different roles. Different browsers or devices share nothing — that needs a backend. Clearing site data is the only reset.
- Wrong-portal logins keep the error and add a link to the matching portal (Pelanggan, Admin, Owner, Driver); the password is never carried across.
- `/admin/pesanan/baru` renders the order form immediately for manual entry; pasting a WhatsApp message and parsing only pre-fills it. A rejected zone echoes the typed value and the valid options, and a partial service match (e.g. "Cuci Helm" -> Helm) shows a warning.
- The demo clock is frozen at 4 November 2026, 14.00 WIB (`src/lib/demo-date.ts`); seed dates and every "today" label derive from it.
- Operating hours are 08.00-22.00 WIB. Walk-in drop-off is open from 08.00, pickup runs 12.00-21.00, and delivery runs 18.00-22.00, so the two courier windows overlap in the evening. `operatingHours()` owns the outlet window; `serviceHours()` is the earliest pickup start to the latest delivery end.
- Dashboard counts only orders created today (`todayOrders`). Older unfinished orders appear as a separate backlog warning and are never folded into today's total, status breakdown, or zone breakdown. The dashboard also shows a 7-day forecast summary from `public/prakiraan.json`; the full forecast is on `/admin/laporan`.
- `?next=` is honoured only when it starts with `/` and not `//`; `//evil.example` falls back to the role's landing page.
- `/` redirects to `/public` (307), so the landing page is not at the root.
- Drawers are URL state on `/admin/pesanan` (`?detail=`, `?status=`, `?hapus=`) and `/akun/riwayat/detail` / `/tracking` (`?kode=`). Verification opened them by URL; destructive confirm buttons were not executed.
- Status moves forward one stage at a time: the outlet (admin/owner) records Sedang Dicuci and Siap Diantar, the driver records pickup and delivery, and `selesai` is terminal. The admin list also keeps unfinished orders from earlier days.
- Courier tasks are pushed to every driver in the order's zone, but only while that leg's session is running. Because pickup and delivery overlap 18.00-21.00, both legs can push at once; the dashboard names the most recently opened active session. A driver claims a task before executing it; claimed tasks leave the other drivers' lists, and an overdue task bypasses the session window.
- A claim is tracked by `assignedAt` plus `driverId`. A bare `driverId` on old rows is only the last actor, not a claim. Only the holder (or an admin) can complete a leg, and releasing is possible until the leg is done.
- Admin/owner can reassign or release a courier from the order detail drawer; every claim, release, and reassignment is recorded in the order's assignment log. Pickup and delivery credits are stored per leg (`pickupDriverId` / `deliveryDriverId`), so a different delivery courier does not erase the pickup credit.
- The driver tab badge counts tasks not yet seen in this browser (`seenTaskCodes`). The first `/driver` load seeds the list, so the badge only appears for tasks that arrive later.
- The driver history tab lists only legs that driver completed (`src/lib/driver-history.ts`, per-leg credit via `pickupDriverId` / `deliveryDriverId`), grouped by completion day with the address of each stop. The summary counts today and all-time pickups and deliveries. Driver completions are stamped with the demo clock (`demoNowAt(demoMinutes)`), so they land on the demo day.
- The driver profile sheet has a demo session switch (Penjemputan 14.00 / Pengantaran 18.00) because the demo clock is frozen mid-pickup; the switch only changes `demoMinutes`, not real time.
