const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { findAdminByUsername } = require('../models/adminModel');

async function login(request, response, next) {
  try {
    const { username, password } = request.body;
    if (!username?.trim() || !password) {
      const error = new Error('Username and password are required');
      error.statusCode = 400;
      throw error;
    }

    const admin = await findAdminByUsername(username.trim());
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      const error = new Error('Invalid username or password');
      error.statusCode = 401;
      throw error;
    }

    const token = jwt.sign(
      { sub: admin.id, username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
    );

    response.json({
      token,
      admin: { id: admin.id, name: admin.name, username: admin.username },
    });
  } catch (error) {
    next(error);
  }
}

async function logout(request, response) {
  response.json({ message: 'Logged out' });
}

module.exports = { login, logout };
