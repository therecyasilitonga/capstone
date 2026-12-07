-- Umpan balik pelapor setelah perbaikan selesai.
-- Catatan: server.js sudah menjalankan perintah ini otomatis saat start,
-- file ini disediakan sebagai dokumentasi dan untuk eksekusi manual.
ALTER TABLE laporan
  ADD COLUMN IF NOT EXISTS rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS ulasan TEXT;
