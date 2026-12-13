const jwt = require('jsonwebtoken');

function requireAuth(request, response, next) {
  const authorization = request.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    const error = new Error('Authentication required');
    error.statusCode = 401;
    return next(error);
  }

  try {
    const token = authorization.slice(7);
    request.admin = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (error) {
    error.statusCode = 401;
    error.message = 'Invalid or expired authentication token';
    return next(error);
  }
}

module.exports = { requireAuth };
