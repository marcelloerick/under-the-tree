import { describe, expect, it } from 'vitest';
import { ORNAMENT_TYPE_IDS } from '../src/config/constants.js';
import { boardLocalToWorld } from '../src/scene/placementLayout.js';
import {
  containsProfanity,
  sanitizeMessage,
  validateCreatePayload,
  validatePositionPayload,
} from '../lib/server/validation.js';

describe('validation', () => {
  it('sanitizes whitespace and excessive newlines', () => {
    expect(sanitizeMessage('  Selamat   Natal\r\n\r\n\r\n2026!  ')).toBe(
      'Selamat Natal\n\n2026!'
    );
  });

  it('detects Indonesian and English profanity with word boundaries', () => {
    expect(containsProfanity('dasar anjing')).toBe(true);
    expect(containsProfanity('what the FUCK')).toBe(true);
    expect(containsProfanity('Selamat Natal penuh kasih dan damai')).toBe(false);
  });

  it('accepts valid Indonesian messages and all 11 ornament types', () => {
    expect(ORNAMENT_TYPE_IDS).toHaveLength(11);
    for (const type of ORNAMENT_TYPE_IDS) {
      const res = validateCreatePayload({
        message: 'Semoga tahun 2027 penuh sukacita!',
        ornament_type: type,
        color: '#E63946',
      });
      expect(res.ok).toBe(true);
      expect(res.data.ornament_type).toBe(type);
      expect(res.data.color).toBe('#e63946');
    }
  });

  it('rejects empty, overly long, profane, invalid type, and invalid color payloads', () => {
    expect(
      validateCreatePayload({ message: '   ', ornament_type: 'bauble', color: '#e63946' }).ok
    ).toBe(false);

    expect(
      validateCreatePayload({
        message: 'a'.repeat(141),
        ornament_type: 'bauble',
        color: '#e63946',
      }).ok
    ).toBe(false);

    expect(
      validateCreatePayload({
        message: 'dasar goblok',
        ornament_type: 'bauble',
        color: '#e63946',
      }).ok
    ).toBe(false);

    expect(
      validateCreatePayload({
        message: 'Halo',
        ornament_type: 'snowflake',
        color: '#e63946',
      }).ok
    ).toBe(false);

    expect(
      validateCreatePayload({
        message: 'Halo',
        ornament_type: 'bauble',
        color: 'red',
      }).ok
    ).toBe(false);
  });

  it('validates position update payloads strictly', () => {
    expect(
      validatePositionPayload({ x: 1.1, y: 2.5, z: 0.8, editToken: 'abc123' }).ok
    ).toBe(true);

    // Walkway, bench & wild_edge coordinates should be accepted
    expect(
      validatePositionPayload({ x: 4.35, y: 0.1, z: 0, editToken: 'abc123' }).ok
    ).toBe(true);
    expect(
      validatePositionPayload({ x: 3.9952, y: 0.5, z: 3.9952, editToken: 'abc123' }).ok
    ).toBe(true);
    expect(
      validatePositionPayload({ x: 0, y: 0.47, z: 6.8, editToken: 'abc123' }).ok
    ).toBe(true);
    // Bulletin board note coordinate should be accepted
    const boardPos = boardLocalToWorld(0.2, 0.1);
    expect(
      validatePositionPayload({ ...boardPos, editToken: 'abc123' }).ok
    ).toBe(true);

    // Outside clearing radius or too high outside tree should be rejected
    expect(
      validatePositionPayload({ x: 14, y: 0, z: 0, editToken: 'abc123' }).ok
    ).toBe(false);
    expect(
      validatePositionPayload({ x: 4.35, y: 2.5, z: 0, editToken: 'abc123' }).ok
    ).toBe(false);

    expect(
      validatePositionPayload({ x: NaN, y: 2.5, z: 0.8, editToken: 'abc123' }).ok
    ).toBe(false);

    expect(
      validatePositionPayload({ x: 1.1, y: 99, z: 0.8, editToken: 'abc123' }).ok
    ).toBe(false);

    expect(
      validatePositionPayload({ x: 1.1, y: 2.5, z: 0.8, editToken: '' }).ok
    ).toBe(false);

    expect(
      validatePositionPayload({ x: '1.1', y: 2.5, z: 0.8, editToken: 'abc' }).ok
    ).toBe(false);
  });
});
