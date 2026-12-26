import { rateLimit } from 'express-rate-limit';

import AppError from '../utils/error.util.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * @originGuard - CSRF protection.
 * The session cookie is SameSite=None, so another website could submit a form that carries it.
 * Browsers always send Origin on such requests; state-changing ones from unknown origins are refused.
 * Requests without Origin (servers, webhooks, command line tools) are not a CSRF vector.
 */
export const originGuard = (allowedOrigins) => (req, _res, next) => {
    const origin = req.get('origin');
    if (!SAFE_METHODS.has(req.method) && origin && !allowedOrigins.has(origin)) {
        throw new AppError('Nguồn gửi yêu cầu không được phép', 403);
    }
    next();
};

const limiter = (options) =>
    rateLimit({
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { success: false, message: 'Bạn thao tác quá nhiều lần, vui lòng thử lại sau' },
        skip: () => process.env.DISABLE_RATE_LIMIT === 'true',
        ...options,
    });

const MINUTE = 60 * 1000;

// Counts failed attempts only, to slow down password guessing.
export const authLimiter = limiter({ windowMs: 15 * MINUTE, limit: 20, skipSuccessfulRequests: true });
// Both of these send email, so every request counts.
export const passwordResetLimiter = limiter({ windowMs: 60 * MINUTE, limit: 5 });
export const contactLimiter = limiter({ windowMs: 60 * MINUTE, limit: 5 });
// Per account, not per address: a whole class can share one Wi-Fi. They protect the AI allowance.
const byAccount = { keyGenerator: (req) => req.user.id };
export const chatLimiters = [
    limiter({ ...byAccount, windowMs: MINUTE, limit: 10 }),
    limiter({ ...byAccount, windowMs: 24 * 60 * MINUTE, limit: 100 }),
];
