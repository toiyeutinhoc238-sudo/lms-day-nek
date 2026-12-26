import crypto from 'crypto';
import mongoose from 'mongoose';

import env from '../config/env.js';
import User, { DEFAULT_AVATAR } from '../models/usermodel.js';
import googleAuth from '../services/googleAuth.js';
import mailer from '../services/mailer.js';
import media from '../services/media.js';
import { clearAuthCookie, setAuthCookie } from '../utils/cookies.js';
import AppError from '../utils/error.util.js';
import { assertStrongPassword, normalizeEmail, requireStrings } from '../utils/validate.js';

const VALID_ROLES = new Set(['USER', 'ADMIN']);

// Older accounts stored the email address as the public_id of the shared default avatar.
const ownedAsset = (publicId) => (publicId && !publicId.includes('@') ? publicId : null);
const shouldBeAdmin = (email) => env.adminEmails.has(normalizeEmail(email));

const sanitizeGoogleName = (name, email) => {
    const base = (name || email.split('@')[0] || 'Người dùng').trim();
    if (base.length >= 2) return base.slice(0, 50);
    return `Người dùng ${base}`.slice(0, 50);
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
        throw new AppError('Email này đã được đăng ký', 409);
    }

    const user = new User({
        fullName,
        email,
        password,
        role: shouldBeAdmin(email) ? 'ADMIN' : 'USER',
        avatar: { public_id: '', secure_url: DEFAULT_AVATAR },
    });
    await user.validate(); // reject bad input before anything is uploaded

    // The picture is optional; a problem with it must not cost anyone their account.
    let note = '';
    if (req.file) {
        try {
            user.avatar = await media.uploadAvatar(req.file.path);
        } catch (error) {
            console.error('Signing up without the picture:', error.message);
            note = '. Ảnh đại diện chưa lưu được, bạn có thể thêm lại trong Hồ sơ';
        }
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
        message: `Đăng ký tài khoản thành công${note}`,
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
        throw new AppError('Tài khoản này đăng nhập bằng Google. Vui lòng dùng nút đăng nhập Google.', 400);
    }
    if (!user || !(await user.comparePassword(password))) {
        throw new AppError('Email hoặc mật khẩu không đúng', 400);
    }

    if (shouldBeAdmin(user.email) && user.role !== 'ADMIN') {
        user.role = 'ADMIN';
        await user.save();
    }

    setAuthCookie(res, user);
    res.status(200).json({
        success: true,
        message: 'Đăng nhập thành công',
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
        message: 'Đăng nhập bằng Google thành công',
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
        message: 'Đã đăng xuất',
    });
};

/**
 * @LOGGED_IN_USER_DETAILS - Fetches details of the logged-in user
 */
export const getProfile = async (req, res) => {
    const user = await User.findById(req.user.id);
    res.status(200).json({
        success: true,
        message: 'Thông tin người dùng',
        user,
    });
};

/**
 * @FORGOT_PASSWORD - Sends a password reset token to the user's email
 */
export const forgotPassword = async (req, res) => {
    const { email } = requireStrings(req.body, ['email']);
    // Said before the address is looked up, so it tells nothing about who has an account.
    if (!mailer.configured()) {
        throw new AppError('Web chưa gửi được email. Hãy nhờ thầy cô tạo liên kết đặt lại mật khẩu cho bạn.', 503);
    }
    const user = await User.findOne({ email: normalizeEmail(email) });

    if (user) {
        const resetToken = user.generatePasswordResetToken();
        await user.save();

        const resetUrl = `${env.frontendUrl}/reset-password/${resetToken}`;
        const html = `
            <p>Bạn có thể đặt lại mật khẩu bằng cách nhấn vào <a href="${resetUrl}" target="_blank">Đặt lại mật khẩu</a>.</p>
            <p>Nếu đường dẫn không mở được, hãy sao chép địa chỉ sau vào một tab mới:<br>${resetUrl}</p>
            <p>Đường dẫn hết hạn sau 15 phút. Nếu bạn không yêu cầu, vui lòng bỏ qua email này.</p>`;

        try {
            await mailer.send({ to: user.email, subject: 'Đặt lại mật khẩu', html });
        } catch (error) {
            console.error('Could not send the password reset email:', error.message);
            user.forgotPasswordExpiry = undefined;
            user.forgotPasswordToken = undefined;
            await user.save();
            throw new AppError(
                'Không gửi được email đặt lại mật khẩu. Hãy thử lại sau, hoặc nhờ thầy cô tạo liên kết đặt lại.',
                502
            );
        }
    }

    // The same answer either way, so this form cannot be used to discover who has an account.
    res.status(200).json({
        success: true,
        message: 'Nếu email đã được đăng ký, đường dẫn đặt lại mật khẩu đã được gửi đến đó',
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
        throw new AppError('Đường dẫn không hợp lệ hoặc đã hết hạn, vui lòng thử lại', 400);
    }

    user.password = password;
    user.forgotPasswordExpiry = undefined;
    user.forgotPasswordToken = undefined;
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Đổi mật khẩu thành công',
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
        throw new AppError('Tài khoản Google không có mật khẩu riêng để đổi', 400);
    }
    if (!(await user.comparePassword(oldPassword))) {
        throw new AppError('Mật khẩu cũ không đúng', 400);
    }

    user.password = newPassword;
    await user.save();

    // Every other session is now invalid; this one gets a fresh token.
    setAuthCookie(res, user);
    res.status(200).json({
        success: true,
        message: 'Đổi mật khẩu thành công',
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
        message: 'Cập nhật hồ sơ thành công',
        user,
    });
};

/**
 * @CREATE_RESET_LINK
 * A way back into an account without email: a teacher hands the link to the student. Students only,
 * so that one teacher cannot take over another's account.
 */
export const createResetLink = async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
        throw new AppError('Không tìm thấy người dùng', 404);
    }
    if (user.role === 'ADMIN') {
        throw new AppError('Không tạo được liên kết cho tài khoản quản trị', 403);
    }
    if (user.authProvider === 'google') {
        throw new AppError('Tài khoản này đăng nhập bằng Google, không có mật khẩu để đặt lại', 400);
    }

    const token = user.generatePasswordResetToken();
    await user.save();

    res.status(200).json({ success: true, url: `${env.frontendUrl}/reset-password/${token}` });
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
        message: 'Đã tải danh sách người dùng',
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
        throw new AppError('Mã người dùng không hợp lệ', 400);
    }
    if (!VALID_ROLES.has(normalizedRole)) {
        throw new AppError('Vai trò chỉ có thể là USER hoặc ADMIN', 400);
    }
    if (id === req.user.id && normalizedRole !== 'ADMIN') {
        throw new AppError('Bạn không thể tự bỏ quyền quản trị của mình', 400);
    }

    const user = await User.findById(id);
    if (!user) {
        throw new AppError('Không tìm thấy người dùng', 404);
    }

    user.role = normalizedRole;
    await user.save();

    res.status(200).json({
        success: true,
        message: `Đã đổi vai trò của ${user.email} thành ${normalizedRole === 'ADMIN' ? 'quản trị viên' : 'học viên'}`,
        user,
    });
};
