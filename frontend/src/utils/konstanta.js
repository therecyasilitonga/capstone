/*
 * Konstanta tampilan yang dipakai di banyak halaman. Mengubah label, warna,
 * atau daftar kecamatan cukup dilakukan di sini.
 */

export const STATUS_META = {
  menunggu_verifikasi: {
    label: 'Menunggu verifikasi',
    ringkas: 'Menunggu pemeriksaan admin',
    warna: '#64748B',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    titik: 'bg-slate-400',
  },
  valid: {
    label: 'Valid',
    ringkas: 'Terverifikasi, menunggu penugasan',
    warna: '#0284C7',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    titik: 'bg-sky-500',
  },
  ditolak: {
    label: 'Ditolak',
    ringkas: 'Tidak memenuhi kriteria',
    warna: '#E11D48',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    titik: 'bg-rose-500',
  },
  ditugaskan: {
    label: 'Ditugaskan',
    ringkas: 'Sudah ditugaskan ke petugas',
    warna: '#7C3AED',
    badge: 'bg-violet-50 text-violet-700 ring-violet-200',
    titik: 'bg-violet-500',
  },
  dalam_perbaikan: {
    label: 'Dalam perbaikan',
    ringkas: 'Petugas sedang memperbaiki',
    warna: '#EA580C',
    badge: 'bg-orange-50 text-orange-700 ring-orange-200',
    titik: 'bg-orange-500',
  },
  menunggu_verifikasi_akhir: {
    label: 'Menunggu verifikasi perbaikan',
    ringkas: 'Pekerjaan selesai, menunggu verifikasi admin',
    warna: '#D97706',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    titik: 'bg-amber-500',
  },
  selesai: {
    label: 'Selesai',
    ringkas: 'Perbaikan telah selesai',
    warna: '#16A34A',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    titik: 'bg-emerald-500',
  },
  diarsipkan: {
    label: 'Diarsipkan',
    ringkas: 'Laporan ditutup dan diarsipkan',
    warna: '#94A3B8',
    badge: 'bg-slate-100 text-slate-500 ring-slate-200',
    titik: 'bg-slate-300',
  },
}

export const URUTAN_STATUS = [
  'menunggu_verifikasi',
  'valid',
  'ditugaskan',
  'dalam_perbaikan',
  'menunggu_verifikasi_akhir',
  'selesai',
  'ditolak',
  'diarsipkan',
]

export const STATUS_AKTIF = ['menunggu_verifikasi', 'valid', 'ditugaskan', 'dalam_perbaikan', 'menunggu_verifikasi_akhir']

export const PRIORITAS_META = {
  tinggi: { label: 'Prioritas tinggi', singkat: 'Tinggi', warna: '#E11D48', badge: 'bg-rose-50 text-rose-700 ring-rose-200', bobot: 3 },
  sedang: { label: 'Prioritas sedang', singkat: 'Sedang', warna: '#D97706', badge: 'bg-amber-50 text-amber-700 ring-amber-200', bobot: 2 },
  rendah: { label: 'Prioritas rendah', singkat: 'Rendah', warna: '#64748B', badge: 'bg-slate-100 text-slate-600 ring-slate-200', bobot: 1 },
}

export const ROLE_META = {
  admin: { label: 'Admin Dishub', singkat: 'Admin', beranda: '/admin', badge: 'bg-brand-100 text-brand-800' },
  petugas: { label: 'Petugas Lapangan', singkat: 'Petugas', beranda: '/petugas', badge: 'bg-gold-100 text-gold-800' },
  pelapor: { label: 'Masyarakat', singkat: 'Pelapor', beranda: '/pelapor', badge: 'bg-emerald-50 text-emerald-700' },
}

export const JENIS_KERUSAKAN = [
  { nama: 'Jalan berlubang', keterangan: 'Lubang pada permukaan aspal' },
  { nama: 'Aspal retak/mengelupas', keterangan: 'Retak, bergelombang, atau terkelupas' },
  { nama: 'Jalan amblas', keterangan: 'Badan jalan turun atau longsor' },
  { nama: 'Rambu/marka rusak', keterangan: 'Rambu roboh atau marka memudar' },
  { nama: 'Lainnya', keterangan: 'Kerusakan lain di badan jalan' },
]

// 15 kecamatan Kota Pekanbaru (Perda No. 2 Tahun 2020, berlaku sejak 2021)
export const KECAMATAN_PEKANBARU = [
  'Binawidya',
  'Bukit Raya',
  'Kulim',
  'Lima Puluh',
  'Marpoyan Damai',
  'Payung Sekaki',
  'Pekanbaru Kota',
  'Rumbai',
  'Rumbai Barat',
  'Rumbai Timur',
  'Sail',
  'Senapelan',
  'Sukajadi',
  'Tenayan Raya',
  'Tuah Madani',
]

// Nama lama atau ejaan lain yang masih sering muncul pada data peta
export const ALIAS_KECAMATAN = {
  'rumbai pesisir': 'Rumbai Barat',
  limapuluh: 'Lima Puluh',
}

export const TITIK_PUSAT_PEKANBARU = { lat: 0.5071, lng: 101.4478 }

export const BATAS_UKURAN_FOTO_MB = 5
