const ApiError = require('../utils/ApiError');
const { verifyJwtToken } = require('../services/token.service');
const User = require('../models/user.model');

/**
 * Verifies the HttpOnly JWT cookie and attaches the user record to req.user.
 */
async function verifyToken(req, res, next) {
  try {
    const token = req.cookies && req.cookies.token;
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please log in.'));
    }

    const decoded = verifyJwtToken(token);
    const user = await User.findById(decoded.sub).select('-passwordHash');
    if (!user) {
      return next(new ApiError(401, 'Session user no longer exists.'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
}

/**
 * Ensures the authenticated CvSU account has completed email verification.
 */
function requireVerifiedEmail(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!req.user.isVerified) {
    return next(
      new ApiError(403, 'CvSU email verification is required before accessing this resource.')
    );
  }
  return next();
}

module.exports = {
  verifyToken,
  requireVerifiedEmail,
};
