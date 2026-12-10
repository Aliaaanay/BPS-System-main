const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, authorize } = require('../controllers/authMiddleware');
const { uploadExcelData } = require('../controllers/uploadController');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../uploads/excel');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const fileFilter = (req, file, cb) => {
    const extname = path.extname(file.originalname).toLowerCase();
    if (extname === '.xlsx' || extname === '.xls') {
        return cb(null, true);
    }
    cb(new Error('Hanya file Excel (.xlsx, .xls) yang diizinkan!'));
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter
});

router.post('/', protect, authorize('admin'), upload.single('file'), uploadExcelData);

module.exports = router;