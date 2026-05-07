import pool from '../src/modules/dyeing-unit/config/database.js';

async function listUsers() {
  try {
    const result = await pool.query('SELECT DISTINCT role FROM user_management');
    console.log('Roles currently in use by users:', result.rows.map(r => r.role));
    process.exit(0);
  } catch (error) {
    console.error('Error fetching users:', error);
    process.exit(1);
  }
}

listUsers();
