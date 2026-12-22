import { describe, expect, it } from 'vitest';
import {
  extractClientIp,
  generateEditToken,
  hashIp,
  hashToken,
  verifyTokenHash,
} from '../lib/server/security.js';

describe('security', () => {
  it('generates unique 48-char hex tokens', () => {
    const t1 = generateEditToken();
    const t2 = generateEditToken();
    expect(t1).toMatch(/^[0-9a-f]{48}$/);
    expect(t2).toMatch(/^[0-9a-f]{48}$/);
    expect(t1).not.toBe(t2);
  });

  it('verifies matching token hash and rejects wrong or malformed hashes', () => {
    const token = generateEditToken();
    const digest = hashToken(token);

    expect(verifyTokenHash(token, digest)).toBe(true);
    expect(verifyTokenHash('wrong-token', digest)).toBe(false);
    expect(verifyTokenHash(token, 'short')).toBe(false);
    expect(verifyTokenHash('', digest)).toBe(false);
  });

  it('hashes IP deterministically per salt and differently across salts', () => {
    expect(hashIp('203.0.113.10', 'salt-a')).toBe(hashIp('203.0.113.10', 'salt-a'));
    expect(hashIp('203.0.113.10', 'salt-a')).not.toBe(hashIp('203.0.113.10', 'salt-b'));
  });

  it('extracts client IP from x-forwarded-for, x-real-ip, or socket', () => {
    expect(
      extractClientIp({ headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' } })
    ).toBe('1.2.3.4');
    expect(extractClientIp({ headers: { 'x-real-ip': '9.8.7.6' } })).toBe('9.8.7.6');
    expect(extractClientIp({ headers: {}, socket: { remoteAddress: '127.0.0.1' } })).toBe(
      '127.0.0.1'
    );
  });
});
