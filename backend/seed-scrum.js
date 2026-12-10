require('dotenv').config();

const db = require('./config/db');
const ScrumSprint = require('./models/ScrumSprint');
const ScrumItem = require('./models/ScrumItem');

async function seedScrum() {
    await db.authenticate();
    await ScrumSprint.sync();
    await ScrumItem.sync();

    const existingSprints = await ScrumSprint.count();
    const existingItems = await ScrumItem.count();

    if (existingSprints > 0 || existingItems > 0) {
        console.log(`Data Agile Scrum sudah ada (${existingSprints} sprint, ${existingItems} item). Tidak menimpa data.`);
        return;
    }

    const sprint1 = await ScrumSprint.create({
        nama_sprint: 'Sprint 1 - Fondasi Sistem & Manajemen Data',
        goal: 'Menyiapkan autentikasi multi-role, master data Customer/Supplier/Bahan Baku, dan sinkronisasi database.',
        tanggal_mulai: '2026-11-01',
        tanggal_selesai: '2026-11-14',
        status: 'Selesai',
        catatan_retro: 'What went well: Autentikasi JWT dan master data berjalan lancar.\nTo improve: Perlu validasi status stok bahan baku otomatis.\nAction items: Tambah integrasi pengurangan stok di Sprint 2.',
        created_by: 'farfarifar28@gmail.com'
    });

    const sprint2 = await ScrumSprint.create({
        nama_sprint: 'Sprint 2 - Operasional Produksi, Pengiriman & Agile Board',
        goal: 'Optimalisasi monitoring produksi, pengiriman real-time, pelacakan faktur, serta modul kolaborasi Agile Scrum.',
        tanggal_mulai: '2026-12-01',
        tanggal_selesai: '2026-12-14',
        status: 'Aktif',
        catatan_retro: 'Daily Scrum fokus pada kelancaran portal Customer/Supplier dan sinkronisasi data pembelian.',
        created_by: 'farfarifar28@gmail.com'
    });

    const sprint3 = await ScrumSprint.create({
        nama_sprint: 'Sprint 3 - Otomatisasi Laporan & Analitik Keuangan',
        goal: 'Penyempurnaan ekspor PDF/Excel dan dashboard analitik arus kas bulanan.',
        tanggal_mulai: '2026-12-15',
        tanggal_selesai: '2026-12-28',
        status: 'Planning',
        catatan_retro: null,
        created_by: 'farfarifar28@gmail.com'
    });

    await ScrumItem.bulkCreate([
        {
            sprint_id: sprint1.id,
            judul: 'Implementasi Login Multi-Role & Persetujuan Akun',
            deskripsi: 'Role Admin, Customer, dan Supplier dengan alur persetujuan Admin.',
            tipe: 'User Story',
            prioritas: 'High',
            status: 'Done',
            story_points: 5,
            pic: 'farfarifar28@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: sprint1.id,
            judul: 'CRUD Master Data Customer, Supplier & Bahan Baku',
            deskripsi: 'Pengelolaan data master beserta fitur Trash & Restore.',
            tipe: 'User Story',
            prioritas: 'High',
            status: 'Done',
            story_points: 5,
            pic: 'bintangplastiksempurna@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: sprint2.id,
            judul: 'Monitoring Pengiriman & Konfirmasi Penerimaan Customer',
            deskripsi: 'Pelacakan nomor PO/Surat Jalan serta pembaruan status Terkirim secara real-time.',
            tipe: 'User Story',
            prioritas: 'High',
            status: 'Done',
            story_points: 5,
            pic: 'testlogin@bps.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: sprint2.id,
            judul: 'Otomatisasi Rekapan Keuangan dari Transaksi Pembelian & Faktur',
            deskripsi: 'Sinkronisasi otomatis setiap penambahan atau perubahan data Pembelian Bahan dan Faktur ke Rekapan.',
            tipe: 'Improvement',
            prioritas: 'High',
            status: 'Review',
            story_points: 8,
            pic: 'farfarifar28@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: sprint2.id,
            judul: 'Pengajuan Pasokan Bahan Baku dari Portal Mitra Supplier',
            deskripsi: 'Supplier dapat mengajukan penawaran bahan baku dan memantau status penerimaan.',
            tipe: 'User Story',
            prioritas: 'Medium',
            status: 'In Progress',
            story_points: 5,
            pic: 'saffirafira849@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: sprint2.id,
            judul: 'Validasi Stok Bahan Baku Otomatis saat Detail Produksi',
            deskripsi: 'Mengurangi stok saat produksi dicatat dan mengembalikannya bila detail produksi dihapus.',
            tipe: 'Task',
            prioritas: 'Medium',
            status: 'To Do',
            story_points: 3,
            pic: 'bintangplastiksempurna@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: sprint3.id,
            judul: 'Cetak Laporan Rekapitulasi Bulanan & Arus Kas',
            deskripsi: 'Ringkasan pemasukan, pengeluaran, dan sisa kas per bulan siap cetak PDF.',
            tipe: 'User Story',
            prioritas: 'Medium',
            status: 'To Do',
            story_points: 5,
            pic: 'farfarifar28@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: null,
            judul: 'Notifikasi Pengingat Jatuh Tempo Tagihan H-3 Otomatis',
            deskripsi: 'Mengirim pengingat otomatis via dashboard saat faktur mendekati jatuh tempo.',
            tipe: 'User Story',
            prioritas: 'High',
            status: 'Backlog',
            story_points: 5,
            pic: 'farizaarlis28@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        },
        {
            sprint_id: null,
            judul: 'Import Massal Data Surat Jalan & Pembelian dari Excel',
            deskripsi: 'Memastikan template kolom Excel konsisten dan menampilkan pratinjau sebelum unggah.',
            tipe: 'Improvement',
            prioritas: 'Low',
            status: 'Backlog',
            story_points: 3,
            pic: 'farlistiana@gmail.com',
            created_by: 'farfarifar28@gmail.com'
        }
    ]);

    console.log('✅ Seed data Agile Scrum berhasil dibuat (3 sprint, 9 item).');
}

seedScrum()
    .catch((error) => {
        console.error('❌ Gagal seed data Agile Scrum:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.close();
    });
