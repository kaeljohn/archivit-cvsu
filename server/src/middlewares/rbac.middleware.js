const ApiError = require('../utils/ApiError');

/**
 * Restricts route access to users possessing one of the allowed roles.
 * @param  {...string} allowedRoles
 * @returns {Function}
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Requires role: ${allowedRoles.join(' or ')}.`
        )
      );
    }

    return next();
  };
}

module.exports = { authorizeRoles };
