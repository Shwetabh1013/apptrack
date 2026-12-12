const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

// 404 for any route that did not match.
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Central error handler. Express 5 forwards errors thrown in async
// handlers here automatically, so controllers don't need try/catch.
// Every error response has the same shape:
//   { success: false, error: { message, details? } }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    // Schema-level validation failed (e.g. follow-up before applied date).
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    // e.g. /api/applications/not-an-id
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON body.
    status = 400;
    message = 'Request body is not valid JSON';
  }

  if (status >= 500) {
    console.error(err);
    // Don't leak internals to the client in production.
    if (process.env.NODE_ENV === 'production') message = 'Internal server error';
  }

  const body = { success: false, error: { message } };
  if (details) body.error.details = details;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
