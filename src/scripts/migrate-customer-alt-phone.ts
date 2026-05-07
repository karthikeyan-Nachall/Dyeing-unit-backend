import {SfDataSource} from '../datasources';

async function migrate() {
  const ds = new SfDataSource();
  console.log('Running migration: Add alt_phone to customer_master...');
  
  try {
    await ds.execute(`
      ALTER TABLE customer_master 
      ADD COLUMN IF NOT EXISTS alt_phone VARCHAR(50);
    `);
    console.log('Migration successful: alt_phone column added or already exists.');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    process.exit(0);
  }
}

migrate();
