const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Guest = require('../models/Guest');
const Role = require('../models/Role');
const Staff = require('../models/Staff');
const env = require('../config/env');
const { ROLES, ROLE_PERMISSIONS } = require('../config/roles');
const ApiResponse = require('../utils/ApiResponse');
const { resolveUploadedImage } = require('../services/storage.service');
const { logActivity } = require('../services/activity.service');

const signAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const signRefreshToken = (user) =>
  jwt.sign({ id: user._id }, env.jwtRefreshSecret, { expiresIn: env.jwtRefreshExpiresIn });

const setAuthCookies = (res, accessToken, refreshToken) => {
  const cookieOpts = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
  };
  res.cookie('accessToken', accessToken, { ...cookieOpts, maxAge: 24 * 60 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...cookieOpts, maxAge: 7 * 24 * 60 * 60 * 1000 });
};

const getUserPermissions = async (roleName) => {
  const roleDoc = await Role.findOne({ name: roleName }).lean();
  return roleDoc?.permissions || ROLE_PERMISSIONS[roleName] || [];
};

const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, nationality } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return ApiResponse.error(res, 'An account with this email already exists.', 409);
    }

    const roleDoc = await Role.findOne({ name: ROLES.GUEST });
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash: password,
      phone,
      role: ROLES.GUEST,
      roleId: roleDoc?._id,
    });

    const nameParts = name.trim().split(/\s+/);
    const firstName = nameParts[0] || name;
    const lastName = nameParts.slice(1).join(' ') || 'Guest';

    // Link existing guest profile by email if walk-in existed, or create new
    let guest = await Guest.findOne({ email: user.email });
    if (guest) {
      guest.userId = user._id;
      guest.phone = guest.phone || phone;
      await guest.save();
    } else {
      guest = await Guest.create({
        userId: user._id,
        firstName,
        lastName,
        email: user.email,
        phone,
        nationality: nationality || 'International',
      });
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    setAuthCookies(res, accessToken, refreshToken);

    await logActivity({
      actor: user,
      action: 'REGISTER',
      module: 'auth',
      entityType: 'User',
      entityId: user._id,
      description: `New guest registered: ${user.name} (${user.email})`,
    });

    const permissions = await getUserPermissions(user.role);
    ApiResponse.created(res, { user, guest, permissions, accessToken }, 'Welcome to Orbit International Hotel.');
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return ApiResponse.unauthorized(res, 'Invalid email or password.');
    }
    if (!user.isActive) {
      return ApiResponse.forbidden(res, 'This account has been deactivated.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return ApiResponse.unauthorized(res, 'Invalid email or password.');
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    setAuthCookies(res, accessToken, refreshToken);

    const [permissions, guest, staff] = await Promise.all([
      getUserPermissions(user.role),
      user.role === ROLES.GUEST ? Guest.findOne({ userId: user._id }) : null,
      user.role !== ROLES.GUEST ? Staff.findOne({ userId: user._id }) : null,
    ]);

    await logActivity({
      actor: user,
      action: 'LOGIN',
      module: 'auth',
      entityType: 'User',
      entityId: user._id,
      description: `${user.name} signed in as ${user.role}`,
    });

    ApiResponse.success(res, { user, guest, staff, permissions, accessToken }, 'Login successful.');
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    }
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    ApiResponse.success(res, {}, 'Signed out successfully.');
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!token) {
      return ApiResponse.unauthorized(res, 'Refresh token missing.');
    }

    const decoded = jwt.verify(token, env.jwtRefreshSecret);
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || !user.isActive || user.refreshToken !== token) {
      return ApiResponse.unauthorized(res, 'Invalid refresh token.');
    }

    const accessToken = signAccessToken(user);
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    });

    ApiResponse.success(res, { accessToken }, 'Token refreshed.');
  } catch (error) {
    return ApiResponse.unauthorized(res, 'Session expired. Please sign in again.');
  }
};

const getMe = async (req, res, next) => {
  try {
    const [permissions, guest, staff] = await Promise.all([
      getUserPermissions(req.user.role),
      req.user.role === ROLES.GUEST ? Guest.findOne({ userId: req.user._id }) : null,
      req.user.role !== ROLES.GUEST ? Staff.findOne({ userId: req.user._id }) : null,
    ]);
    ApiResponse.success(res, { user: req.user, guest, staff, permissions });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return ApiResponse.error(res, 'Provide current password and a new password of at least 6 characters.');
    }
    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return ApiResponse.error(res, 'Current password is incorrect.');
    }
    user.passwordHash = newPassword;
    await user.save();
    ApiResponse.success(res, {}, 'Password updated successfully.');
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return ApiResponse.notFound(res, 'User not found.');

    if (name && name.trim().length >= 2) user.name = name.trim();
    if (phone !== undefined) user.phone = phone;
    if (req.file) {
      user.avatar = await resolveUploadedImage(req.file, 'avatars');
    } else if (avatar !== undefined) {
      user.avatar = avatar;
    }

    await user.save({ validateBeforeSave: false });

    await logActivity({
      actor: user,
      action: 'UPDATE_PROFILE',
      module: 'profile',
      entityType: 'User',
      entityId: user._id,
      description: `Updated account profile (${user.name})`,
    });

    ApiResponse.success(res, { user }, 'Profile updated successfully.');
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, logout, refreshToken, getMe, changePassword, updateProfile };
