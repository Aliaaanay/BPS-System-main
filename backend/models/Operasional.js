const { DataTypes } = require('sequelize');
const db = require('../config/db');

module.exports = db.define('Operasional', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    tanggal: DataTypes.DATEONLY,
    item: DataTypes.STRING,
    masuk: DataTypes.DOUBLE,
    keluar: DataTypes.DOUBLE,
    sisa: DataTypes.DOUBLE, // Pastikan ada kolom sisa saldo
    bulan: DataTypes.STRING
}, { tableName: 'tb_operasional', timestamps: false });