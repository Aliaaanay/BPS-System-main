const db = require('./config/db');

db.query("SELECT * FROM tb_users WHERE email = 'farfarifar28@gmail.com'")
  .then(([res]) => {
    console.log(res);
    process.exit(0);
  })
  .catch(e => {
    console.error(e);
    process.exit(1);
  });