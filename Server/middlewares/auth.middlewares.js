import jwt from 'jsonwebtoken';

import env from '../config/env.js';
import User from '../models/usermodel.js';
import AppError from '../utils/error.util.js';

const sessionExpired = () => new AppError('Your session has expired, please login again', 401);

/**
 * @isLoggedIn - Middleware to check if the user is authenticated.
 * Verifies the JWT token from the cookies and attaches the user details to the request object.
 * Role and subscription are read from the database, so changes take effect immediately
 * instead of when the token expires.
 */
const isLoggedIn = async (req, _res, next) => {
    const { token } = req.cookies;

    if (!token) {
        throw new AppError('Unauthenticated, please login again', 401);
    }

    let payload;
    try {
        payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    } catch {
        throw sessionExpired();
    }

    const user = await User.findById(payload.id).select('role subscription +passwordChangedAt');
    if (!user || user.changedPasswordAfter(payload.iat)) {
        throw sessionExpired();
    }

    req.user = { id: user.id, role: user.role, subscription: user.subscription };
    next();
};

/**
 * @authorizedRoles - Middleware to check if the user has authorized roles.
 * It ensures that the current user has one of the roles required to access the route.
 */
const authorizedRoles = (...roles) => (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
        throw new AppError('You do not have permission to access this route', 403);
    }
    next();
};

/**
 * @authorizedSubscriber - Middleware to check if the user has an active subscription.
 * Admins always have access.
 */
const authorizedSubscriber = (req, _res, next) => {
    if (req.user.role !== 'ADMIN' && req.user.subscription?.status !== 'active') {
        throw new AppError('Please subscribe to access this content', 403);
    }
    next();
};

export {
    authorizedRoles,
    authorizedSubscriber,
    isLoggedIn,
};
