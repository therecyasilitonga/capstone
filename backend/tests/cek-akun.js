require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const { fn, col, where } = require('sequelize');
const sequelize = require('../src/config/database');
const User = require('../src/models/userModel');

async function jalankan() {
  const [email, password] = [(process.argv[2] || '').trim().toLowerCase(), process.argv[3] || ''];
  if (!email || !password) {
    console.log('Pemakaian: node tests/cek-akun.js email@anda.com PasswordAnda');
    return;
  }

  console.log('--- Koneksi ---');
  console.log('DB_HOST :', process.env.DB_HOST);
  console.log('DB_PORT :', process.env.DB_PORT);
  console.log('DB_USER :', process.env.DB_USER);
  console.log('DB_NAME :', process.env.DB_NAME);
  if (/^(localhost|127\.0\.0\.1)$/.test(process.env.DB_HOST || '')) {
    console.log('PERINGATAN: backend membaca database LOKAL, bukan Supabase. Periksa DB_HOST di .env.');
  }

  await sequelize.authenticate();
  console.log('Koneksi database: berhasil');

  const semua = await User.findAll({ attributes: ['id', 'nama', 'email', 'role'], order: [['id', 'ASC']], limit: 50 });
  console.log(`\n--- Isi tabel users (${semua.length} akun) ---`);
  semua.forEach((u) => console.log(`#${u.id}  ${u.email}  [${u.role}]  ${u.nama}`));

  console.log('\n--- Pemeriksaan akun ---');
  const user = await User.findOne({ where: where(fn('lower', col('email')), email) });
  if (!user) {
    console.log(`Akun "${email}" TIDAK ADA di database ini.`);
    return;
  }
  console.log(`Akun ditemukan: #${user.id}, role ${user.role}, email tersimpan "${user.email}"`);
  const bentukHash = /^\$2[aby]\$\d\d\$.{53}$/.test(user.password);
  console.log('Format hash password valid :', bentukHash ? 'ya' : 'TIDAK');
  if (bentukHash) {
    const cocok = await bcrypt.compare(password, user.password);
    console.log('Password cocok             :', cocok ? 'YA' : 'TIDAK');
  }
}

jalankan()
  .catch((error) => console.log('\nGagal:', error.message))
  .finally(() => sequelize.close());