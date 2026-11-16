const express = require('express');
const { body, param } = require('express-validator');
const coordinatorController = require('../controllers/coordinator.controller');
const { verifyToken, requireVerifiedEmail } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/rbac.middleware');
const validateRequest = require('../middlewares/validate.middleware');
const { ROLES, ROLE_LIST } = require('../constants/roles.constants');

const router = express.Router();

router.use(verifyToken, requireVerifiedEmail, authorizeRoles(ROLES.FACULTY, ROLES.COORDINATOR));

router.get('/pending-capstones', coordinatorController.getPendingCapstones);

router.patch(
  '/capstones/:id/verify',
  [
    param('id').isMongoId().withMessage('Invalid capstone ID'),
    body('verificationStatus')
      .isIn(['Verified', 'Rejected'])
      .withMessage('verificationStatus must be Verified or Rejected'),
  ],
  validateRequest,
  coordinatorController.verifyCapstone
);

router.get('/fallback-requests', coordinatorController.getFallbackRequests);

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
