const fs = require('fs');
const path = require('path');
const pool = require('../config/database.js');

async function runMigration() {
  const client = await pool.connect();
  try {
    const file = '010_fix_mlr_code_constraint.sql';
    console.log(`📄 Running migration: ${file}`);
    const filePath = path.join(__dirname, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    await client.query(sql);
    console.log(`✅ Completed: ${file}\n`);
  } catch (error) {
    if (error.code === '42701') {
      console.log('ℹ️ Constraint already exists, skipping.');
    } else {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration().catch(err => {
  console.error(err);
  process.exit(1);
});
