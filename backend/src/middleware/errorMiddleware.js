function notFound(request, response, next) {
  const error = new Error(`Route not found: ${request.method} ${request.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, request, response, next) {
  const statusCode = error.statusCode || (error.code === '23505' ? 409 : 500);

  if (error.code === '23P01' || error.statusCode === 409) {
    return response.status(409).json({ message: 'The selected appointment time is no longer available' });
  }

  // Server faults are always logged, or a live site gives no clue. Only the stack, because
  // some errors carry the database address and password in their other fields.
  if (statusCode >= 500) console.error(error.stack);
  else if (process.env.NODE_ENV !== 'production') console.error(error);

  return response.status(statusCode).json({
    message: statusCode === 500 ? 'Internal server error' : error.message,
  });
}

module.exports = { notFound, errorHandler };
