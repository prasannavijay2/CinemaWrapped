import crypto from 'node:crypto';
import { env } from '../config/env.js';

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

export async function hashPassword(plainPassword: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifyPassword(plainPassword: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, hexKey] = parts;
  const expected = Buffer.from(hexKey, 'hex');
  if (expected.length !== SCRYPT_KEYLEN) return false;

  const actual = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return crypto.timingSafeEqual(expected, actual);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(token)
    .digest('hex');
}

export function generateCsrfToken(sessionIdHash: string): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(`csrf:${sessionIdHash}`)
    .digest('base64url');
}

export function verifyCsrfToken(sessionIdHash: string, providedToken: string): boolean {
  const expected = generateCsrfToken(sessionIdHash);
  const a = Buffer.from(expected);
  const b = Buffer.from(providedToken);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
