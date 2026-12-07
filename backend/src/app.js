const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const User = require('./models/userModel');
const KategoriKerusakan = require('./models/kategoriKerusakanModel');
const Laporan = require('./models/laporanModel');
const RiwayatStatus = require('./models/riwayatStatusModel');
const Notifikasi = require('./models/notifikasiModel');

const authRoutes = require('./routes/authRoutes');
const laporanRoutes = require('./routes/laporanRoutes');
const userRoutes = require('./routes/userRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const notifikasiRoutes = require('./routes/notifikasiRoutes');

// Pendefinisian relasi antar model
User.hasMany(Laporan, { foreignKey: 'id_pelapor', as: 'laporanDibuat' });
Laporan.belongsTo(User, { foreignKey: 'id_pelapor', as: 'pelapor' });

User.hasMany(Laporan, { foreignKey: 'id_petugas', as: 'laporanDitugaskan' });
Laporan.belongsTo(User, { foreignKey: 'id_petugas', as: 'petugas' });

KategoriKerusakan.hasMany(Laporan, { foreignKey: 'id_kategori', as: 'laporan' });
Laporan.belongsTo(KategoriKerusakan, { foreignKey: 'id_kategori', as: 'kategori' });

Laporan.hasMany(RiwayatStatus, { foreignKey: 'id_laporan', as: 'riwayat' });
RiwayatStatus.belongsTo(Laporan, { foreignKey: 'id_laporan' });

User.hasMany(RiwayatStatus, { foreignKey: 'diubah_oleh', as: 'perubahanStatus' });
RiwayatStatus.belongsTo(User, { foreignKey: 'diubah_oleh', as: 'pengubah' });

User.hasMany(Notifikasi, { foreignKey: 'id_user', as: 'notifikasi', onDelete: 'CASCADE' });
Notifikasi.belongsTo(User, { foreignKey: 'id_user', as: 'penerima' });

Laporan.hasMany(Notifikasi, { foreignKey: 'id_laporan', as: 'notifikasi', onDelete: 'CASCADE' });
Notifikasi.belongsTo(Laporan, { foreignKey: 'id_laporan', as: 'laporan' });

const app = express();

// FRONTEND_URL boleh berisi lebih dari satu alamat, dipisahkan koma
const originDiizinkan = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // permintaan tanpa header Origin (curl, Postman, server-ke-server) tetap diizinkan
      if (!origin || originDiizinkan.includes(origin)) return callback(null, true);
      return callback(new Error('Origin tidak diizinkan oleh kebijakan CORS'));
    },
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifikasi', notifikasiRoutes);

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server aktif', waktu: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.json({ message: 'API Sistem Pelaporan Kerusakan Jalan Dishub Pekanbaru aktif' });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

// Penanganan galat terpusat agar respons selalu berbentuk JSON
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Format data yang dikirim tidak valid' });
  }
  if (/CORS/.test(err.message)) {
    return res.status(403).json({ success: false, message: err.message });
  }
  console.error('Galat tidak tertangani:', err);
  return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
});

module.exports = app;
