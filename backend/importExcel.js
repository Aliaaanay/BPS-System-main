const xlsx = require('xlsx');
const path = require('path');
const db = require('./config/db');

// Import model
const PembelianBahan = require('./models/PembelianBahan');
const SuratJalan = require('./models/SuratJalan');
const PenerbitanFaktur = require('./models/PenerbitanFaktur');
const Pengiriman = require('./models/Pengiriman');

// Konfigurasi file excel
const filesToImport = [
    { fileName: 'pembelian bahan.xlsx', model: PembelianBahan },
    { fileName: 'sj.xlsx', model: SuratJalan },
    { fileName: 'TERBIT FAKTUR.xlsx', model: PenerbitanFaktur },
    { fileName: 'SURAT ENGIRIMAN.xlsx', model: Pengiriman }
];

// Peta (Mapping) dari Nama Kolom di Excel -> Nama Kolom di Database
const columnMap = {
    // ---- Mapping untuk Pembelian & Faktur ----
    'TANGGAL KIRIM': 'tanggal_kirim',
    'ITEM': 'item',
    'WARNA': 'warna',
    'NO. PO': 'no_po',
    'QTY (KG)': 'qty_kg',
    'HARGA': 'harga',
    'TOTAL HARGA': 'total_harga',
    'Tanggal Bayar': 'tanggal_bayar',
    'Jumlah bayar': 'jumlah_bayar',
    'Sumber Data': 'sumber_data',
    'Keterangan Status': 'keterangan_status',
    
    // ---- Mapping tambahan untuk Penerbitan Faktur ----
    'TANGGAL TERBIT': 'tanggal_terbit',
    'CUSTOMER': 'customer',
    'NO FAKTUR': 'no_faktur',
    'QTY': 'qty',
    'TOTAL': 'total',
    'SISA TAGIHAN': 'sisa_tagihan',

    // ---- Mapping untuk Pengiriman & Surat Jalan ----
    'No Transaksi': 'no_transaksi',
    'Tanggal': 'tanggal',
    'No. Surat Jalan': 'no_surat_jalan',
    'Nama Barang': 'nama_barang',
    'No Po': 'no_po',
    'Qty': 'qty',
    'Keterangan': 'keterangan',
    'Kepada': 'kepada',
    'Alamat': 'alamat',
    'No Kendaraan': 'no_kendaraan',
    'Sopir': 'sopir',

    // Mapping fallback untuk Surat Jalan
    'nama_barang_1': 'nama_barang',
    'Nama Barang 1': 'nama_barang',
    'qty_1': 'qty',
    'Quantity 1': 'qty',
    'Quantity': 'qty',
    'Satuan 1': 'satuan_1',
    'Keterangan 1': 'keterangan_1',
    'alamat_tujuan': 'alamat',
    'Alamat Tujuan': 'alamat',
    'nama_sopir': 'sopir',
    'Nama Sopir': 'sopir',

    // ---- Mapping Customer, Supplier, Memo, Rekapan ----
    'Nama Customer': 'nama_customer',
    'No. Telp': 'no_telp',
    'No Telp': 'no_telp',
    'Email': 'email',
    'Nama Supplier': 'nama_supplier',
    'Kontak Person': 'kontak_person',
    'Nomor Memo': 'nomor_memo',
    'Tanggal Memo': 'tanggal_memo',
    'CC Kepada': 'cc_kepada',
    'Nama Pembawa': 'nama_pembawa',
    'No Mobil': 'no_mobil',
    'Jenis Mobil': 'jenis_mobil',
    'Isi Memo': 'isi_memo',
    'Rincian Barang': 'rincian_barang',
    'Pengirim': 'pengirim',
    'Nama Item': 'nama_item',
    'Jumlah Nominal': 'jumlah',
    'Jumlah': 'jumlah'
};

// Fungsi mengubah angka Excel menjadi Format Tanggal YYYY-MM-DD
function excelDateToJSDate(serial) {
    if (!serial) return null;
    
    if (typeof serial === 'string') {
        const parsed = Date.parse(serial);
        if (isNaN(parsed)) return null; // Bukan format tanggal yang valid
        try {
            return new Date(parsed).toISOString().split('T')[0];
        } catch(e) {
            return null;
        }
    }
    
    if (typeof serial === 'number') {
        try {
            const utc_days  = Math.floor(serial - 25569);
            const utc_value = utc_days * 86400;                                        
            const date_info = new Date(utc_value * 1000);
            return date_info.toISOString().split('T')[0];
        } catch (e) {
            return null;
        }
    }

    return null;
}

async function cleanOldBadData() {
    console.log("Menghapus data kosong (null) akibat proses sebelumnya...");
    await PembelianBahan.destroy({ where: { item: null } });
    await SuratJalan.destroy({ where: { no_surat_jalan: null } });
    await PenerbitanFaktur.destroy({ where: { id: null } }).catch(()=>null); // Safe catch
    await Pengiriman.destroy({ where: { no_surat_jalan: null } });
}

async function importAll() {
    try {
        console.log("Menghubungkan ke database...");
        await db.sync();
        
        await cleanOldBadData();

        for (const config of filesToImport) {
            console.log(`\n=============================================`);
            console.log(`📂 Memproses file: ${config.fileName} -> Tabel: ${config.model.name}`);
            
            const filePath = path.join(__dirname, config.fileName);
            
            try {
                const workbook = xlsx.readFile(filePath);

                let successCount = 0;
                let failCount = 0;
                let hasData = false;

                // Loop membaca SEMUA sheet di dalam Excel
                for (const sheetName of workbook.SheetNames) {
                    const sheet = workbook.Sheets[sheetName];
                    const rawData = xlsx.utils.sheet_to_json(sheet, { range: 3 });

                    if (rawData.length > 0) hasData = true;

                    for (const row of rawData) {
                        const formattedItem = {};
                        
                        for (const [excelKey, value] of Object.entries(row)) {
                            const matchedKey = Object.keys(columnMap).find(
                                key => key.trim().toLowerCase() === excelKey.trim().toLowerCase()
                            );
                            
                            const dbColumnName = matchedKey ? columnMap[matchedKey] : null;
                            
                            if (dbColumnName) {
                                if (dbColumnName.includes('tanggal')) {
                                    formattedItem[dbColumnName] = excelDateToJSDate(value);
                                } else {
                                    formattedItem[dbColumnName] = value;
                                }
                                
                                // Bersihkan string kosong
                                if (formattedItem[dbColumnName] === '') {
                                    formattedItem[dbColumnName] = null;
                                }
                            }
                        }

                        if (Object.keys(formattedItem).length > 0) {
                            if (config.model.name === 'SuratJalan') {
                                if(formattedItem.alamat) { formattedItem.alamat_tujuan = formattedItem.alamat; delete formattedItem.alamat; }
                                if(formattedItem.sopir) { formattedItem.nama_sopir = formattedItem.sopir; delete formattedItem.sopir; }
                                if(formattedItem.nama_barang) { formattedItem.nama_barang_1 = formattedItem.nama_barang; delete formattedItem.nama_barang; }
                                if(formattedItem.qty) { formattedItem.qty_1 = formattedItem.qty; delete formattedItem.qty; }
                            }
                        
                            try {
                                await config.model.create(formattedItem);
                                successCount++;
                            } catch (err) {
                                failCount++;
                            }
                        }
                    }
                }
                
                if (!hasData) {
                    console.log(`⚠️  File ${config.fileName} kosong di area datanya pada semua sheet, dilewati.`);
                    continue;
                }

                console.log(`✅ ${successCount} baris data BERHASIL dimasukkan.`);
                if (failCount > 0) console.log(`❌ ${failCount} baris data gagal dimasukkan.`);

            } catch (fileError) {
                if (fileError.code === 'ENOENT') {
                    console.log(`⚠️  File tidak ditemukan: ${config.fileName}.`);
                } else {
                    console.error(`❌ Gagal membaca file:`, fileError.message);
                }
            }
        }

        console.log(`\n=============================================`);
        console.log(`🎉 SEMUA PROSES SELESAI. Silakan refresh halaman Web Anda!`);
        console.log(`=============================================`);
        
    } catch (error) {
        console.error("\n❌ Terjadi kesalahan fatal:", error.message);
    } finally {
        process.exit();
    }
}

importAll();
