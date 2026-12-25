import env from '../config/env.js';

// Names shown to people, for fields that must be unique.
const UNIQUE_LABELS = { email: 'Email', googleId: 'Tài khoản Google' };

/** Maps any thrown value to a status code and a message that is safe to send to the client. */
function describe(err) {
    if (err.name === 'ValidationError') {
        return [400, Object.values(err.errors).map((item) => item.message).join(', ')];
    }
    if (err.name === 'CastError') {
        return [400, `Giá trị không hợp lệ: ${err.path === '_id' ? 'id' : err.path}`];
    }
    if (err.code === 11000) {
        return [409, `${UNIQUE_LABELS[Object.keys(err.keyValue ?? {})[0]] ?? 'Giá trị này'} đã tồn tại`];
    }
    if (err.name === 'MulterError') {
        return err.code === 'LIMIT_FILE_SIZE' ? [413, 'Tệp quá lớn'] : [400, 'Tải tệp lên không hợp lệ'];
    }
    // AppError messages are already written for the user
    if (err.statusCode && err.isOperational) {
        return [err.statusCode, err.message];
    }
    // Client errors raised by Express and its body parsers carry English messages
    if (err.statusCode && err.expose) {
        return [err.statusCode, 'Yêu cầu không hợp lệ'];
    }
    return [500, 'Đã xảy ra lỗi, vui lòng thử lại'];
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
