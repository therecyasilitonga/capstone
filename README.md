# Sistem Pelaporan Kerusakan Jalan - Dishub Kota Pekanbaru

Aplikasi web untuk melaporkan, memverifikasi, menugaskan, dan memantau perbaikan kerusakan jalan.
Frontend: Vue 3 + Vite + Tailwind CSS 4 + Pinia. Backend: Node.js + Express + Sequelize. Database: PostgreSQL (Supabase).

## Cara menjalankan

Prasyarat: Node.js 18 atau lebih baru dan database PostgreSQL.

```bash
# 1. Backend
cd backend
npm install
npm run dev                 # http://localhost:5000

# 2. Frontend (terminal lain)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Tabel dibuat otomatis saat backend pertama kali berjalan. Kolom tambahan untuk penilaian pelapor
(`rating`, `ulasan`) ditambahkan otomatis juga, jadi database yang sudah ada tidak perlu dimigrasi manual.

## Akun bawaan

| Peran | Email | Password | Dibuat oleh |
|---|---|---|---|
| Admin | admin@dishubpekanbaru.go.id | admin123 | `npm run seed` |
| Petugas | petugas@dishubpekanbaru.go.id (juga petugas2, petugas3) | demo123 | `npm run seed:demo` |
| Pelapor | therecyasilitonga@gmail.com (juga fheliazahwa@gmail.com, delaazahra@gmail.com) | dengan menggunakan NPM | `npm run seed:demo` |

Segera ganti password admin sebelum aplikasi dipakai di luar lingkungan pengembangan.

## Alur sistem

```
Pelapor mengirim laporan -> menunggu_verifikasi
Admin memeriksa (termasuk deteksi duplikat) -> valid | ditolak (wajib beralasan)
Admin menugaskan petugas -> ditugaskan -> Verifikasi Perbaikan
Petugas memulai perbaikan -> dalam_perbaikan
Petugas unggah bukti lalu menandai selesai -> selesai
Pelapor memberi penilaian; admin mengarsipkan -> diarsipkan
```

Aturan perpindahan status dipaksakan di server (`backend/src/utils/statusAlur.js`), bukan hanya disembunyikan di tampilan.

## Hak akses

| Fitur | Pelapor | Admin | Petugas |
|---|---|---|---|
| Buat laporan, edit & hapus laporan sendiri, beri penilaian | ya | - | - |
| Kelola profil sendiri (nama, email, password) | ya | ya | ya |
| Verifikasi, tugaskan, arsipkan, dashboard, peta, kelola pengguna & laporan | - | ya | - |
| Lihat tugas sendiri, ubah status tugas, unggah bukti | - | - | ya |

## Struktur folder (ringkas)

```
backend/
  server.js                 titik masuk, sinkronisasi dan pembaruan skema
  src/app.js                relasi model, CORS, penanganan galat
  src/controllers/          auth, laporan, penugasan, user, dashboard
  src/utils/statusAlur.js   aturan perpindahan status
  database/seed.js          seeder admin dan data demo
  database/migrations/      skema SQL (001-004)
  tests/uji-alur.js         uji end-to-end API (npm run uji)
frontend/src/
  components/common/        layout, sidebar, navbar, drawer, modal, toast, kartu statistik
  components/laporan/       form, peta, detail, timeline, badge
  components/dashboard/     grafik dan tabel rekap
  views/{auth,pelapor,admin,petugas}/
  utils/konstanta.js        label status, warna, daftar kecamatan
```

## Endpoint API

| Metode | Endpoint | Peran |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | publik |
| GET, PUT | /api/auth/profile | semua |
| GET | /api/laporan, /api/laporan/:id | semua (dibatasi per peran) |
| POST | /api/laporan | pelapor |
| PUT | /api/laporan/:id | pelapor (laporan sendiri), admin |
| DELETE | /api/laporan/:id | pelapor (laporan sendiri), admin |
| PATCH | /api/laporan/:id/status | admin, petugas |
| PATCH | /api/laporan/:id/tugaskan | admin |
| POST | /api/laporan/:id/bukti | petugas |
| POST | /api/laporan/:id/feedback | pelapor |
| GET | /api/laporan/petugas-tersedia | admin |
| GET | /api/dashboard/rekap | admin |
| GET, POST | /api/users | admin |
| PATCH | /api/users/:id/role | admin |
| GET | /api/auth/email/status | pengguna terautentikasi |
| POST | /api/auth/email/test | pengguna terautentikasi |

## Pengujian

Dengan backend berjalan dan `npm run seed` sudah dijalankan: `cd backend && npm run uji`
(59 pemeriksaan: autentikasi, pembatasan akses, alur status, unggah berkas, dashboard).
Gunakan database pengembangan karena uji ini membuat akun dan laporan baru.

Uji coba integrasi dan pengiriman notifikasi email:
```bash
cd backend
npm run test:email                    # memeriksa koneksi SMTP
npm run test:email emailmu@gmail.com   # mengirim email uji coba langsung
```

## Catatan

- Daftar 15 kecamatan mengikuti Perda No. 2 Tahun 2020 dan dapat diubah di `frontend/src/utils/konstanta.js`.
- Peta memakai tile OpenStreetMap dan pencarian nama jalan memakai Nominatim, keduanya butuh internet.
  Bila Nominatim tidak terjangkau, kecamatan tetap dapat dipilih manual.
- Jangan menyimpan `.env` di repositori publik (sudah dimasukkan ke `.gitignore`).
