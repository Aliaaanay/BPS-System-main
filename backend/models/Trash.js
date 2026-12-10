const { DataTypes } = require('sequelize');
const db = require('../config/db');

const Trash = db.define('Trash', {
    id: { 
        type: DataTypes.INTEGER, 
        primaryKey: true, 
        autoIncrement: true 
    },
    module_name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    original_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    data: {
        type: DataTypes.JSON, // Stores the entire object stringified or JSON
        allowNull: false
    },
    deleted_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'tb_trash',
    timestamps: false
});

module.exports = Trash;