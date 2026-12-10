const { DataTypes } = require('sequelize');
const db = require('../config/db');

module.exports = db.define('Customer', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama_customer: DataTypes.STRING,
    alamat: DataTypes.TEXT,
    no_telp: DataTypes.STRING,
    email: DataTypes.STRING
}, { tableName: 'tb_customer', timestamps: false });