const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Runs after the express-validator rules on a route. If any rule failed,
// stop here with a 400 listing every field problem at once.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return next(new ApiError(400, 'Validation failed', details));
}

module.exports = validate;
