import pool from '../config/database.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration(migrationFile) {
  try {
    console.log('✅ Connected to PostgreSQL database');
    
    const migrationPath = path.join(__dirname, '..', 'migrations', migrationFile);
    console.log(`📄 Running migration: ${migrationFile}`);
    
    const sql = await fs.readFile(migrationPath, 'utf-8');
    await pool.query(sql);
    
    console.log(`✅ Migration ${migrationFile} completed successfully`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

const migrationFile = process.argv[2];
if (!migrationFile) {
  console.error('Usage: node run_single_migration.js <migration-file>');
  process.exit(1);
}

runMigration(migrationFile);


