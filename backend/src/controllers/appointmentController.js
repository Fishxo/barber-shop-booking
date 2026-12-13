const appointmentModel = require('../models/appointmentModel');
const appointmentService = require('../services/appointmentService');

async function getAvailability(request, response, next) {
  try {
    const { serviceId, date, barberId } = request.query;
    const slots = await appointmentService.getAvailability(serviceId, date, barberId);
    response.json({ date, serviceId, availableSlots: slots });
  } catch (error) {
    next(error);
  }
}

async function createAppointment(request, response, next) {
  try {
    const appointment = await appointmentService.createBooking(request.body);
    const tracked = await appointmentModel.findAppointmentByReference(appointment.booking_reference);
    response.status(201).json(tracked);
  } catch (error) {
    next(error);
  }
}

async function trackAppointment(request, response, next) {
  try {
    const phone = request.params.phone;
    if (!phone?.trim()) {
      const error = new Error('Phone number is required');
      error.statusCode = 400;
      throw error;
    }

    response.json(await appointmentModel.findAppointmentsByPhone(phone));
  } catch (error) {
    next(error);
  }
}

async function listAppointments(request, response, next) {
  try {
    response.json(await appointmentModel.findAllAppointments());
  } catch (error) {
    next(error);
  }
}

async function getAppointment(request, response, next) {
  try {
    const appointment = await appointmentModel.findAppointmentById(request.params.id);
    if (!appointment) {
      const error = new Error('Appointment not found');
      error.statusCode = 404;
      throw error;
    }
    response.json(appointment);
  } catch (error) {
    next(error);
  }
}

async function updateStatus(request, response, next) {
  try {
    const { status } = request.body;
    const allowed = ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED'];
    if (!allowed.includes(status)) {
      const error = new Error('Invalid appointment status');
      error.statusCode = 400;
      throw error;
    }

    const appointment = await appointmentModel.updateAppointmentStatus(request.params.id, status);
    if (!appointment) {
      const error = new Error('Appointment not found');
      error.statusCode = 404;
      throw error;
    }
    response.json(appointment);
  } catch (error) {
    next(error);
  }
}

async function resetAppointments(request, response, next) {
  try {
    const { scope, confirm } = request.body || {};
    if (!['history', 'all'].includes(scope) || confirm !== 'RESET') {
      const error = new Error('Type RESET to confirm');
      error.statusCode = 400;
      throw error;
    }
    // The server's own date, so a wrong date from the browser cannot widen what gets deleted.
    const deleted = await appointmentModel.deleteAppointments(scope, new Date().toLocaleDateString('en-CA'));
    response.json({ deleted });
  } catch (error) {
    next(error);
  }
}

module.exports = { resetAppointments, getAvailability, createAppointment, trackAppointment, listAppointments, getAppointment, updateStatus };
