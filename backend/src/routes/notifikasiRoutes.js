const express = require('express');
const router = express.Router();
const notifikasiController = require('../controllers/notifikasiController');
const authMiddleware = require('../middlewares/authMiddleware');
const validasiIdParam = require('../middlewares/paramIdMiddleware');

router.param('id', validasiIdParam);

router.get('/', authMiddleware, notifikasiController.getNotifikasiSaya);
router.patch('/baca-semua', authMiddleware, notifikasiController.tandaiSemuaDibaca);
router.patch('/:id/baca', authMiddleware, notifikasiController.tandaiDibaca);

module.exports = router;
