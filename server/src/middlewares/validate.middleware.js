const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Collects express-validator validation results and forwards a 400 ApiError if invalid.
 */
function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = result.array().map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  return next(new ApiError(400, 'Request validation failed.', formattedErrors));
}

module.exports = validateRequest;
