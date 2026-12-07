/*
 * Seeder basis data.
 *
 *   npm run seed        -> membuat akun admin dan kategori kerusakan (aman diulang)
 *   npm run seed:demo   -> ditambah akun petugas/pelapor contoh dan +40 laporan contoh
 *                          agar dashboard terisi saat demo atau sidang
 *
 * Akun bawaan:
 *   admin   : admin@dishubpekanbaru.go.id   / admin123
 *   petugas : petugas1..3@dishubpekanbaru.go.id / demo123   (hanya pada --demo)
 *   pelapor : warga1..3@contoh.id               / demo123   (hanya pada --demo)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const sequelize = require('../src/config/database');
const User = require('../src/models/userModel');
const KategoriKerusakan = require('../src/models/kategoriKerusakanModel');
const Laporan = require('../src/models/laporanModel');
const RiwayatStatus = require('../src/models/riwayatStatusModel');

const MODE_DEMO = process.argv.includes('--demo');

const KATEGORI = [
  'Jalan berlubang',
  'Aspal retak/mengelupas',
  'Jalan amblas',
  'Rambu/marka rusak',
  'Lainnya',
];

const PRIORITAS_KATEGORI = {
  'Jalan berlubang': 'tinggi',
  'Jalan amblas': 'tinggi',
  'Aspal retak/mengelupas': 'sedang',
  'Rambu/marka rusak': 'sedang',
  Lainnya: 'rendah',
};

// Titik pusat perkiraan tiap kecamatan di Kota Pekanbaru (untuk data contoh)
const KECAMATAN = [
  ['Sukajadi', 0.52, 101.44],
  ['Pekanbaru Kota', 0.53, 101.45],
  ['Sail', 0.52, 101.46],
  ['Lima Puluh', 0.54, 101.45],
  ['Senapelan', 0.535, 101.425],
  ['Rumbai', 0.57, 101.43],
  ['Rumbai Barat', 0.57, 101.39],
  ['Rumbai Timur', 0.59, 101.47],
  ['Payung Sekaki', 0.49, 101.4],
  ['Marpoyan Damai', 0.49, 101.46],
  ['Bukit Raya', 0.515, 101.48],
  ['Tenayan Raya', 0.495, 101.52],
  ['Kulim', 0.53, 101.56],
  ['Tuah Madani', 0.47, 101.4],
  ['Binawidya', 0.45, 101.37],
];

const DESKRIPSI = {
  'Jalan berlubang': [
    'Lubang sedalam kurang lebih 15 cm di lajur kiri, membahayakan pengendara sepeda motor terutama saat malam hari.',
    'Terdapat beberapa lubang besar di dekat persimpangan yang tergenang air ketika hujan sehingga sulit terlihat.',
    'Aspal berlubang di tengah jalan, kendaraan harus memperlambat laju dan sering terjadi antrean.',
  ],
  'Aspal retak/mengelupas': [
    'Permukaan aspal retak memanjang dan mulai mengelupas sepanjang sekitar 20 meter.',
    'Lapisan aspal terkelupas dan menyisakan kerikil lepas yang licin bagi pengendara motor.',
  ],
  'Jalan amblas': [
    'Badan jalan amblas di sisi kanan setelah hujan deras, dikhawatirkan semakin melebar.',
    'Jalan turun sekitar 30 cm di atas saluran drainase, kendaraan roda dua rawan terperosok.',
  ],
  'Rambu/marka rusak': [
    'Marka jalan sudah memudar sehingga garis pembatas lajur tidak terlihat jelas.',
    'Rambu batas kecepatan roboh dan tergeletak di pinggir jalan.',
  ],
  Lainnya: [
    'Tutup saluran drainase di bahu jalan hilang dan menyisakan lubang terbuka.',
    'Bahu jalan tergerus sehingga lebar efektif jalan berkurang.',
  ],
};

// Pembangkit angka acak deterministik supaya data contoh selalu sama
function buatAcak(seed) {
  let nilai = seed;
  return () => {
    nilai = (nilai * 1664525 + 1013904223) % 4294967296;
    return nilai / 4294967296;
  };
}

async function buatAkun(nama, email, password, role) {
  const [user] = await User.findOrCreate({
    where: { email },
    defaults: { nama, password: await bcrypt.hash(password, 10), role },
  });
  return user;
}

const PENGGUNA_AWAL = [
  { nama: 'Administrator Dishub', email: 'admin@dishubpekanbaru.go.id', password: 'admin123', role: 'admin' },
  { nama: 'Muhammad Haikal', email: 'petugas@dishubpekanbaru.go.id', password: 'petugas', role: 'petugas' },
  { nama: 'Therecya Silitonga', email: 'therecyasilitonga@gmail.com', password: '233510300', role: 'pelapor' },
  { nama: 'Fhelia Zahwa', email: 'fheliazahwa@gmail.com', password: '233510925', role: 'pelapor' },
  { nama: 'Dela Azahra', email: 'delaazahra@gmail.com', password: '233510200', role: 'pelapor' },
];

async function seedDasar() {
  for (const p of PENGGUNA_AWAL) {
    const userAda = await User.findOne({ where: { email: p.email } });
    if (!userAda) {
      await User.create(p);
    }
  }
  for (const nama of KATEGORI) {
    await KategoriKerusakan.findOrCreate({ where: { nama_kategori: nama } });
  }
  console.log('Akun pengguna dan kategori kerusakan siap.');
}

async function seedDemo() {
  const petugas = [];
  for (const [i, nama] of ['Budi Santoso', 'Rahmat Hidayat', 'Dedi Kurniawan'].entries()) {
    petugas.push(await buatAkun(nama, `petugas${i + 1}@dishubpekanbaru.go.id`, 'demo123', 'petugas'));
  }
  const pelapor = [];
  for (const [i, nama] of ['Siti Aminah', 'Andi Wijaya', 'Nurul Fadhilah'].entries()) {
    pelapor.push(await buatAkun(nama, `warga${i + 1}@contoh.id`, 'demo123', 'pelapor'));
  }
  const admin = await User.findOne({ where: { email: 'admin@dishubpekanbaru.go.id' } });

  const jumlah = await Laporan.count({
    where: { id_pelapor: pelapor.map((p) => p.id) }
  });
  if (jumlah > 0) {
    console.log(`Data contoh sudah ada (${jumlah} laporan), pembuatan laporan dilewati.`);
    return;
  }

  const kategori = {};
  for (const k of await KategoriKerusakan.findAll()) kategori[k.nama_kategori] = k.id;

  const acak = buatAcak(2026);
  const pilih = (daftar) => daftar[Math.floor(acak() * daftar.length)];
  const STATUS_AKHIR = [
    'menunggu_verifikasi', 'menunggu_verifikasi', 'menunggu_verifikasi', 'menunggu_verifikasi',
    'ditolak', 'ditolak',
    'valid', 'valid', 'valid',
    'ditugaskan', 'ditugaskan', 'ditugaskan',
    'dalam_perbaikan', 'dalam_perbaikan', 'dalam_perbaikan',
    'selesai', 'selesai', 'selesai', 'selesai', 'selesai', 'selesai', 'selesai', 'selesai',
    'diarsipkan', 'diarsipkan', 'diarsipkan', 'diarsipkan', 'diarsipkan',
  ];
  const JENIS = [
    'Jalan berlubang', 'Jalan berlubang', 'Jalan berlubang', 'Aspal retak/mengelupas',
    'Aspal retak/mengelupas', 'Jalan amblas', 'Rambu/marka rusak', 'Lainnya',
  ];
  const ULASAN = [
    'Penanganannya cepat, terima kasih Dishub.',
    'Sudah diperbaiki dengan rapi.',
    'Hasil perbaikan bagus, jalan kembali nyaman dilewati.',
    'Cukup baik, hanya agak lama menunggu.',
    '',
  ];

  const sekarang = Date.now();
  const JAM = 3600 * 1000;
  const TOTAL = 44;
  let dibuat = 0;

  for (let i = 0; i < TOTAL; i += 1) {
    const status = STATUS_AKHIR[i % STATUS_AKHIR.length];
    const jenis = pilih(JENIS);
    const [namaKec, latPusat, lngPusat] = pilih(KECAMATAN);
    const lat = latPusat + (acak() - 0.5) * 0.016;
    const lng = lngPusat + (acak() - 0.5) * 0.016;
    const pelaporIni = pilih(pelapor);
    const petugasIni = pilih(petugas);

    // laporan tersebar dalam 5 bulan terakhir; yang masih berjalan dibuat lebih baru
    const masihBerjalan = ['menunggu_verifikasi', 'valid', 'ditugaskan', 'dalam_perbaikan'].includes(status);
    const umurHari = masihBerjalan ? 1 + acak() * 14 : 12 + acak() * 140;
    const waktuLapor = sekarang - umurHari * 24 * JAM;

    // rangkaian riwayat: [statusLama, statusBaru, jamSetelahSebelumnya, catatan, pelaku]
    const langkah = [[null, 'menunggu_verifikasi', 0, 'Laporan dikirim oleh pelapor', pelaporIni.id]];
    const urutan = {
      menunggu_verifikasi: [],
      ditolak: [['menunggu_verifikasi', 'ditolak', 6 + acak() * 20, 'Lokasi tidak sesuai dengan foto yang dilampirkan', admin.id]],
      valid: [['menunggu_verifikasi', 'valid', 6 + acak() * 20, null, admin.id]],
    };
    urutan.ditugaskan = [...urutan.valid, ['valid', 'ditugaskan', 4 + acak() * 12, `Ditugaskan kepada ${petugasIni.nama}`, admin.id]];
    urutan.dalam_perbaikan = [...urutan.ditugaskan, ['ditugaskan', 'dalam_perbaikan', 10 + acak() * 36, 'Tim menuju lokasi', petugasIni.id]];
    urutan.selesai = [...urutan.dalam_perbaikan, ['dalam_perbaikan', 'selesai', 24 + acak() * 96, 'Perbaikan selesai dikerjakan', petugasIni.id]];
    urutan.diarsipkan = [...urutan.selesai, ['selesai', 'diarsipkan', 48 + acak() * 100, null, admin.id]];
    langkah.push(...urutan[status]);

    const baris = await Laporan.create({
      id_pelapor: pelaporIni.id,
      id_kategori: kategori[jenis],
      id_petugas: ['ditugaskan', 'dalam_perbaikan', 'selesai', 'diarsipkan'].includes(status) ? petugasIni.id : null,
      kecamatan: namaKec,
      deskripsi: pilih(DESKRIPSI[jenis]),
      lokasi_lat: lat,
      lokasi_lng: lng,
      status: 'menunggu_verifikasi',
      prioritas: PRIORITAS_KATEGORI[jenis],
      created_at: new Date(waktuLapor),
      updated_at: new Date(waktuLapor),
    });

    let waktu = waktuLapor;
    for (const [lama, baru, jam, catatan, pelaku] of langkah) {
      waktu += jam * JAM;
      await RiwayatStatus.create({
        id_laporan: baris.id,
        status_sebelumnya: lama,
        status_baru: baru,
        catatan,
        diubah_oleh: pelaku,
        created_at: new Date(waktu),
      });
    }

    const rating = ['selesai', 'diarsipkan'].includes(status) && acak() > 0.35 ? 3 + Math.floor(acak() * 3) : null;
    await baris.update({
      status,
      updated_at: new Date(waktu),
      rating,
      ulasan: rating ? pilih(ULASAN) || null : null,
    });
    dibuat += 1;
  }

  console.log(`Data contoh dibuat: ${dibuat} laporan, 3 petugas, 3 pelapor.`);
}

async function jalankan() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    if (sequelize.getDialect() === 'postgres') {
      await sequelize.query(
        `ALTER TABLE laporan ADD COLUMN IF NOT EXISTS rating SMALLINT, ADD COLUMN IF NOT EXISTS ulasan TEXT`
      );
    }
    await seedDasar();
    if (MODE_DEMO) await seedDemo();
    console.log('Seeder selesai.');
  } catch (error) {
    console.error('Seeder gagal:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

jalankan();
