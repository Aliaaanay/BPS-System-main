const Operasional = require('./models/Operasional');
const PenerbitanFaktur = require('./models/PenerbitanFaktur');

async function test() {
    try {
        const op = await Operasional.findAll({ limit: 1, raw: true });
        console.log("Operasional:", op);
        const pf = await PenerbitanFaktur.findAll({ limit: 1, raw: true });
        console.log("PenerbitanFaktur:", pf);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
test();