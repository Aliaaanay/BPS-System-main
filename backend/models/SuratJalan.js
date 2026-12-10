const { DataTypes } = require('sequelize');
const db = require('../config/db');

module.exports = db.define('SuratJalan', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    no_surat_jalan: DataTypes.STRING,
    tanggal: DataTypes.DATEONLY,
    kepada: DataTypes.STRING,
    alamat_tujuan: DataTypes.TEXT,
    no_kendaraan: DataTypes.STRING,
    nama_sopir: DataTypes.STRING,
    nama_barang_1: DataTypes.STRING,
    qty_1: DataTypes.INTEGER,
    satuan_1: DataTypes.STRING,
    keterangan_1: DataTypes.STRING
}, { tableName: 'tb_surat_jalan', timestamps: false });