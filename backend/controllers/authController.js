const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { Op } = require('sequelize');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    console.error('JWT_SECRET belum diset. Pastikan file .env berisi JWT_SECRET yang kuat.');
}

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_BLOCK_MS = 15 * 60 * 1000; // 15 menit
const loginAttempts = new Map();

// Setup nodemailer transport
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false, 
    auth: {
        user: process.env.SMTP_USER || 'test@example.com', 
        pass: process.env.SMTP_PASS || 'password'
    }
});

exports.register = async (req, res) => {
    try {
        let { email, phone, password, role } = req.body;
        if (email) email = email.trim().toLowerCase();
        if (phone) phone = phone.trim();
        role = String(role || 'customer').toLowerCase().trim();
        
        if (!email && !phone) {
            return res.status(400).json({ message: 'Email atau Nomor Telepon wajib diisi' });
        }

        if (!password || String(password).length < 8) {
            return res.status(400).json({ message: 'Password minimal 8 karakter' });
        }

        if (!['customer', 'supplier'].includes(role)) {
            return res.status(400).json({ message: 'Role registrasi hanya boleh Customer atau Supplier' });
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ message: 'Format email belum valid' });
        }

        if (phone && phone.replace(/\D/g, '').length < 10) {
            return res.status(400).json({ message: 'Nomor telepon minimal 10 digit' });
        }

        const passwordStrengthRegex = /^(?=.*[A-Za-z])(?=.*\d).+$/;
        if (!passwordStrengthRegex.test(password)) {
            return res.status(400).json({ message: 'Password harus mengandung huruf dan angka' });
        }

        // Cek jika user sudah ada
        const duplicateConditions = [];
        if (email) duplicateConditions.push({ email });
        if (phone) duplicateConditions.push({ phone });

        let existingUser = await User.findOne({
            where: { [Op.or]: duplicateConditions }
        });

        if (existingUser) {
            return res.status(400).json({ message: 'Pengguna sudah terdaftar. Silakan login.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            email: email,
            phone: phone,
            password: hashedPassword,
            role,
            status: 'pending'
        });

        if (email) {
            try {
                await transporter.sendMail({
                    from: '"BPS System" <noreply@bps-system.com>',
                    to: email,
                    subject: 'Registrasi BPS System Menunggu Persetujuan',
                    text: 'Halo,\n\nTerima kasih telah melakukan registrasi.\n\nAkun Anda sedang menunggu persetujuan Administrator. Kami akan mengirimkan email kembali apabila akun telah disetujui.\n\nTerima kasih.'
                });
            } catch (mailError) {
                console.error('Gagal mengirim email registrasi:', mailError.message);
            }
        }

        res.status(201).json({ message: 'Registrasi berhasil. Akun Anda sedang menunggu persetujuan Administrator.', userId: newUser.id, status: newUser.status });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

exports.login = async (req, res) => {
    try {
        let { email, phone, password } = req.body;
        
        // Menggunakan email atau phone sebagai identifier
        let identifier = (email || phone || '');
        identifier = identifier.trim().toLowerCase();

        if (!identifier || !password) {
            return res.status(400).json({ message: 'Email/No. Telepon dan password wajib diisi' });
        }

        const attemptKey = req.ip || req.headers['x-forwarded-for'] || 'unknown';
        const attemptInfo = loginAttempts.get(attemptKey) || { count: 0, blockedUntil: null };
        const now = Date.now();

        if (attemptInfo.blockedUntil && now < attemptInfo.blockedUntil) {
            return res.status(429).json({ message: 'Terlalu banyak percobaan login. Coba lagi nanti.' });
        }

        const user = await User.findOne({
            where: {
                [Op.or]: [
                    { email: identifier },
                    { phone: identifier }
                ]
            }
        });

        const isMatch = user ? await bcrypt.compare(password, user.password) : false;
        if (!user || !isMatch) {
            attemptInfo.count += 1;
            if (attemptInfo.count >= MAX_LOGIN_ATTEMPTS) {
                attemptInfo.blockedUntil = now + LOGIN_BLOCK_MS;
            }
            loginAttempts.set(attemptKey, attemptInfo);
            return res.status(401).json({ message: 'Kredensial tidak valid' });
        }

        if (user.status === 'pending') {
            return res.status(403).json({ status: 'pending', message: 'Akun Anda sedang menunggu persetujuan Administrator.' });
        }

        if (user.status === 'blocked') {
            return res.status(403).json({ status: 'blocked', message: 'Akun Anda telah dinonaktifkan Administrator.' });
        }

        if (user.status !== 'active') {
            return res.status(403).json({ status: user.status, message: 'Akun tidak aktif. Hubungi administrator.' });
        }

        if (attemptInfo.count > 0) {
            loginAttempts.delete(attemptKey);
        }

        if (!JWT_SECRET) {
            return res.status(500).json({ message: 'JWT secret belum dikonfigurasi. Hubungi administrator.' });
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role, profilePhoto: user.profilePhoto }, JWT_SECRET, { expiresIn: '1d' });

        res.status(200).json({ message: 'Login berhasil', token, user: { id: user.id, email: user.email } });
    } catch (error) {
        console.error('[LOGIN ERROR]', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({ message: 'Terjadi kesalahan pada server', error: error.message });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        let { email } = req.body;
        if (!email) {
            return res.status(400).json({ message: 'Email wajib diisi' });
        }
        email = email.trim().toLowerCase();

        const user = await User.findOne({ where: { email: email } });
        if (!user) {
            // Penting: Jangan beritahu bahwa user tidak ada untuk alasan keamanan.
            console.log(`[Forgot Password] Percobaan untuk email yang tidak ada: ${email}`);
            return res.status(200).json({ message: 'Jika email terdaftar, Anda akan menerima link reset password.' });
        }

        // 1. Generate token acak
        const resetToken = crypto.randomBytes(32).toString('hex');

        // 2. Hash token dan atur waktu kedaluwarsa
        user.passwordResetToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');
        
        user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // Kedaluwarsa dalam 10 menit

        await user.save();

        // 3. Buat URL reset dan kirim email
        // PENTING: Ganti 'http://localhost:5173' dengan URL frontend Anda yang sebenarnya
        const resetUrl = `http://localhost:5173/reset-password/${resetToken}`;

        const message = `Anda menerima email ini karena Anda (atau orang lain) meminta untuk mereset password akun Anda. Silakan klik link di bawah atau salin ke browser untuk menyelesaikan proses:\n\n${resetUrl}\n\nLink ini hanya valid selama 10 menit.\n\nJika Anda tidak meminta ini, abaikan email ini dan password Anda akan tetap sama.\n`;

        try {
            await transporter.sendMail({
                from: '"BPS System" <noreply@bps-system.com>',
                to: user.email,
                subject: 'Link Reset Password BPS System',
                text: message,
            });
            console.log(`[Email] Link reset password dikirim ke ${user.email}`);
            res.status(200).json({ message: 'Link reset password telah dikirim ke email Anda.' });
        } catch (err) {
            console.error("Gagal mengirim email reset password:", err);
            // Hapus token jika email gagal terkirim untuk mencegah kebingungan user
            user.passwordResetToken = null;
            user.passwordResetExpires = null;
            await user.save();
            res.status(500).json({ message: 'Gagal mengirim email. Coba lagi nanti.' });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

exports.resetPassword = async (req, res) => {
    try {
        const { password, confirmPassword } = req.body;
        
        // 1. Ambil token dari URL dan hash
        const hashedToken = crypto
            .createHash('sha256')
            .update(req.params.token)
            .digest('hex');

        // 2. Cari user berdasarkan token yang sudah di-hash dan belum kedaluwarsa
        const user = await User.findOne({
            where: {
                passwordResetToken: hashedToken,
                passwordResetExpires: { [Op.gt]: Date.now() }
            }
        });

        if (!user) {
            return res.status(400).json({ message: 'Token tidak valid atau sudah kadaluarsa.' });
        }

        if (!password || password !== confirmPassword) {
            return res.status(400).json({ message: 'Password baru dan konfirmasi password harus sama.' });
        }

        if (password.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(password)) {
            return res.status(400).json({ message: 'Password harus minimal 8 karakter dan mengandung huruf serta angka.' });
        }

        // 3. Atur password baru dan hapus field reset
        user.password = await bcrypt.hash(password, 10);
        user.passwordResetToken = null;
        user.passwordResetExpires = null;
        await user.save();

        res.status(200).json({ message: 'Password berhasil direset. Silakan login dengan password baru Anda.' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmNewPassword } = req.body;

        // 1. Validasi input
        if (!currentPassword || !newPassword || !confirmNewPassword) {
            return res.status(400).json({ message: 'Semua field wajib diisi.' });
        }

        if (newPassword !== confirmNewPassword) {
            return res.status(400).json({ message: 'Password baru dan konfirmasi tidak cocok.' });
        }

        if (newPassword.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(newPassword)) {
            return res.status(400).json({ message: 'Password baru harus minimal 8 karakter dan mengandung huruf serta angka.' });
        }

        // 2. Dapatkan user dari middleware 'protect'
        const user = await User.findByPk(req.user.id);

        // 3. Verifikasi password saat ini
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Password saat ini salah.' });
        }

        // 4. Hash dan simpan password baru
        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        res.status(200).json({ message: 'Password berhasil diubah.' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Terjadi kesalahan pada server' });
    }
};

const buildProfileResponse = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    company: user.company,
    address: user.address,
    joinedAt: user.joinedAt || user.createdAt,
    profilePhoto: user.profilePhoto
});

exports.getProfile = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }

        res.status(200).json({ user: buildProfileResponse(user) });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ message: 'Terjadi kesalahan saat memuat profil' });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const { name, phone, company, address, joinedAt } = req.body;
        const user = await User.findByPk(req.user.id);
        
        if (!user) {
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }

        if (name) user.name = name; // Note: Ensure the User model has a 'name' field, currently we might only have email, phone, role
        if (phone) user.phone = phone;
        user.company = company || null;
        user.address = address || null;
        if (joinedAt) user.joinedAt = joinedAt;
        
        if (req.file) {
            user.profilePhoto = `/uploads/profile_photos/${req.file.filename}`;
        }

        await user.save();

        res.status(200).json({ 
            message: 'Profil berhasil diperbarui.',
            user: buildProfileResponse(user)
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ message: 'Terjadi kesalahan saat memperbarui profil' });
    }
};
