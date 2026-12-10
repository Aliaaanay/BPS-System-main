const bcrypt = require('bcrypt');
const db = require('./config/db');
const User = require('./models/User');

async function fixPasswordsInDatabase() {
    try {
        console.log('Menghubungkan ke database...');
        await db.authenticate();
        console.log('✅ Koneksi database berhasil');

        // Query langsung ke database untuk lihat struktur
        const [columns] = await db.query(`DESCRIBE tb_users`);
        console.log('\n📋 Struktur tabel tb_users:');
        columns.forEach(col => {
            console.log(`   - ${col.Field} (${col.Type}) ${col.Null === 'NO' ? 'NOT NULL' : 'NULLABLE'}`);
        });

        // Ambil semua user menggunakan raw query
        const [users] = await db.query(`SELECT * FROM tb_users`);
        
        if (users.length === 0) {
            console.log('\n❌ Tidak ada user di database');
            return;
        }

        console.log(`\n✅ Ditemukan ${users.length} user di database:`);
        console.log('━'.repeat(80));
        
        for (const user of users) {
            console.log(`\n👤 ID: ${user.id}`);
            console.log(`   Email: ${user.email || '-'}`);
            console.log(`   Phone: ${user.phone || '-'}`);
            console.log(`   Role: ${user.role || '-'}`);
            console.log(`   Password Length: ${user.password.length} karakter`);
            console.log(`   Password (10 char pertama): ${user.password.substring(0, 10)}...`);
            
            // Cek apakah password sudah di-hash (hash bcrypt biasanya dimulai dengan $2a, $2b, atau $2y)
            const isHashed = user.password.startsWith('$2a') || user.password.startsWith('$2b') || user.password.startsWith('$2y');
            
            if (isHashed) {
                console.log('   ✅ Password SUDAH di-hash (bcrypt)');
            } else {
                console.log('   ⚠️  Password BELUM di-hash (plain text)');
            }
        }

        console.log('\n' + '━'.repeat(80));
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

fixPasswordsInDatabase();
