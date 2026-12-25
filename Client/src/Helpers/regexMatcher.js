export function isEmail(string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(string);
}

// Keep in sync with assertStrongPassword() in Server/utils/validate.js
export function isPassword(string) {
    return string.length >= 8 && string.length <= 64 && /[0-9]/.test(string) && /[^A-Za-z0-9]/.test(string);
}

export const PASSWORD_RULE = "Password must be 8-64 characters with at least a number and a special character";
