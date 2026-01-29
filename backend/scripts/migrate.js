const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

async function migrate() {
  const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'aisp_db',
    password: process.env.DB_PASSWORD || 'placeholder_password123',
    port: process.env.DB_PORT || 5432,
  });

  try {
    console.log('🔄 Starting database migration...');
    
    // Read and execute migration SQL
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'migrate.sql'), 
      'utf8'
    );
    
    await pool.query(migrationSQL);
    
    console.log('✅ Database migration completed successfully!');
    console.log('📊 Tables created: users, training_sessions, training_messages, score_records, case_variants');
    console.log('👥 Sample data inserted: 2 case variants, 2 users');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  migrate();
}

module.exports = { migrate };