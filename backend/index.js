require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer'); // Import multer
const path = require('path');
const db = require('./config/db');
const http = require('http'); // Import http
const { Server } = require("socket.io"); // Import Server from socket.io
const cron = require('node-cron');
const { Op } = require('sequelize'); // Jika ke depannya butuh operator query kompleks

// --- 1. IMPORT SEMUA MODELS ---
const Customer = require('./models/Customer');
const Supplier = require('./models/Supplier');
const Rekapan = require('./models/Rekapan');
const Faktur = require('./models/Faktur');
const Produksi = require('./models/Produksi');
const SuratJalan = require('./models/SuratJalan');
const Operasional = require('./models/Operasional');
const PembelianBahan = require('./models/PembelianBahan');
const BahanBaku = require('./models/BahanBaku');
const DetailProduksi = require('./models/DetailProduksi');
const PenerbitanFaktur = require('./models/PenerbitanFaktur');
const Pengiriman = require('./models/Pengiriman');
const Memo = require('./models/Memo');
const User = require('./models/User');
const Trash = require('./models/Trash');
const Notification = require('./models/Notification');
const WebsiteUpdate = require('./models/WebsiteUpdate');
const ScrumSprint = require('./models/ScrumSprint');
const ScrumItem = require('./models/ScrumItem');

// --- SETUP HOOKS REKAPAN OTOMATIS ---
const getMonthName = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    const months = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
    return months[date.getMonth()] || '';
};

const attachRekapanHooks = (Model, moduleName) => {
    const syncRekapan = async (instance, options) => {
        let type = '';
        let nominal = 0;
        let nama_item = '';
        let bulan = '';

        if (moduleName === 'Operasional') {
            type = instance.masuk > 0 ? '[Pemasukan]' : (instance.keluar > 0 ? '[Pengeluaran]' : '[Catatan]');
            nominal = instance.masuk > 0 ? instance.masuk : instance.keluar;
            nama_item = `${type} Operasional: ${instance.item || ''}`;
            bulan = instance.bulan || getMonthName(instance.tanggal);
        } else if (moduleName === 'PembelianBahan') {
            type = '[Pengeluaran]';
            nominal = instance.total_harga;
            nama_item = `${type} Pembelian Bahan: ${instance.item || ''} (PO: ${instance.no_po || '-'})`;
            bulan = instance.bulan || getMonthName(instance.tanggal_kirim);
        } else if (moduleName === 'Faktur' || moduleName === 'PenerbitanFaktur') {
            type = '[Pemasukan]';
            nominal = instance.total;
            nama_item = `${type} ${moduleName === 'Faktur' ? 'Faktur' : 'Penerbitan Faktur'}: ${instance.customer || ''} (No: ${instance.no_faktur || '-'})`;
            bulan = getMonthName(instance.tanggal_terbit || instance.tanggal_bayar);
        }

        if (!nominal) nominal = 0;

        try {
            const existing = await Rekapan.findOne({ where: { source_module: moduleName, source_id: instance.id } });
            if (existing) {
                await existing.update({
                    nama_item,
                    jumlah: String(nominal),
                    bulan
                }, { transaction: options?.transaction });
            } else {
                await Rekapan.create({
                    nama_item,
                    jumlah: String(nominal),
                    bulan,
                    source_module: moduleName,
                    source_id: instance.id
                }, { transaction: options?.transaction });
            }
        } catch (error) {
            console.error(`Gagal sync Rekapan untuk ${moduleName} ID ${instance.id}:`, error.message);
        }
    };

    Model.afterCreate(syncRekapan);
    Model.afterUpdate(syncRekapan);
    Model.afterDestroy(async (instance, options) => {
        try {
            await Rekapan.destroy({
                where: { source_module: moduleName, source_id: instance.id },
                transaction: options?.transaction
            });
        } catch (error) {
            console.error(`Gagal delete Rekapan sync untuk ${moduleName} ID ${instance.id}:`, error.message);
        }
    });
};

attachRekapanHooks(Operasional, 'Operasional');
attachRekapanHooks(PembelianBahan, 'PembelianBahan');
attachRekapanHooks(Faktur, 'Faktur');
attachRekapanHooks(PenerbitanFaktur, 'PenerbitanFaktur');
// --- AKHIR SETUP HOOKS REKAPAN OTOMATIS ---

const { protect, authorize } = require('./controllers/authMiddleware'); // Import middleware
const fs = require('fs'); // Import fs module for file system operations
const authRoutes = require('./routes/authRoutes');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const server = http.createServer(app); // Buat server HTTP dari aplikasi Express
const io = new Server(server, { // Lampirkan socket.io ke server
    cors: {
        origin: "http://localhost:5173", // Sesuaikan dengan URL frontend Anda
        methods: ["GET", "POST"]
    }
});
app.set('io', io);

const PORT = Number(process.env.PORT || 5000);

// Pastikan direktori 'uploads/profile_photos' ada
const uploadDir = path.join(__dirname, 'uploads', 'profile_photos');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Konfigurasi Multer untuk penyimpanan file
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir); // Direktori untuk menyimpan foto profil
    },
    filename: (req, file, cb) => {
        // Buat nama file unik: timestamp-originalfilename.ext
        cb(null, Date.now() + '-' + file.originalname);
    }
});

// Filter file yang diizinkan (hanya gambar)
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const mimetype = allowedTypes.test(file.mimetype);
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

    if (mimetype && extname) {
        return cb(null, true);
    }
    cb(new Error('Hanya file gambar (jpeg, jpg, png, gif) yang diizinkan!'));
};

const upload = multer({
    storage: storage,
    limits: { fileSize: 1024 * 1024 * 5 }, // Batas ukuran file 5MB
    fileFilter: fileFilter
});

const getNotificationType = (action) => {
    switch (action) {
        case 'create': return 'success';
        case 'delete': return 'error';
        case 'update': return 'info';
        default: return 'info';
    }
};

const publishActivity = async (payload) => {
    const notification = {
        module: payload.module,
        action: payload.action,
        message: payload.message,
        senderRole: payload.senderRole || 'system'
    };

    try {
        const savedNotification = await Notification.create({
            title: `Pembaruan Data: ${notification.module}`,
            message: notification.message,
            type: getNotificationType(notification.action),
            userId: null
        });
        notification.id = savedNotification.id;
        notification.title = savedNotification.title;
        notification.type = savedNotification.type;
        notification.isRead = savedNotification.isRead;
        notification.createdAt = savedNotification.createdAt;
    } catch (error) {
        console.error('Gagal menyimpan aktivitas:', error.message);
    }

    io.emit('data_update', notification);
};

// --- 2. SEMUA JALUR API (ROUTES) ---

// Fungsi Helper untuk handle POST (Biar kodenya ringkas)
const handlePost = (model, message, moduleName) => async (req, res) => {
    try {
        // Bersihkan data dari field yang tidak boleh diinput manual
        const { id, createdAt, updatedAt, ...saveData } = req.body;
        
        // Konversi string kosong menjadi null agar tidak error pada tipe data angka/tanggal
        Object.keys(saveData).forEach(key => {
            if (saveData[key] === '') saveData[key] = null;
        });

        // If client sent an empty `no_faktur`, remove it so model hooks can generate one
        if (Object.prototype.hasOwnProperty.call(saveData, 'no_faktur') && (saveData.no_faktur === '' || saveData.no_faktur === null)) {
            delete saveData.no_faktur;
        }
        const newData = await model.create(saveData);
        
        res.status(201).json({ message });
        
        // Kirim notifikasi real-time
        io.emit('data_update', {
            module: moduleName,
            action: 'create',
            message: `Data ${moduleName} baru berhasil ditambahkan.`,
            senderRole: req.user ? req.user.role : 'system'
        });
    } catch (error) {
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({ message: 'Validasi gagal', errors: error.errors.map(e => e.message) });
        }
        res.status(400).json({ message: error.message });
    }
};

// Fungsi Helper untuk handle PUT (Update)
const handlePut = (model, message, moduleName) => async (req, res) => {
    try {
        const id = req.params.id;
        
        const existingData = await model.findByPk(id);
        if (!existingData) {
            return res.status(404).json({ message: 'Data tidak ditemukan' });
        }

        // Bersihkan field yang tidak boleh diubah manual
        const { id: _, createdAt, updatedAt, ...cleanData } = req.body;

        // Konversi string kosong menjadi null
        Object.keys(cleanData).forEach(key => {
            if (cleanData[key] === '') cleanData[key] = null;
        });

        // If client sent an empty `no_faktur`, remove it so model hooks can generate one
        if (Object.prototype.hasOwnProperty.call(cleanData, 'no_faktur') && (cleanData.no_faktur === '' || cleanData.no_faktur === null)) {
            delete cleanData.no_faktur;
        }

        // Use instance update so model hooks (beforeValidate/beforeUpdate) run
        await existingData.update(cleanData);

        res.status(200).json({ message });
        io.emit('data_update', {
            module: moduleName,
            action: 'update',
            message: `Data ${moduleName} dengan ID ${id} berhasil diperbarui.`,
            senderRole: req.user ? req.user.role : 'system'
        });
    } catch (error) {
        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({ message: 'Validasi gagal', errors: error.errors.map(e => e.message) });
        }
        res.status(400).json({ message: error.message });
    }
};

// Fungsi Helper untuk handle DELETE
const handleDelete = (model, message, moduleName) => async (req, res) => {
    try {
        const id = req.params.id;
        const dataToDelete = await model.findByPk(id);

        if (!dataToDelete) {
            return res.status(404).json({ message: 'Data tidak ditemukan' });
        }

        // Gunakan transaksi untuk memastikan data aman dipindah ke trash sebelum dihapus
        const deleted = await db.transaction(async (t) => {
            // Save to Trash
            await Trash.create({
                module_name: moduleName,
                original_id: id,
                data: dataToDelete.toJSON()
            }, { transaction: t });

            return await model.destroy({
                where: { id },
                transaction: t
            });
        });
        
        if (deleted) {
            res.status(200).json({ message });
            // Kirim notifikasi real-time
            io.emit('data_update', {
                module: moduleName,
                action: 'delete',
                message: `Data ${moduleName} dengan ID ${id} dipindahkan ke Trash.`,
                senderRole: req.user ? req.user.role : 'system'
            });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Fungsi Helper untuk mengambil data berdasarkan daftar ID (untuk Print Terpilih)
const handleGetSelected = (model) => async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: 'Pilih data terlebih dahulu untuk dicetak.' });
        }
        const data = await model.findAll({
            where: {
                id: { [Op.in]: ids }
            }
        });
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const normalizePayload = (payload) => {
    const cleanData = { ...payload };
    Object.keys(cleanData).forEach(key => {
        if (cleanData[key] === '') cleanData[key] = null;
    });
    return cleanData;
};

const getDetailProduksiUsage = (data) => {
    const idBahanBaku = data?.id_bahan_baku ? Number(data.id_bahan_baku) : null;
    const qtyPakai = Number(data?.qty_pakai) || 0;
    const status = String(data?.status || '').toLowerCase();

    if (!idBahanBaku || qtyPakai <= 0 || status === 'batal') {
        return { idBahanBaku: null, qtyPakai: 0 };
    }

    return { idBahanBaku, qtyPakai };
};

const updateBahanBakuStatus = async (bahan, transaction) => {
    const stok = Number(bahan.stok) || 0;
    const currentStatus = bahan.status || 'Aktif';

    if (currentStatus === 'Tidak Aktif') return;

    const nextStatus = stok <= 0 ? 'Habis' : 'Aktif';
    if (currentStatus !== nextStatus) {
        await bahan.update({ status: nextStatus }, { transaction });
    }
};

const applyBahanBakuStockDelta = async ({ idBahanBaku, delta, transaction }) => {
    if (!idBahanBaku || !delta) return;

    const bahan = await BahanBaku.findByPk(idBahanBaku, {
        transaction,
        lock: transaction.LOCK.UPDATE
    });

    if (!bahan) {
        throw new Error(`Bahan baku ID ${idBahanBaku} tidak ditemukan`);
    }

    const currentStok = Number(bahan.stok) || 0;
    const nextStok = currentStok + delta;

    if (nextStok < 0) {
        throw new Error(`Stok ${bahan.nama_bahan || bahan.kode_bahan || `ID ${idBahanBaku}`} tidak cukup. Stok tersedia ${currentStok}, kebutuhan ${Math.abs(delta)}.`);
    }

    await bahan.update({ stok: nextStok }, { transaction });
    bahan.stok = nextStok;
    await updateBahanBakuStatus(bahan, transaction);
};

const buildDetailProduksiNotification = (action, detail) => {
    const bahanLabel = detail.nama_bahan || `Bahan ID ${detail.id_bahan_baku || '-'}`;
    const qtyLabel = detail.qty_pakai ? `${detail.qty_pakai} ${detail.satuan || ''}`.trim() : '0';
    return `Detail Produksi ${bahanLabel} (${qtyLabel}) berhasil ${action}.`;
};

// --- MODUL CUSTOMER ---
app.get('/api/customers', protect, async (req, res) => {
    try { const data = await Customer.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/customers/selected', protect, handleGetSelected(Customer));
app.post('/api/customers', protect, authorize('admin'), handlePost(Customer, "Customer Berhasil Ditambahkan", "Customer"));
app.put('/api/customers/:id', protect, authorize('admin'), handlePut(Customer, "Customer Berhasil Diperbarui", "Customer"));
app.delete('/api/customers/:id', protect, authorize('admin'), handleDelete(Customer, "Customer Berhasil Dihapus", "Customer"));

// --- MODUL SUPPLIER ---
app.get('/api/suppliers', protect, async (req, res) => {
    try { const data = await Supplier.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/suppliers/selected', protect, handleGetSelected(Supplier));
app.post('/api/suppliers', protect, authorize('admin'), handlePost(Supplier, "Supplier Berhasil Ditambahkan", "Supplier"));
app.put('/api/suppliers/:id', protect, authorize('admin'), handlePut(Supplier, "Supplier Berhasil Diperbarui", "Supplier"));
app.delete('/api/suppliers/:id', protect, authorize('admin'), handleDelete(Supplier, "Supplier Berhasil Dihapus", "Supplier"));

// --- MODUL SURAT JALAN ---
app.get('/api/surat-jalan', protect, async (req, res) => {
    try { const data = await SuratJalan.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/surat-jalan/selected', protect, handleGetSelected(SuratJalan));
app.post('/api/surat-jalan', protect, authorize('admin'), handlePost(SuratJalan, "Surat Jalan Berhasil Dibuat", "Surat Jalan"));
app.put('/api/surat-jalan/:id', protect, authorize('admin'), handlePut(SuratJalan, "Surat Jalan Berhasil Diperbarui", "Surat Jalan"));
app.delete('/api/surat-jalan/:id', protect, authorize('admin'), handleDelete(SuratJalan, "Surat Jalan Berhasil Dihapus", "Surat Jalan"));

// --- MODUL OPERASIONAL ---
app.get('/api/operasional', protect, async (req, res) => {
    try { const data = await Operasional.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/operasional/selected', protect, handleGetSelected(Operasional));
app.post('/api/operasional', protect, authorize('admin'), handlePost(Operasional, "Data Operasional Berhasil Disimpan", "Operasional"));
app.put('/api/operasional/:id', protect, authorize('admin'), handlePut(Operasional, "Data Operasional Berhasil Diperbarui", "Operasional"));
app.delete('/api/operasional/:id', protect, authorize('admin'), handleDelete(Operasional, "Data Operasional Berhasil Dihapus", "Operasional"));

// --- MODUL FAKTUR ---
app.get('/api/faktur', protect, async (req, res) => {
    try { const data = await Faktur.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/faktur/selected', protect, handleGetSelected(Faktur));
app.post('/api/faktur', protect, authorize('admin'), handlePost(Faktur, "Faktur Berhasil Disimpan", "Faktur"));
app.put('/api/faktur/:id', protect, authorize('admin'), handlePut(Faktur, "Faktur Berhasil Diperbarui", "Faktur"));
app.delete('/api/faktur/:id', protect, authorize('admin'), handleDelete(Faktur, "Faktur Berhasil Dihapus", "Faktur"));

// --- MODUL PENERBITAN FAKTUR ---
app.get('/api/penerbitan-faktur', protect, async (req, res) => {
    try { const data = await PenerbitanFaktur.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/penerbitan-faktur/selected', protect, handleGetSelected(PenerbitanFaktur));
app.post('/api/penerbitan-faktur', protect, authorize('admin'), handlePost(PenerbitanFaktur, "Penerbitan Faktur Berhasil Disimpan", "Penerbitan"));
app.put('/api/penerbitan-faktur/:id', protect, authorize('admin'), handlePut(PenerbitanFaktur, "Penerbitan Faktur Berhasil Diperbarui", "Penerbitan"));
app.delete('/api/penerbitan-faktur/:id', protect, authorize('admin'), handleDelete(PenerbitanFaktur, "Penerbitan Faktur Berhasil Dihapus", "Penerbitan"));

// --- MODUL PRODUKSI ---
app.get('/api/produksi', protect, async (req, res) => {
    try { const data = await Produksi.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/produksi/selected', protect, handleGetSelected(Produksi));
app.post('/api/produksi', protect, authorize('admin'), handlePost(Produksi, "Data Produksi Berhasil Disimpan", "Produksi"));
app.put('/api/produksi/:id', protect, authorize('admin'), handlePut(Produksi, "Data Produksi Berhasil Diperbarui", "Produksi"));
app.delete('/api/produksi/:id', protect, authorize('admin'), handleDelete(Produksi, "Data Produksi Berhasil Dihapus", "Produksi"));

// --- MODUL BAHAN BAKU ---
app.get('/api/bahan-baku', protect, async (req, res) => {
    try { const data = await BahanBaku.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/bahan-baku/selected', protect, handleGetSelected(BahanBaku));
app.post('/api/bahan-baku', protect, authorize('admin'), handlePost(BahanBaku, "Data Bahan Baku Berhasil Disimpan", "Bahan Baku"));
app.put('/api/bahan-baku/:id', protect, authorize('admin'), handlePut(BahanBaku, "Data Bahan Baku Berhasil Diperbarui", "Bahan Baku"));
app.delete('/api/bahan-baku/:id', protect, authorize('admin'), handleDelete(BahanBaku, "Data Bahan Baku Berhasil Dihapus", "Bahan Baku"));

// --- MODUL DETAIL PRODUKSI ---
app.get('/api/detail-produksi', protect, async (req, res) => {
    try { const data = await DetailProduksi.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/detail-produksi/selected', protect, handleGetSelected(DetailProduksi));
app.post('/api/detail-produksi', protect, authorize('admin'), async (req, res) => {
    try {
        const { id, createdAt, updatedAt, ...payload } = req.body;
        const saveData = normalizePayload(payload);
        const usage = getDetailProduksiUsage(saveData);

        const newData = await db.transaction(async (transaction) => {
            await applyBahanBakuStockDelta({
                idBahanBaku: usage.idBahanBaku,
                delta: -usage.qtyPakai,
                transaction
            });

            return await DetailProduksi.create(saveData, { transaction });
        });

        res.status(201).json({ message: "Detail Produksi Berhasil Disimpan", data: newData });
        io.emit('data_update', {
            module: 'Detail Produksi',
            action: 'create',
            message: buildDetailProduksiNotification('disimpan dan stok bahan diperbarui', newData),
            senderRole: req.user ? req.user.role : 'system'
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});
app.put('/api/detail-produksi/:id', protect, authorize('admin'), async (req, res) => {
    try {
        const id = req.params.id;
        const { id: _, createdAt, updatedAt, ...payload } = req.body;
        const cleanData = normalizePayload(payload);

        const updatedData = await db.transaction(async (transaction) => {
            const existingData = await DetailProduksi.findByPk(id, { transaction });
            if (!existingData) {
                throw new Error('Data tidak ditemukan');
            }

            const oldUsage = getDetailProduksiUsage(existingData.toJSON());
            const newUsage = getDetailProduksiUsage(cleanData);

            await applyBahanBakuStockDelta({
                idBahanBaku: oldUsage.idBahanBaku,
                delta: oldUsage.qtyPakai,
                transaction
            });

            await applyBahanBakuStockDelta({
                idBahanBaku: newUsage.idBahanBaku,
                delta: -newUsage.qtyPakai,
                transaction
            });

            await existingData.update(cleanData, { transaction });
            return existingData;
        });

        res.status(200).json({ message: "Detail Produksi Berhasil Diperbarui", data: updatedData });
        io.emit('data_update', {
            module: 'Detail Produksi',
            action: 'update',
            message: buildDetailProduksiNotification('diperbarui dan stok bahan dikoreksi', updatedData),
            senderRole: req.user ? req.user.role : 'system'
        });
    } catch (error) {
        const status = error.message === 'Data tidak ditemukan' ? 404 : 400;
        res.status(status).json({ message: error.message });
    }
});
app.delete('/api/detail-produksi/:id', protect, authorize('admin'), async (req, res) => {
    try {
        const id = req.params.id;

        const deletedData = await db.transaction(async (transaction) => {
            const dataToDelete = await DetailProduksi.findByPk(id, { transaction });
            if (!dataToDelete) {
                throw new Error('Data tidak ditemukan');
            }

            const usage = getDetailProduksiUsage(dataToDelete.toJSON());
            await applyBahanBakuStockDelta({
                idBahanBaku: usage.idBahanBaku,
                delta: usage.qtyPakai,
                transaction
            });

            await Trash.create({
                module_name: 'Detail Produksi',
                original_id: id,
                data: dataToDelete.toJSON()
            }, { transaction });

            await dataToDelete.destroy({ transaction });
            return dataToDelete;
        });

        res.status(200).json({ message: "Detail Produksi Berhasil Dihapus dan stok bahan dikembalikan" });
        io.emit('data_update', {
            module: 'Detail Produksi',
            action: 'delete',
            message: buildDetailProduksiNotification('dipindahkan ke Trash dan stok bahan dikembalikan', deletedData),
            senderRole: req.user ? req.user.role : 'system'
        });
    } catch (error) {
        const status = error.message === 'Data tidak ditemukan' ? 404 : 400;
        res.status(status).json({ message: error.message });
    }
});

// --- MODUL PEMBELIAN BAHAN ---
app.get('/api/pembelian-bahan', protect, async (req, res) => {
    try { const data = await PembelianBahan.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/pembelian-bahan/selected', protect, handleGetSelected(PembelianBahan));
app.post('/api/pembelian-bahan', protect, authorize('admin', 'supplier'), handlePost(PembelianBahan, "Data Pembelian Berhasil Disimpan", "Pembelian"));
app.put('/api/pembelian-bahan/:id', protect, authorize('admin'), handlePut(PembelianBahan, "Data Pembelian Berhasil Diperbarui", "Pembelian"));
app.delete('/api/pembelian-bahan/:id', protect, authorize('admin'), handleDelete(PembelianBahan, "Data Pembelian Berhasil Dihapus", "Pembelian"));

// --- MODUL PENGIRIMAN ---
app.get('/api/pengiriman', protect, async (req, res) => {
    try { const data = await Pengiriman.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/pengiriman/selected', protect, handleGetSelected(Pengiriman));
app.get('/api/pengiriman/track/:no', protect, async (req, res) => {
    try {
        const no = req.params.no;
        const data = await Pengiriman.findAll({
            where: {
                [Op.or]: [
                    { no_po: no },
                    { no_surat_jalan: no }
                ]
            }
        });
        res.json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
app.post('/api/pengiriman', protect, authorize('admin'), handlePost(Pengiriman, "Data Pengiriman Berhasil Disimpan", "Pengiriman"));
app.put('/api/pengiriman/:id', protect, authorize('admin', 'customer'), async (req, res) => {
    try {
        const id = req.params.id;
        let updateData = req.body;

        const existingData = await Pengiriman.findByPk(id);
        if (!existingData) {
            return res.status(404).json({ message: 'Data tidak ditemukan' });
        }

        // Jika role adalah customer, verifikasi kepemilikan dan batasi aksi
        if (req.user.role === 'customer') {
            const userEmail = req.user.email.toLowerCase();
            const identifier = userEmail.split('@')[0];
            if (!existingData.kepada.toLowerCase().includes(identifier) && !existingData.alamat.toLowerCase().includes(identifier)) {
                return res.status(403).json({ message: 'Anda tidak memiliki akses untuk mengonfirmasi pengiriman ini.' });
            }
            // Customer hanya boleh mengubah status menjadi Terkirim
            updateData = { status: 'Terkirim' };
        } else {
            // Untuk admin, bersihkan metadata
            const { id: _, createdAt, updatedAt, ...cleanData } = updateData;
            
            // Konversi string kosong menjadi null
            Object.keys(cleanData).forEach(key => {
                if (cleanData[key] === '') cleanData[key] = null;
            });
            updateData = cleanData;
        }

        await Pengiriman.update(updateData, {
            where: { id }
        });
        
        res.status(200).json({ message: "Data Pengiriman Berhasil Diperbarui" });
        
        const statusLabel = req.body.status || 'Diperbarui';
        const identifier = req.body.no_po || req.body.no_surat_jalan || id;

        // Notifikasi standar update
        io.emit('data_update', {
            module: 'Pengiriman',
            action: 'update',
            message: `Pesanan ${identifier} telah diperbarui menjadi: ${statusLabel}`,
            senderRole: req.user ? req.user.role : 'system'
        });

        // TRIGGER NOTIFIKASI KHUSUS: Faktur Siap Diterbitkan
        if (req.body.status && req.body.status.toLowerCase() === 'terkirim') {
            io.emit('data_update', {
                module: 'Penerbitan',
                action: 'create',
                message: `Pengiriman (SJ: ${req.body.no_surat_jalan || id}) ke ${req.body.kepada || 'Customer'} telah selesai. Faktur siap diterbitkan!`,
                senderRole: req.user ? req.user.role : 'system'
            });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});
app.delete('/api/pengiriman/:id', protect, authorize('admin'), handleDelete(Pengiriman, "Data Pengiriman Berhasil Dihapus", "Pengiriman"));

// --- MODUL MEMO ---
app.get('/api/memo', protect, async (req, res) => {
    try { const data = await Memo.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/memo/selected', protect, handleGetSelected(Memo));
app.post('/api/memo', protect, authorize('admin', 'customer', 'supplier'), handlePost(Memo, "Memo Berhasil Disimpan", "Memo"));
app.put('/api/memo/:id', protect, authorize('admin'), handlePut(Memo, "Memo Berhasil Diperbarui", "Memo"));
app.delete('/api/memo/:id', protect, authorize('admin'), handleDelete(Memo, "Memo Berhasil Dihapus", "Memo"));

// --- MODUL REKAPAN ---
app.get('/api/rekapan', protect, async (req, res) => {
    try { const data = await Rekapan.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});
app.post('/api/rekapan/selected', protect, handleGetSelected(Rekapan));
app.post('/api/rekapan', protect, authorize('admin'), handlePost(Rekapan, "Data Rekapan Berhasil Disimpan", "Rekapan"));
app.put('/api/rekapan/:id', protect, authorize('admin'), handlePut(Rekapan, "Data Rekapan Berhasil Diperbarui", "Rekapan"));
app.delete('/api/rekapan/:id', protect, authorize('admin'), handleDelete(Rekapan, "Data Rekapan Berhasil Dihapus", "Rekapan"));

// --- MODUL TRASH ---
app.get('/api/trash', protect, authorize('admin'), async (req, res) => {
    try { const data = await Trash.findAll(); res.json(data); } 
    catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/trash/:id/restore', protect, authorize('admin'), async (req, res) => {
    try {
        const id = req.params.id;
        const trashItem = await Trash.findByPk(id);
        if (!trashItem) return res.status(404).json({ message: 'Data trash tidak ditemukan' });

        let TargetModel;
        switch(trashItem.module_name) {
            case 'Customer': TargetModel = Customer; break;
            case 'Supplier': TargetModel = Supplier; break;
            case 'Surat Jalan': TargetModel = SuratJalan; break;
            case 'Operasional': TargetModel = Operasional; break;
            case 'Faktur': TargetModel = Faktur; break;
            case 'Produksi': TargetModel = Produksi; break;
            case 'Bahan Baku': TargetModel = BahanBaku; break;
            case 'Detail Produksi': TargetModel = DetailProduksi; break;
            case 'Penerbitan': TargetModel = PenerbitanFaktur; break;
            case 'Pembelian': TargetModel = PembelianBahan; break;
            case 'Pengiriman': TargetModel = Pengiriman; break;
            case 'Memo': TargetModel = Memo; break;
            case 'Rekapan': TargetModel = Rekapan; break;
            default: return res.status(400).json({ message: 'Modul tidak valid' });
        }

        // Create data in TargetModel without specifying ID to let auto-increment handle it,
        // or try to keep the original_id if the model allows it. Typically it's safer to just insert the data back.
        const originalData = typeof trashItem.data === 'string' ? JSON.parse(trashItem.data) : trashItem.data;
        // Hapus ID lama agar tidak terjadi konflik jika sudah dipakai data lain, atau pakai yang lama jika bisa.
        // Di sini kita gunakan ID lama agar referensi tidak rusak, namun akan error jika ID tersebut sudah ada.
        try {
            await TargetModel.create({ ...originalData, id: trashItem.original_id });
        } catch (e) {
            // Jika ID bentrok, restore tanpa ID
            const { id: _, ...dataWithoutId } = originalData;
            await TargetModel.create(dataWithoutId);
        }
        
        await Trash.destroy({ where: { id } });
        res.status(200).json({ message: 'Data berhasil direstore' });
        
        io.emit('data_update', {
            module: trashItem.module_name,
            action: 'create',
            message: `Data ${trashItem.module_name} berhasil direstore dari Trash.`,
            senderRole: req.user ? req.user.role : 'system'
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

app.delete('/api/trash/:id', protect, authorize('admin'), async (req, res) => {
    try {
        const id = req.params.id;
        const deleted = await Trash.destroy({ where: { id } });
        if (deleted) {
            res.status(200).json({ message: 'Data trash berhasil dihapus permanen' });
            io.emit('data_update', {
                module: 'Trash',
                action: 'delete',
                message: `Data Trash berhasil dihapus permanen.`,
                senderRole: req.user ? req.user.role : 'system'
            });
        } else {
            res.status(404).json({ message: 'Data tidak ditemukan' });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// --- MODUL UPLOAD EXCEL ---
const uploadRoutes = require('./routes/uploadRoutes');
app.use('/api/upload-excel', uploadRoutes);

// --- MODUL NOTIFIKASI ---
const notificationRoutes = require('./routes/notificationRoutes');
app.use('/api/notifications', notificationRoutes);

// --- MODUL UPDATE WEBSITE ---
const websiteUpdateRoutes = require('./routes/websiteUpdateRoutes');
app.use('/api/website-updates', websiteUpdateRoutes);

// --- MODUL AGILE SCRUM ---
const scrumRoutes = require('./routes/scrumRoutes');
app.use('/api/scrum', scrumRoutes);

// --- MODUL AUTH ---
const authController = require('./controllers/authController');
app.use('/api/auth', authRoutes);
app.put('/api/auth/profile', protect, upload.single('profilePhoto'), authController.updateProfile);

// --- MODUL USER ---
const userRoutes = require('./routes/userRoutes');
app.use('/api/users', userRoutes);

// --- GLOBAL ERROR HANDLER ---
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(err.status || 500).json({
        message: err.message || 'Terjadi kesalahan pada server backend.'
    });
});

// --- 3. KONEKSI DATABASE & SERVER ---
const { checkAndStartMySQL } = require('./utils/checkMySQL');

db.authenticate()
    .then(async () => {
        console.log('✅ Database BPS Terhubung...');

        // Sinkronisasi semua model dengan database.
        // { alter: true } akan mencoba mencocokkan tabel dengan model tanpa menghapus data.
        // { force: true } akan menghapus tabel jika sudah ada dan membuatnya kembali. HATI-HATI: INI MENGHAPUS DATA.
        // Gunakan force: true sekali untuk memperbaiki skema, lalu kembalikan ke alter: true.
        
        // SOLUSI AMAN: Jangan gunakan { alter: true } secara terus-menerus.
        // Jika model sudah fix, gunakan {} agar Sequelize tidak merombak tabel secara diam-diam.
        const syncOptions = {}; 
        
        const models = [
            Customer, Supplier, Rekapan, Faktur, Produksi, BahanBaku, DetailProduksi,
            SuratJalan, Operasional, PembelianBahan, PenerbitanFaktur, 
            Pengiriman, Memo, User, Trash, Notification, WebsiteUpdate,
            ScrumSprint, ScrumItem
        ];

        for (const model of models) {
            try {
                await model.sync(syncOptions);
            } catch (syncError) {
                console.error(`❌ Gagal sinkronisasi model ${model.name}:`, syncError.message);
                // Lanjutkan ke model berikutnya agar server tetap bisa jalan
            }
        }
        
        console.log('✅ Proses sinkronisasi model selesai.');

        server.on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                console.error(`❌ Port ${PORT} sudah digunakan. Gunakan port lain atau hentikan proses yang memakai port tersebut.`);
            } else {
                console.error('❌ Server error:', err);
            }
            process.exit(1);
        });
        
        server.listen(PORT, () => {
            console.log(`🚀 Server BPS System jalan di port ${PORT}`);

            // --- CRON JOB: PENGINGAT JATUH TEMPO H-3 ---
            // Berjalan setiap hari pada jam 08:00 pagi
            cron.schedule('0 8 * * *', async () => {
                console.log('⏰ Menjalankan pengecekan jatuh tempo Faktur H-3...');
                try {
                    const targetDate = new Date();
                    targetDate.setDate(targetDate.getDate() + 3);
                    const targetDateString = targetDate.toISOString().split('T')[0]; // Format YYYY-MM-DD
                    
                    // Cek pada Penerbitan Faktur
                    const penerbitanList = await PenerbitanFaktur.findAll({
                        where: { tanggal_bayar: targetDateString }
                    });
                    penerbitanList.forEach(faktur => {
                        io.emit('data_update', {
                            module: 'Penerbitan',
                            action: 'update', // 'update' memunculkan ikon Info (sesuai MainApp.jsx)
                            message: `Peringatan H-3: Tagihan Customer ${faktur.customer || 'No-Name'} dengan No Faktur ${faktur.no_faktur || '-'} jatuh tempo pada ${targetDateString}.`
                        });
                    });

                    // Cek juga pada Faktur Utama (jika berbeda tabel/penggunaan)
                    const fakturList = await Faktur.findAll({
                        where: { tanggal_bayar: targetDateString }
                    });
                    fakturList.forEach(faktur => {
                        io.emit('data_update', {
                            module: 'Faktur',
                            action: 'update',
                            message: `Peringatan H-3: Faktur ${faktur.no_faktur || faktur.customer || '-'} jatuh tempo pada ${targetDateString}.`
                        });
                    });
                } catch (error) {
                    console.error('❌ Error saat menjalankan cron job H-3:', error);
                }
            });
        });
    })
    .catch(async (err) => {
        console.log('\n❌ GAGAL KONEKSI DATABASE');
        console.log('═'.repeat(60));
        console.log('Error:', err.message || err);
        console.log('═'.repeat(60));
        
        console.log('\n🔍 Melakukan diagnostik MySQL...\n');
        
        try {
            await checkAndStartMySQL();
        } catch (checkError) {
            console.error('\n⚠️  Error saat diagnostik:', checkError.message);
        }
        
        console.log('\n📝 KONFIGURASI DATABASE SAAT INI:');
        console.log('   Host: localhost');
        console.log('   Port: 3306');
        console.log('   Database: db_bintang_plastik');
        console.log('   User: root');
        console.log('   Password: (kosong)');
        
        console.log('\n🔧 SOLUSI YANG BISA DICOBA:');
        console.log('\n1️⃣  JIKA MENGGUNAKAN XAMPP:');
        console.log('   • Buka XAMPP Control Panel');
        console.log('   • Klik tombol "Start" di sebelah "MySQL"');
        console.log('   • Tunggu status berubah menjadi "Running"');
        
        console.log('\n2️⃣  JIKA MENGGUNAKAN MYSQL SERVICE:');
        console.log('   • Buka PowerShell sebagai Administrator');
        console.log('   • Jalankan: net start MySQL80');
        
        console.log('\n3️⃣  VERIFIKASI KONEKSI:');
        console.log('   • Jalankan: node verify-db.js');
        
        console.log('\n4️⃣  JIKA MASIH GAGAL:');
        console.log('   • Buka Task Manager → Services');
        console.log('   • Cari "MySQL" dan pastikan statusnya "Running"');
        
        console.log('\n💡 BANTUAN LEBIH LANJUT:');
        console.log('   • Baca file: DATABASE_FIX.md');
        console.log('   • Jalankan: node verify-db.js');
        
        process.exit(1);
    });
