import AppError from './error.util.js';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Names shown to people, for the fields the forms send.
const FIELD_LABELS = {
    fullName: 'họ tên',
    email: 'email',
    password: 'mật khẩu',
    oldPassword: 'mật khẩu cũ',
    newPassword: 'mật khẩu mới',
    name: 'tên',
    message: 'nội dung',
    title: 'tiêu đề',
    description: 'mô tả',
    category: 'danh mục',
    createdBy: 'tên giảng viên',
    credential: 'thông tin đăng nhập Google',
    role: 'vai trò',
    question: 'câu hỏi',
    answer: 'câu trả lời',
};

/**
 * Returns the requested fields, rejecting anything that is not a non-empty string.
 * The type check matters: a JSON body such as {"email": {"$ne": null}} would otherwise
 * reach MongoDB as a query operator.
 */
export function requireStrings(source, fields) {
    const values = {};
    for (const field of fields) {
        const value = source?.[field];
        if (typeof value !== 'string' || !value.trim()) {
            throw new AppError(`Vui lòng nhập ${FIELD_LABELS[field] ?? field}`, 400);
        }
        values[field] = value;
    }
    return values;
}

// Keep in sync with isPassword() in Client/src/Helpers/regexMatcher.js
export function assertStrongPassword(password) {
    const strong =
        password.length >= 8 &&
        password.length <= 64 &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password);

    if (!strong) {
        throw new AppError(
            'Mật khẩu phải dài 8–64 ký tự, gồm ít nhất một chữ số và một ký tự đặc biệt',
            400
        );
    }
}

export const normalizeEmail = (email) => email.trim().toLowerCase();

const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (text) => text.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
