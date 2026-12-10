const { DataTypes } = require('sequelize');
const db = require('../config/db');

module.exports = db.define('Supplier', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama_supplier: DataTypes.STRING,
    alamat: DataTypes.TEXT,
    no_telp: DataTypes.STRING,
    kontak_person: DataTypes.STRING
}, { tableName: 'tb_supplier', timestamps: false });