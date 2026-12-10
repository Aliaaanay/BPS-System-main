require('dotenv').config();

const bcrypt = require('bcrypt');
const db = require('./config/db');
const User = require('./models/User');

const defaultPassword = process.env.DEFAULT_SEED_PASSWORD || 'password123';

const users = [
    { email: 'farfarifar28@gmail.com', role: 'admin' },
    { email: 'bintangplastiksempurna@gmail.com', role: 'admin' },
    { email: 'testlogin@bps.com', role: 'customer' },
    { email: 'saffirafira849@gmail.com', role: 'supplier' },
    { email: 'farizaarlis28@gmail.com', role: 'customer' },
    { email: 'farlistiana@gmail.com', role: 'supplier' }
];

async function seedUsers() {
    await db.authenticate();
    await User.sync();

    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    for (const user of users) {
        const [record, created] = await User.findOrCreate({
            where: { email: user.email },
            defaults: {
                ...user,
                password: hashedPassword,
                status: 'active'
            }
        });

        if (!created) {
            await record.update({
                role: user.role,
                password: hashedPassword,
                status: 'active'
            });
        }

        console.log(`${created ? 'Dibuat' : 'Diperbarui'}: ${user.email} (${user.role})`);
    }

    console.log(`\nSelesai. Password default semua akun seed: ${defaultPassword}`);
}

seedUsers()
    .catch((error) => {
        console.error('Gagal seed user:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.close();
    });
