require('dotenv').config();

const fs = require('fs');
const path = require('path');
const db = require('./config/db');

const models = [
    require('./models/Customer'),
    require('./models/Supplier'),
    require('./models/Rekapan'),
    require('./models/Faktur'),
    require('./models/Produksi'),
    require('./models/BahanBaku'),
    require('./models/DetailProduksi'),
    require('./models/SuratJalan'),
    require('./models/Operasional'),
    require('./models/PembelianBahan'),
    require('./models/PenerbitanFaktur'),
    require('./models/Pengiriman'),
    require('./models/Memo'),
    require('./models/User'),
    require('./models/Trash'),
    require('./models/Notification'),
    require('./models/WebsiteUpdate'),
    require('./models/ScrumSprint'),
    require('./models/ScrumItem')
];

async function removeOrphanTablespace(tableName) {
    if (!/^[A-Za-z0-9_]+$/.test(tableName)) {
        throw new Error(`Nama tabel tidak aman: ${tableName}`);
    }

    const [rows] = await db.query("SHOW VARIABLES LIKE 'datadir'");
    const datadir = rows[0]?.Value;
    if (!datadir) {
        throw new Error('Tidak dapat membaca lokasi datadir MySQL.');
    }

    const tablespacePath = path.resolve(datadir, db.config.database, `${tableName}.ibd`);
    const expectedDir = path.resolve(datadir, db.config.database);
    if (!tablespacePath.startsWith(`${expectedDir}${path.sep}`)) {
        throw new Error(`Path tablespace tidak aman: ${tablespacePath}`);
    }

    if (fs.existsSync(tablespacePath)) {
        fs.unlinkSync(tablespacePath);
        console.log(`  File tablespace orphan dihapus: ${tablespacePath}`);
    }
}

async function recreateTable(model) {
    const tableName = model.getTableName();

    await db.query(`DROP TABLE IF EXISTS \`${tableName}\``);

    try {
        await model.sync();
    } catch (error) {
        if (!/tablespace .* exists/i.test(error.message)) {
            throw error;
        }

        await removeOrphanTablespace(tableName);
        await model.sync();
    }
}

async function syncDatabase() {
    console.log('Memeriksa koneksi database...');
    await db.authenticate();
    console.log('Database terhubung. Mulai sinkronisasi tabel...');

    for (const model of models) {
        const tableName = model.getTableName();
        console.log(`- Sinkronisasi ${model.name} (${tableName})`);
        try {
            await model.sync({ alter: { drop: false } });
        } catch (error) {
            const needsRecreate = /doesn't exist in engine/i.test(error.message)
                || /tablespace .* exists/i.test(error.message);

            if (!needsRecreate) {
                throw error;
            }

            console.log(`  Tabel ${tableName} rusak di engine MySQL. Membuat ulang tabel...`);
            await recreateTable(model);
        }
    }

    console.log('\nSelesai. Struktur tabel sudah disesuaikan dengan model aplikasi.');
}

syncDatabase()
    .catch((error) => {
        console.error('\nGagal sinkronisasi database:');
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.close();
    });
