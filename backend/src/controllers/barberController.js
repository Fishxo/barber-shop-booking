const barberModel = require('../models/barberModel');

function fail(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function readName(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 100) throw fail(400, 'Enter the barber\'s name');
  return name;
}

// Turns a repeated name into a message the admin can act on.
const explain = (error) => (error.code === '23505' ? fail(400, 'A barber with this name already exists') : error);

async function listBarbers(request, response, next) {
  try {
    response.json(await barberModel.findActiveBarbers());
  } catch (error) {
    next(error);
  }
}

async function listAllBarbers(request, response, next) {
  try {
    response.json(await barberModel.findAllBarbers());
  } catch (error) {
    next(error);
  }
}

async function createBarber(request, response, next) {
  try {
    response.status(201).json(await barberModel.createBarber(readName(request.body)));
  } catch (error) {
    next(explain(error));
  }
}

async function updateBarber(request, response, next) {
  try {
    const name = readName(request.body);
    if (typeof request.body.is_active !== 'boolean') throw fail(400, 'is_active is required');
    const barber = await barberModel.updateBarber(request.params.id, name, request.body.is_active);
    if (!barber) throw fail(400, 'At least one barber must stay shown');
    response.json(barber);
  } catch (error) {
    next(explain(error));
  }
}

module.exports = { listBarbers, listAllBarbers, createBarber, updateBarber };
