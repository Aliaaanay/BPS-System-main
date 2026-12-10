const bcrypt = require('bcrypt');
const db = require('./config/db');
const User = require('./models/User');
const { Op } = require('sequelize');

async function testLogin() {
    try {
        console.log('🔍 TEST LOGIN SYSTEM\n');
        console.log('Menghubungkan ke database...');
        await db.authenticate();
        console.log('✅ Koneksi database berhasil\n');

        // Ambil akun admin untuk test
        const [users] = await db.query(`SELECT * FROM tb_users WHERE role = 'admin' LIMIT 1`);
        
        if (users.length === 0) {
            console.log('❌ Tidak ada akun admin untuk test');
            process.exit(0);
        }

        const testUser = users[0];
        console.log(`📧 Test dengan akun: ${testUser.email}`);
        console.log(`🔐 Password di database (hash): ${testUser.password.substring(0, 20)}...`);
        console.log(`📱 Phone: ${testUser.phone || '-'}`);
        console.log(`👤 Role: ${testUser.role}\n`);

        // TEST 1: Login dengan Sequelize menggunakan email
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('TEST 1: Cari user dengan Sequelize (email)');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        
        try {
            const userFromSeq = await User.findOne({
                where: {
                    [Op.or]: [
                        { email: testUser.email.toLowerCase() },
                        { phone: testUser.email.toLowerCase() }
                    ]
                }
            });
            
            if (userFromSeq) {
                console.log('✅ User ditemukan dengan Sequelize');
                console.log(`   Email: ${userFromSeq.email}`);
                console.log(`   Role: ${userFromSeq.role}`);
            } else {
                console.log('❌ User TIDAK ditemukan dengan Sequelize');
            }
        } catch (error) {
            console.log(`❌ Error Sequelize: ${error.message}`);
        }

        // TEST 2: Simulasi login dengan berbagai password
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('TEST 2: Test password compare');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        // Minta user input password
        const readline = require('readline');
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        rl.question('📝 Masukkan password untuk testing: ', async (password) => {
            try {
                const isMatch = await bcrypt.compare(password, testUser.password);
                
                if (isMatch) {
                    console.log('✅ PASSWORD COCOK! Bcrypt compare berhasil');
                } else {
                    console.log('❌ PASSWORD TIDAK COCOK');
                    console.log(`   Input password: ${password}`);
                    console.log(`   Hash di DB: ${testUser.password.substring(0, 20)}...`);
                }
            } catch (error) {
                console.log(`❌ Error bcrypt: ${error.message}`);
            }

            // TEST 3: Cek case sensitivity
            console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            console.log('TEST 3: Case Sensitivity Check');
            console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
            
            const emailLower = testUser.email.toLowerCase();
            const emailOrig = testUser.email;
            
            console.log(`Email original: ${emailOrig}`);
            console.log(`Email lowercase: ${emailLower}`);
            console.log(`Sama? ${emailLower === emailOrig.toLowerCase() ? '✅ YA' : '❌ TIDAK'}`);

            console.log('\n' + '━'.repeat(55));
            console.log('✅ TEST SELESAI');
            rl.close();
            process.exit(0);
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

testLogin();
