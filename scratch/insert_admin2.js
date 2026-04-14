const { Client } = require('pg');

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
    await client.query(`
      INSERT INTO user_management (username, email, password, role, is_active)
      VALUES (
          'admin2',
          'admin2@dyeingunit.com',
          '$2b$10$kgB2Y5iLyKyXSVN6a8D97.Im12DdbzmLJYWQk6RI8umunqJ7DP4/m',
          'admin',
          true
      )
      ON CONFLICT (username) DO NOTHING;
    `);
    console.log('Admin2 seeded successfully.');
  } catch (err) {
    console.error('Failed to seed:', err);
  } finally {
    await client.end();
  }
}
run();
