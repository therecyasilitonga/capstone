const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'laporan');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ekstensi = path.extname(file.originalname);
    const namaUnik = `${file.fieldname}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ekstensi}`;
    cb(null, namaUnik);
  },
});

const fileFilter = (req, file, cb) => {
  const tipeDiizinkan = /jpeg|jpg|png|webp/;
  const valid = tipeDiizinkan.test(file.mimetype);
  if (valid) return cb(null, true);
  cb(new Error('Format file harus berupa gambar (jpg, jpeg, png, atau webp)'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = upload;