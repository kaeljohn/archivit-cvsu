const express = require('express');
const { body, param } = require('express-validator');
const capstoneController = require('../controllers/capstone.controller');
const similarityController = require('../controllers/similarity.controller');
const { verifyToken, requireVerifiedEmail } = require('../middlewares/auth.middleware');
const { uploadManuscript } = require('../middlewares/upload.middleware');
const { similarityRateLimiter } = require('../middlewares/rateLimiter.middleware');
const validateRequest = require('../middlewares/validate.middleware');
const { DEPARTMENT_LIST } = require('../constants/departments.constants');
const { VISIBILITY_MODE_LIST, PROJECT_STATUS_LIST } = require('../constants/capstone.constants');

const router = express.Router();

router.use(verifyToken, requireVerifiedEmail);

router.post(
  '/check-similarity',
  similarityRateLimiter,
  [
    body('draftTitle').trim().isLength({ min: 5 }).withMessage('Draft title is required'),
    body('draftAbstract')
      .trim()
      .isLength({ min: 50 })
      .withMessage('Draft abstract must be at least 50 characters for accurate similarity checking'),
  ],
  validateRequest,
  similarityController.checkProposalSimilarity
);

router.get('/action-counts', capstoneController.getActionCounts);
router.get('/title-check', capstoneController.checkTitleHint);
router.get('/saved', capstoneController.getSavedCapstones);
router.get('/analytics', capstoneController.getArchiveAnalytics);
router.get('/', capstoneController.listCapstones);

router.post(
  '/:id/bookmark',
  [param('id').isMongoId().withMessage('Invalid capstone ID')],
  validateRequest,
  capstoneController.toggleSavedCapstone
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid capstone ID')],
  validateRequest,
  capstoneController.getCapstoneById
);

router.post(
  '/',
  uploadManuscript.single('manuscript'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('abstract')
      .trim()
      .isLength({ min: 100 })
      .withMessage('Abstract must be at least 100 characters'),
    body('adviser').trim().notEmpty().withMessage('Adviser is required'),
    body('department').isIn(DEPARTMENT_LIST).withMessage('Invalid department'),
    body('academicYear')
      .matches(/^\d{4}-\d{4}$/)
      .withMessage('Academic year must match YYYY-YYYY'),
    body('projectStatus').optional().isIn(PROJECT_STATUS_LIST).withMessage('Invalid project status'),
    body('visibilityMode').optional().isIn(VISIBILITY_MODE_LIST).withMessage('Invalid visibility mode'),
  ],
  validateRequest,
  capstoneController.createCapstone
);

router.put(
  '/:id',
  uploadManuscript.single('manuscript'),
  [param('id').isMongoId().withMessage('Invalid capstone ID')],
  validateRequest,
  capstoneController.updateCapstone
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid capstone ID')],
  validateRequest,
  capstoneController.deleteCapstone
);

router.get(
  '/:id/manuscript',
  [param('id').isMongoId().withMessage('Invalid capstone ID')],
  validateRequest,
  capstoneController.streamManuscript
);

module.exports = router;
