const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const validasiIdParam = require('../middlewares/paramIdMiddleware');

router.param('id', validasiIdParam);

router.get('/', authMiddleware, roleMiddleware('admin'), userController.getAll);
router.post('/', authMiddleware, roleMiddleware('admin'), userController.create);
router.patch('/:id/role', authMiddleware, roleMiddleware('admin'), userController.updateRole);

module.exports = router;
