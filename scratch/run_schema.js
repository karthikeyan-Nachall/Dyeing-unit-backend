const { Client } = require('pg');
const fs = require('fs');

async function run() {
  const client = new Client({
    user: 'admin',
    host: 'localhost',
    database: 'rateCalculatorsf',
    password: 'root',
    port: 5432,
  });

  try {
    await client.connect();
    console.log('Connected to DB');
    const sql = fs.readFileSync('d:/dye_unit/rate-calculator/database/schema.sql', 'utf8');
    const dyeingUnitSQL = sql.split('--  Dyeing Unit Module Migrations')[1];
    if (dyeingUnitSQL) {
        await client.query(dyeingUnitSQL);
        console.log('Dyeing Unit Schema applied successfully.');
    } else {
        console.log('Dyeing unit section not found');
    }
  } catch (err) {
    console.error('Failed to apply schema:', err);
  } finally {
    await client.end();
  }
}
run();
