const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorize } = require('../controllers/authMiddleware');

// Semua rute user membutuhkan login dan role admin
router.use(protect);
router.use(authorize('admin'));

router.get('/', userController.getAllUsers);
router.get('/:id', userController.getUserById);
router.put('/:id/role', userController.updateUserRole);
router.put('/:id/approve', userController.updateUserStatus);
router.put('/:id/reject', userController.updateUserStatus);
router.put('/:id/block', userController.updateUserStatus);
router.put('/:id/unblock', userController.updateUserStatus);
router.put('/:id/reset-password', userController.resetUserPassword);
router.delete('/:id', userController.deleteUser);

module.exports = router;
