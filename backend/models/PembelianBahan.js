const { DataTypes } = require('sequelize');
const db = require('../config/db');

module.exports = db.define('PembelianBahan', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    sumber_data: DataTypes.STRING,
    bulan: DataTypes.STRING,
    tanggal_kirim: DataTypes.DATEONLY,
    item: DataTypes.STRING,
    warna: DataTypes.STRING,
    no_po: DataTypes.STRING,
    qty_kg: DataTypes.DOUBLE,
    harga: DataTypes.DOUBLE,
    total_harga: DataTypes.DOUBLE,
    tanggal_bayar: DataTypes.DATEONLY,
    jumlah_bayar: DataTypes.DOUBLE,
    keterangan_status: DataTypes.STRING
}, { tableName: 'tb_pembelian_bahan', timestamps: false });