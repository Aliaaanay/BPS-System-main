const { DataTypes } = require('sequelize');
const db = require('../config/db');

const Produksi = db.define('Produksi', {
    id: { 
        type: DataTypes.INTEGER, 
        primaryKey: true, 
        autoIncrement: true,
        field: 'id_produksi'
    },
    kode_produksi: {
        type: DataTypes.STRING
    },
    tanggal: {
        type: DataTypes.DATEONLY,
        field: 'tanggal_produksi'
    },
    id_produk: {
        type: DataTypes.INTEGER
    },
    qty_target: {
        type: DataTypes.INTEGER
    },
    qty_hasil: {
        type: DataTypes.INTEGER
    },
    qty_reject: {
        type: DataTypes.INTEGER
    },
    status: {
        type: DataTypes.ENUM('Pending', 'Diproses', 'Selesai', 'Reject')
    },
    operator: {
        type: DataTypes.STRING
    },
    keterangan: {
        type: DataTypes.TEXT,
        field: 'catatan'
    }
}, {
    tableName: 'tb_produksi',
    timestamps: false
});

module.exports = Produksi;
