const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const RiwayatStatus = sequelize.define(
  'RiwayatStatus',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    id_laporan: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    status_sebelumnya: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    status_baru: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    catatan: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    diubah_oleh: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: 'riwayat_status',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

module.exports = RiwayatStatus;