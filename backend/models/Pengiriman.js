const { DataTypes } = require('sequelize');
const db = require('../config/db');

module.exports = db.define('Pengiriman', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    no_transaksi: DataTypes.STRING,
    tanggal: DataTypes.DATEONLY,
    no_surat_jalan: DataTypes.STRING,
    nama_barang: DataTypes.STRING,
    no_po: DataTypes.STRING,
    qty: DataTypes.INTEGER,
    keterangan: DataTypes.STRING,
    kepada: DataTypes.STRING,
    alamat: DataTypes.TEXT,
    no_kendaraan: DataTypes.STRING,
    sopir: DataTypes.STRING,
    status: { type: DataTypes.STRING, defaultValue: 'Diproses' }
}, { tableName: 'tb_pengiriman', timestamps: false });