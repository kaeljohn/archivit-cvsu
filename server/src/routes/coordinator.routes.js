const express = require('express');
const { body, param, query } = require('express-validator');
const coordinatorController = require('../controllers/coordinator.controller');
const { verifyToken, requireVerifiedEmail } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');
const validateRequest = require('../middlewares/validate.middleware');
const { ROLES, ROLE_LIST } = require('../constants/roles.constants');

const router = express.Router();

router.use(verifyToken, requireVerifiedEmail, authorizeRoles(ROLES.FACULTY, ROLES.COORDINATOR));

router.get('/pending-capstones', coordinatorController.getPendingCapstones);

router.patch(
  '/capstones/batch-verify',
  [
    body('ids').isArray({ min: 1, max: 50 }).withMessage('Provide between 1 and 50 capstone IDs'),
    body('ids.*').isMongoId().withMessage('Each capstone ID must be a valid Mongo ID'),
    body('verificationStatus')
      .isIn(['Verified', 'Rejected'])
      .withMessage('verificationStatus must be Verified or Rejected'),
    body('remarks')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 600 })
      .withMessage('Remarks cannot exceed 600 characters'),
  ],
  validateRequest,
  coordinatorController.batchVerifyCapstones
);

router.patch(
  '/capstones/:id/verify',
  [
    param('id').isMongoId().withMessage('Invalid capstone ID'),
    body('verificationStatus')
      .isIn(['Verified', 'Rejected'])
      .withMessage('verificationStatus must be Verified or Rejected'),
    body('remarks')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 600 })
      .withMessage('Remarks cannot exceed 600 characters'),
  ],
  validateRequest,
  coordinatorController.verifyCapstone
);

router.get('/fallback-requests', coordinatorController.getFallbackRequests);
router.get('/audit-logs', coordinatorController.getAccessAuditLogs);

router.get(
  '/users',
  authorizeRoles(ROLES.COORDINATOR),
  [
    query('role').optional({ values: 'falsy' }).isIn(ROLE_LIST).withMessage('Invalid role filter'),
    query('isVerified')
      .optional({ values: 'falsy' })
      .isIn(['true', 'false'])
      .withMessage('isVerified must be true or false'),
  ],
  validateRequest,
  coordinatorController.getUsers
);

router.patch(
  '/users/:userId/verify',
  authorizeRoles(ROLES.COORDINATOR),
  [param('userId').isMongoId().withMessage('Invalid userId')],
  validateRequest,
  coordinatorController.verifyUserAccount
);

router.patch(
  '/users/:userId/role',
  authorizeRoles(ROLES.COORDINATOR),
  [
    param('userId').isMongoId().withMessage('Invalid userId'),
    body('role').isIn(ROLE_LIST).withMessage('Invalid role'),
  ],
  validateRequest,
  coordinatorController.updateUserRole
);

module.exports = router;
