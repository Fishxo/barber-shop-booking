const appointmentModel = require('../models/appointmentModel');
const serviceModel = require('../models/serviceModel');
const businessHoursModel = require('../models/businessHoursModel');
const barberModel = require('../models/barberModel');
const { generateBookingReference } = require('../utils/generateBookingReference');
const { PHONE_PATTERN, PHONE_MESSAGE } = require('../utils/phone');

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours * 60) + minutes;
}

function toTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;
}

function overlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

// A date the admin set wins over the weekly hours.
async function findHours(date) {
  return await businessHoursModel.findDateOverride(date)
    || businessHoursModel.findBusinessHoursByDay(new Date(`${date}T00:00:00Z`).getUTCDay());
}

function reject(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// With no choice given, the first barber takes it.
async function findBarber(barberId) {
  const barbers = await barberModel.findActiveBarbers();
  const barber = barberId ? barbers.find((item) => item.id === barberId) : barbers[0];
  if (!barber) throw reject(404, 'That barber is not available');
  return barber;
}

// Customers may type any time, so check it against the rules rather than the suggested list.
async function checkTime(service, barber, date, startTime) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) {
    throw reject(400, 'Invalid appointment date');
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(startTime)) throw reject(400, 'Enter a valid time');

  const hours = await findHours(date);
  if (!hours || hours.is_closed) throw reject(400, 'The shop is closed on that date');

  const start = toMinutes(startTime);
  const end = start + Number(service.duration_minutes);
  if (start < toMinutes(hours.opening_time) || end > toMinutes(hours.closing_time)) {
    throw reject(400, `Choose a time between ${hours.opening_time.slice(0, 5)} and ${hours.closing_time.slice(0, 5)} that finishes before closing`);
  }
  if (new Date(`${date}T${toTime(start)}`) <= new Date()) throw reject(400, 'That time has already passed');

  const blocking = await appointmentModel.findBlockingAppointments(date, barber.id);
  if (blocking.some((item) => overlap(start, end, toMinutes(item.start_time), toMinutes(item.end_time)))) {
    throw reject(409, 'The selected time is unavailable');
  }
  return { start_time: toTime(start), end_time: toTime(end) };
}

async function getAvailability(serviceId, date, barberId) {
  if (!serviceId || !date) {
    const error = new Error('serviceId and date are required');
    error.statusCode = 400;
    throw error;
  }

  const service = await serviceModel.findServiceById(serviceId);
  if (!service || !service.is_active) {
    const error = new Error('Active service not found');
    error.statusCode = 404;
    throw error;
  }

  const targetDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(targetDate.getTime())) {
    const error = new Error('Invalid appointment date');
    error.statusCode = 400;
    throw error;
  }

  const hours = await findHours(date);
  if (!hours || hours.is_closed) return [];

  const now = new Date();
  const duration = Number(service.duration_minutes);
  const opening = toMinutes(hours.opening_time.slice(0, 5));
  const closing = toMinutes(hours.closing_time.slice(0, 5));
  const barber = await findBarber(barberId);
  const blocking = await appointmentModel.findBlockingAppointments(date, barber.id);
  const available = [];

  for (let start = opening; start + duration <= closing; start += 30) {
    const end = start + duration;

    const isBlocked = blocking.some((appointment) => overlap(
      start,
      end,
      toMinutes(appointment.start_time.slice(0, 5)),
      toMinutes(appointment.end_time.slice(0, 5)),
    ));

    if (isBlocked) continue;

    const slotDate = new Date(`${date}T${toTime(start).slice(0, 5)}:00`);
    if (slotDate <= now) continue;

    available.push({ start_time: toTime(start), end_time: toTime(end) });
  }

  return available;
}

async function createBooking(body) {
  const { serviceId, barberId, appointmentDate, startTime, customerName, customerPhone } = body || {};

  if (!serviceId || !appointmentDate || !startTime || !customerName?.trim() || !customerPhone?.trim()) {
    const error = new Error('serviceId, appointmentDate, startTime, customerName, and customerPhone are required');
    error.statusCode = 400;
    throw error;
  }

  if (!PHONE_PATTERN.test(customerPhone.trim())) {
    const error = new Error(PHONE_MESSAGE);
    error.statusCode = 400;
    throw error;
  }

  const service = await serviceModel.findServiceById(serviceId);
  if (!service || !service.is_active) {
    const error = new Error('Active service not found');
    error.statusCode = 404;
    throw error;
  }

  const barber = await findBarber(barberId);
  const slot = await checkTime(service, barber, String(appointmentDate), String(startTime));

  const appointment = await appointmentModel.createAppointment({
    customer_name: customerName,
    customer_phone: customerPhone,
    service_id: serviceId,
    barber_id: barber.id,
    appointment_date: appointmentDate,
    start_time: slot.start_time,
    end_time: slot.end_time,
    booking_reference: generateBookingReference(),
  });

  return appointment;
}

module.exports = { getAvailability, createBooking };
