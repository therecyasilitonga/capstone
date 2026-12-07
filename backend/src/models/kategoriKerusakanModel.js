const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const KategoriKerusakan = sequelize.define(
  'KategoriKerusakan',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    nama_kategori: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    deskripsi: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'kategori_kerusakan',
    timestamps: false,
  }
);

module.exports = KategoriKerusakan;