const pool = require('../config/database');

async function findActiveServices() {
  const result = await pool.query(`
    SELECT id, name, description, price, duration_minutes, is_active, created_at, updated_at
    FROM services
    WHERE is_active = TRUE
    ORDER BY name
  `);
  return result.rows;
}

// Includes hidden services, for the admin.
async function findAllServices() {
  const result = await pool.query('SELECT * FROM services ORDER BY is_active DESC, name');
  return result.rows;
}

async function findServiceById(id) {
  const result = await pool.query('SELECT * FROM services WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function createService(service) {
  const result = await pool.query(`
    INSERT INTO services (name, description, price, duration_minutes, is_active)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `, [service.name.trim(), service.description?.trim() || null, service.price, service.duration_minutes, service.is_active ?? true]);
  return result.rows[0];
}

async function updateService(id, service) {
  const result = await pool.query(`
    UPDATE services
    SET name = $1, description = $2, price = $3, duration_minutes = $4,
        is_active = $5, updated_at = NOW()
    WHERE id = $6
    RETURNING *
  `, [service.name.trim(), service.description?.trim() || null, service.price, service.duration_minutes, service.is_active, id]);
  return result.rows[0] || null;
}

async function deactivateService(id) {
  const result = await pool.query(`
    UPDATE services SET is_active = FALSE, updated_at = NOW()
    WHERE id = $1
    RETURNING *
  `, [id]);
  return result.rows[0] || null;
}

module.exports = { findActiveServices, findAllServices, findServiceById, createService, updateService, deactivateService };
