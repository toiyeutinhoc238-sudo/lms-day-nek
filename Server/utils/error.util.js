/**
 * Custom Error Class to handle application-specific errors.
 * The message of an AppError is safe to show to the client.
 */
class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);

        this.statusCode = statusCode;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}
export default AppError;
