const { DataTypes } = require('sequelize');
const db = require('../config/db');

const DetailProduksi = db.define('DetailProduksi', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    id_produksi: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            notNull: { msg: 'ID produksi wajib diisi' },
            min: { args: [1], msg: 'ID produksi tidak valid' }
        }
    },
    kode_produksi: DataTypes.STRING,
    id_bahan_baku: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            notNull: { msg: 'ID bahan baku wajib diisi' },
            min: { args: [1], msg: 'ID bahan baku tidak valid' }
        }
    },
    nama_bahan: DataTypes.STRING,
    qty_pakai: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Qty pakai tidak boleh negatif' }
        }
    },
    satuan: DataTypes.STRING,
    tanggal_pakai: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        validate: {
            isDate: { msg: 'Tanggal pakai tidak valid' }
        }
    },
    operator: DataTypes.STRING,
    status: { type: DataTypes.STRING, defaultValue: 'Diproses' },
    keterangan: DataTypes.TEXT
}, {
    tableName: 'tb_detail_produksi',
    timestamps: false
});

module.exports = DetailProduksi;
