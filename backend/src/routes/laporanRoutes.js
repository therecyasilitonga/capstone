const express = require('express');
const router = express.Router();

const laporanController = require('../controllers/laporanController');
const penugasanController = require('../controllers/penugasanController');

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validasiIdParam = require('../middlewares/paramIdMiddleware');
const { uploadFoto, uploadBukti } = require('../middlewares/uploadMiddleware');

router.param('id', validasiIdParam);

router.get('/', authMiddleware, laporanController.getAll);
router.get('/petugas-tersedia', authMiddleware, roleMiddleware('admin'), penugasanController.getDaftarPetugas);
router.get('/:id', authMiddleware, laporanController.getById);

router.post('/', authMiddleware, roleMiddleware('pelapor'), uploadFoto, laporanController.create);
router.put('/:id', authMiddleware, uploadFoto, laporanController.update);
router.delete('/:id', authMiddleware, laporanController.destroy);

router.patch('/:id/status', authMiddleware, roleMiddleware('admin', 'petugas'), laporanController.updateStatus);

router.patch('/:id/tugaskan', authMiddleware, roleMiddleware('admin'), penugasanController.assignPetugas);

router.post(
  '/:id/bukti',
  authMiddleware,
  roleMiddleware('petugas'),
  uploadBukti,
  laporanController.uploadBuktiPerbaikan
);

router.post('/:id/feedback', authMiddleware, roleMiddleware('pelapor'), laporanController.kirimFeedback);

module.exports = router;
