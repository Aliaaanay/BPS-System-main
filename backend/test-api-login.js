const http = require('http');

async function testLoginAPI() {
    try {
        console.log('🧪 TEST API LOGIN\n');
        
        const apiHost = 'localhost';
        const apiPort = 5000;
        const apiPath = '/api/auth/login';
        const testEmail = 'testlogin@bps.com';
        const testPassword = 'password123';
        
        console.log(`🌐 API: http://${apiHost}:${apiPort}${apiPath}`);
        console.log(`📧 Email: ${testEmail}`);
        console.log(`🔐 Password: ${testPassword}\n`);
        
        console.log('Mengirim request login...\n');
        
        const postData = JSON.stringify({
            email: testEmail,
            password: testPassword
        });
        
        const options = {
            hostname: apiHost,
            port: apiPort,
            path: apiPath,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            }
        };
        
        const req = http.request(options, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                try {
                    const response = JSON.parse(data);
                    
                    if (res.statusCode === 200) {
                        console.log('✅ LOGIN BERHASIL!\n');
                        console.log('Response dari server:');
                        console.log(JSON.stringify(response, null, 2));
                        
                        if (response.token) {
                            console.log('\n✅ Token diterima:', response.token.substring(0, 30) + '...');
                        }
                    } else {
                        console.log(`❌ LOGIN GAGAL (Status: ${res.statusCode})\n`);
                        console.log('Error Response:');
                        console.log(JSON.stringify(response, null, 2));
                    }
                    
                    process.exit(0);
                } catch (error) {
                    console.log('❌ Error parsing response:', error.message);
                    console.log('Raw response:', data);
                    process.exit(1);
                }
            });
        });
        
        req.on('error', (error) => {
            if (error.code === 'ECONNREFUSED') {
                console.log('❌ BACKEND TIDAK BERJALAN!');
                console.log('   Jalankan: node index.js di folder backend');
            } else {
                console.log(`❌ Error: ${error.message}`);
            }
            process.exit(1);
        });
        
        req.write(postData);
        req.end();
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

testLoginAPI();
