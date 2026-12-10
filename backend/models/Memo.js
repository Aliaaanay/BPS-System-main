const { DataTypes } = require('sequelize');
const db = require('../config/db');

module.exports = db.define('Memo', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nomor_memo: DataTypes.STRING,
    tanggal_memo: DataTypes.DATEONLY,
    kepada: DataTypes.STRING,
    cc_kepada: DataTypes.STRING,
    nama_pembawa: DataTypes.STRING,
    no_mobil: DataTypes.STRING,
    jenis_mobil: DataTypes.STRING,
    isi_memo: DataTypes.TEXT,
    rincian_barang: DataTypes.TEXT,
    pengirim: DataTypes.STRING
}, { tableName: 'tb_memo', timestamps: false });