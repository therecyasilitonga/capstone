const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Notifikasi = sequelize.define(
  'Notifikasi',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    id_user: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    id_laporan: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    judul: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    pesan: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status_laporan: {
      type: DataTypes.STRING(40),
      allowNull: true,
    },
    email_tujuan: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    html_email: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    mode_kirim: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'simulasi',
    },
    preview_url: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    email_terkirim: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    info_email: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    sudah_dibaca: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'notifikasi',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

module.exports = Notifikasi;
