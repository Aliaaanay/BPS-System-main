const os = require('os');
const { exec } = require('child_process');
const { promisify } = require('util');

const execPromise = promisify(exec);

async function checkAndStartMySQL() {
    console.log('🔍 Memeriksa status MySQL...\n');
    
    try {
        // Cek apakah MySQL service ada
        const { stdout } = await execPromise('Get-Service MySQL80 -ErrorAction SilentlyContinue | Format-Table -AutoSize', 
            { shell: 'powershell' });
        
        if (stdout.includes('Running')) {
            console.log('✅ MySQL80 sudah berjalan!\n');
            return true;
        } else if (stdout.includes('Stopped')) {
            console.log('⏸️  MySQL80 ditemukan tapi belum berjalan.');
            console.log('📝 Memulai MySQL80 service...\n');
            
            await execPromise('Start-Service MySQL80 -ErrorAction SilentlyContinue', 
                { shell: 'powershell', admin: true });
            
            // Tunggu 2 detik untuk service start
            await new Promise(resolve => setTimeout(resolve, 2000));
            console.log('✅ MySQL80 berhasil dimulai!\n');
            return true;
        }
    } catch (error) {
        console.log('⚠️  MySQL80 tidak ditemukan, mencoba MySQL57...\n');
    }
    
    try {
        const { stdout } = await execPromise('Get-Service MySQL57 -ErrorAction SilentlyContinue | Format-Table -AutoSize', 
            { shell: 'powershell' });
        
        if (stdout.includes('Stopped')) {
            console.log('📝 Memulai MySQL57 service...\n');
            await execPromise('Start-Service MySQL57 -ErrorAction SilentlyContinue', 
                { shell: 'powershell' });
            await new Promise(resolve => setTimeout(resolve, 2000));
            console.log('✅ MySQL57 berhasil dimulai!\n');
            return true;
        }
    } catch (error) {
        // Lanjut ke error handling
    }
    
    // Jika service tidak ditemukan, check XAMPP
    console.log('⚠️  Service MySQL tidak ditemukan.');
    console.log('💡 Kemungkinan Anda menggunakan XAMPP.\n');
    console.log('📋 Solusi Manual:');
    console.log('1. Buka XAMPP Control Panel');
    console.log('2. Klik tombol "Start" di sebelah "MySQL"');
    console.log('3. Tunggu status berubah menjadi "Running"');
    console.log('4. Jalankan kembali: node index.js\n');
    
    return false;
}

module.exports = { checkAndStartMySQL };
