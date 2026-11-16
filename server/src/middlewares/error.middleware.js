const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { env } = require('../config/env.config');

/**
 * Global Express error handler producing consistent ApiError JSON responses.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      statusCode = 413;
      message = `Manuscript exceeds the maximum allowed size of ${env.MAX_PDF_SIZE_MB} MB.`;
    } else {
      statusCode = 400;
      message = err.message;
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed.';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'record';
    message = `A record with that ${duplicateField} already exists.`;
    errors = [{ field: duplicateField, message }];
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}.`;
  } else if (!(err instanceof ApiError) && statusCode === 500 && env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors,
  });
}

module.exports = errorHandler;
