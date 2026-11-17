const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const validateRequest = require('../middlewares/validate.middleware');
const { authRateLimiter } = require('../middlewares/rateLimiter.middleware');
const { DEPARTMENT_LIST } = require('../constants/departments.constants');
const { CVSU_EMAIL_REGEX } = require('../models/user.model');

const router = express.Router();

router.post(
  '/register',
  authRateLimiter,
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('universityId').trim().notEmpty().withMessage('University ID is required'),
    body('email')
      .trim()
      .toLowerCase()
      .matches(CVSU_EMAIL_REGEX)
      .withMessage('Must be a valid @cvsu.edu.ph email address'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('department')
      .isIn(DEPARTMENT_LIST)
      .withMessage(`Department must be one of: ${DEPARTMENT_LIST.join(', ')}`),
    body('acceptedTerms')
      .custom((val) => val === true)
      .withMessage('RA 10173 & Terms of Service must be accepted'),
  ],
  validateRequest,
  authController.register
);

router.post(
  '/verify-email',
  authRateLimiter,
  [
    body('email').trim().toLowerCase().matches(CVSU_EMAIL_REGEX).withMessage('Valid CvSU email required'),
    body('otp').trim().isLength({ min: 6, max: 6 }).withMessage('6-digit OTP is required'),
  ],
  validateRequest,
  authController.verifyEmail
);

router.post(
  '/resend-otp',
  authRateLimiter,
  [
    body('email').trim().toLowerCase().matches(CVSU_EMAIL_REGEX).withMessage('Valid CvSU email required'),
  ],
  validateRequest,
  authController.resendOtp
);

const UNIVERSITY_ID_REGEX = /^[a-zA-Z0-9._-]{4,32}$/;

router.post(
  '/login',
  authRateLimiter,
  [
    body().custom((_, { req }) => {
      const raw = String(req.body.identifier ?? req.body.email ?? '').trim();
      if (!raw) {
        throw new Error('CvSU email or university ID is required');
      }
      if (raw.includes('@')) {
        if (!CVSU_EMAIL_REGEX.test(raw.toLowerCase())) {
          throw new Error('Must be a valid @cvsu.edu.ph email address');
        }
      } else if (!UNIVERSITY_ID_REGEX.test(raw)) {
        throw new Error('Enter a valid University/Student ID or @cvsu.edu.ph email');
      }
      return true;
    }),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  authController.login
);

router.post('/logout', verifyToken, authController.logout);
router.get('/me', verifyToken, authController.getCurrentUser);

module.exports = router;
