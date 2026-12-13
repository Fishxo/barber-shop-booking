const serviceModel = require('../models/serviceModel');

async function listServices(request, response, next) {
  try {
    response.json(await serviceModel.findActiveServices());
  } catch (error) {
    next(error);
  }
}

async function listAllServices(request, response, next) {
  try {
    response.json(await serviceModel.findAllServices());
  } catch (error) {
    next(error);
  }
}

// Turns a duplicate name or a negative price into a message the admin can act on.
function explain(error) {
  if (error.code !== '23505' && error.code !== '23514') return error;
  const readable = new Error(error.code === '23505' ? 'A service with this name already exists' : 'Price cannot be negative');
  readable.statusCode = 400;
  return readable;
}

async function createService(request, response, next) {
  try {
    const { name, description, price, duration_minutes } = request.body;
    if (!name?.trim() || !Number.isFinite(Number(price)) || !Number.isInteger(Number(duration_minutes)) || Number(duration_minutes) <= 0) {
      const error = new Error('Name, valid price, and positive duration_minutes are required');
      error.statusCode = 400;
      throw error;
    }

    const service = await serviceModel.createService({
      name,
      description,
      price: Number(price),
      duration_minutes: Number(duration_minutes),
      is_active: request.body.is_active ?? true,
    });
    response.status(201).json(service);
  } catch (error) {
    next(explain(error));
  }
}

async function updateService(request, response, next) {
  try {
    const { name, description, price, duration_minutes, is_active } = request.body;
    if (!name?.trim() || !Number.isFinite(Number(price)) || !Number.isInteger(Number(duration_minutes)) || Number(duration_minutes) <= 0 || typeof is_active !== 'boolean') {
      const error = new Error('Name, valid price, duration_minutes, and is_active are required');
      error.statusCode = 400;
      throw error;
    }

    const service = await serviceModel.updateService(request.params.id, {
      name,
      description,
      price: Number(price),
      duration_minutes: Number(duration_minutes),
      is_active,
    });

    if (!service) {
      const error = new Error('Service not found');
      error.statusCode = 404;
      throw error;
    }
    response.json(service);
  } catch (error) {
    next(explain(error));
  }
}

async function deleteService(request, response, next) {
  try {
    const service = await serviceModel.deactivateService(request.params.id);
    if (!service) {
      const error = new Error('Service not found');
      error.statusCode = 404;
      throw error;
    }
    response.json(service);
  } catch (error) {
    next(error);
  }
}

module.exports = { listServices, listAllServices, createService, updateService, deleteService };
