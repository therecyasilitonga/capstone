/*
 * Aturan perpindahan status laporan, dipisah per peran.
 * Bentuknya: { peran: { statusSaatIni: [statusTujuanYangBoleh] } }
 *
 * Siklus lengkap:
 * menunggu_verifikasi       -> valid | ditolak                (admin)
 * valid                     -> ditugaskan                     (admin menugaskan petugas)
 * ditugaskan                -> dalam_perbaikan                (petugas mulai perbaikan)
 * dalam_perbaikan           -> menunggu_verifikasi_akhir      (petugas unggah bukti & lapor selesai)
 * menunggu_verifikasi_akhir -> selesai | dalam_perbaikan      (admin memverifikasi hasil / minta revisi)
 * selesai | ditolak         -> diarsipkan                     (admin)
 */
const ALUR_STATUS = {
  admin: {
    menunggu_verifikasi: ['valid', 'ditolak'],
    ditolak: ['valid', 'diarsipkan'],
    menunggu_verifikasi_akhir: ['selesai', 'dalam_perbaikan'],
    dalam_perbaikan: ['selesai', 'ditugaskan'],
    selesai: ['diarsipkan'],
  },
  petugas: {
    ditugaskan: ['dalam_perbaikan'],
    dalam_perbaikan: ['menunggu_verifikasi_akhir', 'selesai'],
  },
};

const LABEL_STATUS = {
  menunggu_verifikasi: 'Menunggu verifikasi',
  ditolak: 'Ditolak',
  valid: 'Valid',
  ditugaskan: 'Ditugaskan',
  dalam_perbaikan: 'Dalam perbaikan',
  menunggu_verifikasi_akhir: 'Menunggu verifikasi perbaikan',
  selesai: 'Selesai',
  diarsipkan: 'Diarsipkan',
};

const STATUS_AKTIF = [
  'menunggu_verifikasi',
  'valid',
  'ditugaskan',
  'dalam_perbaikan',
  'menunggu_verifikasi_akhir',
];

const PRIORITAS_VALID = ['rendah', 'sedang', 'tinggi'];

module.exports = { ALUR_STATUS, LABEL_STATUS, STATUS_AKTIF, PRIORITAS_VALID };
