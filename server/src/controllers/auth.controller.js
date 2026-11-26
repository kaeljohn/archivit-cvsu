const { env } = require('../config/env.config');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../constants/roles.constants');
const {
  signJwtToken,
  getAuthCookieOptions,
  generateEmailOtp,
  hashOtp,
} = require('../services/token.service');
const { sendVerificationOtpEmail } = require('../services/email.service');

const sanitizeUser = (userDoc) => ({
  _id: userDoc._id,
  fullName: userDoc.fullName,
  universityId: userDoc.universityId,
  email: userDoc.email,
  isVerified: userDoc.isVerified,
  department: userDoc.department,
  role: userDoc.role,
  savedCapstones: Array.isArray(userDoc.savedCapstones) ? userDoc.savedCapstones.map(String) : [],
  acceptedTermsAt: userDoc.acceptedTermsAt,
  createdAt: userDoc.createdAt,
});

const register = asyncHandler(async (req, res) => {
  const { fullName, universityId, email, password, department, acceptedTerms } = req.body;

  if (!acceptedTerms) {
    throw new ApiError(400, 'You must accept RA 10173 Data Privacy & Terms of Service.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { universityId: String(universityId).trim() }],
  });

  if (existing) {
    throw new ApiError(409, 'An account with this CvSU email or university ID already exists.');
  }

  const { otp, otpHash, expiresAt } = generateEmailOtp();

  // Public registration always creates a Student account to prevent role escalation
  const user = await User.create({
    fullName,
    universityId,
    email: normalizedEmail,
    passwordHash: password,
    department,
    role: ROLES.STUDENT,
    isVerified: false,
    acceptedTermsAt: new Date(),
    verificationTokenHash: otpHash,
    verificationTokenExpires: expiresAt,
  });

  try {
    await sendVerificationOtpEmail({
      to: user.email,
      fullName: user.fullName,
      otp,
    });
  } catch (err) {
    // Prevent orphaned unverified records when SMTP dispatch fails
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  const includeOfflineOtp = env.OFFLINE_MODE && env.NODE_ENV !== 'production';

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        {
          user: sanitizeUser(user),
          ...(includeOfflineOtp ? { offlineOtp: otp } : {}),
        },
        includeOfflineOtp
          ? 'Registration successful (Offline Mode). Use the displayed OTP to verify your account.'
          : 'Registration successful. Please verify your @cvsu.edu.ph email using the OTP sent.'
      )
    );
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+verificationTokenHash +verificationTokenExpires'
  );

  if (!user) {
    throw new ApiError(404, 'No account found for that email address.');
  }

  if (user.isVerified) {
    return res.status(200).json(new ApiResponse(200, { verified: true }, 'Account already verified.'));
  }

  if (
    !user.verificationTokenHash ||
    !user.verificationTokenExpires ||
    user.verificationTokenExpires < new Date()
  ) {
    throw new ApiError(400, 'Verification OTP is missing or has expired.');
  }

  if (hashOtp(otp) !== user.verificationTokenHash) {
    throw new ApiError(400, 'Invalid verification OTP.');
  }

  user.isVerified = true;
  user.verificationTokenHash = null;
  user.verificationTokenExpires = null;
  await user.save();

  return res
    .status(200)
    .json(new ApiResponse(200, { verified: true }, 'Email verified successfully. You may now log in.'));
});

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const login = asyncHandler(async (req, res) => {
  const { identifier, email, password } = req.body;
  const rawIdentifier = String(identifier ?? email ?? '').trim();

  const query = rawIdentifier.includes('@')
    ? { email: rawIdentifier.toLowerCase() }
    : { universityId: new RegExp(`^${escapeRegex(rawIdentifier)}$`, 'i') };

  const user = await User.findOne(query).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid CvSU email/university ID or password.');
  }

  if (!user.isVerified) {
    throw new ApiError(403, 'Please verify your @cvsu.edu.ph email before logging in.');
  }

  const token = signJwtToken(user);
  res.cookie('token', token, getAuthCookieOptions());

  return res
    .status(200)
    .json(new ApiResponse(200, { user: sanitizeUser(user) }, 'Login successful.'));
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });

  return res.status(200).json(new ApiResponse(200, {}, 'Logged out successfully.'));
});

const resendOtp = asyncHandler(async (req, res) => {
  const normalizedEmail = String(req.body.email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new ApiError(404, 'No account found for that email address.');
  }

  if (user.isVerified) {
    return res.status(200).json(new ApiResponse(200, { verified: true }, 'Account is already verified.'));
  }

  const { otp, otpHash, expiresAt } = generateEmailOtp();
  user.verificationTokenHash = otpHash;
  user.verificationTokenExpires = expiresAt;
  await user.save();

  await sendVerificationOtpEmail({
    to: user.email,
    fullName: user.fullName,
    otp,
  });

  const includeOfflineOtp = env.OFFLINE_MODE && env.NODE_ENV !== 'production';

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {
          sent: true,
          ...(includeOfflineOtp ? { offlineOtp: otp } : {}),
        },
        includeOfflineOtp
          ? 'A fresh offline verification OTP has been generated.'
          : 'A fresh verification OTP has been dispatched.'
      )
    );
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, { user: sanitizeUser(req.user) }, 'Current user retrieved.'));
});

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  logout,
  getCurrentUser,
};
