/**
 * Skrip Uji Coba Pengiriman Email (Mode Simulasi / Brevo / SMTP)
 *
 * Cara menjalankan:
 *   cd backend
 *   node tests/test-email.js [email_tujuan_opsional]
 *
 * Atau:
 *   npm run test:email lieteyee@gmail.com
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const {
  verifikasiKoneksiEmail,
  kirimDanCatatNotifikasi,
  deteksiProvider,
  parseEmailFrom,
} = require('../src/utils/notifikasiService');
const User = require('../src/models/userModel');

async function main() {
  console.log('\n======================================================');
  console.log('   UJI COBA INTEGRASI EMAIL - DISHUB PEKANBARU');
  console.log('======================================================\n');

  const provider = deteksiProvider();
  const from = parseEmailFrom().raw;

  console.log('1. Status Konfigurasi Email:');
  console.log(`   - Mode / Provider : ${provider.toUpperCase()}`);
  console.log(`   - Pengirim (From) : ${from}`);
  console.log('------------------------------------------------------');

  console.log('\n2. Memeriksa Koneksi Layanan Email...');
  const cek = await verifikasiKoneksiEmail();
  if (!cek.terhubung) {
    console.log(`\n\u2717 GAGAL: ${cek.pesan}`);
    process.exit(1);
  }
  console.log(`\u2713 ${cek.pesan}`);

  const argTarget = process.argv[2];
  const emailTujuan = argTarget || parseEmailFrom().email;

  console.log(`\n3. Mengirim Notifikasi Uji Coba ke: ${emailTujuan}...`);

  const userTarget = await User.findOne({ where: { email: emailTujuan.toLowerCase() } }).catch(() => null);
  const hasilKirim = await kirimDanCatatNotifikasi({
    id_user: userTarget?.id ?? null,
    emailTujuan,
    judul: '[Dishub Pekanbaru] Uji Coba Notifikasi Email Laporan Berhasil!',
    pesan: `Halo ${userTarget?.nama || 'Pengguna'},\n\nIni adalah notifikasi email uji coba dari Sistem Pelaporan Kerusakan Jalan Dishub Kota Pekanbaru.\n\nSetiap perkembangan verifikasi laporan dan proses perbaikan di lapangan akan otomatis menghasilkan notifikasi email seperti ini.\n\nWaktu pengujian: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB.`,
    status: 'selesai',
    rincian: {
      id_laporan: 'TEST-001',
      jenis_kerusakan: 'Uji Coba Notifikasi Verifikasi & Perbaikan',
      status: 'selesai',
      kecamatan: 'Pekanbaru Kota',
      catatan:
        provider === 'simulasi'
          ? 'Berhasil diproses melalui Mode Simulasi Email (tersedia di Kotak Masuk Web).'
          : 'Terkirim melalui layanan email aktif.',
    },
  });

  if (hasilKirim.terkirim) {
    console.log('\n======================================================');
    console.log(
      hasilKirim.simulasi
        ? '   \u2713 SUKSES! SIMULASI EMAIL BERHASIL DIBUAT!'
        : '   \u2713 SUKSES! EMAIL BERHASIL TERKIRIM!'
    );
    console.log('======================================================');
    console.log(`ID Pesan    : ${hasilKirim.info?.messageId}`);
    console.log(`Dari        : ${from}`);
    console.log(`Tujuan      : ${emailTujuan}`);
    console.log(`Mode        : ${hasilKirim.mode}`);
    if (hasilKirim.simulasi) {
      console.log('Keterangan  : Pratinjau HTML email siap dibuka di Kotak Masuk Web (Profil / Lonceng Notifikasi).\n');
    }
    process.exit(0);
  } else {
    console.log('\n\u2717 PENGIRIMAN GAGAL:');
    console.log(hasilKirim.error || hasilKirim.alasan);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Terjadi galat tak terduga:', err);
  process.exit(1);
});
