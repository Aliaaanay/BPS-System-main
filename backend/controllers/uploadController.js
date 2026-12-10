const xlsx = require('xlsx');
const PembelianBahan = require('../models/PembelianBahan');
const BahanBaku = require('../models/BahanBaku');
const DetailProduksi = require('../models/DetailProduksi');
const SuratJalan = require('../models/SuratJalan');
const PenerbitanFaktur = require('../models/PenerbitanFaktur');
const Faktur = require('../models/Faktur');
const Pengiriman = require('../models/Pengiriman');
const Operasional = require('../models/Operasional');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Memo = require('../models/Memo');
const Rekapan = require('../models/Rekapan');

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

    // ---- Mapping untuk Bahan Baku & Detail Produksi ----
    'Kode Bahan': 'kode_bahan',
    'Nama Bahan': 'nama_bahan',
    'Jenis Bahan': 'jenis_bahan',
    'Satuan': 'satuan',
    'Stok': 'stok',
    'Stok Minimum': 'stok_minimum',
    'Supplier': 'supplier',
    'ID Produksi': 'id_produksi',
    'Kode Produksi': 'kode_produksi',
    'ID Bahan Baku': 'id_bahan_baku',
    'Qty Pakai': 'qty_pakai',
    'Tanggal Pakai': 'tanggal_pakai',
    'Operator': 'operator',

    // ---- Mapping untuk Penerbitan Faktur ----
    'Tanggal Terbit': 'tanggal_terbit',
    'Customer': 'customer',
    'No Faktur': 'no_faktur',
    'Total': 'total',
    'Sisa Tagihan': 'sisa_tagihan',
    
    // ---- Mapping untuk Operasional ----
    'Masuk': 'masuk',
    'Uang Masuk': 'masuk',
    'Keluar': 'keluar',
    'Uang Keluar': 'keluar',
    'Sisa': 'sisa',
    'Sisa Saldo': 'sisa',
    'Bulan': 'bulan',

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
    'Status': 'status',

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

function excelDateToJSDate(serial) {
    if (!serial) return null;
    if (typeof serial === 'string') {
        const parsed = Date.parse(serial);
        if (isNaN(parsed)) return null;
        try { return new Date(parsed).toISOString().split('T')[0]; } catch(e) { return null; }
    }
    if (typeof serial === 'number') {
        try {
            const utc_days  = Math.floor(serial - 25569);
            const utc_value = utc_days * 86400;                                        
            const date_info = new Date(utc_value * 1000);
            return date_info.toISOString().split('T')[0];
        } catch (e) { return null; }
    }
    return null;
}

const uploadExcelData = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Silakan upload file Excel (.xlsx)' });
        }

        const { type } = req.body;
        let Model;
        if (type === 'pembelian_bahan') Model = PembelianBahan;
        else if (type === 'bahan_baku') Model = BahanBaku;
        else if (type === 'detail_produksi') Model = DetailProduksi;
        else if (type === 'surat_jalan') Model = SuratJalan;
        else if (type === 'penerbitan_faktur') Model = PenerbitanFaktur;
        else if (type === 'faktur') Model = Faktur;
        else if (type === 'pengiriman') Model = Pengiriman;
        else if (type === 'operasional') Model = Operasional;
        else if (type === 'customer') Model = Customer;
        else if (type === 'supplier') Model = Supplier;
        else if (type === 'memo') Model = Memo;
        else if (type === 'rekapan') Model = Rekapan;
        else return res.status(400).json({ message: 'Tipe data tidak valid' });

        const workbook = xlsx.readFile(req.file.path);

        let successCount = 0;
        let failCount = 0;
        let hasData = false;

        // LOOPING: Membaca SEMUA sheet yang ada di file Excel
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
                        
                        // Bersihkan string kosong agar menjadi null
                        if (formattedItem[dbColumnName] === '') {
                            formattedItem[dbColumnName] = null;
                        }
                    }
                }

                if (Object.keys(formattedItem).length > 0) {
                    if (Model.name === 'SuratJalan') {
                        if(formattedItem.alamat) { formattedItem.alamat_tujuan = formattedItem.alamat; delete formattedItem.alamat; }
                        if(formattedItem.sopir) { formattedItem.nama_sopir = formattedItem.sopir; delete formattedItem.sopir; }
                        if(formattedItem.nama_barang) { formattedItem.nama_barang_1 = formattedItem.nama_barang; delete formattedItem.nama_barang; }
                        if(formattedItem.qty) { formattedItem.qty_1 = formattedItem.qty; delete formattedItem.qty; }
                    }
                
                    try {
                        await Model.create(formattedItem);
                        successCount++;
                    } catch (err) {
                        failCount++;
                    }
                }
            }
        }

        if (!hasData) {
            return res.status(400).json({ message: 'File kosong di semua sheet atau format salah' });
        }

        res.status(200).json({ 
            message: 'Import Selesai', 
            success: successCount, 
            failed: failCount 
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { uploadExcelData };
