const Notifikasi = require('../models/notifikasiModel');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

async function getNotifikasiSaya(req, res) {
  try {
    const daftar = await Notifikasi.findAll({
      where: { id_user: req.user.id },
      order: [['created_at', 'DESC']],
      limit: 50,
    });

    const belum_dibaca = await Notifikasi.count({
      where: { id_user: req.user.id, sudah_dibaca: false },
    });

    return successResponse(res, 200, 'Daftar notifikasi berhasil diambil', {
      daftar,
      belum_dibaca,
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function tandaiDibaca(req, res) {
  try {
    const notif = await Notifikasi.findOne({
      where: { id: req.params.id, id_user: req.user.id },
    });

    if (!notif) {
      return errorResponse(res, 404, 'Notifikasi tidak ditemukan');
    }

    if (!notif.sudah_dibaca) {
      notif.sudah_dibaca = true;
      await notif.save();
    }

    return successResponse(res, 200, 'Notifikasi ditandai sudah dibaca', notif);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function tandaiSemuaDibaca(req, res) {
  try {
    await Notifikasi.update(
      { sudah_dibaca: true },
      { where: { id_user: req.user.id, sudah_dibaca: false } }
    );

    return successResponse(res, 200, 'Semua notifikasi ditandai sudah dibaca');
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

module.exports = { getNotifikasiSaya, tandaiDibaca, tandaiSemuaDibaca };
