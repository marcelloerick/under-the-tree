import crypto from 'node:crypto';

export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

export function generateEditToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function verifyTokenHash(token, expectedHash) {
  if (typeof token !== 'string' || typeof expectedHash !== 'string') {
    return false;
  }
  if (token.length === 0 || expectedHash.length === 0) {
    return false;
  }

  const actualBuf = Buffer.from(hashToken(token), 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');

  if (actualBuf.length !== expectedBuf.length || actualBuf.length === 0) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function hashIp(ip, salt = '') {
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

export function extractClientIp(req) {
  const headers = req?.headers || {};
  const forwarded = headers['x-forwarded-for'] || headers['X-Forwarded-For'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }

  const realIp = headers['x-real-ip'] || headers['X-Real-Ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }

  return req?.socket?.remoteAddress || 'unknown';
}
