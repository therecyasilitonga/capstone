CREATE TABLE IF NOT EXISTS riwayat_status (
  id SERIAL PRIMARY KEY,
  id_laporan INTEGER NOT NULL REFERENCES laporan(id) ON DELETE CASCADE,
  status_sebelumnya VARCHAR(30),
  status_baru VARCHAR(30) NOT NULL,
  catatan TEXT,
  diubah_oleh INTEGER REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);