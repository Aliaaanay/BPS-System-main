const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../controllers/authMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password/:token', authController.resetPassword);
router.get('/profile', protect, authController.getProfile);
router.put('/change-password', protect, authController.changePassword);

module.exports = router;
