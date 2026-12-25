export function isEmail(string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(string);
}

// Keep in sync with assertStrongPassword() in Server/utils/validate.js
export const PASSWORD_CHECKS = [
    { label: "Dài 8–64 ký tự", test: (string) => string.length >= 8 && string.length <= 64 },
    { label: "Có ít nhất một chữ số", test: (string) => /[0-9]/.test(string) },
    { label: "Có ít nhất một ký tự đặc biệt", test: (string) => /[^A-Za-z0-9]/.test(string) },
];

export function isPassword(string) {
    return PASSWORD_CHECKS.every((check) => check.test(string));
}

export const PASSWORD_RULE = "Mật khẩu phải dài 8–64 ký tự, gồm ít nhất một chữ số và một ký tự đặc biệt";
