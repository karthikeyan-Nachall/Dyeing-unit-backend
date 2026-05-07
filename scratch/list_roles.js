import pool from '../src/modules/dyeing-unit/config/database.js';

async function listRoles() {
  try {
    const result = await pool.query('SELECT name FROM roles');
    console.log('Available roles:', result.rows.map(r => r.name));
    process.exit(0);
  } catch (error) {
    console.error('Error fetching roles:', error);
    process.exit(1);
  }
}

listRoles();
