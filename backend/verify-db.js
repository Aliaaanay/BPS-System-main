require('dotenv').config();
const mysql = require('mysql2/promise');

async function verifyDatabase() {
    console.log('🔍 Memeriksa koneksi MySQL...\n');
    
    try {
        // Coba koneksi ke MySQL server
        const connection = await mysql.createConnection({
            host: '127.0.0.1',
            user: 'root',
            password: '',
            port: 3306,
            timezone: '+07:00'
        });
        
        console.log('✅ MySQL server terhubung!\n');
        
        // Cek apakah database ada
        const databases = await connection.query("SHOW DATABASES LIKE 'db_bintang_plastik'");
        
        if (databases[0].length === 0) {
            console.log('❌ Database "db_bintang_plastik" tidak ditemukan.');
            console.log('📝 Membuat database...\n');
            
            await connection.query(
                'CREATE DATABASE db_bintang_plastik CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
            );
            console.log('✅ Database "db_bintang_plastik" berhasil dibuat!\n');
        } else {
            console.log('✅ Database "db_bintang_plastik" sudah ada!\n');
        }
        
        await connection.end();
        console.log('✨ Setup database selesai. Anda sekarang bisa menjalankan: node index.js');
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.log('\n📋 Troubleshooting:');
        console.log('1. Pastikan MySQL server sudah berjalan');
        console.log('2. Untuk Windows dengan XAMPP: buka XAMPP Control Panel > Start Apache & MySQL');
        console.log('3. Atau gunakan: net start MySQL80 (untuk MySQL Service)');
        console.log('4. Pastikan user "root" ada tanpa password');
        process.exit(1);
    }
}

verifyDatabase();
