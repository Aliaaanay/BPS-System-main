const { DataTypes } = require('sequelize');
const db = require('../config/db');

const ScrumItem = db.define('ScrumItem', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    sprint_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    judul: {
        type: DataTypes.STRING,
        allowNull: false
    },
    deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    tipe: {
        type: DataTypes.ENUM('User Story', 'Task', 'Bug', 'Improvement'),
        allowNull: false,
        defaultValue: 'User Story'
    },
    prioritas: {
        type: DataTypes.ENUM('High', 'Medium', 'Low'),
        allowNull: false,
        defaultValue: 'Medium'
    },
    status: {
        type: DataTypes.ENUM('Backlog', 'To Do', 'In Progress', 'Review', 'Done'),
        allowNull: false,
        defaultValue: 'Backlog'
    },
    story_points: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1
    },
    pic: {
        type: DataTypes.STRING,
        allowNull: true
    },
    created_by: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    tableName: 'tb_scrum_items',
    timestamps: true
});

module.exports = ScrumItem;
