const bcrypt = require('bcrypt');
const db = require('./config/db');
const User = require('./models/User');
const { Op } = require('sequelize');

async function directLoginTest() {
    try {
        console.log('🧪 DIRECT LOGIN TEST (Tanpa API)\n');
        
        await db.authenticate();
        console.log('✅ Database connected\n');
        
        const testEmail = 'testlogin@bps.com';
        const testPassword = 'password123';
        
        console.log(`📧 Email: ${testEmail}`);
        console.log(`🔐 Password: ${testPassword}\n`);
        
        // Step 1: Find user
        console.log('Step 1: Mencari user...');
        let identifier = testEmail.trim().toLowerCase();
        
        console.log(`  Mencari dengan identifier: "${identifier}"`);
        
        try {
            const user = await User.findOne({
                where: {
                    [Op.or]: [
                        { email: identifier },
                        { phone: identifier }
                    ]
                }
            });
            
            if (!user) {
                console.log('❌ User tidak ditemukan');
                process.exit(0);
            }
            
            console.log('✅ User ditemukan');
            console.log(`   ID: ${user.id}`);
            console.log(`   Email: ${user.email}`);
            console.log(`   Role: ${user.role}`);
            
            // Step 2: Compare password
            console.log('\nStep 2: Membandingkan password...');
            const isMatch = await bcrypt.compare(testPassword, user.password);
            
            if (!isMatch) {
                console.log('❌ Password tidak cocok');
                process.exit(0);
            }
            
            console.log('✅ Password cocok!\n');
            console.log('🎉 LOGIN BERHASIL DILAKUKAN');
            console.log(`   User ID: ${user.id}`);
            console.log(`   Email: ${user.email}`);
            console.log(`   Role: ${user.role}`);
            
            process.exit(0);
            
        } catch (error) {
            console.log('❌ Error saat query user:');
            console.log(`   ${error.message}`);
            if (error.sql) {
                console.log(`   SQL: ${error.sql}`);
            }
            process.exit(1);
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

directLoginTest();
