import { describe, expect, it } from 'vitest';
import { createOrnamentsHandler } from '../api/ornaments.js';
import { createUpdateOrnamentHandler } from '../api/ornaments/[id].js';
import { hashToken } from '../lib/server/security.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    end() {
      return this;
    },
  };
  return res;
}

function createMockSupabase({ recentIpCount = 0, totalOrnaments = 2, secretRow = null } = {}) {
  const insertedOrnaments = [];
  const insertedSecrets = [];
  const updatedOrnaments = [];
  const deletedOrnamentIds = [];

  return {
    insertedOrnaments,
    insertedSecrets,
    updatedOrnaments,
    deletedOrnamentIds,
    from(table) {
      if (table === 'ornament_secrets') {
        return {
          select(_cols, opts) {
            if (opts?.count === 'exact' && opts?.head) {
              const chain = {
                eq() {
                  return chain;
                },
                gte: async () => ({ count: recentIpCount, error: null }),
              };
              return chain;
            }
            return {
              eq() {
                return {
                  maybeSingle: async () => ({ data: secretRow, error: null }),
                };
              },
            };
          },
          insert: async (row) => {
            insertedSecrets.push(row);
            return { error: null };
          },
        };
      }

      if (table === 'ornaments') {
        return {
          select(_cols, opts) {
            if (opts?.count === 'exact' && opts?.head) {
              return Promise.resolve({ count: totalOrnaments, error: null });
            }
            return {
              order() {
                return {
                  limit: async () => ({ data: insertedOrnaments, error: null }),
                };
              },
            };
          },
          insert(row) {
            const created = {
              id: '11111111-1111-4111-8111-111111111111',
              ...row,
              created_at: '2026-12-22T12:00:00.000Z',
              updated_at: '2026-12-22T12:00:00.000Z',
            };
            insertedOrnaments.push(created);
            return {
              select() {
                return {
                  single: async () => ({ data: created, error: null }),
                };
              },
            };
          },
          update(patch) {
            return {
              eq(_col, id) {
                const updated = {
                  id,
                  message: 'Selamat Natal!',
                  ornament_type: 'bauble',
                  color: '#e63946',
                  ...patch,
                  created_at: '2026-12-22T12:00:00.000Z',
                };
                updatedOrnaments.push(updated);
                return {
                  select() {
                    return {
                      single: async () => ({ data: updated, error: null }),
                    };
                  },
                };
              },
            };
          },
          delete() {
            return {
              eq: async (_col, id) => {
                deletedOrnamentIds.push(id);
                return { error: null };
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table ${table}`);
    },
  };
}

describe('API handlers', () => {
  it('POST /api/ornaments returns 201 and stores hashed edit token in ornament_secrets', async () => {
    const supabase = createMockSupabase({ recentIpCount: 0, totalOrnaments: 3 });
    const handler = createOrnamentsHandler({
      getSupabaseAdmin: () => supabase,
      generateEditToken: () => 'a'.repeat(48),
      getSalt: () => 'test-salt',
      now: () => Date.parse('2026-12-22T12:00:00.000Z'),
    });

    const req = {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.5' },
      body: {
        message: 'Damai Natal untuk semua!',
        ornament_type: 'star',
        color: '#f4c430',
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.editToken).toBe('a'.repeat(48));
    expect(res.body.ornament.message).toBe('Damai Natal untuk semua!');
    expect(supabase.insertedSecrets).toHaveLength(1);
    expect(supabase.insertedSecrets[0].edit_token_hash).toBe(hashToken('a'.repeat(48)));
  });

  it('POST /api/ornaments returns 500 when the rate-limit salt is not configured', async () => {
    const supabase = createMockSupabase();
    const handler = createOrnamentsHandler({
      getSupabaseAdmin: () => supabase,
      getSalt: () => '',
    });

    const req = {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.5' },
      body: {
        message: 'Damai Natal untuk semua!',
        ornament_type: 'star',
        color: '#f4c430',
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(500);
    expect(res.body.error).toContain('RATE_LIMIT_SALT');
    expect(supabase.insertedOrnaments).toHaveLength(0);
  });

  it('POST /api/ornaments returns 429 when IP hits rate limit', async () => {
    const supabase = createMockSupabase({ recentIpCount: 5 });
    const handler = createOrnamentsHandler({
      getSupabaseAdmin: () => supabase,
      getSalt: () => 'test-salt',
    });

    const req = {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.5' },
      body: {
        message: 'Halo semua!',
        ornament_type: 'bauble',
        color: '#e63946',
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(429);
    expect(res.body.error).toContain('Terlalu banyak kiriman');
  });

  it('POST /api/ornaments returns 400 on profanity or invalid input', async () => {
    const supabase = createMockSupabase();
    const handler = createOrnamentsHandler({
      getSupabaseAdmin: () => supabase,
    });

    const req = {
      method: 'POST',
      headers: {},
      body: {
        message: 'dasar anjing',
        ornament_type: 'bauble',
        color: '#e63946',
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(400);
  });

  it('PATCH /api/ornaments/[id] updates position with valid token', async () => {
    const token = 'b'.repeat(48);
    const supabase = createMockSupabase({
      secretRow: {
        ornament_id: '11111111-1111-4111-8111-111111111111',
        edit_token_hash: hashToken(token),
      },
    });
    const handler = createUpdateOrnamentHandler({
      getSupabaseAdmin: () => supabase,
      nowIso: () => '2026-12-22T12:10:00.000Z',
    });

    const req = {
      method: 'PATCH',
      query: { id: '11111111-1111-4111-8111-111111111111' },
      body: { x: 1.5, y: 2.5, z: 1.0, editToken: token },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.ornament.y).toBe(2.5);
    expect(supabase.updatedOrnaments).toHaveLength(1);
  });

  it('PATCH /api/ornaments/[id] returns 403 for wrong token', async () => {
    const supabase = createMockSupabase({
      secretRow: {
        ornament_id: '11111111-1111-4111-8111-111111111111',
        edit_token_hash: hashToken('b'.repeat(48)),
      },
    });
    const handler = createUpdateOrnamentHandler({
      getSupabaseAdmin: () => supabase,
    });

    const req = {
      method: 'PATCH',
      query: { id: '11111111-1111-4111-8111-111111111111' },
      body: { x: 1.5, y: 2.5, z: 1.0, editToken: 'c'.repeat(48) },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(403);
  });

  it('DELETE /api/ornaments/[id] removes ornament with valid token', async () => {
    const token = 'e'.repeat(48);
    const supabase = createMockSupabase({
      secretRow: {
        ornament_id: '11111111-1111-4111-8111-111111111111',
        edit_token_hash: hashToken(token),
      },
    });
    const handler = createUpdateOrnamentHandler({
      getSupabaseAdmin: () => supabase,
    });

    const req = {
      method: 'DELETE',
      query: { id: '11111111-1111-4111-8111-111111111111' },
      body: { editToken: token },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe('11111111-1111-4111-8111-111111111111');
    expect(supabase.deletedOrnamentIds).toEqual([
      '11111111-1111-4111-8111-111111111111',
    ]);
  });

  it('DELETE /api/ornaments/[id] rejects a wrong token', async () => {
    const supabase = createMockSupabase({
      secretRow: {
        ornament_id: '11111111-1111-4111-8111-111111111111',
        edit_token_hash: hashToken('e'.repeat(48)),
      },
    });
    const handler = createUpdateOrnamentHandler({
      getSupabaseAdmin: () => supabase,
    });

    const req = {
      method: 'DELETE',
      query: { id: '11111111-1111-4111-8111-111111111111' },
      body: { editToken: 'f'.repeat(48) },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(403);
    expect(supabase.deletedOrnamentIds).toHaveLength(0);
  });

  it('POST /api/ornaments spawns character ornament in outer ground zone', async () => {
    const supabase = createMockSupabase({ recentIpCount: 0, totalOrnaments: 4 });
    const handler = createOrnamentsHandler({
      getSupabaseAdmin: () => supabase,
      generateEditToken: () => 'd'.repeat(48),
      getSalt: () => 'test-salt',
      now: () => Date.parse('2026-12-22T12:00:00.000Z'),
    });

    const req = {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.7' },
      body: {
        message: 'Snowman imut di pinggir jalan!',
        ornament_type: 'snowman',
        color: '#4ea8de',
      },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(201);
    expect(res.body.ornament.ornament_type).toBe('snowman');
    expect(Math.hypot(res.body.ornament.x, res.body.ornament.z)).toBeGreaterThan(3.5);
  });

  it('PATCH /api/ornaments/[id] preserves bench, walkway, and wild_edge coordinates', async () => {
    const token = 'e'.repeat(48);
    const supabase = createMockSupabase({
      secretRow: {
        ornament_id: '11111111-1111-4111-8111-111111111111',
        edit_token_hash: hashToken(token),
      },
    });
    const handler = createUpdateOrnamentHandler({
      getSupabaseAdmin: () => supabase,
      nowIso: () => '2026-12-22T12:15:00.000Z',
    });

    const req = {
      method: 'PATCH',
      query: { id: '11111111-1111-4111-8111-111111111111' },
      body: { x: 3.9952, y: 0.5, z: 3.9952, editToken: token },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.ornament.x).toBeCloseTo(3.9952, 4);
    expect(res.body.ornament.y).toBeCloseTo(0.5, 4);
    expect(res.body.ornament.z).toBeCloseTo(3.9952, 4);
  });

  it('PATCH /api/ornaments/[id] returns 404 when ornament is missing', async () => {
    const supabase = createMockSupabase({ secretRow: null });
    const handler = createUpdateOrnamentHandler({
      getSupabaseAdmin: () => supabase,
    });

    const req = {
      method: 'PATCH',
      query: { id: '11111111-1111-4111-8111-111111111111' },
      body: { x: 1.5, y: 2.5, z: 1.0, editToken: 'c'.repeat(48) },
    };
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(404);
  });
});
