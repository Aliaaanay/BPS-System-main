const { DataTypes } = require('sequelize');
const db = require('../config/db');

const WebsiteUpdate = db.define('WebsiteUpdate', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    version: {
        type: DataTypes.STRING,
        allowNull: false
    },
    releaseDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    category: {
        type: DataTypes.ENUM('Feature', 'Improvement', 'Maintenance', 'Bug Fix'),
        defaultValue: 'Improvement'
    },
    changes: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: []
    }
}, {
    tableName: 'tb_website_updates',
    timestamps: true
});

module.exports = WebsiteUpdate;
