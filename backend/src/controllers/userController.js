const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

const ROLES_VALID = ['pelapor', 'admin', 'petugas'];
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getAll(req, res) {
  try {
    const daftarPengguna = await User.findAll({
      attributes: ['id', 'nama', 'email', 'role', 'created_at'],
      order: [['created_at', 'DESC']],
    });

    return successResponse(res, 200, 'Daftar pengguna berhasil diambil', daftarPengguna);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

// Admin membuat akun langsung dengan role tertentu (terutama untuk akun petugas)
async function create(req, res) {
  try {
    const nama = (req.body.nama || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const { password, role } = req.body;

    if (!nama || !email || !password) {
      return errorResponse(res, 400, 'Nama, email, dan password wajib diisi');
    }
    if (!POLA_EMAIL.test(email)) {
      return errorResponse(res, 400, 'Format email tidak valid');
    }
    if (password.length < 6) {
      return errorResponse(res, 400, 'Password minimal 6 karakter');
    }
    if (!ROLES_VALID.includes(role)) {
      return errorResponse(res, 400, 'Role tidak valid');
    }

    const emailSudahAda = await User.findOne({ where: { email } });
    if (emailSudahAda) {
      return errorResponse(res, 409, 'Email sudah terdaftar, gunakan email lain');
    }

    const user = await User.create({
      nama,
      email,
      password: await bcrypt.hash(password, 10),
      role,
    });

    return successResponse(res, 201, 'Pengguna berhasil ditambahkan', {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function updateRole(req, res) {
  try {
    const { role } = req.body;

    if (!ROLES_VALID.includes(role)) {
      return errorResponse(res, 400, 'Role tidak valid');
    }
    if (Number(req.params.id) === req.user.id) {
      return errorResponse(res, 400, 'Anda tidak dapat mengubah role akun Anda sendiri');
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return errorResponse(res, 404, 'Pengguna tidak ditemukan');
    }

    user.role = role;
    await user.save();

    return successResponse(res, 200, 'Role pengguna berhasil diperbarui', {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

module.exports = { getAll, create, updateRole };
