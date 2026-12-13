const pool = require('../config/database');

async function findAdminByUsername(username) {
  const result = await pool.query(
    'SELECT id, name, username, password_hash, created_at FROM admins WHERE username = $1',
    [username],
  );
  return result.rows[0] || null;
}

module.exports = { findAdminByUsername };
