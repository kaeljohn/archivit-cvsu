class ApiError extends Error {
  /**
   * Operational error with HTTP status code and optional validation details.
   * @param {number} statusCode
   * @param {string} message
   * @param {Array} errors
   */
  constructor(statusCode, message = 'Something went wrong', errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
