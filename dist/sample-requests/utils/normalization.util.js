"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeEmail = normalizeEmail;
exports.normalizeMobile = normalizeMobile;
function normalizeEmail(email) {
    if (!email)
        return '';
    return email.trim().toLowerCase();
}
function normalizeMobile(phone) {
    if (!phone)
        return '';
    let digits = phone.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) {
        digits = digits.slice(1);
    }
    if (digits.length === 12 && digits.startsWith('91')) {
        digits = digits.slice(2);
    }
    if (digits.length === 10) {
        return `+91${digits}`;
    }
    return digits.length > 10 ? `+${digits}` : digits;
}
//# sourceMappingURL=normalization.util.js.map