const multer = require('multer');
const upload = require('../config/multerConfig');

function terjemahkanGalat(err) {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return 'Ukuran foto terlalu besar, maksimal 5 MB';
  }
  return err.message;
}

const uploadFoto = (req, res, next) => {
  upload.single('foto')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: terjemahkanGalat(err) });
    }
    next();
  });
};

const uploadBukti = (req, res, next) => {
  upload.single('bukti')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: terjemahkanGalat(err) });
    }
    next();
  });
};

module.exports = { uploadFoto, uploadBukti };
