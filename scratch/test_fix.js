import pool from '../src/modules/dyeing-unit/config/database.js';

async function testCreateUser() {
  try {
    const payload = {
      username: 'test_admin_4',
      password: 'testpassword123',
      email: '',
      role: 'supervisour'
    };

    // Simulate the validation logic
    const { role } = payload;
    const roleCheck = await pool.query(
      'SELECT name FROM roles WHERE LOWER(name) = LOWER($1)',
      [role]
    );

    if (roleCheck.rows.length === 0) {
      console.log('Validation failed: Invalid role');
    } else {
      console.log('Validation passed: Role found in database');
      
      // Try to insert (but rollback so we don't pollute the db)
      await pool.query('BEGIN');
      try {
        const result = await pool.query(
          `INSERT INTO user_management (username, email, password, role, is_active)
           VALUES ($1, $2, $3, $4, true)
           RETURNING id, username, role`,
          [payload.username, payload.email || null, 'hashed_pass', role]
        );
        console.log('User created successfully:', result.rows[0]);
        await pool.query('ROLLBACK');
        console.log('Transaction rolled back successfully');
      } catch (e) {
        await pool.query('ROLLBACK');
        console.error('Insertion failed:', e.message);
      }
    }
    process.exit(0);
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}

testCreateUser();
