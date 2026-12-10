const bcrypt = require('bcrypt');
const db = require('./config/db');

async function resetPasswordForTesting() {
    try {
        console.log('🔑 RESET PASSWORD UNTUK TESTING\n');
        await db.authenticate();
        console.log('✅ Koneksi database berhasil\n');

        const testEmail = 'testlogin@bps.com';
        const newPassword = 'password123';
        
        console.log(`📧 Target: ${testEmail}`);
        console.log(`🔐 Password baru: ${newPassword}\n`);
        
        // Hash password baru
        console.log('Hashing password...');
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        console.log(`✅ Password ter-hash\n`);
        
        // Update ke database
        const result = await db.query(
            `UPDATE tb_users SET password = :hashedPassword WHERE email = :email`,
            { 
                replacements: { hashedPassword, email: testEmail },
                type: db.QueryTypes.UPDATE
            }
        );
        
        console.log(`✅ Password berhasil di-update`);
        
        if (result && result[1] === 0) {
            console.log(`\n⚠️  Email ${testEmail} tidak ditemukan di database`);
        } else {
            console.log(`\n✅ Sekarang coba login dengan:`);
            console.log(`   Email: ${testEmail}`);
            console.log(`   Password: ${newPassword}`);
        }
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

resetPasswordForTesting();
