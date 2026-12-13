function validateBody(fields) {
  return (request, response, next) => {
    for (const field of fields) {
      const value = request.body[field];
      if (typeof value === 'string' && value.trim()) {
        continue;
      }
      if (typeof value === 'number' && Number.isFinite(value)) {
        continue;
      }
      if (typeof value === 'boolean') {
        continue;
      }

      const error = new Error(`${field} is required`);
      error.statusCode = 400;
      return next(error);
    }

    next();
  };
}

module.exports = { validateBody };
