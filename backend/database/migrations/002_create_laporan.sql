CREATE TABLE IF NOT EXISTS kategori_kerusakan (
  id SERIAL PRIMARY KEY,
  nama_kategori VARCHAR(100) NOT NULL UNIQUE,
  deskripsi TEXT
);

INSERT INTO kategori_kerusakan (nama_kategori) VALUES
  ('Jalan berlubang'),
  ('Aspal retak/mengelupas'),
  ('Jalan amblas'),
  ('Rambu/marka rusak'),
  ('Lainnya')
ON CONFLICT (nama_kategori) DO NOTHING;

CREATE TABLE IF NOT EXISTS laporan (
  id SERIAL PRIMARY KEY,
  id_pelapor INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id_kategori INTEGER REFERENCES kategori_kerusakan(id),
  id_petugas INTEGER REFERENCES users(id),
  kecamatan VARCHAR(100),
  deskripsi TEXT NOT NULL,
  lokasi_lat DOUBLE PRECISION NOT NULL,
  lokasi_lng DOUBLE PRECISION NOT NULL,
  foto_url VARCHAR(255),
  bukti_url VARCHAR(255),
  status VARCHAR(30) NOT NULL DEFAULT 'menunggu_verifikasi'
    CHECK (status IN (
      'menunggu_verifikasi', 'ditolak', 'valid',
      'ditugaskan', 'dalam_perbaikan', 'selesai', 'diarsipkan'
    )),
  prioritas VARCHAR(10) NOT NULL DEFAULT 'sedang'
    CHECK (prioritas IN ('rendah', 'sedang', 'tinggi')),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);