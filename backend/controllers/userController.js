const User = require('../models/User');
const bcrypt = require('bcrypt');

exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            where: { role: ['admin', 'customer', 'supplier'] },
            attributes: { exclude: ['password', 'passwordResetToken', 'passwordResetExpires'] },
            order: [['createdAt', 'DESC']]
        });
        res.status(200).json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

exports.getUserById = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id, { attributes: { exclude: ['password', 'passwordResetToken', 'passwordResetExpires'] } });
        if (!user) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }
        res.status(200).json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

exports.updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        if (!['admin', 'customer', 'supplier'].includes(role)) {
            return res.status(400).json({ message: 'Role tidak valid' });
        }

        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }

        user.role = role;
        await user.save();
        res.status(200).json({ message: 'Role user berhasil diperbarui', user: { id: user.id, email: user.email, role: user.role } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

const sendApprovalEmail = async (user) => {
    if (!user.email) return;
    try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: process.env.SMTP_PORT || 587,
            secure: false,
            auth: {
                user: process.env.SMTP_USER || 'test@example.com',
                pass: process.env.SMTP_PASS || 'password'
            }
        });

        await transporter.sendMail({
            from: '"BPS System" <noreply@bps-system.com>',
            to: user.email,
            subject: 'Akun BPS System Disetujui',
            text: 'Selamat.\n\nAkun Anda telah disetujui. Silakan login menggunakan email dan password yang telah didaftarkan.\n\nTerima kasih.'
        });
    } catch (error) {
        console.error('Gagal mengirim email approval:', error.message);
    }
};

exports.updateUserStatus = async (req, res) => {
    try {
        const { action } = req.params;
        const statusMap = {
            approve: 'active',
            reject: 'blocked',
            block: 'blocked',
            unblock: 'active'
        };

        if (!statusMap[action]) {
            return res.status(400).json({ message: 'Aksi status tidak valid' });
        }

        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }

        if (user.id === req.user.id && statusMap[action] === 'blocked') {
            return res.status(400).json({ message: 'Anda tidak dapat memblokir akun Anda sendiri' });
        }

        user.status = statusMap[action];
        await user.save();

        if (action === 'approve') {
            await sendApprovalEmail(user);
        }

        res.status(200).json({ message: `Akun berhasil di-${action}.`, user: { id: user.id, email: user.email, role: user.role, status: user.status } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

exports.resetUserPassword = async (req, res) => {
    try {
        const { password } = req.body;
        if (!password || password.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(password)) {
            return res.status(400).json({ message: 'Password minimal 8 karakter dan mengandung huruf serta angka.' });
        }

        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }

        user.password = await bcrypt.hash(password, 10);
        await user.save();
        res.status(200).json({ message: 'Password pengguna berhasil direset.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }
        
        // Prevent deleting oneself
        if (user.id === req.user.id) {
            return res.status(400).json({ message: 'Anda tidak dapat menghapus akun Anda sendiri' });
        }

        await user.destroy();
        res.status(200).json({ message: 'User berhasil dihapus' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};
