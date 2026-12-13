require('dotenv').config();

const bcrypt = require('bcrypt');
const pool = require('./config/database');

// The development password is public, so a hosted database must be given its own.
const adminPassword = process.env.ADMIN_PASSWORD || (pool.isLocalDatabase ? 'Admin123!' : '');

async function seed() {
  if (!pool.isLocalDatabase && (adminPassword.length < 12 || adminPassword === 'Admin123!')) {
    console.error('Database seed failed: set ADMIN_PASSWORD to a new password of at least 12 characters.');
    process.exitCode = 1;
    await pool.end();
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      INSERT INTO business_hours (day_of_week, opening_time, closing_time, is_closed)
      VALUES
        (0, NULL, NULL, TRUE),
        (1, '09:00', '18:00', FALSE),
        (2, '09:00', '18:00', FALSE),
        (3, '09:00', '18:00', FALSE),
        (4, '09:00', '18:00', FALSE),
        (5, '09:00', '18:00', FALSE),
        (6, '09:00', '16:00', FALSE)
      ON CONFLICT (day_of_week) DO NOTHING
    `);

    await client.query(`
      INSERT INTO services (name, description, price, duration_minutes)
      VALUES
        ('Classic Haircut', 'A tailored haircut with a clean finish.', 25.00, 30),
        ('Beard Trim', 'Detailed beard shaping and trimming.', 15.00, 20),
        ('Haircut & Beard', 'A complete haircut and beard grooming service.', 35.00, 45)
      ON CONFLICT (name) DO NOTHING
    `);

    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await client.query(`
      INSERT INTO admins (name, username, password_hash)
      VALUES ('Shop Administrator', 'admin', $1)
      ON CONFLICT (username) DO NOTHING
    `, [passwordHash]);

    await client.query('COMMIT');
    console.log('Database seed completed.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Database seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
