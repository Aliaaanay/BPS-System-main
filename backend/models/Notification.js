const { DataTypes } = require('sequelize');
const db = require('../config/db');

const Notification = db.define('Notification', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    message: {
        type: DataTypes.STRING,
        allowNull: false
    },
    type: {
        type: DataTypes.STRING, // 'info', 'success', 'warning', 'error'
        defaultValue: 'info'
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    userId: {
        type: DataTypes.INTEGER, // Nullable, if null means for all users/admin
        allowNull: true
    }
}, {
    tableName: 'tb_notifications',
    timestamps: true
});

module.exports = Notification;