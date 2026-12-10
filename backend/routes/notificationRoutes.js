const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { protect } = require('../controllers/authMiddleware');

// Get all notifications for the current user (and global ones)
router.get('/', protect, async (req, res) => {
    try {
        // Fetch notifications for this user OR where userId is null (global)
        const { Op } = require('sequelize');
        const notifications = await Notification.findAll({
            where: {
                [Op.or]: [
                    { userId: req.user.id },
                    { userId: null }
                ]
            },
            order: [['createdAt', 'DESC']],
            limit: 50 // Limit to latest 50 notifications
        });
        res.json(notifications);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Mark a single notification as read
router.put('/:id/read', protect, async (req, res) => {
    try {
        const notification = await Notification.findByPk(req.params.id);
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }
        
        notification.isRead = true;
        await notification.save();
        
        res.json(notification);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete all notifications visible to the current user
router.delete('/', protect, async (req, res) => {
    try {
        const { Op } = require('sequelize');
        await Notification.destroy({
            where: {
                [Op.or]: [
                    { userId: req.user.id },
                    { userId: null }
                ]
            }
        });
        res.json({ message: 'Semua notifikasi berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Mark a single notification as unread
router.put('/:id/unread', protect, async (req, res) => {
    try {
        const notification = await Notification.findByPk(req.params.id);
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        if (notification.userId && notification.userId !== req.user.id) {
            return res.status(403).json({ message: 'Tidak diizinkan mengubah notifikasi ini' });
        }

        if (notification.userId && notification.userId !== req.user.id) {
            return res.status(403).json({ message: 'Tidak diizinkan mengubah notifikasi ini' });
        }

        notification.isRead = false;
        await notification.save();

        res.json(notification);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Delete a single notification
router.delete('/:id', protect, async (req, res) => {
    try {
        const notification = await Notification.findByPk(req.params.id);
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        if (notification.userId && notification.userId !== req.user.id) {
            return res.status(403).json({ message: 'Tidak diizinkan menghapus notifikasi ini' });
        }

        await notification.destroy();
        res.json({ message: 'Notifikasi berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Mark all notifications as read
router.put('/read-all', protect, async (req, res) => {
    try {
        const { Op } = require('sequelize');
        await Notification.update(
            { isRead: true },
            {
                where: {
                    isRead: false,
                    [Op.or]: [
                        { userId: req.user.id },
                        { userId: null }
                    ]
                }
            }
        );
        res.json({ message: 'Semua notifikasi telah dibaca' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
