const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiResponse = require('../utils/ApiResponse');

const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  if (req.cookies && req.cookies.accessToken) {
    return req.cookies.accessToken;
  }
  return null;
};

const protect = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return ApiResponse.unauthorized(res, 'Authentication token is missing.');
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id);
    if (!user) {
      return ApiResponse.unauthorized(res, 'User associated with token no longer exists.');
    }
    if (!user.isActive) {
      return ApiResponse.forbidden(res, 'Your account has been deactivated. Contact an administrator.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.unauthorized(res, 'Session expired. Please sign in again.');
    }
    return ApiResponse.unauthorized(res, 'Invalid authentication token.');
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) req.user = user;
    }
  } catch (_) {
    // Ignore invalid optional token
  }
  next();
};

module.exports = { protect, optionalAuth, extractToken };
