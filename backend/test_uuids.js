import pg from 'pg';

const { Pool } = pg;
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'aisp_db',
  password: 'placeholder_password123',
  port: 5432,
});

async function getCases() {
  try {
    const result = await pool.query('SELECT id, title, is_active FROM case_variants LIMIT 5');
    console.log('Case Variants:');
    result.rows.forEach(row => {
      console.log(`- ${row.id}: ${row.title} (active: ${row.is_active})`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

getCases();
