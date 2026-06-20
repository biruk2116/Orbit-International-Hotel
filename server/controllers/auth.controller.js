const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const { generateAccessToken, generateRefreshToken, setRefreshTokenCookie } = require('../utils/generateToken');
const { sendEmail } = require('../utils/sendEmail');
const { welcomeEmail } = require('../utils/emailTemplates');
const jwt = require('jsonwebtoken');

// @POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return ApiResponse.error(res, 'Email already registered.');

    const user = await User.create({ name, email, passwordHash: password, phone, role: 'customer' });

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    setRefreshTokenCookie(res, refreshToken);

    // Send welcome email (non-blocking)
    sendEmail({ to: email, subject: 'Welcome to Orbit International Hotel!', html: welcomeEmail(user) }).catch(console.error);

    ApiResponse.created(res, { user, accessToken }, 'Registration successful! Welcome to Orbit International Hotel.');
  } catch (error) { next(error); }
};

// @POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.isActive) return ApiResponse.unauthorized(res, 'Invalid credentials.');

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return ApiResponse.unauthorized(res, 'Invalid credentials.');

    user.lastLogin = new Date();
    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    setRefreshTokenCookie(res, refreshToken);

    ApiResponse.success(res, { user, accessToken }, 'Login successful.');
  } catch (error) { next(error); }
};

// @POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) { user.refreshToken = null; await user.save({ validateBeforeSave: false }); }
    res.clearCookie('refreshToken');
    ApiResponse.success(res, {}, 'Logged out successfully.');
  } catch (error) { next(error); }
};

// @POST /api/auth/refresh
const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return ApiResponse.unauthorized(res, 'No refresh token.');

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== token) return ApiResponse.unauthorized(res, 'Invalid refresh token.');

    const accessToken = generateAccessToken(user._id, user.role);
    ApiResponse.success(res, { accessToken }, 'Token refreshed.');
  } catch (error) { next(error); }
};

// @GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    ApiResponse.success(res, { user });
  } catch (error) { next(error); }
};

// @PUT /api/auth/change-password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return ApiResponse.error(res, 'Current password is incorrect.');
    user.passwordHash = newPassword;
    await user.save();
    ApiResponse.success(res, {}, 'Password changed successfully.');
  } catch (error) { next(error); }
};

module.exports = { register, login, logout, refreshToken, getMe, changePassword };
