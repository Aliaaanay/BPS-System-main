const express = require('express');
const router = express.Router();
const WebsiteUpdate = require('../models/WebsiteUpdate');
const { protect, authorize } = require('../controllers/authMiddleware');

const normalizePayload = (body) => ({
    version: body.version,
    releaseDate: body.releaseDate || body.date,
    title: body.title,
    category: body.category || 'Improvement',
    changes: Array.isArray(body.changes)
        ? body.changes.filter(Boolean)
        : String(body.changes || '').split('\n').map(item => item.trim()).filter(Boolean)
});

router.get('/', protect, async (req, res) => {
    try {
        const updates = await WebsiteUpdate.findAll({ order: [['releaseDate', 'DESC'], ['createdAt', 'DESC']] });
        res.json(updates);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/', protect, authorize('admin'), async (req, res) => {
    try {
        const update = await WebsiteUpdate.create(normalizePayload(req.body));
        res.status(201).json(update);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.put('/:id', protect, authorize('admin'), async (req, res) => {
    try {
        const update = await WebsiteUpdate.findByPk(req.params.id);
        if (!update) return res.status(404).json({ message: 'Update website tidak ditemukan' });

        await update.update(normalizePayload(req.body));
        res.json(update);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
    try {
        const deleted = await WebsiteUpdate.destroy({ where: { id: req.params.id } });
        if (!deleted) return res.status(404).json({ message: 'Update website tidak ditemukan' });

        res.json({ message: 'Update website berhasil dihapus' });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

module.exports = router;
