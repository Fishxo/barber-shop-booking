const pool = require('../config/database');

async function findAllBusinessHours() {
  const result = await pool.query(`
    SELECT id, day_of_week, opening_time, closing_time, is_closed
    FROM business_hours
    ORDER BY day_of_week
  `);
  return result.rows;
}

async function findBusinessHoursByDay(dayOfWeek) {
  const result = await pool.query(`
    SELECT id, day_of_week, opening_time, closing_time, is_closed
    FROM business_hours
    WHERE day_of_week = $1
  `, [dayOfWeek]);
  return result.rows[0] || null;
}

async function updateBusinessHours(hours) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const updated = [];

    for (const item of hours) {
      const result = await client.query(`
        INSERT INTO business_hours (day_of_week, opening_time, closing_time, is_closed)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (day_of_week) DO UPDATE
        SET opening_time = EXCLUDED.opening_time,
            closing_time = EXCLUDED.closing_time,
            is_closed = EXCLUDED.is_closed
        RETURNING id, day_of_week, opening_time, closing_time, is_closed
      `, [item.day_of_week, item.is_closed ? null : item.opening_time, item.is_closed ? null : item.closing_time, item.is_closed]);
      updated.push(result.rows[0]);
    }

    await client.query('COMMIT');
    return updated;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function findDateOverride(date) {
  const result = await pool.query('SELECT day, is_closed, opening_time, closing_time FROM date_overrides WHERE day = $1', [date]);
  return result.rows[0] || null;
}

async function findDateOverridesFrom(date) {
  const result = await pool.query('SELECT day, is_closed, opening_time, closing_time FROM date_overrides WHERE day >= $1 ORDER BY day', [date]);
  return result.rows;
}

async function saveDateOverride(date, { is_closed, opening_time, closing_time }) {
  const result = await pool.query(`
    INSERT INTO date_overrides (day, is_closed, opening_time, closing_time)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (day) DO UPDATE
    SET is_closed = EXCLUDED.is_closed,
        opening_time = EXCLUDED.opening_time,
        closing_time = EXCLUDED.closing_time
    RETURNING day, is_closed, opening_time, closing_time
  `, [date, is_closed, is_closed ? null : opening_time, is_closed ? null : closing_time]);
  return result.rows[0];
}

async function deleteDateOverride(date) {
  await pool.query('DELETE FROM date_overrides WHERE day = $1', [date]);
}

module.exports = {
  findAllBusinessHours,
  findBusinessHoursByDay,
  updateBusinessHours,
  findDateOverride,
  findDateOverridesFrom,
  saveDateOverride,
  deleteDateOverride,
};
