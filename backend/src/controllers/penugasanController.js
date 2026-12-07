const sequelize = require('../config/database');
const Laporan = require('../models/laporanModel');
const User = require('../models/userModel');
const KategoriKerusakan = require('../models/kategoriKerusakanModel');
const RiwayatStatus = require('../models/riwayatStatusModel');
const { successResponse, errorResponse } = require('../utils/responseFormatter');
const { kirimDanCatatNotifikasi } = require('../utils/notifikasiService');
const { ambilLaporanLengkap } = require('../utils/laporanHelper');

async function assignPetugas(req, res) {
  try {
    const { id_petugas } = req.body;
    const catatan = (req.body.catatan || '').trim();

    if (!id_petugas) {
      return errorResponse(res, 400, 'Petugas yang ditugaskan wajib dipilih');
    }

    const petugas = await User.findOne({ where: { id: id_petugas, role: 'petugas' } });
    if (!petugas) {
      return errorResponse(res, 404, 'Petugas tidak ditemukan atau bukan bagian dari role petugas');
    }

    const laporan = await Laporan.findByPk(req.params.id, {
      include: [
        { model: User, as: 'pelapor', attributes: ['id', 'nama', 'email'] },
        { model: KategoriKerusakan, as: 'kategori', attributes: ['id', 'nama_kategori'] },
      ],
    });
    if (!laporan) {
      return errorResponse(res, 404, 'Laporan tidak ditemukan');
    }

    // Laporan berstatus ditugaskan masih boleh dialihkan selama perbaikan belum dimulai
    if (!['valid', 'ditugaskan'].includes(laporan.status)) {
      return errorResponse(res, 400, 'Hanya laporan berstatus valid yang bisa ditugaskan ke petugas');
    }
    if (laporan.status === 'ditugaskan' && laporan.id_petugas === petugas.id) {
      return errorResponse(res, 400, 'Laporan ini sudah ditugaskan kepada petugas tersebut');
    }

    const statusSebelumnya = laporan.status;
    const dialihkan = statusSebelumnya === 'ditugaskan';

    await sequelize.transaction(async (transaction) => {
      laporan.id_petugas = petugas.id;
      laporan.status = 'ditugaskan';
      await laporan.save({ transaction });

      const keterangan = dialihkan
        ? `Tugas dialihkan kepada ${petugas.nama}`
        : `Ditugaskan kepada ${petugas.nama}`;

      await RiwayatStatus.create(
        {
          id_laporan: laporan.id,
          status_sebelumnya: statusSebelumnya,
          status_baru: 'ditugaskan',
          diubah_oleh: req.user.id,
          catatan: catatan ? `${keterangan}. ${catatan}` : keterangan,
        },
        { transaction }
      );
    });

    const rincianPenugasan = {
      id_laporan: laporan.id,
      jenis_kerusakan: laporan.kategori?.nama_kategori || null,
      kecamatan: laporan.kecamatan || '-',
      nama_petugas: petugas.nama,
      koordinat: `${laporan.lokasi_lat}, ${laporan.lokasi_lng}`,
      status: 'ditugaskan',
      catatan: catatan ? `Catatan admin: ${catatan}` : `Ditugaskan kepada ${petugas.nama}`,
    };

    // Kirim notifikasi penugasan kepada petugas
    await kirimDanCatatNotifikasi({
      id_user: petugas.id,
      emailTujuan: petugas.email,
      id_laporan: laporan.id,
      judul: `[Dishub Pekanbaru] Penugasan Baru: Laporan #${laporan.id}`,
      pesan: `Halo ${petugas.nama},\n\nAnda mendapat penugasan baru dari admin untuk menangani perbaikan laporan kerusakan jalan #${laporan.id} di koordinat (${laporan.lokasi_lat}, ${laporan.lokasi_lng}).${
        catatan ? `\n\nCatatan admin: ${catatan}` : ''
      }\n\nSilakan cek detail tugas di aplikasi dan lakukan tindakan penanganan di lokasi.`,
      status: 'ditugaskan',
      rincian: { ...rincianPenugasan, tujuan_peran: 'petugas' },
      kirimEmail: Boolean(petugas.email && !petugas.email.endsWith('@dishubpekanbaru.go.id')),
    });

    // Kirim notifikasi kepada pelapor bahwa laporan sudah ditugaskan
    if (laporan.pelapor) {
      await kirimDanCatatNotifikasi({
        id_user: laporan.pelapor.id,
        emailTujuan: laporan.pelapor.email,
        id_laporan: laporan.id,
        judul: `[Dishub Pekanbaru] Laporan #${laporan.id} Telah Ditugaskan ke Petugas`,
        pesan: `Halo ${laporan.pelapor.nama || 'Pelapor'},\n\nKabar baik! Laporan kerusakan jalan Anda telah ${
          dialihkan ? 'dialihkan dan ' : ''
        }ditugaskan kepada petugas lapangan (${petugas.nama}) untuk segera ditindaklanjuti dan dilakukan perbaikan di lokasi.${
          catatan ? `\n\nCatatan: ${catatan}` : ''
        }`,
        status: 'ditugaskan',
        rincian: rincianPenugasan,
      });
    }

    const data = await ambilLaporanLengkap(laporan.id, { denganRiwayat: true });
    return successResponse(res, 200, 'Petugas berhasil ditugaskan', data);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function getDaftarPetugas(req, res) {
  try {
    const daftarPetugas = await User.findAll({
      where: { role: 'petugas' },
      attributes: [
        'id',
        'nama',
        'email',
        [
          sequelize.literal(
            sequelize.getDialect() === 'postgres'
              ? `(SELECT COUNT(*)::int FROM laporan l WHERE l.id_petugas = "User"."id" AND l.status IN ('ditugaskan','dalam_perbaikan'))`
              : `(SELECT COUNT(*) FROM laporan l WHERE l.id_petugas = "User"."id" AND l.status IN ('ditugaskan','dalam_perbaikan'))`
          ),
          'tugas_aktif',
        ],
      ],
      order: [['nama', 'ASC']],
    });

    return successResponse(res, 200, 'Daftar petugas berhasil diambil', daftarPetugas);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

module.exports = { assignPetugas, getDaftarPetugas };
