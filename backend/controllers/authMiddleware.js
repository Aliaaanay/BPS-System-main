const jwt = require('jsonwebtoken');
const User = require('../models/User');
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key';

// Middleware untuk memproteksi route yang butuh login
exports.protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({ message: 'Tidak ada token, otorisasi ditolak' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = await User.findByPk(decoded.id);

        if (!req.user) {
            return res.status(401).json({ message: 'User tidak ditemukan' });
        }

        next();
    } catch (error) {
        return res.status(401).json({ message: 'Token tidak valid' });
    }
};

// Middleware untuk otorisasi berdasarkan peran
exports.authorize = (...roles) => {
    return (req, res, next) => {
        const userRole = req.user ? String(req.user.role).toLowerCase().trim() : 'unknown';
        const allowedRoles = roles.map(r => r.toLowerCase().trim());
        if (!req.user || !allowedRoles.includes(userRole)) {
            return res.status(403).json({ message: `Role ${req.user ? req.user.role : 'Unknown'} tidak diizinkan mengakses resource ini` });
        }
        next();
    };
};