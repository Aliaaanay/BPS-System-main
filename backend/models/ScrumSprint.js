const { DataTypes } = require('sequelize');
const db = require('../config/db');

const ScrumSprint = db.define('ScrumSprint', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nama_sprint: {
        type: DataTypes.STRING,
        allowNull: false
    },
    goal: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    tanggal_mulai: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    tanggal_selesai: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('Planning', 'Aktif', 'Selesai'),
        allowNull: false,
        defaultValue: 'Planning'
    },
    catatan_retro: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    created_by: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    tableName: 'tb_scrum_sprints',
    timestamps: true
});

module.exports = ScrumSprint;
