const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sequelize = require('../config/database');
const User = require('../models/userModel');
const { successResponse, errorResponse } = require('../utils/responseFormatter');
const {
  verifikasiKoneksiEmail,
  kirimDanCatatNotifikasi,
  simpanKonfigurasiEmail,
  deteksiProvider,
  parseEmailFrom,
} = require('../utils/notifikasiService');

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function register(req, res) {
  try {
    const nama = (req.body.nama || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    if (!nama || !email || !password) {
      return errorResponse(res, 400, 'Nama, email, dan password wajib diisi');
    }
    if (!POLA_EMAIL.test(email)) {
      return errorResponse(res, 400, 'Format email tidak valid');
    }
    if (password.length < 6) {
      return errorResponse(res, 400, 'Password minimal 6 karakter');
    }

    const emailSudahAda = await User.findOne({ where: { email } });
    if (emailSudahAda) {
      return errorResponse(res, 409, 'Email sudah terdaftar, gunakan email lain');
    }

    const passwordTerenkripsi = await bcrypt.hash(password, 10);
    const username = (req.body.username || email.split('@')[0]).trim().toLowerCase();

    // Registrasi publik selalu menghasilkan role pelapor
    const userBaru = await User.create({
      nama,
      username,
      email,
      password: passwordTerenkripsi,
      role: 'pelapor',
    });

    return successResponse(res, 201, 'Registrasi berhasil, silakan login', {
      id: userBaru.id,
      nama: userBaru.nama,
      username: userBaru.username,
      email: userBaru.email,
      role: userBaru.role,
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function login(req, res) {
  try {
    const identitas = (req.body.email || req.body.username || req.body.identitas || '').trim();
    const { password } = req.body;

    if (!identitas || !password) {
      return errorResponse(res, 400, 'Username atau email dan password wajib diisi');
    }

    const identitasLower = identitas.toLowerCase();

    const kondisi = [
      sequelize.where(sequelize.fn('LOWER', sequelize.col('email')), identitasLower),
      sequelize.where(sequelize.fn('LOWER', sequelize.col('nama')), identitasLower),
    ];

    if (User.rawAttributes.username) {
      kondisi.push(sequelize.where(sequelize.fn('LOWER', sequelize.col('username')), identitasLower));
    }

    if (sequelize.getDialect() === 'postgres') {
      kondisi.push(
        sequelize.where(
          sequelize.fn('LOWER', sequelize.literal("SPLIT_PART(email, '@', 1)")),
          identitasLower
        )
      );
    } else {
      kondisi.push({ email: { [Op.like]: `${identitasLower}@%` } });
    }

    const user = await User.findOne({
      where: { [Op.or]: kondisi },
    });

    if (!user) {
      return errorResponse(res, 401, 'Username/email atau password salah');
    }

    let passwordCocok = false;
    if (user.password === password) {
      passwordCocok = true;
    } else {
      try {
        passwordCocok = await bcrypt.compare(password, user.password);
      } catch {
        passwordCocok = false;
      }
    }
    if (!passwordCocok) {
      return errorResponse(res, 401, 'Username/email atau password salah');
    }

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    return successResponse(res, 200, 'Login berhasil', {
      token,
      user: {
        id: user.id,
        nama: user.nama,
        username: user.username || user.email.split('@')[0],
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function getProfile(req, res) {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'nama', 'username', 'email', 'role', 'created_at'],
    });

    if (!user) {
      return errorResponse(res, 404, 'Pengguna tidak ditemukan');
    }

    return successResponse(res, 200, 'Profil berhasil diambil', user);
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function updateProfile(req, res) {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return errorResponse(res, 404, 'Pengguna tidak ditemukan');
    }

    const nama = (req.body.nama || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    if (!nama || !email) {
      return errorResponse(res, 400, 'Nama dan email wajib diisi');
    }

    if (!POLA_EMAIL.test(email)) {
      return errorResponse(res, 400, 'Format email tidak valid');
    }

    if (email !== user.email) {
      const { Op } = require('sequelize');
      const emailTerpakai = await User.findOne({
        where: { email, id: { [Op.ne]: user.id } },
      });
      if (emailTerpakai) {
        return errorResponse(res, 409, 'Email sudah digunakan oleh akun lain');
      }
      user.email = email;
    }

    user.nama = nama;

    if (password && password.trim()) {
      if (password.length < 6) {
        return errorResponse(res, 400, 'Password minimal 6 karakter');
      }
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    return successResponse(res, 200, 'Profil berhasil diperbarui', {
      id: user.id,
      nama: user.nama,
      username: user.username,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function cekStatusEmail(req, res) {
  try {
    const hasil = await verifikasiKoneksiEmail();
    const provider = deteksiProvider();
    return successResponse(res, 200, hasil.pesan, {
      terhubung: hasil.terhubung,
      simulasi: Boolean(hasil.simulasi),
      provider,
      emailPengirim: process.env.EMAIL_USER || null,
      emailFrom: parseEmailFrom().email || null,
      host: process.env.EMAIL_HOST || null,
      port: process.env.EMAIL_PORT || 587,
      passTerisi: Boolean((process.env.EMAIL_PASS || '').replace(/\s+/g, '')),
      apiKeyTerisi: Boolean((process.env.BREVO_API_KEY || '').trim()),
      service:
        provider === 'simulasi'
          ? 'Mode Simulasi Email'
          : process.env.EMAIL_SERVICE || process.env.EMAIL_HOST || (provider === 'brevo_api' ? 'Brevo API' : null),
    });
  } catch (error) {
    return errorResponse(res, 500, `Pemeriksaan status email gagal: ${error.message}`);
  }
}

async function simpanConfigEmail(req, res) {
  try {
    const provider = (req.body.provider || 'simulasi').trim();
    const emailUser = (req.body.email_user || '').trim();
    const emailPass = (req.body.email_pass || '').replace(/\s+/g, '');
    const emailFrom = (req.body.email_from || '').trim();
    const emailHost = (req.body.email_host || '').trim();
    const emailPort = req.body.email_port ? Number(req.body.email_port) : 587;
    const brevoApiKey = (req.body.brevo_api_key || '').trim();

    if (provider === 'simulasi') {
      if (emailFrom && !POLA_EMAIL.test(emailFrom.replace(/.*<([^>]+)>.*/, '$1').trim())) {
        return errorResponse(res, 400, 'Alamat email pengirim simulasi tidak valid');
      }
    } else if (provider === 'brevo_api') {
      if (!brevoApiKey) {
        return errorResponse(res, 400, 'Brevo API Key wajib diisi');
      }
      if (emailFrom && !POLA_EMAIL.test(emailFrom.replace(/.*<([^>]+)>.*/, '$1').trim())) {
        return errorResponse(res, 400, 'Alamat email pengirim tidak valid');
      }
    } else {
      if (!emailUser) {
        return errorResponse(res, 400, 'SMTP Login / Email pengirim wajib diisi');
      }
      if (!emailPass) {
        return errorResponse(res, 400, provider === 'brevo' ? 'SMTP Key Brevo wajib diisi' : 'Password / Sandi Aplikasi SMTP wajib diisi');
      }
      if (provider === 'smtp' && !emailHost) {
        return errorResponse(res, 400, 'Host SMTP wajib diisi');
      }
    }

    const fromFormatted = emailFrom
      ? (emailFrom.includes('<') ? emailFrom : `"Dishub Kota Pekanbaru" <${emailFrom}>`)
      : '';

    const hasil = await simpanKonfigurasiEmail({
      provider,
      emailUser,
      emailPass,
      emailFrom: fromFormatted,
      emailHost,
      emailPort,
      brevoApiKey,
    });

    if (!hasil.terhubung) {
      return errorResponse(res, 400, hasil.pesan);
    }

    return successResponse(res, 200, hasil.pesan, {
      terhubung: true,
      simulasi: Boolean(hasil.simulasi),
      provider,
      emailPengirim: emailUser || null,
    });
  } catch (error) {
    return errorResponse(res, 500, `Gagal menyimpan konfigurasi email: ${error.message}`);
  }
}

async function testKirimEmail(req, res) {
  try {
    const user = await User.findByPk(req.user.id);
    const emailTujuan = (req.body.email || user?.email || '').trim();

    if (!emailTujuan) {
      return errorResponse(res, 400, 'Alamat email tujuan tidak ditemukan');
    }

    // Jika email tujuan dimiliki pengguna di database, catat juga ke inbox pengguna tersebut
    const userTujuan = await User.findOne({ where: { email: emailTujuan.toLowerCase() } });
    const idUserPenerima = userTujuan?.id ?? user?.id;

    const subjek = '[Dishub Pekanbaru] Uji Coba Notifikasi Email Laporan Berhasil!';
    const pesan = `Halo ${userTujuan?.nama || user?.nama || 'Pengguna'},\n\nIni adalah email notifikasi uji coba dari Sistem Pelaporan Kerusakan Jalan Dinas Perhubungan Kota Pekanbaru.\n\nSetiap proses verifikasi laporan, penugasan petugas, progres perbaikan, hingga verifikasi akhir akan langsung dikirim sebagai notifikasi ke akun & email ini.`;

    const hasil = await kirimDanCatatNotifikasi({
      id_user: idUserPenerima,
      emailTujuan,
      judul: subjek,
      pesan,
      status: 'selesai',
      rincian: {
        id_laporan: 'TEST-01',
        jenis_kerusakan: 'Uji Coba Notifikasi Verifikasi & Perbaikan',
        status: 'selesai',
        kecamatan: 'Pekanbaru Kota',
        catatan:
          deteksiProvider() === 'simulasi'
            ? 'Terkirim via Mode Simulasi Email (tanpa akun SMTP eksternal).'
            : 'Terkirim langsung melalui server email aktif.',
      },
    });

    if (!hasil.terkirim) {
      return errorResponse(
        res,
        400,
        `Gagal mengirim email uji coba: ${hasil.error || hasil.alasan || 'Konfigurasi email belum aktif'}`
      );
    }

    const teksSukses = hasil.simulasi
      ? `Simulasi email ke ${emailTujuan} berhasil dibuat dan tersimpan di Kotak Masuk!`
      : `Email uji coba berhasil dikirim ke ${emailTujuan}`;

    return successResponse(res, 200, teksSukses, {
      ...(hasil.info || {}),
      simulasi: Boolean(hasil.simulasi),
      mode: hasil.mode,
      emailTujuan,
      emailFrom: parseEmailFrom().raw,
      subjek,
      html: hasil.html,
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

module.exports = { register, login, getProfile, updateProfile, cekStatusEmail, simpanConfigEmail, testKirimEmail };

