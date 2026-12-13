const businessHoursModel = require('../models/businessHoursModel');

async function listBusinessHours(request, response, next) {
  try {
    response.json(await businessHoursModel.findAllBusinessHours());
  } catch (error) {
    next(error);
  }
}

async function updateBusinessHours(request, response, next) {
  try {
    if (!Array.isArray(request.body) || request.body.length !== 7) {
      const error = new Error('Business hours must contain seven day entries');
      error.statusCode = 400;
      throw error;
    }

    const days = new Set();
    for (const item of request.body) {
      const day = Number(item.day_of_week);
      if (!Number.isInteger(day) || day < 0 || day > 6 || days.has(day)) {
        const error = new Error('Each day must have a unique day_of_week from 0 to 6');
        error.statusCode = 400;
        throw error;
      }
      days.add(day);

      if (typeof item.is_closed !== 'boolean') {
        const error = new Error('is_closed is required for every day');
        error.statusCode = 400;
        throw error;
      }
      if (!item.is_closed && (!item.opening_time || !item.closing_time)) {
        const error = new Error('Opening and closing times are required for open days');
        error.statusCode = 400;
        throw error;
      }
    }

    response.json(await businessHoursModel.updateBusinessHours(request.body));
  } catch (error) {
    next(error);
  }
}

function requireDate(date) {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(date)) {
    const error = new Error('Date must be a real day in YYYY-MM-DD form');
    error.statusCode = 400;
    throw error;
  }
}

async function listDateOverrides(request, response, next) {
  try {
    response.json(await businessHoursModel.findDateOverridesFrom(new Date().toLocaleDateString('en-CA')));
  } catch (error) {
    next(error);
  }
}

async function saveDateOverride(request, response, next) {
  try {
    requireDate(request.params.date);
    const { is_closed: isClosed, opening_time: opening, closing_time: closing } = request.body || {};
    const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(value || '');
    if (typeof isClosed !== 'boolean' || (!isClosed && !(isTime(opening) && isTime(closing) && opening < closing))) {
      const error = new Error('Choose closed, or an opening time earlier than the closing time');
      error.statusCode = 400;
      throw error;
    }
    response.json(await businessHoursModel.saveDateOverride(request.params.date, request.body));
  } catch (error) {
    next(error);
  }
}

async function deleteDateOverride(request, response, next) {
  try {
    requireDate(request.params.date);
    await businessHoursModel.deleteDateOverride(request.params.date);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
}

module.exports = { listBusinessHours, updateBusinessHours, listDateOverrides, saveDateOverride, deleteDateOverride };
