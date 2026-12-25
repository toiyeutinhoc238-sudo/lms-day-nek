import env from '../config/env.js';

/** Maps any thrown value to a status code and a message that is safe to send to the client. */
function describe(err) {
    if (err.name === 'ValidationError') {
        return [400, Object.values(err.errors).map((item) => item.message).join(', ')];
    }
    if (err.name === 'CastError') {
        return [400, `Invalid ${err.path === '_id' ? 'id' : err.path}`];
    }
    if (err.code === 11000) {
        return [409, `${Object.keys(err.keyValue ?? {})[0] ?? 'Value'} already exists`];
    }
    if (err.name === 'MulterError') {
        return err.code === 'LIMIT_FILE_SIZE' ? [413, 'File is too large'] : [400, err.message];
    }
    // AppError, and client errors raised by Express and its body parsers
    if (err.statusCode && (err.isOperational || err.expose)) {
        return [err.statusCode, err.message];
    }
    return [500, 'Something went wrong'];
}

/**
 * @errorMiddleware - Global error handling middleware.
 * Catches any errors thrown in the application and formats the response with appropriate status and message.
 * The stack trace is only returned in development.
 */
const errorMiddleware = (err, _req, res, next) => {
    if (res.headersSent) return next(err);

    const [status, message] = describe(err);
    if (status >= 500 && env.nodeEnv !== 'test') console.error(err);

    res.status(status).json({
        success: false,
        message,
        ...(env.isDevelopment && { stack: err.stack }),
    });
};

export default errorMiddleware;
