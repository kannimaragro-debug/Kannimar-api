/**
 * Normalization utilities for Sample Requests
 */

/**
 * Normalizes email address by trimming whitespace and converting to lowercase.
 */
export function normalizeEmail(email: string): string {
  if (!email) return '';
  return email.trim().toLowerCase();
}

/**
 * Normalizes Indian mobile number consistently.
 * Accepts:
 *  - "+91 98765 43210"
 *  - "9876543210"
 *  - "+919876543210"
 *  - "09876543210"
 *  - "919876543210"
 * Returns canonical E.164 string format: "+91XXXXXXXXXX" (or "+<digits>" for international).
 */
export function normalizeMobile(phone: string): string {
  if (!phone) return '';
  // Strip all non-digit characters
  let digits = phone.replace(/\D/g, '');

  // 11 digits starting with 0 -> standard Indian 10 digits
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  // 12 digits starting with 91 -> standard Indian 10 digits
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }

  // Exactly 10 digits -> canonical Indian number with +91
  if (digits.length === 10) {
    return `+91${digits}`;
  }

  // Any other international number with digits
  return digits.length > 10 ? `+${digits}` : digits;
}

