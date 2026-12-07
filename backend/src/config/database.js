const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

const isSqlite =
  process.env.DB_DIALECT === 'sqlite' ||
  (!process.env.DATABASE_URL && (
    !process.env.DB_HOST ||
    process.env.DB_HOST === 'sqlite' ||
    process.env.DB_HOST === 'localhost_sqlite'
  ));

let sequelize;

if (isSqlite) {
  const dbPath = path.resolve(__dirname, '../../database/database.sqlite');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: false,
  });
} else {
  const pg = require('pg');
  pg.types.setTypeParser(1114, (nilai) => new Date(`${nilai.replace(' ', 'T')}Z`));

  function perluSSL() {
    if (process.env.DB_SSL === 'true') return true;
    if (process.env.DB_SSL === 'false') return false;
    return /supabase|neon\.tech|render\.com|amazonaws\.com/i.test(
      process.env.DATABASE_URL || process.env.DB_HOST || ''
    );
  }

  const sslOptions = perluSSL() ? { ssl: { require: true, rejectUnauthorized: false } } : {};

  if (process.env.DATABASE_URL) {
    sequelize = new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
      dialectOptions: sslOptions,
    });
  } else {
    sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      dialect: 'postgres',
      logging: false,
      pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
      dialectOptions: sslOptions,
    });
  }
}

module.exports = sequelize;
