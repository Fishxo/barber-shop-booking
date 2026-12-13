const pool = require('../config/database');

// The first of these is used when a request names no barber.
const ORDER = 'ORDER BY is_active DESC, created_at, id';

async function findActiveBarbers() {
  const result = await pool.query(`SELECT id, name FROM barbers WHERE is_active ${ORDER}`);
  return result.rows;
}

async function findAllBarbers() {
  const result = await pool.query(`SELECT id, name, is_active FROM barbers ${ORDER}`);
  return result.rows;
}

async function createBarber(name) {
  const result = await pool.query('INSERT INTO barbers (name) VALUES ($1) RETURNING id, name, is_active', [name]);
  return result.rows[0];
}

// Refuses to hide the only barber left, or customers could not book at all.
async function updateBarber(id, name, isActive) {
  const result = await pool.query(`
    UPDATE barbers SET name = $2, is_active = $3
    WHERE id = $1
      AND ($3 OR EXISTS (SELECT 1 FROM barbers WHERE is_active AND id <> $1))
    RETURNING id, name, is_active
  `, [id, name, isActive]);
  return result.rows[0] || null;
}

module.exports = { findActiveBarbers, findAllBarbers, createBarber, updateBarber };
