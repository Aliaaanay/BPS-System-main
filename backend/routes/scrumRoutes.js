const express = require('express');
const { Op } = require('sequelize');
const db = require('../config/db');
const ScrumSprint = require('../models/ScrumSprint');
const ScrumItem = require('../models/ScrumItem');
const { protect } = require('../controllers/authMiddleware');

const router = express.Router();

const VALID_SPRINT_STATUSES = ['Planning', 'Aktif', 'Selesai'];
const VALID_ITEM_STATUSES = ['Backlog', 'To Do', 'In Progress', 'Review', 'Done'];
const VALID_TYPES = ['User Story', 'Task', 'Bug', 'Improvement'];
const VALID_PRIORITIES = ['High', 'Medium', 'Low'];

const normalizeOptionalString = (value) => {
    if (value === undefined || value === null) return null;
    const trimmed = String(value).trim();
    return trimmed === '' ? null : trimmed;
};

const normalizeSprintId = (value) => {
    if (value === undefined || value === null || value === '' || value === 0 || value === '0') {
        return null;
    }
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const emitScrumUpdate = (req, action, message) => {
    const io = req.app.get('io');
    if (!io) return;
    io.emit('data_update', {
        module: 'Agile Scrum',
        action,
        message,
        senderRole: req.user ? req.user.role : 'system'
    });
};

// Semua user terautentikasi (admin, customer, supplier) dapat mengakses fitur Agile Scrum
router.use(protect);

// Ringkasan sekaligus (sprints + items)
router.get('/overview', async (req, res) => {
    try {
        const [sprints, items] = await Promise.all([
            ScrumSprint.findAll({ order: [['id', 'ASC']] }),
            ScrumItem.findAll({ order: [['id', 'DESC']] })
        ]);
        res.json({ sprints, items });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// --- SPRINTS ---
router.get('/sprints', async (req, res) => {
    try {
        const sprints = await ScrumSprint.findAll({ order: [['id', 'ASC']] });
        res.json(sprints);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/sprints', async (req, res) => {
    try {
        const nama_sprint = String(req.body.nama_sprint || '').trim();
        if (!nama_sprint) {
            return res.status(400).json({ message: 'Nama sprint wajib diisi' });
        }

        const status = VALID_SPRINT_STATUSES.includes(req.body.status) ? req.body.status : 'Planning';
        const tanggal_mulai = normalizeOptionalString(req.body.tanggal_mulai);
        const tanggal_selesai = normalizeOptionalString(req.body.tanggal_selesai);

        if (tanggal_mulai && tanggal_selesai && tanggal_selesai < tanggal_mulai) {
            return res.status(400).json({ message: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai' });
        }

        const created = await ScrumSprint.create({
            nama_sprint,
            goal: normalizeOptionalString(req.body.goal),
            tanggal_mulai,
            tanggal_selesai,
            status,
            catatan_retro: normalizeOptionalString(req.body.catatan_retro),
            created_by: req.user?.email || req.user?.role || 'user'
        });

        res.status(201).json({ message: 'Sprint berhasil dibuat', data: created });
        emitScrumUpdate(req, 'create', `Sprint "${created.nama_sprint}" ditambahkan.`);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.put('/sprints/:id', async (req, res) => {
    try {
        const sprint = await ScrumSprint.findByPk(req.params.id);
        if (!sprint) {
            return res.status(404).json({ message: 'Sprint tidak ditemukan' });
        }

        const nextNama = req.body.nama_sprint !== undefined
            ? String(req.body.nama_sprint || '').trim()
            : sprint.nama_sprint;

        if (!nextNama) {
            return res.status(400).json({ message: 'Nama sprint wajib diisi' });
        }

        const nextStatus = req.body.status !== undefined
            ? (VALID_SPRINT_STATUSES.includes(req.body.status) ? req.body.status : sprint.status)
            : sprint.status;

        const nextMulai = req.body.tanggal_mulai !== undefined
            ? normalizeOptionalString(req.body.tanggal_mulai)
            : sprint.tanggal_mulai;

        const nextSelesai = req.body.tanggal_selesai !== undefined
            ? normalizeOptionalString(req.body.tanggal_selesai)
            : sprint.tanggal_selesai;

        if (nextMulai && nextSelesai && nextSelesai < nextMulai) {
            return res.status(400).json({ message: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai' });
        }

        await sprint.update({
            nama_sprint: nextNama,
            goal: req.body.goal !== undefined ? normalizeOptionalString(req.body.goal) : sprint.goal,
            tanggal_mulai: nextMulai,
            tanggal_selesai: nextSelesai,
            status: nextStatus,
            catatan_retro: req.body.catatan_retro !== undefined
                ? normalizeOptionalString(req.body.catatan_retro)
                : sprint.catatan_retro
        });

        res.json({ message: 'Sprint berhasil diperbarui', data: sprint });
        emitScrumUpdate(req, 'update', `Sprint "${sprint.nama_sprint}" diperbarui.`);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.delete('/sprints/:id', async (req, res) => {
    try {
        const sprint = await ScrumSprint.findByPk(req.params.id);
        if (!sprint) {
            return res.status(404).json({ message: 'Sprint tidak ditemukan' });
        }

        const deletedName = sprint.nama_sprint;
        await db.transaction(async (transaction) => {
            await ScrumItem.update(
                { sprint_id: null, status: 'Backlog' },
                { where: { sprint_id: sprint.id, status: { [Op.ne]: 'Done' } }, transaction }
            );
            await ScrumItem.update(
                { sprint_id: null },
                { where: { sprint_id: sprint.id, status: 'Done' }, transaction }
            );
            await sprint.destroy({ transaction });
        });

        res.json({ message: 'Sprint berhasil dihapus dan item aktif dikembalikan ke Backlog' });
        emitScrumUpdate(req, 'delete', `Sprint "${deletedName}" dihapus.`);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// --- SCRUM ITEMS (BACKLOG & KANBAN TASKS) ---
router.get('/items', async (req, res) => {
    try {
        const where = {};
        if (req.query.sprint_id === 'backlog') {
            where.sprint_id = null;
        } else if (req.query.sprint_id) {
            where.sprint_id = Number(req.query.sprint_id);
        }
        const items = await ScrumItem.findAll({ where, order: [['id', 'DESC']] });
        res.json(items);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/items', async (req, res) => {
    try {
        const judul = String(req.body.judul || '').trim();
        if (!judul) {
            return res.status(400).json({ message: 'Judul task / user story wajib diisi' });
        }

        const sprint_id = normalizeSprintId(req.body.sprint_id);
        if (sprint_id !== null) {
            const sprintExists = await ScrumSprint.findByPk(sprint_id);
            if (!sprintExists) {
                return res.status(404).json({ message: 'Sprint tujuan tidak ditemukan' });
            }
        }

        let status = VALID_ITEM_STATUSES.includes(req.body.status)
            ? req.body.status
            : (sprint_id ? 'To Do' : 'Backlog');

        if (!sprint_id && status !== 'Done') {
            status = 'Backlog';
        } else if (sprint_id && status === 'Backlog') {
            status = 'To Do';
        }

        const rawPoints = Number(req.body.story_points);
        const story_points = Number.isFinite(rawPoints) && rawPoints >= 0 ? Math.min(100, Math.round(rawPoints)) : 1;

        const created = await ScrumItem.create({
            sprint_id,
            judul,
            deskripsi: normalizeOptionalString(req.body.deskripsi),
            tipe: VALID_TYPES.includes(req.body.tipe) ? req.body.tipe : 'User Story',
            prioritas: VALID_PRIORITIES.includes(req.body.prioritas) ? req.body.prioritas : 'Medium',
            status,
            story_points,
            pic: normalizeOptionalString(req.body.pic),
            created_by: req.user?.email || req.user?.role || 'user'
        });

        res.status(201).json({ message: 'Item Scrum berhasil ditambahkan', data: created });
        emitScrumUpdate(req, 'create', `Item "${created.judul}" ditambahkan ke ${created.status}.`);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.put('/items/:id', async (req, res) => {
    try {
        const item = await ScrumItem.findByPk(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Item Scrum tidak ditemukan' });
        }

        const nextJudul = req.body.judul !== undefined
            ? String(req.body.judul || '').trim()
            : item.judul;

        if (!nextJudul) {
            return res.status(400).json({ message: 'Judul task / user story wajib diisi' });
        }

        const nextSprintId = req.body.sprint_id !== undefined
            ? normalizeSprintId(req.body.sprint_id)
            : item.sprint_id;

        if (nextSprintId !== null) {
            const sprintExists = await ScrumSprint.findByPk(nextSprintId);
            if (!sprintExists) {
                return res.status(404).json({ message: 'Sprint tujuan tidak ditemukan' });
            }
        }

        let nextStatus = req.body.status !== undefined && VALID_ITEM_STATUSES.includes(req.body.status)
            ? req.body.status
            : item.status;

        if (nextSprintId === null && nextStatus !== 'Done' && req.body.status === undefined) {
            nextStatus = 'Backlog';
        } else if (nextSprintId !== null && nextStatus === 'Backlog') {
            nextStatus = 'To Do';
        }

        const nextPoints = req.body.story_points !== undefined
            ? (Number.isFinite(Number(req.body.story_points)) && Number(req.body.story_points) >= 0
                ? Math.min(100, Math.round(Number(req.body.story_points)))
                : item.story_points)
            : item.story_points;

        await item.update({
            sprint_id: nextSprintId,
            judul: nextJudul,
            deskripsi: req.body.deskripsi !== undefined ? normalizeOptionalString(req.body.deskripsi) : item.deskripsi,
            tipe: req.body.tipe !== undefined && VALID_TYPES.includes(req.body.tipe) ? req.body.tipe : item.tipe,
            prioritas: req.body.prioritas !== undefined && VALID_PRIORITIES.includes(req.body.prioritas) ? req.body.prioritas : item.prioritas,
            status: nextStatus,
            story_points: nextPoints,
            pic: req.body.pic !== undefined ? normalizeOptionalString(req.body.pic) : item.pic
        });

        res.json({ message: 'Item Scrum berhasil diperbarui', data: item });
        emitScrumUpdate(req, 'update', `Item "${item.judul}" diperbarui (${item.status}).`);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.patch('/items/:id/status', async (req, res) => {
    try {
        const item = await ScrumItem.findByPk(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Item Scrum tidak ditemukan' });
        }

        const nextStatus = req.body.status;
        if (!VALID_ITEM_STATUSES.includes(nextStatus)) {
            return res.status(400).json({ message: 'Status tidak valid' });
        }

        const updates = { status: nextStatus };
        if (nextStatus === 'Backlog') {
            updates.sprint_id = null;
        } else if (req.body.sprint_id !== undefined) {
            const sprintId = normalizeSprintId(req.body.sprint_id);
            if (sprintId !== null) {
                const sprintExists = await ScrumSprint.findByPk(sprintId);
                if (!sprintExists) {
                    return res.status(404).json({ message: 'Sprint tujuan tidak ditemukan' });
                }
            }
            updates.sprint_id = sprintId;
        }

        await item.update(updates);
        res.json({ message: 'Status item berhasil diubah', data: item });
        emitScrumUpdate(req, 'update', `Item "${item.judul}" dipindahkan ke ${item.status}.`);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.delete('/items/:id', async (req, res) => {
    try {
        const item = await ScrumItem.findByPk(req.params.id);
        if (!item) {
            return res.status(404).json({ message: 'Item Scrum tidak ditemukan' });
        }
        const title = item.judul;
        await item.destroy();
        res.json({ message: 'Item Scrum berhasil dihapus' });
        emitScrumUpdate(req, 'delete', `Item "${title}" dihapus.`);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

module.exports = router;
