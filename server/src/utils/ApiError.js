// An error that carries an HTTP status code. Throw it anywhere in a
// route and the central error handler turns it into a JSON response.
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = ApiError;
