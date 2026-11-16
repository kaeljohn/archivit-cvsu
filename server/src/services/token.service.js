const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env.config');

/**
 * Signs an access JWT containing the user ID and role.
 * @param {{ _id: string|object, role: string }} user
 * @returns {string}
 */
function signJwtToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

/**
 * Verifies a JWT string and returns the decoded payload.
 * @param {string} token
 * @returns {object}
 */
function verifyJwtToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

/**
 * Cookie options enforcing HttpOnly and SameSite=Strict security.
 * @returns {import('express').CookieOptions}
 */
function getAuthCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

/**
 * Generates a 6-digit numeric OTP and its SHA-256 hash.
 * @returns {{ otp: string, otpHash: string, expiresAt: Date }}
 */
function generateEmailOtp() {
  const otp = String(crypto.randomInt(100000, 999999));
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  return { otp, otpHash, expiresAt };
}

/**
 * Computes a deterministic SHA-256 hash of a verification OTP.
 * @param {string} otp
 * @returns {string}
 */
function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

module.exports = {
  signJwtToken,
  verifyJwtToken,
  getAuthCookieOptions,
  generateEmailOtp,
  hashOtp,
};
