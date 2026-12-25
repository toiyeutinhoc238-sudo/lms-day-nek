import crypto from 'crypto';
import mongoose from 'mongoose';

import env from '../config/env.js';
import User from '../models/usermodel.js';
import googleAuth from '../services/googleAuth.js';
import mailer from '../services/mailer.js';
import media from '../services/media.js';
import { clearAuthCookie, setAuthCookie } from '../utils/cookies.js';
import AppError from '../utils/error.util.js';
import { assertStrongPassword, normalizeEmail, requireStrings } from '../utils/validate.js';

const DEFAULT_AVATAR = 'https://res.cloudinary.com/du9jzqlpt/image/upload/v1674647316/avatar_drzgxv.jpg';
const VALID_ROLES = new Set(['USER', 'ADMIN']);

// Older accounts stored the email address as the public_id of the shared default avatar.
const ownedAsset = (publicId) => (publicId && !publicId.includes('@') ? publicId : null);
const shouldBeAdmin = (email) => env.adminEmails.has(normalizeEmail(email));

const sanitizeGoogleName = (name, email) => {
    const base = (name || email.split('@')[0] || 'User').trim();
    if (base.length >= 2) return base.slice(0, 50);
    return `${base} user`.slice(0, 50);
};

/**
 * @AUTH_CONFIG - Exposes public authentication configuration (e.g. Google Client ID)
 */
export const authConfig = (_req, res) => {
    res.status(200).json({
        success: true,
        googleClientId: env.googleClientId || null,
    });
};

/**
 * @REGISTER - Registers a new user
 */
export const register = async (req, res) => {
    const { fullName, email, password } = requireStrings(req.body, ['fullName', 'email', 'password']);
    assertStrongPassword(password);

    if (await User.exists({ email: normalizeEmail(email) })) {
        throw new AppError('Email already exists', 409);
    }

    const user = new User({
        fullName,
        email,
        password,
        role: shouldBeAdmin(email) ? 'ADMIN' : 'USER',
        avatar: { public_id: '', secure_url: DEFAULT_AVATAR },
    });
    await user.validate(); // reject bad input before anything is uploaded

    if (req.file) {
        user.avatar = await media.uploadAvatar(req.file.path);
    }

    try {
        await user.save();
    } catch (error) {
        if (req.file) await media.destroy(user.avatar.public_id);
        throw error;
    }

    setAuthCookie(res, user);
    res.status(201).json({
        success: true,
        message: 'User registered successfully',
        user,
    });
};

/**
 * @LOGIN - Logs in an existing user
 */
export const login = async (req, res) => {
    const { email, password } = requireStrings(req.body, ['email', 'password']);

    const user = await User.findOne({ email: normalizeEmail(email) }).select('+password');
    if (user && !user.password && user.authProvider === 'google') {
        throw new AppError('This account uses Google Sign-In. Please sign in with Google.', 400);
    }
    if (!user || !(await user.comparePassword(password))) {
        throw new AppError('Email or password does not match', 400);
    }

    if (shouldBeAdmin(user.email) && user.role !== 'ADMIN') {
        user.role = 'ADMIN';
        await user.save();
    }

    setAuthCookie(res, user);
    res.status(200).json({
        success: true,
        message: 'User logged in successfully',
        user,
    });
};

/**
 * @GOOGLE_LOGIN - Verifies a Google ID token and signs in or creates the user
 */
export const googleLogin = async (req, res) => {
    const { credential } = requireStrings(req.body, ['credential']);
    const { googleId, email, fullName, avatarUrl } = await googleAuth.verifyIdToken(credential);

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    if (!user) {
        user = await User.create({
            fullName: sanitizeGoogleName(fullName, email),
            email,
            googleId,
            authProvider: 'google',
            role: shouldBeAdmin(email) ? 'ADMIN' : 'USER',
            avatar: {
                public_id: '',
                secure_url: avatarUrl || DEFAULT_AVATAR,
            },
        });
    } else {
        let dirty = false;
        if (!user.googleId) {
            user.googleId = googleId;
            dirty = true;
        }
        if (avatarUrl && (!user.avatar?.secure_url || user.avatar.secure_url === DEFAULT_AVATAR)) {
            user.avatar = { public_id: '', secure_url: avatarUrl };
            dirty = true;
        }
        if (shouldBeAdmin(email) && user.role !== 'ADMIN') {
            user.role = 'ADMIN';
            dirty = true;
        }
        if (dirty) await user.save();
    }

    setAuthCookie(res, user);
    res.status(200).json({
        success: true,
        message: 'Signed in with Google successfully',
        user,
    });
};

/**
 * @LOGOUT - Logs out the user by clearing the token cookie
 */
export const logout = async (_req, res) => {
    clearAuthCookie(res);
    res.status(200).json({
        success: true,
        message: 'User logged out successfully',
    });
};

/**
 * @LOGGED_IN_USER_DETAILS - Fetches details of the logged-in user
 */
export const getProfile = async (req, res) => {
    const user = await User.findById(req.user.id);
    res.status(200).json({
        success: true,
        message: 'User details',
        user,
    });
};

/**
 * @FORGOT_PASSWORD - Sends a password reset token to the user's email
 */
export const forgotPassword = async (req, res) => {
    const { email } = requireStrings(req.body, ['email']);
    const user = await User.findOne({ email: normalizeEmail(email) });

    if (user) {
        const resetToken = user.generatePasswordResetToken();
        await user.save();

        const resetUrl = `${env.frontendUrl}/reset-password/${resetToken}`;
        const html = `
            <p>You can reset your password by clicking <a href="${resetUrl}" target="_blank">Reset your password</a>.</p>
            <p>If the link does not work, copy this address into a new tab:<br>${resetUrl}</p>
            <p>The link expires in 15 minutes. If you have not requested this, kindly ignore.</p>`;

        try {
            await mailer.send({ to: user.email, subject: 'Reset Password', html });
        } catch (error) {
            console.error('Could not send the password reset email:', error.message);
            user.forgotPasswordExpiry = undefined;
            user.forgotPasswordToken = undefined;
            await user.save();
            throw new AppError('Could not send the reset email, please try again later', 502);
        }
    }

    // The same answer either way, so this form cannot be used to discover who has an account.
    res.status(200).json({
        success: true,
        message: 'If that email is registered, a reset link has been sent to it',
    });
};

/**
 * @RESET_PASSWORD - Resets the password using a valid token
 */
export const resetPassword = async (req, res) => {
    const { password } = requireStrings(req.body, ['password']);
    assertStrongPassword(password);

    const forgotPasswordToken = crypto
        .createHash('sha256')
        .update(req.params.resetToken)
        .digest('hex');

    const user = await User.findOne({
        forgotPasswordToken,
        forgotPasswordExpiry: { $gt: Date.now() },
    }).select('+forgotPasswordToken +forgotPasswordExpiry');

    if (!user) {
        throw new AppError('Token is invalid or expired, please try again', 400);
    }

    user.password = password;
    user.forgotPasswordExpiry = undefined;
    user.forgotPasswordToken = undefined;
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Password changed successfully',
    });
};

/**
 * @CHANGE_PASSWORD - Changes the current password for the logged-in user
 */
export const changePassword = async (req, res) => {
    const { oldPassword, newPassword } = requireStrings(req.body, ['oldPassword', 'newPassword']);
    assertStrongPassword(newPassword);

    const user = await User.findById(req.user.id).select('+password');
    if (!user.password) {
        throw new AppError('Google accounts do not have a local password to change', 400);
    }
    if (!(await user.comparePassword(oldPassword))) {
        throw new AppError('Invalid old password', 400);
    }

    user.password = newPassword;
    await user.save();

    // Every other session is now invalid; this one gets a fresh token.
    setAuthCookie(res, user);
    res.status(200).json({
        success: true,
        message: 'Password changed successfully',
    });
};

/**
 * @UPDATE_USER - Updates the user details (name and avatar)
 */
export const updateUser = async (req, res) => {
    const user = await User.findById(req.user.id);
    const { fullName } = req.body ?? {};

    if (typeof fullName === 'string' && fullName.trim()) {
        user.fullName = fullName;
    }
    await user.validate();

    let previousAvatar = null;
    if (req.file) {
        previousAvatar = ownedAsset(user.avatar?.public_id);
        user.avatar = await media.uploadAvatar(req.file.path);
    }
    await user.save();

    // Only after the new one is stored, so a failed upload never leaves a broken avatar.
    if (previousAvatar) await media.destroy(previousAvatar);

    res.status(200).json({
        success: true,
        message: 'User details updated successfully',
        user,
    });
};

/**
 * @LIST_USERS - Lists all users for the admin RBAC management view
 */
export const listUsers = async (_req, res) => {
    const users = await User.find()
        .select('fullName email role authProvider avatar createdAt')
        .sort({ createdAt: -1 });

    res.status(200).json({
        success: true,
        message: 'Users loaded successfully',
        users,
    });
};

/**
 * @UPDATE_USER_ROLE - Promotes or demotes a user's role (ADMIN only)
 */
export const updateUserRole = async (req, res) => {
    const { id } = req.params;
    const { role } = requireStrings(req.body, ['role']);
    const normalizedRole = role.toUpperCase();

    if (!mongoose.isValidObjectId(id)) {
        throw new AppError('Invalid user id', 400);
    }
    if (!VALID_ROLES.has(normalizedRole)) {
        throw new AppError('Role must be USER or ADMIN', 400);
    }
    if (id === req.user.id && normalizedRole !== 'ADMIN') {
        throw new AppError('You cannot remove your own admin role', 400);
    }

    const user = await User.findById(id);
    if (!user) {
        throw new AppError('User not found', 404);
    }

    user.role = normalizedRole;
    await user.save();

    res.status(200).json({
        success: true,
        message: `Updated ${user.email} role to ${normalizedRole}`,
        user,
    });
};
