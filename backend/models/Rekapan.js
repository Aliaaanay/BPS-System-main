const { DataTypes } = require('sequelize');
const db = require('../config/db');

const Rekapan = db.define('Rekapan', {
    id: { 
        type: DataTypes.INTEGER, 
        primaryKey: true, 
        autoIncrement: true 
    },
    nama_item: { 
        type: DataTypes.STRING
    },
    jumlah: {
        type: DataTypes.STRING
    },
    bulan: {
        type: DataTypes.STRING
    },
    source_module: {
        type: DataTypes.STRING,
        allowNull: true
    },
    source_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    }
}, {
    tableName: 'tb_rekapan',
    timestamps: false
});

module.exports = Rekapan;