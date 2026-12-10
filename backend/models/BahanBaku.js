const { DataTypes } = require('sequelize');
const db = require('../config/db');

const BahanBaku = db.define('BahanBaku', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    kode_bahan: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Kode bahan wajib diisi' }
        }
    },
    nama_bahan: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Nama bahan wajib diisi' }
        }
    },
    jenis_bahan: DataTypes.STRING,
    warna: DataTypes.STRING,
    satuan: DataTypes.STRING,
    stok: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Stok tidak boleh negatif' }
        }
    },
    stok_minimum: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Stok minimum tidak boleh negatif' }
        }
    },
    harga: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Harga tidak boleh negatif' }
        }
    },
    supplier: DataTypes.STRING,
    status: { type: DataTypes.STRING, defaultValue: 'Aktif' },
    keterangan: DataTypes.TEXT
}, {
    tableName: 'tb_bahan_baku',
    timestamps: false
});

module.exports = BahanBaku;
