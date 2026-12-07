require('dotenv').config();
const app = require('./src/app');
const sequelize = require('./src/config/database');

const PORT = process.env.PORT || 5000;

/*
 * Menambahkan kolom yang dibutuhkan fitur umpan balik pelapor pada tabel yang
 * sudah ada. Perintah ini aman dijalankan berulang kali (IF NOT EXISTS), jadi
 * database lama tidak perlu dimigrasi manual.
 */
async function pastikanSkema() {
  if (sequelize.getDialect() === 'postgres') {
    await sequelize.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum 
          WHERE enumtypid = 'enum_laporan_status'::regtype 
          AND enumlabel = 'menunggu_verifikasi_akhir'
        ) THEN
          ALTER TYPE enum_laporan_status ADD VALUE 'menunggu_verifikasi_akhir' AFTER 'dalam_perbaikan';
        END IF;
      END $$;
    `);
    await sequelize.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS username VARCHAR(100);
      CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique 
        ON users(LOWER(username)) WHERE username IS NOT NULL;
      UPDATE users 
        SET username = LOWER(SPLIT_PART(email, '@', 1)) 
        WHERE username IS NULL;
      ALTER TABLE laporan
        ADD COLUMN IF NOT EXISTS rating SMALLINT,
        ADD COLUMN IF NOT EXISTS ulasan TEXT;
      CREATE TABLE IF NOT EXISTS notifikasi (
        id SERIAL PRIMARY KEY,
        id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        id_laporan INTEGER REFERENCES laporan(id) ON DELETE CASCADE,
        judul VARCHAR(255) NOT NULL,
        pesan TEXT NOT NULL,
        status_laporan VARCHAR(40),
        email_tujuan VARCHAR(150),
        html_email TEXT,
        mode_kirim VARCHAR(30) NOT NULL DEFAULT 'simulasi',
        preview_url TEXT,
        email_terkirim BOOLEAN NOT NULL DEFAULT FALSE,
        info_email TEXT,
        sudah_dibaca BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE notifikasi
        ADD COLUMN IF NOT EXISTS email_tujuan VARCHAR(150),
        ADD COLUMN IF NOT EXISTS html_email TEXT,
        ADD COLUMN IF NOT EXISTS mode_kirim VARCHAR(30) NOT NULL DEFAULT 'simulasi',
        ADD COLUMN IF NOT EXISTS preview_url TEXT;
      CREATE INDEX IF NOT EXISTS idx_notifikasi_user_created ON notifikasi(id_user, created_at DESC);
    `);
  }
}

async function mulaiServer() {
  try {
    await sequelize.authenticate();
    console.log('Koneksi ke database berhasil');

    await sequelize.sync();
    console.log('Sinkronisasi model database selesai');

    await pastikanSkema();
    console.log('Skema database sudah mutakhir');

    app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Gagal menyiapkan server:', error.message);
    process.exit(1);
  }
}

mulaiServer();
