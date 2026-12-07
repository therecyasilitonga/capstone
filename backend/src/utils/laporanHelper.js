const { Op } = require('sequelize');
const Laporan = require('../models/laporanModel');
const User = require('../models/userModel');
const KategoriKerusakan = require('../models/kategoriKerusakanModel');
const RiwayatStatus = require('../models/riwayatStatusModel');

const INCLUDE_DASAR = [
  { model: User, as: 'pelapor', attributes: ['id', 'nama', 'email'] },
  { model: User, as: 'petugas', attributes: ['id', 'nama', 'email'] },
  { model: KategoriKerusakan, as: 'kategori', attributes: ['id', 'nama_kategori'] },
];

// Mengubah instance Sequelize menjadi objek biasa dengan field jenis_kerusakan
function formatLaporan(instance) {
  const data = instance.toJSON();
  data.jenis_kerusakan = data.kategori?.nama_kategori || null;
  return data;
}

// Mengambil satu laporan beserta relasinya (dan riwayat status bila diminta)
async function ambilLaporanLengkap(id, { denganRiwayat = false } = {}) {
  const include = [...INCLUDE_DASAR];
  const options = { include };

  if (denganRiwayat) {
    include.push({
      model: RiwayatStatus,
      as: 'riwayat',
      include: [{ model: User, as: 'pengubah', attributes: ['id', 'nama', 'role'] }],
    });
    options.order = [[{ model: RiwayatStatus, as: 'riwayat' }, 'created_at', 'ASC']];
  }

  const laporan = await Laporan.findByPk(id, options);
  return laporan ? formatLaporan(laporan) : null;
}

// Jarak dua titik koordinat dalam meter (rumus haversine)
function jarakMeter(lat1, lng1, lat2, lng2) {
  const radius = 6371000;
  const rad = (derajat) => (derajat * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/*
 * Mencari laporan lain yang kemungkinan membahas kerusakan yang sama, yaitu
 * laporan aktif dalam radius tertentu. Dipakai admin saat memeriksa duplikasi.
 */
async function cariKemungkinanDuplikat(laporan, radiusMeter = 100) {
  const selisih = 0.0015; // kotak pembatas kasar (sekitar 165 m) agar query tetap ringan
  const kandidat = await Laporan.findAll({
    where: {
      id: { [Op.ne]: laporan.id },
      lokasi_lat: { [Op.between]: [laporan.lokasi_lat - selisih, laporan.lokasi_lat + selisih] },
      lokasi_lng: { [Op.between]: [laporan.lokasi_lng - selisih, laporan.lokasi_lng + selisih] },
      status: { [Op.notIn]: ['ditolak', 'diarsipkan'] },
    },
    include: [{ model: KategoriKerusakan, as: 'kategori', attributes: ['nama_kategori'] }],
    order: [['created_at', 'DESC']],
    limit: 20,
  });

  return kandidat
    .map((item) => ({
      id: item.id,
      jenis_kerusakan: item.kategori?.nama_kategori || null,
      status: item.status,
      deskripsi: item.deskripsi,
      created_at: item.created_at,
      jarak_meter: Math.round(
        jarakMeter(laporan.lokasi_lat, laporan.lokasi_lng, item.lokasi_lat, item.lokasi_lng)
      ),
    }))
    .filter((item) => item.jarak_meter <= radiusMeter)
    .sort((a, b) => a.jarak_meter - b.jarak_meter)
    .slice(0, 5);
}

module.exports = { INCLUDE_DASAR, formatLaporan, ambilLaporanLengkap, cariKemungkinanDuplikat };
