import * as crypto from 'crypto';

export function generateRefreshToken(): string {
  return crypto.randomBytes(40).toString('hex');
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateCustomerCode(): string {
  const randomSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `CUST-${randomSuffix}`;
}

export function generateAdminCode(): string {
  const randomSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ADM-${randomSuffix}`;
}

