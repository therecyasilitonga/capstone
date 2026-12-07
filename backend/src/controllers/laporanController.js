const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Laporan = require('../models/laporanModel');
const User = require('../models/userModel');
const KategoriKerusakan = require('../models/kategoriKerusakanModel');
const RiwayatStatus = require('../models/riwayatStatusModel');
const { successResponse, errorResponse } = require('../utils/responseFormatter');
const { kirimDanCatatNotifikasi, pesanPerubahanStatus } = require('../utils/notifikasiService');
const { ALUR_STATUS, LABEL_STATUS, PRIORITAS_VALID } = require('../utils/statusAlur');
const {
  INCLUDE_DASAR,
  formatLaporan,
  ambilLaporanLengkap,
  cariKemungkinanDuplikat,
} = require('../utils/laporanHelper');

// Prioritas otomatis berdasarkan jenis kerusakan
function tentukanPrioritas(namaKategori) {
  const prioritasTinggi = ['Jalan berlubang', 'Jalan amblas'];
  const prioritasRendah = ['Lainnya'];

  if (prioritasTinggi.includes(namaKategori)) return 'tinggi';
  if (prioritasRendah.includes(namaKategori)) return 'rendah';
  return 'sedang';
}

// Pelapor hanya boleh melihat laporannya sendiri, petugas hanya tugasnya sendiri
function bolehMengakses(user, laporan) {
  if (user.role === 'admin') return true;
  if (user.role === 'pelapor') return laporan.id_pelapor === user.id;
  if (user.role === 'petugas') return laporan.id_petugas === user.id;
  return false;
}

async function getAll(req, res) {
  try {
    const { status, prioritas, kecamatan, id_petugas, id_pelapor } = req.query;
    const where = {};

    // Pembatasan berdasarkan peran dilakukan di server, bukan oleh parameter dari klien
    if (req.user.role === 'pelapor') {
      where.id_pelapor = req.user.id;
    } else if (req.user.role === 'petugas') {
      where.id_petugas = req.user.id;
    } else {
      if (id_pelapor) where.id_pelapor = id_pelapor;
      if (id_petugas) where.id_petugas = id_petugas;
    }

    if (status) where.status = status.includes(',') ? { [Op.in]: status.split(',') } : status;
    if (prioritas) where.prioritas = prioritas;
    if (kecamatan) where.kecamatan = kecamatan;

    const daftarLaporan = await Laporan.findAll({
      where,
      include: INCLUDE_DASAR,
      order: [['created_at', 'DESC']],
      limit: 2000,
    });

    return successResponse(res, 200, 'Daftar laporan berhasil diambil', daftarLaporan.map(formatLaporan));
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function getById(req, res) {
  try {
    const data = await ambilLaporanLengkap(req.params.id, { denganRiwayat: true });

    if (!data) {
      return errorResponse(res, 404, 'Laporan tidak ditemukan');
    }
    if (!bolehMengakses(req.user, data)) {
      return errorResponse(res, 403, 'Anda tidak memiliki akses ke laporan ini');
    }

    // Pemeriksaan duplikasi hanya relevan bagi admin saat laporan belum diputuskan
    if (req.user.role === 'admin' && ['menunggu_verifikasi', 'ditolak'].includes(data.status)) {
      data.kemungkinan_duplikat = await cariKemungkinanDuplikat(data);
    }

    return successResponse(res, 200, 'Detail laporan berhasil diambil', data);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function create(req, res) {
  try {
    const { jenis_kerusakan, deskripsi, kecamatan } = req.body;
    const lat = Number(req.body.lokasi_lat);
    const lng = Number(req.body.lokasi_lng);

    if (!jenis_kerusakan || !deskripsi || !req.body.lokasi_lat || !req.body.lokasi_lng) {
      return errorResponse(res, 400, 'Jenis kerusakan, deskripsi, dan titik lokasi wajib diisi');
    }
    if (deskripsi.trim().length < 10) {
      return errorResponse(res, 400, 'Deskripsi minimal 10 karakter');
    }
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -11 || lat > 6 || lng < 95 || lng > 141) {
      return errorResponse(res, 400, 'Titik lokasi berada di luar wilayah Indonesia');
    }

    const [kategori] = await KategoriKerusakan.findOrCreate({
      where: { nama_kategori: jenis_kerusakan },
    });

    const fotoUrl = req.file ? `/uploads/laporan/${req.file.filename}` : null;

    const laporanBaru = await sequelize.transaction(async (transaction) => {
      const dibuat = await Laporan.create(
        {
          id_pelapor: req.user.id,
          id_kategori: kategori.id,
          kecamatan: kecamatan || null,
          deskripsi: deskripsi.trim(),
          lokasi_lat: lat,
          lokasi_lng: lng,
          foto_url: fotoUrl,
          status: 'menunggu_verifikasi',
          prioritas: tentukanPrioritas(jenis_kerusakan),
        },
        { transaction }
      );

      await RiwayatStatus.create(
        {
          id_laporan: dibuat.id,
          status_sebelumnya: null,
          status_baru: 'menunggu_verifikasi',
          catatan: 'Laporan dikirim oleh pelapor',
          diubah_oleh: req.user.id,
        },
        { transaction }
      );

      return dibuat;
    });

    const data = await ambilLaporanLengkap(laporanBaru.id);

    // Kirim notifikasi email & dalam aplikasi sebagai konfirmasi penerimaan laporan kepada pelapor
    if (data.pelapor) {
      await kirimDanCatatNotifikasi({
        id_user: data.pelapor.id,
        emailTujuan: data.pelapor.email,
        id_laporan: laporanBaru.id,
        judul: `[Dishub Pekanbaru] Laporan #${laporanBaru.id} Berhasil Diterima`,
        pesan: `Halo ${data.pelapor.nama || 'Warga'},\n\nTerima kasih atas laporan Anda. Laporan kerusakan jalan Anda telah kami terima di sistem dan saat ini berstatus "Menunggu Verifikasi" oleh tim Dinas Perhubungan Kota Pekanbaru.\n\nSetiap perkembangan verifikasi dan proses perbaikan akan selalu diinformasikan ke email ini.`,
        status: 'menunggu_verifikasi',
        rincian: {
          id_laporan: laporanBaru.id,
          jenis_kerusakan,
          kecamatan: kecamatan || '-',
          koordinat: `${lat}, ${lng}`,
          status: 'menunggu_verifikasi',
          catatan: 'Laporan baru telah berhasil masuk ke sistem.',
        },
      });
    }

    // Beri notifikasi ke semua admin bahwa ada laporan baru masuk
    User.findAll({ where: { role: 'admin' }, attributes: ['id', 'nama', 'email'] })
      .then((admins) =>
        Promise.all(
          admins.map((admin) =>
            kirimDanCatatNotifikasi({
              id_user: admin.id,
              emailTujuan: admin.email,
              id_laporan: laporanBaru.id,
              judul: `[Dishub Pekanbaru] Laporan Baru #${laporanBaru.id} Menunggu Verifikasi`,
              pesan: `Halo ${admin.nama || 'Admin'},\n\nTerdapat laporan baru (${jenis_kerusakan}) dari ${data.pelapor?.nama || 'Pelapor'} di Kecamatan ${kecamatan || '-'} yang menunggu verifikasi Anda.`,
              status: 'menunggu_verifikasi',
              rincian: {
                id_laporan: laporanBaru.id,
                jenis_kerusakan,
                kecamatan: kecamatan || '-',
                koordinat: `${lat}, ${lng}`,
                tujuan_peran: 'admin',
              },
              kirimEmail: Boolean(admin.email && !admin.email.endsWith('@dishubpekanbaru.go.id')),
            })
          )
        )
      )
      .catch((err) => console.error('Gagal kirim notifikasi admin laporan baru:', err));

    return successResponse(res, 201, 'Laporan berhasil dikirim', data);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function updateStatus(req, res) {
  try {
    const { status, prioritas } = req.body;
    const catatan = (req.body.catatan || '').trim();
    const peran = req.user.role;

    if (!status) {
      return errorResponse(res, 400, 'Status baru wajib diisi');
    }

    const laporan = await Laporan.findByPk(req.params.id, {
      include: [
        { model: User, as: 'pelapor', attributes: ['id', 'nama', 'email'] },
        { model: User, as: 'petugas', attributes: ['id', 'nama', 'email'] },
        { model: KategoriKerusakan, as: 'kategori', attributes: ['id', 'nama_kategori'] },
      ],
    });

    if (!laporan) {
      return errorResponse(res, 404, 'Laporan tidak ditemukan');
    }
    if (peran === 'petugas' && laporan.id_petugas !== req.user.id) {
      return errorResponse(res, 403, 'Laporan ini bukan tugas Anda');
    }

    const statusDiizinkan = (ALUR_STATUS[peran] || {})[laporan.status] || [];
    if (!statusDiizinkan.includes(status)) {
      return errorResponse(
        res,
        400,
        `Status "${LABEL_STATUS[laporan.status] || laporan.status}" tidak dapat diubah menjadi "${
          LABEL_STATUS[status] || status
        }"`
      );
    }

    if (status === 'ditolak' && catatan.length < 5) {
      return errorResponse(res, 400, 'Alasan penolakan wajib diisi (minimal 5 karakter)');
    }
    if (peran === 'petugas' && ['menunggu_verifikasi_akhir', 'selesai'].includes(status) && !laporan.bukti_url) {
      return errorResponse(res, 400, 'Unggah foto bukti perbaikan terlebih dahulu');
    }
    if (prioritas !== undefined && prioritas !== '') {
      if (peran !== 'admin' || !PRIORITAS_VALID.includes(prioritas)) {
        return errorResponse(res, 400, 'Prioritas tidak valid');
      }
    }

    const statusSebelumnya = laporan.status;

    await sequelize.transaction(async (transaction) => {
      laporan.status = status;
      if (peran === 'admin' && status === 'valid' && prioritas) laporan.prioritas = prioritas;
      await laporan.save({ transaction });

      await RiwayatStatus.create(
        {
          id_laporan: laporan.id,
          status_sebelumnya: statusSebelumnya,
          status_baru: status,
          catatan: catatan || null,
          diubah_oleh: req.user.id,
        },
        { transaction }
      );
    });

    const jenisKerusakan = laporan.kategori?.nama_kategori || null;
    const rincianUmum = {
      id_laporan: laporan.id,
      jenis_kerusakan: jenisKerusakan,
      kecamatan: laporan.kecamatan || '-',
      nama_petugas: laporan.petugas?.nama || null,
      koordinat: `${laporan.lokasi_lat}, ${laporan.lokasi_lng}`,
      status,
      catatan: catatan || null,
    };

    if (laporan.pelapor) {
      const namaStatus = LABEL_STATUS[status] || status;
      let subjekPelapor = `[Dishub Pekanbaru] Pembaruan Status Laporan #${laporan.id}: ${namaStatus}`;
      if (status === 'valid') {
        subjekPelapor = `[Dishub Pekanbaru] Laporan #${laporan.id} Telah Diverifikasi (VALID)`;
      } else if (status === 'ditolak') {
        subjekPelapor = `[Dishub Pekanbaru] Hasil Verifikasi Laporan #${laporan.id}: Ditolak`;
      } else if (status === 'dalam_perbaikan' && statusSebelumnya === 'menunggu_verifikasi_akhir') {
        subjekPelapor = `[Dishub Pekanbaru] Progres Perbaikan Laporan #${laporan.id}: Perbaikan Ulang (Revisi)`;
      } else if (status === 'dalam_perbaikan') {
        subjekPelapor = `[Dishub Pekanbaru] Proses Perbaikan Laporan #${laporan.id} Sedang Dikerjakan`;
      } else if (status === 'menunggu_verifikasi_akhir') {
        subjekPelapor = `[Dishub Pekanbaru] Perbaikan Laporan #${laporan.id} Menunggu Verifikasi Admin`;
      } else if (status === 'selesai') {
        subjekPelapor = `[Dishub Pekanbaru] Verifikasi Selesai: Laporan #${laporan.id} Telah Diperbaiki!`;
      }

      await kirimDanCatatNotifikasi({
        id_user: laporan.pelapor.id,
        emailTujuan: laporan.pelapor.email,
        id_laporan: laporan.id,
        judul: subjekPelapor,
        pesan: `Halo ${laporan.pelapor.nama || 'Pelapor'},\n\n${pesanPerubahanStatus(status, catatan, statusSebelumnya)}`,
        status,
        rincian: rincianUmum,
      });
    }

    // Notifikasi ke Admin ketika petugas mengirim laporan penyelesaian untuk verifikasi akhir
    if (status === 'menunggu_verifikasi_akhir') {
      User.findAll({ where: { role: 'admin' }, attributes: ['id', 'nama', 'email'] })
        .then((admins) =>
          Promise.all(
            admins.map((admin) =>
              kirimDanCatatNotifikasi({
                id_user: admin.id,
                emailTujuan: admin.email,
                id_laporan: laporan.id,
                judul: `[Dishub Pekanbaru] Perbaikan Laporan #${laporan.id} Menunggu Verifikasi Anda`,
                pesan: `Halo ${admin.nama || 'Admin'},\n\nPetugas (${laporan.petugas?.nama || 'Petugas'}) telah menyelesaikan perbaikan dan mengunggah bukti untuk laporan #${laporan.id}. Silakan periksa dan lakukan verifikasi akhir.`,
                status: 'menunggu_verifikasi_akhir',
                rincian: { ...rincianUmum, tujuan_peran: 'admin' },
                kirimEmail: Boolean(admin.email && !admin.email.endsWith('@dishubpekanbaru.go.id')),
              })
            )
          )
        )
        .catch((err) => console.error('Gagal kirim notifikasi verifikasi admin:', err));
    }

    // Notifikasi jika admin meminta perbaikan ulang (revisi) ke petugas
    if (statusSebelumnya === 'menunggu_verifikasi_akhir' && status === 'dalam_perbaikan' && laporan.petugas) {
      kirimDanCatatNotifikasi({
        id_user: laporan.petugas.id,
        emailTujuan: laporan.petugas.email,
        id_laporan: laporan.id,
        judul: `[Dishub Pekanbaru] Revisi Hasil Perbaikan: Laporan #${laporan.id}`,
        pesan: `Halo ${laporan.petugas.nama || 'Petugas'},\n\nAdmin telah memeriksa hasil perbaikan laporan #${laporan.id} dan meminta Anda melakukan PERBAIKAN ULANG (REVISI).\n\nCatatan instruksi dari Admin:\n"${catatan || 'Mohon cek kembali dan lakukan perbaikan ulang pada titik kerusakan.'}"\n\nSilakan buka aplikasi dan tindak lanjuti sesuai catatan di atas.`,
        status: 'dalam_perbaikan',
        rincian: {
          ...rincianUmum,
          tujuan_peran: 'petugas',
          catatan: catatan || 'Diminta perbaikan ulang oleh admin.',
        },
        kirimEmail: Boolean(laporan.petugas.email && !laporan.petugas.email.endsWith('@dishubpekanbaru.go.id')),
      }).catch((err) => console.error('Gagal kirim notifikasi revisi petugas:', err));
    }

    // Notifikasi jika admin menyetujui perbaikan petugas
    if (statusSebelumnya === 'menunggu_verifikasi_akhir' && status === 'selesai' && laporan.petugas) {
      kirimDanCatatNotifikasi({
        id_user: laporan.petugas.id,
        emailTujuan: laporan.petugas.email,
        id_laporan: laporan.id,
        judul: `[Dishub Pekanbaru] Perbaikan Laporan #${laporan.id} Disetujui Admin`,
        pesan: `Halo ${laporan.petugas.nama || 'Petugas'},\n\nTerima kasih atas kerja keras Anda. Hasil perbaikan jalan pada laporan #${laporan.id} telah diverifikasi dan DISETUJUI oleh Admin.\n\nTugas ini kini telah berstatus SELESAI.${catatan ? `\n\nCatatan: ${catatan}` : ''}`,
        status: 'selesai',
        rincian: {
          ...rincianUmum,
          tujuan_peran: 'petugas',
          catatan: catatan || 'Hasil perbaikan diverifikasi dan disetujui admin.',
        },
        kirimEmail: Boolean(laporan.petugas.email && !laporan.petugas.email.endsWith('@dishubpekanbaru.go.id')),
      }).catch((err) => console.error('Gagal kirim notifikasi selesai petugas:', err));
    }

    const data = await ambilLaporanLengkap(laporan.id, { denganRiwayat: true });
    return successResponse(res, 200, 'Status laporan berhasil diperbarui', data);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function uploadBuktiPerbaikan(req, res) {
  try {
    const laporan = await Laporan.findByPk(req.params.id, {
      include: [
        { model: User, as: 'pelapor', attributes: ['id', 'nama', 'email'] },
        { model: User, as: 'petugas', attributes: ['id', 'nama', 'email'] },
        { model: KategoriKerusakan, as: 'kategori', attributes: ['id', 'nama_kategori'] },
      ],
    });

    if (!laporan) {
      return errorResponse(res, 404, 'Laporan tidak ditemukan');
    }
    if (laporan.id_petugas !== req.user.id) {
      return errorResponse(res, 403, 'Laporan ini bukan tugas Anda');
    }
    if (laporan.status !== 'dalam_perbaikan') {
      return errorResponse(res, 400, 'Bukti hanya dapat diunggah saat laporan berstatus dalam perbaikan');
    }
    if (!req.file) {
      return errorResponse(res, 400, 'File bukti perbaikan wajib diunggah');
    }

    laporan.bukti_url = `/uploads/laporan/${req.file.filename}`;
    await laporan.save();

    if (laporan.pelapor) {
      await kirimDanCatatNotifikasi({
        id_user: laporan.pelapor.id,
        emailTujuan: laporan.pelapor.email,
        id_laporan: laporan.id,
        judul: `[Dishub Pekanbaru] Progres Perbaikan Laporan #${laporan.id}: Bukti Foto Diunggah`,
        pesan: `Halo ${laporan.pelapor.nama || 'Pelapor'},\n\nPetugas lapangan (${laporan.petugas?.nama || 'Petugas'}) telah mengunggah foto bukti hasil perbaikan di lokasi laporan Anda.\n\nSelanjutnya hasil perbaikan akan diajukan ke Admin untuk proses verifikasi akhir sebelum laporan dinyatakan selesai.`,
        status: 'bukti_diunggah',
        rincian: {
          id_laporan: laporan.id,
          jenis_kerusakan: laporan.kategori?.nama_kategori || null,
          kecamatan: laporan.kecamatan || '-',
          nama_petugas: laporan.petugas?.nama || null,
          koordinat: `${laporan.lokasi_lat}, ${laporan.lokasi_lng}`,
          status: 'bukti_diunggah',
          catatan: 'Foto bukti perbaikan telah diunggah oleh petugas lapangan.',
        },
      });
    }

    const data = await ambilLaporanLengkap(laporan.id, { denganRiwayat: true });
    return successResponse(res, 200, 'Bukti perbaikan berhasil diunggah', data);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

// Umpan balik pelapor setelah perbaikan selesai (rating 1-5 dan ulasan singkat)
async function kirimFeedback(req, res) {
  try {
    const rating = Number(req.body.rating);
    const ulasan = (req.body.ulasan || '').trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return errorResponse(res, 400, 'Rating harus berupa angka 1 sampai 5');
    }
    if (ulasan.length > 500) {
      return errorResponse(res, 400, 'Ulasan maksimal 500 karakter');
    }

    const laporan = await Laporan.findByPk(req.params.id);
    if (!laporan) {
      return errorResponse(res, 404, 'Laporan tidak ditemukan');
    }
    if (laporan.id_pelapor !== req.user.id) {
      return errorResponse(res, 403, 'Anda hanya dapat memberi penilaian pada laporan sendiri');
    }
    if (!['selesai', 'diarsipkan'].includes(laporan.status)) {
      return errorResponse(res, 400, 'Penilaian hanya dapat diberikan setelah perbaikan selesai');
    }
    if (laporan.rating) {
      return errorResponse(res, 409, 'Anda sudah memberi penilaian untuk laporan ini');
    }

    laporan.rating = rating;
    laporan.ulasan = ulasan || null;
    await laporan.save();

    const data = await ambilLaporanLengkap(laporan.id, { denganRiwayat: true });
    return successResponse(res, 200, 'Terima kasih, penilaian Anda sudah tersimpan', data);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function update(req, res) {
  try {
    const laporan = await Laporan.findByPk(req.params.id);
    if (!laporan) {
      return errorResponse(res, 404, 'Laporan tidak ditemukan');
    }

    // Hanya pelapor pemilik atau admin yang boleh mengedit
    if (req.user.role !== 'admin' && laporan.id_pelapor !== req.user.id) {
      return errorResponse(res, 403, 'Anda tidak memiliki akses untuk mengedit laporan ini');
    }

    // Jika pelapor, pastikan laporan belum dalam proses perbaikan/selesai
    if (req.user.role === 'pelapor') {
      const statusBolehDiedit = ['menunggu_verifikasi', 'ditolak', 'valid'];
      if (!statusBolehDiedit.includes(laporan.status)) {
        return errorResponse(
          res,
          400,
          `Laporan dengan status "${LABEL_STATUS[laporan.status] || laporan.status}" sudah tidak dapat diubah`
        );
      }
    }

    const { jenis_kerusakan, deskripsi, kecamatan } = req.body;

    if (deskripsi !== undefined) {
      if (deskripsi.trim().length < 10) {
        return errorResponse(res, 400, 'Deskripsi minimal 10 karakter');
      }
      laporan.deskripsi = deskripsi.trim();
    }

    if (jenis_kerusakan) {
      const [kategori] = await KategoriKerusakan.findOrCreate({
        where: { nama_kategori: jenis_kerusakan },
      });
      laporan.id_kategori = kategori.id;
      if (laporan.status === 'menunggu_verifikasi') {
        laporan.prioritas = tentukanPrioritas(jenis_kerusakan);
      }
    }

    if (kecamatan !== undefined) {
      laporan.kecamatan = kecamatan || null;
    }

    if (req.body.lokasi_lat !== undefined && req.body.lokasi_lng !== undefined) {
      const lat = Number(req.body.lokasi_lat);
      const lng = Number(req.body.lokasi_lng);
      if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -11 || lat > 6 || lng < 95 || lng > 141) {
        return errorResponse(res, 400, 'Titik lokasi berada di luar wilayah Indonesia');
      }
      laporan.lokasi_lat = lat;
      laporan.lokasi_lng = lng;
    }

    if (req.file) {
      laporan.foto_url = `/uploads/laporan/${req.file.filename}`;
    }

    await laporan.save();

    await RiwayatStatus.create({
      id_laporan: laporan.id,
      status_sebelumnya: laporan.status,
      status_baru: laporan.status,
      catatan: 'Laporan diperbarui oleh ' + (req.user.role === 'admin' ? 'admin' : 'pelapor'),
      diubah_oleh: req.user.id,
    });

    const data = await ambilLaporanLengkap(laporan.id, { denganRiwayat: true });
    return successResponse(res, 200, 'Laporan berhasil diperbarui', data);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function destroy(req, res) {
  try {
    const laporan = await Laporan.findByPk(req.params.id);
    if (!laporan) {
      return errorResponse(res, 404, 'Laporan tidak ditemukan');
    }

    // Hanya pelapor pemilik atau admin yang boleh menghapus
    if (req.user.role !== 'admin' && laporan.id_pelapor !== req.user.id) {
      return errorResponse(res, 403, 'Anda tidak memiliki akses untuk menghapus laporan ini');
    }

    // Jika pelapor, pastikan laporan belum dalam proses pengerjaan
    if (req.user.role === 'pelapor') {
      const statusBolehDihapus = ['menunggu_verifikasi', 'ditolak', 'valid'];
      if (!statusBolehDihapus.includes(laporan.status)) {
        return errorResponse(
          res,
          400,
          `Laporan dengan status "${LABEL_STATUS[laporan.status] || laporan.status}" tidak dapat dihapus`
        );
      }
    }

    await sequelize.transaction(async (transaction) => {
      await RiwayatStatus.destroy({ where: { id_laporan: laporan.id }, transaction });
      await laporan.destroy({ transaction });
    });

    return successResponse(res, 200, 'Laporan berhasil dihapus');
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  destroy,
  updateStatus,
  uploadBuktiPerbaikan,
  kirimFeedback,
};
