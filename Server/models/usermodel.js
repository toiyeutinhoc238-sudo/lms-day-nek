import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { model, Schema } from 'mongoose';

import env from '../config/env.js';

// Shipped with the client (Client/public), so it is served from our own site.
export const DEFAULT_AVATAR = '/default-avatar.svg';

/**
 * @userSchema - Mongoose schema for storing user details, including personal information, password, subscription, and role.
 * The schema also includes methods for password encryption, JWT token generation, and password reset functionality.
 */
const userSchema = new Schema({
    fullName: {
        type: String,
        required: [true, 'Vui lòng nhập họ tên'],
        minLength: [2, 'Họ tên cần ít nhất 2 ký tự'],
        maxLength: [50, 'Họ tên không được quá 50 ký tự'],
        lowercase: true,
        trim: true,
    },
    email: {
        type: String,
        required: [true, 'Vui lòng nhập email'],
        lowercase: true,
        trim: true,
        unique: true,
        match: [
            /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
            'Vui lòng nhập địa chỉ email hợp lệ',
        ],
    },
    password: {
        type: String,
        required: [function () { return this.authProvider !== 'google'; }, 'Vui lòng nhập mật khẩu'],
        minLength: [8, 'Mật khẩu cần ít nhất 8 ký tự'],
        select: false,
    },
    authProvider: {
        type: String,
        enum: ['local', 'google'],
        default: 'local',
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true,
    },
    subscription: {
        id: String,
        status: String,
    },
    avatar: {
        public_id: String,
        secure_url: String,
    },
    role: {
        type: String,
        enum: ['USER', 'ADMIN'],
        default: 'USER',
    },
    forgotPasswordToken: { type: String, select: false },
    forgotPasswordExpiry: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },
}, {
    timestamps: true,
    toJSON: {
        transform: (_doc, ret) => {
            delete ret.password;
            delete ret.forgotPasswordToken;
            delete ret.forgotPasswordExpiry;
            delete ret.passwordChangedAt;
            return ret;
        },
    },
});

userSchema.index({ 'subscription.id': 1 }, { sparse: true });
userSchema.index({ 'subscription.status': 1 });
userSchema.index({ forgotPasswordToken: 1 }, { sparse: true });

// Accounts without a picture of their own used to point at a shared image on a third-party
// Cloudinary account. Swap in the local one when loaded; the next save() stores it.
userSchema.post('init', function () {
    const { public_id: publicId, secure_url: url } = this.avatar ?? {};
    const hasOwnUpload = Boolean(publicId) && !publicId.includes('@');
    if (!hasOwnUpload && url?.startsWith('https://res.cloudinary.com/')) {
        this.avatar.secure_url = DEFAULT_AVATAR;
    }
});

userSchema.pre('save', async function () {
    if (!this.isModified('password') || !this.password) return;

    this.password = await bcrypt.hash(this.password, 10);
    // Back-dated by a second because the JWT "iat" claim has only second precision.
    if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

userSchema.methods = {
    comparePassword(plainPassword) {
        if (!this.password) return false;
        return bcrypt.compare(plainPassword, this.password);
    },

    // Will generate a JWT token with user id as payload
    generateJWTToken() {
        return jwt.sign({ id: this._id.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiry });
    },

    // True when a token issued at `issuedAt` (seconds) predates the last password change.
    changedPasswordAfter(issuedAt) {
        return Boolean(this.passwordChangedAt) && issuedAt * 1000 < this.passwordChangedAt.getTime();
    },

    generatePasswordResetToken() {
        const resetToken = crypto.randomBytes(20).toString('hex');

        this.forgotPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
        this.forgotPasswordExpiry = Date.now() + 15 * 60 * 1000; // 15 min

        return resetToken;
    },
};

const User = model('User', userSchema);

export default User;
