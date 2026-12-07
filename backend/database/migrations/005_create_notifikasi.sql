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

CREATE INDEX IF NOT EXISTS idx_notifikasi_user_created ON notifikasi(id_user, created_at DESC);
