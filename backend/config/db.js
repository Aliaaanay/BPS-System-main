
const { Sequelize } = require('sequelize');

const database = process.env.DB_NAME || 'db_bintang_plastik';
const username = process.env.DB_USER || 'root';
const password = process.env.DB_PASSWORD || '';
const host = process.env.DB_HOST || 'localhost';
const port = Number(process.env.DB_PORT || 3306);

if (!database) {
    throw new Error('Environment variable DB_NAME is required');
}

const db = new Sequelize(database, username, password, {
    host,
    port,
    dialect: 'mysql',
    
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    
    // Connection pool settings - untuk manage multiple connections
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    },
    
    // Connection timeout settings
    dialectOptions: {
        connectTimeout: 10000,
        timezone: '+07:00',
        dateStrings: true
    },
    
    // Timezone
    timezone: '+07:00',
    
    // Query timeout
    define: {
        timestamps: true,
        freezeTableName: true
    }
});

module.exports = db;