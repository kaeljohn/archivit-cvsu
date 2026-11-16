const express = require('express');
const { body, param } = require('express-validator');
const accessRequestController = require('../controllers/accessRequest.controller');
const { verifyToken, requireVerifiedEmail } = require('../middlewares/auth.middleware');
const validateRequest = require('../middlewares/validate.middleware');

const router = express.Router();

router.use(verifyToken, requireVerifiedEmail);

router.post(
  '/',
  [
    body('capstoneId').isMongoId().withMessage('Valid capstoneId is required'),
    body('purpose')
      .trim()
      .isLength({ min: 15, max: 500 })
      .withMessage('Purpose must be between 15 and 500 characters'),
    body('acceptedNonPlagiarismAgreement')
      .custom((val) => val === true)
      .withMessage('Non-plagiarism agreement must be accepted'),
  ],
  validateRequest,
  accessRequestController.createAccessRequest
);

router.get('/my-incoming', accessRequestController.getMyIncomingRequests);
router.get('/my-sent', accessRequestController.getMySentRequests);

router.patch(
  '/:requestId',
  [
    param('requestId').isMongoId().withMessage('Invalid requestId'),
    body('decision').isIn(['Approved', 'Rejected']).withMessage('Decision must be Approved or Rejected'),
  ],
  validateRequest,
  accessRequestController.resolveAccessRequest
);

module.exports = router;
