import AppError from './error.util.js';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
            throw new AppError(`${field} is required`, 400);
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
            'Password must be 8-64 characters and include a number and a special character',
            400
        );
    }
}

export const normalizeEmail = (email) => email.trim().toLowerCase();

const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (text) => text.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
