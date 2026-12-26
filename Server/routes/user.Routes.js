import { Router } from 'express';

import {
    authConfig,
    changePassword,
    forgotPassword,
    getProfile,
    googleLogin,
    listUsers,
    login,
    logout,
    register,
    resetPassword,
    updateUser,
    updateUserRole,
    createResetLink,
} from '../controllers/user.controller.js';
import { authorizedRoles, isLoggedIn } from '../middlewares/auth.middlewares.js';
import { uploadImage } from '../middlewares/multer.middleware.js';
import { authLimiter, passwordResetLimiter } from '../middlewares/security.middleware.js';

const router = Router();
/**
 * @route POST /register
 * @description Registers a new user and uploads their avatar.
 * @access Public
 */
router.post('/register', authLimiter, uploadImage('avatar'), register);
/**
 * @route POST /login
 * @description Logs in the user.
 * @access Public
 */
router.post('/login', authLimiter, login);
/**
 * @route POST /logout
 * @description Logs out the user.
 * @access Public
 */
router.get('/auth-config', authConfig);
router.post('/google', authLimiter, googleLogin);
router.post('/logout', logout);
/**
 * @route GET /me
 * @description Fetches the logged-in user's profile.
 * @access Private, Authenticated users only
 */
router.get('/me', isLoggedIn, getProfile);
/**
 * @route POST /reset
 * @description Initiates password reset process by sending a reset link.
 * @access Public
 */
router.post('/reset', passwordResetLimiter, forgotPassword);
/**
 * @route POST /reset/:resetToken
 * @description Resets the password using the reset token.
 * @access Public
 */
router.post('/reset/:resetToken', authLimiter, resetPassword);
/**
 * @route POST /change-password
 * @description Changes the logged-in user's password.
 * @access Private, Authenticated users only
 */
router.post('/change-password', authLimiter, isLoggedIn, changePassword);
/**
 * @route PUT /update
 * @description Updates the logged-in user's profile information and avatar.
 * @access Private, Authenticated users only
 */
router.put('/update', isLoggedIn, uploadImage('avatar'), updateUser);
router.get('/admin/users', isLoggedIn, authorizedRoles('ADMIN'), listUsers);
router.patch('/admin/users/:id/role', isLoggedIn, authorizedRoles('ADMIN'), updateUserRole);
router.post('/admin/users/:id/reset-link', isLoggedIn, authorizedRoles('ADMIN'), createResetLink);

export default router;
