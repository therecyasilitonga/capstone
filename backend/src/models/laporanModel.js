const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Laporan = sequelize.define(
  'Laporan',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    id_pelapor: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    id_kategori: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    id_petugas: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    kecamatan: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    deskripsi: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    lokasi_lat: {
      type: DataTypes.DOUBLE,
      allowNull: false,
    },
    lokasi_lng: {
      type: DataTypes.DOUBLE,
      allowNull: false,
    },
    foto_url: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    bukti_url: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(
        'menunggu_verifikasi',
        'ditolak',
        'valid',
        'ditugaskan',
        'dalam_perbaikan',
        'menunggu_verifikasi_akhir',
        'selesai',
        'diarsipkan'
      ),
      allowNull: false,
      defaultValue: 'menunggu_verifikasi',
    },
    prioritas: {
      type: DataTypes.ENUM('rendah', 'sedang', 'tinggi'),
      allowNull: false,
      defaultValue: 'sedang',
    },
    rating: {
      type: DataTypes.SMALLINT,
      allowNull: true,
    },
    ulasan: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'laporan',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

module.exports = Laporan;