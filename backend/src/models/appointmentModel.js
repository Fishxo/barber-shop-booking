const pool = require('../config/database');

async function findBlockingAppointments(date, barberId) {
  const result = await pool.query(`
    SELECT id, start_time, end_time, status
    FROM appointments
    WHERE appointment_date = $1
      AND barber_id = $2
      AND status IN ('PENDING', 'APPROVED')
    ORDER BY start_time
  `, [date, barberId]);
  return result.rows;
}

// The line is first come, first served: numbered per barber and day by when the request was made.
// Customers and the admin both read this, so they always see the same number.
const QUEUE_NUMBER = `
  CASE WHEN a.status IN ('PENDING', 'APPROVED', 'COMPLETED') THEN (
    SELECT COUNT(*)::int + 1 FROM appointments o
    WHERE o.appointment_date = a.appointment_date
      AND o.barber_id = a.barber_id
      AND o.status IN ('PENDING', 'APPROVED', 'COMPLETED')
      AND (o.created_at, o.id) < (a.created_at, a.id)
  ) END AS queue_number
`;

// people_ahead: accepted customers still waiting who asked before this one.
const CUSTOMER_APPOINTMENT = `
  SELECT a.id, a.customer_name, a.customer_phone, a.appointment_date,
         a.start_time, a.end_time, a.status, a.booking_reference,
         s.name AS service_name, s.price, s.duration_minutes, b.name AS barber_name,
         ${QUEUE_NUMBER},
         CASE WHEN a.status = 'APPROVED' THEN (
           SELECT COUNT(*)::int FROM appointments o
           WHERE o.appointment_date = a.appointment_date
             AND o.barber_id = a.barber_id
             AND o.status = 'APPROVED'
             AND (o.created_at, o.id) < (a.created_at, a.id)
         ) END AS people_ahead
  FROM appointments a
  JOIN services s ON s.id = a.service_id
  JOIN barbers b ON b.id = a.barber_id
`;

async function findAppointmentByReference(reference) {
  const result = await pool.query(`${CUSTOMER_APPOINTMENT} WHERE a.booking_reference = $1`, [reference]);
  return result.rows[0] || null;
}

async function findAppointmentById(id) {
  const result = await pool.query(`
    SELECT a.*, s.name AS service_name, s.price, s.duration_minutes, b.name AS barber_name, ${QUEUE_NUMBER}
    FROM appointments a
    JOIN services s ON s.id = a.service_id
    JOIN barbers b ON b.id = a.barber_id
    WHERE a.id = $1
  `, [id]);
  return result.rows[0] || null;
}

async function findAllAppointments() {
  const result = await pool.query(`
    SELECT a.*, s.name AS service_name, b.name AS barber_name, ${QUEUE_NUMBER}
    FROM appointments a
    JOIN services s ON s.id = a.service_id
    JOIN barbers b ON b.id = a.barber_id
    ORDER BY a.appointment_date DESC, a.start_time DESC
  `);
  return result.rows;
}

async function createAppointment(appointment) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [appointment.appointment_date]);

    const conflict = await client.query(`
      SELECT id FROM appointments
      WHERE appointment_date = $1
        AND barber_id = $4
        AND status IN ('PENDING', 'APPROVED')
        AND $2 < end_time
        AND $3 > start_time
      LIMIT 1
    `, [appointment.appointment_date, appointment.start_time, appointment.end_time, appointment.barber_id]);

    if (conflict.rows.length > 0) {
      const error = new Error('The selected appointment time is no longer available');
      error.statusCode = 409;
      throw error;
    }

    const result = await client.query(`
      INSERT INTO appointments
        (customer_name, customer_phone, service_id, appointment_date, start_time, end_time,
         status, booking_reference, barber_id)
      VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', $7, $8)
      RETURNING *
    `, [appointment.customer_name.trim(), appointment.customer_phone.trim(), appointment.service_id,
        appointment.appointment_date, appointment.start_time, appointment.end_time,
        appointment.booking_reference, appointment.barber_id]);

    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function updateAppointmentStatus(id, status) {
  const result = await pool.query(`
    UPDATE appointments
    SET status = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `, [status, id]);
  return result.rows[0] || null;
}

async function findAppointmentsByPhone(phone) {
  const result = await pool.query(`
    ${CUSTOMER_APPOINTMENT}
    WHERE btrim(a.customer_phone) = btrim($1)
    ORDER BY a.appointment_date DESC, a.start_time DESC, a.created_at DESC
  `, [phone]);
  return result.rows;
}

async function deleteAppointments(scope, today) {
  const result = scope === 'all'
    ? await pool.query('DELETE FROM appointments')
    : await pool.query("DELETE FROM appointments WHERE appointment_date < $1 OR status IN ('REJECTED', 'CANCELLED')", [today]);
  return result.rowCount;
}

module.exports = {
  deleteAppointments,
  findBlockingAppointments,
  findAppointmentByReference,
  findAppointmentById,
  findAllAppointments,
  createAppointment,
  updateAppointmentStatus,
  findAppointmentsByPhone,
};
