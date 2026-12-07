const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/profile', authMiddleware, authController.getProfile);
router.put('/profile', authMiddleware, authController.updateProfile);
router.get('/email/status', authMiddleware, authController.cekStatusEmail);
router.post('/email/config', authMiddleware, roleMiddleware('admin'), authController.simpanConfigEmail);
router.post('/email/test', authMiddleware, authController.testKirimEmail);

module.exports = router;